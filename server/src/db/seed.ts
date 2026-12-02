import bcrypt from 'bcryptjs';
import { DatabaseAdapter, getDb } from './adapter.js';
import { isCloudflareWorkerRuntime } from '../config.js';
import { ensureToolingSeedData } from '../tools/toolingSeed.js';
import { ensureGrcSeedData } from '../grc/grcSeed.js';

function minutesAgo(mins: number): string {
  return new Date(Date.now() - mins * 60_000).toISOString();
}

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 3_600_000).toISOString();
}

function daysFromNow(days: number): string {
  return new Date(Date.now() + days * 86_400_000).toISOString();
}

function daysAgo(days: number): string {
  return new Date(Date.now() - days * 86_400_000).toISOString();
}

export const ROLE_DEFINITIONS = [
  {
    code: 'ADMINISTRATOR',
    name: 'Administrator',
    description: 'Full platform governance, RBAC administration, SLA configuration, and operational command.',
    permissions: ['*'],
  },
  {
    code: 'SOC_LEAD',
    name: 'SOC Operations Lead',
    description: 'Leads US business-hour operations and 24x7 India SOC team; manages incidents, escalations, SLAs, handovers, and client governance.',
    permissions: [
      'ops:read', 'alerts:triage', 'alerts:assign', 'alerts:severity', 'alerts:escalate', 'alerts:close',
      'incidents:manage', 'incidents:escalate', 'incidents:approve_response', 'incidents:close',
      'cloud:review', 'cloud:assign', 'cloud:approve_exception',
      'vulns:manage', 'vulns:verify', 'vulns:risk_accept',
      'team:manage', 'team:coach', 'handovers:manage', 'sla:configure',
      'client:manage', 'reports:export', 'runbooks:execute', 'runbooks:approve',
      'audit:read', 'simulation:control', 'shift:manage',
      'grc:read', 'grc:manage', 'grc:approve', 'grc:audit'
    ],
  },
  {
    code: 'IR_LEAD',
    name: 'Incident Response Lead',
    description: 'Commands active P1/P2 containment, eradication, forensics, and post-incident reviews.',
    permissions: [
      'ops:read', 'alerts:triage', 'alerts:assign', 'alerts:severity', 'alerts:escalate', 'alerts:close',
      'incidents:manage', 'incidents:escalate', 'incidents:approve_response', 'incidents:close',
      'cloud:review', 'cloud:assign', 'vulns:manage', 'handovers:manage',
      'client:read', 'reports:export', 'runbooks:execute', 'runbooks:approve', 'audit:read', 'shift:manage',
      'grc:read', 'grc:manage', 'grc:audit'
    ],
  },
  {
    code: 'L3_ENGINEER',
    name: 'L3 SOC Engineer',
    description: 'Deep threat hunting, detection engineering, cloud IAM forensics, and advanced remediation.',
    permissions: [
      'ops:read', 'alerts:triage', 'alerts:assign', 'alerts:severity', 'alerts:escalate', 'alerts:close',
      'incidents:manage', 'incidents:escalate', 'cloud:review', 'cloud:assign',
      'vulns:manage', 'vulns:verify', 'handovers:manage', 'runbooks:execute', 'client:read',
      'grc:read', 'grc:manage'
    ],
  },
  {
    code: 'L2_ANALYST',
    name: 'L2 SOC Analyst',
    description: 'Handles escalated investigations, correlation, incident triage, and containment preparation.',
    permissions: [
      'ops:read', 'alerts:triage', 'alerts:assign', 'alerts:escalate', 'alerts:close',
      'incidents:manage', 'incidents:escalate', 'cloud:review', 'vulns:manage',
      'handovers:manage', 'runbooks:execute', 'client:read',
      'grc:read', 'grc:manage'
    ],
  },
  {
    code: 'L1_ANALYST',
    name: 'L1 SOC Analyst',
    description: '24x7 alert monitoring, initial triage, enrichment, and escalation to L2.',
    permissions: [
      'ops:read', 'alerts:triage', 'alerts:escalate', 'runbooks:execute', 'handovers:read', 'grc:read'
    ],
  },
  {
    code: 'CLIENT_VIEWER',
    name: 'Client Viewer',
    description: 'Read-only access to executive dashboards, client governance reviews, SLA reports, and risk register.',
    permissions: ['ops:read', 'client:read', 'reports:export', 'grc:read'],
  },
];

export async function clearAllOperationalData(db: DatabaseAdapter, preserveLearnerProgress = false): Promise<void> {
  const operationalTables = [
    'grc_kris',
    'grc_data_breaches',
    'grc_privacy_inventory',
    'grc_awareness_campaigns',
    'grc_bc_tests',
    'grc_bia_records',
    'grc_exceptions',
    'grc_issues',
    'grc_audit_findings',
    'grc_audits',
    'grc_vendor_assessments',
    'grc_vendors',
    'grc_control_tests',
    'grc_evidence',
    'grc_control_mappings',
    'grc_controls',
    'grc_framework_requirements',
    'grc_frameworks',
    'grc_policy_acknowledgements',
    'grc_policies',
    'grc_risk_assessments',
    'grc_risk_details',
    'grc_threats',
    'grc_asset_context',
    'grc_governance_meetings',
    'grc_management_decisions',
    'grc_raci_matrix',
    'grc_committees',
    'grc_business_processes',
    'grc_business_objectives',
    'grc_org_nodes',
    'grc_organizations',
    'jira_ticket_comments',
    'ghas_appsec_findings',
    'netskope_events',
    'rapid7_scans',
    'sumo_saved_artifacts',
    'runbook_executions',
    'coaching_notes',
    'shift_handovers',
    'shift_tasks',
    'client_reports',
    'client_actions',
    'client_reviews',
    'client_stakeholders',
    'risk_register',
    'audit_logs',
    'alerts',
    'cloud_findings',
    'vulnerabilities',
    'incidents',
    'jira_tickets',
    'assets',
    'runbooks',
    'client_profiles',
    'sla_policies',
    'simulation_state',
  ];

  const learnerAndIdentityTables = [
    'cross_tool_scenarios',
    'tool_assessments',
    'tool_lab_progress',
    'academy_capstone_runs',
    'academy_interview_sessions',
    'academy_lab_submissions',
    'academy_concept_progress',
    'users',
    'teams',
    'roles',
  ];

  const tables = preserveLearnerProgress ? operationalTables : [...learnerAndIdentityTables.slice(0, 7), ...operationalTables, 'users', 'teams', 'roles'];
  for (const t of tables) {
    await db.query(`DELETE FROM ${t}`);
  }
}

