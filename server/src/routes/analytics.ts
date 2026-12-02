import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { computeAnalyticsAndIntelligence } from '../services/metricsService.js';

export const analyticsRouter = Router();
analyticsRouter.use(authenticate);

analyticsRouter.get('/intelligence', async (_req, res) => {
  const report = await computeAnalyticsAndIntelligence();
  res.json(report);
});
