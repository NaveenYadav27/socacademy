import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/adapter.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { recordAuditLog } from '../middleware/audit.js';
import { evaluateAlertSla, getSlaPolicyMap } from '../services/slaEngine.js';
import { socEventBus } from '../services/eventBus.js';

export const alertsRouter = Router();
alertsRouter.use(authenticate);

const VALID_ALERT_STATUSES = ['NEW', 'ACKNOWLEDGED', 'TRIAGING', 'INVESTIGATING', 'ESCALATED', 'RESOLVED', 'CLOSED'];

function hydrateAlert(row: any, policies: Record<string, any>, usersMap: Record<string, any>) {
  return {
    ...row,
    enrichment: JSON.parse(row.enrichment_json || '{}'),
    rawEvent: JSON.parse(row.raw_event_json || '{}'),
    notes: JSON.parse(row.notes_json || '[]'),
    isSuppressed: Boolean(row.is_suppressed),
    isFalsePositive: Boolean(row.is_false_positive),
    isSimulated: Boolean(row.is_simulated),
    assigneeName: row.assigned_to ? usersMap[row.assigned_to]?.full_name || row.assigned_to : null,
    assigneeTier: row.assigned_to ? usersMap[row.assigned_to]?.tier || null : null,
    sla: evaluateAlertSla(row, policies),
  };
}

alertsRouter.get('/', async (req, res) => {
  const db = getDb();
  const { severity, status, assignedTo, search } = req.query;
  const policies = await getSlaPolicyMap();
  const [alertsRes, usersRes] = await Promise.all([
    db.query<any>('SELECT * FROM alerts ORDER BY event_timestamp DESC'),
    db.query<any>('SELECT id, full_name, tier FROM users'),
  ]);

  const usersMap: Record<string, any> = {};
  for (const u of usersRes.rows) usersMap[u.id] = u;

  let items = alertsRes.rows.map((r) => hydrateAlert(r, policies, usersMap));

  if (severity && severity !== 'ALL') items = items.filter((a) => a.severity === severity);
  if (status && status !== 'ALL') items = items.filter((a) => a.status === status);
  if (assignedTo === 'UNASSIGNED') items = items.filter((a) => !a.assigned_to);
  else if (assignedTo && assignedTo !== 'ALL') items = items.filter((a) => a.assigned_to === assignedTo);
  if (search) {
    const q = String(search).toLowerCase();
    items = items.filter(
      (a) =>
        a.alert_code.toLowerCase().includes(q) ||
        a.title.toLowerCase().includes(q) ||
        (a.hostname || '').toLowerCase().includes(q) ||
        (a.user_identity || '').toLowerCase().includes(q) ||
        (a.detection_rule || '').toLowerCase().includes(q)
    );
  }

  res.json({ alerts: items, total: items.length });
});

alertsRouter.get('/:id', async (req, res) => {
  const db = getDb();
  const row = await db.queryOne<any>('SELECT * FROM alerts WHERE id = $1', [req.params.id]);
  if (!row) {
    res.status(404).json({ error: 'Alert not found' });
    return;
  }
  const policies = await getSlaPolicyMap();
  const usersRes = await db.query<any>('SELECT id, full_name, tier FROM users');
  const usersMap: Record<string, any> = {};
  for (const u of usersRes.rows) usersMap[u.id] = u;

  const correlatedRes = row.correlation_id
    ? await db.query<any>('SELECT id, alert_code, title, severity, status, event_timestamp FROM alerts WHERE correlation_id = $1 AND id != $2', [row.correlation_id, row.id])
    : { rows: [] };

  res.json({
    alert: hydrateAlert(row, policies, usersMap),
    correlatedEvents: correlatedRes.rows,
  });
});

