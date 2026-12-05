import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { config, isOidcConfigured } from '../config.js';
import { getDb } from '../db/adapter.js';
import { authenticate, ensureOidcShadowUser, signToken } from '../middleware/auth.js';
import { recordAuditLog } from '../middleware/audit.js';
import {
  buildHostOnlyCookie,
  exchangeAuthorizationCode,
  getRequestOrigin,
  parseCookieHeader,
  randomBase64Url,
  sanitizeReturnTo,
  sealJson,
  sessionCookieName,
  sha256Base64Url,
  timingSafeEqual,
  txCookieName,
  unsealJson,
  verifyEntitlementsLive,
  verifyOidcJwt,
  type OidcTransaction,
  type SealedOidcSession,
} from '../services/oidcService.js';
import { ALL_SOC_TRACK_COURSES, SOC_COURSES } from '../middleware/entitlements.js';

export const authRouter = Router();

// Lightweight sliding-window rate limiter for auth endpoints
const rateBuckets = new Map<string, number[]>();
function enforceAuthRateLimit(key: string, maxPerMin = 40): boolean {
  const now = Date.now();
  const cutoff = now - 60_000;
  const arr = (rateBuckets.get(key) || []).filter((t) => t > cutoff);
  if (arr.length >= maxPerMin) {
    rateBuckets.set(key, arr);
    return false;
  }
  arr.push(now);
  rateBuckets.set(key, arr);
  return true;
}

/**
 * Public discovery of available auth modes for the SOC Academy frontend.
 */
authRouter.get('/oidc/config', (_req, res) => {
  res.json({
    oidcEnabled: isOidcConfigured(),
    legacyAuthEnabled: config.oidc.legacyDemoAuthEnabled,
    issuerUrl: config.oidc.issuerUrl || null,
    loginUrl: '/api/auth/oidc/login',
    logoutUrl: '/api/auth/oidc/logout',
  });
});

/**
 * Initiates OIDC Authorization Code Flow with mandatory PKCE (S256), state, and nonce.
 */
authRouter.get('/oidc/login', async (req, res) => {
  if (!isOidcConfigured()) {
    res.status(503).json({ error: 'CyberBodha OIDC identity is not configured on this deployment' });
    return;
  }

  const returnTo = sanitizeReturnTo(typeof req.query.returnTo === 'string' ? req.query.returnTo : '/academy');
  const state = randomBase64Url(24);
  const nonce = randomBase64Url(24);
  const codeVerifier = randomBase64Url(48);
  const codeChallenge = await sha256Base64Url(codeVerifier);
  const origin = getRequestOrigin(req);
  const redirectUri = `${origin}/api/auth/oidc/callback`;

  const sealedTx = await sealJson<OidcTransaction>({
    state,
    nonce,
    code_verifier: codeVerifier,
    return_to: returnTo,
    created_at: Date.now(),
  });

  const authorizeUrl = new URL(`${config.oidc.issuerUrl}/oauth/authorize`);
  authorizeUrl.searchParams.set('client_id', config.oidc.clientId);
  authorizeUrl.searchParams.set('redirect_uri', redirectUri);
  authorizeUrl.searchParams.set('response_type', 'code');
  authorizeUrl.searchParams.set('scope', 'openid profile email entitlements');
  authorizeUrl.searchParams.set('state', state);
  authorizeUrl.searchParams.set('nonce', nonce);
  authorizeUrl.searchParams.set('code_challenge', codeChallenge);
  authorizeUrl.searchParams.set('code_challenge_method', 'S256');

  res.append('Set-Cookie', buildHostOnlyCookie(req, txCookieName(req), sealedTx, 600));
  res.redirect(302, authorizeUrl.toString());
});

/**
 * OIDC PKCE callback: validates state, exchanges code + code_verifier, verifies ES256 JWKS + nonce,
 * and sets a strictly host-only HttpOnly AES-GCM session cookie.
 */
