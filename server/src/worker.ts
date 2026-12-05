import { httpServerHandler } from 'cloudflare:node';
import { env } from 'cloudflare:workers';
import { createApp } from './app.js';
import { configureD1Database, type D1DatabaseLike } from './db/adapter.js';
import { setRuntimeJwtSecret, setRuntimeOidcConfig } from './config.js';

(globalThis as Record<string, unknown>).__CF_WORKER__ = true;

interface WorkerEnv {
  DB: D1DatabaseLike;
  ASSETS: { fetch(request: Request): Promise<Response> };
  JWT_SECRET?: string;
  AUTH_ISSUER_URL?: string;
  AUTH_CLIENT_ID?: string;
  AUTH_CLIENT_SECRET?: string;
  AUTH_SESSION_SECRET?: string;
  AUTH_SERVICE_KEY?: string;
  LEGACY_DEMO_AUTH_ENABLED?: string;
}

let activeWorkerEnv: WorkerEnv | null = null;

// Resolve request-scoped D1 binding through cloudflare:workers env proxy (with fetch env fallback)
configureD1Database(() => (env as unknown as WorkerEnv)?.DB || (activeWorkerEnv as WorkerEnv).DB);

const app = createApp();
app.listen(8787);

const expressHandler = httpServerHandler({ port: 8787 }) as {
  fetch(request: Request, env: WorkerEnv, ctx: unknown): Promise<Response>;
};

export default {
  async fetch(request: Request, workerEnv: WorkerEnv, ctx: unknown): Promise<Response> {
    activeWorkerEnv = workerEnv;
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      if (workerEnv.JWT_SECRET) {
        setRuntimeJwtSecret(workerEnv.JWT_SECRET);
      }
      setRuntimeOidcConfig({
        issuerUrl: workerEnv.AUTH_ISSUER_URL ?? '',
        clientId: workerEnv.AUTH_CLIENT_ID || 'socacademy',
        clientSecret: workerEnv.AUTH_CLIENT_SECRET ?? '',
        sessionSecret: workerEnv.AUTH_SESSION_SECRET ?? '',
        serviceKey: workerEnv.AUTH_SERVICE_KEY ?? '',
        // Fail closed on Cloudflare Workers: legacy demo login is disabled unless explicitly opted in
        legacyDemoAuthEnabled: workerEnv.LEGACY_DEMO_AUTH_ENABLED === 'true',
      });
      return expressHandler.fetch(request, workerEnv, ctx);
    }
    const assetResponse = await workerEnv.ASSETS.fetch(request);
    if (assetResponse.status === 404 && !url.pathname.split('/').pop()?.includes('.')) {
      return workerEnv.ASSETS.fetch(new Request(new URL('/index.html', request.url), request));
    }
    return assetResponse;
  },
};
