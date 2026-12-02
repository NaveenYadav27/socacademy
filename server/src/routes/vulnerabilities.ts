import { Router } from 'express';
import { getDb } from '../db/adapter.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { recordAuditLog } from '../middleware/audit.js';

export const vulnerabilitiesRouter = Router();
vulnerabilitiesRouter.use(authenticate);

const VALID_VULN_STATUSES = ['DETECTED', 'VALIDATED', 'ASSIGNED', 'IN_PROGRESS', 'FIXED', 'VERIFIED', 'CLOSED'];

vulnerabilitiesRouter.get('/', async (req, res) => {
  const db = getDb();
  const { scanner, severity, status, overdueOnly } = req.query;
  const [vulnsRes, usersRes] = await Promise.all([
    db.query<any>('SELECT * FROM vulnerabilities ORDER BY cvss_score DESC, due_date ASC'),
    db.query<any>('SELECT id, full_name FROM users'),
  ]);
  const userMap = Object.fromEntries(usersRes.rows.map((u) => [u.id, u.full_name]));
  const nowMs = Date.now();

  let items = vulnsRes.rows.map((v) => {
    const overdue = !['FIXED', 'VERIFIED', 'CLOSED'].includes(v.status) && new Date(v.due_date).getTime() < nowMs;
    const daysRemaining = Math.ceil((new Date(v.due_date).getTime() - nowMs) / 86_400_000);
    return {
      ...v,
      socOwnerName: v.soc_owner_id ? userMap[v.soc_owner_id] || v.soc_owner_id : null,
      followupNotes: JSON.parse(v.followup_notes_json || '[]'),
      overdue,
      daysRemaining,
      isSimulated: Boolean(v.is_simulated),
    };
  });

  const summary = {
    total: items.length,
    awaitingRemediation: items.filter((v) => !['VERIFIED', 'CLOSED'].includes(v.status)).length,
    overdue: items.filter((v) => v.overdue).length,
    critical: items.filter((v) => v.severity === 'CRITICAL' && v.status !== 'CLOSED').length,
    awaitingVerification: items.filter((v) => v.status === 'FIXED').length,
    byScanner: ['Rapid7', 'GitHub Advanced Security', 'SAST', 'DAST'].map((sc) => ({
      scanner: sc,
      count: items.filter((v) => v.source_scanner.includes(sc)).length,
    })),
  };

  if (scanner && scanner !== 'ALL') items = items.filter((v) => v.source_scanner.includes(String(scanner)));
  if (severity && severity !== 'ALL') items = items.filter((v) => v.severity === severity);
  if (status && status !== 'ALL') items = items.filter((v) => v.status === status);
  if (overdueOnly === 'true') items = items.filter((v) => v.overdue);

  res.json({ summary, vulnerabilities: items });
});

vulnerabilitiesRouter.patch('/:id', requirePermission('vulns:manage'), async (req, res) => {
  const db = getDb();
  const existing = await db.queryOne<any>('SELECT * FROM vulnerabilities WHERE id = $1', [req.params.id]);
  if (!existing) {
    res.status(404).json({ error: 'Vulnerability not found' });
    return;
  }

  const {
    status,
    remediationOwner,
    socOwnerId,
    dueDate,
    verificationStatus,
    falsePositiveReason,
    riskAcceptanceReason,
  } = req.body || {};

  if (status && !VALID_VULN_STATUSES.includes(status)) {
    res.status(400).json({ error: `Invalid vulnerability status. Allowed: ${VALID_VULN_STATUSES.join(', ')}` });
    return;
  }

  const now = new Date().toISOString();
  const nextStatus = status || existing.status;
  const fixedAt = nextStatus === 'FIXED' ? existing.fixed_at || now : existing.fixed_at;
  const verifiedAt = nextStatus === 'VERIFIED' ? existing.verified_at || now : existing.verified_at;
  const closedAt = nextStatus === 'CLOSED' ? existing.closed_at || now : existing.closed_at;

  let nextVer = verificationStatus || existing.verification_status;
  if (nextStatus === 'VERIFIED' || nextStatus === 'CLOSED') {
    if (nextVer === 'PENDING' || nextVer === 'RETEST_REQUESTED') nextVer = 'VERIFIED_FIXED';
  }
  if (nextStatus === 'FIXED' && nextVer === 'PENDING') {
    nextVer = 'RETEST_REQUESTED';
  }

  await db.query(
    `UPDATE vulnerabilities
     SET status = $1, remediation_owner = $2, soc_owner_id = $3, due_date = $4,
         verification_status = $5, false_positive_reason = $6, risk_acceptance_reason = $7,
         risk_approved_by = $8, fixed_at = $9, verified_at = $10, closed_at = $11, updated_at = $12
     WHERE id = $13`,
    [
      nextStatus,
      remediationOwner || existing.remediation_owner,
      socOwnerId !== undefined ? socOwnerId : existing.soc_owner_id,
      dueDate || existing.due_date,
      nextVer,
      falsePositiveReason ?? existing.false_positive_reason,
      riskAcceptanceReason ?? existing.risk_acceptance_reason,
      nextVer === 'RISK_ACCEPTED' ? req.user!.fullName : existing.risk_approved_by,
      fixedAt,
      verifiedAt,
      closedAt,
      now,
      existing.id,
    ]
  );

  await recordAuditLog({
    user: req.user,
    action: 'VULNERABILITY_UPDATED',
    entityType: 'VULNERABILITY',
    recordId: existing.vuln_code,
    previousValue: { status: existing.status, owner: existing.remediation_owner, verification: existing.verification_status },
    newValue: { status: nextStatus, owner: remediationOwner || existing.remediation_owner, verification: nextVer },
    ipAddress: req.ip,
  });

  const updated = await db.queryOne<any>('SELECT * FROM vulnerabilities WHERE id = $1', [existing.id]);
  res.json({ vulnerability: updated });
});

vulnerabilitiesRouter.post('/:id/followup', requirePermission('vulns:manage'), async (req, res) => {
  const db = getDb();
  const { note } = req.body || {};
  if (!note || !String(note).trim()) {
    res.status(400).json({ error: 'Follow-up note is required' });
    return;
  }
  const existing = await db.queryOne<any>('SELECT * FROM vulnerabilities WHERE id = $1', [req.params.id]);
  if (!existing) {
    res.status(404).json({ error: 'Vulnerability not found' });
    return;
  }
  const now = new Date().toISOString();
  const notes = JSON.parse(existing.followup_notes_json || '[]');
  notes.unshift({ ts: now, author: req.user!.fullName, note: String(note).trim() });

  await db.query('UPDATE vulnerabilities SET followup_notes_json = $1, updated_at = $2 WHERE id = $3', [
    JSON.stringify(notes),
    now,
    existing.id,
  ]);

  await recordAuditLog({
    user: req.user,
    action: 'VULNERABILITY_FOLLOWUP_LOGGED',
    entityType: 'VULNERABILITY',
    recordId: existing.vuln_code,
    newValue: String(note).trim(),
    ipAddress: req.ip,
  });

  res.json({ followupNotes: notes });
});
