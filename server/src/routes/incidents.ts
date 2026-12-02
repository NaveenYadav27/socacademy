import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/adapter.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { recordAuditLog } from '../middleware/audit.js';
import { evaluateIncidentSla, getSlaPolicyMap } from '../services/slaEngine.js';
import { socEventBus } from '../services/eventBus.js';

export const incidentsRouter = Router();
incidentsRouter.use(authenticate);

const LIFECYCLE_STAGES = [
  'DETECTED', 'TRIAGED', 'INVESTIGATING', 'CONTAINMENT', 'ERADICATION', 'RECOVERY', 'POST_INCIDENT_REVIEW', 'CLOSED'
];

function hydrateIncident(row: any, policies: Record<string, any>, usersMap: Record<string, any>) {
  return {
    ...row,
    assigneeName: row.assigned_to ? usersMap[row.assigned_to]?.full_name || row.assigned_to : 'Unassigned',
    commanderName: row.commander_id ? usersMap[row.commander_id]?.full_name || row.commander_id : 'SOC Lead',
    timeline: JSON.parse(row.timeline_json || '[]'),
    evidence: JSON.parse(row.evidence_json || '[]'),
    iocs: JSON.parse(row.iocs_json || '[]'),
    responseActions: JSON.parse(row.response_actions_json || '[]'),
    escalationHistory: JSON.parse(row.escalation_history_json || '[]'),
    communicationHistory: JSON.parse(row.communication_history_json || '[]'),
    handoffPackage: JSON.parse(row.handoff_package_json || '{}'),
    postIncidentReview: JSON.parse(row.post_incident_review_json || '{}'),
    clientNotified: Boolean(row.client_notified),
    isSimulated: Boolean(row.is_simulated),
    sla: evaluateIncidentSla(row, policies),
  };
}

incidentsRouter.get('/', async (req, res) => {
  const db = getDb();
  const { status, priority } = req.query;
  const policies = await getSlaPolicyMap();
  const [incRes, usersRes] = await Promise.all([
    db.query<any>('SELECT * FROM incidents ORDER BY detected_at DESC'),
    db.query<any>('SELECT id, full_name, tier FROM users'),
  ]);
  const usersMap = Object.fromEntries(usersRes.rows.map((u) => [u.id, u]));

  let items = incRes.rows.map((r) => hydrateIncident(r, policies, usersMap));
  if (status && status !== 'ALL') items = items.filter((i) => i.status === status);
  if (priority && priority !== 'ALL') items = items.filter((i) => i.priority === priority);

  res.json({ incidents: items, stages: LIFECYCLE_STAGES });
});

incidentsRouter.get('/:id', async (req, res) => {
  const db = getDb();
  const row = await db.queryOne<any>('SELECT * FROM incidents WHERE id = $1', [req.params.id]);
  if (!row) {
    res.status(404).json({ error: 'Incident not found' });
    return;
  }
  const policies = await getSlaPolicyMap();
  const [usersRes, linkedAlertsRes] = await Promise.all([
    db.query<any>('SELECT id, full_name, tier FROM users'),
    db.query<any>('SELECT id, alert_code, title, severity, status, event_timestamp FROM alerts WHERE incident_id = $1', [row.id]),
  ]);
  const usersMap = Object.fromEntries(usersRes.rows.map((u) => [u.id, u]));
  res.json({
    incident: hydrateIncident(row, policies, usersMap),
    linkedAlerts: linkedAlertsRes.rows,
  });
});