authRouter.get('/oidc/callback', async (req, res, next) => {
  try {
    if (!isOidcConfigured()) {
      res.status(503).json({ error: 'CyberBodha OIDC identity is not configured' });
      return;
    }
    if (!enforceAuthRateLimit(`oidc-cb:${req.ip || 'unknown'}`, 30)) {
      res.status(429).json({ error: 'Too many authentication callbacks. Please retry shortly.' });
      return;
    }

    const code = typeof req.query.code === 'string' ? req.query.code : '';
    const state = typeof req.query.state === 'string' ? req.query.state : '';
    const cookies = parseCookieHeader(req.headers.cookie);
    const sealedTx = cookies[txCookieName(req)];

    if (!code || !state || !sealedTx) {
      res.status(400).json({ error: 'Invalid OIDC callback: missing code, state, or transaction cookie' });
      return;
    }

    const tx = await unsealJson<OidcTransaction>(sealedTx);
    if (!tx || !timingSafeEqual(tx.state, state) || Date.now() - tx.created_at > 10 * 60 * 1000) {
      res.append('Set-Cookie', buildHostOnlyCookie(req, txCookieName(req), '', 0));
      res.status(400).json({ error: 'Invalid or expired OIDC state parameter' });
      return;
    }

    const origin = getRequestOrigin(req);
    const redirectUri = `${origin}/api/auth/oidc/callback`;
    const tokens = await exchangeAuthorizationCode({
      code,
      redirectUri,
      codeVerifier: tx.code_verifier,
    });

    if (!tokens?.access_token) {
      res.append('Set-Cookie', buildHostOnlyCookie(req, txCookieName(req), '', 0));
      res.status(401).json({ error: 'OIDC authorization code exchange failed' });
      return;
    }

    const accessClaims = await verifyOidcJwt(tokens.access_token, 'access');
    if (!accessClaims) {
      res.status(401).json({ error: 'Access token failed cryptographic signature or claim validation' });
      return;
    }

    if (tokens.id_token) {
      const idClaims = await verifyOidcJwt(tokens.id_token, 'id');
      if (!idClaims || (idClaims.nonce && !timingSafeEqual(idClaims.nonce, tx.nonce))) {
        res.status(401).json({ error: 'ID token failed nonce or signature validation' });
        return;
      }
    }

    const shadowUser = await ensureOidcShadowUser({
      sub: accessClaims.sub,
      email: accessClaims.email,
      name: accessClaims.name,
      oidcRoles: accessClaims.roles,
    });

    const sessionPayload: SealedOidcSession = {
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
      expires_at: Date.now() + (tokens.expires_in ?? 600) * 1000,
      user: {
        sub: accessClaims.sub,
        email: accessClaims.email,
        name: accessClaims.name,
        roles: accessClaims.roles,
        entitlement_version: accessClaims.entitlement_version,
      },
    };

    const sealedSession = await sealJson(sessionPayload);
    await recordAuditLog({
      user: shadowUser,
      action: 'OIDC_LOGIN',
      entityType: 'AUTH',
      recordId: shadowUser.id,
      newValue: `roles=${accessClaims.roles.join(',')}`,
      outcome: 'SUCCESS',
      ipAddress: req.ip,
    });

    res.append('Set-Cookie', buildHostOnlyCookie(req, sessionCookieName(req), sealedSession, 7 * 24 * 3600));
    res.append('Set-Cookie', buildHostOnlyCookie(req, txCookieName(req), '', 0));
    res.redirect(302, `${origin}${tx.return_to}`);
  } catch (err) {
    next(err);
  }
});

/**
 * Clears local host-only OIDC session cookie and logs out from auth.cyberbodha.com.
 */
const handleOidcLogout = async (req: import('express').Request, res: import('express').Response) => {
  res.append('Set-Cookie', buildHostOnlyCookie(req, sessionCookieName(req), '', 0));
  res.append('Set-Cookie', buildHostOnlyCookie(req, txCookieName(req), '', 0));

  if (isOidcConfigured()) {
    const origin = getRequestOrigin(req);
    const logoutUrl = new URL(`${config.oidc.issuerUrl}/oauth/logout`);
    logoutUrl.searchParams.set('client_id', config.oidc.clientId);
    logoutUrl.searchParams.set('post_logout_redirect_uri', `${origin}/`);
    res.redirect(302, logoutUrl.toString());
    return;
  }

  res.json({ loggedOut: true });
};

