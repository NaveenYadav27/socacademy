import type { Request } from 'express';
import { config, isOidcConfigured } from '../config.js';

export interface OidcUserClaims {
  sub: string;
  email: string;
  name: string;
  roles: string[];
  entitlement_version?: number;
  iss: string;
  aud: string;
  exp: number;
}

export interface SealedOidcSession {
  access_token: string;
  refresh_token?: string;
  expires_at: number;
  user: {
    sub: string;
    email: string;
    name: string;
    roles: string[];
    entitlement_version?: number;
  };
}

export interface OidcTransaction {
  state: string;
  nonce: string;
  code_verifier: string;
  return_to: string;
  created_at: number;
}

export interface EntitlementVerificationResult {
  authorized: boolean;
  reason: string;
  matched_courses?: string[];
  active_courses: string[];
  roles?: string[];
  expires_at?: string | null;
  revoked_at?: string | null;
  revoked_reason?: string | null;
  bypass_role?: string;
}

interface PublicJwk extends JsonWebKey {
  kid: string;
  kty: string;
  crv?: string;
  x?: string;
  y?: string;
}

let customFetcher: typeof fetch | null = null;
const jwksCache = new Map<string, { fetchedAt: number; keys: PublicJwk[] }>();
const JWKS_TTL_MS = 5 * 60 * 1000;

export function setOidcFetcherForTesting(fetcher: typeof fetch | null): void {
  customFetcher = fetcher;
  jwksCache.clear();
}

export function clearJwksCache(): void {
  jwksCache.clear();
}

function getFetcher(): typeof fetch {
  return customFetcher ?? fetch;
}

export function base64UrlEncode(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function base64UrlDecode(input: string): Uint8Array<ArrayBuffer> {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (input.length % 4)) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export function randomBase64Url(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return base64UrlEncode(bytes);
}

export async function sha256Base64Url(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return base64UrlEncode(new Uint8Array(digest));
}

export function timingSafeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const aBytes = enc.encode(a);
  const bBytes = enc.encode(b);
  const maxLen = Math.max(aBytes.length, bBytes.length);
  let diff = aBytes.length ^ bBytes.length;
  for (let i = 0; i < maxLen; i++) {
    diff |= (aBytes[i] ?? 0) ^ (bBytes[i] ?? 0);
  }
  return diff === 0;
}

export function isHttpsExpressRequest(req: Request): boolean {
  const forwarded = String(req.headers['x-forwarded-proto'] || '').split(',')[0]?.trim().toLowerCase();
  if (forwarded === 'https') return true;
  if (forwarded === 'http') return false;
  return req.protocol === 'https' || Boolean(req.secure);
}

export function getRequestOrigin(req: Request): string {
  const proto = isHttpsExpressRequest(req) ? 'https' : 'http';
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || `localhost:${config.port}`).split(',')[0]!.trim();
  return `${proto}://${host}`;
}

export function sessionCookieName(req: Request): string {
  return isHttpsExpressRequest(req) ? '__Host-cb_soc_session' : 'cb_soc_session';
}

export function txCookieName(req: Request): string {
  return isHttpsExpressRequest(req) ? '__Host-cb_soc_oidc_tx' : 'cb_soc_oidc_tx';
}

