import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { getDb } from '../db/adapter.js';
import { recordAuditLog } from './audit.js';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  title: string;
  roleCode: string;
  tier: string;
  region: string;
  shiftName: string;
  permissions: string[];
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function signToken(user: Pick<AuthUser, 'id' | 'email' | 'roleCode'>): string {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.roleCode },
    config.jwtSecret,
    { expiresIn: `${config.sessionTtlHours}h` }
  );
}

export function hasPermission(user: AuthUser | undefined, permission: string): boolean {
  if (!user) return false;
  if (user.permissions.includes('*') || user.roleCode === 'ADMINISTRATOR') return true;
  return user.permissions.includes(permission);
}

export async function authenticate(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const payload = jwt.verify(token, config.jwtSecret) as { sub: string };
    const db = getDb();
    const row = await db.queryOne<{
      id: string;
      email: string;
      full_name: string;
      title: string;
      role_code: string;
      tier: string;
      region: string;
      shift_name: string;
      permissions_json: string;
    }>(
      `SELECT u.id, u.email, u.full_name, u.title, u.role_code, u.tier, u.region, u.shift_name, r.permissions_json
       FROM users u
       JOIN roles r ON u.role_code = r.code
       WHERE u.id = $1`,
      [payload.sub]
    );

    if (!row) {
      res.status(401).json({ error: 'Invalid session user' });
      return;
    }

    req.user = {
      id: row.id,
      email: row.email,
      fullName: row.full_name,
      title: row.title,
      roleCode: row.role_code,
      tier: row.tier,
      region: row.region,
      shiftName: row.shift_name,
      permissions: JSON.parse(row.permissions_json || '[]'),
    };
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export function requirePermission(permission: string) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    if (!hasPermission(req.user, permission)) {
      await recordAuditLog({
        user: req.user,
        action: `RBAC_DENIED:${permission}`,
        entityType: 'ACCESS_CONTROL',
        recordId: req.originalUrl,
        previousValue: req.user.roleCode,
        newValue: `Requires ${permission}`,
        outcome: 'DENIED',
        ipAddress: req.ip,
      });
      res.status(403).json({
        error: `Access denied: role ${req.user.roleCode} lacks permission '${permission}'`,
      });
      return;
    }
    next();
  };
}
