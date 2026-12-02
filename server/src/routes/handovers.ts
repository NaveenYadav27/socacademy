import { Router } from 'express';
import { getDb } from '../db/adapter.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { recordAuditLog } from '../middleware/audit.js';
import { generateLiveHandoverDraft } from '../services/handoverService.js';

export const handoversRouter = Router();
handoversRouter.use(authenticate);

function hydrateHandover(row: any, userMap: Record<string, string>) {
  return {
    ...row,
    outgoingLeadName: userMap[row.outgoing_lead_id] || row.outgoing_lead_id,
    incomingLeadName: userMap[row.incoming_lead_id] || row.incoming_lead_id,
    acknowledgedByName: row.acknowledged_by ? userMap[row.acknowledged_by] || row.acknowledged_by : null,
    acceptedByName: row.accepted_by ? userMap[row.accepted_by] || row.accepted_by : null,
    openP1P2Incidents: JSON.parse(row.open_p1_p2_incidents_json || '[]'),
    unresolvedAlerts: JSON.parse(row.unresolved_alerts_json || '[]'),
    pendingInvestigations: JSON.parse(row.pending_investigations_json || '[]'),
    slaSensitiveTickets: JSON.parse(row.sla_sensitive_tickets_json || '[]'),
    vulnFollowups: JSON.parse(row.vuln_followups_json || '[]'),
    pendingClientResponses: JSON.parse(row.pending_client_responses_json || '[]'),
    blockers: JSON.parse(row.blockers_json || '[]'),
    nextActions: JSON.parse(row.next_actions_json || '[]'),
    checklist: JSON.parse(row.checklist_json || '[]'),
  };
}

handoversRouter.get('/', async (_req, res) => {
  const db = getDb();
  const [hoRes, usersRes] = await Promise.all([
    db.query<any>('SELECT * FROM shift_handovers ORDER BY created_at DESC'),
    db.query<any>('SELECT id, full_name FROM users'),
  ]);
  const userMap = Object.fromEntries(usersRes.rows.map((u) => [u.id, u.full_name]));
  res.json({ handovers: hoRes.rows.map((r) => hydrateHandover(r, userMap)) });
});

handoversRouter.post('/generate', requirePermission('handovers:manage'), async (req, res) => {
  const db = getDb();
  const {
    direction = 'US_TO_INDIA',
    outgoingLeadId,
    incomingLeadId,
    notes = '',
    customBlockers = [],
  } = req.body || {};

  const outId = outgoingLeadId || req.user!.id;
  const inId = incomingLeadId || (direction === 'US_TO_INDIA' ? 'usr-l3-1' : 'usr-lead-1');

  const draft = await generateLiveHandoverDraft({
    direction,
    outgoingLeadId: outId,
    incomingLeadId: inId,
    notes,
    customBlockers: Array.isArray(customBlockers) ? customBlockers : [],
  });

  const now = new Date().toISOString();
  await db.query(
    `INSERT INTO shift_handovers (
      id, handover_code, direction, shift_start, shift_end, outgoing_lead_id, incoming_lead_id, status,
      summary_text, open_p1_p2_incidents_json, unresolved_alerts_json, pending_investigations_json,
      sla_sensitive_tickets_json, vuln_followups_json, pending_client_responses_json, blockers_json,
      next_actions_json, checklist_json, notes, created_at, updated_at
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$20)`,
    [
      draft.id,
      draft.handover_code,
      draft.direction,
      draft.shift_start,
      draft.shift_end,
      draft.outgoing_lead_id,
      draft.incoming_lead_id,
      draft.status,
      draft.summary_text,
      JSON.stringify(draft.open_p1_p2_incidents),
      JSON.stringify(draft.unresolved_alerts),
      JSON.stringify(draft.pending_investigations),
      JSON.stringify(draft.sla_sensitive_tickets),
      JSON.stringify(draft.vuln_followups),
      JSON.stringify(draft.pending_client_responses),
      JSON.stringify(draft.blockers),
      JSON.stringify(draft.next_actions),
      JSON.stringify(draft.checklist),
      draft.notes,
      now,
    ]
  );

  await recordAuditLog({
    user: req.user,
    action: 'HANDOVER_GENERATED',
    entityType: 'SHIFT_HANDOVER',
    recordId: draft.handover_code,
    newValue: {
      direction: draft.direction,
      openIncidents: draft.open_p1_p2_incidents.length,
      unresolvedAlerts: draft.unresolved_alerts.length,
    },
    ipAddress: req.ip,
  });

  const saved = await db.queryOne<any>('SELECT * FROM shift_handovers WHERE id = $1', [draft.id]);
  const usersRes = await db.query<any>('SELECT id, full_name FROM users');
  const userMap = Object.fromEntries(usersRes.rows.map((u) => [u.id, u.full_name]));
  res.status(201).json({ handover: hydrateHandover(saved, userMap) });
});