export function parseCookieHeader(cookieHeader?: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

/**
 * Strictly host-only cookie (NO Domain= attribute) so SOC Academy never depends on
 * a shared parent-domain cookie.
 */
export function buildHostOnlyCookie(req: Request, name: string, value: string, maxAgeSeconds: number): string {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${Math.max(0, Math.floor(maxAgeSeconds))}`,
  ];
  if (isHttpsExpressRequest(req)) {
    parts.push('Secure');
  }
  return parts.join('; ');
}

export function sanitizeReturnTo(raw?: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return '/academy';
  return raw;
}

async function deriveAesKey(secret: string): Promise<CryptoKey> {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret));
  return crypto.subtle.importKey('raw', hash, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

export async function sealJson<T>(data: T, secret = config.oidc.sessionSecret): Promise<string> {
  const key = await deriveAesKey(secret);
  const iv = new Uint8Array(12);
  crypto.getRandomValues(iv);
  const plaintext = new TextEncoder().encode(JSON.stringify(data));
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintext);
  return `${base64UrlEncode(iv)}.${base64UrlEncode(new Uint8Array(ciphertext))}`;
}

export async function unsealJson<T>(token: string, secret = config.oidc.sessionSecret): Promise<T | null> {
  if (!secret) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  try {
    const iv = base64UrlDecode(parts[0]!);
    const ciphertext = base64UrlDecode(parts[1]!);
    const key = await deriveAesKey(secret);
    const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext);
    return JSON.parse(new TextDecoder().decode(plaintext)) as T;
  } catch {
    return null;
  }
}

async function fetchJwks(issuerUrl: string, forceRefresh = false): Promise<PublicJwk[]> {
  const cached = jwksCache.get(issuerUrl);
  if (!forceRefresh && cached && Date.now() - cached.fetchedAt < JWKS_TTL_MS) {
    return cached.keys;
  }
  const res = await getFetcher()(`${issuerUrl}/.well-known/jwks.json`, {
    headers: { accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`Unable to fetch JWKS (${res.status})`);
  }
  const body = (await res.json()) as { keys?: PublicJwk[] };
  const keys = Array.isArray(body.keys) ? body.keys : [];
  jwksCache.set(issuerUrl, { fetchedAt: Date.now(), keys });
  return keys;
}

export async function verifyOidcJwt(
  jwtToken: string,
  expectedTokenUse?: 'access' | 'id'
): Promise<OidcUserClaims & { nonce?: string; token_use?: string } | null> {
  if (!config.oidc.issuerUrl || !config.oidc.clientId) return null;

  const segments = jwtToken.split('.');
  if (segments.length !== 3) return null;
  const [headerSeg, payloadSeg, sigSeg] = segments as [string, string, string];

  let header: { alg?: string; kid?: string };
  let payload: Record<string, unknown>;
  try {
    const dec = new TextDecoder();
    header = JSON.parse(dec.decode(base64UrlDecode(headerSeg))) as { alg?: string; kid?: string };
    payload = JSON.parse(dec.decode(base64UrlDecode(payloadSeg))) as Record<string, unknown>;
  } catch {
    return null;
  }

  if (header.alg !== 'ES256' || !header.kid) return null;

  let keys: PublicJwk[];
  try {
    keys = await fetchJwks(config.oidc.issuerUrl, false);
  } catch {
    return null;
  }
  let matched = keys.find((k) => k.kid === header.kid);
  if (!matched) {
    try {
      keys = await fetchJwks(config.oidc.issuerUrl, true);
      matched = keys.find((k) => k.kid === header.kid);
    } catch {
      return null;
    }
  }
  if (!matched) return null;

  let publicKey: CryptoKey;
  try {
    publicKey = await crypto.subtle.importKey(
      'jwk',
      matched,
      { name: 'ECDSA', namedCurve: 'P-256' },
      false,
      ['verify']
    );
  } catch {
    return null;
  }

  const validSig = await crypto.subtle.verify(
    { name: 'ECDSA', hash: 'SHA-256' },
    publicKey,
    base64UrlDecode(sigSeg),
    new TextEncoder().encode(`${headerSeg}.${payloadSeg}`)
  );
  if (!validSig) return null;

  const nowSec = Math.floor(Date.now() / 1000);
  if (payload['iss'] !== config.oidc.issuerUrl) return null;
  if (payload['aud'] !== config.oidc.clientId) return null;
  if (typeof payload['exp'] !== 'number' || payload['exp'] <= nowSec) return null;
  if (typeof payload['sub'] !== 'string' || !payload['sub']) return null;
  if (expectedTokenUse === 'access' && payload['token_use'] !== 'access') return null;
  if (expectedTokenUse === 'id' && payload['token_use'] === 'access') return null;

  return {
    sub: payload['sub'],
    email: String(payload['email'] || ''),
    name: String(payload['name'] || ''),
    roles: Array.isArray(payload['roles']) ? (payload['roles'] as string[]) : ['student'],
    entitlement_version: typeof payload['entitlement_version'] === 'number' ? payload['entitlement_version'] : undefined,
    iss: String(payload['iss']),
    aud: String(payload['aud']),
    exp: payload['exp'],
    nonce: typeof payload['nonce'] === 'string' ? payload['nonce'] : undefined,
    token_use: typeof payload['token_use'] === 'string' ? payload['token_use'] : undefined,
  };
}

export async function exchangeAuthorizationCode(params: {
  code: string;
  redirectUri: string;
  codeVerifier: string;
}): Promise<{
  access_token: string;
  id_token?: string;
  refresh_token?: string;
  expires_in?: number;
} | null> {
  const res = await getFetcher()(`${config.oidc.issuerUrl}/oauth/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: config.oidc.clientId,
      client_secret: config.oidc.clientSecret,
      code: params.code,
      redirect_uri: params.redirectUri,
      code_verifier: params.codeVerifier,
    }),
  });
  if (!res.ok) return null;
  return (await res.json()) as {
    access_token: string;
    id_token?: string;
    refresh_token?: string;
    expires_in?: number;
  };
}