incidentsRouter.patch('/:id/status', requirePermission('incidents:manage'), async (req, res) => {
  const db = getDb();
  const { status, detail, resolutionSummary, assignedTo } = req.body || {};
  const existing = await db.queryOne<any>('SELECT * FROM incidents WHERE id = $1', [req.params.id]);
  if (!existing) {
    res.status(404).json({ error: 'Incident not found' });
    return;
  }
  if (status && !LIFECYCLE_STAGES.includes(status)) {
    res.status(400).json({ error: `Invalid incident stage. Allowed: ${LIFECYCLE_STAGES.join(', ')}` });
    return;
  }

  const now = new Date().toISOString();
  const nextStatus = status || existing.status;
  const timeline = JSON.parse(existing.timeline_json || '[]');
  timeline.push({
    ts: now,
    actor: req.user!.fullName,
    phase: nextStatus,
    detail: detail || `Transitioned incident from ${existing.status} to ${nextStatus}.`,
  });

  const ackAt = existing.acknowledged_at || (nextStatus !== 'DETECTED' ? now : null);
  const containedAt = nextStatus === 'CONTAINMENT' ? existing.contained_at || now : existing.contained_at;
  const resolvedAt = ['RECOVERY', 'POST_INCIDENT_REVIEW', 'CLOSED'].includes(nextStatus) ? existing.resolved_at || now : existing.resolved_at;
  const closedAt = nextStatus === 'CLOSED' ? now : existing.closed_at;

  await db.query(
    `UPDATE incidents
     SET status = $1, assigned_to = $2, timeline_json = $3, resolution_summary = $4,
         acknowledged_at = $5, contained_at = $6, resolved_at = $7, closed_at = $8, updated_at = $9
     WHERE id = $10`,
    [
      nextStatus,
      assignedTo !== undefined ? assignedTo : existing.assigned_to,
      JSON.stringify(timeline),
      resolutionSummary ?? existing.resolution_summary,
      ackAt,
      containedAt,
      resolvedAt,
      closedAt,
      now,
      existing.id,
    ]
  );

  // If incident closes, also mark linked alerts resolved/closed if still open
  if (nextStatus === 'CLOSED') {
    await db.query(
      `UPDATE alerts SET status = 'RESOLVED', resolved_at = COALESCE(resolved_at, $1), updated_at = $1
       WHERE incident_id = $2 AND status NOT IN ('RESOLVED','CLOSED')`,
      [now, existing.id]
    );
  }

  await recordAuditLog({
    user: req.user,
    action: nextStatus === 'CLOSED' ? 'INCIDENT_CLOSED' : 'INCIDENT_STAGE_UPDATED',
    entityType: 'INCIDENT',
    recordId: existing.incident_code,
    previousValue: existing.status,
    newValue: { status: nextStatus, assignedTo: assignedTo ?? existing.assigned_to, resolutionSummary },
    ipAddress: req.ip,
  });

  socEventBus.publish({ type: 'INCIDENT_UPDATED', recordId: existing.id, summary: `${existing.incident_code} -> ${nextStatus}`, timestamp: now });
  const updated = await db.queryOne<any>('SELECT * FROM incidents WHERE id = $1', [existing.id]);
  const policies = await getSlaPolicyMap();
  const usersRes = await db.query<any>('SELECT id, full_name, tier FROM users');
  res.json({ incident: hydrateIncident(updated, policies, Object.fromEntries(usersRes.rows.map((u) => [u.id, u]))) });
});

