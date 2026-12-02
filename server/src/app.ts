import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import fs from 'node:fs';
import path from 'node:path';
import { config, isCloudflareWorkerRuntime } from './config.js';
import { getDb } from './db/adapter.js';
import { authRouter } from './routes/auth.js';
import { dashboardRouter } from './routes/dashboard.js';
import { shiftRouter } from './routes/shift.js';
import { alertsRouter } from './routes/alerts.js';
import { cloudRouter } from './routes/cloud.js';
import { vulnerabilitiesRouter } from './routes/vulnerabilities.js';
import { incidentsRouter } from './routes/incidents.js';
import { teamRouter } from './routes/team.js';
import { handoversRouter } from './routes/handovers.js';
import { slaRouter } from './routes/sla.js';
import { clientRouter } from './routes/client.js';
import { runbooksRouter } from './routes/runbooks.js';
import { auditRouter } from './routes/audit.js';
import { analyticsRouter } from './routes/analytics.js';
import { simulationRouter } from './routes/simulation.js';
import { integrationsRouter } from './routes/integrations.js';
import { academyRouter } from './routes/academy.js';
import { toolsRouter } from './routes/tools.js';
import { grcRouter } from './routes/grc.js';

function nativeJsonBodyParser(maxBytes = 2 * 1024 * 1024): express.RequestHandler {
  return (req, res, next) => {
    if (req.body !== undefined) return next();
    const method = (req.method || 'GET').toUpperCase();
    if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
      req.body = {};
      return next();
    }
    const contentType = String(req.headers['content-type'] || '').toLowerCase();
    if (!contentType.includes('json')) {
      req.body = {};
      return next();
    }

    const chunks: Buffer[] = [];
    let total = 0;
    let aborted = false;

    req.on('data', (chunk: Buffer | string) => {
      if (aborted) return;
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += buf.length;
      if (total > maxBytes) {
        aborted = true;
        res.status(413).json({ error: 'Payload too large' });
        return;
      }
      chunks.push(buf);
    });

    req.on('end', () => {
      if (aborted) return;
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        req.body = {};
        return next();
      }
      try {
        req.body = JSON.parse(raw);
        return next();
      } catch {
        res.status(400).json({ error: 'Invalid JSON request body' });
      }
    });

    req.on('error', (err) => {
      if (!aborted) next(err);
    });
  };
}

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.set('etag', false);

  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cors({ origin: true, credentials: true }));
  app.use(nativeJsonBodyParser(2 * 1024 * 1024));
  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      product: 'SOC LEAD OS',
      dbDriver: getDb().driver,
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/dashboard', dashboardRouter);
  app.use('/api/shift', shiftRouter);
  app.use('/api/alerts', alertsRouter);
  app.use('/api/cloud', cloudRouter);
  app.use('/api/vulnerabilities', vulnerabilitiesRouter);
  app.use('/api/incidents', incidentsRouter);
  app.use('/api/team', teamRouter);
  app.use('/api/handovers', handoversRouter);
  app.use('/api/sla', slaRouter);
  app.use('/api/client', clientRouter);
  app.use('/api/runbooks', runbooksRouter);
  app.use('/api/audit', auditRouter);
  app.use('/api/analytics', analyticsRouter);
  app.use('/api/simulation', simulationRouter);
  app.use('/api/integrations', integrationsRouter);
  app.use('/api/academy', academyRouter);
  app.use('/api/tools', toolsRouter);
  app.use('/api/grc', grcRouter);

  // Serve built React frontend in Node production mode (Cloudflare Workers uses [assets] binding)
  if (!isCloudflareWorkerRuntime() && fs.existsSync(config.clientDistDir)) {
    app.use(express.static(config.clientDistDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      res.sendFile(path.join(config.clientDistDir, 'index.html'));
    });
  }

  app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('Unhandled API error:', err);
    res.status(err?.status || 500).json({ error: err?.message || 'Internal server error' });
  });

  return app;
}