export async function refreshOidcTokens(refreshToken: string): Promise<{
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
} | null> {
  const res = await getFetcher()(`${config.oidc.issuerUrl}/oauth/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      client_id: config.oidc.clientId,
      client_secret: config.oidc.clientSecret,
      refresh_token: refreshToken,
    }),
  });
  if (!res.ok) return null;
  return (await res.json()) as {
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
  };
}

/**
 * Authoritative real-time server-to-server entitlement verification against auth.cyberbodha.com.
 * Uses X-Service-Key (never exposed to browser) and immediately detects revoked, expired, or suspended access.
 */
export async function verifyEntitlementsLive(params: {
  subject: string;
  courseSlugs?: string[];
  academy?: 'socacademy';
  allowAdminBypass?: boolean;
  allowInstructorBypass?: boolean;
}): Promise<EntitlementVerificationResult> {
  if (!isOidcConfigured()) {
    return { authorized: false, reason: 'oidc_not_configured', active_courses: [] };
  }

  try {
    const res = await getFetcher()(`${config.oidc.issuerUrl}/api/v1/entitlements/verify`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-service-key': config.oidc.serviceKey,
      },
      body: JSON.stringify({
        subject: params.subject,
        ...(params.courseSlugs && params.courseSlugs.length > 0 ? { course_slugs: params.courseSlugs } : {}),
        ...(params.academy ? { academy: params.academy } : {}),
        allow_admin_bypass: params.allowAdminBypass ?? true,
        allow_instructor_bypass: params.allowInstructorBypass ?? true,
      }),
    });

    if (!res.ok) {
      return { authorized: false, reason: `verify_http_${res.status}`, active_courses: [] };
    }

    const body = (await res.json()) as EntitlementVerificationResult;
    return {
      authorized: Boolean(body.authorized),
      reason: body.reason || (body.authorized ? 'active' : 'denied'),
      matched_courses: body.matched_courses,
      active_courses: Array.isArray(body.active_courses) ? body.active_courses : [],
      roles: body.roles,
      expires_at: body.expires_at ?? null,
      revoked_at: body.revoked_at ?? null,
      revoked_reason: body.revoked_reason ?? null,
      bypass_role: body.bypass_role,
    };
  } catch {
    // Fail closed if central identity authority is unreachable
    return { authorized: false, reason: 'entitlement_service_unavailable', active_courses: [] };
  }
}
