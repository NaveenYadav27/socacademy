import { Router } from 'express';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { recordAuditLog } from '../middleware/audit.js';
import { getAllIntegrationStatuses, verifyIntegrationAdapter } from '../services/integrations/adapters.js';

export const integrationsRouter = Router();
integrationsRouter.use(authenticate);

integrationsRouter.get('/', (_req, res) => {
  res.json({
    modeSummary: 'SIMULATION_FIRST',
    notice: 'External integrations operate in Simulation Mode until credentials, connectivity, and data retrieval are validated.',
    adapters: getAllIntegrationStatuses(),
  });
});

integrationsRouter.post('/:id/verify', requirePermission('simulation:control'), async (req, res) => {
  const result = await verifyIntegrationAdapter(String(req.params.id));
  if (!result) {
    res.status(404).json({ error: 'Integration adapter not found' });
    return;
  }
  await recordAuditLog({
    user: req.user,
    action: 'INTEGRATION_CONNECTIVITY_CHECK',
    entityType: 'INTEGRATION',
    recordId: result.id,
    newValue: { mode: result.mode, connected: result.connected, configured: result.configured },
    ipAddress: req.ip,
  });
  res.json({ adapter: result });
});
