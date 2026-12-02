export interface IntegrationStatus {
  id: string;
  name: string;
  category: 'SIEM' | 'CSPM' | 'DLP' | 'VULNERABILITY' | 'CLOUD' | 'ITSM';
  mode: 'SIMULATED' | 'LIVE_VERIFIED';
  configured: boolean;
  connected: boolean;
  requiredEnvVars: string[];
  missingEnvVars: string[];
  lastCheckedAt: string | null;
  statusMessage: string;
  capabilities: string[];
}

export interface IntegrationAdapter {
  readonly id: string;
  readonly name: string;
  readonly category: IntegrationStatus['category'];
  readonly requiredEnvVars: string[];
  readonly capabilities: string[];
  getStatus(): IntegrationStatus;
  verifyConnectivity(): Promise<IntegrationStatus>;
}