handoversRouter.post('/:id/acknowledge', requirePermission('handovers:manage'), async (req, res) => {
  const db = getDb();
  const { accept = true, notes } = req.body || {};
  const existing = await db.queryOne<any>('SELECT * FROM shift_handovers WHERE id = $1', [req.params.id]);
  if (!existing) {
    res.status(404).json({ error: 'Handover not found' });
    return;
  }

  const now = new Date().toISOString();
  const nextStatus = accept ? 'ACCEPTED' : 'ACKNOWLEDGED';
  const checklist = JSON.parse(existing.checklist_json || '[]').map((c: any) => ({ ...c, checked: true }));
  const mergedNotes = notes ? `${existing.notes ? existing.notes + '\n' : ''}[${req.user!.fullName}]: ${notes}` : existing.notes;

  await db.query(
    `UPDATE shift_handovers
     SET status = $1, acknowledged_by = COALESCE(acknowledged_by, $2), acknowledged_at = COALESCE(acknowledged_at, $3),
         accepted_by = $4, accepted_at = $5, checklist_json = $6, notes = $7, updated_at = $3
     WHERE id = $8`,
    [nextStatus, req.user!.id, now, accept ? req.user!.id : existing.accepted_by, accept ? now : existing.accepted_at, JSON.stringify(checklist), mergedNotes, existing.id]
  );

  await recordAuditLog({
    user: req.user,
    action: accept ? 'HANDOVER_ACCEPTED' : 'HANDOVER_ACKNOWLEDGED',
    entityType: 'SHIFT_HANDOVER',
    recordId: existing.handover_code,
    previousValue: existing.status,
    newValue: nextStatus,
    ipAddress: req.ip,
  });

  const saved = await db.queryOne<any>('SELECT * FROM shift_handovers WHERE id = $1', [existing.id]);
  const usersRes = await db.query<any>('SELECT id, full_name FROM users');
  const userMap = Object.fromEntries(usersRes.rows.map((u) => [u.id, u.full_name]));
  res.json({ handover: hydrateHandover(saved, userMap) });
});

handoversRouter.patch('/:id/checklist', requirePermission('handovers:manage'), async (req, res) => {
  const db = getDb();
  const { checklist, notes, blockers } = req.body || {};
  const existing = await db.queryOne<any>('SELECT * FROM shift_handovers WHERE id = $1', [req.params.id]);
  if (!existing) {
    res.status(404).json({ error: 'Handover not found' });
    return;
  }
  const now = new Date().toISOString();
  await db.query(
    'UPDATE shift_handovers SET checklist_json = $1, notes = $2, blockers_json = $3, updated_at = $4 WHERE id = $5',
    [
      checklist ? JSON.stringify(checklist) : existing.checklist_json,
      notes !== undefined ? notes : existing.notes,
      blockers ? JSON.stringify(blockers) : existing.blockers_json,
      now,
      existing.id,
    ]
  );
  const saved = await db.queryOne<any>('SELECT * FROM shift_handovers WHERE id = $1', [existing.id]);
  const usersRes = await db.query<any>('SELECT id, full_name FROM users');
  const userMap = Object.fromEntries(usersRes.rows.map((u) => [u.id, u.full_name]));
  res.json({ handover: hydrateHandover(saved, userMap) });
});
