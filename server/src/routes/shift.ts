import { Router } from 'express';
import { getDb } from '../db/adapter.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { recordAuditLog } from '../middleware/audit.js';
import { computeExecutiveDashboard } from '../services/metricsService.js';

export const shiftRouter = Router();
shiftRouter.use(authenticate);

shiftRouter.get('/workspace', async (_req, res) => {
  const db = getDb();
  const [tasksRes, handoversRes, exec, pendingRunbooksRes, openP1IncRes, unassignedAlertsRes] = await Promise.all([
    db.query<any>('SELECT * FROM shift_tasks ORDER BY phase ASC, sort_order ASC'),
    db.query<any>(
      `SELECT h.*, u1.full_name as outgoing_name, u2.full_name as incoming_name
       FROM shift_handovers h
       LEFT JOIN users u1 ON h.outgoing_lead_id = u1.id
       LEFT JOIN users u2 ON h.incoming_lead_id = u2.id
       ORDER BY h.created_at DESC LIMIT 3`
    ),
    computeExecutiveDashboard(),
    db.query<any>("SELECT * FROM runbook_executions WHERE status = 'AWAITING_APPROVAL' ORDER BY started_at DESC"),
    db.query<any>("SELECT id, incident_code, title, priority, status, affected_asset FROM incidents WHERE status != 'CLOSED' AND priority IN ('P1','P2') ORDER BY priority ASC"),
    db.query<any>("SELECT id, alert_code, title, severity, priority, status FROM alerts WHERE assigned_to IS NULL AND status NOT IN ('RESOLVED','CLOSED') ORDER BY priority ASC"),
  ]);

  const tasks = tasksRes.rows.map((t) => ({ ...t, completed: Boolean(t.completed) }));
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.completed).length;

  const byPhase = {
    START_OF_SHIFT: tasks.filter((t) => t.phase === 'START_OF_SHIFT'),
    DURING_SHIFT: tasks.filter((t) => t.phase === 'DURING_SHIFT'),
    END_OF_SHIFT: tasks.filter((t) => t.phase === 'END_OF_SHIFT'),
  };

  res.json({
    progress: {
      totalTasks,
      completedTasks,
      percent: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
    },
    phases: byPhase,
    liveContext: {
      kpis: exec.kpis,
      latestIncomingHandover: handoversRes.rows.find((h) => h.direction === 'INDIA_TO_US') || handoversRes.rows[0] || null,
      openP1P2Incidents: openP1IncRes.rows,
      unassignedAlerts: unassignedAlertsRes.rows,
      pendingRunbookApprovals: pendingRunbooksRes.rows,
      overloadedAnalysts: exec.teamWorkload.filter((a) => a.overloaded),
      availableAnalysts: exec.teamWorkload.filter((a) => a.availability === 'AVAILABLE' || a.availability === 'IN_INCIDENT'),
    },
  });
});

shiftRouter.patch('/tasks/:id/toggle', requirePermission('shift:manage'), async (req, res) => {
  const db = getDb();
  const task = await db.queryOne<any>('SELECT * FROM shift_tasks WHERE id = $1', [req.params.id]);
  if (!task) {
    res.status(404).json({ error: 'Shift task not found' });
    return;
  }
  const nextVal = task.completed ? 0 : 1;
  const now = new Date().toISOString();
  await db.query(
    'UPDATE shift_tasks SET completed = $1, completed_by = $2, completed_at = $3 WHERE id = $4',
    [nextVal, nextVal ? req.user!.fullName : null, nextVal ? now : null, task.id]
  );

  await recordAuditLog({
    user: req.user,
    action: nextVal ? 'SHIFT_TASK_COMPLETED' : 'SHIFT_TASK_REOPENED',
    entityType: 'SHIFT_TASK',
    recordId: task.id,
    previousValue: Boolean(task.completed),
    newValue: Boolean(nextVal),
    ipAddress: req.ip,
  });

  const updated = await db.queryOne<any>('SELECT * FROM shift_tasks WHERE id = $1', [task.id]);
  res.json({ task: { ...updated, completed: Boolean(updated.completed) } });
});
