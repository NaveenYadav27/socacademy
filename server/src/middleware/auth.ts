import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config, isOidcConfigured } from '../config.js';
import { getDb } from '../db/adapter.js';
import { recordAuditLog } from './audit.js';
import {
  buildHostOnlyCookie,
  parseCookieHeader,
  refreshOidcTokens,
  sealJson,
  sessionCookieName,
  unsealJson,
  verifyOidcJwt,
  type EntitlementVerificationResult,
  type SealedOidcSession,
} from '../services/oidcService.js';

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
  authSource: 'legacy' | 'oidc';
  oidcSubject?: string;
  oidcRoles?: string[];
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      entitlementCheck?: EntitlementVerificationResult;
    }
  }
}

export function signToken(user: Pick<AuthUser, 'id' | 'email' | 'roleCode'>): string {
  return jwt.sign({ sub: user.id, email: user.email, role: user.roleCode }, config.jwtSecret, {
    expiresIn: `${config.sessionTtlHours}h`,
  });
}

export function hasPermission(user: AuthUser | undefined, permission: string): boolean {
  if (!user) return false;
  if (user.permissions.includes('*') || user.roleCode === 'ADMINISTRATOR') return true;
  return user.permissions.includes(permission);
}

function mapOidcRolesToSocRole(oidcRoles: string[]): {
  roleCode: string;
  title: string;
  tier: string;
} {
  if (oidcRoles.includes('admin')) {
    return { roleCode: 'ADMINISTRATOR', title: 'CyberBodha Administrator', tier: 'ADMIN' };
  }
  if (oidcRoles.includes('instructor')) {
    return { roleCode: 'SOC_LEAD', title: 'CyberBodha Instructor', tier: 'LEAD' };
  }
  return { roleCode: 'L1_ANALYST', title: 'CyberBodha Learner', tier: 'L1' };
}

/**
 * Ensures an OIDC-authenticated user has a matching shadow record in the local `users`
 * table so all existing foreign keys (progress, labs, GRC academy, audit logs) remain
 * isolated per student without altering existing database schemas.
 */
export async function ensureOidcShadowUser(params: {
  sub: string;
  email: string;
  name: string;
  oidcRoles: string[];
}): Promise<AuthUser> {
  const db = getDb();
  const mapped = mapOidcRolesToSocRole(params.oidcRoles);
  const fullName = params.name || params.email || 'CyberBodha Student';
  const normalizedEmail = (params.email || `${params.sub}@oidc.cyberbodha.local`).trim().toLowerCase();
  const now = new Date().toISOString();

  const existingById = await db.queryOne<{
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
    [params.sub]
  );

  if (!existingById) {
    // Check if an account with the same email already exists (e.g. migrated email)
    const emailConflict = await db.queryOne<{ id: string }>(
      `SELECT id FROM users WHERE LOWER(email) = LOWER($1)`,
      [normalizedEmail]
    );
    const storedEmail = emailConflict && emailConflict.id !== params.sub ? `${params.sub}+${normalizedEmail}` : normalizedEmail;

    await db.query(
      `INSERT INTO users (id, email, password_hash, full_name, title, role_code, tier, region, shift_name, availability, last_login_at, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'INDIA', 'INDIA_SHIFT_A', 'AVAILABLE', $8, $8)`,
      [params.sub, storedEmail, '!oidc-managed-account!', fullName, mapped.title, mapped.roleCode, mapped.tier, now]
    );
  } else if (existingById.role_code !== mapped.roleCode || existingById.full_name !== fullName) {
    await db.query(
      `UPDATE users SET full_name = $1, title = $2, role_code = $3, tier = $4, last_login_at = $5 WHERE id = $6`,
      [fullName, mapped.title, mapped.roleCode, mapped.tier, now, params.sub]
    );
  }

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
    [params.sub]
  );

  const permissions = row ? (JSON.parse(row.permissions_json || '[]') as string[]) : [];

  return {
    id: params.sub,
    email: normalizedEmail,
    fullName,
    title: mapped.title,
    roleCode: mapped.roleCode,
    tier: mapped.tier,
    region: row?.region || 'INDIA',
    shiftName: row?.shift_name || 'DAY_SHIFT',
    permissions,
    authSource: 'oidc',
    oidcSubject: params.sub,
    oidcRoles: params.oidcRoles,
  };
}

