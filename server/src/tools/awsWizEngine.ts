import { getDb } from '../db/adapter.js';
import { recordAuditLog } from '../middleware/audit.js';
import type { AuthUser } from '../middleware/auth.js';

export const AWS_ACCOUNTS = [
  { id: '4829-1102-8831', name: 'Meridian-Production-Payments', env: 'PRODUCTION', region: 'us-east-1', securityHubScore: 68, guardDutyAlerts: 4 },
  { id: '9104-7721-3302', name: 'Meridian-Staging-Core', env: 'STAGING', region: 'us-east-1', securityHubScore: 84, guardDutyAlerts: 1 },
  { id: '1120-5590-4410', name: 'Meridian-Shared-Security', env: 'SECURITY', region: 'us-east-1', securityHubScore: 95, guardDutyAlerts: 0 },
];

export async function getAwsConsoleWorkspace(accountId = '4829-1102-8831') {
  const db = getDb();
  const findingsRes = await db.query<any>('SELECT * FROM cloud_findings ORDER BY risk_score DESC');
  const assetsRes = await db.query<any>('SELECT * FROM assets');

  const iamUsers = [
    { userName: 'aws-prod-iam-ci-deployer', accountId: '4829-1102-8831', groups: ['ci-deployers'], mfaEnabled: false, accessKeys: [{ keyId: 'AKIA4X99812KSIMULATED', ageDays: 0, status: 'ACTIVE', risk: 'ROGUE_MINTED' }, { keyId: 'AKIA98211CIOLD01', ageDays: 192, status: 'ACTIVE', risk: 'UNROTATED' }], attachedPolicies: ['AdministratorAccess'], riskLevel: 'CRITICAL' },
    { userName: 'svc-etl-billing', accountId: '4829-1102-8831', groups: ['data-pipelines'], mfaEnabled: false, accessKeys: [{ keyId: 'AKIA-legacy-etl-billing-02', ageDays: 248, status: 'ACTIVE', risk: 'AGED_OVER_90D' }], attachedPolicies: ['policy-s3-read-write-all'], riskLevel: 'HIGH' },
    { userName: 'dbrooks-admin', accountId: '4829-1102-8831', groups: ['cloud-admins'], mfaEnabled: true, accessKeys: [], attachedPolicies: ['PowerUserAccess'], riskLevel: 'LOW' },
    { userName: 'root', accountId: '4829-1102-8831', groups: [], mfaEnabled: false, accessKeys: [], attachedPolicies: ['AWS_ROOT_UNRESTRICTED'], riskLevel: 'CRITICAL' },
  ];

  const iamGroups = [
    { groupName: 'ci-deployers', memberCount: 2, policies: ['AdministratorAccess (VIOLATION)'], risk: 'CRITICAL' },
    { groupName: 'data-pipelines', memberCount: 3, policies: ['policy-s3-read-write-all'], risk: 'HIGH' },
    { groupName: 'cloud-admins', memberCount: 2, policies: ['PowerUserAccess', 'RequireMFA'], risk: 'LOW' },
  ];

  const iamRoles = [
    { roleName: 'role-partner-analytics-cross-acct', trustedPrincipal: 'arn:aws:iam::772190041234:root', externalIdEnforced: false, policies: ['ReadOnlyAccess', 'SecretsManagerRead'], risk: 'HIGH' },
    { roleName: 'prod-payment-gw-role', trustedPrincipal: 'ec2.amazonaws.com', externalIdEnforced: true, policies: ['S3LedgerRead', 'KMSDecrypt', 'SecretsManagerRead'], risk: 'HIGH' },
    { roleName: 'soc-readonly-audit-role', trustedPrincipal: 'arn:aws:iam::112055904410:root', externalIdEnforced: true, policies: ['SecurityAudit'], risk: 'LOW' },
  ];

  const iamPolicies = [
    {
      name: 'AdministratorAccess',
      type: 'AWS Managed',
      attachedTo: ['aws-prod-iam-ci-deployer', 'ci-deployers'],
      risk: 'CRITICAL',
      document: { Version: '2012-10-17', Statement: [{ Effect: 'Allow', Action: '*', Resource: '*' }] },
    },
    {
      name: 'policy-s3-read-write-all',
      type: 'Customer Managed',
      attachedTo: ['svc-etl-billing', 'data-pipelines'],
      risk: 'HIGH',
      document: { Version: '2012-10-17', Statement: [{ Effect: 'Allow', Action: ['s3:*'], Resource: '*' }] },
    },
    {
      name: 'DenyAllQuarantinePolicy',
      type: 'SOC Containment Template',
      attachedTo: ['(Apply during P1 IAM containment)'],
      risk: 'SAFE_CONTROL',
      document: { Version: '2012-10-17', Statement: [{ Effect: 'Deny', Action: '*', Resource: '*' }] },
    },
  ];

  const s3Buckets = [
    { name: 'meridian-prod-ledger-exports-s3', region: 'us-east-1', publicAccessBlock: false, kmsEncrypted: false, versioning: true, policySummary: 'Principal: "*" -> s3:GetObject (CRITICAL EXPOSURE)', findingCode: 'WIZ-7702', risk: 'CRITICAL' },
    { name: 'meridian-cloudtrail-audit-logs', region: 'us-east-1', publicAccessBlock: true, kmsEncrypted: true, versioning: true, policySummary: 'Restricted to CloudTrail & SOC Audit Role', findingCode: null, risk: 'LOW' },
    { name: 'meridian-prod-kyc-documents', region: 'us-east-1', publicAccessBlock: true, kmsEncrypted: true, versioning: true, policySummary: 'KMS CMK + VPC Endpoint Only', findingCode: null, risk: 'LOW' },
  ];

  const vpcAndNetwork = {
    vpcs: [
      { vpcId: 'vpc-0a9941bc82', cidr: '10.42.0.0/16', name: 'prod-payments-vpc', flowLogsEnabled: true },
      { vpcId: 'vpc-0c2291fe10', cidr: '10.50.0.0/16', name: 'staging-core-vpc', flowLogsEnabled: true },
    ],
    securityGroups: [
      { sgId: 'sg-0f884a22c91-pay-gw', name: 'pay-gw-public-sg', vpcId: 'vpc-0a9941bc82', inbound: [{ proto: 'TCP', port: 443, source: '0.0.0.0/0', risk: 'LOW' }, { proto: 'TCP', port: 22, source: '0.0.0.0/0', risk: 'CRITICAL (Open SSH)' }], risk: 'HIGH' },
      { sgId: 'sg-0d114b88210-db', name: 'prod-rds-private-sg', vpcId: 'vpc-0a9941bc82', inbound: [{ proto: 'TCP', port: 5432, source: 'sg-0f884a22c91-pay-gw', risk: 'LOW' }], risk: 'LOW' },
    ],
    nacls: [
      { naclId: 'acl-0991aa42', subnet: '10.42.18.0/24 (Public)', rules: ['100 ALLOW TCP 443 0.0.0.0/0', '110 DENY ALL 185.220.101.47/32', '200 ALLOW EPHEMERAL 1024-65535'] },
    ],
    ec2Instances: [
      { instanceId: 'i-0944fe12a8810c', name: 'ec2-prod-payment-gateway-04', privateIp: '10.42.18.204', publicIp: '198.51.100.44', imdsVersion: 'IMDSv1 (VULNERABLE)', role: 'prod-payment-gw-role', sg: 'sg-0f884a22c91-pay-gw', state: 'running' },
      { instanceId: 'i-0211cd84b1102a', name: 'prod-bastion-01', privateIp: '10.42.18.10', publicIp: null, imdsVersion: 'IMDSv2 (Required)', role: 'soc-readonly-audit-role', sg: 'sg-0d114b88210-db', state: 'running' },
    ],
  };

  const kmsKeys = [
    { keyId: 'mrk-4410a9c8e12b', alias: 'alias/meridian-prod-ledger-cmk', rotationEnabled: true, state: 'Enabled', usage: 'S3 & RDS Encryption' },
    { keyId: 'mrk-8891f20b71aa', alias: 'alias/legacy-billing-key', rotationEnabled: false, state: 'Enabled', usage: 'Legacy ETL (Rotation Disabled)' },
  ];

  const cloudTrailEvents = [
    { eventId: 'ct-901', time: new Date(Date.now() - 95 * 60_000).toISOString(), eventName: 'AttachUserPolicy', user: 'aws-prod-iam-ci-deployer', sourceIp: '185.220.101.47', region: 'us-east-1', risk: 'CRITICAL', detail: 'Attached arn:aws:iam::aws:policy/AdministratorAccess' },
    { eventId: 'ct-902', time: new Date(Date.now() - 94 * 60_000).toISOString(), eventName: 'CreateAccessKey', user: 'aws-prod-iam-ci-deployer', sourceIp: '185.220.101.47', region: 'us-east-1', risk: 'CRITICAL', detail: 'Created rogue access key AKIA4X99812KSIMULATED' },
    { eventId: 'ct-903', time: new Date(Date.now() - 88 * 60_000).toISOString(), eventName: 'GetSecretValue', user: 'aws-prod-iam-ci-deployer', sourceIp: '185.220.101.47', region: 'us-east-1', risk: 'CRITICAL', detail: 'Read Secrets Manager prod-db-creds' },
    { eventId: 'ct-904', time: new Date(Date.now() - 52 * 60_000).toISOString(), eventName: 'PutBucketPolicy', user: 'nalvarez@meridianfintech.com', sourceIp: '10.42.18.14', region: 'us-east-1', risk: 'HIGH', detail: 'Public Principal "*" applied on meridian-prod-ledger-exports-s3' },
    { eventId: 'ct-905', time: new Date(Date.now() - 19 * 60_000).toISOString(), eventName: 'ConsoleLogin', user: 'root', sourceIp: '45.134.26.191', region: 'us-east-1', risk: 'CRITICAL', detail: 'Root ConsoleLogin attempt with MFAUsed=No' },
  ];

  const securityServices = {
    cloudWatchAlarms: [
      { name: 'CIS-Root-Account-Usage-Alarm', state: 'ALARM', metric: 'RootAccountUsageCount >= 1' },
      { name: 'CIS-IAM-Policy-Changes-Alarm', state: 'ALARM', metric: 'IAMPolicyEventCount >= 1' },
      { name: 'S3-Public-Policy-Drift-Alarm', state: 'ALARM', metric: 'S3BucketPolicyPublic >= 1' },
    ],
    awsConfigRules: [
      { rule: 's3-bucket-public-read-prohibited', compliance: 'NON_COMPLIANT', resources: 'meridian-prod-ledger-exports-s3' },
      { rule: 'restricted-ssh', compliance: 'NON_COMPLIANT', resources: 'sg-0f884a22c91-pay-gw' },
      { rule: 'iam-root-access-key-check', compliance: 'COMPLIANT', resources: 'root@4829-1102-8831' },
      { rule: 'ec2-imdsv2-check', compliance: 'NON_COMPLIANT', resources: 'i-0944fe12a8810c' },
    ],
    guardDutyFindings: [
      { id: 'gd-1', type: 'PrivilegeEscalation:IAMUser/AdministrativePermissions', severity: 'CRITICAL', resource: 'aws-prod-iam-ci-deployer', ip: '185.220.101.47' },
      { id: 'gd-2', type: 'UnauthorizedAccess:IAMUser/TorIPCaller', severity: 'CRITICAL', resource: 'aws-prod-iam-ci-deployer', ip: '185.220.101.47' },
      { id: 'gd-3', type: 'Policy:S3/AccountBlockPublicAccessDisabled', severity: 'HIGH', resource: 'meridian-prod-ledger-exports-s3', ip: '10.42.18.14' },
    ],
    securityHub: {
      overallScore: 68,
      cisAwsFoundationsPct: 71,
      awsFsbpPct: 65,
      criticalFailedControls: 4,
    },
  };

  return {
    selectedAccount: AWS_ACCOUNTS.find((a) => a.id === accountId) || AWS_ACCOUNTS[0],
    accounts: AWS_ACCOUNTS,
    iamUsers,
    iamGroups,
    iamRoles,
    iamPolicies,
    s3Buckets,
    vpcAndNetwork,
    kmsKeys,
    cloudTrailEvents,
    securityServices,
    linkedCloudFindings: findingsRes.rows,
    assetsCount: assetsRes.rows.length,
    safetyNotice: 'SIMULATED AWS ENTERPRISE CONSOLE — All IAM/S3/SG remediation actions remain safely simulated.',
  };
}

