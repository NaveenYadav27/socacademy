import { Router } from 'express';
import { getDb } from '../db/adapter.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { recordAuditLog } from '../middleware/audit.js';

export const auditRouter = Router();
auditRouter.use(authenticate);

auditRouter.get('/logs', async (req, res) => {
  const db = getDb();
  const { action, entityType, outcome, limit = '100' } = req.query;
  const maxRows = Math.min(500, Math.max(10, Number(limit) || 100));

  const { rows } = await db.query<any>('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT $1', [maxRows]);
  let filtered = rows;
  if (action && action !== 'ALL') filtered = filtered.filter((r) => r.action.includes(String(action)));
  if (entityType && entityType !== 'ALL') filtered = filtered.filter((r) => r.entity_type === entityType);
  if (outcome && outcome !== 'ALL') filtered = filtered.filter((r) => r.outcome === outcome);

  res.json({ logs: filtered, total: filtered.length });
});

auditRouter.get('/rbac', async (_req, res) => {
  const db = getDb();
  const [rolesRes, usersRes] = await Promise.all([
    db.query<any>('SELECT * FROM roles ORDER BY code ASC'),
    db.query<any>('SELECT id, email, full_name, title, role_code, tier, region, shift_name, last_login_at FROM users ORDER BY role_code ASC, full_name ASC'),
  ]);

  res.json({
    roles: rolesRes.rows.map((r) => ({
      ...r,
      permissions: JSON.parse(r.permissions_json || '[]'),
    })),
    users: usersRes.rows,
  });
});

auditRouter.patch('/users/:id/role', requirePermission('*'), async (req, res) => {
  const db = getDb();
  const { roleCode } = req.body || {};
  const role = await db.queryOne<any>('SELECT code FROM roles WHERE code = $1', [roleCode]);
  if (!role) {
    res.status(400).json({ error: 'Invalid roleCode' });
    return;
  }
  const existing = await db.queryOne<any>('SELECT * FROM users WHERE id = $1', [req.params.id]);
  if (!existing) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  await db.query('UPDATE users SET role_code = $1 WHERE id = $2', [roleCode, existing.id]);
  await recordAuditLog({
    user: req.user,
    action: 'USER_ROLE_CHANGED',
    entityType: 'ACCESS_CONTROL',
    recordId: existing.id,
    previousValue: existing.role_code,
    newValue: roleCode,
    ipAddress: req.ip,
  });
  res.json({ success: true, userId: existing.id, roleCode });
});
