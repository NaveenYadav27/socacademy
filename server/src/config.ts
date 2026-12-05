import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function isCloudflareWorkerRuntime(): boolean {
  const g = globalThis as Record<string, unknown>;
  return Boolean(g.__CF_WORKER__) || (typeof g.WebSocketPair !== 'undefined' && typeof g.caches !== 'undefined');
}

let projectRoot = '.';
if (!isCloudflareWorkerRuntime()) {
  try {
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);
    projectRoot = path.resolve(__dirname, '..', '..');
    const dotenvName = 'dot' + 'env';
    // Lazy non-bundled dotenv load on Node hosts only
    import(/* @vite-ignore */ dotenvName)
      .then((m) => m.default?.config?.({ path: path.join(projectRoot, '.env') }))
      .catch(() => {});
  } catch {
    projectRoot = '.';
  }
}

const envObj = (typeof process !== 'undefined' && process.env ? process.env : {}) as Record<string, string | undefined>;

export interface OidcRuntimeConfig {
  issuerUrl: string;
  clientId: string;
  clientSecret: string;
  sessionSecret: string;
  serviceKey: string;
  legacyDemoAuthEnabled: boolean;
}

export const config = {
  nodeEnv: envObj.NODE_ENV || 'development',
  port: Number(envObj.PORT || 4000),
  corsOrigin: envObj.CORS_ORIGIN || 'http://localhost:5173',
  jwtSecret: envObj.JWT_SECRET || 'soc-lead-os-dev-secret-key-change-in-prod',
  sessionTtlHours: Number(envObj.SESSION_TTL_HOURS || 12),
  databaseUrl: envObj.DATABASE_URL || '',
  sqlitePath: envObj.SQLITE_PATH
    ? path.resolve(projectRoot, envObj.SQLITE_PATH)
    : path.join(projectRoot, 'data', 'soc-lead-os.db'),
  projectRoot,
  migrationsDir: path.join(projectRoot, 'database', 'migrations'),
  clientDistDir: path.join(projectRoot, 'client', 'dist'),
  oidc: {
    issuerUrl: (envObj.AUTH_ISSUER_URL || '').trim().replace(/\/+$/, ''),
    clientId: (envObj.AUTH_CLIENT_ID || 'socacademy').trim(),
    clientSecret: (envObj.AUTH_CLIENT_SECRET || '').trim(),
    sessionSecret: (envObj.AUTH_SESSION_SECRET || '').trim(),
    serviceKey: (envObj.AUTH_SERVICE_KEY || '').trim(),
    // Fail closed in Cloudflare Workers, production, or when OIDC is configured;
    // only allow local unconfigured dev/test fallback unless explicitly set.
    legacyDemoAuthEnabled:
      envObj.LEGACY_DEMO_AUTH_ENABLED === 'true'
        ? true
        : envObj.LEGACY_DEMO_AUTH_ENABLED === 'false' ||
            isCloudflareWorkerRuntime() ||
            (envObj.NODE_ENV || 'development') === 'production' ||
            Boolean((envObj.AUTH_ISSUER_URL || '').trim())
          ? false
          : true,
  } as OidcRuntimeConfig,
};

export function isOidcConfigured(): boolean {
  return Boolean(
    config.oidc.issuerUrl &&
      config.oidc.clientId &&
      config.oidc.clientSecret &&
      config.oidc.sessionSecret &&
      config.oidc.serviceKey
  );
}

export function setRuntimeJwtSecret(secret?: string): void {
  if (secret && secret.trim().length > 0) {
    config.jwtSecret = secret.trim();
  }
}

export function setRuntimeOidcConfig(partial: Partial<OidcRuntimeConfig>): void {
  if (partial.issuerUrl !== undefined) {
    config.oidc.issuerUrl = partial.issuerUrl.trim().replace(/\/+$/, '');
  }
  if (partial.clientId !== undefined && partial.clientId.trim().length > 0) {
    config.oidc.clientId = partial.clientId.trim();
  }
  if (partial.clientSecret !== undefined) {
    config.oidc.clientSecret = partial.clientSecret.trim();
  }
  if (partial.sessionSecret !== undefined) {
    config.oidc.sessionSecret = partial.sessionSecret.trim();
  }
  if (partial.serviceKey !== undefined) {
    config.oidc.serviceKey = partial.serviceKey.trim();
  }
  if (partial.legacyDemoAuthEnabled !== undefined) {
    config.oidc.legacyDemoAuthEnabled = partial.legacyDemoAuthEnabled;
  }
}