export async function executeSimulatedAwsAction(user: AuthUser, action: string, resource: string, findingId?: string) {
  const db = getDb();
  const now = new Date().toISOString();

  if (findingId) {
    await db.query(
      `UPDATE cloud_findings SET status = 'IN_REMEDIATION', updated_at = $1 WHERE id = $2`,
      [now, findingId]
    );
  }

  await recordAuditLog({
    user,
    action: 'AWS_SIMULATED_REMEDIATION',
    entityType: 'CLOUD_FINDING',
    recordId: findingId || resource,
    newValue: { action: `${action} (SIMULATED)`, resource },
  });

  return {
    success: true,
    simulated: true,
    action: `${action} (SIMULATED)`,
    resource,
    timestamp: now,
  };
}

export async function getWizWorkspace() {
  const db = getDb();
  const [findingsRes, assetsRes] = await Promise.all([
    db.query<any>('SELECT * FROM cloud_findings ORDER BY risk_score DESC'),
    db.query<any>('SELECT * FROM assets'),
  ]);

  const findings = findingsRes.rows;
  const open = findings.filter((f) => !['RESOLVED', 'EXCEPTION_APPROVED'].includes(f.status));
  const avgRisk = open.length ? open.reduce((s, f) => s + Number(f.risk_score), 0) / open.length : 15;
  const postureScore = Math.max(15, Math.min(100, Math.round(100 - avgRisk * 0.45 - open.filter((f) => f.severity === 'CRITICAL').length * 4)));

  const attackPaths = [
    {
      id: 'ap-1',
      title: 'Toxic Path #1: Public API SSRF → EC2 IMDSv1 → IAM Role → Production Financial Ledger S3',
      severity: 'CRITICAL',
      riskScore: 98,
      nodes: [
        { step: 1, type: 'EXPOSURE', label: 'Internet 0.0.0.0/0', detail: 'ALB + sg-0f884a22c91-pay-gw (TCP 443/22)' },
        { step: 2, type: 'WORKLOAD', label: 'ec2-prod-payment-gateway-04', detail: 'DAST SSRF + OpenSSL CVE + IMDSv1 Enabled (WIZ-7714)' },
        { step: 3, type: 'IDENTITY', label: 'prod-payment-gw-role', detail: 'Excessive S3 & SecretsManager Read Access' },
        { step: 4, type: 'DATA', label: 'meridian-prod-ledger-exports-s3', detail: 'Financial Settlement Ledgers + Customer PII (WIZ-7702)' },
      ],
      breakingControl: 'Enforce EC2 IMDSv2 (HttpTokens=required) + Enable Account S3 Block Public Access + Scope IAM Role.',
    },
    {
      id: 'ap-2',
      title: 'Toxic Path #2: GitHub Leaked Secret → CI/CD IAM User → Wildcard AdministratorAccess → Secrets Manager',
      severity: 'CRITICAL',
      riskScore: 96,
      nodes: [
        { step: 1, type: 'CODE', label: 'meridian-org/auth-token-service', detail: 'GHAS-SEC-101 Hardcoded Key AKIA4X99812KSIMULATED' },
        { step: 2, type: 'IDENTITY', label: 'aws-prod-iam-ci-deployer', detail: 'No MFA + Wildcard AdministratorAccess (WIZ-7701)' },
        { step: 3, type: 'CONTROL_PLANE', label: 'AWS Account 4829-1102-8831', detail: 'Full IAM CreateAccessKey & SecretsManager Access' },
        { step: 4, type: 'DATA', label: 'prod-db-creds Secret', detail: 'Production Payments Database Root Credentials' },
      ],
      breakingControl: 'Revoke static AKIA key, delete AdministratorAccess, and migrate CI/CD to GitHub OIDC short-lived Role.',
    },
  ];

  return {
    postureScore,
    accounts: AWS_ACCOUNTS,
    assets: assetsRes.rows,
    findings,
    attackPaths,
    counts: {
      total: findings.length,
      open: open.length,
      critical: open.filter((f) => f.severity === 'CRITICAL').length,
      publicExposure: open.filter((f) => f.category === 'PUBLIC_EXPOSURE' || f.category === 'INTERNET_EXPOSURE').length,
      identityRisks: open.filter((f) => f.category === 'EXCESSIVE_PERMISSIONS' || f.category === 'IDENTITY_RISK').length,
      workloads: open.filter((f) => f.category === 'VULNERABLE_WORKLOAD').length,
    },
  };
}
