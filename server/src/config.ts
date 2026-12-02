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
};

export function setRuntimeJwtSecret(secret?: string): void {
  if (secret && secret.trim().length > 0) {
    config.jwtSecret = secret.trim();
  }
}
