import { Router } from 'express';
import { getDb } from '../db/adapter.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { recordAuditLog } from '../middleware/audit.js';

export const cloudRouter = Router();
cloudRouter.use(authenticate);

cloudRouter.get('/findings', async (req, res) => {
  const db = getDb();
  const { severity, status, resourceType, category } = req.query;
  const [findingsRes, usersRes] = await Promise.all([
    db.query<any>('SELECT * FROM cloud_findings ORDER BY risk_score DESC, detected_at DESC'),
    db.query<any>('SELECT id, full_name FROM users'),
  ]);
  const userMap = Object.fromEntries(usersRes.rows.map((u) => [u.id, u.full_name]));

  let findings = findingsRes.rows.map((f) => ({
    ...f,
    assignedName: f.assigned_to ? userMap[f.assigned_to] || f.assigned_to : null,
    isSimulated: Boolean(f.is_simulated),
  }));

  const openFindings = findings.filter((f) => !['RESOLVED', 'EXCEPTION_APPROVED'].includes(f.status));
  const avgRisk = openFindings.length > 0 ? openFindings.reduce((s, f) => s + Number(f.risk_score), 0) / openFindings.length : 12;
  const criticalCount = openFindings.filter((f) => f.severity === 'CRITICAL').length;
  const postureScore = Math.max(15, Math.min(100, Math.round(100 - avgRisk * 0.45 - criticalCount * 4)));

  if (severity && severity !== 'ALL') findings = findings.filter((f) => f.severity === severity);
  if (status && status !== 'ALL') findings = findings.filter((f) => f.status === status);
  if (resourceType && resourceType !== 'ALL') findings = findings.filter((f) => f.resource_type === resourceType);
  if (category && category !== 'ALL') findings = findings.filter((f) => f.category === category);

  const awsComponentSummary = [
    'IAM_USER', 'IAM_ROLE', 'IAM_POLICY', 'ACCESS_KEY', 'CLOUDTRAIL', 'SECURITY_GROUP', 'S3_BUCKET', 'EC2_INSTANCE', 'ROOT_ACCOUNT'
  ].map((rt) => ({
    resourceType: rt,
    total: findingsRes.rows.filter((f) => f.resource_type === rt).length,
    open: findingsRes.rows.filter((f) => f.resource_type === rt && f.status !== 'RESOLVED').length,
  }));

  res.json({
    postureScore,
    summary: {
      total: findingsRes.rows.length,
      open: openFindings.length,
      critical: criticalCount,
      publiclyExposed: openFindings.filter((f) => f.category === 'PUBLIC_EXPOSURE' || f.category === 'INTERNET_EXPOSURE').length,
      identityRisks: openFindings.filter((f) => f.category === 'EXCESSIVE_PERMISSIONS' || f.category === 'IDENTITY_RISK').length,
      exceptionsPending: findingsRes.rows.filter((f) => f.status === 'EXCEPTION_REQUESTED').length,
    },
    awsComponentSummary,
    findings,
  });
});

cloudRouter.patch('/findings/:id', requirePermission('cloud:assign'), async (req, res) => {
  const db = getDb();
  const existing = await db.queryOne<any>('SELECT * FROM cloud_findings WHERE id = $1', [req.params.id]);
  if (!existing) {
    res.status(404).json({ error: 'Cloud finding not found' });
    return;
  }

  const { status, severity, assetOwner, assignedTo, remediationDeadline, exceptionReason } = req.body || {};
  const now = new Date().toISOString();

  await db.query(
    `UPDATE cloud_findings
     SET status = $1, severity = $2, asset_owner = $3, assigned_to = $4,
         remediation_deadline = $5, exception_reason = $6, updated_at = $7
     WHERE id = $8`,
    [
      status || existing.status,
      severity || existing.severity,
      assetOwner || existing.asset_owner,
      assignedTo !== undefined ? assignedTo : existing.assigned_to,
      remediationDeadline || existing.remediation_deadline,
      exceptionReason !== undefined ? exceptionReason : existing.exception_reason,
      now,
      existing.id,
    ]
  );

  await recordAuditLog({
    user: req.user,
    action: 'CLOUD_FINDING_UPDATED',
    entityType: 'CLOUD_FINDING',
    recordId: existing.finding_code,
    previousValue: { status: existing.status, severity: existing.severity, assetOwner: existing.asset_owner },
    newValue: { status: status || existing.status, severity: severity || existing.severity, assetOwner: assetOwner || existing.asset_owner },
    ipAddress: req.ip,
  });

  const updated = await db.queryOne<any>('SELECT * FROM cloud_findings WHERE id = $1', [existing.id]);
  res.json({ finding: updated });
});

cloudRouter.post('/findings/:id/exception-decision', requirePermission('cloud:approve_exception'), async (req, res) => {
  const db = getDb();
  const { approve, expiresAt, note } = req.body || {};
  const existing = await db.queryOne<any>('SELECT * FROM cloud_findings WHERE id = $1', [req.params.id]);
  if (!existing) {
    res.status(404).json({ error: 'Cloud finding not found' });
    return;
  }

  const now = new Date().toISOString();
  const nextStatus = approve ? 'EXCEPTION_APPROVED' : 'OPEN';
  await db.query(
    `UPDATE cloud_findings
     SET status = $1, exception_approved_by = $2, exception_expires_at = $3,
         exception_reason = $4, updated_at = $5
     WHERE id = $6`,
    [
      nextStatus,
      approve ? req.user!.fullName : null,
      approve ? expiresAt || new Date(Date.now() + 14 * 86_400_000).toISOString() : null,
      note || existing.exception_reason,
      now,
      existing.id,
    ]
  );

  await recordAuditLog({
    user: req.user,
    action: approve ? 'CLOUD_EXCEPTION_APPROVED' : 'CLOUD_EXCEPTION_REJECTED',
    entityType: 'CLOUD_FINDING',
    recordId: existing.finding_code,
    previousValue: existing.status,
    newValue: { status: nextStatus, note },
    ipAddress: req.ip,
  });

  const updated = await db.queryOne<any>('SELECT * FROM cloud_findings WHERE id = $1', [existing.id]);
  res.json({ finding: updated });
});