incidentsRouter.post('/:id/escalate', requirePermission('incidents:escalate'), async (req, res) => {
  const db = getDb();
  const { toTier = 'L3', reason, nextActions = [] } = req.body || {};
  const existing = await db.queryOne<any>('SELECT * FROM incidents WHERE id = $1', [req.params.id]);
  if (!existing) {
    res.status(404).json({ error: 'Incident not found' });
    return;
  }

  const now = new Date().toISOString();
  const targetUser = await db.queryOne<any>(
    `SELECT id, full_name FROM users WHERE tier = $1 AND availability != 'OFF_SHIFT' ORDER BY sla_score DESC LIMIT 1`,
    [toTier]
  );

  const escalations = JSON.parse(existing.escalation_history_json || '[]');
  escalations.push({
    ts: now,
    fromTier: existing.current_tier,
    toTier,
    by: req.user!.fullName,
    reason: reason || `Escalated from ${existing.current_tier} to ${toTier}`,
    assignedTo: targetUser?.full_name || 'Duty Specialist',
  });

  const timeline = JSON.parse(existing.timeline_json || '[]');
  timeline.push({
    ts: now,
    actor: req.user!.fullName,
    phase: existing.status,
    detail: `Escalated incident from ${existing.current_tier} to ${toTier} (${targetUser?.full_name || toTier}). Handoff package generated.`,
  });

  const handoffPackage = {
    incidentCode: existing.incident_code,
    fromTier: existing.current_tier,
    toTier,
    executiveBrief: `${existing.title} — escalated due to: ${reason || 'Elevated impact requiring specialist command.'}`,
    evidenceCount: JSON.parse(existing.evidence_json || '[]').length,
    iocCount: JSON.parse(existing.iocs_json || '[]').length,
    nextActions: Array.isArray(nextActions) && nextActions.length > 0 ? nextActions : ['Review collected forensic evidence', 'Execute approved containment controls', 'Update client executive bridge'],
    preparedBy: req.user!.fullName,
    preparedAt: now,
  };

  await db.query(
    `UPDATE incidents
     SET current_tier = $1, assigned_to = $2, escalation_history_json = $3,
         timeline_json = $4, handoff_package_json = $5, updated_at = $6
     WHERE id = $7`,
    [toTier, targetUser?.id || existing.assigned_to, JSON.stringify(escalations), JSON.stringify(timeline), JSON.stringify(handoffPackage), now, existing.id]
  );

  await recordAuditLog({
    user: req.user,
    action: 'INCIDENT_ESCALATED',
    entityType: 'INCIDENT',
    recordId: existing.incident_code,
    previousValue: existing.current_tier,
    newValue: { toTier, assignedTo: targetUser?.full_name, handoffPackage },
    ipAddress: req.ip,
  });

  const updated = await db.queryOne<any>('SELECT * FROM incidents WHERE id = $1', [existing.id]);
  const policies = await getSlaPolicyMap();
  const usersRes = await db.query<any>('SELECT id, full_name, tier FROM users');
  res.json({ incident: hydrateIncident(updated, policies, Object.fromEntries(usersRes.rows.map((u) => [u.id, u]))) });
});

incidentsRouter.post('/:id/evidence', requirePermission('incidents:manage'), async (req, res) => {
  const db = getDb();
  const { type, label, hash } = req.body || {};
  if (!label) {
    res.status(400).json({ error: 'Evidence label is required' });
    return;
  }
  const existing = await db.queryOne<any>('SELECT * FROM incidents WHERE id = $1', [req.params.id]);
  if (!existing) {
    res.status(404).json({ error: 'Incident not found' });
    return;
  }
  const now = new Date().toISOString();
  const evidence = JSON.parse(existing.evidence_json || '[]');
  evidence.push({
    id: `ev-${uuidv4().slice(0, 6)}`,
    type: type || 'Forensic Artifact',
    label,
    collectedBy: req.user!.fullName,
    hash: hash || `sha256:${uuidv4().replace(/-/g, '').slice(0, 16)}`,
    ts: now,
  });

  await db.query('UPDATE incidents SET evidence_json = $1, updated_at = $2 WHERE id = $3', [JSON.stringify(evidence), now, existing.id]);
  await recordAuditLog({
    user: req.user,
    action: 'INCIDENT_EVIDENCE_ADDED',
    entityType: 'INCIDENT',
    recordId: existing.incident_code,
    newValue: label,
    ipAddress: req.ip,
  });
  res.json({ evidence });
});

incidentsRouter.post('/:id/response-actions', requirePermission('incidents:manage'), async (req, res) => {
  const db = getDb();
  const { action } = req.body || {};
  if (!action) {
    res.status(400).json({ error: 'Action description is required' });
    return;
  }
  const existing = await db.queryOne<any>('SELECT * FROM incidents WHERE id = $1', [req.params.id]);
  if (!existing) {
    res.status(404).json({ error: 'Incident not found' });
    return;
  }
  const now = new Date().toISOString();
  const actions = JSON.parse(existing.response_actions_json || '[]');
  const item = {
    id: `act-${uuidv4().slice(0, 6)}`,
    action: `${action} (Simulated)`,
    status: 'PENDING_APPROVAL',
    requestedBy: req.user!.fullName,
    approvedBy: null,
    ts: now,
  };
  actions.push(item);

  await db.query('UPDATE incidents SET response_actions_json = $1, updated_at = $2 WHERE id = $3', [JSON.stringify(actions), now, existing.id]);
  await recordAuditLog({
    user: req.user,
    action: 'RESPONSE_ACTION_REQUESTED',
    entityType: 'INCIDENT',
    recordId: existing.incident_code,
    newValue: item.action,
    ipAddress: req.ip,
  });
  res.json({ responseActions: actions });
});

