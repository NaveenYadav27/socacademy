import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/adapter.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { recordAuditLog } from '../middleware/audit.js';

export const teamRouter = Router();
teamRouter.use(authenticate);

teamRouter.get('/', async (_req, res) => {
  const db = getDb();
  const [usersRes, teamsRes, alertsRes, incRes, coachingRes] = await Promise.all([
    db.query<any>("SELECT * FROM users WHERE role_code NOT IN ('CLIENT_VIEWER','ADMINISTRATOR') ORDER BY tier ASC, full_name ASC"),
    db.query<any>('SELECT * FROM teams'),
    db.query<any>("SELECT id, alert_code, title, severity, status, assigned_to FROM alerts WHERE status NOT IN ('RESOLVED','CLOSED')"),
    db.query<any>("SELECT id, incident_code, title, priority, status, assigned_to FROM incidents WHERE status != 'CLOSED'"),
    db.query<any>(
      `SELECT c.*, u.full_name as author_name
       FROM coaching_notes c LEFT JOIN users u ON c.author_id = u.id
       ORDER BY c.created_at DESC`
    ),
  ]);

  const teamMap = Object.fromEntries(teamsRes.rows.map((t) => [t.id, t]));
  const members = usersRes.rows.map((u) => {
    const activeAlerts = alertsRes.rows.filter((a) => a.assigned_to === u.id);
    const activeIncidents = incRes.rows.filter((i) => i.assigned_to === u.id);
    const totalAssigned = activeAlerts.length + activeIncidents.length;
    const utilizationPct = u.max_capacity > 0 ? Math.round((totalAssigned / u.max_capacity) * 100) : 0;
    const coaching = coachingRes.rows.filter((c) => c.analyst_id === u.id);
    return {
      id: u.id,
      email: u.email,
      fullName: u.full_name,
      title: u.title,
      roleCode: u.role_code,
      tier: u.tier,
      region: u.region,
      shiftName: u.shift_name,
      teamName: u.team_id ? teamMap[u.team_id]?.name || u.team_id : 'Global SOC',
      availability: u.availability,
      maxCapacity: u.max_capacity,
      activeAlerts,
      activeIncidents,
      activeInvestigationsCount: activeIncidents.length + activeAlerts.filter((a) => ['TRIAGING', 'INVESTIGATING', 'ESCALATED'].includes(a.status)).length,
      assignedTicketsCount: totalAssigned,
      utilizationPct,
      overloaded: u.max_capacity > 0 && totalAssigned >= u.max_capacity,
      slaScore: u.sla_score,
      qualityScore: u.quality_score,
      escalationsHandled: u.escalations_handled,
      trainingProgress: u.training_progress,
      onboardingStatus: u.onboarding_status,
      skills: JSON.parse(u.skills_json || '[]'),
      coachingNotes: coaching,
    };
  });

  const structure = {
    socLeads: members.filter((m) => m.tier === 'LEAD').length,
    l1Analysts: members.filter((m) => m.tier === 'L1').length,
    l2Analysts: members.filter((m) => m.tier === 'L2').length,
    l3Engineers: members.filter((m) => m.tier === 'L3').length,
    irLeads: members.filter((m) => m.tier === 'IR').length,
    overloadedCount: members.filter((m) => m.overloaded).length,
  };

  res.json({ structure, teams: teamsRes.rows, members });
});

