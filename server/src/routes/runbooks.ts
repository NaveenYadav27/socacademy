import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/adapter.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { recordAuditLog } from '../middleware/audit.js';

export const runbooksRouter = Router();
runbooksRouter.use(authenticate);

runbooksRouter.get('/', async (_req, res) => {
  const db = getDb();
  const [rbRes, execRes, usersRes] = await Promise.all([
    db.query<any>('SELECT * FROM runbooks ORDER BY code ASC'),
    db.query<any>('SELECT * FROM runbook_executions ORDER BY started_at DESC'),
    db.query<any>('SELECT id, full_name FROM users'),
  ]);
  const userMap = Object.fromEntries(usersRes.rows.map((u) => [u.id, u.full_name]));

  const runbooks = rbRes.rows.map((r) => ({
    id: r.id,
    code: r.code,
    title: r.title,
    category: r.category,
    triggerCondition: r.trigger_condition,
    severity: r.severity,
    requiresApproval: Boolean(r.requires_approval),
    initialValidation: JSON.parse(r.initial_validation_json || '[]'),
    evidenceCollection: JSON.parse(r.evidence_collection_json || '[]'),
    investigationProcedure: JSON.parse(r.investigation_procedure_json || '[]'),
    decisionCriteria: JSON.parse(r.decision_criteria_json || '[]'),
    approvedResponseActions: JSON.parse(r.approved_response_actions_json || '[]'),
    escalationCriteria: JSON.parse(r.escalation_criteria_json || '[]'),
    communicationTemplate: r.communication_template,
    closureRequirements: JSON.parse(r.closure_requirements_json || '[]'),
    avgExecutionMinutes: r.avg_execution_minutes,
    successRate: r.success_rate,
  }));

  const executions = execRes.rows.map((e) => ({
    ...e,
    executedByName: userMap[e.executed_by] || e.executed_by,
    approvedByName: e.approved_by ? userMap[e.approved_by] || e.approved_by : null,
    completedSteps: JSON.parse(e.completed_steps_json || '[]'),
    approvalRequired: Boolean(e.approval_required),
  }));

  res.json({ runbooks, executions });
});

runbooksRouter.post('/:id/execute', requirePermission('runbooks:execute'), async (req, res) => {
  const db = getDb();
  const rb = await db.queryOne<any>('SELECT * FROM runbooks WHERE id = $1', [req.params.id]);
  if (!rb) {
    res.status(404).json({ error: 'Runbook not found' });
    return;
  }
  const { linkedEntityType = 'INCIDENT', linkedEntityId = 'inc-101', notes = '' } = req.body || {};
  const id = `rbx-${uuidv4().slice(0, 8)}`;
  const now = new Date().toISOString();
  const status = rb.requires_approval ? 'AWAITING_APPROVAL' : 'IN_PROGRESS';

  await db.query(
    `INSERT INTO runbook_executions (
      id, runbook_id, runbook_title, linked_entity_type, linked_entity_id, executed_by,
      status, completed_steps_json, approval_required, notes, started_at
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
    [
      id,
      rb.id,
      rb.title,
      linkedEntityType,
      linkedEntityId,
      req.user!.id,
      status,
      JSON.stringify(['Initial Validation', 'Evidence Collection']),
      rb.requires_approval,
      notes || `Initiated ${rb.code} against ${linkedEntityId} (Simulated safe mode).`,
      now,
    ]
  );

  await recordAuditLog({
    user: req.user,
    action: 'RUNBOOK_EXECUTION_STARTED',
    entityType: 'RUNBOOK_EXECUTION',
    recordId: id,
    newValue: { runbookCode: rb.code, status, linkedEntityId },
    ipAddress: req.ip,
  });

  const saved = await db.queryOne<any>('SELECT * FROM runbook_executions WHERE id = $1', [id]);
  res.status(201).json({ execution: saved });
});

runbooksRouter.post('/executions/:execId/approve', requirePermission('runbooks:approve'), async (req, res) => {
  const db = getDb();
  const { approve = true, notes } = req.body || {};
  const existing = await db.queryOne<any>('SELECT * FROM runbook_executions WHERE id = $1', [req.params.execId]);
  if (!existing) {
    res.status(404).json({ error: 'Runbook execution not found' });
    return;
  }
  const now = new Date().toISOString();
  const nextStatus = approve ? 'APPROVED' : 'REJECTED';
  const steps = JSON.parse(existing.completed_steps_json || '[]');
  if (approve && !steps.includes('Response Actions Approved')) {
    steps.push('Response Actions Approved');
  }

  await db.query(
    `UPDATE runbook_executions SET status = $1, approved_by = $2, approved_at = $3, completed_steps_json = $4, notes = $5 WHERE id = $6`,
    [nextStatus, req.user!.id, now, JSON.stringify(steps), notes || existing.notes, existing.id]
  );

  await recordAuditLog({
    user: req.user,
    action: approve ? 'RUNBOOK_APPROVED' : 'RUNBOOK_REJECTED',
    entityType: 'RUNBOOK_EXECUTION',
    recordId: existing.id,
    previousValue: existing.status,
    newValue: nextStatus,
    ipAddress: req.ip,
  });

  const updated = await db.queryOne<any>('SELECT * FROM runbook_executions WHERE id = $1', [existing.id]);
  res.json({ execution: updated });
});

runbooksRouter.post('/executions/:execId/complete', requirePermission('runbooks:execute'), async (req, res) => {
  const db = getDb();
  const existing = await db.queryOne<any>('SELECT * FROM runbook_executions WHERE id = $1', [req.params.execId]);
  if (!existing) {
    res.status(404).json({ error: 'Runbook execution not found' });
    return;
  }
  if (existing.approval_required && !existing.approved_by) {
    res.status(400).json({ error: 'SOC Lead or IR Lead approval is required before completing this runbook' });
    return;
  }
  const now = new Date().toISOString();
  const steps = JSON.parse(existing.completed_steps_json || '[]');
  if (!steps.includes('Closure Verified')) steps.push('Closure Verified');

  await db.query(
    `UPDATE runbook_executions SET status = 'COMPLETED', completed_steps_json = $1, completed_at = $2 WHERE id = $3`,
    [JSON.stringify(steps), now, existing.id]
  );

  await recordAuditLog({
    user: req.user,
    action: 'RUNBOOK_COMPLETED',
    entityType: 'RUNBOOK_EXECUTION',
    recordId: existing.id,
    previousValue: existing.status,
    newValue: 'COMPLETED',
    ipAddress: req.ip,
  });

  const updated = await db.queryOne<any>('SELECT * FROM runbook_executions WHERE id = $1', [existing.id]);
  res.json({ execution: updated });
});
