export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  title: string;
  roleCode: string;
  roleName?: string;
  tier: string;
  region: string;
  shiftName: string;
  permissions: string[];
  authSource?: 'legacy' | 'oidc';
  oidcRoles?: string[];
}

export interface GrcFrameworkMetric {
  code: string;
  name: string;
  scorePct: number;
  status: 'COMPLIANT' | 'AT_RISK' | 'NON_COMPLIANT';
}

export interface GrcKpis {
  complianceScorePct: number;
  riskPostureIndex: number;
  openRisks: number;
  criticalHighRisks: number;
  controlEffectivenessPct: number;
  auditReadinessPct: number;
  policyExceptions: number;
  governanceActionsOpen: number;
  slaCompliancePct: number;
  auditEventsLogged: number;
  frameworks: GrcFrameworkMetric[];
}

export interface TopbarTelemetry {
  serverTimeIso: string;
  usShiftStatus: string;
  indiaTeamStatus: string;
  indiaActiveAnalysts: number;
  activeIncidents: number;
  p1Incidents: number;
  slaBreaches: number;
  slaAtRisk: number;
  unassignedTickets: number;
  pendingApprovals: number;
  simulationRunning: boolean;
  simulationScenario: string;
  grcKpis?: GrcKpis;
}

export interface ComputedSla {
  priority: string;
  stage: string;
  targetMinutes: number;
  elapsedMinutes: number;
  remainingMinutes: number;
  percentConsumed: number;
  status: 'ON_TRACK' | 'AT_RISK' | 'BREACHED' | 'MET';
  ackDurationMinutes: number | null;
  resolveDurationMinutes: number | null;
  breached: boolean;
  atRisk: boolean;
}
