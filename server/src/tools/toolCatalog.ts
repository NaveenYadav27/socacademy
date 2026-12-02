export interface ToolLabDef {
  id: string;
  title: string;
  scenario: string;
  instructions: string[];
  expectedOutcome: string;
  validationHint: string;
  sampleAction?: string;
}

export interface ToolQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ToolCurriculumMeta {
  toolId: string;
  name: string;
  route: string;
  category: 'VENDOR_TOOL' | 'CORE_FOUNDATION';
  tagline: string;
  mode: 'SIMULATED';
  beginnerConcepts: string;
  architecture: string;
  components: { name: string; role: string }[];
  enterpriseUseCases: string[];
  guidedDemoSteps: string[];
  socLeadResponsibilities: string[];
  interviewQuestions: { q: string; a: string }[];
  labs: ToolLabDef[];
  assessment: ToolQuizQuestion[];
}

export const TOOL_CATALOG: ToolCurriculumMeta[] = [
  {
    toolId: 'sumo-logic',
    name: 'Sumo Logic SIEM Lab',
    route: '/tools/sumo-logic',
    category: 'VENDOR_TOOL',
    tagline: 'Enterprise Log Search, Field Extraction, Cloud SIEM Signals/Insights, Monitors & Detection Tuning',
    mode: 'SIMULATED',
    beginnerConcepts:
      'Sumo Logic ingests cloud, identity, endpoint, DNS, and firewall logs into indexed partitions tagged by _sourceCategory so analysts can search, aggregate, correlate Signals into Entity Insights, and tune noisy rules.',
    architecture:
      'Log Sources (Okta, AWS CloudTrail, DNS, Firewall, EDR, Payments App) → Installed & Hosted Collectors → Field Extraction Rules (FERs) → Indexed Partitions → Scheduled Searches / Monitors → Cloud SIEM Signals → Entity Insights → SOC Triage.',
    components: [
      { name: 'Hosted & Installed Collectors', role: 'Agentless cloud sources (S3/HTTP/Cloud Syslog) and host agents.' },
      { name: 'Source Categories (_sourceCategory)', role: 'Hierarchical metadata scoping queries and retention tiers.' },
      { name: 'Field Extraction & Parsing', role: 'Normalizes raw JSON/syslog into structured searchable fields.' },
      { name: 'Scheduled Searches & Monitors', role: 'Automated sliding-window queries emitting SIEM alerts.' },
      { name: 'Cloud SIEM Signals & Insights', role: 'Clusters correlated Signals around a single user/host Entity.' },
    ],
    enterpriseUseCases: [
      'Detecting AWS IAM privilege escalation and rogue access key minting from anomalous ASNs.',
      'Identifying distributed Okta/VPN brute-force campaigns and MFA push fatigue.',
      'Correlating multi-source DNS C2 beaconing, endpoint PowerShell, and firewall egress.',
    ],
    guidedDemoSteps: [
      'Run `_sourceCategory=corp/auth/okta | where status="FAILURE" | count by user, source_ip` in the interactive Query Editor.',
      'Switch to the Cloud SIEM Signals & Insights tab to see correlated entity clusters.',
      'Save a Scheduled Search or Tuned Exclusion Rule and escalate a confirmed threat directly into SOC LEAD OS Alerts.',
    ],
    socLeadResponsibilities: [
      'Monitor collector ingestion health so silent telemetry dropouts never blind the SOC.',
      'Audit L1 alert closures and approve only narrowly scoped false-positive suppressions.',
      'Prioritize L3 detection engineering sprints to close MITRE ATT&CK gaps.',
    ],
    interviewQuestions: [
      { q: 'What is the difference between a Signal and an Insight in Sumo Logic Cloud SIEM?', a: 'A Signal is a single rule match on a normalized Record; an Insight clusters multiple Signals sharing an Entity (user/IP/host) once cumulative severity exceeds threshold, dramatically lowering alert fatigue.' },
      { q: 'How do you tune a noisy scanner rule without creating a detection blind spot?', a: 'Validate via approved change ticket, then scope an exclusion matching at least 2–3 verified attributes (exact scanner IP + service account + approved window) rather than disabling the rule globally.' },
    ],
    labs: [
      { id: 'sumo-lab-1', title: 'Failed Login Investigation', scenario: 'Investigate Okta authentication failures targeting Meridian finance/sales users.', instructions: ['Run `_sourceCategory=corp/auth/okta | where status="FAILURE"` in Query Editor.', 'Identify which user had 7 MFA push retries followed by impossible travel.', 'Click Validate Lab once you have queried the auth logs.'], expectedOutcome: 'Isolated jmartinez@meridianfintech.com MFA fatigue & failed login burst.', validationHint: 'Run a query against corp/auth/okta.', sampleAction: '_sourceCategory=corp/auth/okta | where status="FAILURE" | count by user, source_ip' },
      { id: 'sumo-lab-2', title: 'Brute-Force Detection', scenario: 'Aggregate high-velocity SSH/API login failures to distinguish attacker IPs.', instructions: ['Run an aggregation query using `| count by source_ip` over auth/app logs.', 'Create a Scheduled Search or Monitor alerting on >= 5 failures.'], expectedOutcome: 'Active Brute-Force Monitor saved in Sumo Logic artifacts.', validationHint: 'Use count by and save a Monitor or Scheduled Search.', sampleAction: '_sourceCategory=prod/app/payments | where status="401" | count by source_ip | sort by _count desc' },
      { id: 'sumo-lab-3', title: 'Privileged Account Monitoring', scenario: 'Hunt unauthorized AWS IAM AttachUserPolicy & CreateAccessKey activity.', instructions: ['Query `_sourceCategory=prod/aws/cloudtrail` for AttachUserPolicy or CreateAccessKey.', 'Escalate the finding into live SOC LEAD OS SIEM Alerts.'], expectedOutcome: 'Confirmed aws-prod-iam-ci-deployer escalation from 185.220.101.47.', validationHint: 'Search prod/aws/cloudtrail for AttachUserPolicy.', sampleAction: '_sourceCategory=prod/aws/cloudtrail | where eventName="AttachUserPolicy"' },
      { id: 'sumo-lab-4', title: 'Suspicious IP Investigation', scenario: 'Pivot across Firewall, DNS, and CloudTrail logs for external IP 185.220.101.47.', instructions: ['Search `185.220.101.47` across all source categories.', 'Inspect raw JSON fields and ASN reputation.'], expectedOutcome: 'Mapped full cross-source footprint of Tor exit 185.220.101.47.', validationHint: 'Search 185.220.101.47 with _sourceCategory=*.', sampleAction: '_sourceCategory=* "185.220.101.47"' },
      { id: 'sumo-lab-5', title: 'Correlated Security Events', scenario: 'Review Cloud SIEM Insights grouping multi-stage attacks by Entity.', instructions: ['Open Signals & Insights tab and inspect Entity `aws-prod-iam-ci-deployer` and `WKSTN-FIN-0942`.', 'Verify how multiple Signals elevate into a P1 Insight.'], expectedOutcome: 'Correlated multi-tactic kill chain validated.', validationHint: 'Inspect Signals & Insights and validate.', sampleAction: '_sourceCategory=corp/edr/endpoint | count by host, mitre' },
      { id: 'sumo-lab-6', title: 'Detection Rule Tuning', scenario: 'Eliminate Rapid7 internal scanner false positives safely.', instructions: ['Inspect scanner traffic from 10.42.2.15 in firewall logs.', 'Save a scoped TUNING_RULE excluding only 10.42.2.15 + svc-rapid7-scanner.'], expectedOutcome: 'Scoped tuning rule created without disabling port-sweep detection.', validationHint: 'Save an artifact of type TUNING_RULE.', sampleAction: '_sourceCategory=corp/net/firewall | where source_ip!="10.42.2.15"' },
      { id: 'sumo-lab-7', title: 'SOC Dashboard Creation', scenario: 'Build a live operational threat summary dashboard panel.', instructions: ['Run an aggregation query by `_sourceCategory` or `severity`.', 'Save it as a DASHBOARD artifact.'], expectedOutcome: 'Persistent SOC operational dashboard created.', validationHint: 'Save an artifact of type DASHBOARD.', sampleAction: '_sourceCategory=* | count by severity' },
    ],
    assessment: [
      { id: 'sumo-q1', question: 'Which Sumo Logic collector is best for ingesting AWS CloudTrail logs directly from S3 without managing EC2 agents?', options: ['Installed Collector', 'Hosted Collector with AWS S3/CloudTrail Source', 'Manual CSV upload', 'Local Syslog file tail'], correctIndex: 1, explanation: 'Hosted Collectors provide serverless cloud-to-cloud ingestion directly from AWS S3.' },
      { id: 'sumo-q2', question: 'Why should analysts scope queries with `_sourceCategory=...` before piping into aggregations?', options: ['It deletes old logs', 'It narrows index scan scope for fast P1 investigation performance', 'It disables field extraction', 'It bypasses RBAC'], correctIndex: 1, explanation: 'Metadata scoping dramatically accelerates search speed during time-critical P1 triage.' },
    ],
  },
  {
    toolId: 'wiz',
    name: 'Wiz Cloud Security Lab',
    route: '/tools/wiz',
    category: 'VENDOR_TOOL',
    tagline: 'Agentless CSPM, Cloud Security Graph, Toxic Attack Paths & Risk Prioritization',
    mode: 'SIMULATED',
    beginnerConcepts:
      'Wiz scans multi-account cloud APIs and workload disk snapshots agentlessly, mapping Network Exposure + Vulnerabilities + IAM Identity + Sensitive Data into a Security Graph that exposes Toxic Combinations.',
    architecture:
      'AWS APIs + Agentless Disk Snapshots → Wiz Security Graph Engine → Toxic Combination Attack Paths → Prioritized Cloud Findings → Asset Owner Remediation & Exception Governance.',
    components: [
      { name: 'Cloud Asset Inventory', role: 'Unified catalog of EC2, S3, IAM Users/Roles, Security Groups, and Accounts.' },
      { name: 'Security Graph & Attack Paths', role: 'Visualizes multi-hop compromise chains from internet to crown-jewel data.' },
      { name: 'Identity Risk Analysis', role: 'Resolves effective IAM permissions across policies, roles, and cross-account trusts.' },
      { name: 'Exposure & Workload Engine', role: 'Correlates internet reachability with unpatched CVEs and IMDSv1 exposure.' },
    ],
    enterpriseUseCases: [
      'Breaking internet-exposed SSRF → IMDSv1 → IAM Role → Production S3 attack paths.',
      'Detecting and remediating public financial ledger S3 buckets within minutes of IaC drift.',
      'Governing time-bound engineering exceptions with compensating CloudTrail detections.',
    ],
    guidedDemoSteps: [
      'Inspect the interactive Wiz Security Graph & Attack Paths tab to trace Public Exposure → Vulnerable EC2 → Admin IAM → S3 Ledger.',
      'Filter findings by Identity Risk, Public Exposure, or Critical severity.',
      'Assign an owner or update remediation status—syncing directly with SOC LEAD OS Module 03.',
    ],
    socLeadResponsibilities: [
      'Focus Engineering on the top 3–5 Toxic Attack Paths instead of dumping 1,000 flat misconfigurations.',
      'Enforce strict time-bound exception approvals with compensating SIEM monitoring.',
      'Track Cloud Posture Score trajectory in Monthly Service Reviews (MBR).',
    ],
    interviewQuestions: [
      { q: 'How does Wiz Security Graph change SOC prioritization compared to traditional CSPM?', a: 'Instead of flat lists of isolated misconfigurations, Wiz connects exposure, exploitable CVEs/secrets, effective IAM permissions, and sensitive data to highlight Toxic Combinations that represent real breach paths.' },
    ],
    labs: [
      { id: 'wiz-lab-1', title: 'Public S3 Exposure Investigation', scenario: 'Audit public ledger bucket WIZ-7702 and verify remediation controls.', instructions: ['Filter Wiz findings for PUBLIC_EXPOSURE.', 'Inspect WIZ-7702 and assign remediation owner / status.'], expectedOutcome: 'Public S3 exposure prioritized with Block Public Access remediation.', validationHint: 'Review WIZ-7702 and submit lab validation.' },
      { id: 'wiz-lab-2', title: 'Excessive IAM Permissions Analysis', scenario: 'Trace wildcard AdministratorAccess blast radius on WIZ-7701.', instructions: ['Inspect WIZ-7701 in Wiz Security Graph.', 'Identify effective access to Secrets Manager and S3.'], expectedOutcome: 'Confirmed privilege escalation path to production secrets.', validationHint: 'Inspect Identity Risks & Attack Path 1.' },
      { id: 'wiz-lab-3', title: 'Vulnerable EC2 Workload (IMDSv1)', scenario: 'Investigate internet-facing EC2 payment gateway running OpenSSL CVE + IMDSv1.', instructions: ['Inspect WIZ-7714 and confirm IMDSv2 + AMI patch recommendation.'], expectedOutcome: 'Workload prioritized for immediate IMDSv2 enforcement.', validationHint: 'Inspect WIZ-7714.' },
      { id: 'wiz-lab-4', title: 'Internet-Exposed Resource (SSH 0.0.0.0/0)', scenario: 'Audit Security Group sg-0f884a22c91-pay-gw exposing port 22 globally.', instructions: ['Inspect WIZ-7705 and prioritize migration to AWS SSM Session Manager.'], expectedOutcome: 'Eliminated unrestricted internet SSH exposure.', validationHint: 'Inspect WIZ-7705.' },
      { id: 'wiz-lab-5', title: 'Cloud Attack-Path Analysis', scenario: 'Trace full 4-hop attack path from ALB ingress to S3 ledger exfiltration.', instructions: ['Open Security Graph tab, explore all 4 hops, and identify the highest-leverage breaking control.'], expectedOutcome: 'Identified IMDSv2 + Least-Privilege IAM + S3 Public Access Block as chain breakers.', validationHint: 'Inspect Security Graph tab.' },
      { id: 'wiz-lab-6', title: 'Critical Cloud Risk Prioritization & Exception', scenario: 'Prioritize active critical findings and adjudicate cross-account role exception WIZ-7711.', instructions: ['Review WIZ-7711 exception request and make a documented governance decision.'], expectedOutcome: 'Risk-ordered cloud action plan + audited exception.', validationHint: 'Update or adjudicate a Wiz finding.' },
    ],
    assessment: [
      { id: 'wiz-q1', question: 'What makes a Wiz "Toxic Combination" Critical compared to an isolated misconfiguration?', options: ['It has a red icon', 'It chains Internet Exposure + Exploitable Vulnerability/Secret + Excessive IAM + Sensitive Data', 'It occurs only in dev accounts', 'It requires an agent install'], correctIndex: 1, explanation: 'Chained exposure, exploitability, identity blast radius, and sensitive data create immediate breach probability.' },
    ],
  },
  {
    toolId: 'netskope',
    name: 'Netskope SSE / CASB Lab',
    route: '/tools/netskope',
    category: 'VENDOR_TOOL',
    tagline: 'Secure Web Gateway (SWG), Inline CASB, Shadow IT Discovery (CCI) & Cloud DLP Exfiltration',
    mode: 'SIMULATED',
    beginnerConcepts:
      'Netskope delivers Security Service Edge (SSE) inspecting encrypted web and SaaS traffic via SWG, instance-aware CASB, Shadow IT scoring (Cloud Confidence Index), and DLP policies.',
    architecture:
      'Endpoint Steering Client → Netskope Cloud POP (TLS Decrypt) → SWG + Inline CASB + DLP Engine → Policy Action (Allow / Coach / Block) → Sumo Logic SIEM & Incident Command.',
    components: [
      { name: 'Secure Web Gateway (SWG)', role: 'Inspects HTTPS web traffic and blocks newly registered malware/C2 domains.' },
      { name: 'Inline & API CASB', role: 'Distinguishes Corporate vs Personal SaaS instances (e.g., Corporate vs Personal Google Drive).' },
      { name: 'Cloud DLP Engine', role: 'Detects PII, SSNs, source code, and financial ledger archives leaving enterprise control.' },
      { name: 'Shadow IT & CCI Scoring', role: 'Scores unsanctioned SaaS/GenAI apps 0–100 by enterprise security posture.' },
    ],
    enterpriseUseCases: [
      'Blocking 4.8 GB financial ledger exfiltration to Personal Mega.nz (NSK-8801 / INC-2026-0415).',
      'Coaching developers pasting source code into unsanctioned Shadow AI websites (NSK-8803).',
      'Stopping HR PII CSV uploads to personal Dropbox accounts (NSK-8806).',
    ],
    guidedDemoSteps: [
      'Filter Netskope telemetry by DLP, CASB, SWG, and SHADOW_IT.',
      'Inspect low-CCI risky apps (Mega.nz CCI 38, PasteGen.io CCI 29, cdn-update-sync.xyz CCI 12).',
      'Apply policy actions (Block / Coach) or escalate confirmed exfiltration straight into SOC LEAD OS Incidents.',
    ],
    socLeadResponsibilities: [
      'Roll out DLP progressively (Monitor → User Coaching → Block) to protect business productivity.',
      'Escalate confirmed regulated PII/financial exfiltration immediately to Client CISO & Legal Counsel.',
      'Review Shadow IT top-risk app trends during Monthly Service Reviews.',
    ],
    interviewQuestions: [
      { q: 'Why is CASB Instance Awareness essential for enterprise cloud security?', a: 'Organizations sanction Corporate Google Drive/M365 while needing to block uploads to Personal instances of the exact same SaaS app; instance-aware inline CASB inspects tenant headers to enforce that boundary cleanly.' },
    ],
    labs: [
      { id: 'ns-lab-1', title: 'Unauthorized Cloud Storage Upload', scenario: 'Investigate NSK-8802 (Merchant Pricing Contracts uploaded to Personal Google Drive).', instructions: ['Filter CASB events and inspect NSK-8802.', 'Apply BLOCKED policy action and document user verification.'], expectedOutcome: 'Personal cloud upload blocked and investigation updated.', validationHint: 'Take policy action on NSK-8802.' },
      { id: 'ns-lab-2', title: 'Sensitive Data Exfiltration', scenario: 'Investigate NSK-8801 (4.8 GB encrypted ledger archive to Mega.nz) & NSK-8806 (HR SSN CSV to Dropbox).', instructions: ['Filter DLP events, inspect file sizes & policies, and escalate NSK-8806 into SOC LEAD OS Alerts/Incidents.'], expectedOutcome: 'Exfiltration blocked and escalated with Legal/CISO scope.', validationHint: 'Escalate a DLP event to SOC LEAD OS.' },
      { id: 'ns-lab-3', title: 'Shadow IT Identification', scenario: 'Discover unsanctioned file-sharing and AI code-paste tools.', instructions: ['Filter SHADOW_IT events and identify apps with CCI < 50 (PasteGen.io, WeTransfer).'], expectedOutcome: 'Cataloged high-risk Shadow IT apps for governance block/coaching.', validationHint: 'Inspect SHADOW_IT tab and take action on NSK-8803 or NSK-8805.' },
      { id: 'ns-lab-4', title: 'Risky SaaS Application', scenario: 'Evaluate low-CCI PasteGen.io source code paste (NSK-8803).', instructions: ['Inspect user sokafor@meridianfintech.com upload of auth_token_signing_snippet.ts.', 'Block app and notify AppSec.'], expectedOutcome: 'Source code leakage vector contained.', validationHint: 'Update NSK-8803 status/action.' },
      { id: 'ns-lab-5', title: 'DLP Policy Violation', scenario: 'Triage HR-PII-SSN-EXACT-MATCH alert NSK-8806.', instructions: ['Verify user device context and confirm automated DLP block held.', 'Escalate for HR/Privacy review.'], expectedOutcome: 'Confirmed zero SSN egress and logged compliance audit.', validationHint: 'Investigate/escalate NSK-8806.' },
      { id: 'ns-lab-6', title: 'Suspicious User Activity (SWG Malware)', scenario: 'Correlate NSK-8804 SWG download from cdn-update-sync.xyz with ransomware incident INC-2026-0413.', instructions: ['Filter SWG events and inspect WKSTN-FIN-0942 download of invoice_viewer_update.dll.'], expectedOutcome: 'Linked initial malware dropper delivery to P1 Incident INC-2026-0413.', validationHint: 'Inspect NSK-8804 and validate.' },
    ],
    assessment: [
      { id: 'ns-q1', question: 'What does a Netskope Cloud Confidence Index (CCI) score of 29 indicate about a SaaS application?', options: ['Enterprise-hardened SOC 2 certified app', 'High-risk Shadow IT application with poor security/audit/data-protection controls', 'Internal corporate VPN', 'Zero latency'], correctIndex: 1, explanation: 'Low CCI scores highlight unsanctioned, high-risk apps lacking encryption, audit logs, or enterprise governance.' },
    ],
  },
  {
    toolId: 'rapid7',
    name: 'Rapid7 InsightVM Lab',
    route: '/tools/rapid7',
    category: 'VENDOR_TOOL',
    tagline: 'Asset Discovery, Vulnerability Scanning Simulation, Risk Scoring, Remediation Projects & Verification',
    mode: 'SIMULATED',
    beginnerConcepts:
      'Rapid7 InsightVM discovers enterprise assets, runs authenticated vulnerability scans, computes Real Risk scores (combining CVSS + active exploits + malware kits), manages engineering remediation projects, and verifies fixes.',
    architecture:
      'Scan Engines → Enterprise Asset Discovery → Authenticated CVE Assessment → Real Risk Prioritization → Jira Remediation Projects → Rescan Verification → Executive Aging Reports.',
    components: [
      { name: 'Asset Inventory & Discovery', role: 'Tracks production gateways, EC2 hosts, and corporate endpoints with criticality.' },
      { name: 'Vulnerability Scan Engine', role: 'Runs full audit or targeted zero-day verification scans on demand.' },
      { name: 'Risk Scoring & Aging', role: 'Highlights actively exploited KEV/high-CVSS CVEs and overdue SLA days.' },
      { name: 'Remediation Projects & Verification', role: 'Creates Jira tickets for owners and rescans before closing.' },
    ],
    enterpriseUseCases: [
      'Running targeted emergency verification scans on Partner API Gateway for CVE-2025-21904.',
      'Tracking overdue P1/P2 vulnerability aging across business units.',
      'Enforcing independent scan verification (FIXED → VERIFIED → CLOSED).',
    ],
    guidedDemoSteps: [
      'Launch a simulated Rapid7 Scan against Production Assets and inspect the newly recorded scan history.',
      'Sort vulnerabilities by Risk Score & Overdue status.',
      'Create a linked Jira remediation ticket or run a Verification Rescan on fixed finding VULN-304.',
    ],
    socLeadResponsibilities: [
      'Never rely on CVSS alone—prioritize actively exploited (KEV) internet-facing production CVEs.',
      'Escalate overdue critical vulnerabilities to Engineering VPs during Weekly Operational Reviews.',
      'Mandate rescan verification before closing any Critical/High vulnerability.',
    ],
    interviewQuestions: [
      { q: 'Why does Rapid7 Real Risk scoring outperform raw CVSS sorting for SOC Leads?', a: 'CVSS ignores whether an exploit exists in the wild or is used by ransomware kits. Real Risk weights active exploitation, exploit maturity, and age so Engineering fixes genuine breach vectors first.' },
    ],
    labs: [
      { id: 'r7-lab-1', title: 'Scan Enterprise Assets', scenario: 'Trigger an authenticated Rapid7 vulnerability scan on production assets.', instructions: ['Use the Run Vulnerability Scan panel to launch a targeted or full production scan.', 'Verify the scan appears in Scan History.'], expectedOutcome: 'New Rapid7 scan completed and logged in DB.', validationHint: 'Click Launch Simulated Scan.' },
      { id: 'r7-lab-2', title: 'Identify Critical Vulnerabilities', scenario: 'Filter for CVSS >= 9.0 actively exploited vulnerabilities.', instructions: ['Filter severity CRITICAL and inspect VULN-301 (CVE-2025-21904) and VULN-302.'], expectedOutcome: 'Isolated active P1 vulnerability exposure.', validationHint: 'Filter CRITICAL and inspect VULN-301.' },
      { id: 'r7-lab-3', title: 'Investigate CVE Findings', scenario: 'Review business impact, exploitability, and affected repo/app for CVE-2025-21904.', instructions: ['Inspect VULN-301 details and linked asset Meridian Partner API Gateway.'], expectedOutcome: 'Documented public JWT auth bypass impact.', validationHint: 'Inspect VULN-301.' },
      { id: 'r7-lab-4', title: 'Prioritize Remediation & Open Jira', scenario: 'Create a linked engineering Jira remediation project ticket.', instructions: ['Click Create Jira Ticket on an unlinked vulnerability (e.g., VULN-305).'], expectedOutcome: 'Linked SEC-* Jira ticket created in shared DB.', validationHint: 'Create a Jira ticket from Rapid7 Lab.' },
      { id: 'r7-lab-5', title: 'Track Overdue Vulnerabilities', scenario: 'Identify overdue CVEs past remediation SLA and log SOC Lead follow-up.', instructions: ['Check Overdue Aging metric and verify VULN-301 / VULN-303 follow-up accountability.'], expectedOutcome: 'Overdue engineering follow-up recorded.', validationHint: 'Inspect overdue items.' },
      { id: 'r7-lab-6', title: 'Verify a Fixed Vulnerability', scenario: 'Run a verification rescan to confirm remediation on VULN-304.', instructions: ['Click Verify Fix (Rescan) on VULN-304 to transition it to VERIFIED in the live DB.'], expectedOutcome: 'VULN-304 verified and Executive Dashboard count updated.', validationHint: 'Click Verify Fix on VULN-304.' },
    ],
    assessment: [
      { id: 'r7-q1', question: 'Engineering marks a Critical Rapid7 finding FIXED in Jira. What must the SOC do before closing it?', options: ['Close it immediately based on Slack message', 'Execute a targeted Rapid7 verification rescan to confirm production remediation', 'Delete the asset from Rapid7', 'Downgrade CVSS to 3.0'], correctIndex: 1, explanation: 'Independent verification rescans prove the patch reached production and eliminated the flaw.' },
    ],
  },
  {
    toolId: 'github-security',
    name: 'GitHub Advanced Security Lab',
    route: '/tools/github-security',
    category: 'VENDOR_TOOL',
    tagline: 'Code Scanning (CodeQL), Secret Scanning, Dependabot Alerts, PR Security Gates & Vulnerable Code Review',
    mode: 'SIMULATED',
    beginnerConcepts:
      'GitHub Advanced Security (GHAS) shifts security left directly inside developer repositories via CodeQL Code Scanning (SAST), Secret Scanning (catching leaked AWS/API keys), Dependabot vulnerable dependency alerts, and Pull Request security checks.',
    architecture:
      'Git Push / Pull Request → GHAS Secret Push Protection + CodeQL SAST + Dependabot Graph → Security Advisories & PR Block → Developer Remediation → SOC / AppSec Verification.',
    components: [
      { name: 'Secret Scanning', role: 'Detects hardcoded AWS keys, GitHub tokens, and private keys before/after commit.' },
      { name: 'Code Scanning (CodeQL)', role: 'Static semantic analysis catching SQLi (CWE-89), XSS (CWE-79), and auth flaws.' },
      { name: 'Dependabot Alerts', role: 'Monitors package manifests (package.json/requirements.txt) for vulnerable CVEs.' },
      { name: 'PR Security Review', role: 'Blocks insecure code from merging into production main branches.' },
    ],
    enterpriseUseCases: [
      'Catching committed production AWS key AKIA4X99812KSIMULATED in scripts/deploy_tokens.py (GHAS-SEC-101).',
      'Blocking SQL injection in ledgerQuery.ts during PR #198 review (GHAS-CODE-204).',
      'Upgrading vulnerable jsonwebtoken 8.5.1 via Dependabot advisory (GHAS-DEP-309).',
    ],
    guidedDemoSteps: [
      'Browse the Repository Inventory and inspect vulnerable source code lines in GHAS-SEC-101, GHAS-CODE-204, and GHAS-DEP-309.',
      'Validate a finding, create a linked Jira remediation ticket for the developer owner, and verify remediation.',
    ],
    socLeadResponsibilities: [
      'Treat leaked production cloud secrets in GHAS as P1 emergencies (automated bots scrape & exploit leaked keys in <3 minutes).',
      'Partner with VP Engineering to enable Secret Scanning Push Protection and PR security merge gates.',
      'Track developer remediation SLAs alongside Rapid7 findings.',
    ],
    interviewQuestions: [
      { q: 'GHAS Secret Scanning detects a production AWS key pushed to a private repo 5 minutes ago. Is deleting the commit enough?', a: 'No! Once committed, treat the credential as permanently compromised. Immediately revoke/rotate the AWS key in IAM, check CloudTrail for unauthorized usage during the exposure window, scrub git history, and enable GHAS Push Protection + OIDC roles.' },
    ],
    labs: [
      { id: 'ghas-lab-1', title: 'Hardcoded Credential Detection', scenario: 'Triage GHAS-SEC-101 hardcoded AWS key in meridian-org/auth-token-service.', instructions: ['Inspect vulnerable code in scripts/deploy_tokens.py line 14.', 'Validate the secret leak and assign Jira / trigger key revocation workflow.'], expectedOutcome: 'Hardcoded AWS secret validated and escalated.', validationHint: 'Validate or create Jira ticket on GHAS-SEC-101.' },
      { id: 'ghas-lab-2', title: 'SQL Injection Finding', scenario: 'Inspect CWE-89 SQL string interpolation in PR #198 (ledgerQuery.ts).', instructions: ['Open GHAS-CODE-204, review the vulnerable snippet & parameterized remediation, and validate finding.'], expectedOutcome: 'SQLi PR finding triaged and assigned to Nadia Alvarez.', validationHint: 'Validate GHAS-CODE-204.' },
      { id: 'ghas-lab-3', title: 'Insecure Dependency Identification', scenario: 'Triage Dependabot critical alert GHAS-DEP-309 (jsonwebtoken 8.5.1).', instructions: ['Inspect package.json snippet and review upgrade guidance to >= 9.0.2.'], expectedOutcome: 'Dependency CVE linked to SEC-8841 remediation.', validationHint: 'Inspect GHAS-DEP-309.' },
      { id: 'ghas-lab-4', title: 'Code Scanning Triage', scenario: 'Separate true-positive injection findings from false positives.', instructions: ['Review PR numbers, CWE IDs, and developer owners across repositories.'], expectedOutcome: 'Triaged CodeQL queue with clear ownership.', validationHint: 'Update status on any GHAS finding.' },
      { id: 'ghas-lab-5', title: 'Secret Exposure Investigation', scenario: 'Connect GHAS-SEC-101 leaked key AKIA4X99812KSIMULATED to CloudTrail & INC-2026-0412.', instructions: ['Cross-reference exposed key ID with Incident INC-2026-0412 / AWS IAM Console.'], expectedOutcome: 'Linked source-code leak to live AWS IAM incident.', validationHint: 'Review GHAS-SEC-101 and validate.' },
      { id: 'ghas-lab-6', title: 'Remediation Verification', scenario: 'Verify fixed code and close finding with documented evidence.', instructions: ['Mark a validated finding as VERIFIED_CLOSED with verification notes.'], expectedOutcome: 'Audited closure recorded in DB.', validationHint: 'Set any GHAS finding to VERIFIED_CLOSED.' },
    ],
    assessment: [
      { id: 'ghas-q1', question: 'What is the FIRST immediate action when GHAS Secret Scanning flags a leaked production AWS Access Key?', options: ['Wait until next sprint', 'Immediately revoke/rotate the key in AWS IAM and audit CloudTrail for abuse', 'Just hide the alert in GitHub UI', 'Rename the repository'], correctIndex: 1, explanation: 'Revocation and CloudTrail audit must happen immediately; removing code alone does not invalidate the exposed credential.' },
    ],
  },
  {
    toolId: 'aws-security',
    name: 'AWS Enterprise Security Lab',
    route: '/tools/aws-security',
    category: 'VENDOR_TOOL',
    tagline: 'Multi-Account AWS Console: IAM, CloudTrail, CloudWatch, EC2, S3, VPC, SGs, NACLs, KMS, Config, GuardDuty & Security Hub',
    mode: 'SIMULATED',
    beginnerConcepts:
      'Enterprise AWS defense centers on Identity (IAM Users/Groups/Roles/Policies/Keys/MFA), Network Boundaries (VPC/Security Groups/NACLs), Data Controls (S3/KMS), and Continuous Detection (CloudTrail/CloudWatch/Config/GuardDuty/Security Hub).',
    architecture:
      'Multi-Account AWS Orgs (Prod · Staging · Shared-Sec) → IAM & SCP Guardrails → VPC/EC2/S3/KMS Workloads → Multi-Region CloudTrail + GuardDuty + Config + Security Hub → Sumo Logic SIEM.',
    components: [
      { name: 'IAM (Users, Groups, Roles, Policies, Keys, MFA)', role: 'Controls authentication, least privilege, and temporary STS federation.' },
      { name: 'CloudTrail & CloudWatch', role: 'Immutable API audit trail and metric/log alerting.' },
      { name: 'VPC, Security Groups, NACLs & EC2', role: 'Stateful/stateless network perimeters and IMDSv2 compute hardening.' },
      { name: 'S3 & KMS', role: 'Object storage public-access blocks and Customer Managed Key encryption.' },
      { name: 'Config, GuardDuty & Security Hub', role: 'Drift compliance, ML threat detection, and unified CIS/FSBP scoring.' },
    ],
    enterpriseUseCases: [
      'Investigating CloudTrail AttachUserPolicy & CreateAccessKey events across accounts.',
      'Auditing IAM JSON policies for wildcard `"Action": "*"` / `"Resource": "*"`.',
      'Detecting 0.0.0.0/0 SSH Security Groups and public S3 bucket policies.',
    ],
    guidedDemoSteps: [
      'Switch between Production (4829-1102-8831), Staging, and Shared-Security accounts.',
      'Explore IAM Policy JSON, CloudTrail Event Explorer, S3 Public Access status, Security Groups, KMS, Config, GuardDuty, and Security Hub tabs.',
      'Execute a safe simulated containment action (e.g., Quarantine Access Key or Enable S3 Public Access Block) and verify audit trail logging.',
    ],
    socLeadResponsibilities: [
      'Enforce Multi-Region CloudTrail, hardware Root MFA, and AWS Organizations SCPs.',
      'Lead AWS IAM containment decisions without disrupting production workloads unnecessarily.',
      'Drive Cloud Platform Engineering to eliminate static IAM keys in favor of OIDC roles.',
    ],
    interviewQuestions: [
      { q: 'What is the difference between an AWS Security Group and a Network ACL?', a: 'Security Groups operate at the instance/ENI level, are stateful (return traffic automatically allowed), and support Allow rules only. Network ACLs operate at the subnet level, are stateless (must allow both inbound & outbound), and support both Allow and explicit Deny rules evaluated in rule-number order.' },
    ],
    labs: [
      { id: 'aws-lab-1', title: 'Investigate Unauthorized IAM Activity', scenario: 'Audit aws-prod-iam-ci-deployer in Prod account 4829-1102-8831.', instructions: ['Open IAM Explorer tab and inspect user aws-prod-iam-ci-deployer.', 'Inspect its attached AdministratorAccess policy and simulated key revocation.'], expectedOutcome: 'Identified compromised IAM user and quarantined access key (simulated).', validationHint: 'Run simulated remediation on IAM user/key.' },
      { id: 'aws-lab-2', title: 'Analyze CloudTrail Events', scenario: 'Filter CloudTrail events for AttachUserPolicy, CreateAccessKey, and ConsoleLogin.', instructions: ['Open CloudTrail Explorer tab and search for `185.220.101.47` or `Root`.'], expectedOutcome: 'Isolated anomalous IAM and Root console API calls.', validationHint: 'Explore CloudTrail tab and validate.' },
      { id: 'aws-lab-3', title: 'Identify Excessive Privileges', scenario: 'Review IAM Policy JSON for wildcard `"Action": "*"` and `s3:*`.', instructions: ['Inspect IAM Policies and Roles for missing ExternalId and wildcard actions.'], expectedOutcome: 'Flagged AdministratorAccess & wildcard s3:* for least-privilege scoping.', validationHint: 'Inspect IAM Policies tab.' },
      { id: 'aws-lab-4', title: 'Investigate Public S3 Buckets', scenario: 'Audit meridian-prod-ledger-exports-s3 Public Access Block & bucket policy.', instructions: ['Open S3 & KMS tab, inspect Principal "*" policy, and trigger simulated Block Public Access remediation.'], expectedOutcome: 'Simulated S3 lockdown applied & logged.', validationHint: 'Trigger simulated S3 remediation.' },
      { id: 'aws-lab-5', title: 'Identify Insecure Security Groups', scenario: 'Audit VPC Security Group sg-0f884a22c91-pay-gw allowing 0.0.0.0/0 on port 22.', instructions: ['Open VPC / SG / EC2 tab and inspect unrestricted SSH rule + IMDSv1 host.'], expectedOutcome: 'Flagged open SSH and IMDSv1 for remediation.', validationHint: 'Inspect VPC/SG tab.' },
      { id: 'aws-lab-6', title: 'Investigate Suspicious Access Keys', scenario: 'Audit rogue key AKIA4X99812KSIMULATED and 248-day aged ETL key.', instructions: ['Inspect Access Keys table for keys > 90 days old or minted from anomalous IPs.'], expectedOutcome: 'Identified stale & rogue keys for rotation/deactivation.', validationHint: 'Review Access Keys & deactivate simulated key.' },
      { id: 'aws-lab-7', title: 'Prioritize GuardDuty & Security Hub Misconfigurations', scenario: 'Review GuardDuty threats, AWS Config non-compliant rules, and Security Hub score.', instructions: ['Open GuardDuty / Config / Security Hub tab and prioritize critical findings.'], expectedOutcome: 'Prioritized cloud remediation roadmap aligned with business impact.', validationHint: 'Inspect Security Hub tab and validate.' },
    ],
    assessment: [
      { id: 'aws-q1', question: 'Why must CloudTrail be enabled as a Multi-Region Trail in enterprise AWS accounts?', options: ['To reduce storage costs', 'Because attackers frequently spin up IAM/EC2/crypto resources in unused regions (e.g., ap-southeast-1) to evade single-region monitoring', 'Because IAM only works in us-west-2', 'It disables GuardDuty'], correctIndex: 1, explanation: 'Multi-region trails guarantee visibility into every AWS region globally.' },
    ],
  },
  {
    toolId: 'jira',
    name: 'Jira Security Service Management Lab',
    route: '/tools/jira',
    category: 'VENDOR_TOOL',
    tagline: 'Security Projects (SOC-* / SEC-*), Issue Workflows, SLA Tracking, Escalations, Comments & Weekly Ticket Reporting',
    mode: 'SIMULATED',
    beginnerConcepts:
      'Jira Security Service Management serves as the auditable system of record connecting confidential SOC incidents (`SOC-*`), engineering vulnerability fixes (`SEC-*`), and security change requests with clear assignees, priorities, SLAs, comments, and audit history.',
    architecture:
      'SIEM / Rapid7 / Wiz / GHAS → Jira Issue Creation (SOC-* Restricted vs SEC-* Engineering) → Workflow Transitions (OPEN → IN_PROGRESS → WAITING_ENGINEERING → RESOLVED → CLOSED) → Audit History & WBR Reports.',
    components: [
      { name: 'Confidential SOC Project (SOC-*)', role: 'RBAC-restricted project for active P1/P2 breach investigations.' },
      { name: 'Engineering Remediation Project (SEC-*)', role: 'Collaborative queue tracking CVE and AWS remediation owners & due dates.' },
      { name: 'Comments, Attachments & Audit Trail', role: 'Immutable evidence chain for SOC 2 / ISO 27001 / PCI audits.' },
      { name: 'Weekly Ticket Reporting', role: 'Summarizes open backlog, SLA aging, and closure velocity by priority.' },
    ],
    enterpriseUseCases: [
      'Creating a P1 Incident ticket and assigning an L2/L3 specialist with SLA tracking.',
      'Tracking engineering vulnerability remediation (`SEC-8841`) with documented follow-up comments.',
      'Exporting weekly security ticket reports for Client Governance WBR.',
    ],
    guidedDemoSteps: [
      'Create a new P1 Incident or Vulnerability ticket directly inside the live shared `jira_tickets` table.',
      'Transition workflow status, reassign owner, add evidence comments/attachments, and generate the Weekly Security Ticket Report.',
    ],
    socLeadResponsibilities: [
      'Enforce single named owner + due date + priority on every security ticket.',
      'Audit "Waiting on Engineering" queues twice weekly and escalate overdue P1/P2s.',
      'Prevent premature ticket closures lacking independent verification evidence.',
    ],
    interviewQuestions: [
      { q: 'How do you prevent security remediation tickets from rotting in "Waiting on Engineering" indefinitely?', a: 'Enforce explicit contractual due dates by severity, review aging >14 days in Weekly Operational Reviews, partner on compensating controls (WAF/SCP) when sprints slip, and escalate overdue P1/P2 tickets transparently to Engineering VPs and the CISO.' },
    ],
    labs: [
      { id: 'jira-lab-1', title: 'Create a P1 Incident Ticket', scenario: 'Log a new P1 security incident in the restricted SOC project.', instructions: ['Use the Create Issue form with Type=INCIDENT and Priority=P1.', 'Confirm the new SOC-* key persists in the live queue.'], expectedOutcome: 'New P1 SOC-* incident ticket persisted in SQL DB.', validationHint: 'Create a P1 INCIDENT ticket.' },
      { id: 'jira-lab-2', title: 'Assign an L2 Investigation', scenario: 'Assign ownership of an open ticket to an L2 analyst.', instructions: ['Select a ticket and update Assignee to Rohan Kulkarni or Ananya Iyer, moving status to IN_PROGRESS.'], expectedOutcome: 'Updated assignee and IN_PROGRESS status persisted.', validationHint: 'Update assignee & status on any ticket.' },
      { id: 'jira-lab-3', title: 'Escalate an Incident', scenario: 'Escalate priority to P1 and log an executive escalation comment.', instructions: ['Select an active ticket, add an escalation comment with attachment reference, and set Priority=P1.'], expectedOutcome: 'Documented escalation comment saved in ticket history.', validationHint: 'Add a comment to any Jira ticket.' },
      { id: 'jira-lab-4', title: 'Create Vulnerability Remediation Tickets', scenario: 'Open a SEC-* remediation ticket assigned to Application Engineering.', instructions: ['Create a new issue with Type=VULNERABILITY assigned to Maya Lin or Devon Brooks.'], expectedOutcome: 'Engineering remediation ticket created.', validationHint: 'Create a VULNERABILITY ticket.' },
      { id: 'jira-lab-5', title: 'Track Engineering Actions', scenario: 'Move a ticket to WAITING_ENGINEERING and log a follow-up comment.', instructions: ['Select SEC-8841 or another vulnerability ticket and add an engineering follow-up comment.'], expectedOutcome: 'Follow-up trail recorded for WBR audit.', validationHint: 'Add comment on a ticket.' },
      { id: 'jira-lab-6', title: 'Verify Ticket Closure', scenario: 'Transition a verified ticket to RESOLVED / CLOSED with closure note.', instructions: ['Add verification evidence comment and transition status to CLOSED.'], expectedOutcome: 'Audited ticket closure completed.', validationHint: 'Transition a ticket to RESOLVED or CLOSED.' },
      { id: 'jira-lab-7', title: 'Prepare a Weekly Security Ticket Report', scenario: 'Compile live ticket breakdown by priority, type, and status for WBR.', instructions: ['Open the Weekly Ticket Report tab and inspect live calculated stats.'], expectedOutcome: 'Weekly security ticket metrics verified.', validationHint: 'Inspect Weekly Report summary.' },
    ],
    assessment: [
      { id: 'jira-q1', question: 'Why should confidential P1 Incident tickets be separated from Engineering Remediation tickets in Jira?', options: ['Jira only allows 5 tickets per project', 'To protect sensitive breach forensics/insider details via strict RBAC while keeping engineering vulnerability fixes visible to Dev teams', 'To hide SLAs', 'Because engineers cannot use Jira'], correctIndex: 1, explanation: 'Role-scoped project separation maintains need-to-know breach confidentiality.' },
    ],
  },
  {
    toolId: 'python',
    name: 'Python SOC Automation Lab',
    route: '/tools/python',
    category: 'CORE_FOUNDATION',
    tagline: 'Safe Sandboxed Python Execution: JSON/CSV, Regex, Log Parsing, REST APIs, Alert Enrichment, SLA & Report Automation',
    mode: 'SIMULATED',
    beginnerConcepts:
      'SOC Leads use Python to parse messy logs with regex/JSON, enrich suspicious IPs against threat intel, calculate UTC SLA breaches, and automate daily executive & vulnerability aging reports.',
    architecture:
      'Preloaded SOC Datasets (siem_alerts.json, auth_logs.log, vulnerabilities.csv, sla_policies.json) → Sandboxed Python Script Editor → Safe Execution Engine → Structured Output & Validation.',
    components: [
      { name: 'JSON & CSV Processors', role: 'Parses SIEM API payloads and Rapid7/GHAS exports cleanly.' },
      { name: 'Regex Log Parser', role: 'Extracts IPs, users, and status codes from unstructured syslog/auth logs.' },
      { name: 'UTC SLA Engine', role: 'Computes exact elapsed minutes using timezone.utc and .total_seconds().' },
      { name: 'Executive Report Generators', role: 'Automates Daily SOC Reports, Incident Summaries, and Vuln Aging CSVs.' },
    ],
    enterpriseUseCases: [
      'Detecting brute-force IPs automatically from raw auth.log files using regex.',
      'Computing live SLA breaches in UTC across US/India shifts without manual spreadsheets.',
      'Generating executive daily SOC & overdue vulnerability aging summaries.',
    ],
    guidedDemoSteps: [
      'Pick any of the 7 preloaded practical SOC projects in the dropdown.',
      'Inspect or customize the Python code in the editor and click Run in Safe Sandbox.',
      'Inspect live stdout output against enterprise JSON/CSV/Log datasets and validate your labs.',
    ],
    socLeadResponsibilities: [
      'Enforce zero hardcoded credentials (`os.environ`) and HTTP timeouts on all SOC scripts.',
      'Review automation scripts for UTC timezone safety and deduplicated Jira/Slack notifications.',
    ],
    interviewQuestions: [
      { q: 'Why does `timedelta.seconds` cause a notorious bug in SOC vulnerability aging scripts?', a: 'Because `.seconds` only returns the remainder within a single day (0–86399) and discards whole days! Always use `.total_seconds()` for SLA and aging math.' },
    ],
    labs: [
      { id: 'py-lab-1', title: 'SIEM Alert Parser', scenario: 'Parse raw SIEM JSON alerts and filter CRITICAL/HIGH unassigned tickets.', instructions: ['Load Project 1 (SIEM Alert Parser) and click Run in Safe Sandbox.'], expectedOutcome: 'Extracted critical/high unassigned alert list.', validationHint: 'Run project `siem_parser`.' },
      { id: 'py-lab-2', title: 'Suspicious IP Enrichment', scenario: 'Cross-reference alert source IPs against threat intel ASN/risk dictionary.', instructions: ['Load Project 2 (Suspicious IP Enrichment) and run in sandbox.'], expectedOutcome: 'Enriched high-risk IPs (185.220.101.47, 45.134.26.191) with ASN & score.', validationHint: 'Run project `ip_enrichment`.' },
      { id: 'py-lab-3', title: 'Failed Login Detector (Regex)', scenario: 'Parse unstructured auth.log lines with Python regex to flag brute-force sources.', instructions: ['Load Project 3 (Failed Login Detector) and run in sandbox.'], expectedOutcome: 'Flagged attacking IP exceeding failed-login threshold.', validationHint: 'Run project `failed_login_detector`.' },
      { id: 'py-lab-4', title: 'SLA Breach Detector (UTC)', scenario: 'Calculate elapsed minutes in UTC against P1–P4 SLA policies.', instructions: ['Load Project 4 (SLA Breach Detector) and execute.'], expectedOutcome: 'Accurately listed breached and at-risk tickets in UTC.', validationHint: 'Run project `sla_breach_detector`.' },
      { id: 'py-lab-5', title: 'Vulnerability Aging Report (CSV)', scenario: 'Parse vulnerabilities CSV and group overdue items by engineering owner.', instructions: ['Load Project 5 (Vulnerability Aging Report) and execute.'], expectedOutcome: 'Generated overdue CVE aging summary by owner.', validationHint: 'Run project `vuln_aging_report`.' },
      { id: 'py-lab-6', title: 'Daily SOC Report Generator', scenario: 'Produce formatted daily executive KPI briefing from operational JSON.', instructions: ['Load Project 6 (Daily SOC Report Generator) and execute.'], expectedOutcome: 'Generated daily SOC shift summary report.', validationHint: 'Run project `daily_soc_report`.' },
      { id: 'py-lab-7', title: 'Incident Summary Generator', scenario: 'Compile CISO-ready incident executive brief from timeline and IOCs.', instructions: ['Load Project 7 (Incident Summary Generator) and execute.'], expectedOutcome: 'Generated formatted CISO incident advisory.', validationHint: 'Run project `incident_summary`.' },
    ],
    assessment: [
      { id: 'py-q1', question: 'Which Python method returns accurate elapsed duration across multiple days for SLA and vulnerability aging calculations?', options: ['delta.seconds', 'delta.total_seconds()', 'delta.microseconds', 'str(delta)[:2]'], correctIndex: 1, explanation: 'total_seconds() includes full days whereas .seconds truncates anything past 24 hours.' },
    ],
  },
  {
    toolId: 'linux',
    name: 'Linux Security Operations Terminal',
    route: '/tools/linux',
    category: 'CORE_FOUNDATION',
    tagline: 'Interactive Browser Linux Terminal: Auth Logs, Processes, Services, Sockets, Permissions, Users & Cron Forensics',
    mode: 'SIMULATED',
    beginnerConcepts:
      'Most cloud workloads, bastions, and security appliances run Linux. SOC analysts must rapidly inspect `/var/log/auth.log`, running processes (`ps`/`top`), open sockets (`ss`/`netstat`), services (`systemctl`/`journalctl`), cron persistence, and unauthorized accounts (`/etc/passwd`).',
    architecture:
      'Compromised Production Linux Bastion (`prod-bastion-01.corp.meridian`) Virtual Filesystem + Process Table + Systemd + Socket Table → Safe Sandboxed Shell Interpreter.',
    components: [
      { name: 'Auth & System Logs', role: '/var/log/auth.log, /var/log/syslog, journalctl for SSH brute force & sudo forensics.' },
      { name: 'Process & Persistence Inspection', role: 'ps, top, /etc/crontab, systemctl to spot hidden miners or reverse shells.' },
      { name: 'Network Socket Forensics', role: 'ss / netstat / ip addr to detect unauthorized C2 outbound connections.' },
      { name: 'Users & Permissions', role: '/etc/passwd, /etc/group, chmod, chown, useradd, passwd for rogue UID 0 / backdoor accounts.' },
    ],
    enterpriseUseCases: [
      'Investigating SSH brute force and rogue user creation (`svc_backdoor`) in `/var/log/auth.log`.',
      'Spotting suspicious hidden process `/tmp/.hidden_miner` communicating to C2 IP `185.220.101.47:4444`.',
      'Auditing cron persistence in `/etc/crontab` and hardening permissions with `chmod`/`chown`.',
    ],
    guidedDemoSteps: [
      'Run `grep "Failed password" /var/log/auth.log` to identify the brute-force source IP.',
      'Run `ps aux` and `ss -tulpn` to discover the malicious process and outbound C2 socket.',
      'Run `cat /etc/passwd` and `cat /etc/crontab` to identify persistence backdoors.',
    ],
    socLeadResponsibilities: [
      'Coach L1/L2 analysts to preserve volatile process/socket output BEFORE killing processes or rebooting.',
      'Verify unauthorized accounts and cron persistence are fully eradicated before recovery.',
    ],
    interviewQuestions: [
      { q: 'You suspect a Linux production server is compromised. What are your first 5 read-only triage commands?', a: '1) `ps aux` (suspicious processes/paths like /tmp); 2) `ss -tulpn` (active C2 sockets & listening ports); 3) `grep -E "Accepted|Failed|useradd" /var/log/auth.log` (unauthorized SSH/account creation); 4) `cat /etc/crontab` & `systemctl list-units --type=service` (persistence); 5) `find /tmp /var/tmp -type f` (dropped payloads).' },
    ],
    labs: [
      { id: 'lnx-lab-1', title: 'Investigate Failed SSH Authentication', scenario: 'Identify the attacker IP brute-forcing SSH in /var/log/auth.log.', instructions: ['Run `grep "Failed" /var/log/auth.log` or `cat /var/log/auth.log` in the terminal.', 'Confirm the attacking IP (103.149.86.21) and subsequent accepted login.'], expectedOutcome: 'Located SSH brute-force IP and unauthorized login timestamp.', validationHint: 'Run grep or cat on /var/log/auth.log.' },
      { id: 'lnx-lab-2', title: 'Identify Suspicious Processes', scenario: 'Find the hidden malicious binary running out of /tmp.', instructions: ['Run `ps aux` or `top` in the terminal.', 'Identify PID 4812 (`/tmp/.hidden_miner` / reverse shell).'], expectedOutcome: 'Identified rogue process PID 4812 running from /tmp.', validationHint: 'Run `ps aux` or `top`.' },
      { id: 'lnx-lab-3', title: 'Review System Logs & Services', scenario: 'Inspect journalctl and systemctl for unauthorized service persistence.', instructions: ['Run `journalctl -u sshd` and `systemctl status cron` or `cat /var/log/syslog`.'], expectedOutcome: 'Reviewed systemd & syslog persistence indicators.', validationHint: 'Run `journalctl` or `systemctl`.' },
      { id: 'lnx-lab-4', title: 'Investigate Unauthorized Account Creation', scenario: 'Detect rogue backdoor user added to /etc/passwd and sudo group.', instructions: ['Run `cat /etc/passwd` or `grep backdoor /etc/passwd` and `cat /etc/group`.'], expectedOutcome: 'Identified unauthorized account `svc_backdoor` in sudoers.', validationHint: 'Inspect `/etc/passwd`.' },
      { id: 'lnx-lab-5', title: 'Diagnose Network Connectivity & C2 Socket', scenario: 'Inspect interfaces and active TCP connections to spot C2 exfiltration.', instructions: ['Run `ip addr` and `ss -tulpn` (or `netstat -antp`).'], expectedOutcome: 'Confirmed outbound ESTABLISHED socket to 185.220.101.47:4444.', validationHint: 'Run `ss` or `netstat` and `ip`.' },
    ],
    assessment: [
      { id: 'lnx-q1', question: 'Which command displays active listening and established TCP/UDP sockets along with owning PIDs on modern Linux?', options: ['ls -la', 'ss -tulpn (or netstat -antp)', 'chmod 600', 'useradd -m'], correctIndex: 1, explanation: '`ss -tulpn` / `netstat -antp` exposes malicious outbound C2 connections and unauthorized listening backdoors.' },
    ],
  },
  {
    toolId: 'networking',
    name: 'Networking & Security Protocol Lab',
    route: '/tools/networking',
    category: 'CORE_FOUNDATION',
    tagline: 'TCP/IP & OSI Packet Flow, Enterprise Topology, Firewall Log Explorer, DNS Tunneling & TCP Connection Analysis',
    mode: 'SIMULATED',
    beginnerConcepts:
      'Every cyberattack traverses the network stack. Mastering OSI layers, TCP 3-way handshakes, TLS encryption, DNS queries, NAT, VPC subnets, proxies, VPNs, and firewall logs lets SOC analysts spot C2 beaconing, DNS tunneling, lateral SMB movement, and data exfiltration.',
    architecture:
      'Corporate Endpoint (10.18.94.42) → Corporate Proxy/SWG → Perimeter Firewall & NAT → Internet / AWS VPC Subnets (10.42.0.0/16) → Payment Gateway & External C2.',
    components: [
      { name: 'Interactive Packet Flow & OSI Stack', role: 'Visualizes L2–L7 encapsulation across NAT, Firewall, Proxy, and TLS.' },
      { name: 'Firewall Log Explorer', role: 'Filters ALLOW/DENY flows by port (22, 443, 445, 4444), bytes, and ASN.' },
      { name: 'DNS Query Explorer', role: 'Surfaces high-entropy DNS tunneling subdomains and newly registered C2 domains.' },
      { name: 'TCP Connection Visualizer', role: 'Inspects SYN/SYN-ACK/ACK handshakes, beaconing intervals, and RST anomalies.' },
    ],
    enterpriseUseCases: [
      'Spotting periodic HTTPS C2 beaconing to `cdn-update-sync.xyz` every 60 seconds.',
      'Identifying high-entropy Base64 DNS tunneling queries exfiltrating data over UDP/53.',
      'Detecting internal lateral SMB (TCP/445) scanning from compromised finance host `10.18.94.42`.',
    ],
    guidedDemoSteps: [
      'Explore the interactive Network Topology & Packet Flow visualizer.',
      'Filter Firewall Logs for DENY / suspicious ports (4444, 445, 22) and large outbound byte spikes.',
      'Inspect DNS Queries to spot hex-encoded DNS tunneling (`4d6572696469616e...exfil-dns.biz`).',
    ],
    socLeadResponsibilities: [
      'Ensure perimeter firewall egress filtering blocks unauthorized high ports (e.g., 4444) and direct external DNS.',
      'Correlate network flows with endpoint/cloud telemetry before approving firewall IP/domain blocks.',
    ],
    interviewQuestions: [
      { q: 'How do you identify DNS tunneling in DNS query logs?', a: 'Look for abnormally long high-entropy subdomains (Base64/hex encoded payloads), high query volume to a single newly registered root domain, unusual record types (TXT/NULL/CNAME bursts), and minimal TTL caching.' },
    ],
    labs: [
      { id: 'net-lab-1', title: 'Detect DNS Tunneling Exfiltration', scenario: 'Analyze enterprise DNS logs to isolate covert hex-encoded data exfiltration.', instructions: ['Open DNS Query Explorer and filter for `TXT` or `exfil-dns.biz`.'], expectedOutcome: 'Isolated high-entropy DNS tunneling domain exfil-dns.biz from 10.18.94.42.', validationHint: 'Inspect DNS Explorer and validate.' },
      { id: 'net-lab-2', title: 'Firewall C2 Beaconing & Port 4444', scenario: 'Investigate outbound firewall flows to external C2 IP 185.220.101.47.', instructions: ['Open Firewall Log Explorer and filter for `185.220.101.47` or port `4444`.'], expectedOutcome: 'Confirmed active reverse-shell egress and recommended perimeter block.', validationHint: 'Filter Firewall Logs.' },
      { id: 'net-lab-3', title: 'Lateral SMB Movement Detection', scenario: 'Spot internal port 445 sweep across 10.18.0.0/24 subnet.', instructions: ['Filter Firewall/TCP connections for port `445` originating from WKSTN-FIN-0942 (10.18.94.42).'], expectedOutcome: 'Confirmed ransomware lateral SMB scan.', validationHint: 'Inspect TCP Connections tab.' },
      { id: 'net-lab-4', title: 'TLS & Packet Flow Inspection', scenario: 'Trace packet traversal across Corporate NAT, Proxy, Firewall, and TLS 1.3 vs weak TLS 1.1.', instructions: ['Click through the interactive Packet Flow & Topology nodes.'], expectedOutcome: 'Verified OSI L3–L7 inspection boundaries.', validationHint: 'Explore Topology tab and validate.' },
    ],
    assessment: [
      { id: 'net-q1', question: 'Why is observing repeated TCP/445 SYN packets from a Finance workstation to 25 internal hosts a P1 alert?', options: ['Normal web browsing', 'Indicates active internal SMB lateral movement / ransomware propagation across corporate subnets', 'Standard DHCP lease renewal', 'Normal NTP time sync'], correctIndex: 1, explanation: 'Workstations rarely sweep dozens of hosts on SMB port 445; this is a hallmark of lateral movement and ransomware worms.' },
    ],
  },
  {
    toolId: 'sast-dast',
    name: 'SAST & DAST AppSec Lab',
    route: '/tools/sast-dast',
    category: 'CORE_FOUNDATION',
    tagline: 'White-Box SAST Source Analysis (SQLi, XSS, Secrets, Weak Crypto) + Black-Box DAST Runtime Web/API Scanning (OWASP Top 10)',
    mode: 'SIMULATED',
    beginnerConcepts:
      'SAST analyzes source code statically before deployment (catching SQLi, DOM XSS, hardcoded secrets, weak crypto, risky dependencies), while DAST probes running web/API apps dynamically (catching runtime SSRF, auth bypass, missing HSTS/CSP headers, weak TLS, and OWASP Top 10 flaws).',
    architecture:
      'Source Code (CI/CD SAST Scanner) + Live Web/API Runtime (DAST Active Scanner) → AppSec Triage & Validation → Jira Remediation Tickets → Security Rescan Closure.',
    components: [
      { name: 'SAST Source Analyzer', role: 'Inspects code lines for CWE-89 SQLi, CWE-79 XSS, CWE-798 Secrets, and CWE-327 Crypto.' },
      { name: 'DAST Runtime Web/API Scanner', role: 'Simulates OWASP Top 10 active tests against live HTTP endpoints, headers & TLS.' },
      { name: 'Validation & Jira Escalation', role: 'Confirms exploitability, eliminates false positives, and opens engineering SEC-* tickets.' },
    ],
    enterpriseUseCases: [
      'Preventing DOM XSS (`dangerouslySetInnerHTML`) and MD5/AES-ECB crypto from reaching production.',
      'Detecting live runtime SSRF hitting AWS EC2 IMDS (`169.254.169.254`) and missing HSTS/TLS 1.1.',
    ],
    guidedDemoSteps: [
      'Run the safe simulated DAST scan against `https://api.meridianfintech.com` to inspect runtime OWASP findings.',
      'Inspect SAST source-code snippets (`SAST-401`, `SAST-402`) and DAST HTTP payloads (`DAST-501`, `DAST-502`).',
      'Validate findings, create linked Jira remediation tickets, and verify closure.',
    ],
    socLeadResponsibilities: [
      'Correlate DAST runtime findings (like SSRF) with AWS posture (IMDSv1) to spot toxic cloud attack paths.',
      'Ensure SAST and DAST findings feed into the same prioritized vulnerability SLA workflow as Rapid7.',
    ],
    interviewQuestions: [
      { q: 'When do you need BOTH SAST and DAST in an enterprise AppSec program?', a: 'SAST sees inside source code early in CI/CD (finding exact line numbers for SQLi, weak crypto, hardcoded secrets) but misses runtime config flaws like missing HSTS, weak ALB TLS 1.1, or live SSRF routing. DAST tests the real deployed environment from an attacker’s perspective but lacks line-level code visibility. Together they cover the full SDLC.' },
    ],
    labs: [
      { id: 'appsec-lab-1', title: 'SAST DOM XSS & Weak Crypto Triage', scenario: 'Review SAST-401 (XSS) and SAST-402 (MD5/AES-ECB) source code.', instructions: ['Inspect vulnerable lines in LogSearchBanner.tsx and legacyHash.js.', 'Validate both findings and assign developer remediation.'], expectedOutcome: 'SAST findings validated and prioritized.', validationHint: 'Validate SAST-401 or SAST-402.' },
      { id: 'appsec-lab-2', title: 'DAST Runtime SSRF & OWASP Scan', scenario: 'Run a simulated DAST scan and investigate critical SSRF endpoint DAST-501.', instructions: ['Click Run Simulated DAST Scan and inspect the HTTP POST webhook payload hitting 169.254.169.254.', 'Create a linked Jira ticket for Devon Brooks.'], expectedOutcome: 'Runtime SSRF validated and linked to Jira.', validationHint: 'Create Jira ticket or validate DAST-501.' },
      { id: 'appsec-lab-3', title: 'Security Headers & Weak TLS Hardening', scenario: 'Review DAST-502 missing HSTS/CSP headers and TLS 1.1 downgrade risk.', instructions: ['Inspect DAST-502 response headers and mark verified once remediation plan is documented.'], expectedOutcome: 'TLS 1.2+/HSTS/CSP hardening tracked to closure.', validationHint: 'Update DAST-502 status.' },
    ],
    assessment: [
      { id: 'appsec-q1', question: 'Which vulnerability is typically caught by DAST rather than pure source-code SAST?', options: ['A hardcoded password variable in Python', 'Missing HTTP Strict-Transport-Security (HSTS) header and weak TLS 1.1 on the live production load balancer', 'MD5 import statement in a local JS file', 'Unused local variable'], correctIndex: 1, explanation: 'Runtime infrastructure/TLS/header misconfigurations only exist when the live application stack is deployed and probed by DAST.' },
    ],
  },
];

export function getToolCatalogItem(toolId: string): ToolCurriculumMeta | undefined {
  return TOOL_CATALOG.find((t) => t.toolId === toolId);
}
