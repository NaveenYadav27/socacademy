import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Server } from 'node:http';
import { DatabaseAdapter, setDbForTesting } from '../src/db/adapter.js';
import { seedDatabase } from '../src/db/seed.js';
import { createApp } from '../src/app.js';
import { setRuntimeOidcConfig } from '../src/config.js';
import { base64UrlEncode, setOidcFetcherForTesting } from '../src/services/oidcService.js';
import {
  computeSubsectionRequiredCourses,
  requiredCoursesForSubsection,
} from '../src/middleware/entitlements.js';
import { resolveRequiredCoursesForToolRequest } from '../src/routes/tools.js';

interface MockEntitlementState {
  roles: string[];
  activeCourses: string[];
  expiredCourses?: string[];
  revokedCourses?: string[];
  suspended?: boolean;
}

async function createEs256KeyMaterial(kid = 'test-es256-kid-1') {
  const pair = await crypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' },
    true,
    ['sign', 'verify']
  );
  const pubJwk = {
    ...(await crypto.subtle.exportKey('jwk', pair.publicKey)),
    kid,
    alg: 'ES256',
    use: 'sig',
  };

  async function sign(payload: Record<string, unknown>): Promise<string> {
    const enc = new TextEncoder();
    const headerSeg = base64UrlEncode(enc.encode(JSON.stringify({ alg: 'ES256', typ: 'at+jwt', kid })));
    const payloadSeg = base64UrlEncode(enc.encode(JSON.stringify(payload)));
    const sig = await crypto.subtle.sign(
      { name: 'ECDSA', hash: 'SHA-256' },
      pair.privateKey,
      enc.encode(`${headerSeg}.${payloadSeg}`)
    );
    return `${headerSeg}.${payloadSeg}.${base64UrlEncode(new Uint8Array(sig))}`;
  }

  return { pubJwk, sign };
}

function getSetCookies(res: Response): string[] {
  return res.headers.getSetCookie ? res.headers.getSetCookie() : [];
}

function cookiePairFromResponse(res: Response, name: string): string {
  for (const h of getSetCookies(res)) {
    if (h.startsWith(`${name}=`)) {
      const semi = h.indexOf(';');
      return semi >= 0 ? h.slice(0, semi) : h;
    }
  }
  throw new Error(`Missing Set-Cookie header for ${name}`);
}

