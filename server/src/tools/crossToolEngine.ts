import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/adapter.js';
import { recordAuditLog } from '../middleware/audit.js';
import type { AuthUser } from '../middleware/auth.js';

export interface CrossToolStep {
  step: number;
  tool: string;
  route: string;
  action: string;
  detail: string;
}

export interface CrossToolScenarioDef {
  id: string;
  code: string;
  title: string;
  severity: 'CRITICAL' | 'HIGH';
  toolsInvolved: string[];
  summary: string;
  steps: CrossToolStep[];
}

export const CROSS_TOOL_SCENARIOS: CrossToolScenarioDef[] = [
  {
    id: 'cts-1',
    code: 'SCENARIO 1',
    title: 'End-to-End AWS IAM Compromise',
    severity: 'CRITICAL',
    toolsInvolved: ['AWS CloudTrail', 'Sumo Logic', 'Wiz CSPM', 'Jira', 'SOC LEAD OS Incidents'],
    summary: 'Follow an unauthorized AWS IAM privilege escalation from CloudTrail event generation through Sumo Logic correlation, Wiz identity risk context, Jira ticketing, L2 assignment, simulated containment, client handoff, and closure.',
    steps: [
      { step: 1, tool: 'AWS CloudTrail', route: '/tools/aws-security', action: 'Inspect suspicious CloudTrail AttachUserPolicy & CreateAccessKey events', detail: 'Confirm actor aws-prod-iam-ci-deployer from Tor IP 185.220.101.47.' },
      { step: 2, tool: 'Sumo Logic SIEM', route: '/tools/sumo-logic', action: 'Query & correlate CloudTrail logs in Sumo Logic', detail: 'Run _sourceCategory=prod/aws/cloudtrail and inspect Entity Insight INS-901.' },
      { step: 3, tool: 'SIEM Operations', route: '/siem', action: 'Verify generated P1 security alert SL-90411 / SL-90412', detail: 'Confirm MITRE T1098.001 correlation and SLA timer.' },
      { step: 4, tool: 'SOC Triage', route: '/siem', action: 'Document analyst investigation notes & raw JSON evidence', detail: 'Confirm external Tor ASN and non-CI/CD user agent.' },
      { step: 5, tool: 'Wiz CSPM', route: '/tools/wiz', action: 'Pull Wiz identity risk & attack-path context (WIZ-7701)', detail: 'Verify blast radius to Secrets Manager prod-db-creds.' },
      { step: 6, tool: 'Jira Service Mgmt', route: '/tools/jira', action: 'Verify/Create linked P1 Jira incident ticket SOC-4102', detail: 'Ensure single owner, priority P1, and evidence attachment.' },
      { step: 7, tool: 'Team / Assignment', route: '/team', action: 'SOC Lead assigns L2/L3 & balances workload', detail: 'Assign specialist responders while clearing non-P1 noise.' },
      { step: 8, tool: 'Incident Command', route: '/incidents', action: 'Approve & execute simulated IAM key revocation / DenyAll policy', detail: 'Authorize containment safely in simulation.' },
      { step: 9, tool: 'Client Comms', route: '/incidents', action: 'Prepare executive CISO handoff & incident update', detail: 'Log transparent advisory with Meridian CISO Catherine Brooks.' },
      { step: 10, tool: 'Incident Closure', route: '/incidents', action: 'Document PIR root cause & closure evidence', detail: 'Archive OIDC migration action item in Risk Register.' },
    ],
  },
  {
    id: 'cts-2',
    code: 'SCENARIO 2',
    title: 'Cloud Data Exfiltration (Netskope + SIEM + Incident Command)',
    severity: 'CRITICAL',
    toolsInvolved: ['Netskope SSE/DLP', 'Sumo Logic', 'Incident Command', 'Client Governance'],
    summary: 'Detect a 4.8 GB financial ledger upload in Netskope DLP, correlate user activity in SIEM, escalate P1, preserve evidence, notify Client CISO/Legal, and drive closure.',
    steps: [
      { step: 1, tool: 'Netskope DLP', route: '/tools/netskope', action: 'Identify suspicious 4.8 GB upload NSK-8801 to Mega.nz', detail: 'Inspect DLP policy FIN-PII-BULK-EGRESS and CCI score 38.' },
      { step: 2, tool: 'Sumo Logic SIEM', route: '/tools/sumo-logic', action: 'Correlate user & service account activity in firewall/CloudTrail', detail: 'Verify S3 GetObject spike + 4.8 GB HTTPS transfer.' },
      { step: 3, tool: 'SIEM Operations', route: '/siem', action: 'Evaluate P1 Critical severity on SL-90428', detail: 'Confirm regulated customer settlement data classification.' },
      { step: 4, tool: 'Netskope Investigation', route: '/tools/netskope', action: 'Investigate user, device context & block cloud app', detail: 'Enforce Netskope egress block on personal Mega.nz.' },
      { step: 5, tool: 'Incident Command', route: '/incidents', action: 'Escalate Incident INC-2026-0415 to L3/IR', detail: 'Generate escalation handoff package.' },
      { step: 6, tool: 'Forensic Evidence', route: '/incidents', action: 'Document hashed Netskope DLP & S3 access log evidence', detail: 'Preserve SHA-256 chain of custody.' },
      { step: 7, tool: 'Client Notification', route: '/incidents', action: 'Notify Client CISO & Legal Counsel for regulatory clock', detail: 'Send executive advisory with scope and containment proof.' },
      { step: 8, tool: 'Closure Tracking', route: '/incidents', action: 'Track eradication (presigned URL revocation) to closure', detail: 'Confirm zero further egress and finalize PIR.' },
    ],
  },
  {
    id: 'cts-3',
    code: 'SCENARIO 3',
    title: 'Critical Exploited Vulnerability (Rapid7 + GHAS + Jira + Verification)',
    severity: 'CRITICAL',
    toolsInvolved: ['Rapid7 InsightVM', 'GitHub Advanced Security', 'Jira', 'Vulnerability Management'],
    summary: 'Detect CVE-2025-21904 in Rapid7, enrich with GHAS repository/Dependabot context, prioritize by exploitability, create Jira ticket, drive engineering follow-up, verify rescan, and close.',
    steps: [
      { step: 1, tool: 'Rapid7 InsightVM', route: '/tools/rapid7', action: 'Identify critical CVE-2025-21904 (CVSS 9.8) on Partner API GW', detail: 'Run scan and confirm EXPLOITED_IN_WILD Real Risk score.' },
      { step: 2, tool: 'GitHub Advanced Security', route: '/tools/github-security', action: 'Pull repository context (GHAS-DEP-309 / package.json)', detail: 'Confirm vulnerable jsonwebtoken 8.5.1 and owner Maya Lin.' },
      { step: 3, tool: 'Vulnerability Mgmt', route: '/vulnerabilities', action: 'Prioritize as P1 Emergency Patch based on internet exposure', detail: 'Apply compensating WAF virtual patch rule.' },
      { step: 4, tool: 'Jira Service Mgmt', route: '/tools/jira', action: 'Create/verify Jira remediation ticket SEC-8841', detail: 'Confirm priority P1, assignee Maya Lin, and due date.' },
      { step: 5, tool: 'Engineering Assignment', route: '/tools/jira', action: 'Confirm Engineering team accepts hotfix sprint', detail: 'Track status IN_PROGRESS / WAITING_ENGINEERING.' },
      { step: 6, tool: 'SOC Lead Follow-Up', route: '/vulnerabilities', action: 'Log overdue engineering escalation follow-up note', detail: 'Escalate in Weekly Operational Review if overdue.' },
      { step: 7, tool: 'Rapid7 Verification', route: '/tools/rapid7', action: 'Execute verification rescan after deployment', detail: 'Independently confirm vulnerability is eradicated.' },
      { step: 8, tool: 'Vulnerability Closure', route: '/vulnerabilities', action: 'Close verified finding with rescan evidence', detail: 'Confirm Executive Dashboard vuln count decrements.' },
    ],
  },
  {
    id: 'cts-4',
    code: 'SCENARIO 4',
    title: 'Compromised Linux Production Bastion (Linux + SIEM + Network + Handover)',
    severity: 'CRITICAL',
    toolsInvolved: ['Linux Terminal', 'Sumo Logic', 'Networking Lab', 'Incident Command', 'SLA', 'Shift Handover'],
    summary: 'Investigate SSH brute-force and rogue account creation on prod-bastion-01 using real Linux commands, correlate firewall C2 port 4444 traffic, assign L2, track SLA, and update shift handover.',
    steps: [
      { step: 1, tool: 'Linux Auth Logs', route: '/tools/linux', action: 'Inspect /var/log/auth.log for SSH brute-force & useradd', detail: 'Run `grep "Failed" /var/log/auth.log` and spot svc_backdoor.' },
      { step: 2, tool: 'Sumo Logic SIEM', route: '/tools/sumo-logic', action: 'Correlate SSH & firewall logs in Sumo Logic', detail: 'Query `_sourceCategory=corp/auth/ssh` and `103.149.86.21`.' },
      { step: 3, tool: 'Linux Forensics', route: '/tools/linux', action: 'Run `ps aux`, `ss -tulpn`, `cat /etc/crontab`', detail: 'Identify `/tmp/.hidden_miner` PID 4812 and reverse shell to 185.220.101.47:4444.' },
      { step: 4, tool: 'Networking Lab', route: '/tools/networking', action: 'Verify outbound TCP/4444 C2 flow in Firewall Explorer', detail: 'Inspect fw-1 and tcp-1 cleartext shell session.' },
      { step: 5, tool: 'Incident Assignment', route: '/team', action: 'Assign compromised Linux incident to L2/L3 specialist', detail: 'Confirm live analyst workload remains balanced.' },
      { step: 6, tool: 'Response Actions', route: '/incidents', action: 'Document simulated account lock, cron removal & egress block', detail: 'Preserve volatile evidence before eradication.' },
      { step: 7, tool: 'SLA Delivery', route: '/sla', action: 'Verify P1 acknowledgement & resolution SLA compliance', detail: 'Check live countdown and MTTA/MTTR metrics.' },
      { step: 8, tool: 'Shift Handover', route: '/handovers', action: 'Update US↔India shift handover with bastion remediation status', detail: 'Ensure continuous overnight monitoring after recovery.' },
    ],
  },
  {
    id: 'cts-5',
    code: 'SCENARIO 5',
    title: 'Secure Code Failure (GHAS + SAST + DAST + Jira Closure)',
    severity: 'HIGH',
    toolsInvolved: ['GitHub Advanced Security', 'SAST', 'DAST', 'Jira'],
    summary: 'Detect SQLi & hardcoded secrets in GHAS, prioritize SAST flaws, correlate live DAST SSRF/header weaknesses, assign Jira fixes, validate security remediation, and close with evidence.',
    steps: [
      { step: 1, tool: 'GitHub Advanced Security', route: '/tools/github-security', action: 'Detect SQLi (GHAS-CODE-204) & secret leak (GHAS-SEC-101)', detail: 'Inspect vulnerable source lines in PR #198 & #412.' },
      { step: 2, tool: 'SAST Workspace', route: '/tools/sast-dast', action: 'Prioritize SAST XSS (SAST-401) & Weak Crypto (SAST-402)', detail: 'Validate CWE-79 & CWE-327 impact.' },
      { step: 3, tool: 'DAST Runtime Scan', route: '/tools/sast-dast', action: 'Identify live runtime SSRF (DAST-501) & TLS 1.1 (DAST-502)', detail: 'Confirm live webhook SSRF reaching EC2 IMDSv1.' },
      { step: 4, tool: 'Jira Service Mgmt', route: '/tools/jira', action: 'Create linked SEC-* remediation tickets for dev owners', detail: 'Assign Maya Lin, Nadia Alvarez, and Devon Brooks.' },
      { step: 5, tool: 'Developer Remediation', route: '/tools/sast-dast', action: 'Track code patch & IMDSv2/HSTS hardening', detail: 'Verify parameterized SQL & Argon2id/AES-GCM fix.' },
      { step: 6, tool: 'Security Validation', route: '/tools/sast-dast', action: 'Re-run simulated SAST/DAST validation check', detail: 'Confirm exploit vector no longer responds.' },
      { step: 7, tool: 'Verified Closure', route: '/tools/github-security', action: 'Close findings as VERIFIED_CLOSED with audit evidence', detail: 'Confirm immutable audit log entry.' },
    ],
  },
];