export async function seedDatabase(db: DatabaseAdapter = getDb(), forceReset = false): Promise<void> {
  if (db.driver !== 'd1' && !isCloudflareWorkerRuntime()) {
    const migrateMod = './mig' + 'rate.js';
    const { runMigrations } = await import(/* @vite-ignore */ migrateMod);
    await runMigrations(db);
  }

  let existingPasswordHash: string | null = null;
  if (forceReset) {
    const existing = await db.queryOne<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = 'usr-lead-1'");
    existingPasswordHash = existing?.password_hash || null;
    await clearAllOperationalData(db, true);
  } else {
    const existingUsers = await db.queryOne<{ cnt: number }>('SELECT COUNT(*) as cnt FROM users');
    if (existingUsers && Number(existingUsers.cnt) > 0) {
      await ensureToolingSeedData(db);
      await ensureGrcSeedData(db);
      return;
    }
  }

  const now = new Date().toISOString();
  const defaultPasswordHash = existingPasswordHash || bcrypt.hashSync('SocLead@2026!', 8);

  // 1. Roles
  for (const role of ROLE_DEFINITIONS) {
    await db.query(
      `INSERT INTO roles (code, name, description, permissions_json) VALUES ($1, $2, $3, $4)
       ON CONFLICT(code) DO UPDATE SET name = excluded.name, description = excluded.description, permissions_json = excluded.permissions_json`,
      [role.code, role.name, role.description, JSON.stringify(role.permissions)]
    );
  }

  // 2. Teams
  const teams = [
    { id: 'team-us-cmd', name: 'US Command & Leadership', region: 'US', timezone: 'America/New_York', shift_window: '08:00 - 18:00 EST', lead_user_id: 'usr-lead-1' },
    { id: 'team-in-a', name: 'India SOC Pod Alpha (Bengaluru)', region: 'INDIA', timezone: 'Asia/Kolkata', shift_window: '06:00 - 14:30 IST', lead_user_id: 'usr-l3-1' },
    { id: 'team-in-b', name: 'India SOC Pod Bravo (Hyderabad)', region: 'INDIA', timezone: 'Asia/Kolkata', shift_window: '14:00 - 22:30 IST', lead_user_id: 'usr-l2-1' },
    { id: 'team-in-c', name: 'India SOC Night Watch (Pune)', region: 'INDIA', timezone: 'Asia/Kolkata', shift_window: '22:00 - 06:30 IST', lead_user_id: 'usr-l3-2' },
    { id: 'team-ir', name: 'Global Incident Response', region: 'US', timezone: 'America/New_York', shift_window: '24x7 On-Call', lead_user_id: 'usr-ir-1' },
  ];
  for (const t of teams) {
    await db.query(
      `INSERT INTO teams (id, name, region, timezone, shift_window, lead_user_id) VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT(id) DO UPDATE SET name = excluded.name, region = excluded.region, timezone = excluded.timezone, shift_window = excluded.shift_window, lead_user_id = excluded.lead_user_id`,
      [t.id, t.name, t.region, t.timezone, t.shift_window, t.lead_user_id]
    );
  }

  // 3. Users (1 SOC Lead, 4 L1, 3 L2, 2 L3, 1 IR Lead + 1 Client Viewer + 1 Admin)
  const users = [
    { id: 'usr-lead-1', email: 'lead@socleados.io', name: 'Marcus Vance', title: 'SOC Operations Lead (US)', role: 'SOC_LEAD', tier: 'LEAD', team: 'team-us-cmd', region: 'US', shift: 'US_DAY', avail: 'AVAILABLE', cap: 8, sla: 99.1, qual: 97.4, esc: 42, train: 100, onb: 'COMPLETED', skills: ['SOC Command', 'AWS Security', 'Client Governance', 'Incident Command'] },
    { id: 'usr-ir-1', email: 'irlead@socleados.io', name: 'Elena Rostova', title: 'Incident Response Lead', role: 'IR_LEAD', tier: 'IR', team: 'team-ir', region: 'US', shift: 'US_DAY', avail: 'IN_INCIDENT', cap: 5, sla: 98.4, qual: 96.8, esc: 64, train: 100, onb: 'COMPLETED', skills: ['DFIR', 'Ransomware Containment', 'Cloud Forensics', 'Executive Comms'] },
    { id: 'usr-l3-1', email: 'arjun.mehta@socleados.io', name: 'Arjun Mehta', title: 'Principal L3 Security Engineer', role: 'L3_ENGINEER', tier: 'L3', team: 'team-in-a', region: 'INDIA', shift: 'INDIA_SHIFT_A', avail: 'AVAILABLE', cap: 6, sla: 97.9, qual: 96.2, esc: 51, train: 100, onb: 'COMPLETED', skills: ['AWS IAM Forensics', 'Sumo Logic Rules', 'Wiz CSPM', 'Threat Hunting'] },
    { id: 'usr-l3-2', email: 'priya.nair@socleados.io', name: 'Priya Nair', title: 'Senior L3 Detection Engineer', role: 'L3_ENGINEER', tier: 'L3', team: 'team-in-c', region: 'INDIA', shift: 'INDIA_SHIFT_C', avail: 'BUSY', cap: 6, sla: 96.8, qual: 95.5, esc: 39, train: 95, onb: 'COMPLETED', skills: ['EDR Forensics', 'PowerShell Deobfuscation', 'DLP', 'Python Automation'] },
    { id: 'usr-l2-1', email: 'rohan.kulkarni@socleados.io', name: 'Rohan Kulkarni', title: 'Senior L2 SOC Analyst', role: 'L2_ANALYST', tier: 'L2', team: 'team-in-b', region: 'INDIA', shift: 'INDIA_SHIFT_B', avail: 'IN_INCIDENT', cap: 6, sla: 94.2, qual: 92.8, esc: 28, train: 100, onb: 'COMPLETED', skills: ['SIEM Correlation', 'CloudTrail Triage', 'Netskope DLP', 'MITRE ATT&CK'] },
    { id: 'usr-l2-2', email: 'ananya.iyer@socleados.io', name: 'Ananya Iyer', title: 'L2 SOC Analyst', role: 'L2_ANALYST', tier: 'L2', team: 'team-in-b', region: 'INDIA', shift: 'INDIA_SHIFT_B', avail: 'AVAILABLE', cap: 6, sla: 95.6, qual: 93.4, esc: 22, train: 92, onb: 'COMPLETED', skills: ['Vulnerability Validation', 'GHAS', 'Phishing Forensics', 'Rapid7'] },
    { id: 'usr-l2-3', email: 'vikram.rao@socleados.io', name: 'Vikram Rao', title: 'L2 SOC Analyst', role: 'L2_ANALYST', tier: 'L2', team: 'team-in-a', region: 'INDIA', shift: 'INDIA_SHIFT_A', avail: 'BUSY', cap: 5, sla: 91.5, qual: 89.0, esc: 19, train: 88, onb: 'COMPLETED', skills: ['Endpoint Triage', 'Network Forensics', 'Jira Workflows'] },
    { id: 'usr-l1-1', email: 'sneha.patel@socleados.io', name: 'Sneha Patel', title: 'L1 SOC Analyst', role: 'L1_ANALYST', tier: 'L1', team: 'team-in-b', region: 'INDIA', shift: 'INDIA_SHIFT_B', avail: 'AVAILABLE', cap: 7, sla: 93.8, qual: 90.2, esc: 17, train: 100, onb: 'COMPLETED', skills: ['Sumo Logic Monitoring', 'Phishing Triage', 'Alert Enrichment'] },
    { id: 'usr-l1-2', email: 'karthik.reddy@socleados.io', name: 'Karthik Reddy', title: 'L1 SOC Analyst', role: 'L1_ANALYST', tier: 'L1', team: 'team-in-b', region: 'INDIA', shift: 'INDIA_SHIFT_B', avail: 'AVAILABLE', cap: 7, sla: 89.4, qual: 86.5, esc: 14, train: 82, onb: 'IN_PROGRESS', skills: ['SIEM Triage', 'VPN Monitoring', 'Playbook Execution'] },
    { id: 'usr-l1-3', email: 'divya.sharma@socleados.io', name: 'Divya Sharma', title: 'L1 SOC Analyst', role: 'L1_ANALYST', tier: 'L1', team: 'team-in-a', region: 'INDIA', shift: 'INDIA_SHIFT_A', avail: 'OFF_SHIFT', cap: 7, sla: 95.1, qual: 91.6, esc: 12, train: 96, onb: 'COMPLETED', skills: ['Alert Triage', 'CloudTrail Basics', 'Ticketing'] },
    { id: 'usr-l1-4', email: 'aditya.verma@socleados.io', name: 'Aditya Verma', title: 'L1 SOC Analyst (Junior)', role: 'L1_ANALYST', tier: 'L1', team: 'team-in-c', region: 'INDIA', shift: 'INDIA_SHIFT_C', avail: 'AVAILABLE', cap: 5, sla: 87.2, qual: 84.0, esc: 9, train: 68, onb: 'SHADOWING', skills: ['Log Analysis', 'Alert Verification'] },
    { id: 'usr-client-1', email: 'ciso@meridianfintech.com', name: 'Catherine Brooks', title: 'VP & CISO — Meridian FinTech', role: 'CLIENT_VIEWER', tier: 'CLIENT', team: 'team-us-cmd', region: 'US', shift: 'EXECUTIVE', avail: 'AVAILABLE', cap: 0, sla: 100, qual: 100, esc: 0, train: 100, onb: 'COMPLETED', skills: ['Executive Governance'] },
    { id: 'usr-admin-1', email: 'admin@socleados.io', name: 'David Chen', title: 'Platform Security Administrator', role: 'ADMINISTRATOR', tier: 'ADMIN', team: 'team-us-cmd', region: 'US', shift: 'US_DAY', avail: 'AVAILABLE', cap: 4, sla: 99.5, qual: 98.0, esc: 10, train: 100, onb: 'COMPLETED', skills: ['IAM Governance', 'SIEM Architecture', 'Compliance'] },
  ];

  for (const u of users) {
    await db.query(
      `INSERT INTO users (
        id, email, password_hash, full_name, title, role_code, tier, team_id, region, shift_name,
        availability, max_capacity, sla_score, quality_score, escalations_handled,
        training_progress, onboarding_status, skills_json, last_login_at, created_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)
      ON CONFLICT(id) DO UPDATE SET
        full_name = excluded.full_name,
        title = excluded.title,
        role_code = excluded.role_code,
        tier = excluded.tier,
        team_id = excluded.team_id,
        region = excluded.region,
        shift_name = excluded.shift_name,
        availability = excluded.availability,
        max_capacity = excluded.max_capacity,
        sla_score = excluded.sla_score,
        quality_score = excluded.quality_score,
        escalations_handled = excluded.escalations_handled,
        training_progress = excluded.training_progress,
        onboarding_status = excluded.onboarding_status,
        skills_json = excluded.skills_json`,
      [
        u.id, u.email, defaultPasswordHash, u.name, u.title, u.role, u.tier, u.team, u.region, u.shift,
        u.avail, u.cap, u.sla, u.qual, u.esc, u.train, u.onb, JSON.stringify(u.skills), hoursAgo(1), daysAgo(90)
      ]
    );
  }

  // 4. Configurable SLA Policies (default editable baseline — never hardcoded in logic)
  const slaPolicies = [
    { priority: 'P1', label: 'P1 Critical', ack: 15, triage: 30, esc: 45, res: 240 },
    { priority: 'P2', label: 'P2 High', ack: 30, triage: 60, esc: 120, res: 480 },
    { priority: 'P3', label: 'P3 Medium', ack: 120, triage: 240, esc: 480, res: 1440 },
    { priority: 'P4', label: 'P4 Low', ack: 240, triage: 480, esc: 1440, res: 4320 },
  ];
  for (const p of slaPolicies) {
    await db.query(
      `INSERT INTO sla_policies (priority, label, ack_minutes, triage_minutes, escalation_minutes, resolution_minutes, updated_by, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [p.priority, p.label, p.ack, p.triage, p.esc, p.res, 'David Chen', daysAgo(14)]
    );
  }

  // 5. Enterprise Assets
  const assets = [
    { id: 'ast-aws-iam', name: 'aws-prod-iam-ci-deployer', type: 'AWS_IAM', env: 'PRODUCTION', acct: '4829-1102-8831', reg: 'us-east-1', owner: 'Devon Brooks', email: 'dbrooks@meridianfintech.com', bu: 'Cloud Platform', crit: 'CRITICAL', exp: 'RESTRICTED', ip: '52.94.236.248' },
    { id: 'ast-s3-ledger', name: 'meridian-prod-ledger-exports-s3', type: 'AWS_S3', env: 'PRODUCTION', acct: '4829-1102-8831', reg: 'us-east-1', owner: 'Nadia Alvarez', email: 'nalvarez@meridianfintech.com', bu: 'Core Payments', crit: 'CRITICAL', exp: 'PUBLIC', ip: '52.217.132.18' },
    { id: 'ast-ec2-pay', name: 'ec2-prod-payment-gateway-04', type: 'AWS_EC2', env: 'PRODUCTION', acct: '4829-1102-8831', reg: 'us-east-1', owner: 'Devon Brooks', email: 'dbrooks@meridianfintech.com', bu: 'Core Payments', crit: 'CRITICAL', exp: 'PUBLIC', ip: '10.42.18.204' },
    { id: 'ast-end-fin09', name: 'WKSTN-FIN-0942.corp.meridian', type: 'ENDPOINT', env: 'CORPORATE', acct: 'CORP-AD', reg: 'us-east-1', owner: 'Rachel Kim', email: 'rkim@meridianfintech.com', bu: 'Treasury Finance', crit: 'HIGH', exp: 'INTERNAL', ip: '10.18.94.42' },
    { id: 'ast-end-eng14', name: 'LAPTOP-ENG-2214.corp.meridian', type: 'ENDPOINT', env: 'CORPORATE', acct: 'CORP-AD', reg: 'us-west-2', owner: 'Samuel Okafor', email: 'sokafor@meridianfintech.com', bu: 'Platform Engineering', crit: 'HIGH', exp: 'INTERNAL', ip: '10.22.14.88' },
    { id: 'ast-app-portal', name: 'Meridian Partner API Gateway', type: 'APPLICATION', env: 'PRODUCTION', acct: '4829-1102-8831', reg: 'us-east-1', owner: 'Maya Lin', email: 'mlin@meridianfintech.com', bu: 'Digital Banking', crit: 'CRITICAL', exp: 'PUBLIC', ip: '198.51.100.44' },
    { id: 'ast-repo-auth', name: 'meridian-org/auth-token-service', type: 'REPOSITORY', env: 'PRODUCTION', acct: 'github-ent', reg: 'global', owner: 'Maya Lin', email: 'mlin@meridianfintech.com', bu: 'Identity Engineering', crit: 'CRITICAL', exp: 'INTERNAL', ip: null },
    { id: 'ast-aws-root', name: 'AWS Root Account (4829-1102-8831)', type: 'AWS_IAM', env: 'PRODUCTION', acct: '4829-1102-8831', reg: 'global', owner: 'Catherine Brooks', email: 'ciso@meridianfintech.com', bu: 'Executive Security', crit: 'CRITICAL', exp: 'RESTRICTED', ip: null },
  ];
  for (const a of assets) {
    await db.query(
      `INSERT INTO assets (id, name, asset_type, environment, cloud_account, region, owner_name, owner_email, business_unit, criticality, exposure, ip_address, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
      [a.id, a.name, a.type, a.env, a.acct, a.reg, a.owner, a.email, a.bu, a.crit, a.exp, a.ip, daysAgo(120)]
    );
  }

  // 6. Jira Tickets
  const jiraTickets = [
    { id: 'jra-1', key: 'SOC-4102', title: 'P1 AWS IAM Privilege Escalation & Access Key Creation', type: 'INCIDENT', prio: 'P1', status: 'IN_PROGRESS', assignee: 'Elena Rostova', reporter: 'Marcus Vance', entType: 'INCIDENT', entId: 'inc-101' },
    { id: 'jra-2', key: 'SOC-4105', title: 'P1 Ransomware Precursor Encryption Behavior on WKSTN-FIN-0942', type: 'INCIDENT', prio: 'P1', status: 'IN_PROGRESS', assignee: 'Arjun Mehta', reporter: 'Rohan Kulkarni', entType: 'INCIDENT', entId: 'inc-102' },
    { id: 'jra-3', key: 'SOC-4108', title: 'P2 Suspicious Encoded PowerShell & Credential Dump Attempt', type: 'INCIDENT', prio: 'P2', status: 'OPEN', assignee: 'Rohan Kulkarni', reporter: 'Sneha Patel', entType: 'INCIDENT', entId: 'inc-103' },
    { id: 'jra-4', key: 'SOC-4111', title: 'P1 Anomalous Bulk S3 Ledger Export via Netskope / CloudTrail', type: 'INCIDENT', prio: 'P1', status: 'IN_PROGRESS', assignee: 'Priya Nair', reporter: 'Marcus Vance', entType: 'INCIDENT', entId: 'inc-104' },
    { id: 'jra-5', key: 'SEC-8841', title: 'Patch CVE-2025-21904 Critical Auth Bypass in Partner API Gateway', type: 'VULNERABILITY', prio: 'P1', status: 'WAITING_ENGINEERING', assignee: 'Maya Lin', reporter: 'Ananya Iyer', entType: 'VULNERABILITY', entId: 'vln-1' },
    { id: 'jra-6', key: 'SEC-8849', title: 'Remediate Public Read ACL on meridian-prod-ledger-exports-s3', type: 'CLOUD_REMEDIATION', prio: 'P1', status: 'OPEN', assignee: 'Nadia Alvarez', reporter: 'Marcus Vance', entType: 'CLOUD_FINDING', entId: 'cld-2' },
  ];
  for (const j of jiraTickets) {
    await db.query(
      `INSERT INTO jira_tickets (id, ticket_key, title, ticket_type, priority, status, assignee_name, reporter_name, linked_entity_type, linked_entity_id, is_simulated, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,1,$11,$12)`,
      [j.id, j.key, j.title, j.type, j.prio, j.status, j.assignee, j.reporter, j.entType, j.entId, hoursAgo(3), minutesAgo(20)]
    );
  }

  // 7. Incidents (4 rich scenarios required by prompt + 2 resolved historical incidents for realistic MTTR/analytics)
  const incidents = [
    {
      id: 'inc-101', code: 'INC-2026-0412', title: 'AWS IAM Compromise: Unauthorized Admin Policy Attachment & Access Key Creation',
      desc: 'Compromised CI/CD IAM user aws-prod-iam-ci-deployer invoked AttachUserPolicy (AdministratorAccess) and CreateAccessKey from an unrecognized Tor/VPN egress ASN in Eastern Europe.',
      tag: 'AWS_IAM_COMPROMISE', sev: 'CRITICAL', prio: 'P1', status: 'CONTAINMENT',
      source: 'Sumo Logic SIEM + AWS CloudTrail + Wiz', assetId: 'ast-aws-iam', asset: 'aws-prod-iam-ci-deployer (4829-1102-8831)',
      impact: 'Potential full administrative compromise of Production AWS account hosting payment ledgers.',
      assignedTo: 'usr-ir-1', commanderId: 'usr-lead-1', tier: 'IR', jira: 'SOC-4102', clientNotified: 1,
      detected: minutesAgo(95), ack: minutesAgo(88), contained: minutesAgo(24), resolved: null, closed: null,
      timeline: [
        { ts: minutesAgo(95), actor: 'Sumo Logic SIEM', phase: 'DETECTED', detail: 'High-fidelity rule AWS-IAM-004 triggered on AttachUserPolicy + CreateAccessKey.' },
        { ts: minutesAgo(88), actor: 'Rohan Kulkarni (L2)', phase: 'TRIAGED', detail: 'Confirmed source IP 185.220.101.47 is outside corporate VPN and GitHub Actions IP ranges.' },
        { ts: minutesAgo(74), actor: 'Arjun Mehta (L3)', phase: 'INVESTIGATING', detail: 'CloudTrail correlation revealed ListBuckets and GetSecretValue attempts on prod-db-creds.' },
        { ts: minutesAgo(50), actor: 'Marcus Vance (SOC Lead)', phase: 'CONTAINMENT', detail: 'Escalated to IR Lead; approved simulated access key revocation & explicit DenyAll policy.' },
        { ts: minutesAgo(24), actor: 'Elena Rostova (IR Lead)', phase: 'CONTAINMENT', detail: 'Simulated containment applied: AKIA4X99812K revoked, active STS sessions invalidated.' },
      ],
      evidence: [
        { id: 'ev-1', type: 'CloudTrail JSON', label: 'CreateAccessKey_20261201.json', collectedBy: 'Arjun Mehta', hash: 'sha256:9f84c2e1...7a21', ts: minutesAgo(70) },
        { id: 'ev-2', type: 'Wiz Attack Path', label: 'IAM_Privilege_Escalation_Graph.png', collectedBy: 'Rohan Kulkarni', hash: 'sha256:3b19f08a...d440', ts: minutesAgo(62) },
      ],
      iocs: [
        { type: 'IPv4', value: '185.220.101.47', confidence: 'HIGH', context: 'Malicious API caller ASN205100' },
        { type: 'AWS_ACCESS_KEY', value: 'AKIA4X99812KSIMULATED', confidence: 'HIGH', context: 'Newly minted rogue access key' },
        { type: 'USER_AGENT', value: 'aws-cli/2.15.0 Python/3.11 Linux/kali', confidence: 'MEDIUM', context: 'Non-standard CI/CD user agent' },
      ],
      actions: [
        { id: 'act-1', action: 'Disable compromised IAM access keys (Simulated)', status: 'EXECUTED', requestedBy: 'Arjun Mehta', approvedBy: 'Marcus Vance', ts: minutesAgo(30) },
        { id: 'act-2', action: 'Attach explicit DenyAll quarantine policy to aws-prod-iam-ci-deployer (Simulated)', status: 'EXECUTED', requestedBy: 'Elena Rostova', approvedBy: 'Marcus Vance', ts: minutesAgo(24) },
        { id: 'act-3', action: 'Rotate AWS Secrets Manager prod-db-creds & notify Platform Eng (Simulated)', status: 'PENDING_APPROVAL', requestedBy: 'Elena Rostova', approvedBy: null, ts: minutesAgo(12) },
      ],
      escalations: [
        { ts: minutesAgo(82), fromTier: 'L1', toTier: 'L2', by: 'Sneha Patel', reason: 'Critical IAM privilege escalation confirmed in CloudTrail.' },
        { ts: minutesAgo(65), fromTier: 'L2', toTier: 'L3', by: 'Rohan Kulkarni', reason: 'Requires deep Secrets Manager access audit & Wiz path validation.' },
        { ts: minutesAgo(50), fromTier: 'L3', toTier: 'IR', by: 'Marcus Vance', reason: 'P1 production AWS account exposure — activating Incident Commander protocol.' },
      ],
      comms: [
        { ts: minutesAgo(45), channel: 'Client Executive Bridge', recipient: 'Catherine Brooks (CISO)', sender: 'Marcus Vance', summary: 'Initial P1 advisory sent: rogue IAM key identified and containment in progress. No confirmed data loss yet.' },
      ],
      handoff: {
        executiveBrief: 'P1 AWS IAM compromise contained via simulated key disablement; awaiting secret rotation approval and full CloudTrail 7-day retro-hunt.',
        nextActions: ['Approve Secrets Manager rotation', 'Validate CI/CD OIDC migration with Devon Brooks', 'Issue 2-hour client update'],
        preparedAt: minutesAgo(15),
      },
      pir: {},
    },
    {
      id: 'inc-102', code: 'INC-2026-0413', title: 'Ransomware Precursor Alert: Shadow Copy Deletion & Rapid File Rename on Treasury Endpoint',
      desc: 'Endpoint WKSTN-FIN-0942 executed vssadmin delete shadows followed by rapid entropy spike across mapped finance shares.',
      tag: 'RANSOMWARE_ALERT', sev: 'CRITICAL', prio: 'P1', status: 'INVESTIGATING',
      source: 'Sumo Logic SIEM + EDR Telemetry', assetId: 'ast-end-fin09', asset: 'WKSTN-FIN-0942.corp.meridian',
      impact: 'High risk of lateral encryption across Treasury Finance shared drives if host isolation is delayed.',
      assignedTo: 'usr-l3-1', commanderId: 'usr-lead-1', tier: 'L3', jira: 'SOC-4105', clientNotified: 0,
      detected: minutesAgo(38), ack: minutesAgo(31), contained: null, resolved: null, closed: null,
      timeline: [
        { ts: minutesAgo(38), actor: 'Sumo Logic SIEM', phase: 'DETECTED', detail: 'Rule EDR-RANSOM-001 triggered on vssadmin.exe delete shadows /all /quiet.' },
        { ts: minutesAgo(31), actor: 'Karthik Reddy (L1)', phase: 'TRIAGED', detail: 'Verified user Rachel Kim did not initiate IT maintenance; escalated immediately.' },
        { ts: minutesAgo(22), actor: 'Arjun Mehta (L3)', phase: 'INVESTIGATING', detail: 'Tracing parent process WINWORD.EXE -> powershell.exe -> payload.dll in AppData.' },
      ],
      evidence: [
        { id: 'ev-3', type: 'Process Tree', label: 'WKSTN-FIN-0942_proc_tree.json', collectedBy: 'Arjun Mehta', hash: 'sha256:77cc201e...19ab', ts: minutesAgo(20) },
      ],
      iocs: [
        { type: 'SHA256', value: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', confidence: 'HIGH', context: 'Dropper DLL in %LOCALAPPDATA%\\Temp' },
        { type: 'DOMAIN', value: 'cdn-update-sync[.]xyz', confidence: 'HIGH', context: 'C2 beacon callback observed on port 443' },
      ],
      actions: [
        { id: 'act-4', action: 'Isolate host WKSTN-FIN-0942 from corporate network via EDR (Simulated)', status: 'PENDING_APPROVAL', requestedBy: 'Arjun Mehta', approvedBy: null, ts: minutesAgo(14) },
        { id: 'act-5', action: 'Block C2 domain cdn-update-sync.xyz at perimeter firewall (Simulated)', status: 'PENDING_APPROVAL', requestedBy: 'Arjun Mehta', approvedBy: null, ts: minutesAgo(14) },
      ],
      escalations: [
        { ts: minutesAgo(29), fromTier: 'L1', toTier: 'L3', by: 'Karthik Reddy', reason: 'Confirmed ransomware precursor command line; immediate L3/Lead intervention needed.' },
      ],
      comms: [],
      handoff: {},
      pir: {},
    },
    {
      id: 'inc-103', code: 'INC-2026-0414', title: 'Suspicious Endpoint Activity: Encoded PowerShell & LSASS Memory Read Attempt',
      desc: 'Developer workstation LAPTOP-ENG-2214 spawned hidden PowerShell with Base64 payload attempting comsvcs.dll MiniDump against lsass.exe.',
      tag: 'SUSPICIOUS_ENDPOINT', sev: 'HIGH', prio: 'P2', status: 'TRIAGED',
      source: 'Sumo Logic SIEM', assetId: 'ast-end-eng14', asset: 'LAPTOP-ENG-2214.corp.meridian',
      impact: 'Credential theft risk for engineering Active Directory and SSH bastion accounts.',
      assignedTo: 'usr-l2-1', commanderId: 'usr-lead-1', tier: 'L2', jira: 'SOC-4108', clientNotified: 0,
      detected: minutesAgo(62), ack: minutesAgo(51), contained: null, resolved: null, closed: null,
      timeline: [
        { ts: minutesAgo(62), actor: 'Sumo Logic SIEM', phase: 'DETECTED', detail: 'Rule WIN-PS-019 matched EncodedCommand + lsass access mask 0x1010.' },
        { ts: minutesAgo(51), actor: 'Rohan Kulkarni (L2)', phase: 'TRIAGED', detail: 'Decoded Base64 script; contacting Samuel Okafor to verify if security testing or compromise.' },
      ],
      evidence: [
        { id: 'ev-4', type: 'Script Block Log', label: 'EventID_4104_Decoded.txt', collectedBy: 'Rohan Kulkarni', hash: 'sha256:12aa90e4...8c11', ts: minutesAgo(45) },
      ],
      iocs: [
        { type: 'IPv4', value: '91.214.124.19', confidence: 'MEDIUM', context: 'Outbound PowerShell download cradle' },
      ],
      actions: [
        { id: 'act-6', action: 'Force Kerberos TGT & AD password reset for sokafor (Simulated)', status: 'PENDING_APPROVAL', requestedBy: 'Rohan Kulkarni', approvedBy: null, ts: minutesAgo(30) },
      ],
      escalations: [
        { ts: minutesAgo(55), fromTier: 'L1', toTier: 'L2', by: 'Sneha Patel', reason: 'LSASS memory access attempt exceeds L1 triage threshold.' },
      ],
      comms: [],
      handoff: {},
      pir: {},
    },
    {
      id: 'inc-104', code: 'INC-2026-0415', title: 'Suspected Data Exfiltration: 4.8 GB S3 Ledger Archive Uploaded to Unsanctioned Cloud Storage',
      desc: 'Netskope DLP and AWS CloudTrail correlated an anomalous 4.8 GB transfer from meridian-prod-ledger-exports-s3 to an external personal Mega.nz tenant.',
      tag: 'DATA_EXFILTRATION', sev: 'CRITICAL', prio: 'P1', status: 'INVESTIGATING',
      source: 'Netskope DLP + AWS CloudTrail', assetId: 'ast-s3-ledger', asset: 'meridian-prod-ledger-exports-s3',
      impact: 'Potential exposure of regulated financial settlement records and customer PII.',
      assignedTo: 'usr-l3-2', commanderId: 'usr-lead-1', tier: 'L3', jira: 'SOC-4111', clientNotified: 1,
      detected: minutesAgo(140), ack: minutesAgo(128), contained: null, resolved: null, closed: null,
      timeline: [
        { ts: minutesAgo(140), actor: 'Netskope DLP', phase: 'DETECTED', detail: 'DLP policy FIN-PII-BULK matched 4.8 GB upload from corporate egress NAT.' },
        { ts: minutesAgo(128), actor: 'Priya Nair (L3)', phase: 'TRIAGED', detail: 'Correlated S3 GetObject burst against meridian-prod-ledger-exports-s3.' },
        { ts: minutesAgo(90), actor: 'Marcus Vance (SOC Lead)', phase: 'INVESTIGATING', detail: 'Notified Meridian Legal & CISO for regulatory clock assessment.' },
      ],
      evidence: [
        { id: 'ev-5', type: 'Netskope DLP Event', label: 'dlp_bulk_transfer_48gb.json', collectedBy: 'Priya Nair', hash: 'sha256:64de01bb...219f', ts: minutesAgo(118) },
      ],
      iocs: [
        { type: 'URL', value: 'https://gfs270n112.userstorage.mega[.]co.nz/upload', confidence: 'HIGH', context: 'Unsanctioned cloud exfiltration destination' },
      ],
      actions: [
        { id: 'act-7', action: 'Enforce Netskope block on unsanctioned storage & revoke S3 presigned URLs (Simulated)', status: 'EXECUTED', requestedBy: 'Priya Nair', approvedBy: 'Marcus Vance', ts: minutesAgo(95) },
      ],
      escalations: [
        { ts: minutesAgo(125), fromTier: 'L2', toTier: 'L3', by: 'Ananya Iyer', reason: 'High-volume financial ledger exfiltration requires L3 + SOC Lead command.' },
      ],
      comms: [
        { ts: minutesAgo(88), channel: 'Email + Teams', recipient: 'Catherine Brooks (CISO), Legal Counsel', sender: 'Marcus Vance', summary: 'P1 Data Exfiltration investigation active; Netskope egress blocked; payload hash & scope analysis underway.' },
      ],
      handoff: {},
      pir: {},
    },
    {
      id: 'inc-098', code: 'INC-2026-0406', title: 'Credential Stuffing Campaign Against Partner API Gateway',
      desc: 'Distributed brute-force login burst targeting Partner API OAuth token endpoint from 140 rotating residential proxies.',
      tag: 'BRUTE_FORCE', sev: 'HIGH', prio: 'P2', status: 'CLOSED',
      source: 'Sumo Logic SIEM', assetId: 'ast-app-portal', asset: 'Meridian Partner API Gateway',
      impact: 'Rate-limiting engaged before any account takeover succeeded.',
      assignedTo: 'usr-l2-2', commanderId: 'usr-lead-1', tier: 'L2', jira: null, clientNotified: 1,
      detected: hoursAgo(28), ack: hoursAgo(27.8), contained: hoursAgo(27), resolved: hoursAgo(25), closed: hoursAgo(24),
      timeline: [
        { ts: hoursAgo(28), actor: 'Sumo Logic SIEM', phase: 'DETECTED', detail: '14,200 failed auth attempts in 5 minutes.' },
        { ts: hoursAgo(27), actor: 'Ananya Iyer (L2)', phase: 'CONTAINMENT', detail: 'WAF rate limit and ASN block applied.' },
        { ts: hoursAgo(24), actor: 'Marcus Vance (SOC Lead)', phase: 'CLOSED', detail: 'Verified zero successful logins; closed with PIR.' },
      ],
      evidence: [], iocs: [], actions: [], escalations: [], comms: [], handoff: {},
      pir: { rootCause: 'Missing per-ASN velocity rule on legacy OAuth path.', lessonsLearned: 'Deployed adaptive WAF rate limiting and MFA step-up.', completedBy: 'Marcus Vance', completedAt: hoursAgo(24) },
    },
    {
      id: 'inc-099', code: 'INC-2026-0409', title: 'Executive Spear-Phishing Lure with OAuth Consent App',
      desc: 'Targeted phishing email sent to 6 finance managers requesting Microsoft 365 Mail.Read OAuth consent.',
      tag: 'PHISHING', sev: 'MEDIUM', prio: 'P3', status: 'CLOSED',
      source: 'Sumo Logic SIEM', assetId: 'ast-end-fin09', asset: 'Treasury Mailboxes',
      impact: 'Zero users consented; emails purged within 28 minutes.',
      assignedTo: 'usr-l2-3', commanderId: 'usr-lead-1', tier: 'L2', jira: null, clientNotified: 1,
      detected: hoursAgo(18), ack: hoursAgo(17.7), contained: hoursAgo(17.2), resolved: hoursAgo(16), closed: hoursAgo(15.5),
      timeline: [], evidence: [], iocs: [], actions: [], escalations: [], comms: [], handoff: {},
      pir: { rootCause: 'External lookalike domain bypassed spam score.', lessonsLearned: 'Blocked domain and restricted enterprise OAuth app consent.', completedBy: 'Marcus Vance', completedAt: hoursAgo(15.5) },
    },
  ];

  for (const inc of incidents) {
    await db.query(
      `INSERT INTO incidents (
        id, incident_code, title, description, scenario_tag, severity, priority, status,
        detection_source, asset_id, affected_asset, business_impact, assigned_to, commander_id,
        current_tier, jira_ticket_key, timeline_json, evidence_json, iocs_json,
        response_actions_json, escalation_history_json, communication_history_json,
        handoff_package_json, post_incident_review_json, resolution_summary, client_notified,
        is_simulated, detected_at, acknowledged_at, contained_at, resolved_at, closed_at, created_at, updated_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,1,$27,$28,$29,$30,$31,$32,$33)`,
      [
        inc.id, inc.code, inc.title, inc.desc, inc.tag, inc.sev, inc.prio, inc.status,
        inc.source, inc.assetId, inc.asset, inc.impact, inc.assignedTo, inc.commanderId,
        inc.tier, inc.jira, JSON.stringify(inc.timeline), JSON.stringify(inc.evidence), JSON.stringify(inc.iocs),
        JSON.stringify(inc.actions), JSON.stringify(inc.escalations), JSON.stringify(inc.comms),
        JSON.stringify(inc.handoff), JSON.stringify(inc.pir),
        inc.status === 'CLOSED' ? 'Threat contained, verified clean, and documented in PIR.' : null,
        inc.clientNotified, inc.detected, inc.ack, inc.contained, inc.resolved, inc.closed, inc.detected, minutesAgo(10)
      ]
    );
  }

  // 8. SIEM Alerts (Sumo Logic — correlated with incidents, plus new/unassigned/SLA-risk/resolved/false-positive alerts)
  const alerts = [
    {
      id: 'alt-1', code: 'SL-90411', title: 'AWS IAM AttachUserPolicy AdministratorAccess from Anomalous ASN',
      desc: 'CloudTrail detected AdministratorAccess attached to aws-prod-iam-ci-deployer from 185.220.101.47.',
      rule: 'SUMO-AWS-IAM-004', sev: 'CRITICAL', prio: 'P1', status: 'ESCALATED',
      srcIp: '185.220.101.47', dstIp: '52.94.236.248', user: 'aws-prod-iam-ci-deployer', host: 'iam.amazonaws.com',
      assetId: 'ast-aws-iam', tactic: 'Privilege Escalation', tech: 'T1098.001', corr: 'CORR-IAM-412',
      assigned: 'usr-l3-1', escTier: 'IR', incId: 'inc-101', jira: 'SOC-4102', sup: 0, fp: 0,
      evTs: minutesAgo(95), ack: minutesAgo(88), triaged: minutesAgo(84), res: null, closed: null,
      enrich: { asn: 'AS205100 Tor Exit', threatIntelScore: 98, geo: 'Frankfurt, DE', accountId: '4829-1102-8831' },
      raw: { eventSource: 'iam.amazonaws.com', eventName: 'AttachUserPolicy', policyArn: 'arn:aws:iam::aws:policy/AdministratorAccess', sourceIPAddress: '185.220.101.47', userAgent: 'aws-cli/2.15.0' },
      notes: [{ ts: minutesAgo(86), author: 'Rohan Kulkarni', text: 'Correlated with CreateAccessKey event 42 seconds later. Escalated to Incident INC-2026-0412.' }]
    },
    {
      id: 'alt-2', code: 'SL-90412', title: 'AWS IAM CreateAccessKey for Service Account Outside CI/CD Window',
      desc: 'New long-lived AWS access key minted for aws-prod-iam-ci-deployer immediately following policy change.',
      rule: 'SUMO-AWS-IAM-009', sev: 'CRITICAL', prio: 'P1', status: 'ESCALATED',
      srcIp: '185.220.101.47', dstIp: '52.94.236.248', user: 'aws-prod-iam-ci-deployer', host: 'iam.amazonaws.com',
      assetId: 'ast-aws-iam', tactic: 'Persistence', tech: 'T1098.001', corr: 'CORR-IAM-412',
      assigned: 'usr-ir-1', escTier: 'IR', incId: 'inc-101', jira: 'SOC-4102', sup: 0, fp: 0,
      evTs: minutesAgo(94), ack: minutesAgo(87), triaged: minutesAgo(83), res: null, closed: null,
      enrich: { asn: 'AS205100 Tor Exit', threatIntelScore: 98, correlatedCount: 2 },
      raw: { eventSource: 'iam.amazonaws.com', eventName: 'CreateAccessKey', requestParameters: { userName: 'aws-prod-iam-ci-deployer' } },
      notes: []
    },
    {
      id: 'alt-3', code: 'SL-90419', title: 'Ransomware Behavior: Volume Shadow Copy Deletion (vssadmin)',
      desc: 'Process vssadmin.exe delete shadows /all /quiet executed on WKSTN-FIN-0942.',
      rule: 'SUMO-EDR-RANSOM-001', sev: 'CRITICAL', prio: 'P1', status: 'INVESTIGATING',
      srcIp: '10.18.94.42', dstIp: '10.18.0.12', user: 'rkim@meridianfintech.com', host: 'WKSTN-FIN-0942.corp.meridian',
      assetId: 'ast-end-fin09', tactic: 'Impact', tech: 'T1490', corr: 'CORR-RANSOM-413',
      assigned: 'usr-l3-1', escTier: 'L3', incId: 'inc-102', jira: 'SOC-4105', sup: 0, fp: 0,
      evTs: minutesAgo(38), ack: minutesAgo(31), triaged: minutesAgo(28), res: null, closed: null,
      enrich: { edrSensor: 'CrowdStrike-Sim', parentProcess: 'WINWORD.EXE', riskScore: 99 },
      raw: { commandLine: 'vssadmin.exe delete shadows /all /quiet', host: 'WKSTN-FIN-0942', user: 'CORP\\rkim' },
      notes: [{ ts: minutesAgo(24), author: 'Arjun Mehta', text: 'Host isolation requested in Incident Command Center.' }]
    },
    {
      id: 'alt-4', code: 'SL-90424', title: 'Encoded PowerShell Attempting LSASS Credential Access',
      desc: 'Base64 PowerShell cradle invoking rundll32 comsvcs.dll MiniDump against lsass.exe.',
      rule: 'SUMO-WIN-PS-019', sev: 'HIGH', prio: 'P2', status: 'INVESTIGATING',
      srcIp: '10.22.14.88', dstIp: '91.214.124.19', user: 'sokafor@meridianfintech.com', host: 'LAPTOP-ENG-2214.corp.meridian',
      assetId: 'ast-end-eng14', tactic: 'Credential Access', tech: 'T1003.001', corr: 'CORR-PS-414',
      assigned: 'usr-l2-1', escTier: 'L2', incId: 'inc-103', jira: 'SOC-4108', sup: 0, fp: 0,
      evTs: minutesAgo(62), ack: minutesAgo(51), triaged: minutesAgo(48), res: null, closed: null,
      enrich: { destReputation: 'Suspicious VPS', mitreSub: 'LSASS Memory' },
      raw: { eventId: 4104, scriptBlock: 'powershell -nop -w hidden -enc JABjAD0ATgBlAHcALQBPAGIAagBlAGMAdAA...', targetProcess: 'lsass.exe' },
      notes: []
    },
    {
      id: 'alt-5', code: 'SL-90428', title: 'Netskope DLP: Bulk Financial Ledger Archive Upload (4.8 GB)',
      desc: 'High-volume encrypted archive upload to unsanctioned personal Mega.nz storage correlated with S3 GetObject spike.',
      rule: 'SUMO-DLP-EXFIL-007', sev: 'CRITICAL', prio: 'P1', status: 'ESCALATED',
      srcIp: '10.42.18.204', dstIp: '66.203.125.15', user: 'svc-ledger-sync', host: 'ec2-prod-payment-gateway-04',
      assetId: 'ast-s3-ledger', tactic: 'Exfiltration', tech: 'T1567.002', corr: 'CORR-EXFIL-415',
      assigned: 'usr-l3-2', escTier: 'L3', incId: 'inc-104', jira: 'SOC-4111', sup: 0, fp: 0,
      evTs: minutesAgo(140), ack: minutesAgo(128), triaged: minutesAgo(122), res: null, closed: null,
      enrich: { dlpPolicy: 'FIN-PII-BULK', bytesTransferred: 5153960755, cloudApp: 'Mega.nz' },
      raw: { netskopeAlert: 'DLP-Bulk-Upload', s3Bucket: 'meridian-prod-ledger-exports-s3', objectsRead: 1842 },
      notes: []
    },
    {
      id: 'alt-6', code: 'SL-90433', title: 'Impossible Travel VPN Login: New York to Lagos in 19 Minutes',
      desc: 'Corporate Okta + VPN authentication succeeded from Lagos, NG 19 minutes after verified NYC badge/VPN session.',
      rule: 'SUMO-IAM-VPN-012', sev: 'HIGH', prio: 'P2', status: 'NEW',
      srcIp: '197.210.70.114', dstIp: '198.51.100.10', user: 'jmartinez@meridianfintech.com', host: 'vpn-us-east-gw02',
      assetId: 'ast-app-portal', tactic: 'Initial Access', tech: 'T1078', corr: 'CORR-VPN-433',
      assigned: null, escTier: null, incId: null, jira: null, sup: 0, fp: 0,
      evTs: minutesAgo(26), ack: null, triaged: null, res: null, closed: null,
      enrich: { velocityKmH: 26800, mfaUsed: 'Push Accepted (Fatigue Risk)', geo: 'Lagos, NG' },
      raw: { authProvider: 'Okta', result: 'SUCCESS', previousCity: 'New York, US', currentCity: 'Lagos, NG', pushRetries: 7 },
      notes: []
    },
    {
      id: 'alt-7', code: 'SL-90435', title: 'AWS Root Account Console Sign-In Attempt Without Hardware MFA',
      desc: 'Root login initiated for production AWS account 4829-1102-8831 from unfamiliar residential IP.',
      rule: 'SUMO-AWS-ROOT-001', sev: 'CRITICAL', prio: 'P1', status: 'NEW',
      srcIp: '45.134.26.191', dstIp: '54.239.28.85', user: 'root', host: 'signin.aws.amazon.com',
      assetId: 'ast-aws-root', tactic: 'Initial Access', tech: 'T1078.004', corr: 'CORR-ROOT-435',
      assigned: null, escTier: null, incId: null, jira: null, sup: 0, fp: 0,
      evTs: minutesAgo(19), ack: null, triaged: null, res: null, closed: null,
      enrich: { mfaUsed: 'No', outcome: 'Failed - Incorrect MFA', threatIntelScore: 84 },
      raw: { eventName: 'ConsoleLogin', userIdentity: { type: 'Root' }, additionalEventData: { MFAUsed: 'No' } },
      notes: []
    },
    {
      id: 'alt-8', code: 'SL-90437', title: 'Brute-Force SSH Attempts on Payment Gateway Bastion',
      desc: '620 failed SSH authentication attempts in 10 minutes targeting ec2-prod-payment-gateway-04.',
      rule: 'SUMO-NET-SSH-003', sev: 'MEDIUM', prio: 'P3', status: 'TRIAGING',
      srcIp: '103.149.86.21', dstIp: '10.42.18.204', user: 'ec2-user', host: 'ec2-prod-payment-gateway-04',
      assetId: 'ast-ec2-pay', tactic: 'Credential Access', tech: 'T1110.001', corr: 'CORR-SSH-437',
      assigned: 'usr-l1-1', escTier: null, incId: null, jira: null, sup: 0, fp: 0,
      evTs: minutesAgo(45), ack: minutesAgo(36), triaged: minutesAgo(30), res: null, closed: null,
      enrich: { failedCount: 620, portExposed: 22 },
      raw: { service: 'sshd', failedLogins: 620, sourceIp: '103.149.86.21' },
      notes: []
    },
    {
      id: 'alt-9', code: 'SL-90439', title: 'S3 Bucket Policy Modified to Allow Public GetObject',
      desc: 'PutBucketPolicy added Principal: "*" on meridian-prod-ledger-exports-s3.',
      rule: 'SUMO-AWS-S3-002', sev: 'HIGH', prio: 'P2', status: 'ACKNOWLEDGED',
      srcIp: '10.42.18.14', dstIp: '52.217.132.18', user: 'nalvarez@meridianfintech.com', host: 's3.amazonaws.com',
      assetId: 'ast-s3-ledger', tactic: 'Collection', tech: 'T1530', corr: 'CORR-S3-439',
      assigned: 'usr-l1-2', escTier: null, incId: null, jira: 'SEC-8849', sup: 0, fp: 0,
      evTs: minutesAgo(52), ack: minutesAgo(40), triaged: null, res: null, closed: null,
      enrich: { wizFinding: 'WIZ-7702', publicAccessBlock: 'Disabled' },
      raw: { eventName: 'PutBucketPolicy', bucketName: 'meridian-prod-ledger-exports-s3', principal: '*' },
      notes: []
    },
    {
      id: 'alt-10', code: 'SL-90401', title: 'Scheduled Vulnerability Scanner Traffic Flagged as Port Sweep',
      desc: 'Rapid7 InsightVM internal scan engine generated SYN probes across subnet 10.42.0.0/16.',
      rule: 'SUMO-NET-SCAN-008', sev: 'LOW', prio: 'P4', status: 'CLOSED',
      srcIp: '10.42.2.15', dstIp: '10.42.18.204', user: 'svc-rapid7-scanner', host: 'rapid7-engine-01',
      assetId: 'ast-ec2-pay', tactic: 'Discovery', tech: 'T1046', corr: 'CORR-SCAN-401',
      assigned: 'usr-l1-3', escTier: null, incId: null, jira: null, sup: 1, fp: 1,
      evTs: hoursAgo(6), ack: hoursAgo(5.8), triaged: hoursAgo(5.7), res: hoursAgo(5.5), closed: hoursAgo(5.5),
      enrich: { scannerVerified: true },
      raw: { scannerHost: 'rapid7-engine-01', changeTicket: 'CHG-22014' },
      notes: [{ ts: hoursAgo(5.5), author: 'Divya Sharma', text: 'Validated against approved Rapid7 scan window CHG-22014. Marked false positive.' }]
    },
    {
      id: 'alt-11', code: 'SL-90392', title: 'Suspicious OAuth Consent Phishing Email Delivered to Finance',
      desc: 'Malicious lookalike domain meridian-payroll-verify.com delivered to 6 recipients.',
      rule: 'SUMO-MAIL-PHISH-011', sev: 'MEDIUM', prio: 'P3', status: 'RESOLVED',
      srcIp: '185.199.110.22', dstIp: '10.18.1.5', user: 'finance-dl@meridianfintech.com', host: 'o365-mail-gw',
      assetId: 'ast-end-fin09', tactic: 'Initial Access', tech: 'T1566.002', corr: 'CORR-PHISH-392',
      assigned: 'usr-l2-3', escTier: 'L2', incId: 'inc-099', jira: null, sup: 0, fp: 0,
      evTs: hoursAgo(18), ack: hoursAgo(17.8), triaged: hoursAgo(17.5), res: hoursAgo(16), closed: hoursAgo(15.5),
      enrich: { recipientsPurged: 6, clicks: 0 },
      raw: { sender: 'hr@meridian-payroll-verify.com', subject: 'Action Required: Q4 Benefits Confirmation' },
      notes: []
    },
    {
      id: 'alt-12', code: 'SL-90385', title: 'High-Velocity OAuth Token Failure Spike on Partner API',
      desc: '14,200 failed credential requests across 140 source IPs.',
      rule: 'SUMO-API-BF-002', sev: 'HIGH', prio: 'P2', status: 'CLOSED',
      srcIp: '172.64.118.42', dstIp: '198.51.100.44', user: 'multiple', host: 'api.meridianfintech.com',
      assetId: 'ast-app-portal', tactic: 'Credential Access', tech: 'T1110.004', corr: 'CORR-BF-385',
      assigned: 'usr-l2-2', escTier: 'L2', incId: 'inc-098', jira: null, sup: 0, fp: 0,
      evTs: hoursAgo(28), ack: hoursAgo(27.8), triaged: hoursAgo(27.5), res: hoursAgo(25), closed: hoursAgo(24),
      enrich: { blockedRequests: 14200 },
      raw: { endpoint: '/oauth/token', status401Count: 14200 },
      notes: []
    },
  ];

  for (const a of alerts) {
    await db.query(
      `INSERT INTO alerts (
        id, alert_code, title, description, source_system, detection_rule, severity, priority, status,
        source_ip, destination_ip, user_identity, hostname, asset_id, mitre_tactic, mitre_technique,
        correlation_id, enrichment_json, raw_event_json, assigned_to, escalated_to_tier, incident_id,
        jira_ticket_key, is_suppressed, is_false_positive, resolution_evidence, notes_json, is_simulated,
        event_timestamp, acknowledged_at, triaged_at, resolved_at, closed_at, created_at, updated_at
      ) VALUES ($1,$2,$3,$4,'Sumo Logic SIEM',$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,1,$27,$28,$29,$30,$31,$32,$33)`,
      [
        a.id, a.code, a.title, a.desc, a.rule, a.sev, a.prio, a.status,
        a.srcIp, a.dstIp, a.user, a.host, a.assetId, a.tactic, a.tech, a.corr,
        JSON.stringify(a.enrich), JSON.stringify(a.raw), a.assigned, a.escTier, a.incId, a.jira,
        a.sup, a.fp, a.status === 'CLOSED' ? 'Validated and closed with full evidence.' : null,
        JSON.stringify(a.notes), a.evTs, a.ack, a.triaged, a.res, a.closed, a.evTs, minutesAgo(8)
      ]
    );
  }

  // 9. Cloud Security Findings (AWS IAM/Roles/Policies/Keys/CloudTrail/SG/S3/EC2/Root/Auth + Wiz CSPM)
  const cloudFindings = [
    {
      id: 'cld-1', code: 'WIZ-7701', source: 'AWS IAM + Wiz CSPM', resType: 'IAM_USER', resName: 'aws-prod-iam-ci-deployer',
      acct: '4829-1102-8831', reg: 'us-east-1', title: 'IAM User Granted Wildcard AdministratorAccess with Unrotated Access Key',
      desc: 'Wiz attack path links aws-prod-iam-ci-deployer to full Secrets Manager and S3 production takeover.',
      cat: 'EXCESSIVE_PERMISSIONS', sev: 'CRITICAL', score: 96, assetId: 'ast-aws-iam', owner: 'Devon Brooks', crit: 'CRITICAL',
      deadline: daysFromNow(1), rec: 'Revoke long-lived IAM access key, remove AdministratorAccess, migrate CI/CD to least-privilege OIDC role.',
      status: 'IN_REMEDIATION', assigned: 'usr-l3-1', incId: 'inc-101'
    },
    {
      id: 'cld-2', code: 'WIZ-7702', source: 'Wiz CSPM', resType: 'S3_BUCKET', resName: 'meridian-prod-ledger-exports-s3',
      acct: '4829-1102-8831', reg: 'us-east-1', title: 'Publicly Exposed S3 Bucket Containing Sensitive Financial Ledger Exports',
      desc: 'S3 Block Public Access is disabled and bucket policy grants s3:GetObject to Principal "*".',
      cat: 'PUBLIC_EXPOSURE', sev: 'CRITICAL', score: 98, assetId: 'ast-s3-ledger', owner: 'Nadia Alvarez', crit: 'CRITICAL',
      deadline: daysFromNow(0), rec: 'Enable S3 Block Public Access immediately, remove wildcard bucket policy, enforce KMS CMK encryption.',
      status: 'ASSIGNED', assigned: 'usr-l3-2', incId: 'inc-104'
    },
    {
      id: 'cld-3', code: 'WIZ-7705', source: 'Wiz CSPM', resType: 'SECURITY_GROUP', resName: 'sg-0f884a22c91-pay-gw',
      acct: '4829-1102-8831', reg: 'us-east-1', title: 'Security Group Allows Unrestricted Ingress 0.0.0.0/0 on SSH (Port 22)',
      desc: 'Production EC2 instance ec2-prod-payment-gateway-04 exposes SSH directly to the internet.',
      cat: 'INTERNET_EXPOSURE', sev: 'HIGH', score: 85, assetId: 'ast-ec2-pay', owner: 'Devon Brooks', crit: 'CRITICAL',
      deadline: daysFromNow(2), rec: 'Remove 0.0.0.0/0 rule on TCP/22 and enforce AWS Systems Manager Session Manager.',
      status: 'OPEN', assigned: 'usr-l2-1', incId: null
    },
    {
      id: 'cld-4', code: 'AWS-CT-409', source: 'AWS CloudTrail', resType: 'ROOT_ACCOUNT', resName: 'root@4829-1102-8831',
      acct: '4829-1102-8831', reg: 'global', title: 'Root Account Console Login Attempt Without Hardware MFA Enforcement',
      desc: 'Unusual root account authentication attempt observed from external IP 45.134.26.191.',
      cat: 'IDENTITY_RISK', sev: 'CRITICAL', score: 94, assetId: 'ast-aws-root', owner: 'Catherine Brooks', crit: 'CRITICAL',
      deadline: daysFromNow(1), rec: 'Lock root credentials in hardware FIDO2 vault, configure SCP restricting root API calls, verify password rotation.',
      status: 'OPEN', assigned: 'usr-lead-1', incId: null
    },
    {
      id: 'cld-5', code: 'WIZ-7711', source: 'Wiz CSPM', resType: 'IAM_ROLE', resName: 'role-partner-analytics-cross-acct',
      acct: '4829-1102-8831', reg: 'us-east-1', title: 'Cross-Account IAM Role Missing ExternalId Condition',
      desc: 'Trust policy permits third-party AWS account assumption without ExternalId, creating confused deputy risk.',
      cat: 'MISCONFIGURATION', sev: 'HIGH', score: 79, assetId: 'ast-aws-iam', owner: 'Maya Lin', crit: 'HIGH',
      deadline: daysFromNow(5), rec: 'Add sts:ExternalId condition to AssumeRole trust policy and scope down read permissions.',
      status: 'EXCEPTION_REQUESTED', assigned: 'usr-l2-2', incId: null
    },
    {
      id: 'cld-6', code: 'WIZ-7714', source: 'Wiz CSPM', resType: 'EC2_INSTANCE', resName: 'ec2-prod-payment-gateway-04',
      acct: '4829-1102-8831', reg: 'us-east-1', title: 'Internet-Facing EC2 Workload Running Vulnerable OpenSSL & IMDSv1 Enabled',
      desc: 'IMDSv1 allows SSRF credential theft from instance metadata endpoint 169.254.169.254.',
      cat: 'VULNERABLE_WORKLOAD', sev: 'HIGH', score: 82, assetId: 'ast-ec2-pay', owner: 'Devon Brooks', crit: 'CRITICAL',
      deadline: daysFromNow(3), rec: 'Enforce IMDSv2 (HttpTokens=required) and patch AMI to latest hardened baseline.',
      status: 'ASSIGNED', assigned: 'usr-l2-3', incId: null
    },
    {
      id: 'cld-7', code: 'AWS-IAM-218', source: 'AWS IAM', resType: 'ACCESS_KEY', resName: 'AKIA-legacy-etl-billing-02',
      acct: '4829-1102-8831', reg: 'us-east-1', title: 'Active IAM Access Key Aged 248 Days (Exceeds 90-Day Policy)',
      desc: 'Static IAM key attached to legacy billing ETL pipeline has not been rotated since March.',
      cat: 'IDENTITY_RISK', sev: 'MEDIUM', score: 64, assetId: 'ast-aws-iam', owner: 'Nadia Alvarez', crit: 'HIGH',
      deadline: daysFromNow(7), rec: 'Rotate key pair and schedule migration to IAM Roles Anywhere.',
      status: 'OPEN', assigned: null, incId: null
    },
    {
      id: 'cld-8', code: 'AWS-CT-412', source: 'AWS CloudTrail', resType: 'IAM_POLICY', resName: 'policy-s3-read-write-all',
      acct: '4829-1102-8831', reg: 'us-east-1', title: 'Customer-Managed IAM Policy Grants s3:* on Resource *',
      desc: 'Attached to 4 developer roles in production account.',
      cat: 'EXCESSIVE_PERMISSIONS', sev: 'MEDIUM', score: 68, assetId: 'ast-s3-ledger', owner: 'Devon Brooks', crit: 'HIGH',
      deadline: daysFromNow(10), rec: 'Scope policy actions and restrict ARNs to non-sensitive staging buckets.',
      status: 'RESOLVED', assigned: 'usr-l3-1', incId: null
    },
  ];

  for (const c of cloudFindings) {
    await db.query(
      `INSERT INTO cloud_findings (
        id, finding_code, provider, source_tool, resource_type, resource_name, account_id, region,
        title, description, category, severity, risk_score, asset_id, asset_owner, business_criticality,
        remediation_deadline, recommended_remediation, status, assigned_to, exception_reason,
        related_incident_id, is_simulated, detected_at, updated_at
      ) VALUES ($1,$2,'AWS',$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,1,$22,$23)`,
      [
        c.id, c.code, c.source, c.resType, c.resName, c.acct, c.reg, c.title, c.desc, c.cat,
        c.sev, c.score, c.assetId, c.owner, c.crit, c.deadline, c.rec, c.status, c.assigned,
        c.status === 'EXCEPTION_REQUESTED' ? 'Vendor analytics connector requires 14-day upgrade sprint to support ExternalId.' : null,
        c.incId, hoursAgo(12), minutesAgo(15)
      ]
    );
  }

  // 10. Vulnerabilities (Rapid7, GitHub Advanced Security, SAST, DAST)
  const vulns = [
    {
      id: 'vln-1', code: 'VULN-301', cve: 'CVE-2025-21904', cvss: 9.8, sev: 'CRITICAL', prio: 'P1',
      scanner: 'Rapid7', app: 'Meridian Partner API Gateway', repo: 'meridian-org/partner-api-gw', assetId: 'ast-app-portal',
      type: 'Authentication Bypass (CWE-287)', exploit: 'EXPLOITED_IN_WILD',
      impact: 'Unauthenticated attacker can forge partner settlement JWTs on public API.',
      owner: 'Maya Lin', socOwner: 'usr-l2-2', due: daysAgo(2), status: 'IN_PROGRESS', ver: 'PENDING', jira: 'SEC-8841'
    },
    {
      id: 'vln-2', code: 'VULN-302', cve: 'CVE-2025-18442', cvss: 9.1, sev: 'CRITICAL', prio: 'P1',
      scanner: 'GitHub Advanced Security', app: 'Auth Token Service', repo: 'meridian-org/auth-token-service', assetId: 'ast-repo-auth',
      type: 'Hardcoded AWS Secret & Dependency RCE', exploit: 'POC_AVAILABLE',
      impact: 'Token signing private key and transitive dependency vulnerable to deserialization RCE.',
      owner: 'Maya Lin', socOwner: 'usr-l3-1', due: daysFromNow(1), status: 'ASSIGNED', ver: 'PENDING', jira: null
    },
    {
      id: 'vln-3', code: 'VULN-303', cve: 'CVE-2024-47195', cvss: 8.4, sev: 'HIGH', prio: 'P2',
      scanner: 'SAST', app: 'Core Ledger Export Worker', repo: 'meridian-org/ledger-worker', assetId: 'ast-s3-ledger',
      type: 'SQL Injection in Batch Query Builder (CWE-89)', exploit: 'HIGH',
      impact: 'Arbitrary database extraction via crafted merchant export filter.',
      owner: 'Nadia Alvarez', socOwner: 'usr-l2-2', due: daysAgo(1), status: 'VALIDATED', ver: 'PENDING', jira: null
    },
    {
      id: 'vln-4', code: 'VULN-304', cve: 'CVE-2025-09311', cvss: 7.8, sev: 'HIGH', prio: 'P2',
      scanner: 'DAST', app: 'Meridian Partner API Gateway', repo: 'meridian-org/partner-api-gw', assetId: 'ast-app-portal',
      type: 'Server-Side Request Forgery (SSRF -> IMDS)', exploit: 'HIGH',
      impact: 'Webhook preview endpoint can query EC2 metadata service when IMDSv1 is active.',
      owner: 'Devon Brooks', socOwner: 'usr-l2-1', due: daysFromNow(4), status: 'FIXED', ver: 'RETEST_REQUESTED', jira: null
    },
    {
      id: 'vln-5', code: 'VULN-305', cve: 'CVE-2024-38077', cvss: 7.5, sev: 'HIGH', prio: 'P2',
      scanner: 'Rapid7', app: 'Payment Gateway Host OS', repo: 'meridian-org/infra-ami', assetId: 'ast-ec2-pay',
      type: 'OpenSSL Memory Corruption', exploit: 'MEDIUM',
      impact: 'Potential denial-of-service or memory disclosure on internet-facing TLS terminator.',
      owner: 'Devon Brooks', socOwner: 'usr-l2-3', due: daysFromNow(6), status: 'DETECTED', ver: 'PENDING', jira: null
    },
    {
      id: 'vln-6', code: 'VULN-306', cve: 'CVE-2024-51209', cvss: 5.9, sev: 'MEDIUM', prio: 'P3',
      scanner: 'GitHub Advanced Security', app: 'Internal Admin UI', repo: 'meridian-org/soc-portal-ui', assetId: 'ast-repo-auth',
      type: 'DOM XSS in Audit Log Filter', exploit: 'LOW',
      impact: 'Limited to authenticated internal administrators.',
      owner: 'Samuel Okafor', socOwner: 'usr-l2-2', due: daysFromNow(14), status: 'CLOSED', ver: 'VERIFIED_FIXED', jira: null
    },
  ];
  for (const v of vulns) {
    await db.query(
      `INSERT INTO vulnerabilities (
        id, vuln_code, cve_id, cvss_score, severity, priority, source_scanner, affected_application,
        affected_repository, asset_id, vulnerability_type, exploitability, business_impact,
        remediation_owner, soc_owner_id, due_date, status, verification_status, followup_notes_json,
        jira_ticket_key, is_simulated, detected_at, fixed_at, verified_at, closed_at, updated_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,1,$21,$22,$23,$24,$25)`,
      [
        v.id, v.code, v.cve, v.cvss, v.sev, v.prio, v.scanner, v.app, v.repo, v.assetId, v.type,
        v.exploit, v.impact, v.owner, v.socOwner, v.due, v.status, v.ver,
        JSON.stringify([{ ts: hoursAgo(5), author: 'Ananya Iyer', note: 'Followed up with engineering owner on patch ETA and regression testing.' }]),
        v.jira, daysAgo(8), v.status === 'FIXED' || v.status === 'CLOSED' ? daysAgo(1) : null,
        v.status === 'CLOSED' ? hoursAgo(12) : null, v.status === 'CLOSED' ? hoursAgo(12) : null, minutesAgo(30)
      ]
    );
  }

  // 11. Runbooks (All 9 required runbooks with all 10 mandatory sections!)
  const runbooks = [
    {
      id: 'rb-1', code: 'RB-AWS-001', title: 'Suspicious AWS IAM Activity', category: 'Cloud Security',
      trigger: 'CloudTrail AttachUserPolicy, CreateAccessKey, or AssumeRole from anomalous IP/ASN.', severity: 'CRITICAL', approval: 1, avg: 22, rate: 98.0,
      val: ['Confirm IAM principal, AWS account ID, and source IP ASN.', 'Check approved CI/CD change windows and GitHub Actions IP ranges.', 'Correlate CloudTrail events +/- 30 minutes around trigger.'],
      evid: ['Export CloudTrail JSON events for principal over last 24h.', 'Capture Wiz IAM attack path graph and effective permissions.', 'Record newly created access key IDs and STS session tokens.'],
      inv: ['Enumerate all API calls made by compromised principal (GetSecretValue, ListBuckets, PutBucketPolicy).', 'Check for persistence: new IAM users, inline policies, Lambda backdoors, or trust policy edits.', 'Validate whether data plane access (S3/RDS/Secrets) occurred.'],
      dec: ['If unauthorized admin policy or rogue access key confirmed -> Declare P1 Incident.', 'If authorized DevOps emergency change with valid ticket -> Close as Benign True Positive with tuning recommendation.'],
      resp: ['Revoke/deactivate compromised IAM access keys (Simulated).', 'Attach explicit DenyAll quarantine policy to IAM user/role (Simulated).', 'Rotate accessed Secrets Manager / KMS credentials (Simulated).'],
      esc: ['Escalate immediately to L3 & SOC Lead upon confirmed production IAM compromise.', 'Engage IR Lead and Client CISO within 30 minutes for P1 AWS exposure.'],
      comm: 'SUBJECT: [P1 SECURITY ADVISORY] Unauthorized AWS IAM Activity Contained — Account {{account_id}}\nSummary: SOC detected anomalous IAM privilege escalation on {{resource}}. Access keys have been quarantined (simulated) and CloudTrail forensic review is underway. Next update in 60 minutes.',
      close: ['All rogue keys deleted and sessions invalidated.', 'Root cause documented and least-privilege remediation ticket assigned.', 'PIR completed and client sign-off logged.']
    },
    {
      id: 'rb-2', code: 'RB-AUTH-002', title: 'Brute-Force Authentication', category: 'Identity & Access',
      trigger: 'More than 50 failed logins from single IP or distributed credential stuffing spike in 5 minutes.', severity: 'HIGH', approval: 0, avg: 18, rate: 96.5,
      val: ['Confirm target accounts, authentication endpoint, and failed vs successful ratios.', 'Verify source IPs against corporate egress and known penetration test windows.'],
      evid: ['Export Sumo Logic auth aggregation report.', 'Capture offending source IPs, user agents, and JA3 fingerprints.'],
      inv: ['Check for any subsequent successful login from attacking ASNs.', 'Inspect MFA challenge logs for push fatigue indicators.'],
      dec: ['Zero successful logins -> Apply WAF/rate-limit block and monitor.', 'Any successful login -> Escalate immediately to L2/IR as Account Takeover.'],
      resp: ['Block offending IP ranges / ASNs at WAF (Simulated).', 'Enforce temporary account lockout & MFA step-up (Simulated).'],
      esc: ['Escalate to L2 if targeted executive account or >5,000 attempts/hr.', 'Escalate to SOC Lead if any successful compromise detected.'],
      comm: 'SUBJECT: [SOC NOTICE] Brute-Force Campaign Mitigated on {{asset}}\nSummary: Automated credential stuffing blocked via WAF velocity controls. Zero unauthorized sessions confirmed.',
      close: ['Attack volume returned to baseline.', 'WAF rules verified and ticket closed with metrics.']
    },
    {
      id: 'rb-3', code: 'RB-EDR-003', title: 'Malware Detection', category: 'Endpoint / Ransomware',
      trigger: 'EDR alert on malicious binary, ransomware precursor (vssadmin/bcdedit), or C2 beaconing.', severity: 'CRITICAL', approval: 1, avg: 28, rate: 97.2,
      val: ['Validate host criticality, logged-in user, and process parent-child tree.', 'Check hash reputation across threat intel feeds.'],
      evid: ['Capture full process tree JSON, command line arguments, and file SHA-256.', 'Collect network connection logs and persistence registry keys.'],
      inv: ['Determine initial delivery vector (phishing macro, drive-by, USB, lateral SMB).', 'Hunt across all fleet endpoints for identical file hash, C2 domain, or mutex.'],
      dec: ['Confirmed ransomware precursor or active C2 -> Immediate P1 Incident + Network Isolation.', 'Quarantined PUP/adware with zero execution -> Standard L1/L2 remediation.'],
      resp: ['Isolate endpoint from corporate network via EDR (Simulated).', 'Block C2 domain/IP at perimeter proxy and DNS firewall (Simulated).', 'Revoke user active Kerberos/Okta tokens (Simulated).'],
      esc: ['Escalate immediately to L3, IR Lead, and SOC Lead for any ransomware indicator.', 'Notify IT Infrastructure Lead for backup integrity validation.'],
      comm: 'SUBJECT: [P1 INCIDENT] Endpoint Malware Containment Active — {{hostname}}\nSummary: Suspicious ransomware/malware execution detected on {{hostname}}. Endpoint isolation has been initiated (simulated) and fleet-wide IOC sweep is in progress.',
      close: ['Host re-imaged or forensically cleared.', 'Fleet-wide IOC sweep returns zero matches.', 'Post-incident review approved by SOC Lead.']
    },
    {
      id: 'rb-4', code: 'RB-MAIL-004', title: 'Phishing Investigation', category: 'Email Security',
      trigger: 'User-reported phishing or Sumo Logic email gateway alert on credential harvesting / OAuth lure.', severity: 'MEDIUM', approval: 0, avg: 20, rate: 95.8,
      val: ['Inspect email headers (SPF/DKIM/DMARC), sender infrastructure, and URL/attachment detonation.', 'Identify full recipient list across organization.'],
      evid: ['Archive raw .eml headers and sandbox detonation report.', 'Export proxy/DNS click logs for all recipients.'],
      inv: ['Verify whether any recipient clicked URL, entered credentials, or approved OAuth app.', 'Inspect mailbox forwarding rules and suspicious sign-ins for affected users.'],
      dec: ['No clicks/submissions -> Purge campaign and block sender domain.', 'Credentials submitted or OAuth consented -> Escalate to L2 Account Compromise.'],
      resp: ['Hard-purge malicious message from all recipient mailboxes (Simulated).', 'Block sender domain and landing URL at proxy/email gateway (Simulated).', 'Reset password & revoke OAuth grants for clicked users (Simulated).'],
      esc: ['Escalate to L2/SOC Lead if VIP/Finance targeted or >1 user submitted credentials.'],
      comm: 'SUBJECT: [SOC ADVISORY] Phishing Campaign Purged — {{subject}}\nSummary: Lookalike phishing messages targeting {{count}} users have been purged and sender domains blocked.',
      close: ['All copies purged and sender blocked.', 'Impacted user sessions verified clean.']
    },
    {
      id: 'rb-5', code: 'RB-WIN-005', title: 'Suspicious PowerShell Execution', category: 'Endpoint Security',
      trigger: 'EncodedCommand, hidden window, download cradle, AMSI bypass, or LSASS access via PowerShell.', severity: 'HIGH', approval: 1, avg: 24, rate: 94.5,
      val: ['Decode Base64 script block (Event ID 4104) safely offline.', 'Verify whether parent process is legitimate admin tooling or anomalous user binary.'],
      evid: ['Save decoded PowerShell payload and Event ID 4104 / Sysmon Event 1.', 'Record target memory processes (e.g., lsass.exe) and external download IPs.'],
      inv: ['Confirm user intent directly with workstation owner via out-of-band channel.', 'Check for credential dumping artifacts, scheduled tasks, or WMI persistence.'],
      dec: ['Unauthorized LSASS access or C2 cradle -> Escalate to P1/P2 Incident & isolate host.', 'Authorized developer script -> Document exception and tune detection rule.'],
      resp: ['Kill malicious PowerShell process tree & isolate host (Simulated).', 'Force AD/Kerberos credential reset for exposed user (Simulated).'],
      esc: ['Escalate to L2 for any encoded payload; L3/IR if credential access confirmed.'],
      comm: 'SUBJECT: [P2 SECURITY ALERT] Suspicious PowerShell Investigation — {{hostname}}\nSummary: Encoded PowerShell execution detected on {{hostname}}. SOC is validating activity with the asset owner and applying containment controls as needed.',
      close: ['Decoded script archived, credentials rotated if exposed, host verified clean.']
    },
    {
      id: 'rb-6', code: 'RB-DLP-006', title: 'Data Exfiltration', category: 'Data Loss Prevention',
      trigger: 'Netskope DLP bulk upload, anomalous S3 GetObject volume, or egress transfer to unsanctioned cloud storage.', severity: 'CRITICAL', approval: 1, avg: 35, rate: 96.0,
      val: ['Confirm data classification (PII/PCI/Ledger), total transfer volume, and destination cloud app.', 'Correlate Netskope DLP event with AWS CloudTrail and endpoint logs.'],
      evid: ['Export Netskope DLP incident payload metadata & file hashes.', 'Capture S3 server access logs and CloudTrail GetObject summary.'],
      inv: ['Identify source identity/service account and whether credentials were compromised or insider-driven.', 'Assess exact customer/financial records included in transfer scope.'],
      dec: ['Confirmed regulated data egress -> Immediate P1 Incident + Legal/CISO notification.', 'Authorized partner SFTP transfer -> Document business approval.'],
      resp: ['Enforce Netskope egress block on destination tenant (Simulated).', 'Revoke S3 presigned URLs & rotate service credentials (Simulated).'],
      esc: ['Immediate escalation to SOC Lead, IR Lead, Client CISO, and Privacy/Legal Counsel.'],
      comm: 'SUBJECT: [P1 DATA INCIDENT] Anomalous Bulk Data Egress Blocked — {{asset}}\nSummary: SOC & Netskope DLP detected and blocked an unauthorized bulk archive upload. Scope assessment and forensic timeline are underway with Client CISO.',
      close: ['Egress vector permanently closed.', 'Data scope report delivered to Legal/CISO.', 'PIR finalized.']
    },
    {
      id: 'rb-7', code: 'RB-CLD-007', title: 'Public S3 Bucket', category: 'Cloud Security',
      trigger: 'Wiz CSPM or CloudTrail PutBucketPolicy/PutBucketAcl exposing S3 bucket to Principal * or AllUsers.', severity: 'CRITICAL', approval: 1, avg: 15, rate: 99.1,
      val: ['Confirm bucket data classification, public access block settings, and bucket policy JSON.', 'Identify actor who modified ACL/policy via CloudTrail.'],
      evid: ['Snapshot offending bucket policy JSON and Wiz finding details.', 'Query S3 access logs for any external unauthenticated GetObject calls during exposure window.'],
      inv: ['Verify whether any external IP downloaded objects while bucket was public.', 'Check if modification was accidental IaC drift or malicious tampering.'],
      dec: ['Production/sensitive bucket exposed -> Immediate remediation & exposure audit.', 'Intentional static web asset bucket -> Validate CloudFront OAC exception.'],
      resp: ['Enable S3 Block Public Access and strip wildcard policy (Simulated).', 'Notify asset owner and trigger Terraform drift check (Simulated).'],
      esc: ['Escalate to SOC Lead and Cloud Platform Lead immediately if sensitive data or external downloads confirmed.'],
      comm: 'SUBJECT: [URGENT CLOUD REMEDIATION] Public S3 Bucket Locked Down — {{bucket}}\nSummary: Public exposure on {{bucket}} was identified by Wiz/CloudTrail and remediation has been initiated with the asset owner.',
      close: ['Wiz re-scan confirms private posture.', 'External access log audit completed and archived.']
    },
    {
      id: 'rb-8', code: 'RB-VLN-008', title: 'Critical Vulnerability', category: 'Vulnerability Management',
      trigger: 'Rapid7 or GitHub Advanced Security reports CVSS >= 9.0 or Actively Exploited (KEV) vulnerability.', severity: 'CRITICAL', approval: 0, avg: 30, rate: 93.4,
      val: ['Confirm CVE applicability, asset internet exposure, and compensating WAF controls.', 'Cross-check CISA KEV and threat intel for active exploitation.'],
      evid: ['Export Rapid7/GHAS finding details, affected package/AMI version, and exploitability proof.'],
      inv: ['Check SIEM logs for any exploitation attempts targeting the CVE signature.', 'Identify engineering owner and establish emergency patch SLA.'],
      dec: ['Internet-facing + Exploitable -> P1 Emergency Patch (24-72h) + Virtual WAF Patch.', 'Internal non-reachable component -> Standard SLA or documented risk exception.'],
      resp: ['Deploy temporary WAF virtual patch rule (Simulated).', 'Create urgent Jira remediation ticket and notify Engineering Lead (Simulated).'],
      esc: ['Escalate to SOC Lead and VP Engineering if remediation exceeds SLA deadline.'],
      comm: 'SUBJECT: [CRITICAL CVE SLA] Immediate Patch Required for {{cve}} on {{asset}}\nSummary: Actively exploited vulnerability {{cve}} detected. Virtual WAF mitigation applied; engineering patch verification required by {{due_date}}.',
      close: ['Rapid7/GHAS re-scan confirms vulnerability fixed.', 'Verification evidence attached and ticket closed.']
    },
    {
      id: 'rb-9', code: 'RB-VPN-009', title: 'Suspicious VPN Login', category: 'Identity & Access',
      trigger: 'Impossible travel, MFA push fatigue, or VPN login from anonymous proxy / restricted geography.', severity: 'HIGH', approval: 0, avg: 16, rate: 96.8,
      val: ['Compare login timestamp, source geolocation, device posture, and prior corporate session.', 'Check HR travel calendar if available and inspect MFA push count.'],
      evid: ['Export Okta/VPN authentication logs and session IP history.'],
      inv: ['Contact user via verified phone/Slack to confirm login legitimacy.', 'Inspect post-login internal resource access (SharePoint, AWS SSO, Jira).'],
      dec: ['User denies login or MFA fatigue observed -> Immediate session revocation & password reset.', 'Verified corporate travel -> Document and close as benign.'],
      resp: ['Terminate active VPN and IdP sessions (Simulated).', 'Require password reset and phishing-resistant MFA re-enrollment (Simulated).'],
      esc: ['Escalate to L2/IR if compromised account accessed privileged systems or cloud consoles.'],
      comm: 'SUBJECT: [SOC VERIFICATION] Suspicious VPN Session Terminated for {{user}}\nSummary: Anomalous VPN authentication from {{geo}} was terminated pending user identity verification and credential reset.',
      close: ['User verification logged, credentials rotated if unauthorized, zero lateral movement confirmed.']
    },
  ];

  for (const r of runbooks) {
    await db.query(
      `INSERT INTO runbooks (
        id, code, title, category, trigger_condition, severity, requires_approval,
        initial_validation_json, evidence_collection_json, investigation_procedure_json,
        decision_criteria_json, approved_response_actions_json, escalation_criteria_json,
        communication_template, closure_requirements_json, avg_execution_minutes, success_rate, updated_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)`,
      [
        r.id, r.code, r.title, r.category, r.trigger, r.severity, r.approval,
        JSON.stringify(r.val), JSON.stringify(r.evid), JSON.stringify(r.inv),
        JSON.stringify(r.dec), JSON.stringify(r.resp), JSON.stringify(r.esc),
        r.comm, JSON.stringify(r.close), r.avg, r.rate, daysAgo(5)
      ]
    );
  }

  // Runbook Executions
  const rbExecs = [
    { id: 'rbx-1', rbId: 'rb-1', title: 'Suspicious AWS IAM Activity', entType: 'INCIDENT', entId: 'inc-101', by: 'usr-l3-1', status: 'APPROVED', steps: ['Initial Validation', 'Evidence Collection', 'Investigation Procedure', 'Quarantine Access Keys'], reqApp: 1, appBy: 'usr-lead-1', appAt: minutesAgo(30), notes: 'Executed against INC-2026-0412; waiting secret rotation step.', start: minutesAgo(72), comp: null },
    { id: 'rbx-2', rbId: 'rb-3', title: 'Malware Detection', entType: 'INCIDENT', entId: 'inc-102', by: 'usr-l3-1', status: 'AWAITING_APPROVAL', steps: ['Initial Validation', 'Evidence Collection'], reqApp: 1, appBy: null, appAt: null, notes: 'Requesting SOC Lead approval to execute simulated EDR network isolation on WKSTN-FIN-0942.', start: minutesAgo(20), comp: null },
    { id: 'rbx-3', rbId: 'rb-6', title: 'Data Exfiltration', entType: 'INCIDENT', entId: 'inc-104', by: 'usr-l3-2', status: 'COMPLETED', steps: ['Initial Validation', 'Evidence Collection', 'Investigation Procedure', 'Netskope Egress Block'], reqApp: 1, appBy: 'usr-lead-1', appAt: minutesAgo(95), notes: 'Egress block verified; forensic scope continuing in Incident Command.', start: minutesAgo(125), comp: minutesAgo(85) },
  ];
  for (const e of rbExecs) {
    await db.query(
      `INSERT INTO runbook_executions (
        id, runbook_id, runbook_title, linked_entity_type, linked_entity_id, executed_by,
        status, completed_steps_json, approval_required, approved_by, approved_at, notes, started_at, completed_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
      [e.id, e.rbId, e.title, e.entType, e.entId, e.by, e.status, JSON.stringify(e.steps), e.reqApp, e.appBy, e.appAt, e.notes, e.start, e.comp]
    );
  }

  // 12. Shift Handovers (India -> US active incoming handover + historical US -> India handover)
  await db.query(
    `INSERT INTO shift_handovers (
      id, handover_code, direction, shift_start, shift_end, outgoing_lead_id, incoming_lead_id, status,
      summary_text, open_p1_p2_incidents_json, unresolved_alerts_json, pending_investigations_json,
      sla_sensitive_tickets_json, vuln_followups_json, pending_client_responses_json, blockers_json,
      next_actions_json, checklist_json, notes, acknowledged_by, acknowledged_at, accepted_by, accepted_at, created_at, updated_at
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25)`,
    [
      'ho-101', 'HO-2026-1201-IN2US', 'INDIA_TO_US', hoursAgo(8), minutesAgo(15), 'usr-l3-1', 'usr-lead-1', 'SUBMITTED',
      'High-intensity India Pod shift: 3 active P1 incidents (AWS IAM compromise contained pending secret rotation, Treasury ransomware precursor awaiting host isolation approval, S3 bulk exfiltration blocked via Netskope) and 2 unassigned critical/high alerts approaching triage SLA.',
      JSON.stringify([
        { code: 'INC-2026-0412', title: 'AWS IAM Compromise', priority: 'P1', status: 'CONTAINMENT', owner: 'Elena Rostova' },
        { code: 'INC-2026-0413', title: 'Ransomware Precursor on WKSTN-FIN-0942', priority: 'P1', status: 'INVESTIGATING', owner: 'Arjun Mehta' },
        { code: 'INC-2026-0415', title: '4.8 GB S3 Ledger Exfiltration', priority: 'P1', status: 'INVESTIGATING', owner: 'Priya Nair' },
        { code: 'INC-2026-0414', title: 'Encoded PowerShell LSASS Attempt', priority: 'P2', status: 'TRIAGED', owner: 'Rohan Kulkarni' },
      ]),
      JSON.stringify([
        { code: 'SL-90435', title: 'AWS Root Account Console Sign-In Attempt', severity: 'CRITICAL', status: 'NEW', owner: 'Unassigned' },
        { code: 'SL-90433', title: 'Impossible Travel VPN Login', severity: 'HIGH', status: 'NEW', owner: 'Unassigned' },
      ]),
      JSON.stringify([
        { id: 'inc-102', title: 'Ransomware dropper binary triage', owner: 'Arjun Mehta' },
        { id: 'inc-103', title: 'Owner confirmation with Samuel Okafor', owner: 'Rohan Kulkarni' },
      ]),
      JSON.stringify([
        { code: 'SL-90435', type: 'ALERT', priority: 'P1', remaining: 'BREACHED / AT RISK' },
        { code: 'VULN-301', type: 'VULNERABILITY', priority: 'P1', remaining: '2 days overdue' },
      ]),
      JSON.stringify([
        { code: 'VULN-301', cve: 'CVE-2025-21904', owner: 'Maya Lin', status: 'IN_PROGRESS (Overdue)' },
        { code: 'VULN-304', cve: 'CVE-2025-09311', owner: 'Devon Brooks', status: 'FIXED — Retest Requested' },
      ]),
      JSON.stringify([
        { stakeholder: 'Catherine Brooks (CISO)', topic: 'Confirm regulatory disclosure timeline for INC-2026-0415', waitingSince: minutesAgo(85) },
        { stakeholder: 'Devon Brooks (Cloud Platform)', topic: 'Approve emergency Secrets Manager rotation for prod-db-creds', waitingSince: minutesAgo(30) },
      ]),
      JSON.stringify([
        'SOC Lead approval required for simulated EDR isolation on WKSTN-FIN-0942 (INC-2026-0413).',
        'Overdue P1 CVE-2025-21904 waiting engineering hotfix deployment window.',
      ]),
      JSON.stringify([
        { action: 'Approve EDR isolation & C2 block for INC-2026-0413', owner: 'Marcus Vance' },
        { action: 'Assign SL-90435 (AWS Root Login) and SL-90433 (Impossible Travel)', owner: 'Marcus Vance' },
        { action: 'Deliver 2-hour P1 executive update to Meridian CISO', owner: 'Marcus Vance' },
      ]),
      JSON.stringify([
        { item: 'All P1/P2 incidents briefed with current containment status', checked: true },
        { item: 'SLA-sensitive & unassigned alerts highlighted', checked: true },
        { item: 'Pending client communications documented', checked: true },
        { item: 'Analyst shift overlap & capacity verified', checked: true },
        { item: 'Incoming US SOC Lead acknowledgement received', checked: false },
      ]),
      'India Pod Bravo analysts Rohan, Ananya, Sneha, and Karthik remain online for first 3 hours of US shift overlap.',
      null, null, null, null, minutesAgo(15), minutesAgo(15)
    ]
  );

  await db.query(
    `INSERT INTO shift_handovers (
      id, handover_code, direction, shift_start, shift_end, outgoing_lead_id, incoming_lead_id, status,
      summary_text, open_p1_p2_incidents_json, unresolved_alerts_json, pending_investigations_json,
      sla_sensitive_tickets_json, vuln_followups_json, pending_client_responses_json, blockers_json,
      next_actions_json, checklist_json, notes, acknowledged_by, acknowledged_at, accepted_by, accepted_at, created_at, updated_at
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25)`,
    [
      'ho-100', 'HO-2026-1130-US2IN', 'US_TO_INDIA', hoursAgo(16), hoursAgo(8), 'usr-lead-1', 'usr-l3-1', 'ACCEPTED',
      'Prior US business-hour shift closed INC-2026-0406 (credential stuffing) and INC-2026-0409 (phishing). Handed over clean queue with focus on Rapid7 P1 CVE follow-up and AWS Wiz S3 posture review.',
      '[]', '[]', '[]', '[]',
      JSON.stringify([{ code: 'VULN-301', cve: 'CVE-2025-21904', owner: 'Maya Lin', status: 'IN_PROGRESS' }]),
      '[]', '[]',
      JSON.stringify([{ action: 'Monitor Partner API WAF blocks overnight', owner: 'Arjun Mehta' }]),
      JSON.stringify([
        { item: 'All P1/P2 incidents briefed', checked: true },
        { item: 'Incoming India Lead accepted handover', checked: true },
      ]),
      'Smooth transition to India Shift A.',
      'usr-l3-1', hoursAgo(7.9), 'usr-l3-1', hoursAgo(7.85), hoursAgo(8), hoursAgo(7.85)
    ]
  );

  // 13. MY SOC SHIFT Daily Tasks (Start / During / End)
  const todayStr = now.slice(0, 10);
  const shiftTasks = [
    { id: 'st-1', phase: 'START_OF_SHIFT', order: 1, title: 'Review India-to-US Shift Handover', desc: 'Inspect outgoing India Pod handover HO-2026-1201-IN2US, blockers, and accept shift ownership.', mod: '/handovers', done: 0 },
    { id: 'st-2', phase: 'START_OF_SHIFT', order: 2, title: 'Acknowledge Open P1/P2 Incidents', desc: 'Verify Incident Commander oversight on INC-2026-0412, INC-2026-0413, INC-2026-0414, and INC-2026-0415.', mod: '/incidents', done: 0 },
    { id: 'st-3', phase: 'START_OF_SHIFT', order: 3, title: 'Review Unassigned P1/P2 SIEM Alerts', desc: 'Assign unassigned critical/high alerts (SL-90435 AWS Root Login, SL-90433 Impossible Travel).', mod: '/siem', done: 0 },
    { id: 'st-4', phase: 'START_OF_SHIFT', order: 4, title: 'Check Active SLA Risks & Breaches', desc: 'Audit live SLA countdowns and intervene on tickets approaching acknowledgement or triage breach.', mod: '/sla', done: 0 },
    { id: 'st-5', phase: 'START_OF_SHIFT', order: 5, title: 'Validate India & US Analyst Availability', desc: 'Confirm shift roster, overload warnings, and active investigation distribution across L1/L2/L3.', mod: '/team', done: 1 },

    { id: 'st-6', phase: 'DURING_SHIFT', order: 1, title: 'Monitor Live Sumo Logic SIEM Stream', desc: 'Review incoming correlated alerts, triage escalations, and validate false-positive suppressions.', mod: '/siem', done: 0 },
    { id: 'st-7', phase: 'DURING_SHIFT', order: 2, title: 'Review AWS CloudTrail & Wiz CSPM Findings', desc: 'Prioritize critical public S3 exposure, IAM wildcard policies, and exception requests.', mod: '/cloud', done: 0 },
    { id: 'st-8', phase: 'DURING_SHIFT', order: 3, title: 'Approve Authorized Incident Response Actions', desc: 'Review pending containment runbook executions (EDR host isolation, Secrets Manager rotation).', mod: '/runbooks', done: 0 },
    { id: 'st-9', phase: 'DURING_SHIFT', order: 4, title: 'Drive Overdue Critical Vulnerability Remediation', desc: 'Follow up with Engineering on overdue P1 CVE-2025-21904 and verify fixed SSRF finding.', mod: '/vulnerabilities', done: 0 },
    { id: 'st-10', phase: 'DURING_SHIFT', order: 5, title: 'Manage Client Executive Communication', desc: 'Deliver P1 incident updates to Meridian CISO and log governance action items.', mod: '/client', done: 0 },

    { id: 'st-11', phase: 'END_OF_SHIFT', order: 1, title: 'Audit Unresolved Tickets & Verify Ownership', desc: 'Ensure zero P1/P2 alerts or incidents remain unassigned prior to US-to-India transition.', mod: '/siem', done: 0 },
    { id: 'st-12', phase: 'END_OF_SHIFT', order: 2, title: 'Auto-Generate US-to-India Handover Report', desc: 'Compile outstanding incidents, SLA risks, blockers, and next actions from live records.', mod: '/handovers', done: 0 },
    { id: 'st-13', phase: 'END_OF_SHIFT', order: 3, title: 'Record Blockers & Escalation Dependencies', desc: 'Document client/engineering dependencies requiring overnight follow-up.', mod: '/handovers', done: 0 },
    { id: 'st-14', phase: 'END_OF_SHIFT', order: 4, title: 'Obtain Incoming India Lead Acknowledgement', desc: 'Confirm formal acceptance and timestamped sign-off in Shift Handover Management.', mod: '/handovers', done: 0 },
  ];
  for (const t of shiftTasks) {
    await db.query(
      `INSERT INTO shift_tasks (id, phase, sort_order, title, description, linked_module, completed, completed_by, completed_at, shift_date)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [t.id, t.phase, t.order, t.title, t.desc, t.mod, t.done, t.done ? 'Marcus Vance' : null, t.done ? minutesAgo(12) : null, todayStr]
    );
  }

  // 14. Coaching Notes
  const coaching = [
    { id: 'cch-1', analyst: 'usr-l1-2', author: 'usr-lead-1', cat: 'ESCALATION', rating: 4, fb: 'Excellent rapid escalation on WKSTN-FIN-0942 ransomware precursor; ensured L3 engagement within 9 minutes.', plan: 'Complete EDR process-tree lab module to strengthen L1 initial enrichment.' },
    { id: 'cch-2', analyst: 'usr-l1-4', author: 'usr-lead-1', cat: 'ONBOARDING', rating: 3, fb: 'Solid progress during shadowing; needs faster MITRE ATT&CK mapping during CloudTrail triage.', plan: 'Pair with Arjun Mehta on 3 AWS IAM investigations this week.' },
    { id: 'cch-3', analyst: 'usr-l2-1', author: 'usr-lead-1', cat: 'QUALITY', rating: 5, fb: 'Thorough PowerShell script-block decoding and crystal-clear timeline documentation on INC-2026-0414.', plan: 'Mentor L1 team on PowerShell triage runbook RB-WIN-005.' },
  ];
  for (const c of coaching) {
    await db.query(
      `INSERT INTO coaching_notes (id, analyst_id, author_id, category, rating, feedback, action_plan, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [c.id, c.analyst, c.author, c.cat, c.rating, c.fb, c.plan, daysAgo(2)]
    );
  }

  // 15. Client Governance (Profile, Stakeholders, Reviews, Risk Register, Actions, Reports)
  await db.query(
    `INSERT INTO client_profiles (id, organization_name, industry, tier, contract_start, contract_end, primary_region, cloud_footprint, soc_coverage, account_lead, ciso_name, ciso_email, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
    [
      'cli-meridian', 'Meridian FinTech Holdings', 'Financial Services & Digital Payments', 'Enterprise Tier-1 Managed SOC',
      '2025-01-01', '2027-12-31', 'US East (New York HQ)', 'AWS Multi-Account (18 Accounts), Wiz CSPM, Okta, Netskope, GitHub Enterprise',
      '24x7x365 (US Lead Command + India 3-Shift Pods)', 'Marcus Vance', 'Catherine Brooks', 'ciso@meridianfintech.com', now
    ]
  );

  const stakeholders = [
    { id: 'stk-1', name: 'Catherine Brooks', role: 'VP & Chief Information Security Officer', dept: 'Information Security', email: 'ciso@meridianfintech.com', tier: 'EXECUTIVE', tz: 'America/New_York' },
    { id: 'stk-2', name: 'Devon Brooks', role: 'Director of Cloud Infrastructure', dept: 'Cloud Platform', email: 'dbrooks@meridianfintech.com', tier: 'TECHNICAL', tz: 'America/New_York' },
    { id: 'stk-3', name: 'Maya Lin', role: 'VP of Application Engineering', dept: 'Digital Banking', email: 'mlin@meridianfintech.com', tier: 'TECHNICAL', tz: 'America/Los_Angeles' },
    { id: 'stk-4', name: 'Nadia Alvarez', role: 'Head of Core Payments Data', dept: 'Core Payments', email: 'nalvarez@meridianfintech.com', tier: 'INCIDENT_COMMS', tz: 'America/New_York' },
    { id: 'stk-5', name: 'Jonathan Hayes', role: 'Deputy General Counsel (Cyber & Privacy)', dept: 'Legal & Compliance', email: 'jhayes@meridianfintech.com', tier: 'EXECUTIVE', tz: 'America/New_York' },
  ];
  for (const s of stakeholders) {
    await db.query(
      `INSERT INTO client_stakeholders (id, client_id, name, role, department, email, escalation_tier, timezone)
       VALUES ($1,'cli-meridian',$2,$3,$4,$5,$6,$7)`,
      [s.id, s.name, s.role, s.dept, s.email, s.tier, s.tz]
    );
  }

  const reviews = [
    {
      id: 'rev-wbr', type: 'WBR', period: 'Week 48 — Nov 24–30, 2026', date: daysFromNow(2).slice(0, 10), status: 'IN_REVIEW',
      summary: 'Weekly operational review covering 4 active high-priority security investigations, AWS IAM hardening sprint, and overdue CVE-2025-21904 remediation.',
      highlights: ['95%+ SLA compliance sustained on P2-P4 queues', 'Contained AWS IAM privilege escalation within 71 minutes', 'Deployed adaptive WAF rule blocking 14.2k credential stuffing attempts'],
      decisions: ['Mandate OIDC federation for all CI/CD IAM users by Dec 15', 'Authorize emergency weekend maintenance for Partner API Gateway patch']
    },
    {
      id: 'rev-mbr', type: 'MBR', period: 'November 2026 Monthly Service Review', date: daysFromNow(5).slice(0, 10), status: 'SCHEDULED',
      summary: 'Monthly SLA performance, vulnerability burn-down, Wiz CSPM posture progression, and India/US shift handover reliability review.',
      highlights: ['MTTA improved 18% MoM after Sumo Logic correlation tuning', 'False positive rate reduced from 21% to 12.4%', 'Zero missed India-to-US shift handovers'],
      decisions: ['Approve Wiz automated remediation guardrails for public S3 buckets']
    },
    {
      id: 'rev-qbr', type: 'QBR', period: 'Q4 2026 Quarterly Business Review', date: daysFromNow(18).slice(0, 10), status: 'SCHEDULED',
      summary: 'Executive strategic review of annual threat landscape, cloud maturity roadmap, SOC staffing capacity, and 2027 detection engineering investments.',
      highlights: ['Expanded 24x7 India SOC capacity to 10 analysts across 3 pods', 'Integrated Netskope DLP and GHAS findings into unified SOC command workflows'],
      decisions: ['Evaluate Phase 2 live API automation for EDR isolation & AWS SCP guardrails']
    },
  ];
  for (const r of reviews) {
    await db.query(
      `INSERT INTO client_reviews (id, client_id, review_type, period_label, scheduled_date, status, executive_summary, highlights_json, decisions_json, approved_by, created_at)
       VALUES ($1,'cli-meridian',$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [r.id, r.type, r.period, r.date, r.status, r.summary, JSON.stringify(r.highlights), JSON.stringify(r.decisions), null, daysAgo(3)]
    );
  }

  const risks = [
    { id: 'rsk-1', code: 'RSK-001', title: 'Long-Lived Static AWS IAM Keys in Production CI/CD', cat: 'Cloud Identity', sev: 'CRITICAL', lik: 'HIGH', imp: 'CRITICAL', owner: 'Devon Brooks', plan: 'Migrate all CI/CD pipelines to short-lived OIDC IAM roles and enforce SCP key creation blocks.', status: 'MITIGATING', target: daysFromNow(14).slice(0, 10) },
    { id: 'rsk-2', code: 'RSK-002', title: 'Internet-Exposed S3 Bucket Policy Drift Risk', cat: 'Data Protection', sev: 'CRITICAL', lik: 'MEDIUM', imp: 'CRITICAL', owner: 'Nadia Alvarez', plan: 'Enforce AWS Organizations account-level S3 Block Public Access SCP.', status: 'OPEN', target: daysFromNow(5).slice(0, 10) },
    { id: 'rsk-3', code: 'RSK-003', title: 'Overdue Critical Auth Bypass CVE on Partner API Gateway', cat: 'Application Security', sev: 'HIGH', lik: 'HIGH', imp: 'HIGH', owner: 'Maya Lin', plan: 'Apply emergency hotfix and verify via Rapid7 + DAST re-scan.', status: 'MITIGATING', target: daysFromNow(2).slice(0, 10) },
  ];
  for (const rk of risks) {
    await db.query(
      `INSERT INTO risk_register (id, risk_code, title, category, severity, likelihood, impact, owner, mitigation_plan, status, target_date, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [rk.id, rk.code, rk.title, rk.cat, rk.sev, rk.lik, rk.imp, rk.owner, rk.plan, rk.status, rk.target, daysAgo(1)]
    );
  }

  const clientActions = [
    { id: 'cact-1', title: 'Approve Secrets Manager credential rotation for INC-2026-0412', owner: 'Devon Brooks', due: daysFromNow(0).slice(0, 10), prio: 'P1', status: 'OPEN', note: 'Pending Cloud Infrastructure sign-off on maintenance window.' },
    { id: 'cact-2', title: 'Enforce Account-Level S3 Block Public Access across Prod AWS', owner: 'Nadia Alvarez', due: daysFromNow(2).slice(0, 10), prio: 'P1', status: 'IN_PROGRESS', note: 'Terraform PR #1492 in peer review.' },
    { id: 'cact-3', title: 'Deploy Partner API Gateway hotfix for CVE-2025-21904', owner: 'Maya Lin', due: daysFromNow(1).slice(0, 10), prio: 'P1', status: 'IN_PROGRESS', note: 'Staging regression tests passing.' },
  ];
  for (const ca of clientActions) {
    await db.query(
      `INSERT INTO client_actions (id, title, owner, due_date, priority, status, decision_note, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [ca.id, ca.title, ca.owner, ca.due, ca.prio, ca.status, ca.note, daysAgo(2), minutesAgo(40)]
    );
  }

  // 16. Initial Audit Logs
  const audits = [
    { id: 'aud-1', uid: 'usr-lead-1', uname: 'Marcus Vance', urole: 'SOC_LEAD', act: 'LOGIN', etype: 'AUTH', rid: 'usr-lead-1', prev: null, next: 'US_DAY shift session started', out: 'SUCCESS', ts: hoursAgo(1) },
    { id: 'aud-2', uid: 'usr-lead-1', uname: 'Marcus Vance', urole: 'SOC_LEAD', act: 'INCIDENT_ESCALATE', etype: 'INCIDENT', rid: 'inc-101', prev: 'L3', next: 'IR (Commander: Marcus Vance)', out: 'SUCCESS', ts: minutesAgo(50) },
    { id: 'aud-3', uid: 'usr-lead-1', uname: 'Marcus Vance', urole: 'SOC_LEAD', act: 'RESPONSE_APPROVED', etype: 'RUNBOOK_EXECUTION', rid: 'rbx-1', prev: 'AWAITING_APPROVAL', next: 'APPROVED (Simulated IAM Quarantine)', out: 'SUCCESS', ts: minutesAgo(30) },
    { id: 'aud-4', uid: 'usr-l3-1', uname: 'Arjun Mehta', urole: 'L3_ENGINEER', act: 'HANDOVER_SUBMITTED', etype: 'SHIFT_HANDOVER', rid: 'ho-101', prev: 'DRAFT', next: 'SUBMITTED (INDIA_TO_US)', out: 'SUCCESS', ts: minutesAgo(15) },
  ];
  for (const au of audits) {
    await db.query(
      `INSERT INTO audit_logs (id, user_id, user_name, user_role, action, entity_type, record_id, previous_value, new_value, outcome, ip_address, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'10.0.10.24',$11)`,
      [au.id, au.uid, au.uname, au.urole, au.act, au.etype, au.rid, au.prev, au.next, au.out, au.ts]
    );
  }

  // 17. Simulation State
  await db.query(
    `INSERT INTO simulation_state (id, is_running, speed_multiplier, active_scenario, events_generated, last_tick_at, started_at, updated_at)
     VALUES ('default', 0, 1, 'CONTINUOUS_MIXED', 12, $1, NULL, $1)`,
    [now]
  );

  // 18. Tooling Lab Datasets & Enterprise GRC Command Center Seed
  await ensureToolingSeedData(db);
  await ensureGrcSeedData(db);
}

if (process.argv[1] && process.argv[1].endsWith('seed.ts')) {
  const reset = process.argv.includes('--reset');
  seedDatabase(getDb(), reset)
    .then(() => {
      console.log(`Seed complete (${getDb().driver}, reset=${reset}).`);
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