teamRouter.patch('/:id', requirePermission('team:manage'), async (req, res) => {
  const db = getDb();
  const existing = await db.queryOne<any>('SELECT * FROM users WHERE id = $1', [req.params.id]);
  if (!existing) {
    res.status(404).json({ error: 'Team member not found' });
    return;
  }
  const { availability, shiftName, maxCapacity, onboardingStatus, trainingProgress } = req.body || {};
  await db.query(
    `UPDATE users SET availability = $1, shift_name = $2, max_capacity = $3, onboarding_status = $4, training_progress = $5 WHERE id = $6`,
    [
      availability || existing.availability,
      shiftName || existing.shift_name,
      maxCapacity !== undefined ? Number(maxCapacity) : existing.max_capacity,
      onboardingStatus || existing.onboarding_status,
      trainingProgress !== undefined ? Number(trainingProgress) : existing.training_progress,
      existing.id,
    ]
  );

  await recordAuditLog({
    user: req.user,
    action: 'TEAM_MEMBER_UPDATED',
    entityType: 'USER',
    recordId: existing.id,
    previousValue: { availability: existing.availability, shift: existing.shift_name, onboarding: existing.onboarding_status },
    newValue: { availability: availability || existing.availability, shift: shiftName || existing.shift_name, onboarding: onboardingStatus || existing.onboarding_status },
    ipAddress: req.ip,
  });

  const updated = await db.queryOne<any>('SELECT * FROM users WHERE id = $1', [existing.id]);
  res.json({ member: updated });
});

teamRouter.post('/:id/coaching', requirePermission('team:coach'), async (req, res) => {
  const db = getDb();
  const { category = 'QUALITY', rating = 4, feedback, actionPlan } = req.body || {};
  if (!feedback || !String(feedback).trim()) {
    res.status(400).json({ error: 'Coaching feedback is required' });
    return;
  }
  const analyst = await db.queryOne<any>('SELECT id, full_name FROM users WHERE id = $1', [req.params.id]);
  if (!analyst) {
    res.status(404).json({ error: 'Analyst not found' });
    return;
  }

  const id = `cch-${uuidv4().slice(0, 8)}`;
  const now = new Date().toISOString();
  await db.query(
    `INSERT INTO coaching_notes (id, analyst_id, author_id, category, rating, feedback, action_plan, created_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [id, analyst.id, req.user!.id, category, Number(rating), String(feedback).trim(), actionPlan || '', now]
  );

  await recordAuditLog({
    user: req.user,
    action: 'COACHING_FEEDBACK_RECORDED',
    entityType: 'USER',
    recordId: analyst.id,
    newValue: { category, rating, feedback },
    ipAddress: req.ip,
  });

  res.status(201).json({
    coaching: { id, analyst_id: analyst.id, author_name: req.user!.fullName, category, rating: Number(rating), feedback, action_plan: actionPlan || '', created_at: now },
  });
});

teamRouter.post('/reassign', requirePermission('alerts:assign'), async (req, res) => {
  const db = getDb();
  const { entityType, entityId, toUserId } = req.body || {};
  if (!entityType || !entityId || !toUserId) {
    res.status(400).json({ error: 'entityType (ALERT|INCIDENT), entityId, and toUserId are required' });
    return;
  }
  const now = new Date().toISOString();
  if (entityType === 'ALERT') {
    const existing = await db.queryOne<any>('SELECT * FROM alerts WHERE id = $1', [entityId]);
    if (!existing) {
      res.status(404).json({ error: 'Alert not found' });
      return;
    }
    await db.query('UPDATE alerts SET assigned_to = $1, updated_at = $2 WHERE id = $3', [toUserId, now, entityId]);
    await recordAuditLog({
      user: req.user,
      action: 'TICKET_REASSIGNED',
      entityType: 'ALERT',
      recordId: existing.alert_code,
      previousValue: existing.assigned_to || 'UNASSIGNED',
      newValue: toUserId,
      ipAddress: req.ip,
    });
  } else if (entityType === 'INCIDENT') {
    const existing = await db.queryOne<any>('SELECT * FROM incidents WHERE id = $1', [entityId]);
    if (!existing) {
      res.status(404).json({ error: 'Incident not found' });
      return;
    }
    await db.query('UPDATE incidents SET assigned_to = $1, updated_at = $2 WHERE id = $3', [toUserId, now, entityId]);
    await recordAuditLog({
      user: req.user,
      action: 'TICKET_REASSIGNED',
      entityType: 'INCIDENT',
      recordId: existing.incident_code,
      previousValue: existing.assigned_to || 'UNASSIGNED',
      newValue: toUserId,
      ipAddress: req.ip,
    });
  } else {
    res.status(400).json({ error: 'Unsupported entityType' });
    return;
  }
  res.json({ success: true, entityType, entityId, toUserId });
});