export async function getCrossToolScenariosState(userId: string) {
  const db = getDb();
  const { rows } = await db.query<any>('SELECT * FROM cross_tool_scenarios WHERE user_id = $1', [userId]);
  const map = Object.fromEntries(rows.map((r) => [r.scenario_id, r]));

  return CROSS_TOOL_SCENARIOS.map((sc) => {
    const saved = map[sc.id];
    const doneSteps: number[] = saved ? JSON.parse(saved.steps_completed_json || '[]') : [];
    const pct = Math.round((doneSteps.length / sc.steps.length) * 100);
    return {
      ...sc,
      completedSteps: doneSteps,
      progressPct: pct,
      status: saved?.status || (doneSteps.length === sc.steps.length ? 'COMPLETED' : 'NOT_STARTED'),
      linkedRecords: saved ? JSON.parse(saved.linked_records_json || '{}') : {},
      updatedAt: saved?.updated_at || null,
    };
  });
}

export async function completeCrossToolStep(user: AuthUser, scenarioId: string, stepNumber: number, note?: string) {
  const sc = CROSS_TOOL_SCENARIOS.find((s) => s.id === scenarioId);
  if (!sc) throw new Error('Cross-tool scenario not found');
  const db = getDb();
  const existing = await db.queryOne<any>(
    'SELECT * FROM cross_tool_scenarios WHERE user_id = $1 AND scenario_id = $2',
    [user.id, scenarioId]
  );

  const doneSteps: number[] = existing ? JSON.parse(existing.steps_completed_json || '[]') : [];
  if (!doneSteps.includes(stepNumber)) doneSteps.push(stepNumber);
  doneSteps.sort((a, b) => a - b);

  const linked = existing ? JSON.parse(existing.linked_records_json || '{}') : {};
  if (note) linked[`step_${stepNumber}`] = note;

  const score = Math.round((doneSteps.length / sc.steps.length) * 100);
  const status = doneSteps.length >= sc.steps.length ? 'COMPLETED' : 'IN_PROGRESS';
  const now = new Date().toISOString();

  if (existing) {
    await db.query(
      `UPDATE cross_tool_scenarios SET status = $1, steps_completed_json = $2, linked_records_json = $3, score = $4, completed_at = $5, updated_at = $6 WHERE id = $7`,
      [status, JSON.stringify(doneSteps), JSON.stringify(linked), score, status === 'COMPLETED' ? existing.completed_at || now : null, now, existing.id]
    );
  } else {
    await db.query(
      `INSERT INTO cross_tool_scenarios (id, user_id, scenario_id, status, steps_completed_json, linked_records_json, score, completed_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [`ctsrun-${uuidv4().slice(0, 6)}`, user.id, scenarioId, status, JSON.stringify(doneSteps), JSON.stringify(linked), score, status === 'COMPLETED' ? now : null, now]
    );
  }

  await recordAuditLog({
    user,
    action: 'CROSS_TOOL_SCENARIO_STEP',
    entityType: 'CROSS_TOOL_SCENARIO',
    recordId: `${scenarioId}:step-${stepNumber}`,
    newValue: { status, score, completedCount: doneSteps.length },
  });

  return { scenarioId, stepNumber, completedSteps: doneSteps, score, status };
}