async function resolveOidcCookieUser(req: Request, res: Response): Promise<AuthUser | null> {
  if (!isOidcConfigured()) return null;
  const cookies = parseCookieHeader(req.headers.cookie);
  const sealed = cookies[sessionCookieName(req)];
  if (!sealed) return null;

  const session = await unsealJson<SealedOidcSession>(sealed);
  if (!session) {
    res.append('Set-Cookie', buildHostOnlyCookie(req, sessionCookieName(req), '', 0));
    return null;
  }

  // Verify access token is still cryptographically valid (signature, iss, aud, exp)
  let claims = await verifyOidcJwt(session.access_token, 'access');

  // If access token expired or within 30s of expiry, attempt refresh token rotation
  if (!claims && session.refresh_token) {
    const refreshed = await refreshOidcTokens(session.refresh_token);
    if (refreshed?.access_token) {
      const nextClaims = await verifyOidcJwt(refreshed.access_token, 'access');
      if (nextClaims) {
        claims = nextClaims;
        const nextSession: SealedOidcSession = {
          access_token: refreshed.access_token,
          refresh_token: refreshed.refresh_token ?? session.refresh_token,
          expires_at: Date.now() + (refreshed.expires_in ?? 600) * 1000,
          user: {
            sub: nextClaims.sub,
            email: nextClaims.email,
            name: nextClaims.name,
            roles: nextClaims.roles,
            entitlement_version: nextClaims.entitlement_version,
          },
        };
        const nextSealed = await sealJson(nextSession);
        res.append('Set-Cookie', buildHostOnlyCookie(req, sessionCookieName(req), nextSealed, 7 * 24 * 3600));
      }
    }
  }

  if (!claims) {
    res.append('Set-Cookie', buildHostOnlyCookie(req, sessionCookieName(req), '', 0));
    return null;
  }

  return ensureOidcShadowUser({
    sub: claims.sub,
    email: claims.email,
    name: claims.name,
    oidcRoles: claims.roles,
  });
}

function peekJwtAlg(token: string): string | null {
  try {
    const first = token.split('.')[0];
    if (!first) return null;
    const padded = first.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (first.length % 4)) % 4);
    const parsed = JSON.parse(Buffer.from(padded, 'base64').toString('utf8')) as { alg?: string };
    return parsed.alg || null;
  } catch {
    return null;
  }
}

export async function authenticate(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    // 1. Prefer Bearer token if explicitly sent
    const authHeader = req.headers.authorization;
    const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

    if (bearer) {
      const alg = peekJwtAlg(bearer);

      // 1a. CyberBodha OIDC ES256 access token
      if (alg === 'ES256' && isOidcConfigured()) {
        const claims = await verifyOidcJwt(bearer, 'access');
        if (!claims) {
          res.status(401).json({ error: 'Invalid or expired CyberBodha OIDC access token' });
          return;
        }
        req.user = await ensureOidcShadowUser({
          sub: claims.sub,
          email: claims.email,
          name: claims.name,
          oidcRoles: claims.roles,
        });
        next();
        return;
      }

      // 1b. Legacy SOC Lead OS HS256 JWT (when legacy dual-mode auth is enabled)
      if (config.oidc.legacyDemoAuthEnabled) {
        const payload = jwt.verify(bearer, config.jwtSecret, { algorithms: ['HS256'] }) as { sub: string };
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
          authSource: 'legacy',
        };
        next();
        return;
      }

      res.status(401).json({ error: 'Invalid or unsupported authentication token' });
      return;
    }

    // 2. Host-only HttpOnly OIDC session cookie
    const oidcCookieUser = await resolveOidcCookieUser(req, res);
    if (oidcCookieUser) {
      req.user = oidcCookieUser;
      next();
      return;
    }

    res.status(401).json({ error: 'Authentication required' });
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
