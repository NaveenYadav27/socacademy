import { Router } from 'express';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { recordAuditLog } from '../middleware/audit.js';
import { simulationEngine, SimulationScenario } from '../services/simulationEngine.js';

export const simulationRouter = Router();
simulationRouter.use(authenticate);

simulationRouter.get('/state', async (_req, res) => {
  const state = await simulationEngine.getState();
  res.json({ simulation: state });
});

simulationRouter.post('/start', requirePermission('simulation:control'), async (req, res) => {
  const { scenario, speed } = req.body || {};
  const state = await simulationEngine.start(scenario as SimulationScenario | undefined, speed ? Number(speed) : undefined);
  await recordAuditLog({
    user: req.user,
    action: 'SIMULATION_STARTED',
    entityType: 'SIMULATION',
    recordId: state.activeScenario,
    newValue: { speed: state.speedMultiplier, scenario: state.activeScenario },
    ipAddress: req.ip,
  });
  res.json({ simulation: state });
});

simulationRouter.post('/pause', requirePermission('simulation:control'), async (req, res) => {
  const state = await simulationEngine.pause();
  await recordAuditLog({
    user: req.user,
    action: 'SIMULATION_PAUSED',
    entityType: 'SIMULATION',
    recordId: state.activeScenario,
    ipAddress: req.ip,
  });
  res.json({ simulation: state });
});

simulationRouter.post('/reset', requirePermission('simulation:control'), async (req, res) => {
  const state = await simulationEngine.reset();
  await recordAuditLog({
    user: req.user,
    action: 'SIMULATION_RESET',
    entityType: 'SIMULATION',
    recordId: 'default',
    newValue: 'Reset to clean enterprise baseline seed',
    ipAddress: req.ip,
  });
  res.json({ simulation: state });
});

simulationRouter.post('/config', requirePermission('simulation:control'), async (req, res) => {
  const { scenario, speed } = req.body || {};
  if (scenario) await simulationEngine.setScenario(scenario as SimulationScenario);
  if (speed) await simulationEngine.setSpeed(Number(speed));
  const state = await simulationEngine.getState();
  res.json({ simulation: state });
});

simulationRouter.post('/trigger', requirePermission('simulation:control'), async (req, res) => {
  const { scenario } = req.body || {};
  const generated = await simulationEngine.triggerScenarioEvent(
    (scenario as SimulationScenario | undefined) || undefined,
    req.user
  );
  const state = await simulationEngine.getState();
  res.status(201).json({ generated, simulation: state });
});