alertsRouter.patch('/:id/assign', requirePermission('alerts:assign'), async (req, res) => {
  const db = getDb();
  const { assignedTo } = req.body || {};
  const existing = await db.queryOne<any>('SELECT * FROM alerts WHERE id = $1', [req.params.id]);
  if (!existing) {
    res.status(404).json({ error: 'Alert not found' });
    return;
  }
  const now = new Date().toISOString();
  const nextStatus = existing.status === 'NEW' ? 'ACKNOWLEDGED' : existing.status;
  const ackAt = existing.acknowledged_at || now;

  await db.query(
    'UPDATE alerts SET assigned_to = $1, status = $2, acknowledged_at = $3, updated_at = $4 WHERE id = $5',
    [assignedTo || null, nextStatus, ackAt, now, existing.id]
  );

  await recordAuditLog({
    user: req.user,
    action: 'ALERT_ASSIGNED',
    entityType: 'ALERT',
    recordId: existing.alert_code,
    previousValue: existing.assigned_to || 'UNASSIGNED',
    newValue: assignedTo || 'UNASSIGNED',
    ipAddress: req.ip,
  });

  socEventBus.publish({ type: 'ALERT_UPDATED', recordId: existing.id, summary: `${existing.alert_code} assigned`, timestamp: now });
  const updated = await db.queryOne<any>('SELECT * FROM alerts WHERE id = $1', [existing.id]);
  const policies = await getSlaPolicyMap();
  const usersRes = await db.query<any>('SELECT id, full_name, tier FROM users');
  const usersMap: Record<string, any> = Object.fromEntries(usersRes.rows.map((u) => [u.id, u]));
  res.json({ alert: hydrateAlert(updated, policies, usersMap) });
});

alertsRouter.patch('/:id/status', requirePermission('alerts:triage'), async (req, res) => {
  const db = getDb();
  const { status, resolutionEvidence, isFalsePositive, isSuppressed } = req.body || {};
  if (!VALID_ALERT_STATUSES.includes(status)) {
    res.status(400).json({ error: `Invalid alert status. Allowed: ${VALID_ALERT_STATUSES.join(', ')}` });
    return;
  }
  const existing = await db.queryOne<any>('SELECT * FROM alerts WHERE id = $1', [req.params.id]);
  if (!existing) {
    res.status(404).json({ error: 'Alert not found' });
    return;
  }
  if (status === 'CLOSED' && !resolutionEvidence && !existing.resolution_evidence) {
    res.status(400).json({ error: 'Resolution evidence is required to close an alert' });
    return;
  }

  const now = new Date().toISOString();
  const ackAt = existing.acknowledged_at || (status !== 'NEW' ? now : null);
  const triagedAt = existing.triaged_at || (['TRIAGING', 'INVESTIGATING', 'ESCALATED', 'RESOLVED', 'CLOSED'].includes(status) ? now : null);
  const resolvedAt = status === 'RESOLVED' || status === 'CLOSED' ? existing.resolved_at || now : existing.resolved_at;
  const closedAt = status === 'CLOSED' ? now : existing.closed_at;

  await db.query(
    `UPDATE alerts SET status = $1, acknowledged_at = $2, triaged_at = $3, resolved_at = $4, closed_at = $5,
      resolution_evidence = $6, is_false_positive = $7, is_suppressed = $8, updated_at = $9
     WHERE id = $10`,
    [
      status,
      ackAt,
      triagedAt,
      resolvedAt,
      closedAt,
      resolutionEvidence ?? existing.resolution_evidence,
      isFalsePositive !== undefined ? (isFalsePositive ? 1 : 0) : existing.is_false_positive,
      isSuppressed !== undefined ? (isSuppressed ? 1 : 0) : existing.is_suppressed,
      now,
      existing.id,
    ]
  );

  await recordAuditLog({
    user: req.user,
    action: status === 'CLOSED' ? 'ALERT_CLOSED' : 'ALERT_STATUS_CHANGED',
    entityType: 'ALERT',
    recordId: existing.alert_code,
    previousValue: existing.status,
    newValue: { status, isFalsePositive, isSuppressed, resolutionEvidence },
    ipAddress: req.ip,
  });

  const updated = await db.queryOne<any>('SELECT * FROM alerts WHERE id = $1', [existing.id]);
  const policies = await getSlaPolicyMap();
  const usersRes = await db.query<any>('SELECT id, full_name, tier FROM users');
  const usersMap: Record<string, any> = Object.fromEntries(usersRes.rows.map((u) => [u.id, u]));
  res.json({ alert: hydrateAlert(updated, policies, usersMap) });
});

