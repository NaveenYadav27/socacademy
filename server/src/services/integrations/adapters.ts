import type { IntegrationAdapter, IntegrationStatus } from './types.js';

class BaseIntegrationAdapter implements IntegrationAdapter {
  private lastCheckedAt: string | null = null;
  private verifiedLive = false;
  private lastMessage: string;

  constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly category: IntegrationStatus['category'],
    public readonly requiredEnvVars: string[],
    public readonly capabilities: string[]
  ) {
    this.lastMessage = 'Operating in Simulation Mode. Provide credentials and pass live connectivity probe to enable real ingestion.';
  }

  private getMissingEnv(): string[] {
    return this.requiredEnvVars.filter((k) => !process.env[k] || process.env[k]?.trim() === '');
  }

  getStatus(): IntegrationStatus {
    const missing = this.getMissingEnv();
    const configured = missing.length === 0;
    const connected = configured && this.verifiedLive;

    return {
      id: this.id,
      name: this.name,
      category: this.category,
      mode: connected ? 'LIVE_VERIFIED' : 'SIMULATED',
      configured,
      connected,
      requiredEnvVars: this.requiredEnvVars,
      missingEnvVars: missing,
      lastCheckedAt: this.lastCheckedAt,
      statusMessage: connected
        ? 'Live credentials and API connectivity validated.'
        : configured
          ? 'Credentials present in environment, awaiting live connectivity validation (still running in Simulated Mode).'
          : `Simulation Mode active — missing required env vars: ${missing.join(', ')}`,
      capabilities: this.capabilities,
    };
  }

  async verifyConnectivity(): Promise<IntegrationStatus> {
    this.lastCheckedAt = new Date().toISOString();
    const missing = this.getMissingEnv();
    if (missing.length > 0) {
      this.verifiedLive = false;
      this.lastMessage = `Cannot verify live connectivity: missing ${missing.join(', ')}. Remaining in Simulation Mode.`;
      return this.getStatus();
    }

    // Strict integrity guard: never falsely claim live connectivity without a real validated upstream handshake.
    this.verifiedLive = false;
    this.lastMessage =
      'Credentials detected, but live upstream endpoint verification is disabled in sandbox/simulation deployment. Remaining safely in Simulation Mode.';
    return {
      ...this.getStatus(),
      statusMessage: this.lastMessage,
    };
  }
}

export const integrationAdapters: IntegrationAdapter[] = [
  new BaseIntegrationAdapter(
    'sumo-logic',
    'Sumo Logic SIEM',
    'SIEM',
    ['SUMOLOGIC_ACCESS_ID', 'SUMOLOGIC_ACCESS_KEY', 'SUMOLOGIC_ENDPOINT'],
    ['Alert Stream Ingestion', 'Detection Rule Lookup', 'Raw Log Query', 'Suppression Sync']
  ),
  new BaseIntegrationAdapter(
    'wiz',
    'Wiz CSPM',
    'CSPM',
    ['WIZ_CLIENT_ID', 'WIZ_CLIENT_SECRET', 'WIZ_API_ENDPOINT'],
    ['Cloud Misconfigurations', 'Attack Path Graph', 'Workload Vulnerability Sync', 'Posture Scoring']
  ),
  new BaseIntegrationAdapter(
    'netskope',
    'Netskope CASB / DLP',
    'DLP',
    ['NETSKOPE_TENANT_URL', 'NETSKOPE_API_TOKEN'],
    ['DLP Bulk Egress Alerts', 'Unsanctioned Cloud App Telemetry', 'User Risk Signals']
  ),
  new BaseIntegrationAdapter(
    'rapid7',
    'Rapid7 InsightVM',
    'VULNERABILITY',
    ['RAPID7_API_KEY', 'RAPID7_REGION'],
    ['Asset CVE Scanning', 'CVSS & Exploitability Feeds', 'Remediation Verification Scans']
  ),
  new BaseIntegrationAdapter(
    'github-advanced-security',
    'GitHub Advanced Security',
    'VULNERABILITY',
    ['GITHUB_TOKEN', 'GITHUB_ORG'],
    ['Code Scanning (SAST)', 'Secret Scanning Alerts', 'Dependabot CVE Feed']
  ),
  new BaseIntegrationAdapter(
    'aws-iam',
    'AWS IAM',
    'CLOUD',
    ['AWS_REGION', 'AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY'],
    ['IAM Users/Roles/Policies Inventory', 'Access Key Age Audit', 'MFA & Root Posture']
  ),
  new BaseIntegrationAdapter(
    'aws-cloudtrail',
    'AWS CloudTrail',
    'CLOUD',
    ['AWS_REGION', 'AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY'],
    ['Control Plane Event Lookup', 'Privilege Escalation Detection', 'Forensic Timeline Export']
  ),
  new BaseIntegrationAdapter(
    'jira',
    'Jira REST API',
    'ITSM',
    ['JIRA_BASE_URL', 'JIRA_EMAIL', 'JIRA_API_TOKEN', 'JIRA_PROJECT_KEY'],
    ['Incident Ticket Creation', 'Engineering Remediation Sync', 'Bi-Directional Status Updates']
  ),
];

export function getAllIntegrationStatuses(): IntegrationStatus[] {
  return integrationAdapters.map((a) => a.getStatus());
}

export async function verifyIntegrationAdapter(id: string): Promise<IntegrationStatus | null> {
  const adapter = integrationAdapters.find((a) => a.id === id);
  if (!adapter) return null;
  return adapter.verifyConnectivity();
}
