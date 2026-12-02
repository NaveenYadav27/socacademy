import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { getDb } from '../db/adapter.js';
import { authenticate, signToken } from '../middleware/auth.js';
import { recordAuditLog } from '../middleware/audit.js';

export const authRouter = Router();

authRouter.get('/demo-accounts', async (_req, res) => {
  const db = getDb();
  const { rows } = await db.query<any>(
    `SELECT u.id, u.email, u.full_name, u.title, u.role_code, u.tier, u.region, u.shift_name, r.name as role_name
     FROM users u JOIN roles r ON u.role_code = r.code
     ORDER BY CASE u.role_code
       WHEN 'SOC_LEAD' THEN 1
       WHEN 'IR_LEAD' THEN 2
       WHEN 'ADMINISTRATOR' THEN 3
       WHEN 'L3_ENGINEER' THEN 4
       WHEN 'L2_ANALYST' THEN 5
       WHEN 'L1_ANALYST' THEN 6
       ELSE 7 END, u.full_name ASC`
  );
  res.json({ accounts: rows });
});

authRouter.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required' });
    return;
  }
  const db = getDb();
  const user = await db.queryOne<any>(
    `SELECT u.*, r.permissions_json, r.name as role_name
     FROM users u JOIN roles r ON u.role_code = r.code
     WHERE LOWER(u.email) = LOWER($1)`,
    [String(email).trim()]
  );

  if (!user || !bcrypt.compareSync(String(password), user.password_hash)) {
    await recordAuditLog({
      user: { id: 'anonymous', fullName: String(email), roleCode: 'UNKNOWN' },
      action: 'LOGIN_FAILED',
      entityType: 'AUTH',
      recordId: String(email),
      outcome: 'FAILED',
      ipAddress: req.ip,
    });
    res.status(401).json({ error: 'Invalid credentials' });
    return;
  }

  const now = new Date().toISOString();
  await db.query('UPDATE users SET last_login_at = $1 WHERE id = $2', [now, user.id]);

  const token = signToken({ id: user.id, email: user.email, roleCode: user.role_code });
  await recordAuditLog({
    user: { id: user.id, fullName: user.full_name, roleCode: user.role_code },
    action: 'LOGIN',
    entityType: 'AUTH',
    recordId: user.id,
    newValue: `${user.role_code} (${user.shift_name})`,
    outcome: 'SUCCESS',
    ipAddress: req.ip,
  });

  res.json({
    token,
    user: {
      id: user.id,
      email: user.email,
      fullName: user.full_name,
      title: user.title,
      roleCode: user.role_code,
      roleName: user.role_name,
      tier: user.tier,
      region: user.region,
      shiftName: user.shift_name,
      permissions: JSON.parse(user.permissions_json || '[]'),
    },
  });
});

// Quick role persona switch for testing/evaluating RBAC cleanly
authRouter.post('/switch-persona', authenticate, async (req, res) => {
  const { userId } = req.body || {};
  if (!userId) {
    res.status(400).json({ error: 'userId is required' });
    return;
  }
  const db = getDb();
  const target = await db.queryOne<any>(
    `SELECT u.*, r.permissions_json, r.name as role_name
     FROM users u JOIN roles r ON u.role_code = r.code
     WHERE u.id = $1`,
    [userId]
  );
  if (!target) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  const token = signToken({ id: target.id, email: target.email, roleCode: target.role_code });
  await recordAuditLog({
    user: req.user,
    action: 'PERSONA_SWITCH',
    entityType: 'AUTH',
    recordId: target.id,
    previousValue: `${req.user?.fullName} (${req.user?.roleCode})`,
    newValue: `${target.full_name} (${target.role_code})`,
    outcome: 'SUCCESS',
    ipAddress: req.ip,
  });

  res.json({
    token,
    user: {
      id: target.id,
      email: target.email,
      fullName: target.full_name,
      title: target.title,
      roleCode: target.role_code,
      roleName: target.role_name,
      tier: target.tier,
      region: target.region,
      shiftName: target.shift_name,
      permissions: JSON.parse(target.permissions_json || '[]'),
    },
  });
});

authRouter.get('/me', authenticate, async (req, res) => {
  res.json({ user: req.user });
});