describe('SOC Academy — CyberBodha OIDC PKCE & Course Entitlement Enforcement', () => {
  let server: Server;
  let baseUrl: string;
  let dbFile: string;
  let db: DatabaseAdapter;

  let primarySigner: Awaited<ReturnType<typeof createEs256KeyMaterial>>;
  let rogueSigner: Awaited<ReturnType<typeof createEs256KeyMaterial>>;

  const mockEntitlements = new Map<string, MockEntitlementState>();
  const pendingAuthCodes = new Map<string, { sub: string; email: string; name: string; nonce: string }>();

  before(async () => {
    primarySigner = await createEs256KeyMaterial('cb-soc-test-key');
    rogueSigner = await createEs256KeyMaterial('cb-soc-test-key');

    dbFile = path.join(os.tmpdir(), `soc-oidc-test-${Date.now()}.db`);
    db = new DatabaseAdapter({ sqlitePath: dbFile, databaseUrl: '' });
    setDbForTesting(db);
    await seedDatabase(db, true);

    setRuntimeOidcConfig({
      issuerUrl: 'https://auth.cyberbodha.com',
      clientId: 'socacademy',
      clientSecret: 'soc-client-secret-test',
      sessionSecret: 'soc-session-encryption-secret-32-bytes-minimum',
      serviceKey: 'soc-service-key-test',
      legacyDemoAuthEnabled: true,
    });

    setOidcFetcherForTesting(async (input, init) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;

      if (url === 'https://auth.cyberbodha.com/.well-known/jwks.json') {
        return new Response(JSON.stringify({ keys: [primarySigner.pubJwk] }), { status: 200 });
      }

      if (url === 'https://auth.cyberbodha.com/oauth/token') {
        const body = new URLSearchParams(String(init?.body || ''));
        assert.equal(body.get('client_id'), 'socacademy');
        assert.equal(body.get('client_secret'), 'soc-client-secret-test');
        const code = body.get('code') || '';
        const verifier = body.get('code_verifier') || '';
        assert.ok(verifier.length >= 43, 'PKCE code_verifier must be present');

        const entry = pendingAuthCodes.get(code);
        if (!entry) return new Response(JSON.stringify({ error: 'invalid_grant' }), { status: 400 });
        pendingAuthCodes.delete(code);

        const state = mockEntitlements.get(entry.sub) || { roles: ['student'], activeCourses: [] };
        const now = Math.floor(Date.now() / 1000);
        const accessToken = await primarySigner.sign({
          iss: 'https://auth.cyberbodha.com',
          sub: entry.sub,
          aud: 'socacademy',
          iat: now,
          exp: now + 600,
          email: entry.email,
          name: entry.name,
          roles: state.roles,
          entitlement_version: 1,
          token_use: 'access',
        });
        const idToken = await primarySigner.sign({
          iss: 'https://auth.cyberbodha.com',
          sub: entry.sub,
          aud: 'socacademy',
          iat: now,
          exp: now + 600,
          nonce: entry.nonce,
          email: entry.email,
          name: entry.name,
          roles: state.roles,
        });

        return new Response(
          JSON.stringify({
            token_type: 'Bearer',
            access_token: accessToken,
            id_token: idToken,
            refresh_token: `ref-${entry.sub}`,
            expires_in: 600,
          }),
          { status: 200 }
        );
      }

      if (url === 'https://auth.cyberbodha.com/api/v1/entitlements/verify') {
        const headers = new Headers(init?.headers);
        if (headers.get('x-service-key') !== 'soc-service-key-test') {
          return new Response(JSON.stringify({ error: 'unauthorized_service' }), { status: 401 });
        }
        const reqBody = JSON.parse(String(init?.body || '{}')) as {
          subject: string;
          course_slugs?: string[];
          academy?: string;
          allow_admin_bypass?: boolean;
          allow_instructor_bypass?: boolean;
        };
        const st = mockEntitlements.get(reqBody.subject);
        if (!st) {
          return new Response(JSON.stringify({ authorized: false, reason: 'user_not_found', active_courses: [] }), { status: 200 });
        }
        if (st.suspended) {
          return new Response(JSON.stringify({ authorized: false, reason: 'user_suspended', active_courses: [] }), { status: 200 });
        }
        if (reqBody.allow_admin_bypass !== false && st.roles.includes('admin')) {
          return new Response(
            JSON.stringify({ authorized: true, reason: 'role_bypass', bypass_role: 'admin', active_courses: st.activeCourses }),
            { status: 200 }
          );
        }
        if (reqBody.allow_instructor_bypass && st.roles.includes('instructor')) {
          return new Response(
            JSON.stringify({ authorized: true, reason: 'role_bypass', bypass_role: 'instructor', active_courses: st.activeCourses }),
            { status: 200 }
          );
        }

        const requested = reqBody.course_slugs || [];
        if (requested.length > 0) {
          const matched = requested.filter((slug) => st.activeCourses.includes(slug));
          if (matched.length > 0) {
            return new Response(
              JSON.stringify({ authorized: true, reason: 'active', matched_courses: matched, active_courses: st.activeCourses }),
              { status: 200 }
            );
          }
          const isRevoked = requested.some((slug) => (st.revokedCourses || []).includes(slug));
          const isExpired = requested.some((slug) => (st.expiredCourses || []).includes(slug));
          const reason = isRevoked ? 'revoked' : isExpired ? 'expired' : 'not_enrolled';
          return new Response(
            JSON.stringify({
              authorized: false,
              reason,
              matched_courses: [],
              active_courses: st.activeCourses,
              revoked_reason: isRevoked ? 'Admin revoked enrollment' : null,
            }),
            { status: 200 }
          );
        }

        return new Response(
          JSON.stringify({
            authorized: st.activeCourses.length > 0,
            reason: st.activeCourses.length > 0 ? 'active' : 'not_enrolled',
            active_courses: st.activeCourses,
          }),
          { status: 200 }
        );
      }

      return new Response('Not Found', { status: 404 });
    });

    const app = createApp();
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const addr = server.address() as any;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    setOidcFetcherForTesting(null);
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await db.close();
    if (fs.existsSync(dbFile)) fs.rmSync(dbFile, { force: true });
  });

  async function completeOidcBrowserLogin(user: { sub: string; email: string; name: string }): Promise<string> {
    const loginRes = await fetch(`${baseUrl}/api/auth/oidc/login?returnTo=%2Facademy`, { redirect: 'manual' });
    assert.equal(loginRes.status, 302);
    const authorizeLoc = new URL(loginRes.headers.get('location')!);
    assert.equal(authorizeLoc.origin, 'https://auth.cyberbodha.com');
    assert.equal(authorizeLoc.searchParams.get('code_challenge_method'), 'S256');
    assert.ok(authorizeLoc.searchParams.get('code_challenge'));

    // Ensure host-only cookie (never Domain=.cyberbodha.com)
    for (const c of getSetCookies(loginRes)) {
      assert.equal(c.toLowerCase().includes('domain='), false, 'Cookie must be strictly host-only');
      assert.equal(c.toLowerCase().includes('httponly'), true);
    }

    const txCookie = cookiePairFromResponse(loginRes, 'cb_soc_oidc_tx');
    const state = authorizeLoc.searchParams.get('state')!;
    const nonce = authorizeLoc.searchParams.get('nonce')!;
    const code = `code-${user.sub}-${Date.now()}`;
    pendingAuthCodes.set(code, { ...user, nonce });

    const cbRes = await fetch(
      `${baseUrl}/api/auth/oidc/callback?code=${encodeURIComponent(code)}&state=${encodeURIComponent(state)}`,
      { redirect: 'manual', headers: { cookie: txCookie } }
    );
    assert.equal(cbRes.status, 302);
    assert.ok(cbRes.headers.get('location')!.endsWith('/academy'));

    for (const c of getSetCookies(cbRes)) {
      assert.equal(c.toLowerCase().includes('domain='), false, 'Session cookie must be host-only');
    }
    return cookiePairFromResponse(cbRes, 'cb_soc_session');
  }

  it('1. Rejects forged ES256 signature, wrong audience, wrong issuer, expired tokens, and invalid OIDC state', async () => {
    const now = Math.floor(Date.now() / 1000);

    // Forged signature (signed with rogue key)
    const forged = await rogueSigner.sign({
      iss: 'https://auth.cyberbodha.com',
      sub: 'stu-forged',
      aud: 'socacademy',
      iat: now,
      exp: now + 600,
      roles: ['admin'],
      token_use: 'access',
    });
    const rForged = await fetch(`${baseUrl}/api/academy/overview`, { headers: { Authorization: `Bearer ${forged}` } });
    assert.equal(rForged.status, 401);

    // Wrong audience
    const wrongAud = await primarySigner.sign({
      iss: 'https://auth.cyberbodha.com',
      sub: 'stu-aud',
      aud: 'ethicalacademy',
      iat: now,
      exp: now + 600,
      roles: ['student'],
      token_use: 'access',
    });
    const rAud = await fetch(`${baseUrl}/api/academy/overview`, { headers: { Authorization: `Bearer ${wrongAud}` } });
    assert.equal(rAud.status, 401);

    // Wrong issuer
    const wrongIss = await primarySigner.sign({
      iss: 'https://evil.example',
      sub: 'stu-iss',
      aud: 'socacademy',
      iat: now,
      exp: now + 600,
      roles: ['student'],
      token_use: 'access',
    });
    const rIss = await fetch(`${baseUrl}/api/academy/overview`, { headers: { Authorization: `Bearer ${wrongIss}` } });
    assert.equal(rIss.status, 401);

    // Expired token
    const expired = await primarySigner.sign({
      iss: 'https://auth.cyberbodha.com',
      sub: 'stu-exp',
      aud: 'socacademy',
      iat: now - 1200,
      exp: now - 60,
      roles: ['student'],
      token_use: 'access',
    });
    const rExp = await fetch(`${baseUrl}/api/academy/overview`, { headers: { Authorization: `Bearer ${expired}` } });
    assert.equal(rExp.status, 401);

    // Invalid state on callback
    const badState = await fetch(`${baseUrl}/api/auth/oidc/callback?code=abc&state=tampered`, { redirect: 'manual' });
    assert.equal(badState.status, 400);
  });

  it('2. Enforces SOC L1 tier boundaries and strictly denies GRC & higher SOC Lead endpoints', async () => {
    mockEntitlements.set('oidc-stu-l1', {
      roles: ['student'],
      activeCourses: ['soc-l1-analyst'],
    });
    const cookie = await completeOidcBrowserLogin({
      sub: 'oidc-stu-l1',
      email: 'l1.student@cyberbodha.com',
      name: 'L1 Learner',
    });

    // Overview succeeds and returns ONLY Level 1 modules
    const ovRes = await fetch(`${baseUrl}/api/academy/overview`, { headers: { cookie } });
    assert.equal(ovRes.status, 200);
    const ov = (await ovRes.json()) as { modules: Array<{ id: string; levelNumber: number }> };
    assert.ok(ov.modules.length >= 2);
    assert.ok(ov.modules.every((m) => m.levelNumber === 1));

    // Level 1 module & Sumo Logic / Linux labs succeed
    assert.equal((await fetch(`${baseUrl}/api/academy/modules/mod-00`, { headers: { cookie } })).status, 200);
    assert.equal((await fetch(`${baseUrl}/api/tools/sumo/workspace`, { headers: { cookie } })).status, 200);

    // Direct URL/API bypass attempts to Level 3, Level 4, Capstone, Wiz lab, and GRC are DENIED (403)
    assert.equal((await fetch(`${baseUrl}/api/academy/modules/mod-03`, { headers: { cookie } })).status, 403);
    assert.equal((await fetch(`${baseUrl}/api/academy/modules/mod-08`, { headers: { cookie } })).status, 403);
    assert.equal((await fetch(`${baseUrl}/api/academy/capstone/evaluate`, { method: 'POST', headers: { cookie } })).status, 403);
    assert.equal((await fetch(`${baseUrl}/api/tools/wiz/workspace`, { headers: { cookie } })).status, 403);

    const grcDenied = await fetch(`${baseUrl}/api/grc/academy`, { headers: { cookie } });
    assert.equal(grcDenied.status, 403);
    const grcDeniedBody = (await grcDenied.json()) as { code: string; reason: string };
    assert.equal(grcDeniedBody.code, 'ENTITLEMENT_DENIED');
    assert.equal(grcDeniedBody.reason, 'not_enrolled');
  });

  it('3. Enforces strict GRC-only isolation, student-to-student data isolation, and blocks privilege escalation', async () => {
    mockEntitlements.set('oidc-stu-grc-a', { roles: ['student'], activeCourses: ['soc-grc-governance'] });
    mockEntitlements.set('oidc-stu-grc-b', { roles: ['student'], activeCourses: ['soc-grc-governance'] });

    const cookieA = await completeOidcBrowserLogin({
      sub: 'oidc-stu-grc-a',
      email: 'grc.a@cyberbodha.com',
      name: 'GRC Student A',
    });
    const cookieB = await completeOidcBrowserLogin({
      sub: 'oidc-stu-grc-b',
      email: 'grc.b@cyberbodha.com',
      name: 'GRC Student B',
    });

    // GRC Student A can access GRC Academy & persist progress
    assert.equal((await fetch(`${baseUrl}/api/grc/academy`, { headers: { cookie: cookieA } })).status, 200);
    const saveProg = await fetch(`${baseUrl}/api/grc/academy/progress`, {
      method: 'POST',
      headers: { cookie: cookieA, 'content-type': 'application/json' },
      body: JSON.stringify({ itemType: 'CONCEPT', moduleId: 'grc-m01', itemId: 'grc-c01-1', score: 95 }),
    });
    assert.equal(saveProg.status, 200);

    // GRC Student B CANNOT see Student A's progress (strict IDOR isolation)
    const grcB = (await (await fetch(`${baseUrl}/api/grc/academy`, { headers: { cookie: cookieB } })).json()) as {
      progress: unknown[];
    };
    assert.equal(grcB.progress.length, 0);

    // GRC-only student is DENIED SOC Academy, SOC Tooling Labs, and SOC Operations
    assert.equal((await fetch(`${baseUrl}/api/academy/overview`, { headers: { cookie: cookieA } })).status, 403);
    assert.equal((await fetch(`${baseUrl}/api/tools/hub`, { headers: { cookie: cookieA } })).status, 403);
    assert.equal((await fetch(`${baseUrl}/api/alerts`, { headers: { cookie: cookieA } })).status, 403);

    // Privilege escalation blocked: OIDC student cannot call switch-persona or read audit logs
    const esc = await fetch(`${baseUrl}/api/auth/switch-persona`, {
      method: 'POST',
      headers: { cookie: cookieA, 'content-type': 'application/json' },
      body: JSON.stringify({ userId: 'usr-admin-1' }),
    });
    assert.equal(esc.status, 403);
    assert.equal((await fetch(`${baseUrl}/api/audit/logs`, { headers: { cookie: cookieA } })).status, 403);
  });

  it('4. Enforces expired enrollment, immediate revocation, admin bypass, and logout cleanly', async () => {
    mockEntitlements.set('oidc-stu-rev', {
      roles: ['student'],
      activeCourses: ['soc-lead-program'],
    });
    const cookie = await completeOidcBrowserLogin({
      sub: 'oidc-stu-rev',
      email: 'lead.student@cyberbodha.com',
      name: 'SOC Lead Learner',
    });

    // Initially authorized for SOC Lead capstone & modules
    assert.equal((await fetch(`${baseUrl}/api/academy/modules/mod-13`, { headers: { cookie } })).status, 200);

    // Transition to expired -> immediately denied with reason 'expired'
    mockEntitlements.set('oidc-stu-rev', {
      roles: ['student'],
      activeCourses: [],
      expiredCourses: ['soc-lead-program'],
    });
    const expRes = await fetch(`${baseUrl}/api/academy/modules/mod-13`, { headers: { cookie } });
    assert.equal(expRes.status, 403);
    assert.equal(((await expRes.json()) as { reason: string }).reason, 'expired');

    // Transition to revoked -> immediately denied with reason 'revoked'
    mockEntitlements.set('oidc-stu-rev', {
      roles: ['student'],
      activeCourses: [],
      revokedCourses: ['soc-lead-program'],
    });
    const revRes = await fetch(`${baseUrl}/api/academy/modules/mod-13`, { headers: { cookie } });
    assert.equal(revRes.status, 403);
    assert.equal(((await revRes.json()) as { reason: string }).reason, 'revoked');

    // Logout clears host-only session cookie and redirects to auth.cyberbodha.com/oauth/logout
    const logoutRes = await fetch(`${baseUrl}/api/auth/oidc/logout`, {
      redirect: 'manual',
      headers: { cookie },
    });
    assert.equal(logoutRes.status, 302);
    assert.ok(logoutRes.headers.get('location')!.startsWith('https://auth.cyberbodha.com/oauth/logout'));
    const cleared = getSetCookies(logoutRes).some((c) => c.startsWith('cb_soc_session=') && c.includes('Max-Age=0'));
    assert.equal(cleared, true);

    // Admin OIDC account has full access including audit logs
    mockEntitlements.set('oidc-admin-1', { roles: ['admin'], activeCourses: [] });
    const adminCookie = await completeOidcBrowserLogin({
      sub: 'oidc-admin-1',
      email: 'admin@cyberbodha.com',
      name: 'CyberBodha Admin',
    });
    assert.equal((await fetch(`${baseUrl}/api/academy/overview`, { headers: { cookie: adminCookie } })).status, 200);
    assert.equal((await fetch(`${baseUrl}/api/grc/academy`, { headers: { cookie: adminCookie } })).status, 200);
    assert.equal((await fetch(`${baseUrl}/api/audit/logs`, { headers: { cookie: adminCookie } })).status, 200);
  });

  it('5. Verifies complete SOC entitlement matrix across L2, L3, SIEM Engineering, SOC Lead, Instructor bypass, and cross-client tokens', async () => {
    // A. SIEM Engineering-only student: ONLY mod-02 + sumo-logic allowed; mod-00, mod-06, linux, wiz, GRC all DENIED (403)
    mockEntitlements.set('oidc-stu-siem', {
      roles: ['student'],
      activeCourses: ['siem-engineering-operations'],
    });
    const siemCookie = await completeOidcBrowserLogin({
      sub: 'oidc-stu-siem',
      email: 'siem.student@cyberbodha.com',
      name: 'SIEM Learner',
    });
    assert.equal((await fetch(`${baseUrl}/api/academy/modules/mod-02`, { headers: { cookie: siemCookie } })).status, 200);
    assert.equal((await fetch(`${baseUrl}/api/tools/sumo/workspace`, { headers: { cookie: siemCookie } })).status, 200);
    assert.equal((await fetch(`${baseUrl}/api/academy/modules/mod-00`, { headers: { cookie: siemCookie } })).status, 403);
    assert.equal((await fetch(`${baseUrl}/api/academy/modules/mod-06`, { headers: { cookie: siemCookie } })).status, 403);
    assert.equal((await fetch(`${baseUrl}/api/tools/linux/exec`, { method: 'POST', headers: { cookie: siemCookie, 'content-type': 'application/json' }, body: JSON.stringify({ command: 'whoami' }) })).status, 403);
    assert.equal((await fetch(`${baseUrl}/api/tools/wiz/workspace`, { headers: { cookie: siemCookie } })).status, 403);
    assert.equal((await fetch(`${baseUrl}/api/grc/academy`, { headers: { cookie: siemCookie } })).status, 403);

    const siemHub = (await (await fetch(`${baseUrl}/api/tools/hub`, { headers: { cookie: siemCookie } })).json()) as {
      tools: Array<{ toolId: string }>;
    };
    assert.deepEqual(siemHub.tools.map((t) => t.toolId), ['sumo-logic']);

    // B. SOC L2-only student: mod-02, mod-06, netskope, python, cross-scenarios ALLOWED; mod-00 (L1), mod-03 (L3), wiz (L3), mod-08 (Lead), GRC DENIED
    mockEntitlements.set('oidc-stu-l2', {
      roles: ['student'],
      activeCourses: ['soc-l2-analyst'],
    });
    const l2Cookie = await completeOidcBrowserLogin({
      sub: 'oidc-stu-l2',
      email: 'l2.student@cyberbodha.com',
      name: 'L2 Learner',
    });
    assert.equal((await fetch(`${baseUrl}/api/academy/modules/mod-02`, { headers: { cookie: l2Cookie } })).status, 200);
    assert.equal((await fetch(`${baseUrl}/api/academy/modules/mod-06`, { headers: { cookie: l2Cookie } })).status, 200);
    assert.equal((await fetch(`${baseUrl}/api/tools/netskope/workspace`, { headers: { cookie: l2Cookie } })).status, 200);
    assert.equal((await fetch(`${baseUrl}/api/tools/cross-scenarios`, { headers: { cookie: l2Cookie } })).status, 200);
    assert.equal((await fetch(`${baseUrl}/api/academy/modules/mod-00`, { headers: { cookie: l2Cookie } })).status, 403);
    assert.equal((await fetch(`${baseUrl}/api/academy/modules/mod-03`, { headers: { cookie: l2Cookie } })).status, 403);
    assert.equal((await fetch(`${baseUrl}/api/tools/wiz/workspace`, { headers: { cookie: l2Cookie } })).status, 403);
    assert.equal((await fetch(`${baseUrl}/api/academy/modules/mod-08`, { headers: { cookie: l2Cookie } })).status, 403);
    assert.equal((await fetch(`${baseUrl}/api/grc/executive`, { headers: { cookie: l2Cookie } })).status, 403);

    // C. SOC L3-only student: mod-03/04/05, wiz, aws-security, rapid7 ALLOWED; mod-00 (L1), mod-06 (L2), mod-13 (Lead), GRC DENIED
    mockEntitlements.set('oidc-stu-l3', {
      roles: ['student'],
      activeCourses: ['soc-l3-engineer'],
    });
    const l3Cookie = await completeOidcBrowserLogin({
      sub: 'oidc-stu-l3',
      email: 'l3.student@cyberbodha.com',
      name: 'L3 Engineer Learner',
    });
    assert.equal((await fetch(`${baseUrl}/api/academy/modules/mod-03`, { headers: { cookie: l3Cookie } })).status, 200);
    assert.equal((await fetch(`${baseUrl}/api/academy/modules/mod-04`, { headers: { cookie: l3Cookie } })).status, 200);
    assert.equal((await fetch(`${baseUrl}/api/tools/wiz/workspace`, { headers: { cookie: l3Cookie } })).status, 200);
    assert.equal((await fetch(`${baseUrl}/api/tools/aws/workspace`, { headers: { cookie: l3Cookie } })).status, 200);
    assert.equal((await fetch(`${baseUrl}/api/academy/modules/mod-00`, { headers: { cookie: l3Cookie } })).status, 403);
    assert.equal((await fetch(`${baseUrl}/api/academy/modules/mod-06`, { headers: { cookie: l3Cookie } })).status, 403);
    assert.equal((await fetch(`${baseUrl}/api/academy/modules/mod-13`, { headers: { cookie: l3Cookie } })).status, 403);
    assert.equal((await fetch(`${baseUrl}/api/grc/academy`, { headers: { cookie: l3Cookie } })).status, 403);

    // D. Instructor OIDC bypass: allowed all SOC & GRC teaching resources, DENIED admin-only persona switch (403)
    mockEntitlements.set('oidc-instructor-1', {
      roles: ['instructor'],
      activeCourses: [],
    });
    const instCookie = await completeOidcBrowserLogin({
      sub: 'oidc-instructor-1',
      email: 'instructor@cyberbodha.com',
      name: 'SOC Instructor',
    });
    assert.equal((await fetch(`${baseUrl}/api/academy/modules/mod-13`, { headers: { cookie: instCookie } })).status, 200);
    assert.equal((await fetch(`${baseUrl}/api/grc/academy`, { headers: { cookie: instCookie } })).status, 200);
    assert.equal((await fetch(`${baseUrl}/api/tools/wiz/workspace`, { headers: { cookie: instCookie } })).status, 200);
    const instSwitch = await fetch(`${baseUrl}/api/auth/switch-persona`, {
      method: 'POST',
      headers: { cookie: instCookie, 'content-type': 'application/json' },
      body: JSON.stringify({ userId: 'usr-admin-1' }),
    });
    assert.equal(instSwitch.status, 403);

    // E. Cross-client token substitution: cyberbodha-website access token and ID token rejected with 401
    const now = Math.floor(Date.now() / 1000);
    const webToken = await primarySigner.sign({
      iss: 'https://auth.cyberbodha.com',
      sub: 'oidc-admin-1',
      aud: 'cyberbodha-website',
      iat: now,
      exp: now + 600,
      roles: ['admin'],
      token_use: 'access',
    });
    assert.equal(
      (await fetch(`${baseUrl}/api/academy/overview`, { headers: { Authorization: `Bearer ${webToken}` } })).status,
      401
    );
    const idTokenAsBearer = await primarySigner.sign({
      iss: 'https://auth.cyberbodha.com',
      sub: 'oidc-admin-1',
      aud: 'socacademy',
      iat: now,
      exp: now + 600,
      roles: ['admin'],
    });
    assert.equal(
      (await fetch(`${baseUrl}/api/academy/overview`, { headers: { Authorization: `Bearer ${idTokenAsBearer}` } })).status,
      401
    );
  });

  it('6. Enforces intersection-based subsection authorization, resource-level concept/lab/progress checks, and fails closed on unknown academy resources', async () => {
    // Pure unit verification: mixed-tier subsection uses INTERSECTION (never union)
    // mod-02 allows [siem, l2, analyst, lead], mod-06 allows [l2, analyst, lead]
    // Intersection MUST exclude siem-engineering-operations!
    const mixedReq = computeSubsectionRequiredCourses(['mod-02', 'mod-06']);
    assert.deepEqual(mixedReq, ['soc-l2-analyst', 'soc-analyst-professional', 'soc-lead-program']);
    assert.equal(mixedReq.includes('siem-engineering-operations'), false);

    // Mixed L1 + L3 subsection yields only courses authorized for BOTH (analyst + lead)
    const l1L3Req = computeSubsectionRequiredCourses(['mod-00', 'mod-03']);
    assert.deepEqual(l1L3Req, ['soc-analyst-professional', 'soc-lead-program']);

    // Unknown subsection fails closed (empty array)
    assert.deepEqual(requiredCoursesForSubsection('nonexistent-subsection'), []);

    // Provision all 6 distinct student account profiles
    const profiles: Array<[string, string[]]> = [
      ['l1', ['soc-l1-analyst']],
      ['l2', ['soc-l2-analyst']],
      ['l3', ['soc-l3-engineer']],
      ['siem', ['siem-engineering-operations']],
      ['lead', ['soc-lead-program']],
      ['grc', ['soc-grc-governance']],
    ];
    const cookies: Record<string, string> = {};
    for (const [key, courses] of profiles) {
      const sub = `oidc-subsec-${key}`;
      mockEntitlements.set(sub, { roles: ['student'], activeCourses: courses });
      cookies[key] = await completeOidcBrowserLogin({
        sub,
        email: `subsec.${key}@cyberbodha.com`,
        name: `Subsection ${key.toUpperCase()}`,
      });
    }

    // Subsection matrix across all 11 real subsections + 1 unknown fail-closed subsection
    const subsectionExpectations: Record<string, Record<string, number>> = {
      foundations: { l1: 200, l2: 403, l3: 403, siem: 403, lead: 200, grc: 403 },
      siem: { l1: 403, l2: 200, l3: 403, siem: 200, lead: 200, grc: 403 },
      'tools-mastery': { l1: 403, l2: 200, l3: 403, siem: 403, lead: 200, grc: 403 },
      'incident-response': { l1: 403, l2: 403, l3: 200, siem: 403, lead: 200, grc: 403 },
      'cloud-security': { l1: 403, l2: 403, l3: 200, siem: 403, lead: 200, grc: 403 },
      'vulnerability-mgmt': { l1: 403, l2: 403, l3: 200, siem: 403, lead: 200, grc: 403 },
      'team-leadership': { l1: 403, l2: 403, l3: 403, siem: 403, lead: 200, grc: 403 },
      'sla-delivery': { l1: 403, l2: 403, l3: 403, siem: 403, lead: 200, grc: 403 },
      'client-governance': { l1: 403, l2: 403, l3: 403, siem: 403, lead: 200, grc: 403 },
      'shift-management': { l1: 403, l2: 403, l3: 403, siem: 403, lead: 200, grc: 403 },
      labs: { l1: 403, l2: 403, l3: 403, siem: 403, lead: 200, grc: 403 },
      'unknown-subsection-slug': { l1: 403, l2: 403, l3: 403, siem: 403, lead: 403, grc: 403 },
    };

    for (const [slug, expectedByRole] of Object.entries(subsectionExpectations)) {
      for (const [role, expectedStatus] of Object.entries(expectedByRole)) {
        const res = await fetch(`${baseUrl}/api/academy/subsection/${slug}`, {
          headers: { cookie: cookies[role]! },
        });
        assert.equal(res.status, expectedStatus, `subsection/${slug} for ${role}`);
      }
    }

    // Resource-level checks on concepts, concept progress POST, and lab validation POST
    // SIEM-only can read & submit progress on c-02-1 (mod-02) and lab-02, DENIED on c-06-1 (mod-06) and lab-06
    assert.equal((await fetch(`${baseUrl}/api/academy/concepts/c-02-1`, { headers: { cookie: cookies.siem! } })).status, 200);
    assert.equal((await fetch(`${baseUrl}/api/academy/concepts/c-06-1`, { headers: { cookie: cookies.siem! } })).status, 403);
    assert.equal(
      (await fetch(`${baseUrl}/api/academy/concepts/c-06-1/progress`, {
        method: 'POST',
        headers: { cookie: cookies.siem!, 'content-type': 'application/json' },
        body: JSON.stringify({ answers: {}, exerciseCompleted: true }),
      })).status,
      403
    );
    assert.equal(
      (await fetch(`${baseUrl}/api/academy/labs/lab-06/validate`, {
        method: 'POST',
        headers: { cookie: cookies.siem!, 'content-type': 'application/json' },
        body: JSON.stringify({ selectedOptionId: 'a' }),
      })).status,
      403
    );

    // Unknown module, concept, and lab IDs FAIL CLOSED (403) even for SOC Lead
    assert.equal((await fetch(`${baseUrl}/api/academy/modules/mod-999`, { headers: { cookie: cookies.lead! } })).status, 403);
    assert.equal((await fetch(`${baseUrl}/api/academy/concepts/c-999-1`, { headers: { cookie: cookies.lead! } })).status, 403);
    assert.equal(
      (await fetch(`${baseUrl}/api/academy/labs/lab-999/validate`, {
        method: 'POST',
        headers: { cookie: cookies.lead!, 'content-type': 'application/json' },
        body: JSON.stringify({}),
      })).status,
      403
    );
  });

  it('7. Fails closed on unmatched tooling paths and enforces exact tools.ts authorization across L1, L2, L3, SIEM, SOC Lead, and GRC-only', async () => {
    // Pure unit verification of fail-closed resolver
    assert.deepEqual(resolveRequiredCoursesForToolRequest({ path: '/unmatched-route' } as any), []);
    assert.deepEqual(resolveRequiredCoursesForToolRequest({ path: '/sumo-evil/bypass' } as any), []);
    assert.deepEqual(resolveRequiredCoursesForToolRequest({ path: '/catalog/unknown-tool' } as any), []);
    assert.deepEqual(resolveRequiredCoursesForToolRequest({ path: '/unknown-tool/assessment' } as any), []);

    const profiles: Array<[string, string[]]> = [
      ['l1', ['soc-l1-analyst']],
      ['l2', ['soc-l2-analyst']],
      ['l3', ['soc-l3-engineer']],
      ['siem', ['siem-engineering-operations']],
      ['lead', ['soc-lead-program']],
      ['grc', ['soc-grc-governance']],
    ];
    const cookies: Record<string, string> = {};
    for (const [key, courses] of profiles) {
      const sub = `oidc-tools-${key}`;
      mockEntitlements.set(sub, { roles: ['student'], activeCourses: courses });
      cookies[key] = await completeOidcBrowserLogin({
        sub,
        email: `tools.${key}@cyberbodha.com`,
        name: `Tools ${key.toUpperCase()}`,
      });
    }

    interface ToolRouteCheck {
      method: 'GET' | 'POST';
      path: string;
      body?: Record<string, unknown>;
      expected: Record<string, number>;
    }

    const checks: ToolRouteCheck[] = [
      {
        method: 'GET',
        path: '/api/tools/hub',
        expected: { l1: 200, l2: 200, l3: 200, siem: 200, lead: 200, grc: 403 },
      },
      {
        method: 'GET',
        path: '/api/tools/sumo/workspace',
        expected: { l1: 200, l2: 200, l3: 403, siem: 200, lead: 200, grc: 403 },
      },
      {
        method: 'POST',
        path: '/api/tools/sumo/query',
        body: { query: '_sourceCategory=*' },
        expected: { l1: 200, l2: 200, l3: 403, siem: 200, lead: 200, grc: 403 },
      },
      {
        method: 'POST',
        path: '/api/tools/linux/exec',
        body: { command: 'whoami' },
        expected: { l1: 200, l2: 200, l3: 403, siem: 403, lead: 200, grc: 403 },
      },
      {
        method: 'GET',
        path: '/api/tools/networking/workspace',
        expected: { l1: 200, l2: 200, l3: 403, siem: 403, lead: 200, grc: 403 },
      },
      {
        method: 'GET',
        path: '/api/tools/jira/workspace',
        expected: { l1: 200, l2: 200, l3: 403, siem: 403, lead: 200, grc: 403 },
      },
      {
        method: 'GET',
        path: '/api/tools/netskope/workspace',
        expected: { l1: 403, l2: 200, l3: 403, siem: 403, lead: 200, grc: 403 },
      },
      {
        method: 'GET',
        path: '/api/tools/python/workspace',
        expected: { l1: 403, l2: 200, l3: 403, siem: 403, lead: 200, grc: 403 },
      },
      {
        method: 'GET',
        path: '/api/tools/wiz/workspace',
        expected: { l1: 403, l2: 403, l3: 200, siem: 403, lead: 200, grc: 403 },
      },
      {
        method: 'GET',
        path: '/api/tools/aws/workspace',
        expected: { l1: 403, l2: 403, l3: 200, siem: 403, lead: 200, grc: 403 },
      },
      {
        method: 'GET',
        path: '/api/tools/rapid7/workspace',
        expected: { l1: 403, l2: 403, l3: 200, siem: 403, lead: 200, grc: 403 },
      },
      {
        method: 'GET',
        path: '/api/tools/appsec/workspace?mode=ghas',
        expected: { l1: 403, l2: 403, l3: 200, siem: 403, lead: 200, grc: 403 },
      },
      {
        method: 'GET',
        path: '/api/tools/cross-scenarios',
        expected: { l1: 403, l2: 200, l3: 200, siem: 403, lead: 200, grc: 403 },
      },
      {
        method: 'GET',
        path: '/api/tools/integration-center',
        expected: { l1: 403, l2: 200, l3: 200, siem: 403, lead: 200, grc: 403 },
      },
      {
        method: 'GET',
        path: '/api/tools/catalog/wiz',
        expected: { l1: 403, l2: 403, l3: 200, siem: 403, lead: 200, grc: 403 },
      },
      {
        method: 'POST',
        path: '/api/tools/wiz/labs/wiz-lab-1/complete',
        body: { evidenceNotes: 'test' },
        expected: { l1: 403, l2: 403, l3: 200, siem: 403, lead: 200, grc: 403 },
      },
      {
        method: 'POST',
        path: '/api/tools/netskope/assessment',
        body: { answers: {} },
        expected: { l1: 403, l2: 200, l3: 403, siem: 403, lead: 200, grc: 403 },
      },
      // Unmatched & unknown tooling paths MUST fail closed (403) for ALL 6 student types (even SOC Lead!)
      {
        method: 'GET',
        path: '/api/tools/unmapped-secret-path',
        expected: { l1: 403, l2: 403, l3: 403, siem: 403, lead: 403, grc: 403 },
      },
      {
        method: 'GET',
        path: '/api/tools/sumo-evil-prefix',
        expected: { l1: 403, l2: 403, l3: 403, siem: 403, lead: 403, grc: 403 },
      },
      {
        method: 'GET',
        path: '/api/tools/catalog/unknown-tool',
        expected: { l1: 403, l2: 403, l3: 403, siem: 403, lead: 403, grc: 403 },
      },
      {
        method: 'POST',
        path: '/api/tools/unknown-tool/assessment',
        body: { answers: {} },
        expected: { l1: 403, l2: 403, l3: 403, siem: 403, lead: 403, grc: 403 },
      },
    ];

    for (const check of checks) {
      for (const [role, expectedStatus] of Object.entries(check.expected)) {
        const res = await fetch(`${baseUrl}${check.path}`, {
          method: check.method,
          headers: {
            cookie: cookies[role]!,
            ...(check.body ? { 'content-type': 'application/json' } : {}),
          },
          ...(check.body ? { body: JSON.stringify(check.body) } : {}),
        });
        assert.equal(res.status, expectedStatus, `${check.method} ${check.path} for ${role}`);
      }
    }
  });

  it('8. Blocks legacy demo/HS256 auth bypass and fails closed when OIDC identity configuration is missing', async () => {
    setRuntimeOidcConfig({ legacyDemoAuthEnabled: false });
    try {
      // Legacy password login is rejected (403) when legacyDemoAuthEnabled=false
      const legacyLogin = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: 'naveen@socleados.io', password: 'Password123!' }),
      });
      assert.equal(legacyLogin.status, 403);

      // Temporarily clear OIDC config (simulating missing Cloudflare secrets while legacy auth stays disabled)
      setRuntimeOidcConfig({
        issuerUrl: '',
        clientSecret: '',
        sessionSecret: '',
        serviceKey: '',
        legacyDemoAuthEnabled: false,
      });

      const loginInit = await fetch(`${baseUrl}/api/auth/oidc/login`, { redirect: 'manual' });
      assert.equal(loginInit.status, 503);

      const unauthApi = await fetch(`${baseUrl}/api/academy/overview`);
      assert.equal(unauthApi.status, 401);

      const unauthTools = await fetch(`${baseUrl}/api/tools/hub`);
      assert.equal(unauthTools.status, 401);
    } finally {
      // Restore OIDC config cleanly
      setRuntimeOidcConfig({
        issuerUrl: 'https://auth.cyberbodha.com',
        clientId: 'socacademy',
        clientSecret: 'soc-client-secret-test',
        sessionSecret: 'soc-session-encryption-secret-32-bytes-minimum',
        serviceKey: 'soc-service-key-test',
        legacyDemoAuthEnabled: true,
      });
    }
  });
});