authRouter.get('/oidc/logout', handleOidcLogout);
authRouter.post('/oidc/logout', handleOidcLogout);

/**
 * Returns live server-verified entitlements for the currently authenticated learner.
 */
authRouter.get('/oidc/entitlements', authenticate, async (req, res) => {
  if (req.user!.authSource !== 'oidc') {
    res.json({
      authSource: 'legacy',
      authorized: true,
      activeCourses: [...ALL_SOC_TRACK_COURSES, SOC_COURSES.GRC],
      hasSocAccess: true,
      hasGrcAccess: true,
    });
    return;
  }

  const check = await verifyEntitlementsLive({
    subject: req.user!.oidcSubject || req.user!.id,
    academy: 'socacademy',
    allowAdminBypass: true,
    allowInstructorBypass: true,
  });

  const isStaff = Boolean(check.bypass_role);
  const activeCourses = check.active_courses || [];
  const hasSocAccess = isStaff || ALL_SOC_TRACK_COURSES.some((c) => activeCourses.includes(c));
  const hasGrcAccess = isStaff || activeCourses.includes(SOC_COURSES.GRC);

  res.json({
    authSource: 'oidc',
    authorized: check.authorized,
    reason: check.reason,
    bypassRole: check.bypass_role || null,
    activeCourses,
    hasSocAccess,
    hasGrcAccess,
  });
});

authRouter.get('/demo-accounts', async (_req, res) => {
  if (!config.oidc.legacyDemoAuthEnabled) {
    res.json({ accounts: [] });
    return;
  }
  const db = getDb();
  const { rows } = await db.query<any>(
    `SELECT u.id, u.email, u.full_name, u.title, u.role_code, u.tier, u.region, u.shift_name, r.name as role_name
     FROM users u JOIN roles r ON u.role_code = r.code
     WHERE u.password_hash != '!oidc-managed-account!'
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
  if (!config.oidc.legacyDemoAuthEnabled) {
    res.status(403).json({
      error: 'Local operator login is disabled. Sign in with CyberBodha Identity (OIDC).',
    });
    return;
  }
  if (!enforceAuthRateLimit(`login:${req.ip || 'unknown'}`, 30)) {
    res.status(429).json({ error: 'Too many login attempts. Please wait and try again.' });
    return;
  }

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

  if (
    !user ||
    user.password_hash === '!oidc-managed-account!' ||
    !bcrypt.compareSync(String(password), user.password_hash)
  ) {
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
      authSource: 'legacy',
    },
  });
});

// Persona switching is restricted strictly to legacy demo mode or ADMINISTRATOR accounts.
// OIDC students are explicitly blocked to prevent privilege escalation.
authRouter.post('/switch-persona', authenticate, async (req, res) => {
  if (req.user!.authSource === 'oidc' && req.user!.roleCode !== 'ADMINISTRATOR') {
    await recordAuditLog({
      user: req.user,
      action: 'PRIVILEGE_ESCALATION_BLOCKED:PERSONA_SWITCH',
      entityType: 'ACCESS_CONTROL',
      recordId: String(req.body?.userId || 'unknown'),
      outcome: 'DENIED',
      ipAddress: req.ip,
    });
    res.status(403).json({ error: 'Persona switching is prohibited for OIDC learner accounts' });
    return;
  }
  if (!config.oidc.legacyDemoAuthEnabled && req.user!.roleCode !== 'ADMINISTRATOR') {
    res.status(403).json({ error: 'Persona switching requires administrator privileges' });
    return;
  }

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
      authSource: 'legacy',
    },
  });
});

authRouter.get('/me', authenticate, async (req, res) => {
  res.json({ user: req.user });
});
