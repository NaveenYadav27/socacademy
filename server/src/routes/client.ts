import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/adapter.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { recordAuditLog } from '../middleware/audit.js';
import { computeExecutiveDashboard } from '../services/metricsService.js';
import { generateCsvReport, generatePdfReport, ReportType } from '../services/reportService.js';

export const clientRouter = Router();
clientRouter.use(authenticate);

clientRouter.get('/governance', async (_req, res) => {
  const db = getDb();
  const [profile, stakeholdersRes, reviewsRes, risksRes, actionsRes, reportsRes, exec] = await Promise.all([
    db.queryOne<any>('SELECT * FROM client_profiles LIMIT 1'),
    db.query<any>('SELECT * FROM client_stakeholders ORDER BY escalation_tier ASC'),
    db.query<any>('SELECT * FROM client_reviews ORDER BY scheduled_date ASC'),
    db.query<any>('SELECT * FROM risk_register ORDER BY severity ASC'),
    db.query<any>('SELECT * FROM client_actions ORDER BY priority ASC, due_date ASC'),
    db.query<any>(
      `SELECT r.*, u.full_name as generated_by_name
       FROM client_reports r LEFT JOIN users u ON r.generated_by = u.id
       ORDER BY r.created_at DESC LIMIT 20`
    ),
    computeExecutiveDashboard(),
  ]);

  res.json({
    profile,
    stakeholders: stakeholdersRes.rows,
    reviews: reviewsRes.rows.map((r) => ({
      ...r,
      highlights: JSON.parse(r.highlights_json || '[]'),
      decisions: JSON.parse(r.decisions_json || '[]'),
    })),
    riskRegister: risksRes.rows,
    actionItems: actionsRes.rows,
    reportsHistory: reportsRes.rows,
    livePostureSummary: exec.kpis,
  });
});

clientRouter.post('/actions', requirePermission('client:manage'), async (req, res) => {
  const db = getDb();
  const { title, owner, dueDate, priority = 'P2', decisionNote = '' } = req.body || {};
  if (!title || !owner) {
    res.status(400).json({ error: 'title and owner are required' });
    return;
  }
  const id = `cact-${uuidv4().slice(0, 8)}`;
  const now = new Date().toISOString();
  const due = dueDate || new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10);

  await db.query(
    `INSERT INTO client_actions (id, title, owner, due_date, priority, status, decision_note, created_at, updated_at)
     VALUES ($1,$2,$3,$4,$5,'OPEN',$6,$7,$7)`,
    [id, title, owner, due, priority, decisionNote, now]
  );

  await recordAuditLog({
    user: req.user,
    action: 'CLIENT_ACTION_CREATED',
    entityType: 'CLIENT_ACTION',
    recordId: id,
    newValue: { title, owner, priority },
    ipAddress: req.ip,
  });

  const created = await db.queryOne<any>('SELECT * FROM client_actions WHERE id = $1', [id]);
  res.status(201).json({ actionItem: created });
});

clientRouter.patch('/actions/:id', requirePermission('client:manage'), async (req, res) => {
  const db = getDb();
  const existing = await db.queryOne<any>('SELECT * FROM client_actions WHERE id = $1', [req.params.id]);
  if (!existing) {
    res.status(404).json({ error: 'Action item not found' });
    return;
  }
  const { status, decisionNote } = req.body || {};
  const now = new Date().toISOString();
  await db.query(
    'UPDATE client_actions SET status = $1, decision_note = $2, updated_at = $3 WHERE id = $4',
    [status || existing.status, decisionNote ?? existing.decision_note, now, existing.id]
  );
  await recordAuditLog({
    user: req.user,
    action: 'CLIENT_ACTION_UPDATED',
    entityType: 'CLIENT_ACTION',
    recordId: existing.id,
    previousValue: existing.status,
    newValue: status || existing.status,
    ipAddress: req.ip,
  });
  const updated = await db.queryOne<any>('SELECT * FROM client_actions WHERE id = $1', [existing.id]);
  res.json({ actionItem: updated });
});