alertsRouter.patch('/:id/severity', requirePermission('alerts:severity'), async (req, res) => {
  const db = getDb();
  const { severity, justification } = req.body || {};
  if (!['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].includes(severity)) {
    res.status(400).json({ error: 'Invalid severity' });
    return;
  }
  if (!justification || String(justification).trim().length < 5) {
    res.status(400).json({ error: 'Documented justification (min 5 chars) is required to change severity' });
    return;
  }
  const existing = await db.queryOne<any>('SELECT * FROM alerts WHERE id = $1', [req.params.id]);
  if (!existing) {
    res.status(404).json({ error: 'Alert not found' });
    return;
  }

  const prioMap: Record<string, string> = { CRITICAL: 'P1', HIGH: 'P2', MEDIUM: 'P3', LOW: 'P4' };
  const now = new Date().toISOString();
  await db.query(
    'UPDATE alerts SET severity = $1, priority = $2, severity_justification = $3, updated_at = $4 WHERE id = $5',
    [severity, prioMap[severity], String(justification).trim(), now, existing.id]
  );

  await recordAuditLog({
    user: req.user,
    action: 'ALERT_SEVERITY_CHANGED',
    entityType: 'ALERT',
    recordId: existing.alert_code,
    previousValue: existing.severity,
    newValue: { severity, justification },
    ipAddress: req.ip,
  });

  const updated = await db.queryOne<any>('SELECT * FROM alerts WHERE id = $1', [existing.id]);
  const policies = await getSlaPolicyMap();
  const usersRes = await db.query<any>('SELECT id, full_name, tier FROM users');
  const usersMap: Record<string, any> = Object.fromEntries(usersRes.rows.map((u) => [u.id, u]));
  res.json({ alert: hydrateAlert(updated, policies, usersMap) });
});

alertsRouter.post('/:id/notes', requirePermission('alerts:triage'), async (req, res) => {
  const db = getDb();
  const { text } = req.body || {};
  if (!text || !String(text).trim()) {
    res.status(400).json({ error: 'Note text is required' });
    return;
  }
  const existing = await db.queryOne<any>('SELECT * FROM alerts WHERE id = $1', [req.params.id]);
  if (!existing) {
    res.status(404).json({ error: 'Alert not found' });
    return;
  }
  const notes = JSON.parse(existing.notes_json || '[]');
  const now = new Date().toISOString();
  notes.unshift({ ts: now, author: req.user!.fullName, role: req.user!.roleCode, text: String(text).trim() });

  await db.query('UPDATE alerts SET notes_json = $1, updated_at = $2 WHERE id = $3', [JSON.stringify(notes), now, existing.id]);
  await recordAuditLog({
    user: req.user,
    action: 'ALERT_NOTE_ADDED',
    entityType: 'ALERT',
    recordId: existing.alert_code,
    newValue: String(text).trim(),
    ipAddress: req.ip,
  });
  res.json({ notes });
});

alertsRouter.post('/:id/escalate', requirePermission('alerts:escalate'), async (req, res) => {
  const db = getDb();
  const { targetTier = 'L2', reason, createIncident = true } = req.body || {};
  const existing = await db.queryOne<any>('SELECT * FROM alerts WHERE id = $1', [req.params.id]);
  if (!existing) {
    res.status(404).json({ error: 'Alert not found' });
    return;
  }

  const now = new Date().toISOString();
  let incidentId = existing.incident_id;
  let incidentCode: string | null = null;
  let jiraKey = existing.jira_ticket_key;

  // Pick a target analyst from requested tier
  const tierAnalyst = await db.queryOne<any>(
    `SELECT id, full_name FROM users WHERE tier = $1 AND availability != 'OFF_SHIFT' ORDER BY sla_score DESC LIMIT 1`,
    [targetTier === 'IR' ? 'IR' : targetTier]
  );

  if (createIncident && !incidentId) {
    incidentId = `inc-${uuidv4().slice(0, 8)}`;
    incidentCode = `INC-2026-${Math.floor(4500 + Math.random() * 4500)}`;
    jiraKey = jiraKey || `SOC-${Math.floor(5000 + Math.random() * 4000)}`;

    await db.query(
      `INSERT INTO jira_tickets (id, ticket_key, title, ticket_type, priority, status, assignee_name, reporter_name, linked_entity_type, linked_entity_id, is_simulated, created_at, updated_at)
       VALUES ($1,$2,$3,'INCIDENT',$4,'OPEN',$5,$6,'INCIDENT',$7,1,$8,$8)`,
      [`jra-${uuidv4().slice(0, 6)}`, jiraKey, existing.title, existing.priority, tierAnalyst?.full_name || 'Marcus Vance', req.user!.fullName, incidentId, now]
    );

    const handoffPackage = {
      escalatedFromAlert: existing.alert_code,
      reason: reason || `Escalated to ${targetTier} for formal incident investigation`,
      detectionRule: existing.detection_rule,
      sourceIp: existing.source_ip,
      hostname: existing.hostname,
      preparedBy: req.user!.fullName,
      preparedAt: now,
    };

    await db.query(
      `INSERT INTO incidents (
        id, incident_code, title, description, scenario_tag, severity, priority, status,
        detection_source, asset_id, affected_asset, business_impact, assigned_to, commander_id,
        current_tier, jira_ticket_key, timeline_json, evidence_json, iocs_json,
        response_actions_json, escalation_history_json, communication_history_json,
        handoff_package_json, post_incident_review_json, client_notified, is_simulated,
        detected_at, acknowledged_at, created_at, updated_at
      ) VALUES ($1,$2,$3,$4,'ESCALATED_ALERT',$5,$6,'TRIAGED',$7,$8,$9,$10,$11,'usr-lead-1',$12,$13,$14,'[]',$15,'[]',$16,'[]',$17,'{}',0,1,$18,$19,$19,$19)`,
      [
        incidentId,
        incidentCode,
        existing.title,
        existing.description,
        existing.severity,
        existing.priority,
        existing.source_system,
        existing.asset_id,
        existing.hostname || existing.user_identity || 'Enterprise Asset',
        `Escalated from SIEM alert ${existing.alert_code} (${existing.mitre_tactic || 'Threat Detection'}).`,
        tierAnalyst?.id || existing.assigned_to || 'usr-l2-1',
        targetTier,
        jiraKey,
        JSON.stringify([{ ts: now, actor: req.user!.fullName, phase: 'TRIAGED', detail: `Escalated alert ${existing.alert_code} to ${targetTier}: ${reason || 'Requires deeper investigation'}` }]),
        JSON.stringify(existing.source_ip ? [{ type: 'IPv4', value: existing.source_ip, confidence: 'HIGH', context: existing.detection_rule }] : []),
        JSON.stringify([{ ts: now, fromTier: req.user!.tier, toTier: targetTier, by: req.user!.fullName, reason: reason || 'Escalated from SIEM Operations' }]),
        JSON.stringify(handoffPackage),
        existing.event_timestamp,
        now,
      ]
    );
  }

  const notes = JSON.parse(existing.notes_json || '[]');
  notes.unshift({
    ts: now,
    author: req.user!.fullName,
    text: `Escalated to ${targetTier}${incidentCode ? ` & created Incident ${incidentCode}` : ''}. Reason: ${reason || 'Meets escalation threshold.'}`,
  });

  await db.query(
    `UPDATE alerts SET status = 'ESCALATED', escalated_to_tier = $1, assigned_to = $2, incident_id = $3,
      jira_ticket_key = $4, acknowledged_at = COALESCE(acknowledged_at, $5), triaged_at = COALESCE(triaged_at, $5),
      notes_json = $6, updated_at = $5
     WHERE id = $7`,
    [targetTier, tierAnalyst?.id || existing.assigned_to, incidentId, jiraKey, now, JSON.stringify(notes), existing.id]
  );

  await recordAuditLog({
    user: req.user,
    action: 'ALERT_ESCALATED',
    entityType: 'ALERT',
    recordId: existing.alert_code,
    previousValue: existing.status,
    newValue: { targetTier, incidentId, incidentCode, jiraKey, reason },
    ipAddress: req.ip,
  });

  socEventBus.publish({
    type: 'ALERT_ESCALATED',
    recordId: existing.id,
    summary: `${existing.alert_code} escalated to ${targetTier}${incidentCode ? ` (${incidentCode})` : ''}`,
    severity: existing.severity,
    timestamp: now,
  });

  const updated = await db.queryOne<any>('SELECT * FROM alerts WHERE id = $1', [existing.id]);
  const policies = await getSlaPolicyMap();
  const usersRes = await db.query<any>('SELECT id, full_name, tier FROM users');
  const usersMap: Record<string, any> = Object.fromEntries(usersRes.rows.map((u) => [u.id, u]));
  res.json({ alert: hydrateAlert(updated, policies, usersMap), incidentId, incidentCode, jiraKey });
});
