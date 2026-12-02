import { httpServerHandler } from 'cloudflare:node';
import { env } from 'cloudflare:workers';
import { createApp } from './app.js';
import { configureD1Database, type D1DatabaseLike } from './db/adapter.js';
import { setRuntimeJwtSecret } from './config.js';

(globalThis as Record<string, unknown>).__CF_WORKER__ = true;

interface WorkerEnv {
  DB: D1DatabaseLike;
  ASSETS: { fetch(request: Request): Promise<Response> };
  JWT_SECRET?: string;
}

// Resolve request-scoped D1 binding through cloudflare:workers env proxy
configureD1Database(() => (env as unknown as WorkerEnv).DB);

const app = createApp();
app.listen(8787);

const expressHandler = httpServerHandler({ port: 8787 }) as {
  fetch(request: Request, env: WorkerEnv, ctx: unknown): Promise<Response>;
};

export default {
  async fetch(request: Request, workerEnv: WorkerEnv, ctx: unknown): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      if (workerEnv.JWT_SECRET) {
        setRuntimeJwtSecret(workerEnv.JWT_SECRET);
      }
      return expressHandler.fetch(request, workerEnv, ctx);
    }
    return workerEnv.ASSETS.fetch(request);
  },
};