incidentsRouter.post('/:id/response-actions/:actionId/approve', requirePermission('incidents:approve_response'), async (req, res) => {
  const db = getDb();
  const existing = await db.queryOne<any>('SELECT * FROM incidents WHERE id = $1', [req.params.id]);
  if (!existing) {
    res.status(404).json({ error: 'Incident not found' });
    return;
  }
  const actions = JSON.parse(existing.response_actions_json || '[]');
  const target = actions.find((a: any) => a.id === req.params.actionId);
  if (!target) {
    res.status(404).json({ error: 'Response action not found' });
    return;
  }
  const now = new Date().toISOString();
  const prevStatus = target.status;
  target.status = 'EXECUTED';
  target.approvedBy = req.user!.fullName;
  target.executedAt = now;

  const timeline = JSON.parse(existing.timeline_json || '[]');
  timeline.push({
    ts: now,
    actor: req.user!.fullName,
    phase: existing.status,
    detail: `Approved & executed simulated response action: ${target.action}`,
  });

  await db.query(
    'UPDATE incidents SET response_actions_json = $1, timeline_json = $2, updated_at = $3 WHERE id = $4',
    [JSON.stringify(actions), JSON.stringify(timeline), now, existing.id]
  );

  await recordAuditLog({
    user: req.user,
    action: 'RESPONSE_ACTION_APPROVED',
    entityType: 'INCIDENT',
    recordId: existing.incident_code,
    previousValue: prevStatus,
    newValue: { actionId: target.id, action: target.action, status: 'EXECUTED' },
    ipAddress: req.ip,
  });

  res.json({ responseActions: actions, timeline });
});

incidentsRouter.post('/:id/notify-client', requirePermission('incidents:manage'), async (req, res) => {
  const db = getDb();
  const { channel = 'Client Executive Bridge', recipient = 'Catherine Brooks (CISO)', summary } = req.body || {};
  if (!summary) {
    res.status(400).json({ error: 'Communication summary is required' });
    return;
  }
  const existing = await db.queryOne<any>('SELECT * FROM incidents WHERE id = $1', [req.params.id]);
  if (!existing) {
    res.status(404).json({ error: 'Incident not found' });
    return;
  }
  const now = new Date().toISOString();
  const comms = JSON.parse(existing.communication_history_json || '[]');
  comms.unshift({ ts: now, channel, recipient, sender: req.user!.fullName, summary });

  await db.query(
    'UPDATE incidents SET communication_history_json = $1, client_notified = 1, updated_at = $2 WHERE id = $3',
    [JSON.stringify(comms), now, existing.id]
  );

  await recordAuditLog({
    user: req.user,
    action: 'CLIENT_NOTIFIED',
    entityType: 'INCIDENT',
    recordId: existing.incident_code,
    newValue: { channel, recipient, summary },
    ipAddress: req.ip,
  });

  res.json({ communicationHistory: comms, clientNotified: true });
});

incidentsRouter.post('/:id/pir', requirePermission('incidents:manage'), async (req, res) => {
  const db = getDb();
  const { rootCause, lessonsLearned, followUpActions } = req.body || {};
  const existing = await db.queryOne<any>('SELECT * FROM incidents WHERE id = $1', [req.params.id]);
  if (!existing) {
    res.status(404).json({ error: 'Incident not found' });
    return;
  }
  const now = new Date().toISOString();
  const pir = {
    rootCause: rootCause || '',
    lessonsLearned: lessonsLearned || '',
    followUpActions: followUpActions || '',
    completedBy: req.user!.fullName,
    completedAt: now,
  };

  await db.query('UPDATE incidents SET post_incident_review_json = $1, updated_at = $2 WHERE id = $3', [
    JSON.stringify(pir),
    now,
    existing.id,
  ]);

  await recordAuditLog({
    user: req.user,
    action: 'INCIDENT_PIR_SAVED',
    entityType: 'INCIDENT',
    recordId: existing.incident_code,
    newValue: pir,
    ipAddress: req.ip,
  });

  res.json({ postIncidentReview: pir });
});