clientRouter.post('/risks', requirePermission('client:manage'), async (req, res) => {
  const db = getDb();
  const { title, category = 'Cloud Security', severity = 'HIGH', likelihood = 'MEDIUM', impact = 'HIGH', owner, mitigationPlan, targetDate } = req.body || {};
  if (!title || !owner) {
    res.status(400).json({ error: 'title and owner are required' });
    return;
  }
  const id = `rsk-${uuidv4().slice(0, 8)}`;
  const riskCode = `RSK-${Math.floor(100 + Math.random() * 899)}`;
  const now = new Date().toISOString();
  await db.query(
    `INSERT INTO risk_register (id, risk_code, title, category, severity, likelihood, impact, owner, mitigation_plan, status, target_date, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'OPEN',$10,$11)`,
    [id, riskCode, title, category, severity, likelihood, impact, owner, mitigationPlan || '', targetDate || now.slice(0, 10), now]
  );
  await recordAuditLog({
    user: req.user,
    action: 'RISK_REGISTER_CREATED',
    entityType: 'RISK',
    recordId: riskCode,
    newValue: { title, severity, owner },
    ipAddress: req.ip,
  });
  const created = await db.queryOne<any>('SELECT * FROM risk_register WHERE id = $1', [id]);
  res.status(201).json({ risk: created });
});

clientRouter.patch('/reviews/:id/approve', requirePermission('client:manage'), async (req, res) => {
  const db = getDb();
  const existing = await db.queryOne<any>('SELECT * FROM client_reviews WHERE id = $1', [req.params.id]);
  if (!existing) {
    res.status(404).json({ error: 'Review not found' });
    return;
  }
  await db.query("UPDATE client_reviews SET status = 'APPROVED', approved_by = $1 WHERE id = $2", [req.user!.fullName, existing.id]);
  await recordAuditLog({
    user: req.user,
    action: 'CLIENT_REVIEW_APPROVED',
    entityType: 'CLIENT_REVIEW',
    recordId: existing.id,
    previousValue: existing.status,
    newValue: 'APPROVED',
    ipAddress: req.ip,
  });
  const updated = await db.queryOne<any>('SELECT * FROM client_reviews WHERE id = $1', [existing.id]);
  res.json({ review: updated });
});

clientRouter.get('/reports/export', requirePermission('reports:export'), async (req, res) => {
  const reportType = (String(req.query.type || 'EXECUTIVE_SUMMARY').toUpperCase()) as ReportType;
  const format = String(req.query.format || 'PDF').toUpperCase();
  const db = getDb();
  const id = `rpt-${uuidv4().slice(0, 8)}`;
  const now = new Date().toISOString();

  if (format === 'CSV') {
    const { filename, content, snapshot } = await generateCsvReport(reportType);
    await db.query(
      `INSERT INTO client_reports (id, report_type, format, title, generated_by, metrics_snapshot_json, created_at)
       VALUES ($1,$2,'CSV',$3,$4,$5,$6)`,
      [id, reportType, filename, req.user!.id, JSON.stringify(snapshot), now]
    );
    await recordAuditLog({
      user: req.user,
      action: 'REPORT_EXPORTED',
      entityType: 'CLIENT_REPORT',
      recordId: id,
      newValue: { reportType, format: 'CSV', filename },
      ipAddress: req.ip,
    });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(content);
    return;
  }

  const { filename, buffer, snapshot } = await generatePdfReport(reportType);
  await db.query(
    `INSERT INTO client_reports (id, report_type, format, title, generated_by, metrics_snapshot_json, created_at)
     VALUES ($1,$2,'PDF',$3,$4,$5,$6)`,
    [id, reportType, filename, req.user!.id, JSON.stringify(snapshot), now]
  );
  await recordAuditLog({
    user: req.user,
    action: 'REPORT_EXPORTED',
    entityType: 'CLIENT_REPORT',
    recordId: id,
    newValue: { reportType, format: 'PDF', filename },
    ipAddress: req.ip,
  });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(buffer);
});
