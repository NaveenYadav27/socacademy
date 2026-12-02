import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { computeExecutiveDashboard } from '../services/metricsService.js';
import { simulationEngine } from '../services/simulationEngine.js';

export const dashboardRouter = Router();

dashboardRouter.use(authenticate);

dashboardRouter.get('/executive', async (_req, res) => {
  const data = await computeExecutiveDashboard();
  const sim = await simulationEngine.getState();
  res.json({ ...data, simulation: sim });
});

dashboardRouter.get('/topbar', async (_req, res) => {
  const data = await computeExecutiveDashboard();
  const sim = await simulationEngine.getState();
  res.json({
    serverTimeIso: new Date().toISOString(),
    usShiftStatus: data.operationalHealth.usCommandStatus.leadOnline ? 'US COMMAND ACTIVE' : 'US ON-CALL',
    indiaTeamStatus: data.operationalHealth.indiaShiftCoverage.status,
    indiaActiveAnalysts: data.operationalHealth.indiaShiftCoverage.activeCount,
    activeIncidents: data.kpis.openIncidents,
    p1Incidents: data.kpis.p1Incidents,
    slaBreaches: data.kpis.slaBreaches,
    slaAtRisk: data.kpis.slaAtRisk,
    unassignedTickets: data.kpis.unassignedTickets,
    pendingApprovals: data.kpis.pendingApprovals,
    simulationRunning: sim.isRunning,
    simulationScenario: sim.activeScenario,
    grcKpis: data.grcKpis,
  });
});
