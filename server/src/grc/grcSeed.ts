import { DatabaseAdapter, getDb } from '../db/adapter.js';
import { isCloudflareWorkerRuntime } from '../config.js';

function daysAgo(d: number): string {
  return new Date(Date.now() - d * 86_400_000).toISOString();
}
function daysFromNow(d: number): string {
  return new Date(Date.now() + d * 86_400_000).toISOString();
}
function isoDate(offsetDays: number): string {
  return new Date(Date.now() + offsetDays * 86_400_000).toISOString().slice(0, 10);
}

export async function ensureGrcSeedData(db: DatabaseAdapter = getDb()): Promise<void> {
  if (db.driver !== 'd1' && !isCloudflareWorkerRuntime()) {
    const migrateMod = '../db/' + 'migrate.js';
    const { runMigrations } = await import(/* @vite-ignore */ migrateMod);
    await runMigrations(db);
  }

  const orgCheck = await db.queryOne<{ cnt: number }>('SELECT COUNT(*) as cnt FROM grc_organizations');
  if (orgCheck && Number(orgCheck.cnt) > 0) return;

  const now = new Date().toISOString();

  // 1. Enterprise Organization: Meridian FinTech
  await db.query(
    `INSERT OR IGNORE INTO grc_organizations (id, name, industry, description, risk_appetite_max, risk_tolerance_max, risk_capacity_max, charter_summary, created_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [
      'org-meridian',
      'Meridian FinTech',
      'Digital Financial Services & Online Banking',
      'Meridian FinTech operates a cloud-hosted online customer banking portal, payment settlement rails, AWS infrastructure, and 24x7 hybrid US/India Security Operations.',
      10,
      14,
      20,
      'Board-approved Enterprise GRC Charter establishing the Three Lines Model, delegated decision rights, risk appetite (residual <= 10), and quarterly risk & compliance oversight.',
      daysAgo(180),
    ]
  );

  // 2. Organization Hierarchy (Three Lines Model)
  const orgNodes = [
    { id: 'org-n1', parent: null, title: 'Board of Directors (Risk & Audit Committee)', owner: 'Evelyn Mercer (Board Chair)', line: 'BOARD', rights: 'Approves enterprise risk appetite, GRC charter, audit charter, and residual risks > 14.', resp: 'Independent fiduciary oversight of enterprise strategy, risk posture, and regulatory compliance.', ord: 1 },
    { id: 'org-n2', parent: 'org-n1', title: 'Chief Executive Officer (CEO)', owner: 'Jonathan Pierce', line: 'EXECUTIVE', rights: 'Delegates executive accountability, approves corporate objectives and security investment.', resp: 'Aligns business growth objectives with acceptable risk thresholds and regulatory commitments.', ord: 2 },
    { id: 'org-n3', parent: 'org-n2', title: 'CISO / CIO / CRO (Executive Risk Leadership)', owner: 'Catherine Brooks (CISO) & Priya Menon (CRO)', line: 'LINE_2', rights: 'Approves security policies, risk treatments, temporary exceptions (<= 90d), and compliance roadmap.', resp: 'Establishes GRC governance, risk standards, security architecture, and compliance monitoring.', ord: 3 },
    { id: 'org-n4', parent: 'org-n3', title: 'IT & Security Operations Leadership (SOC Lead)', owner: 'Marcus Vance (SOC Operations Lead)', line: 'LINE_1', rights: 'Directs 24x7 US/India SOC operations, P1 incident containment, SLA escalation, and control operations.', resp: 'Operates detective/preventive security controls, triages incidents, and feeds live telemetry into GRC.', ord: 4 },
    { id: 'org-n5', parent: 'org-n3', title: 'GRC, Compliance & Privacy Office', owner: 'Ananya Iyer & Legal/DPO Team', line: 'LINE_2', rights: 'Validates evidence completeness, performs risk assessments, manages frameworks & vendor due diligence.', resp: 'Maintains enterprise risk register, framework mappings, policy lifecycle, and management reporting.', ord: 5 },
    { id: 'org-n6', parent: 'org-n4', title: 'Engineering, Cloud Ops, Finance, HR & Procurement', owner: 'Devon Brooks, Maya Lin, Nadia Alvarez', line: 'LINE_1', rights: 'Executes day-to-day system changes, vulnerability patches, IAM hardening, and vendor onboarding.', resp: 'Primary risk and control owners implementing preventive controls and remediating audit findings.', ord: 6 },
    { id: 'org-n7', parent: 'org-n1', title: 'Internal Audit (Independent 3rd Line)', owner: 'Rajesh Verma (VP Internal Audit)', line: 'LINE_3', rights: 'Unrestricted access to all systems, logs, personnel, and evidence; reports directly to Board Audit Committee.', resp: 'Provides objective, independent assurance on control design, operating effectiveness, and governance.', ord: 7 },
  ];
  for (const n of orgNodes) {
    await db.query(
      `INSERT OR IGNORE INTO grc_org_nodes (id, org_id, parent_id, title, owner_name, line_of_defense, decision_rights, responsibilities, sort_order)
       VALUES ($1,'org-meridian',$2,$3,$4,$5,$6,$7,$8)`,
      [n.id, n.parent, n.title, n.owner, n.line, n.rights, n.resp, n.ord]
    );
  }

  // 3. Business Objectives & Processes
  const objectives = [
    { id: 'obj-1', code: 'OBJ-01', title: 'Deliver 99.95% Available & Trusted Online Banking Portal', desc: 'Grow digital retail & merchant onboarding with zero unauthorized customer data exposure.', sponsor: 'Jonathan Pierce (CEO)', kpi: 'Portal uptime >= 99.95%, Zero PII breaches', status: 'AT_RISK' },
    { id: 'obj-2', code: 'OBJ-02', title: 'Maintain Uninterrupted Payment Settlement & PCI Compliance', desc: 'Process $450M+ annual merchant settlements with PCI DSS 4.0.1 and SOC 2 Type II assurance.', sponsor: 'Nadia Alvarez (VP Payments)', kpi: 'RTO <= 2h, PCI DSS 4.0.1 pass', status: 'ON_TRACK' },
    { id: 'obj-3', code: 'OBJ-03', title: 'Operate Resilient & Least-Privilege AWS Cloud Platform', desc: 'Enforce Zero Trust IAM, automated CSPM guardrails, and rapid CVE remediation across AWS.', sponsor: 'Devon Brooks (Cloud VP)', kpi: 'Cloud Posture >= 85/100, Zero public S3', status: 'AT_RISK' },
    { id: 'obj-4', code: 'OBJ-04', title: 'Govern Third-Party SaaS & Regulatory Privacy Obligations', desc: 'Ensure 100% critical vendor due diligence and GDPR/financial data protection compliance.', sponsor: 'Catherine Brooks (CISO)', kpi: '100% critical vendors assessed annually', status: 'ON_TRACK' },
  ];
  for (const o of objectives) {
    await db.query(
      `INSERT OR IGNORE INTO grc_business_objectives (id, org_id, code, title, description, executive_sponsor, target_kpi, status)
       VALUES ($1,'org-meridian',$2,$3,$4,$5,$6,$7)`,
      [o.id, o.code, o.title, o.desc, o.sponsor, o.kpi, o.status]
    );
  }

  const processes = [
    { id: 'proc-portal', obj: 'obj-1', code: 'BP-01', name: 'Customer-Facing Online Banking Portal', dept: 'Digital Banking', owner: 'Maya Lin', crit: 'CRITICAL', rto: 2, rpo: 1, deps: ['AWS Production Account', 'Partner API Gateway', 'Customer Database', 'Okta SSO', 'Auth Token Service'], regs: ['SOC 2', 'ISO 27001', 'GDPR', 'PCI DSS 4.0.1'], desc: 'Primary web & API portal enabling customers and merchants to view balances, initiate transfers, and manage accounts.' },
    { id: 'proc-payments', obj: 'obj-2', code: 'BP-02', name: 'Core Payment Settlement & Ledger Export', dept: 'Core Payments', owner: 'Nadia Alvarez', crit: 'CRITICAL', rto: 2, rpo: 0, deps: ['EC2 Payment Gateway', 'S3 Ledger Exports', 'Stripe Payment Rails', 'Snowflake Analytics'], regs: ['PCI DSS 4.0.1', 'SOC 2', 'ISO 27001'], desc: 'Processes real-time card/ACH settlements and generates encrypted merchant reconciliation ledgers.' },
    { id: 'proc-cloud-iam', obj: 'obj-3', code: 'BP-03', name: 'AWS Cloud Infrastructure & Identity Operations', dept: 'Cloud Platform', owner: 'Devon Brooks', crit: 'CRITICAL', rto: 4, rpo: 1, deps: ['AWS IAM & Root Account', 'CloudTrail & GuardDuty', 'Wiz CSPM', 'GitHub CI/CD'], regs: ['ISO 27001', 'NIST CSF 2.0', 'CIS AWS v8'], desc: 'Provisions and governs AWS production accounts, IAM identities, encryption keys, and network segmentation.' },
    { id: 'proc-soc', obj: 'obj-3', code: 'BP-04', name: '24x7 Security Monitoring & Incident Response', dept: 'Cybersecurity (SOC)', owner: 'Marcus Vance', crit: 'HIGH', rto: 1, rpo: 1, deps: ['Sumo Logic SIEM', 'Netskope SSE/DLP', 'Rapid7 InsightVM', 'Jira Service Management'], regs: ['ISO 27001', 'SOC 2', 'NIST CSF 2.0', 'GDPR'], desc: 'Continuous threat detection, US/India shift operations, vulnerability triage, and incident containment.' },
    { id: 'proc-vendor', obj: 'obj-4', code: 'BP-05', name: 'Third-Party SaaS Procurement & Data Processing', dept: 'Procurement & Legal', owner: 'Catherine Brooks', crit: 'HIGH', rto: 24, rpo: 24, deps: ['Vendor Risk Register', 'Netskope Shadow IT Discovery', 'Legal DPA Templates'], regs: ['GDPR', 'SOC 2', 'ISO 27001', 'COBIT 2019'], desc: 'Evaluates security posture, DPAs, SOC 2 reports, and subprocessor risk for all SaaS and cloud suppliers.' },
  ];
  for (const p of processes) {
    await db.query(
      `INSERT OR IGNORE INTO grc_business_processes (id, org_id, objective_id, code, name, department, process_owner, criticality, rto_hours, rpo_hours, dependencies_json, regulatory_scope_json, description)
       VALUES ($1,'org-meridian',$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [p.id, p.obj, p.code, p.name, p.dept, p.owner, p.crit, p.rto, p.rpo, JSON.stringify(p.deps), JSON.stringify(p.regs), p.desc]
    );
  }

  // 4. Governance Committees, RACI, Decisions, Calendar & Minutes
  const committees = [
    { id: 'com-board-risk', name: 'Board Risk & Audit Committee', chair: 'Evelyn Mercer', cadence: 'QUARTERLY', charter: 'Approves enterprise risk appetite, oversees independent internal/external audits, and reviews critical risks above tolerance.', members: ['Evelyn Mercer (Chair)', 'Jonathan Pierce (CEO)', 'Catherine Brooks (CISO)', 'Rajesh Verma (VP Audit)'], next: isoDate(18) },
    { id: 'com-sec-steer', name: 'Information Security Steering Committee (ISSC)', chair: 'Catherine Brooks (CISO)', cadence: 'MONTHLY', charter: 'Approves security policies, tracks GRC KPIs, reviews SOC P1 incidents, resolves cross-functional remediation blockers.', members: ['Catherine Brooks (CISO)', 'Marcus Vance (SOC Lead)', 'Devon Brooks (Cloud VP)', 'Maya Lin (AppSec)', 'Nadia Alvarez (Payments)'], next: isoDate(9) },
    { id: 'com-cab', name: 'Change Advisory & Exception Board (CAB)', chair: 'Devon Brooks', cadence: 'BIWEEKLY', charter: 'Reviews production change risk, evaluates temporary policy exceptions with compensating controls, and enforces rollback criteria.', members: ['Devon Brooks', 'Marcus Vance', 'Ananya Iyer', 'Samuel Okafor'], next: isoDate(4) },
  ];
  for (const c of committees) {
    await db.query(
      `INSERT OR IGNORE INTO grc_committees (id, name, chair_name, cadence, charter, members_json, next_meeting_date, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,'ACTIVE')`,
      [c.id, c.name, c.chair, c.cadence, c.charter, JSON.stringify(c.members), c.next]
    );
  }

  const raciRows = [
    { id: 'raci-1', act: 'Enterprise Information Security Policy Approval', dom: 'Governance & Policy', r: 'GRC Lead', a: 'CISO', c: 'Legal, IT Ops, SOC Lead', i: 'All Employees' },
    { id: 'raci-2', act: 'AWS IAM Least-Privilege & Key Rotation', dom: 'Access & Cloud Controls', r: 'Cloud Engineering', a: 'VP Cloud Platform', c: 'SOC Lead, GRC', i: 'Internal Audit' },
    { id: 'raci-3', act: 'P1 Security Incident Containment & Risk Update', dom: 'Incident & Risk Mgmt', r: 'SOC Lead / IR Lead', a: 'CISO', c: 'Legal/DPO, Engineering', i: 'Board Audit Committee' },
    { id: 'raci-4', act: 'Critical Vulnerability Patching (CVSS >= 9.0)', dom: 'Vulnerability Mgmt', r: 'App Engineering', a: 'VP Engineering', c: 'SOC L2/L3, GRC', i: 'CISO' },
    { id: 'raci-5', act: 'Independent Control Testing & Audit Findings', dom: 'Internal Audit (Line 3)', r: 'Internal Audit', a: 'Board Audit Committee', c: 'Control Owners, GRC', i: 'Executive Leadership' },
    { id: 'raci-6', act: 'Critical Vendor Due Diligence & DPA Sign-off', dom: 'Third-Party Risk', r: 'GRC / Procurement', a: 'Business Owner & CISO', c: 'Legal, Privacy/DPO', i: 'Finance' },
    { id: 'raci-7', act: 'Risk Acceptance Above Appetite (Residual > 10)', dom: 'Enterprise Risk Mgmt', r: 'Risk Owner', a: 'Board Risk Committee / CEO', c: 'CRO, CISO', i: 'Internal Audit' },
    { id: 'raci-8', act: 'GDPR 72-Hour Data Breach Regulatory Filing', dom: 'Privacy & Compliance', r: 'DPO / Legal', a: 'General Counsel & CEO', c: 'CISO, SOC Lead', i: 'Board of Directors' },
  ];
  for (const r of raciRows) {
    await db.query(
      `INSERT OR IGNORE INTO grc_raci_matrix (id, activity, domain, responsible, accountable, consulted, informed, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [r.id, r.act, r.dom, r.r, r.a, r.c, r.i, daysAgo(12)]
    );
  }

  const decisions = [
    { id: 'dec-1', code: 'DEC-2026-01', com: 'com-sec-steer', title: 'Mandate GitHub OIDC & Deprecate Static AWS IAM Keys by Q2', type: 'STRATEGIC', rationale: 'Triggered by SOC P1 incident INC-2026-101 and Audit Finding AUD-F01 exposing long-lived static CI keys.', by: 'Catherine Brooks (CISO)', etype: 'RISK', eid: 'rsk-1', st: 'APPROVED', ddate: isoDate(-14), rdate: isoDate(45) },
    { id: 'dec-2', code: 'DEC-2026-02', com: 'com-cab', title: 'Temporary 30-Day Exception for Legacy TLS 1.1 Partner Callback', type: 'EXCEPTION', rationale: 'Requires AWS WAF IP allowlist and daily Sumo Logic monitoring while partner migrates to TLS 1.3.', by: 'Devon Brooks & CISO', etype: 'EXCEPTION', eid: 'exc-1', st: 'APPROVED', ddate: isoDate(-10), rdate: isoDate(20) },
    { id: 'dec-3', code: 'DEC-2026-03', com: 'com-board-risk', title: 'Approve Enterprise Risk Appetite Threshold (Residual Score <= 10)', type: 'RISK_ACCEPTANCE', rationale: 'Formalizes 5x5 risk matrix appetite; any residual score >= 12 requires documented treatment or Board approval.', by: 'Evelyn Mercer (Board Chair)', etype: 'ORGANIZATION', eid: 'org-meridian', st: 'APPROVED', ddate: isoDate(-30), rdate: isoDate(335) },
    { id: 'dec-4', code: 'DEC-2026-04', com: 'com-sec-steer', title: 'Approve Updated Cloud Security Policy v2.1 (S3 Public Access Block)', type: 'POLICY_APPROVAL', rationale: 'Enforces AWS Organizations SCP blocking public S3 ACLs across all production accounts.', by: 'Catherine Brooks (CISO)', etype: 'POLICY', eid: 'pol-12', st: 'PENDING', ddate: isoDate(-2), rdate: isoDate(7) },
  ];
  for (const d of decisions) {
    await db.query(
      `INSERT OR IGNORE INTO grc_management_decisions (id, decision_code, committee_id, title, decision_type, rationale, decided_by, linked_entity_type, linked_entity_id, status, decision_date, review_due_date)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [d.id, d.code, d.com, d.title, d.type, d.rationale, d.by, d.etype, d.eid, d.st, d.ddate, d.rdate]
    );
  }

  const meetings = [
    { id: 'mtg-1', com: 'com-sec-steer', title: 'Monthly ISSC — AWS IAM Compromise & Compliance Posture Review', date: isoDate(-7), status: 'COMPLETED', min: 'Reviewed INC-2026-101 root cause, approved OIDC IAM migration budget, escalated overdue Partner API CVE-2025-21904.', acts: [{ owner: 'Devon Brooks', action: 'Deploy AWS SCP blocking static IAM key creation', due: isoDate(10), status: 'IN_PROGRESS' }, { owner: 'Maya Lin', action: 'Close CVE-2025-21904 & attach Rapid7 verification scan', due: isoDate(3), status: 'OPEN' }] },
    { id: 'mtg-2', com: 'com-board-risk', title: 'Q4 Board Risk & Audit Committee Briefing', date: isoDate(18), status: 'SCHEDULED', min: 'Agenda: Enterprise Risk Heatmap, SOC 2 Type II readiness, PCI DSS 4.0.1 gap closure, and vendor risk tiering.', acts: [{ owner: 'Catherine Brooks', action: 'Deliver Q4 GRC Executive Pack & KRI trend report', due: isoDate(14), status: 'OPEN' }] },
    { id: 'mtg-3', com: 'com-cab', title: 'CAB Policy Exception & Quarterly Access Review Sign-Off', date: isoDate(-3), status: 'OVERDUE', min: 'Pending final quarterly privileged access certification sign-off from Payments and Identity teams.', acts: [{ owner: 'Ananya Iyer', action: 'Collect remaining 2 manager access review sign-offs', due: isoDate(-1), status: 'OVERDUE' }] },
  ];
  for (const m of meetings) {
    await db.query(
      `INSERT OR IGNORE INTO grc_governance_meetings (id, committee_id, meeting_title, meeting_date, status, minutes_summary, action_items_json)
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [m.id, m.com, m.title, m.date, m.status, m.min, JSON.stringify(m.acts)]
    );
  }

  // 5. Extend ALL 8 existing SOC assets with GRC Business Context (Zero duplication!)
  const assetContexts = [
    { aid: 'ast-aws-iam', bo: 'Devon Brooks', to: 'Arjun Mehta', pid: 'proc-cloud-iam', dc: 'RESTRICTED', c: 5, i: 5, a: 5, rto: 1, rpo: 0, geo: 'US-East (Virginia)', vid: 'vnd-aws', regs: ['ISO 27001', 'SOC 2', 'PCI DSS 4.0.1', 'NIST CSF 2.0'] },
    { aid: 'ast-s3-ledger', bo: 'Nadia Alvarez', to: 'Devon Brooks', pid: 'proc-payments', dc: 'RESTRICTED', c: 5, i: 5, a: 4, rto: 2, rpo: 0, geo: 'US-East (Virginia)', vid: 'vnd-aws', regs: ['PCI DSS 4.0.1', 'GDPR', 'SOC 2', 'ISO 27001'] },
    { aid: 'ast-ec2-pay', bo: 'Nadia Alvarez', to: 'Devon Brooks', pid: 'proc-payments', dc: 'RESTRICTED', c: 5, i: 5, a: 5, rto: 2, rpo: 1, geo: 'US-East (Virginia)', vid: 'vnd-aws', regs: ['PCI DSS 4.0.1', 'SOC 2', 'ISO 27001'] },
    { aid: 'ast-end-fin09', bo: 'Rachel Kim', to: 'Vikram Rao', pid: 'proc-payments', dc: 'CONFIDENTIAL', c: 4, i: 4, a: 3, rto: 8, rpo: 4, geo: 'New York HQ (US)', vid: 'vnd-okta', regs: ['SOC 2', 'ISO 27001'] },
    { aid: 'ast-end-eng14', bo: 'Samuel Okafor', to: 'Priya Nair', pid: 'proc-portal', dc: 'CONFIDENTIAL', c: 4, i: 4, a: 3, rto: 8, rpo: 4, geo: 'San Francisco (US)', vid: 'vnd-netskope', regs: ['ISO 27001', 'SOC 2'] },
    { aid: 'ast-app-portal', bo: 'Maya Lin', to: 'Maya Lin', pid: 'proc-portal', dc: 'RESTRICTED', c: 5, i: 5, a: 5, rto: 2, rpo: 1, geo: 'US-East + CloudFront Global', vid: 'vnd-aws', regs: ['PCI DSS 4.0.1', 'GDPR', 'SOC 2', 'ISO 27001'] },
    { aid: 'ast-repo-auth', bo: 'Maya Lin', to: 'Maya Lin', pid: 'proc-portal', dc: 'CONFIDENTIAL', c: 5, i: 5, a: 4, rto: 4, rpo: 1, geo: 'GitHub Enterprise Cloud (US)', vid: 'vnd-github', regs: ['SOC 2', 'ISO 27001', 'NIST 800-53'] },
    { aid: 'ast-aws-root', bo: 'Catherine Brooks', to: 'Devon Brooks', pid: 'proc-cloud-iam', dc: 'RESTRICTED', c: 5, i: 5, a: 5, rto: 1, rpo: 0, geo: 'AWS Global Control Plane', vid: 'vnd-aws', regs: ['ISO 27001', 'SOC 2', 'PCI DSS 4.0.1', 'CIS AWS v8'] },
  ];
  for (const a of assetContexts) {
    await db.query(
      `INSERT OR IGNORE INTO grc_asset_context (asset_id, business_owner, technical_owner, business_process_id, data_classification, confidentiality_rating, integrity_rating, availability_rating, rto_hours, rpo_hours, geographic_location, vendor_id, regulatory_applicability_json, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
      [a.aid, a.bo, a.to, a.pid, a.dc, a.c, a.i, a.a, a.rto, a.rpo, a.geo, a.vid, JSON.stringify(a.regs), now]
    );
  }

  // 6. Enterprise Threats & Rich Risks (extending existing rsk-1..rsk-3 + adding rsk-4..rsk-6)
  const threats = [
    { id: 'thr-1', code: 'THR-01', name: 'Compromised Privileged / IAM Administrator Account', cat: 'CLOUD', mitre: 'T1078.004 / T1098', desc: 'Adversary obtains static AWS keys or phished admin credentials to escalate privileges across production accounts.', lik: 4 },
    { id: 'thr-2', code: 'THR-02', name: 'Unauthenticated Web/API Exploit & SSRF Credential Theft', cat: 'CYBER', mitre: 'T1190 / T1552.005', desc: 'Exploitation of critical JWT auth bypass or SSRF to reach EC2 IMDSv1 credentials and customer APIs.', lik: 4 },
    { id: 'thr-3', code: 'THR-03', name: 'Cloud Storage Misconfiguration & Bulk Data Exfiltration', cat: 'CLOUD', mitre: 'T1530 / T1567.002', desc: 'Public S3 bucket ACL drift or compromised service account uploading encrypted customer ledgers to external cloud storage.', lik: 4 },
    { id: 'thr-4', code: 'THR-04', name: 'Ransomware Lateral Movement Across Finance Endpoints', cat: 'CYBER', mitre: 'T1486 / T1021.002', desc: 'Malicious payload executed on corporate workstation spreading via SMB to disrupt treasury & settlement operations.', lik: 3 },
    { id: 'thr-5', code: 'THR-05', name: 'Third-Party SaaS / Subprocessor Breach or Unsanctioned Shadow IT', cat: 'THIRD_PARTY', mitre: 'T1199 / T1567', desc: 'Security failure at a critical SaaS vendor or employee uploading restricted data to unsanctioned personal cloud apps.', lik: 3 },
    { id: 'thr-6', code: 'THR-06', name: 'Regulatory Non-Compliance & Incomplete Audit Evidence', cat: 'COMPLIANCE', mitre: 'N/A (Governance)', desc: 'Failure to maintain continuous control testing, GDPR 72h breach readiness, or PCI DSS 4.0.1 evidence leading to fines.', lik: 3 },
  ];
  for (const t of threats) {
    await db.query(
      `INSERT OR IGNORE INTO grc_threats (id, code, name, category, mitre_mapping, description, typical_likelihood)
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [t.id, t.code, t.name, t.cat, t.mitre, t.desc, t.lik]
    );
  }

  // Add additional enterprise risks into existing `risk_register` so SOC & GRC share ONE unified Risk Register
  const extraRisks = [
    { id: 'rsk-4', code: 'RSK-004', title: 'Unauthorized Access to Customer Information in Online Banking Portal', cat: 'Identity & Access', sev: 'CRITICAL', lik: 'HIGH', imp: 'CRITICAL', owner: 'Maya Lin', plan: 'Enforce phishing-resistant MFA, eliminate excessive IAM permissions, patch JWT verification bypass, and enforce quarterly access reviews.', status: 'MITIGATING', target: isoDate(14) },
    { id: 'rsk-5', code: 'RSK-005', title: 'Third-Party Cloud & Unsanctioned SaaS Customer Data Leakage', cat: 'Third-Party & Privacy', sev: 'HIGH', lik: 'MEDIUM', imp: 'CRITICAL', owner: 'Catherine Brooks', plan: 'Enforce Netskope inline DLP blocking for personal cloud storage, complete annual SOC 2 reviews, and tighten DPA breach SLAs.', status: 'OPEN', target: isoDate(25) },
    { id: 'rsk-6', code: 'RSK-006', title: 'Prolonged Payment Settlement Outage Due to Ransomware or Regional Failover Failure', cat: 'Resilience & BCM', sev: 'HIGH', lik: 'MEDIUM', imp: 'HIGH', owner: 'Nadia Alvarez', plan: 'Maintain immutable off-site backups (RPO <= 1h), segment SMB lateral paths, and execute semi-annual DR failover drills.', status: 'MITIGATING', target: isoDate(35) },
  ];
  for (const r of extraRisks) {
    await db.query(
      `INSERT OR IGNORE INTO risk_register (id, risk_code, title, category, severity, likelihood, impact, owner, mitigation_plan, status, target_date, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [r.id, r.code, r.title, r.cat, r.sev, r.lik, r.imp, r.owner, r.plan, r.status, r.target, now]
    );
  }

  const riskDetails = [
    {
      rid: 'rsk-1', pid: 'proc-cloud-iam',
      desc: 'Static, long-lived AWS IAM access keys with excessive administrative permissions remain active in production CI/CD pipelines.',
      cause: 'Excessive IAM permissions and hardcoded AWS static access keys in deployment scripts without GitHub OIDC federation.',
      event: 'Compromised CI/CD credentials are used to attach AdministratorAccess and create backdoor IAM keys (observed in INC-2026-101).',
      conseq: 'Full production AWS account takeover, confidentiality breach of payment systems, and regulatory enforcement action.',
      threats: ['thr-1'], assets: ['ast-aws-iam', 'ast-aws-root', 'ast-repo-auth'], vulns: ['vln-1'], incs: ['inc-101'],
      l: 5, i: 5, eff: 35, rl: 4, ri: 4, strat: 'MITIGATE', app: 'ESCALATED', by: 'Catherine Brooks (CISO)', rev: isoDate(7),
    },
    {
      rid: 'rsk-2', pid: 'proc-payments',
      desc: 'Production S3 ledger bucket policy drift exposes encrypted merchant settlement archives to unintended internet read access.',
      cause: 'Missing AWS Organizations SCP enforcing S3 Block Public Access and manual Terraform bucket policy edits.',
      event: 'Public bucket policy allows unauthorized discovery/exfiltration of merchant settlement data.',
      conseq: 'PCI DSS & GDPR reportable breach, contractual penalties from merchant banks, and severe reputational harm.',
      threats: ['thr-3'], assets: ['ast-s3-ledger', 'ast-ec2-pay'], vulns: ['vln-3'], incs: ['inc-104'],
      l: 4, i: 5, eff: 45, rl: 3, ri: 4, strat: 'MITIGATE', app: 'APPROVED', by: 'Catherine Brooks (CISO)', rev: isoDate(12),
    },
    {
      rid: 'rsk-3', pid: 'proc-portal',
      desc: 'Critical authentication bypass CVE-2025-21904 and runtime SSRF remain open past SLA on the internet-facing Partner API Gateway.',
      cause: 'Delayed dependency upgrade of jsonwebtoken < 9.0.0 and missing egress SSRF allowlist on webhook preview endpoint.',
      event: 'External attacker bypasses JWT validation or extracts EC2 IMDSv1 role credentials via SSRF.',
      conseq: 'Unauthorized account takeover, fraudulent payment initiation, and SOC 2 / PCI DSS audit failure.',
      threats: ['thr-2'], assets: ['ast-app-portal', 'ast-ec2-pay'], vulns: ['vln-1', 'vln-2'], incs: ['inc-101'],
      l: 5, i: 4, eff: 30, rl: 4, ri: 4, strat: 'MITIGATE', app: 'ESCALATED', by: 'Marcus Vance (SOC Lead)', rev: isoDate(5),
    },
    {
      rid: 'rsk-4', pid: 'proc-portal',
      desc: 'Unauthorized access to sensitive customer financial profiles and PII in the Meridian FinTech online banking portal.',
      cause: 'Excessive IAM permissions, incomplete quarterly privileged access recertification, and legacy session token handling.',
      event: 'Compromised administrator or customer session accesses bulk customer records without step-up verification.',
      conseq: 'Confidentiality breach, GDPR 72-hour regulatory exposure, class-action liability, and customer churn.',
      threats: ['thr-1', 'thr-2'], assets: ['ast-app-portal', 'ast-s3-ledger', 'ast-aws-iam'], vulns: ['vln-1'], incs: ['inc-101', 'inc-104'],
      l: 4, i: 5, eff: 50, rl: 2, ri: 5, strat: 'MITIGATE', app: 'APPROVED', by: 'Catherine Brooks (CISO)', rev: isoDate(15),
    },
    {
      rid: 'rsk-5', pid: 'proc-vendor',
      desc: 'Sensitive financial data exfiltrated via unsanctioned personal cloud apps (Mega.nz, personal Drive) or breached SaaS subprocessor.',
      cause: 'Permissive SaaS egress rules and overdue annual SOC 2 / DPA reviews for secondary analytics vendors.',
      event: '4.8 GB encrypted ledger archive uploaded to unsanctioned cloud storage (Netskope NSK-8801 / INC-2026-104).',
      conseq: 'Loss of customer PII, breach of merchant confidentiality agreements, and regulatory fines.',
      threats: ['thr-3', 'thr-5'], assets: ['ast-end-eng14', 'ast-s3-ledger'], vulns: [], incs: ['inc-104'],
      l: 4, i: 4, eff: 55, rl: 2, ri: 4, strat: 'MITIGATE', app: 'PENDING_APPROVAL', by: null, rev: isoDate(20),
    },
    {
      rid: 'rsk-6', pid: 'proc-payments',
      desc: 'Ransomware disruption or AWS regional outage halts core payment settlement beyond the 2-hour RTO commitment.',
      cause: 'Unsegmented SMB paths from corporate finance endpoints and unvalidated multi-region database failover runbooks.',
      event: 'Finance workstation ransomware (INC-2026-102) encrypts shared treasury workpapers and attempts lateral movement.',
      conseq: 'Financial loss of $185,000/hour downtime, SLA credits to banking partners, and regulatory scrutiny.',
      threats: ['thr-4'], assets: ['ast-end-fin09', 'ast-ec2-pay'], vulns: ['vln-2'], incs: ['inc-102'],
      l: 3, i: 5, eff: 60, rl: 2, ri: 4, strat: 'MITIGATE', app: 'APPROVED', by: 'Evelyn Mercer (Board Chair)', rev: isoDate(30),
    },
  ];
  for (const rd of riskDetails) {
    await db.query(
      `INSERT OR IGNORE INTO grc_risk_details (
         risk_id, business_process_id, description, risk_cause, risk_event, business_consequence,
         threat_ids_json, asset_ids_json, vuln_ids_json, incident_ids_json,
         likelihood_score, impact_score, inherent_score, control_effectiveness_pct,
         residual_likelihood, residual_impact, residual_score, appetite_threshold,
         treatment_strategy, approval_status, approved_by, review_date, updated_at
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,10,$18,$19,$20,$21,$22)`,
      [
        rd.rid, rd.pid, rd.desc, rd.cause, rd.event, rd.conseq,
        JSON.stringify(rd.threats), JSON.stringify(rd.assets), JSON.stringify(rd.vulns), JSON.stringify(rd.incs),
        rd.l, rd.i, rd.l * rd.i, rd.eff, rd.rl, rd.ri, rd.rl * rd.ri, rd.strat, rd.app, rd.by, rd.rev, now,
      ]
    );
  }

  // 7. All 14 Enterprise Policy Categories
  const policies = [
    { id: 'pol-01', code: 'POL-001', title: 'Enterprise Information Security Policy', cat: 'Information Security Policy', ver: '3.0', owner: 'Catherine Brooks', app: 'Jonathan Pierce (CEO)', st: 'PUBLISHED', rev: isoDate(180), sum: 'Master governance charter defining security accountability, Three Lines Model, and compliance mandate.' },
    { id: 'pol-02', code: 'POL-002', title: 'Access Control & Least Privilege Policy', cat: 'Access Control Policy', ver: '2.4', owner: 'Devon Brooks', app: 'Catherine Brooks', st: 'PUBLISHED', rev: isoDate(120), sum: 'Mandates RBAC, least privilege, JIT elevation, MFA on all privileged access, and quarterly access reviews.' },
    { id: 'pol-03', code: 'POL-003', title: 'Authentication & Password Standard Policy', cat: 'Password Policy', ver: '2.1', owner: 'Maya Lin', app: 'Catherine Brooks', st: 'PUBLISHED', rev: isoDate(90), sum: 'Enforces phishing-resistant FIDO2/MFA, >=14-character passphrases, and breached-password screening.' },
    { id: 'pol-04', code: 'POL-004', title: 'Acceptable Use Policy (AUP)', cat: 'Acceptable Use Policy', ver: '2.0', owner: 'HR & Legal', app: 'Catherine Brooks', st: 'PUBLISHED', rev: isoDate(210), sum: 'Defines permissible use of Meridian FinTech laptops, SaaS apps, AI tools, and prohibits unsanctioned personal cloud uploads.' },
    { id: 'pol-05', code: 'POL-005', title: 'Data Classification & Handling Policy', cat: 'Data Classification Policy', ver: '2.2', owner: 'DPO / Privacy Office', app: 'Catherine Brooks', st: 'PUBLISHED', rev: isoDate(150), sum: 'Classifies enterprise data into Restricted, Confidential, Internal, and Public with mandatory DLP & encryption rules.' },
    { id: 'pol-06', code: 'POL-006', title: 'Security Incident Response Policy', cat: 'Incident Response Policy', ver: '3.1', owner: 'Marcus Vance', app: 'Catherine Brooks', st: 'PUBLISHED', rev: isoDate(60), sum: 'Establishes NIST 800-61 IR lifecycle, P1 15-min MTTA SLA, forensic preservation, and 72-hour breach escalation.' },
    { id: 'pol-07', code: 'POL-007', title: 'Vulnerability & Patch Management Policy', cat: 'Vulnerability Management Policy', ver: '2.5', owner: 'Ananya Iyer', app: 'Catherine Brooks', st: 'PUBLISHED', rev: isoDate(45), sum: 'Requires Critical CVEs (CVSS >= 9.0) remediated within 7 days, High within 30 days, with verification rescans.' },
    { id: 'pol-08', code: 'POL-008', title: 'Production Change Management Policy', cat: 'Change Management Policy', ver: '2.0', owner: 'Devon Brooks', app: 'CIO', st: 'PUBLISHED', rev: isoDate(110), sum: 'Requires peer PR review, SAST/secret scanning, CAB approval for high-risk production changes, and tested rollback plans.' },
    { id: 'pol-09', code: 'POL-009', title: 'Enterprise Backup & Recovery Policy', cat: 'Backup Policy', ver: '1.9', owner: 'Devon Brooks', app: 'CIO', st: 'IN_REVIEW', rev: isoDate(10), sum: 'Mandates immutable encrypted daily/hourly backups, cross-region replication, and quarterly restore testing.' },
    { id: 'pol-10', code: 'POL-010', title: 'Business Continuity & Disaster Recovery Policy', cat: 'Business Continuity Policy', ver: '2.0', owner: 'Nadia Alvarez', app: 'Jonathan Pierce (CEO)', st: 'PUBLISHED', rev: isoDate(75), sum: 'Establishes annual BIA reviews, Tier-1 RTO <= 2h / RPO <= 1h targets, and semi-annual DR failover exercises.' },
    { id: 'pol-11', code: 'POL-011', title: 'Third-Party & Vendor Risk Management Policy', cat: 'Third-Party Risk Policy', ver: '2.3', owner: 'Procurement & GRC', app: 'Catherine Brooks', st: 'PUBLISHED', rev: isoDate(50), sum: 'Requires security due diligence, DPA execution, and annual SOC 2/ISO 27001 verification before onboarding Critical/High vendors.' },
    { id: 'pol-12', code: 'POL-012', title: 'AWS Cloud Security & Guardrails Policy', cat: 'Cloud Security Policy', ver: '2.1', owner: 'Devon Brooks', app: 'Catherine Brooks', st: 'IN_REVIEW', rev: isoDate(15), sum: 'Prohibits public S3 buckets, mandates IMDSv2, KMS key rotation, CloudTrail multi-region logging, and OIDC over static keys.' },
    { id: 'pol-13', code: 'POL-013', title: 'Cryptographic & Key Management Policy', cat: 'Encryption Policy', ver: '2.0', owner: 'Maya Lin', app: 'Catherine Brooks', st: 'PUBLISHED', rev: isoDate(140), sum: 'Mandates TLS 1.2+/1.3 in transit, AES-256-GCM at rest via AWS KMS, and bans MD5/SHA1/AES-ECB.' },
    { id: 'pol-14', code: 'POL-014', title: 'Data Retention & Secure Disposal Policy', cat: 'Data Retention Policy', ver: '1.8', owner: 'Legal & Privacy Office', app: 'General Counsel', st: 'EXPIRED', rev: isoDate(-12), sum: 'Defines statutory 7-year financial ledger retention, GDPR minimization schedules, and cryptographic erasure.' },
  ];
  for (const p of policies) {
    await db.query(
      `INSERT OR IGNORE INTO grc_policies (id, policy_code, title, category, version, summary, policy_body, owner_name, approver_name, status, review_frequency_days, effective_date, next_review_date, acknowledgement_required, revision_history_json, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,365,$11,$12,1,$13,$14)`,
      [
        p.id, p.code, p.title, p.cat, p.ver, p.sum,
        `${p.title} (v${p.ver})\n\n1. Purpose: ${p.sum}\n2. Scope: Applies to all Meridian FinTech employees, contractors, AWS production accounts, and third-party processors.\n3. Enforcement: Non-compliance requires a formal CAB exception with compensating controls and CISO sign-off.\n4. Verification: Audited continuously via SOC telemetry and quarterly Internal Audit sampling.`,
        p.owner, p.app, p.st, isoDate(-200), p.rev,
        JSON.stringify([{ version: p.ver, date: isoDate(-60), author: p.owner, note: 'Annual governance & regulatory alignment update.' }]),
        now,
      ]
    );
  }

  // Seed sample employee policy acknowledgements
  for (const uid of ['usr-lead-1', 'usr-ir-1', 'usr-l3-1', 'usr-l2-1', 'usr-l2-2', 'usr-l1-1']) {
    for (const pid of ['pol-01', 'pol-02', 'pol-04', 'pol-06']) {
      await db.query(
        `INSERT OR IGNORE INTO grc_policy_acknowledgements (id, policy_id, user_id, policy_version, acknowledged_at)
         VALUES ($1,$2,$3,'2.0',$4)`,
        [`pack-${pid}-${uid}`, pid, uid, daysAgo(15)]
      );
    }
  }

  // 8. All 9 Compliance Frameworks (Distinguishing Laws, Contractual, Voluntary, Industry Standards)
  const disclaimer = 'Educational crosswalk & structured GRC training reference. Not legal advice or an official certification determination; consult official standard publications and accredited auditors for formal certification.';
  const frameworks = [
    { id: 'fw-iso27001', code: 'ISO27001', name: 'ISO/IEC 27001:2022', ver: '2022', type: 'INDUSTRY_STANDARD', auth: 'ISO / IEC', app: 'APPLICABLE', desc: 'International standard for establishing, implementing, maintaining, and continually improving an Information Security Management System (ISMS).' },
    { id: 'fw-iso27002', code: 'ISO27002', name: 'ISO/IEC 27002:2022', ver: '2022', type: 'VOLUNTARY_FRAMEWORK', auth: 'ISO / IEC', app: 'APPLICABLE', desc: 'Code of practice providing implementation guidance across 93 organizational, people, physical, and technological security controls.' },
    { id: 'fw-nistcsf', code: 'NISTCSF', name: 'NIST Cybersecurity Framework 2.0', ver: '2.0', type: 'VOLUNTARY_FRAMEWORK', auth: 'NIST (US)', app: 'APPLICABLE', desc: 'Risk-based cybersecurity framework organized across Govern (GV), Identify (ID), Protect (PR), Detect (DE), Respond (RS), and Recover (RC).' },
    { id: 'fw-nist80053', code: 'NIST80053', name: 'NIST SP 800-53 Rev. 5', ver: 'Rev. 5', type: 'VOLUNTARY_FRAMEWORK', auth: 'NIST (US)', app: 'APPLICABLE', desc: 'Comprehensive catalog of security and privacy controls for information systems and organizations across 20 control families.' },
    { id: 'fw-soc2', code: 'SOC2', name: 'SOC 2 Trust Services Criteria', ver: '2017/2022', type: 'CONTRACTUAL', auth: 'AICPA', app: 'APPLICABLE', desc: 'Customer-demanded attestation reporting on Security, Availability, Processing Integrity, Confidentiality, and Privacy controls.' },
    { id: 'fw-pcidss', code: 'PCIDSS', name: 'PCI DSS 4.0.1', ver: '4.0.1', type: 'CONTRACTUAL', auth: 'PCI Security Standards Council', app: 'APPLICABLE', desc: 'Mandatory contractual payment card security standard governing cardholder data environments (CDE) and merchant payment gateways.' },
    { id: 'fw-gdpr', code: 'GDPR', name: 'EU General Data Protection Regulation', ver: '2016/679', type: 'LAW_REGULATION', auth: 'European Union', app: 'APPLICABLE', desc: 'Legally binding data protection regulation governing personal data processing, lawful basis, DPIAs, data subject rights, and 72-hour breach reporting.' },
    { id: 'fw-cisv8', code: 'CISV8', name: 'CIS Critical Security Controls v8', ver: 'v8.1', type: 'INDUSTRY_STANDARD', auth: 'Center for Internet Security', app: 'APPLICABLE', desc: 'Prioritized, prescriptive set of 18 cyber defense safeguards organized into Implementation Groups (IG1, IG2, IG3).' },
    { id: 'fw-cobit', code: 'COBIT2019', name: 'COBIT 2019 Governance Framework', ver: '2019', type: 'VOLUNTARY_FRAMEWORK', auth: 'ISACA', app: 'PARTIAL', desc: 'Enterprise IT governance and management framework separating Governance (EDM) from Management (APO, BAI, DSS, MEA).' },
  ];
  for (const f of frameworks) {
    await db.query(
      `INSERT OR IGNORE INTO grc_frameworks (id, code, name, version, obligation_type, authority, applicability_status, description, disclaimer)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [f.id, f.code, f.name, f.ver, f.type, f.auth, f.app, f.desc, disclaimer]
    );
  }

  // 27 Framework Requirements spanning all 9 frameworks
  const reqs = [
    { id: 'req-iso-a515', fw: 'fw-iso27001', code: 'A.5.15', dom: 'Organizational Controls', title: 'Access Control & Least Privilege', txt: 'Establish and enforce rules to control physical and logical access to information and associated assets based on business and security requirements.', ev: 'IAM policy exports, quarterly access review sign-offs, MFA enforcement logs.', own: 'Devon Brooks' },
    { id: 'req-iso-a816', fw: 'fw-iso27001', code: 'A.8.16', dom: 'Technological Controls', title: 'Monitoring Activities & SIEM Alerting', txt: 'Monitor networks, systems, and applications for anomalous behavior and trigger timely response actions.', ev: 'Sumo Logic scheduled searches, CloudTrail ingestion status, SOC alert triage logs.', own: 'Marcus Vance' },
    { id: 'req-iso-a88', fw: 'fw-iso27001', code: 'A.8.8', dom: 'Technological Controls', title: 'Management of Technical Vulnerabilities', txt: 'Obtain timely information about technical vulnerabilities, evaluate exposure, and apply appropriate remediation.', ev: 'Rapid7 scan schedules, CVE remediation tickets, verification rescans.', own: 'Ananya Iyer' },
    { id: 'req-iso-a519', fw: 'fw-iso27001', code: 'A.5.19', dom: 'Organizational Controls', title: 'Information Security in Supplier Relationships', txt: 'Define and implement processes to manage information security risks associated with supplier products and services.', ev: 'Vendor risk assessments, SOC 2 report reviews, signed DPAs.', own: 'Catherine Brooks' },
    { id: 'req-iso2-824', fw: 'fw-iso27002', code: '8.24', dom: 'Technological Guidance', title: 'Use of Cryptography & Key Management', txt: 'Define and implement rules for the effective use of cryptography, including key generation, rotation, and TLS standards.', ev: 'AWS KMS rotation configs, TLS 1.3 scan output, Encryption Policy v2.0.', own: 'Maya Lin' },
    { id: 'req-iso2-524', fw: 'fw-iso27002', code: '5.24', dom: 'Organizational Guidance', title: 'Incident Management Planning & Preparation', txt: 'Plan and prepare for managing information security incidents by defining roles, playbooks, and escalation paths.', ev: 'IR Policy, SOC runbooks, P1 incident timeline & post-incident reviews.', own: 'Elena Rostova' },
    { id: 'req-iso2-813', fw: 'fw-iso27002', code: '8.13', dom: 'Technological Guidance', title: 'Information Backup & Recovery Testing', txt: 'Maintain and regularly test backup copies of information, software, and systems per agreed recovery objectives.', ev: 'Backup immutability config, quarterly restore test logs.', own: 'Devon Brooks' },
    { id: 'req-nist-gv', fw: 'fw-nistcsf', code: 'GV.RM-01', dom: 'Govern (GV)', title: 'Risk Management Objectives & Appetite', txt: 'Establish, communicate, and monitor enterprise risk management objectives and risk appetite thresholds.', ev: 'Board Risk Charter, approved appetite policy (residual <= 10), ISSC minutes.', own: 'Catherine Brooks' },
    { id: 'req-nist-pr', fw: 'fw-nistcsf', code: 'PR.AA-05', dom: 'Protect (PR)', title: 'Identity, Authentication & Least Privilege', txt: 'Manage access permissions, entitlements, and authorizations incorporating principles of least privilege and separation of duties.', ev: 'Okta MFA config, AWS IAM policy audit, quarterly access recertification.', own: 'Devon Brooks' },
    { id: 'req-nist-de', fw: 'fw-nistcsf', code: 'DE.CM-01', dom: 'Detect (DE)', title: 'Continuous Security Monitoring', txt: 'Monitor networks, cloud services, and endpoints to identify potentially adverse cybersecurity events promptly.', ev: 'Sumo Logic collectors, GuardDuty findings, Netskope SWG/DLP telemetry.', own: 'Marcus Vance' },
    { id: 'req-nist-rs', fw: 'fw-nistcsf', code: 'RS.MI-01', dom: 'Respond (RS)', title: 'Incident Containment & Mitigation', txt: 'Contain active security incidents rapidly to prevent escalation and limit business disruption.', ev: 'Incident containment approvals, EDR/IAM isolation audit entries.', own: 'Elena Rostova' },
    { id: 'req-80053-ac6', fw: 'fw-nist80053', code: 'AC-6', dom: 'Access Control (AC)', title: 'Least Privilege & Privileged Function Control', txt: 'Employ the principle of least privilege, allowing only authorized accesses necessary to accomplish assigned organizational tasks.', ev: 'IAM role policy review, elimination of AdministratorAccess wildcards.', own: 'Devon Brooks' },
    { id: 'req-80053-au6', fw: 'fw-nist80053', code: 'AU-6', dom: 'Audit & Accountability (AU)', title: 'Audit Record Review, Analysis & Reporting', txt: 'Review and analyze system audit records regularly for indications of inappropriate or unusual activity.', ev: 'SIEM daily review logs, CloudTrail correlation alerts, immutable audit logs.', own: 'Marcus Vance' },
    { id: 'req-80053-ra5', fw: 'fw-nist80053', code: 'RA-5', dom: 'Risk Assessment (RA)', title: 'Vulnerability Monitoring & Scanning', txt: 'Monitor and scan for vulnerabilities in systems and applications and remediate legitimate flaws within SLA.', ev: 'Rapid7 InsightVM reports, GHAS Dependabot/CodeQL alerts, Jira tickets.', own: 'Ananya Iyer' },
    { id: 'req-soc2-cc61', fw: 'fw-soc2', code: 'CC6.1', dom: 'Logical & Physical Access', title: 'Logical Access Security & Authentication', txt: 'Implement logical access security software, infrastructure, and architectures over protected information assets.', ev: 'Okta SSO/MFA enforcement, AWS IAM OIDC migration evidence, access reviews.', own: 'Devon Brooks' },
    { id: 'req-soc2-cc72', fw: 'fw-soc2', code: 'CC7.2', dom: 'System Operations', title: 'Anomaly & Security Event Monitoring', txt: 'Monitor system components for anomalies indicative of malicious acts, natural disasters, and errors affecting objectives.', ev: 'Sumo Logic SIEM dashboards, 24x7 shift handovers, MTTA/MTTR metrics.', own: 'Marcus Vance' },
    { id: 'req-soc2-cc81', fw: 'fw-soc2', code: 'CC8.1', dom: 'Change Management', title: 'Authorized & Tested Production Changes', txt: 'Authorize, design, develop, configure, test, approve, and implement changes to infrastructure and software.', ev: 'GitHub PR approvals, SAST/secret scan gates, CAB records.', own: 'Maya Lin' },
    { id: 'req-soc2-cc92', fw: 'fw-soc2', code: 'CC9.2', dom: 'Risk Mitigation', title: 'Vendor & Business Partner Risk Assessment', txt: 'Assess and manage risks associated with vendors and business partners supporting trust service commitments.', ev: 'Vendor assessment questionnaires, SOC 2 Type II reviews, contract SLAs.', own: 'Catherine Brooks' },
    { id: 'req-pci-35', fw: 'fw-pcidss', code: 'Req 3.5', dom: 'Protect Account Data', title: 'Encryption of Stored Account & Ledger Data', txt: 'Protect stored payment/account data using strong cryptography (AES-256) and secure key management.', ev: 'AWS KMS S3 encryption configs, key rotation logs.', own: 'Nadia Alvarez' },
    { id: 'req-pci-63', fw: 'fw-pcidss', code: 'Req 6.3', dom: 'Secure Systems & Software', title: 'Identify & Address Security Vulnerabilities', txt: 'Identify security vulnerabilities using reputable sources and patch critical vulnerabilities within defined SLAs.', ev: 'Rapid7/GHAS critical CVE closure records within 30-day/7-day SLA.', own: 'Maya Lin' },
    { id: 'req-pci-102', fw: 'fw-pcidss', code: 'Req 10.2', dom: 'Log & Monitor Access', title: 'Audit Logging for All System Components', txt: 'Implement automated audit logs to reconstruct privileged user actions, authentication failures, and access to payment data.', ev: 'CloudTrail multi-region trail, Sumo Logic immutable log retention.', own: 'Marcus Vance' },
    { id: 'req-gdpr-a32', fw: 'fw-gdpr', code: 'Art. 32', dom: 'Security of Processing', title: 'Appropriate Technical & Organizational Security', txt: 'Implement encryption, ongoing confidentiality/integrity/resilience, and regular testing to safeguard personal data.', ev: 'Encryption configs, DLP policies, penetration test & control test reports.', own: 'DPO / CISO' },
    { id: 'req-gdpr-a33', fw: 'fw-gdpr', code: 'Art. 33', dom: 'Breach Notification', title: '72-Hour Supervisory Authority Breach Notification', txt: 'Notify the competent supervisory authority within 72 hours of becoming aware of a personal data breach posing risk to rights.', ev: 'Data Breach Register, IR Policy 72h workflow, tabletop exercise records.', own: 'Legal / DPO' },
    { id: 'req-gdpr-a35', fw: 'fw-gdpr', code: 'Art. 35', dom: 'Privacy Governance', title: 'Data Protection Impact Assessment (DPIA)', txt: 'Carry out a DPIA prior to high-risk processing of sensitive personal data using new technologies or external processors.', ev: 'ROPA inventory, completed DPIA records, retention review logs.', own: 'DPO / Privacy Office' },
    { id: 'req-cis-05', fw: 'fw-cisv8', code: 'CIS 5', dom: 'Account Management', title: 'Account & Privileged Access Management', txt: 'Use processes and tools to assign and manage authorization to credentials for user, administrator, and service accounts.', ev: 'IAM inventory, dormant account disabling, privileged MFA report.', own: 'Devon Brooks' },
    { id: 'req-cis-07', fw: 'fw-cisv8', code: 'CIS 7', dom: 'Continuous Vuln Mgmt', title: 'Continuous Vulnerability Management', txt: 'Develop a plan to continuously assess and track vulnerabilities on all enterprise assets and remediate based on risk.', ev: 'Rapid7 weekly scans, risk-prioritized remediation tracker.', own: 'Ananya Iyer' },
    { id: 'req-cobit-edm03', fw: 'fw-cobit', code: 'EDM03', dom: 'Evaluate, Direct & Monitor', title: 'Ensured Risk Optimization', txt: 'Ensure enterprise IT-related risk does not exceed risk appetite and that executive management directs risk mitigation.', ev: 'Board Risk Committee minutes, Risk Appetite charter, KRI dashboard.', own: 'Catherine Brooks' },
  ];
  for (const rq of reqs) {
    await db.query(
      `INSERT OR IGNORE INTO grc_framework_requirements (id, framework_id, req_code, domain, title, requirement_text, applicability, evidence_guidance, owner_name)
       VALUES ($1,$2,$3,$4,$5,$6,'APPLICABLE',$7,$8)`,
      [rq.id, rq.fw, rq.code, rq.dom, rq.title, rq.txt, rq.ev, rq.own]
    );
  }

  // 9. All 15 Enterprise Control Categories
  const controls = [
    { id: 'ctl-01', code: 'CTL-001', title: 'IAM Least Privilege & Quarterly Access Recertification', cat: 'Access Control', obj: 'Prevent unauthorized privileged access to AWS and customer banking data.', desc: 'Enforces RBAC, eliminates AdministratorAccess wildcards, and runs quarterly manager recertification.', type: 'PREVENTIVE', auto: 'SEMI_AUTOMATED', own: 'Devon Brooks', freq: 'QUARTERLY', st: 'INEFFECTIVE', eff: 'INEFFECTIVE', ev: 'AWS IAM policy snapshot + signed quarterly access review workbook.', test: 'Sample 15 privileged IAM users/roles; verify MFA, least privilege, and current quarterly approval.' },
    { id: 'ctl-02', code: 'CTL-002', title: 'Phishing-Resistant MFA & Okta SSO Enforcement', cat: 'Identity Management', obj: 'Block credential stuffing and account takeover on workforce & admin identities.', desc: 'Requires FIDO2/WebAuthn MFA for all AWS console, VPN, GitHub, and internal admin logins.', type: 'PREVENTIVE', auto: 'AUTOMATED', own: 'Maya Lin', freq: 'CONTINUOUS', st: 'EFFECTIVE', eff: 'EFFECTIVE', ev: 'Okta global authentication policy export & MFA enrollment compliance report (100%).', test: 'Inspect Okta policy rules and test bypass attempts on 10 sampled admin accounts.' },
    { id: 'ctl-03', code: 'CTL-003', title: 'Enterprise Asset & Cloud CMDB Classification', cat: 'Asset Management', obj: 'Maintain complete inventory of cloud, endpoint, and application assets with owners & CIA ratings.', desc: 'Auto-discovers AWS accounts and endpoints via Wiz/Rapid7 and enforces business-owner tagging.', type: 'DETECTIVE', auto: 'AUTOMATED', own: 'Devon Brooks', freq: 'WEEKLY', st: 'EFFECTIVE', eff: 'EFFECTIVE', ev: 'Wiz + Rapid7 asset inventory reconciliation & CMDB owner report.', test: 'Reconcile AWS account inventory against CMDB for 100% owner and classification coverage.' },
    { id: 'ctl-04', code: 'CTL-004', title: 'VPC Segmentation, Security Group & WAF Egress Filtering', cat: 'Network Security', obj: 'Restrict inbound internet exposure and block SSRF / lateral SMB movement.', desc: 'Enforces zero 0.0.0.0/0 administrative ports, WAF rules on Partner API GW, and internal SMB segmentation.', type: 'PREVENTIVE', auto: 'AUTOMATED', own: 'Devon Brooks', freq: 'CONTINUOUS', st: 'REMEDIATION', eff: 'PARTIALLY_EFFECTIVE', ev: 'AWS Security Group audit, WAF rule export, firewall flow logs.', test: 'Audit all production SGs and verify outbound SSRF block to 169.254.169.254.' },
    { id: 'ctl-05', code: 'CTL-005', title: 'AWS KMS AES-256 Encryption at Rest & TLS 1.3 in Transit', cat: 'Encryption', obj: 'Ensure confidentiality of customer PII and payment ledgers in storage and transit.', desc: 'Enforces S3/RDS KMS encryption with annual key rotation and TLS 1.2+/1.3 on external endpoints.', type: 'PREVENTIVE', auto: 'AUTOMATED', own: 'Maya Lin', freq: 'CONTINUOUS', st: 'EFFECTIVE', eff: 'EFFECTIVE', ev: 'AWS KMS rotation config, S3 default encryption report, TLS scan output.', test: 'Verify KMS key rotation enabled and test external endpoints for weak ciphers/TLS 1.1.' },
    { id: 'ctl-06', code: 'CTL-006', title: '24x7 Sumo Logic SIEM & AWS CloudTrail Continuous Monitoring', cat: 'Logging and Monitoring', obj: 'Detect suspicious IAM, endpoint, and DLP threats within 15-minute P1 MTTA SLA.', desc: 'Centralizes CloudTrail, Okta, EDR, Firewall, and Netskope telemetry into Sumo Logic Cloud SIEM with 24x7 US/India triage.', type: 'DETECTIVE', auto: 'AUTOMATED', own: 'Marcus Vance', freq: 'CONTINUOUS', st: 'EFFECTIVE', eff: 'EFFECTIVE', ev: 'Sumo Logic collector health report, scheduled monitor rules, SOC SLA report.', test: 'Verify 100% CloudTrail ingestion and trace 5 sampled alerts from ingestion to triage.' },
    { id: 'ctl-07', code: 'CTL-007', title: 'Risk-Based Vulnerability Scanning & SLA Remediation (Rapid7 + GHAS)', cat: 'Vulnerability Management', obj: 'Identify and patch Critical CVEs within 7 days and High CVEs within 30 days.', desc: 'Runs weekly Rapid7 InsightVM scans and continuous GHAS CodeQL/Dependabot scanning tied to Jira SLAs.', type: 'DETECTIVE', auto: 'SEMI_AUTOMATED', own: 'Ananya Iyer', freq: 'WEEKLY', st: 'REMEDIATION', eff: 'PARTIALLY_EFFECTIVE', ev: 'Rapid7 weekly audit scan, GHAS alerts export, Jira closure & verification scan.', test: 'Sample 10 Critical/High CVEs and test whether remediation met policy SLA.' },
    { id: 'ctl-08', code: 'CTL-008', title: 'CI/CD Peer Review, Secret Push Protection & CAB Gate', cat: 'Change Management', obj: 'Prevent unauthorized code changes and hardcoded secrets from reaching production.', desc: 'Enforces branch protection, mandatory 2-reviewer PRs, GHAS secret push protection, and CAB sign-off.', type: 'PREVENTIVE', auto: 'AUTOMATED', own: 'Maya Lin', freq: 'CONTINUOUS', st: 'OPERATING', eff: 'PARTIALLY_EFFECTIVE', ev: 'GitHub branch protection settings, sample PR approval logs, CAB tickets.', test: 'Sample 15 production deployments; verify PR approval, SAST pass, and secret scan.' },
    { id: 'ctl-09', code: 'CTL-009', title: 'NIST Incident Response Playbooks & Executive Breach Escalation', cat: 'Incident Response', obj: 'Contain P1 security incidents rapidly and meet 72-hour regulatory breach obligations.', desc: 'Operates documented containment runbooks, IR Commander escalation, forensic preservation, and PIR reviews.', type: 'CORRECTIVE', auto: 'MANUAL', own: 'Elena Rostova', freq: 'CONTINUOUS', st: 'EFFECTIVE', eff: 'EFFECTIVE', ev: 'IR Policy, P1 incident timeline (INC-2026-101), PIR sign-offs.', test: 'Review last 3 P1/P2 incidents for playbook adherence, evidence integrity, and PIR completion.' },
    { id: 'ctl-10', code: 'CTL-010', title: 'Immutable Cross-Region Backups & Quarterly Restore Validation', cat: 'Backup and Recovery', obj: 'Ensure rapid recovery from ransomware or data corruption within RPO <= 1h.', desc: 'Enforces AWS Backup Vault Lock (WORM), cross-region replication, and documented quarterly restore drills.', type: 'CORRECTIVE', auto: 'AUTOMATED', own: 'Devon Brooks', freq: 'DAILY', st: 'EFFECTIVE', eff: 'EFFECTIVE', ev: 'AWS Backup Vault Lock config, quarterly restore drill report.', test: 'Inspect Vault Lock immutability and verify latest restore drill achieved RTO/RPO.' },
    { id: 'ctl-11', code: 'CTL-011', title: 'Business Continuity Planning & Semi-Annual DR Failover Testing', cat: 'Business Continuity', obj: 'Maintain critical banking portal & payment settlement availability within 2-hour RTO.', desc: 'Maintains annual BIAs, crisis communication trees, and semi-annual multi-region DR failover exercises.', type: 'CORRECTIVE', auto: 'MANUAL', own: 'Nadia Alvarez', freq: 'QUARTERLY', st: 'OPERATING', eff: 'PARTIALLY_EFFECTIVE', ev: 'Approved BIA workbook, DR failover test report, lessons-learned register.', test: 'Review most recent DR test timings against Tier-1 2-hour RTO commitment.' },
    { id: 'ctl-12', code: 'CTL-012', title: 'Third-Party Security Due Diligence & Annual SOC 2 Review', cat: 'Vendor Management', obj: 'Ensure critical SaaS and cloud vendors meet Meridian FinTech security and DPA standards.', desc: 'Scores vendor questionnaires, validates SOC 2 Type II/ISO 27001 certs, and monitors subprocessor risk.', type: 'PREVENTIVE', auto: 'MANUAL', own: 'Catherine Brooks', freq: 'ANNUAL', st: 'OPERATING', eff: 'PARTIALLY_EFFECTIVE', ev: 'Completed vendor questionnaires, SOC 2 Type II bridge letters, signed DPAs.', test: 'Sample all Critical vendors to confirm current assessment (<12 months) and unexpired certs.' },
    { id: 'ctl-13', code: 'CTL-013', title: 'Netskope Inline Cloud DLP & S3 Public Access Guardrail', cat: 'Data Protection', obj: 'Prevent unauthorized customer PII & ledger exfiltration to public S3 or personal cloud apps.', desc: 'Blocks restricted file uploads via Netskope DLP policies and enforces AWS S3 Block Public Access.', type: 'PREVENTIVE', auto: 'AUTOMATED', own: 'Marcus Vance', freq: 'CONTINUOUS', st: 'REMEDIATION', eff: 'PARTIALLY_EFFECTIVE', ev: 'Netskope DLP policy rules, AWS S3 Public Access Block compliance report.', test: 'Verify Netskope DLP blocks test PII upload and confirm zero public production S3 buckets.' },
    { id: 'ctl-14', code: 'CTL-014', title: 'Role-Based Security & GRC Awareness Training & Phishing Drills', cat: 'Security Awareness', obj: 'Reduce human-factor security incidents through continuous training and phishing simulations.', desc: 'Delivers onboarding + annual security/privacy training and monthly phishing simulations across all staff.', type: 'PREVENTIVE', auto: 'SEMI_AUTOMATED', own: 'HR & GRC Office', freq: 'QUARTERLY', st: 'EFFECTIVE', eff: 'EFFECTIVE', ev: 'LMS completion export (>=95%), phishing click-rate trend report.', test: 'Verify >=95% completion across active workforce and confirm repeat-clicker coaching.' },
    { id: 'ctl-15', code: 'CTL-015', title: 'Corporate Office Badge Access & AWS Data Center Physical Inheritance', cat: 'Physical Security', obj: 'Prevent unauthorized physical access to corporate offices and verify cloud provider physical controls.', desc: 'Enforces keycard badge access + visitor logs in NY/SF/Bengaluru offices and reviews AWS SOC 2 physical controls.', type: 'PREVENTIVE', auto: 'MANUAL', own: 'Facilities & GRC', freq: 'ANNUAL', st: 'EFFECTIVE', eff: 'EFFECTIVE', ev: 'Quarterly badge access audit & AWS SOC 2 Type II physical security section.', test: 'Verify terminated employee badge revocation within 24h and AWS SOC 2 physical assurance.' },
  ];
  for (const c of controls) {
    await db.query(
      `INSERT OR IGNORE INTO grc_controls (id, control_code, title, category, objective, description, control_type, automation_level, owner_name, frequency, lifecycle_status, evidence_requirements, testing_methodology, effectiveness_result, last_tested_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`,
      [c.id, c.code, c.title, c.cat, c.obj, c.desc, c.type, c.auto, c.own, c.freq, c.st, c.ev, c.test, c.eff, daysAgo(18), now]
    );
  }

  // 10. Explicit Cross-Mappings (Controls <-> Risks, Framework Requirements, Policies, Assets)
  const mappings: Array<[string, string, string, string]> = [
    // CTL-001 (IAM Least Privilege) -> cross-mapped across ISO 27001, NIST CSF, NIST 800-53, SOC 2, CIS v8 + Risks + Policy + Assets!
    ['ctl-01', 'RISK', 'rsk-1', 'Directly mitigates static/excessive AWS IAM privilege risk.'],
    ['ctl-01', 'RISK', 'rsk-4', 'Restricts administrative access to customer banking portal data.'],
    ['ctl-01', 'POLICY', 'pol-02', 'Implements Access Control & Least Privilege Policy.'],
    ['ctl-01', 'POLICY', 'pol-12', 'Supports AWS Cloud Security Policy OIDC requirement.'],
    ['ctl-01', 'ASSET', 'ast-aws-iam', 'Governs production AWS IAM deployer identity.'],
    ['ctl-01', 'ASSET', 'ast-aws-root', 'Governs AWS root account restrictions.'],
    ['ctl-01', 'FRAMEWORK_REQ', 'req-iso-a515', 'Supports ISO/IEC 27001 A.5.15 Access Control.'],
    ['ctl-01', 'FRAMEWORK_REQ', 'req-nist-pr', 'Supports NIST CSF 2.0 PR.AA-05 Least Privilege.'],
    ['ctl-01', 'FRAMEWORK_REQ', 'req-80053-ac6', 'Supports NIST SP 800-53 AC-6 Least Privilege.'],
    ['ctl-01', 'FRAMEWORK_REQ', 'req-soc2-cc61', 'Supports SOC 2 CC6.1 Logical Access Security.'],
    ['ctl-01', 'FRAMEWORK_REQ', 'req-cis-05', 'Supports CIS Control 5 Account Management.'],
    // CTL-002 (MFA)
    ['ctl-02', 'RISK', 'rsk-1', 'Prevents credential takeover on AWS console & VPN.'],
    ['ctl-02', 'RISK', 'rsk-4', 'Protects customer banking portal admin accounts.'],
    ['ctl-02', 'POLICY', 'pol-03', 'Implements Authentication & Password Policy.'],
    ['ctl-02', 'ASSET', 'ast-app-portal', 'Protects banking portal administrative authentication.'],
    ['ctl-02', 'FRAMEWORK_REQ', 'req-iso-a515', 'Enforces strong authentication for logical access.'],
    ['ctl-02', 'FRAMEWORK_REQ', 'req-soc2-cc61', 'Supports SOC 2 CC6.1 MFA requirement.'],
    // CTL-004 (Network/WAF)
    ['ctl-04', 'RISK', 'rsk-3', 'Mitigates SSRF and external API exploitation.'],
    ['ctl-04', 'RISK', 'rsk-6', 'Segments SMB lateral ransomware paths.'],
    ['ctl-04', 'ASSET', 'ast-app-portal', 'Protects Partner API Gateway ingress/egress.'],
    ['ctl-04', 'ASSET', 'ast-ec2-pay', 'Protects EC2 payment gateway security groups.'],
    ['ctl-04', 'FRAMEWORK_REQ', 'req-gdpr-a32', 'Technical network safeguard under GDPR Art. 32.'],
    // CTL-005 (Encryption)
    ['ctl-05', 'RISK', 'rsk-2', 'Encrypts S3 ledger archives at rest with KMS.'],
    ['ctl-05', 'RISK', 'rsk-4', 'Protects customer PII confidentiality in transit and at rest.'],
    ['ctl-05', 'POLICY', 'pol-13', 'Implements Cryptographic & Key Management Policy.'],
    ['ctl-05', 'ASSET', 'ast-s3-ledger', 'Encrypts S3 ledger bucket objects via KMS.'],
    ['ctl-05', 'FRAMEWORK_REQ', 'req-iso2-824', 'Implements ISO 27002 8.24 cryptography guidance.'],
    ['ctl-05', 'FRAMEWORK_REQ', 'req-pci-35', 'Supports PCI DSS 4.0.1 Req 3.5 encryption of stored data.'],
    ['ctl-05', 'FRAMEWORK_REQ', 'req-gdpr-a32', 'Supports GDPR Art. 32 encryption safeguard.'],
    // CTL-006 (SIEM Monitoring)
    ['ctl-06', 'RISK', 'rsk-1', 'Detects CloudTrail AttachUserPolicy & CreateAccessKey anomalies.'],
    ['ctl-06', 'RISK', 'rsk-4', 'Monitors anomalous customer portal admin queries.'],
    ['ctl-06', 'POLICY', 'pol-06', 'Supports Incident Response Policy detection SLA.'],
    ['ctl-06', 'ASSET', 'ast-aws-iam', 'Monitors CloudTrail IAM events continuously.'],
    ['ctl-06', 'FRAMEWORK_REQ', 'req-iso-a816', 'Implements ISO 27001 A.8.16 Monitoring Activities.'],
    ['ctl-06', 'FRAMEWORK_REQ', 'req-nist-de', 'Implements NIST CSF 2.0 DE.CM-01 Continuous Monitoring.'],
    ['ctl-06', 'FRAMEWORK_REQ', 'req-80053-au6', 'Implements NIST 800-53 AU-6 Audit Review.'],
    ['ctl-06', 'FRAMEWORK_REQ', 'req-soc2-cc72', 'Supports SOC 2 CC7.2 Security Event Monitoring.'],
    ['ctl-06', 'FRAMEWORK_REQ', 'req-pci-102', 'Supports PCI DSS 4.0.1 Req 10.2 Audit Logging.'],
    // CTL-007 (Vuln Mgmt)
    ['ctl-07', 'RISK', 'rsk-3', 'Identifies & tracks critical Partner API CVEs to remediation.'],
    ['ctl-07', 'POLICY', 'pol-07', 'Implements Vulnerability & Patch Management Policy.'],
    ['ctl-07', 'ASSET', 'ast-app-portal', 'Continuously scans Partner API Gateway.'],
    ['ctl-07', 'ASSET', 'ast-repo-auth', 'Scans auth-token-service dependencies via GHAS.'],
    ['ctl-07', 'FRAMEWORK_REQ', 'req-iso-a88', 'Supports ISO 27001 A.8.8 Vulnerability Management.'],
    ['ctl-07', 'FRAMEWORK_REQ', 'req-80053-ra5', 'Supports NIST 800-53 RA-5 Vulnerability Scanning.'],
    ['ctl-07', 'FRAMEWORK_REQ', 'req-pci-63', 'Supports PCI DSS 4.0.1 Req 6.3 Vulnerability Patching.'],
    ['ctl-07', 'FRAMEWORK_REQ', 'req-cis-07', 'Supports CIS Control 7 Continuous Vulnerability Mgmt.'],
    // CTL-008 (Change Mgmt)
    ['ctl-08', 'RISK', 'rsk-1', 'Prevents hardcoded AWS keys from entering repositories.'],
    ['ctl-08', 'POLICY', 'pol-08', 'Implements Production Change Management Policy.'],
    ['ctl-08', 'ASSET', 'ast-repo-auth', 'Protects auth-token-service main branch.'],
    ['ctl-08', 'FRAMEWORK_REQ', 'req-soc2-cc81', 'Supports SOC 2 CC8.1 Change Management.'],
    // CTL-009 (IR)
    ['ctl-09', 'RISK', 'rsk-6', 'Contains ransomware outbreaks before settlement impact.'],
    ['ctl-09', 'POLICY', 'pol-06', 'Implements Security Incident Response Policy.'],
    ['ctl-09', 'FRAMEWORK_REQ', 'req-iso2-524', 'Implements ISO 27002 5.24 Incident Planning.'],
    ['ctl-09', 'FRAMEWORK_REQ', 'req-nist-rs', 'Implements NIST CSF 2.0 RS.MI-01 Containment.'],
    ['ctl-09', 'FRAMEWORK_REQ', 'req-gdpr-a33', 'Supports GDPR Art. 33 72-hour breach workflow.'],
    // CTL-010 & CTL-011 (Backup & BCM)
    ['ctl-10', 'RISK', 'rsk-6', 'Provides immutable recovery point against ransomware.'],
    ['ctl-10', 'POLICY', 'pol-09', 'Implements Enterprise Backup & Recovery Policy.'],
    ['ctl-10', 'FRAMEWORK_REQ', 'req-iso2-813', 'Implements ISO 27002 8.13 Information Backup.'],
    ['ctl-11', 'RISK', 'rsk-6', 'Validates 2-hour RTO payment failover.'],
    ['ctl-11', 'POLICY', 'pol-10', 'Implements Business Continuity Policy.'],
    ['ctl-11', 'FRAMEWORK_REQ', 'req-cobit-edm03', 'Supports COBIT EDM03 Risk Optimization.'],
    // CTL-012 (Vendor Risk)
    ['ctl-12', 'RISK', 'rsk-5', 'Assesses critical SaaS vendors and subprocessors.'],
    ['ctl-12', 'POLICY', 'pol-11', 'Implements Third-Party Risk Policy.'],
    ['ctl-12', 'FRAMEWORK_REQ', 'req-iso-a519', 'Supports ISO 27001 A.5.19 Supplier Security.'],
    ['ctl-12', 'FRAMEWORK_REQ', 'req-soc2-cc92', 'Supports SOC 2 CC9.2 Vendor Risk Assessment.'],
    ['ctl-12', 'FRAMEWORK_REQ', 'req-gdpr-a35', 'Supports GDPR Art. 35 processor DPIA checks.'],
    // CTL-013 (DLP & S3)
    ['ctl-13', 'RISK', 'rsk-2', 'Blocks public S3 policy drift on ledger buckets.'],
    ['ctl-13', 'RISK', 'rsk-5', 'Blocks restricted uploads to personal cloud storage.'],
    ['ctl-13', 'POLICY', 'pol-05', 'Enforces Data Classification Policy.'],
    ['ctl-13', 'POLICY', 'pol-12', 'Enforces Cloud Security S3 Public Access Block.'],
    ['ctl-13', 'ASSET', 'ast-s3-ledger', 'Protects S3 ledger bucket from public exposure.'],
    ['ctl-13', 'FRAMEWORK_REQ', 'req-nist-gv', 'Enforces governance guardrails on sensitive data.'],
    // CTL-014 (Awareness)
    ['ctl-14', 'RISK', 'rsk-5', 'Trains workforce against Shadow IT & phishing.'],
    ['ctl-14', 'POLICY', 'pol-04', 'Reinforces Acceptable Use Policy.'],
    ['ctl-14', 'FRAMEWORK_REQ', 'req-cobit-edm03', 'Demonstrates enterprise risk culture.'],
  ];
  for (let idx = 0; idx < mappings.length; idx++) {
    const [cid, ttype, tid, rat] = mappings[idx];
    await db.query(
      `INSERT OR IGNORE INTO grc_control_mappings (id, control_id, target_type, target_id, mapping_rationale)
       VALUES ($1,$2,$3,$4,$5)`,
      [`cmap-${idx + 1}`, cid, ttype, tid, rat]
    );
  }

  // 11. All 11 Evidence Types (Collected, In Review, Verified, Expired — NEVER auto-effective!)
  const evidences = [
    { id: 'evd-01', code: 'EVD-001', title: 'Enterprise Information Security Policy v3.0 (Signed PDF)', type: 'POLICY', cid: 'ctl-01', rid: 'req-iso-a515', own: 'Catherine Brooks', ref: 's3://meridian-grc-vault/policies/POL-001-v3.pdf', col: isoDate(-45), rev: isoDate(-40), val: isoDate(320), st: 'VERIFIED', vby: 'Rajesh Verma' },
    { id: 'evd-02', code: 'EVD-002', title: 'Okta Global FIDO2 MFA Policy Enforcement Screenshot', type: 'SCREENSHOT', cid: 'ctl-02', rid: 'req-soc2-cc61', own: 'Maya Lin', ref: 's3://meridian-grc-vault/iam/okta-mfa-policy-q4.png', col: isoDate(-15), rev: isoDate(-12), val: isoDate(75), st: 'VERIFIED', vby: 'Ananya Iyer' },
    { id: 'evd-03', code: 'EVD-003', title: 'AWS KMS Rotation & S3 Default AES-256 JSON Config', type: 'SYSTEM_CONFIG', cid: 'ctl-05', rid: 'req-pci-35', own: 'Devon Brooks', ref: 's3://meridian-grc-vault/aws/kms-s3-encryption.json', col: isoDate(-10), rev: isoDate(-8), val: isoDate(80), st: 'VERIFIED', vby: 'Rajesh Verma' },
    { id: 'evd-04', code: 'EVD-004', title: 'Q4 Privileged AWS IAM Access Review Workbook (Incomplete)', type: 'ACCESS_REVIEW', cid: 'ctl-01', rid: 'req-80053-ac6', own: 'Devon Brooks', ref: 's3://meridian-grc-vault/iam/q4-iam-access-review.xlsx', col: isoDate(-20), rev: isoDate(-5), val: isoDate(70), st: 'REJECTED', vby: 'Rajesh Verma' },
    { id: 'evd-05', code: 'EVD-005', title: 'Sumo Logic Multi-Region CloudTrail Ingestion & Alert Export', type: 'CLOUD_LOG', cid: 'ctl-06', rid: 'req-soc2-cc72', own: 'Marcus Vance', ref: 's3://meridian-grc-vault/siem/sumo-cloudtrail-audit.json', col: isoDate(-6), rev: isoDate(-4), val: isoDate(84), st: 'VERIFIED', vby: 'Rajesh Verma' },
    { id: 'evd-06', code: 'EVD-006', title: 'Rapid7 InsightVM Weekly Production Vulnerability Report', type: 'VULN_REPORT', cid: 'ctl-07', rid: 'req-pci-63', own: 'Ananya Iyer', ref: 's3://meridian-grc-vault/vuln/rapid7-weekly-prod.pdf', col: isoDate(-4), rev: null, val: isoDate(26), st: 'IN_REVIEW', vby: null },
    { id: 'evd-07', code: 'EVD-007', title: 'AWS Backup Vault Lock & Q3 Restore Drill Audit Report', type: 'AUDIT_REPORT', cid: 'ctl-10', rid: 'req-iso2-813', own: 'Devon Brooks', ref: 's3://meridian-grc-vault/bcm/q3-restore-drill.pdf', col: isoDate(-32), rev: isoDate(-28), val: isoDate(58), st: 'VERIFIED', vby: 'Rajesh Verma' },
    { id: 'evd-08', code: 'EVD-008', title: 'CAB Approval Record — Production Auth Service PR #519', type: 'APPROVAL_RECORD', cid: 'ctl-08', rid: 'req-soc2-cc81', own: 'Maya Lin', ref: 'jira://CAB-2026-412', col: isoDate(-9), rev: isoDate(-7), val: isoDate(81), st: 'VERIFIED', vby: 'Ananya Iyer' },
    { id: 'evd-09', code: 'EVD-009', title: 'Q4 Workforce Security & GDPR Awareness LMS Completion Log', type: 'TRAINING_RECORD', cid: 'ctl-14', rid: 'req-cobit-edm03', own: 'HR & GRC Office', ref: 's3://meridian-grc-vault/hr/lms-q4-completion.csv', col: isoDate(-11), rev: isoDate(-9), val: isoDate(79), st: 'VERIFIED', vby: 'Catherine Brooks' },
    { id: 'evd-10', code: 'EVD-010', title: 'SOC P1 Post-Incident Report — INC-2026-101 AWS IAM Compromise', type: 'INCIDENT_REPORT', cid: 'ctl-09', rid: 'req-nist-rs', own: 'Elena Rostova', ref: 'soc://incidents/inc-101/pir', col: isoDate(-2), rev: isoDate(-1), val: isoDate(178), st: 'VERIFIED', vby: 'Catherine Brooks' },
    { id: 'evd-11', code: 'EVD-011', title: 'Snowflake Analytics SOC 2 Type II Report (Expired Last Month)', type: 'VENDOR_CERT', cid: 'ctl-12', rid: 'req-soc2-cc92', own: 'Procurement & GRC', ref: 's3://meridian-grc-vault/vendors/snowflake-soc2-2025.pdf', col: isoDate(-380), rev: isoDate(-370), val: isoDate(-15), st: 'EXPIRED', vby: 'Ananya Iyer' },
  ];
  for (const e of evidences) {
    await db.query(
      `INSERT OR IGNORE INTO grc_evidence (id, evidence_code, title, evidence_type, description, control_id, requirement_id, owner_name, artifact_ref, collection_date, review_date, valid_until, status, verified_by, version, version_history_json, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,'1.0',$15,$16)`,
      [
        e.id, e.code, e.title, e.type, `${e.title} collected for continuous assurance and control testing.`,
        e.cid, e.rid, e.own, e.ref, e.col, e.rev, e.val, e.st, e.vby,
        JSON.stringify([{ version: '1.0', date: e.col, actor: e.own, note: 'Initial evidence artifact uploaded.' }]),
        now,
      ]
    );
  }

  // Seed Control Tests
  const tests = [
    { id: 'ctst-1', cid: 'ctl-01', tester: 'Rajesh Verma (Internal Audit)', sample: 15, exc: 3, res: 'INEFFECTIVE', evs: ['evd-04'], notes: '3 of 15 sampled AWS IAM identities held static long-lived keys or wildcard AdministratorAccess; Q4 access review incomplete.' },
    { id: 'ctst-2', cid: 'ctl-02', tester: 'Rajesh Verma (Internal Audit)', sample: 10, exc: 0, res: 'EFFECTIVE', evs: ['evd-02'], notes: '10/10 sampled admin accounts enforced phishing-resistant FIDO2 MFA via Okta.' },
    { id: 'ctst-3', cid: 'ctl-05', tester: 'Rajesh Verma (Internal Audit)', sample: 12, exc: 0, res: 'EFFECTIVE', evs: ['evd-03'], notes: 'All 12 sampled S3 buckets and RDS instances verified encrypted with KMS AES-256 and annual key rotation.' },
    { id: 'ctst-4', cid: 'ctl-06', tester: 'Ananya Iyer (GRC)', sample: 10, exc: 0, res: 'EFFECTIVE', evs: ['evd-05'], notes: '10/10 sampled CloudTrail and EDR high-severity signals ingested into Sumo Logic and triaged within SLA.' },
    { id: 'ctst-5', cid: 'ctl-07', tester: 'Rajesh Verma (Internal Audit)', sample: 10, exc: 2, res: 'PARTIALLY_EFFECTIVE', evs: ['evd-06'], notes: 'Scanning operates weekly, but 2 Critical CVEs (including CVE-2025-21904) exceeded 7-day remediation SLA.' },
    { id: 'ctst-6', cid: 'ctl-09', tester: 'Ananya Iyer (GRC)', sample: 5, exc: 0, res: 'EFFECTIVE', evs: ['evd-10'], notes: 'P1 AWS IAM incident followed NIST IR containment playbook with complete timeline and CISO notification.' },
    { id: 'ctst-7', cid: 'ctl-10', tester: 'Rajesh Verma (Internal Audit)', sample: 4, exc: 0, res: 'EFFECTIVE', evs: ['evd-07'], notes: 'WORM Vault Lock verified and Q3 restore test completed in 42 minutes (within 2h RTO).' },
    { id: 'ctst-8', cid: 'ctl-12', tester: 'Ananya Iyer (GRC)', sample: 6, exc: 2, res: 'PARTIALLY_EFFECTIVE', evs: ['evd-11'], notes: '2 vendors (Snowflake Analytics & FastMail Relay) have expiring or expired SOC 2 reports awaiting bridge letters.' },
    { id: 'ctst-9', cid: 'ctl-14', tester: 'Ananya Iyer (GRC)', sample: 25, exc: 0, res: 'EFFECTIVE', evs: ['evd-09'], notes: '96.4% active employee training completion verified across US and India pods.' },
  ];
  for (const t of tests) {
    await db.query(
      `INSERT OR IGNORE INTO grc_control_tests (id, control_id, tester_name, sample_size, exceptions_found, result, evidence_ids_json, test_notes, tested_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [t.id, t.cid, t.tester, t.sample, t.exc, t.res, JSON.stringify(t.evs), t.notes, daysAgo(8)]
    );
  }

  // 12. Third-Party Vendors & Assessments
  const vendors = [
    { id: 'vnd-aws', code: 'VND-001', name: 'Amazon Web Services (AWS)', svc: 'Production Cloud Infrastructure (IaaS/KMS/S3/EC2)', bo: 'Devon Brooks', da: 'Encrypted Customer DB, Ledgers, Portal Compute', crit: 'CRITICAL', dc: 'RESTRICTED', geo: 'US-East / Global', certs: ['SOC 2 Type II', 'ISO 27001:2022', 'PCI DSS 4.0.1'], subs: ['Equinix Data Centers'], st: 'ASSESSED', inh: 20, res: 6, ren: isoDate(240), cexp: isoDate(160), app: 'APPROVED', procs: ['proc-portal', 'proc-payments', 'proc-cloud-iam'] },
    { id: 'vnd-stripe', code: 'VND-002', name: 'Stripe Payment Rails', svc: 'Card & ACH Payment Processing Gateway', bo: 'Nadia Alvarez', da: 'Tokenized Cardholder & Merchant Settlement Data', crit: 'CRITICAL', dc: 'RESTRICTED', geo: 'US / EU', certs: ['PCI DSS 4.0.1 Level 1', 'SOC 2 Type II', 'ISO 27001'], subs: ['AWS', 'Cloudflare'], st: 'ASSESSED', inh: 20, res: 7, ren: isoDate(180), cexp: isoDate(110), app: 'APPROVED', procs: ['proc-payments'] },
    { id: 'vnd-okta', code: 'VND-003', name: 'Okta Workforce Identity', svc: 'Enterprise SSO, MFA & Lifecycle Provisioning', bo: 'Maya Lin', da: 'Employee Identities, Roles, Auth Logs', crit: 'CRITICAL', dc: 'CONFIDENTIAL', geo: 'US / Global', certs: ['SOC 2 Type II', 'ISO 27001', 'FedRAMP'], subs: ['AWS'], st: 'ASSESSED', inh: 16, res: 8, ren: isoDate(120), cexp: isoDate(22), app: 'APPROVED', procs: ['proc-portal', 'proc-cloud-iam'] },
    { id: 'vnd-snowflake', code: 'VND-004', name: 'Snowflake Ledger Analytics', svc: 'Cloud Data Warehouse for Merchant Reporting', bo: 'Nadia Alvarez', da: 'Merchant Financial Summaries & Customer PII', crit: 'HIGH', dc: 'RESTRICTED', geo: 'US-East', certs: ['SOC 2 Type II (EXPIRED)', 'ISO 27001'], subs: ['AWS'], st: 'OVERDUE', inh: 18, res: 14, ren: isoDate(45), cexp: isoDate(-15), app: 'CONDITIONAL', procs: ['proc-payments'] },
    { id: 'vnd-netskope', code: 'VND-005', name: 'Netskope Cloud SSE / CASB', svc: 'Secure Web Gateway, CASB & Inline DLP', bo: 'Marcus Vance', da: 'Web/SaaS Telemetry & DLP Inspection Metadata', crit: 'HIGH', dc: 'CONFIDENTIAL', geo: 'US / Global Edge', certs: ['SOC 2 Type II', 'ISO 27001'], subs: ['NewEdge PoPs'], st: 'ASSESSED', inh: 12, res: 6, ren: isoDate(290), cexp: isoDate(195), app: 'APPROVED', procs: ['proc-soc', 'proc-vendor'] },
    { id: 'vnd-github', code: 'VND-006', name: 'GitHub Enterprise Cloud', svc: 'Source Code Hosting, CI/CD & GHAS', bo: 'Maya Lin', da: 'Proprietary Banking Portal Source Code', crit: 'HIGH', dc: 'CONFIDENTIAL', geo: 'US', certs: ['SOC 2 Type II', 'ISO 27001'], subs: ['Microsoft Azure'], st: 'PENDING', inh: 15, res: 10, ren: isoDate(95), cexp: isoDate(28), app: 'APPROVED', procs: ['proc-portal', 'proc-cloud-iam'] },
    { id: 'vnd-shadow-mega', code: 'VND-007', name: 'Mega.nz / Unsanctioned Personal Cloud (Shadow IT)', svc: 'Unsanctioned External File Sharing Discovered by Netskope', bo: 'Unassigned (Shadow IT)', da: 'Blocked 4.8 GB Ledger Upload Attempt (NSK-8801)', crit: 'CRITICAL', dc: 'RESTRICTED', geo: 'New Zealand / Global', certs: [], subs: ['Unknown'], st: 'REMEDIATION', inh: 25, res: 20, ren: isoDate(0), cexp: isoDate(-1), app: 'RESTRICTED', procs: ['proc-payments', 'proc-vendor'] },
  ];
  for (const v of vendors) {
    await db.query(
      `INSERT OR IGNORE INTO grc_vendors (id, vendor_code, name, service_provided, business_owner, data_access_scope, criticality, data_classification, geographic_exposure, certifications_json, subprocessors_json, assessment_status, inherent_risk_score, residual_risk_score, contract_renewal_date, cert_expiry_date, approval_status, linked_process_ids_json, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)`,
      [v.id, v.code, v.name, v.svc, v.bo, v.da, v.crit, v.dc, v.geo, JSON.stringify(v.certs), JSON.stringify(v.subs), v.st, v.inh, v.res, v.ren, v.cexp, v.app, JSON.stringify(v.procs), now]
    );
  }

  await db.query(
    `INSERT OR IGNORE INTO grc_vendor_assessments (id, vendor_id, assessor_name, questionnaire_json, soc2_reviewed, iso_reviewed, pentest_reviewed, bcp_reviewed, inherent_score, residual_score, findings_summary, status, assessed_at)
     VALUES ('va-1','vnd-snowflake','Ananya Iyer',$1,0,1,1,0,18,14,'SOC 2 Type II certificate expired 15 days ago; awaiting updated Type II report and bridge letter before Q1 contract renewal.','REMEDIATION',$2)`,
    [
      JSON.stringify([
        { q: 'Encryption at rest (AES-256) & TLS 1.2+ enforced?', weight: 20, score: 20 },
        { q: 'Valid SOC 2 Type II or ISO 27001 certification (<12 months)?', weight: 25, score: 5 },
        { q: '24-hour security incident & GDPR DPA breach SLA signed?', weight: 20, score: 15 },
        { q: 'Annual independent penetration test report reviewed?', weight: 15, score: 15 },
        { q: 'Tested BCP/DR failover & subprocessor transparency?', weight: 20, score: 10 },
      ]),
      daysAgo(14),
    ]
  );

  // 13. Audits & Audit Findings
  const audits = [
    { id: 'aud-1', code: 'AUD-2026-01', title: 'ISO/IEC 27001:2022 Annual Internal Surveillance Audit', type: 'INTERNAL', fw: 'fw-iso27001', lead: 'Rajesh Verma (VP Internal Audit)', scope: 'AWS Production Infrastructure, IAM, SOC Monitoring, Vulnerability Mgmt, and Customer Banking Portal.', obj: 'Verify design and operating effectiveness of Annex A controls prior to external recertification.', crit: 'ISO/IEC 27001:2022 Clauses 4–10 & Annex A controls.', stage: 'FINDINGS', pct: 72, samp: 'Statistical & judgmental sampling (15 IAM users, 10 CVEs, 12 encrypted stores).', sdate: isoDate(-25), cdate: isoDate(15) },
    { id: 'aud-2', code: 'AUD-2026-02', title: 'SOC 2 Type II Trust Services Readiness Assessment', type: 'EXTERNAL', fw: 'fw-soc2', lead: 'Deloitte Assurance Team (Simulated)', scope: 'Security, Availability, and Confidentiality criteria across Online Banking Portal and 24x7 SOC.', obj: 'Validate 12-month continuous operating effectiveness of CC6, CC7, CC8, and CC9 controls.', crit: 'AICPA SOC 2 Trust Services Criteria.', stage: 'CONTROL_TESTING', pct: 55, samp: '25 production changes, 10 incident tickets, 6 critical vendors.', sdate: isoDate(-12), cdate: isoDate(30) },
    { id: 'aud-3', code: 'AUD-2026-03', title: 'PCI DSS 4.0.1 Payment Gateway Targeted Follow-Up Audit', type: 'FOLLOW_UP', fw: 'fw-pcidss', lead: 'Rajesh Verma (QSA Liaison)', scope: 'Core Payment Settlement, Partner API Gateway, and S3 Ledger Archives.', obj: 'Confirm remediation of critical CVE SLA gaps and S3 public access controls.', crit: 'PCI DSS 4.0.1 Req 3, Req 6, Req 10.', stage: 'REMEDIATION', pct: 80, samp: '100% of CDE internet-facing gateways and ledger buckets.', sdate: isoDate(-18), cdate: isoDate(10) },
  ];
  for (const a of audits) {
    await db.query(
      `INSERT OR IGNORE INTO grc_audits (id, audit_code, title, audit_type, framework_id, lead_auditor, scope, objectives, criteria, lifecycle_stage, completion_pct, sampling_method, start_date, target_close_date, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
      [a.id, a.code, a.title, a.type, a.fw, a.lead, a.scope, a.obj, a.crit, a.stage, a.pct, a.samp, a.sdate, a.cdate, now]
    );
  }

  const findings = [
    { id: 'af-1', code: 'AUD-F01', aid: 'aud-1', title: 'Static AWS IAM Keys & Incomplete Q4 Privileged Access Recertification', sev: 'CRITICAL', cid: 'ctl-01', rid: 'rsk-1', eid: 'evd-04', obs: '3 of 15 sampled privileged IAM identities retained long-lived static keys (>90d) and lacked completed Q4 manager sign-off.', resp: 'Cloud Platform team is migrating CI pipelines to GitHub OIDC and revoking static keys by Q2; CISO approved emergency action plan.', st: 'IN_REMEDIATION', due: isoDate(10), iid: 'iss-1' },
    { id: 'af-2', code: 'AUD-F02', aid: 'aud-3', title: 'Critical Auth Bypass CVE-2025-21904 Exceeded 7-Day Patch SLA', sev: 'CRITICAL', cid: 'ctl-07', rid: 'rsk-3', eid: 'evd-06', obs: 'Partner API Gateway ran vulnerable jsonwebtoken 8.5.1 past the 7-day Critical patching threshold required by POL-007 & PCI Req 6.3.', resp: 'Engineering PR #519 upgrading jsonwebtoken >= 9.0.2 is in staging; emergency verification scan scheduled.', st: 'IN_REMEDIATION', due: isoDate(-2), iid: 'iss-2' },
    { id: 'af-3', code: 'AUD-F03', aid: 'aud-2', title: 'Expired SOC 2 Type II Report on High-Risk Data Processor (Snowflake)', sev: 'HIGH', cid: 'ctl-12', rid: 'rsk-5', eid: 'evd-11', obs: 'Vendor evidence EVD-011 expired 15 days ago without an updated SOC 2 bridge letter on file prior to contract renewal.', resp: 'Procurement requested bridge letter and updated Type II report; contract renewal placed on conditional hold.', st: 'MANAGEMENT_RESPONDED', due: isoDate(12), iid: 'iss-3' },
    { id: 'af-4', code: 'AUD-F04', aid: 'aud-1', title: 'Data Retention Policy (POL-014) Exceeded Annual Governance Review Date', sev: 'MEDIUM', cid: 'ctl-13', rid: 'rsk-4', eid: 'evd-01', obs: 'POL-014 expired 12 days ago without Legal & Privacy Office sign-off on updated GDPR minimization schedules.', resp: 'DPO revising retention matrix for ISSC approval next week.', st: 'OPEN', due: isoDate(14), iid: 'iss-4' },
  ];
  for (const f of findings) {
    await db.query(
      `INSERT OR IGNORE INTO grc_audit_findings (id, finding_code, audit_id, title, severity, control_id, risk_id, evidence_id, observation, management_response, status, due_date, linked_issue_id, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$14)`,
      [f.id, f.code, f.aid, f.title, f.sev, f.cid, f.rid, f.eid, f.obs, f.resp, f.st, f.due, f.iid, daysAgo(6)]
    );
  }

  // 14. Unified Issues & Remediation Engine (All 8 Sources, Linked to Jira & SOC)
  const issues = [
    { id: 'iss-1', code: 'ISS-001', title: 'Eliminate Static AWS IAM Keys & Complete Q4 Privileged Access Review', src: 'AUDIT_FINDING', sref: 'af-1', sev: 'CRITICAL', imp: 'Prevents full AWS production account compromise (RSK-001).', own: 'Devon Brooks', rc: 'CI/CD pipelines provisioned before GitHub OIDC policy rollout.', act: 'Revoke AKIA4X99812KSIMULATED, enable GitHub OIDC roles, enforce AWS SCP, complete Q4 access sign-off.', due: isoDate(10), st: 'IN_PROGRESS', jira: 'SEC-8841', rid: 'rsk-1', cid: 'ctl-01' },
    { id: 'iss-2', code: 'ISS-002', title: 'Remediate Overdue CVE-2025-21904 on Partner API Gateway', src: 'VULNERABILITY', sref: 'vln-1', sev: 'CRITICAL', imp: 'Closes unauthenticated JWT auth bypass on customer banking APIs.', own: 'Maya Lin', rc: 'Pinned legacy jsonwebtoken 8.5.1 dependency lacked automated Dependabot auto-PR.', act: 'Deploy PR #519 (jsonwebtoken 9.0.2), run Rapid7 targeted verification rescan, attach evidence.', due: isoDate(-2), st: 'OVERDUE', jira: 'SEC-8841', rid: 'rsk-3', cid: 'ctl-07' },
    { id: 'iss-3', code: 'ISS-003', title: 'Obtain Updated SOC 2 Type II & Bridge Letter from Snowflake Analytics', src: 'VENDOR_ASSESSMENT', sref: 'va-1', sev: 'HIGH', imp: 'Closes SOC 2 CC9.2 vendor assurance gap prior to renewal.', own: 'Nadia Alvarez', rc: 'Automated 60-day vendor cert expiry reminder was not configured.', act: 'Collect updated SOC 2 Type II report, validate complementary user entity controls, update vendor register.', due: isoDate(12), st: 'OPEN', jira: null, rid: 'rsk-5', cid: 'ctl-12' },
    { id: 'iss-4', code: 'ISS-004', title: 'Renew & Publish Expired Data Retention Policy (POL-014)', src: 'COMPLIANCE_GAP', sref: 'pol-14', sev: 'MEDIUM', imp: 'Maintains GDPR Art. 5 & ISO 27001 document control compliance.', own: 'Legal & Privacy Office', rc: 'Annual policy review calendar owner transition.', act: 'Finalize v2.0 retention schedule, obtain ISSC approval, distribute for employee acknowledgement.', due: isoDate(14), st: 'OPEN', jira: null, rid: 'rsk-4', cid: 'ctl-13' },
    { id: 'iss-5', code: 'ISS-005', title: 'Enforce S3 Public Access Block SCP & Block Unsanctioned Mega.nz Uploads', src: 'SOC_INCIDENT', sref: 'inc-104', sev: 'CRITICAL', imp: 'Eliminates external ledger exfiltration channel detected in INC-2026-104.', own: 'Marcus Vance', rc: 'Missing org-wide S3 SCP and coaching-only policy on personal file-sharing apps.', act: 'Switch Netskope personal storage policy to strict BLOCK and enforce AWS S3 Block Public Access SCP.', due: isoDate(5), st: 'IN_PROGRESS', jira: 'SOC-4109', rid: 'rsk-2', cid: 'ctl-13' },
    { id: 'iss-6', code: 'ISS-006', title: 'Mitigate Runtime SSRF & Enforce EC2 IMDSv2 on Payment Gateway', src: 'CONTROL_FAILURE', sref: 'ctl-04', sev: 'CRITICAL', imp: 'Prevents IMDSv1 IAM role credential theft on EC2 payment workloads.', own: 'Devon Brooks', rc: 'Legacy webhook preview endpoint lacked 169.254.0.0/16 egress block and IMDSv1 remained enabled.', act: 'Enforce HttpTokens=required (IMDSv2) on all EC2 instances and deploy egress allowlist.', due: isoDate(7), st: 'IN_PROGRESS', jira: null, rid: 'rsk-3', cid: 'ctl-04' },
  ];
  for (const i of issues) {
    await db.query(
      `INSERT OR IGNORE INTO grc_issues (id, issue_code, title, source_type, source_ref_id, severity, business_impact, owner_name, root_cause, corrective_action, due_date, status, jira_ticket_key, linked_risk_id, linked_control_id, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$16)`,
      [i.id, i.code, i.title, i.src, i.sref, i.sev, i.imp, i.own, i.rc, i.act, i.due, i.st, i.jira, i.rid, i.cid, daysAgo(5)]
    );
  }

  // 15. Policy Exceptions
  const exceptions = [
    { id: 'exc-1', code: 'EXC-001', title: 'Temporary 30-Day TLS 1.1 Partner Callback Compatibility', pid: 'pol-13', cid: 'ctl-05', rid: 'rsk-3', req: 'Maya Lin', comp: 'AWS WAF IP allowlist restricted to partner static CIDR + Sumo Logic real-time TLS alert.', just: 'Top-tier acquiring bank completing TLS 1.3 upgrade on legacy settlement listener.', app: 'Catherine Brooks (CISO)', st: 'APPROVED', exp: isoDate(20) },
    { id: 'exc-2', code: 'EXC-002', title: 'Temporary Elevated Break-Glass Access for DR Failover Rehearsal', pid: 'pol-02', cid: 'ctl-01', rid: 'rsk-1', req: 'Devon Brooks', comp: 'Session recorded via CloudTrail + 4-hour automatic STS expiration + SOC Lead live oversight.', just: 'Required to test cross-region RDS promotion during scheduled Q4 DR drill.', app: null, st: 'PENDING', exp: isoDate(14) },
  ];
  for (const ex of exceptions) {
    await db.query(
      `INSERT OR IGNORE INTO grc_exceptions (id, exception_code, title, policy_id, control_id, risk_id, requestor, compensating_controls, justification, approver, status, expiry_date, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
      [ex.id, ex.code, ex.title, ex.pid, ex.cid, ex.rid, ex.req, ex.comp, ex.just, ex.app, ex.st, ex.exp, daysAgo(8)]
    );
  }

  // 16. BIA, Business Continuity Tests & Security Awareness
  const bias = [
    { id: 'bia-1', pid: 'proc-portal', fin: 145000, reg: 'HIGH (Financial service availability & consumer disclosure)', rep: 'CRITICAL (Public banking outage impacts customer trust)', mtpd: 4, rto: 2, rpo: 1, strat: 'Active-Active Multi-AZ + Warm Standby US-West-2 failover via Route53.', bkp: 'Continuous PITR + Hourly immutable snapshots' },
    { id: 'bia-2', pid: 'proc-payments', fin: 185000, reg: 'CRITICAL (Merchant settlement SLA & PCI compliance)', rep: 'CRITICAL (Delayed merchant payouts)', mtpd: 4, rto: 2, rpo: 0, strat: 'Synchronous multi-AZ ledger replication + AWS Backup Vault Lock.', bkp: 'Real-time replication + 15-min incremental encrypted backups' },
    { id: 'bia-3', pid: 'proc-cloud-iam', fin: 95000, reg: 'HIGH (Operational resilience)', rep: 'HIGH (Blocked deployments & security visibility)', mtpd: 8, rto: 4, rpo: 1, strat: 'Terraform IaC multi-region rebuild + Hardware MFA break-glass vault.', bkp: 'Daily IaC state & KMS backup' },
    { id: 'bia-4', pid: 'proc-soc', fin: 60000, reg: 'HIGH (72h GDPR / continuous monitoring SLA)', rep: 'HIGH (Blind spot during active incident)', mtpd: 2, rto: 1, rpo: 1, strat: 'Follow-the-sun US + 3 India SOC Pods (Bengaluru/Hyderabad/Pune) + Cloud SaaS SIEM.', bkp: 'Cloud-native redundant SaaS + S3 archive' },
  ];
  for (const b of bias) {
    await db.query(
      `INSERT OR IGNORE INTO grc_bia_records (id, process_id, financial_impact_per_hour, regulatory_impact, reputational_impact, mtpd_hours, rto_hours, rpo_hours, recovery_strategy, backup_frequency, last_reviewed_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [b.id, b.pid, b.fin, b.reg, b.rep, b.mtpd, b.rto, b.rpo, b.strat, b.bkp, daysAgo(22)]
    );
  }

  const bcTests = [
    { id: 'bct-1', code: 'BCT-2026-01', title: 'Payment Settlement Multi-Region RDS Failover Drill', type: 'FAILOVER', pid: 'proc-payments', scen: 'Simulated AWS us-east-1 regional outage during peak settlement window.', trto: 2, arto: 1.6, out: 'PASSED', less: 'DNS TTL switch completed in 96 minutes; automated read-replica promotion reduced manual runbook delay by 25 min.', at: daysAgo(35) },
    { id: 'bct-2', code: 'BCT-2026-02', title: 'Executive Ransomware & GDPR 72h Crisis Tabletop Exercise', type: 'TABLETOP', pid: 'proc-portal', scen: 'Simultaneous finance workstation ransomware and customer data extortion demand.', trto: 2, arto: 2.5, out: 'PASSED_WITH_GAPS', less: 'SOC containment met 30-min target, but Legal/PR breach notification draft took 45 min over target; updated template.', at: daysAgo(19) },
    { id: 'bct-3', code: 'BCT-2026-03', title: 'AWS Backup Vault Lock Immutable Ledger Restore Validation', type: 'BACKUP_RESTORE', pid: 'proc-payments', scen: 'Point-in-time recovery of corrupted ledger archive into isolated clean VPC.', trto: 2, arto: 0.7, out: 'PASSED', less: 'Integrity checksum verified 100% match in 42 minutes with zero data loss.', at: daysAgo(32) },
  ];
  for (const bt of bcTests) {
    await db.query(
      `INSERT OR IGNORE INTO grc_bc_tests (id, test_code, title, test_type, process_id, scenario, target_rto_hours, achieved_rto_hours, outcome, lessons_learned, conducted_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [bt.id, bt.code, bt.title, bt.type, bt.pid, bt.scen, bt.trto, bt.arto, bt.out, bt.less, bt.at]
    );
  }

  const campaigns = [
    { id: 'awr-1', code: 'TRN-2026-Q4', title: 'Annual Information Security, GRC & Data Handling Certification', topic: 'GRC_BASICS', aud: 'All Meridian FinTech Workforce (US & India)', tot: 420, comp: 405, phish: 0, due: isoDate(15), st: 'ACTIVE' },
    { id: 'awr-2', code: 'PHISH-2026-11', title: 'Executive Wire & Fake Okta MFA Fatigue Phishing Simulation', topic: 'PHISHING', aud: 'Finance, Engineering & Support Staff', tot: 420, comp: 420, phish: 3.1, due: isoDate(-5), st: 'COMPLETED' },
    { id: 'awr-3', code: 'TRN-PRIV-2026', title: 'GDPR Privacy, Data Minimization & 72h Breach Escalation', topic: 'PRIVACY_GDPR', aud: 'Customer Support, Product & Data Engineering', tot: 185, comp: 171, phish: 0, due: isoDate(10), st: 'ACTIVE' },
    { id: 'awr-4', code: 'TRN-IAM-2026', title: 'Secure Cloud Engineering: OIDC, Zero Static Keys & Secret Scanning', topic: 'CLOUD_IAM', aud: 'Cloud Platform & Software Engineering', tot: 96, comp: 84, phish: 0, due: isoDate(7), st: 'ACTIVE' },
  ];
  for (const cm of campaigns) {
    await db.query(
      `INSERT OR IGNORE INTO grc_awareness_campaigns (id, campaign_code, title, topic, target_audience, total_assigned, completed_count, phish_click_rate_pct, due_date, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [cm.id, cm.code, cm.title, cm.topic, cm.aud, cm.tot, cm.comp, cm.phish, cm.due, cm.st]
    );
  }

  // 17. Privacy Data Inventory (ROPA) & Data Breach Register
  const privRecords = [
    { id: 'prv-1', code: 'ROPA-001', act: 'Online Banking Customer Onboarding & KYC Verification', pid: 'proc-portal', cats: ['Full Name', 'Email/Phone', 'Government ID / SSN', 'Account Numbers', 'Auth Telemetry'], sens: 1, basis: 'CONTRACT', subj: 'Retail & Merchant Banking Customers (US/EU)', aid: 'ast-app-portal', vid: 'vnd-aws', xfer: 'US-East AWS (EU Standard Contractual Clauses executed)', ret: '7 years post account closure (AML/Financial statute)', flow: 'Customer Browser -> CloudFront TLS 1.3 -> Partner API GW -> Encrypted RDS/S3 (AWS KMS)', dpia: 'COMPLETED', rev: isoDate(-25) },
    { id: 'prv-2', code: 'ROPA-002', act: 'Merchant Payment Settlement & Reconciliation Exports', pid: 'proc-payments', cats: ['Tokenized PAN', 'Bank Routing', 'Transaction Amounts', 'Merchant Tax ID'], sens: 1, basis: 'CONTRACT', subj: 'Merchant Partners & Cardholders', aid: 'ast-s3-ledger', vid: 'vnd-stripe', xfer: 'US/EU via Stripe PCI Level 1 encrypted rails', ret: '7 years (Tax & PCI settlement audit requirement)', flow: 'EC2 Payment GW -> Stripe Token Vault -> S3 Encrypted Ledger -> Snowflake Analytics', dpia: 'IN_PROGRESS', rev: isoDate(-60) },
    { id: 'prv-3', code: 'ROPA-003', act: 'Workforce Identity, HR Payroll & Access Governance', pid: 'proc-cloud-iam', cats: ['Employee PII', 'SSN/PAN', 'Role Entitlements', 'SSO Logs'], sens: 1, basis: 'LEGAL_OBLIGATION', subj: 'US & India Employees and Contractors', aid: 'ast-end-fin09', vid: 'vnd-okta', xfer: 'US <-> India (Intra-group DPA + SCCs)', ret: 'Employment duration + 5 years', flow: 'HRIS -> Okta SSO -> AWS IAM / Sumo Logic SIEM', dpia: 'COMPLETED', rev: isoDate(-40) },
  ];
  for (const pr of privRecords) {
    await db.query(
      `INSERT OR IGNORE INTO grc_privacy_inventory (id, record_code, activity_name, business_process_id, data_categories_json, contains_sensitive_pii, lawful_basis, data_subjects, storage_asset_id, processor_vendor_id, cross_border_transfers, retention_period, data_flow_summary, dpia_status, last_retention_review)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
      [pr.id, pr.code, pr.act, pr.pid, JSON.stringify(pr.cats), pr.sens, pr.basis, pr.subj, pr.aid, pr.vid, pr.xfer, pr.ret, pr.flow, pr.dpia, pr.rev]
    );
  }

  await db.query(
    `INSERT OR IGNORE INTO grc_data_breaches (id, breach_code, title, linked_incident_id, affected_records_est, data_types, regulator_notification_required, notification_deadline_72h, status, dpo_notes, detected_at)
     VALUES ('brch-1','BRCH-2026-01','Attempted Encrypted Ledger Exfiltration via Unsanctioned Cloud Storage','inc-104',0,'Merchant Settlement Ledger Archive (Blocked by Netskope DLP)',0,$1,'CONTAINED','Netskope DLP blocked the 4.8 GB upload before egress completion; forensic verification confirmed zero external disclosure. Documented under GDPR Art. 33(5) internal breach register.',$2)`,
    [daysFromNow(2), daysAgo(1)]
  );

  // 18. Key Risk Indicators (KRIs)
  const kris = [
    { id: 'kri-1', code: 'KRI-001', name: 'Open Critical/High Risks Above Appetite (Residual > 10)', rid: 'rsk-1', src: 'LIVE_RISKS', val: 3, unit: 'risks', g: 0, a: 2, r: 3, tr: 'WORSENING' },
    { id: 'kri-2', code: 'KRI-002', name: 'Overdue Critical/High Vulnerabilities Past SLA', rid: 'rsk-3', src: 'LIVE_VULNS', val: 2, unit: 'CVEs', g: 0, a: 1, r: 2, tr: 'STABLE' },
    { id: 'kri-3', code: 'KRI-003', name: 'Open Critical AWS & Wiz Cloud Findings', rid: 'rsk-2', src: 'LIVE_CLOUD', val: 3, unit: 'findings', g: 0, a: 1, r: 3, tr: 'STABLE' },
    { id: 'kri-4', code: 'KRI-004', name: 'SOC Operational SLA Compliance Rate', rid: 'rsk-6', src: 'LIVE_SLA', val: 94.4, unit: '%', g: 95, a: 88, r: 80, tr: 'IMPROVING' },
    { id: 'kri-5', code: 'KRI-005', name: 'Critical/High Vendors with Overdue Reviews or Expiring Certs', rid: 'rsk-5', src: 'LIVE_VENDORS', val: 3, unit: 'vendors', g: 0, a: 1, r: 3, tr: 'WORSENING' },
    { id: 'kri-6', code: 'KRI-006', name: 'Workforce Phishing Simulation Click Rate', rid: 'rsk-4', src: 'LIVE_TRAINING', val: 3.1, unit: '%', g: 3, a: 5, r: 8, tr: 'IMPROVING' },
  ];
  for (const k of kris) {
    await db.query(
      `INSERT OR IGNORE INTO grc_kris (id, kri_code, name, linked_risk_id, metric_source, current_value, unit, green_threshold, amber_threshold, red_threshold, trend, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [k.id, k.code, k.name, k.rid, k.src, k.val, k.unit, k.g, k.a, k.r, k.tr, now]
    );
  }
}
