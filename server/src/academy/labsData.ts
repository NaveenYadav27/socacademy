import type { PracticalLab } from './types.js';

export const PRACTICAL_LABS: PracticalLab[] = [
  {
    id: 'lab-00',
    code: 'LAB-00',
    moduleId: 'mod-00',
    title: 'Design a 24×7 US + India SOC Hierarchy & Escalation Accountability Matrix',
    difficulty: 'FOUNDATION',
    estimatedMinutes: 20,
    businessScenario:
      'Meridian FinTech just expanded to 24×7 global monitoring with 1 US SOC Lead, 4 India L1 analysts, 3 India L2 analysts, 2 India L3 engineers, and 1 IR Lead. Repeated confusion over who approves containment vs who tunes noisy SIEM rules caused two SLA misses last month.',
    environmentDescription:
      'Live SOC LEAD OS Team Management (Module 06) roster across US Command, India Pods Alpha/Bravo/Night Watch, and Global IR.',
    initialState:
      '11 operational profiles active across US and India shifts; active P1 incidents INC-2026-0412 and INC-2026-0413 running simultaneously.',
    taskObjectives: [
      'Inspect the 5-tier organizational structure in Module 06 (Team Management).',
      'Assign clear ownership boundaries between L1 triage, L2 correlation, L3 engineering, IR containment, and SOC Lead governance.',
      'Select the correct SOC Lead intervention when role boundaries break during a P1 shift.',
    ],
    instructions: [
      'Open Team Management (Module 06) to review the 11-member roster and shift pods.',
      'Identify which roles handle front-line acknowledgement vs deep forensics vs client executive governance.',
      'Complete the organizational accountability decision scenario below and submit for validation.',
    ],
    linkedOpsRoute: '/team',
    linkedOpsLabel: 'Open Team Management (Module 06)',
    linkedEntityHint: 'Inspect Marcus Vance (Lead), Elena Rostova (IR), Arjun Mehta (L3), Rohan Kulkarni (L2), Sneha Patel (L1)',
    simulationConfig: {
      interactivePrompt:
        'During US morning overlap, an L1 analyst is stuck debugging a Sumo Logic JSON parser while two P1 alerts sit unacknowledged, and an L3 engineer is manually closing P4 phishing spam. As SOC Lead, which operational restructuring fixes BOTH failures immediately?',
      decisionOptions: [
        {
          id: 'opt-a',
          label: 'Let L1 finish parser debugging for learning, and ask L3 to keep clearing P4 spam to boost ticket volume.',
          isCorrect: false,
          rationale: 'Violates tier discipline and directly causes P1 SLA breaches while wasting scarce L3 engineering capacity.',
        },
        {
          id: 'opt-b',
          label: 'Reassign Sumo Logic parser engineering to L3, return L1 immediately to P1/P2 front-line triage SLA protection, route P4 spam back to L1 queue, and schedule offline L1 coaching.',
          isCorrect: true,
          rationale: 'Restores clean tier accountability, protects contractual P1 MTTA SLAs, and maximizes L3 detection engineering leverage.',
        },
        {
          id: 'opt-c',
          label: 'Take over both the parser debugging and P4 spam triage yourself as SOC Lead.',
          isCorrect: false,
          rationale: 'Classic "Super-Analyst" anti-pattern—leaves incident command, escalation oversight, and client governance unstaffed.',
        },
      ],
    },
    expectedOutcome: 'Clean separation of L1/L2/L3/IR/SOC Lead responsibilities with zero P1 acknowledgement blind spots.',
    validationType: 'ORG_HIERARCHY_DECISION',
    hints: [
      'Protect L1 focus on P1/P2 acknowledgement & triage SLAs.',
      'Detection parsing and rule tuning belong strictly to L3 Security Engineers.',
    ],
    detailedExplanation:
      'High-performing 24×7 SOCs protect tier discipline relentlessly: L1 defends MTTA/triage speed, L2 handles correlated investigations, L3 owns deep forensics & detection engineering, IR leads major containment, and the SOC Lead orchestrates workload, escalations, and client delivery.',
  },
  {
    id: 'lab-02',
    code: 'LAB-02',
    moduleId: 'mod-02',
    title: 'Sumo Logic SIEM Investigation, Correlation & SOC Lead Escalation Triage',
    difficulty: 'OPERATIONAL',
    estimatedMinutes: 25,
    businessScenario:
      'Two unassigned high-severity Sumo Logic alerts just entered your live SIEM stream: SL-90433 (Impossible Travel VPN Login with 7 MFA push retries) and SL-90435 (AWS Root Console login attempt without MFA). Triage SLA countdowns are actively ticking.',
    environmentDescription:
      'Live Sumo Logic SIEM Operations console (Module 02) connected to the shared database, SLA engine, and Incident Command Center.',
    initialState:
      'Alerts SL-90433 and SL-90435 are sitting unassigned in NEW state; correlated IAM alerts SL-90411 and SL-90412 are escalated.',
    taskObjectives: [
      'Open SIEM Operations (Module 02) and inspect the raw JSON and enrichment payloads of SL-90433 and SL-90435.',
      'Assign an analyst OR escalate at least one unassigned alert in live SIEM Operations (verified directly against SQL DB!).',
      'Document an investigation note or justified severity decision.',
    ],
    instructions: [
      'Click "Open SIEM Operations" to launch Module 02.',
      'Select SL-90433 or SL-90435, inspect Raw Sumo Logic Event JSON (note pushRetries=7 / MFAUsed=No).',
      'Assign the alert to an available analyst (or escalate it to L2/L3 to create a linked Incident) and add an investigation note.',
      'Return here, select the right SOC Lead triage decision, and click Validate Lab (live DB check runs automatically).',
    ],
    linkedOpsRoute: '/siem',
    linkedOpsLabel: 'Open SIEM Operations (Module 02)',
    linkedEntityHint: 'Triage SL-90433 (Impossible Travel) or SL-90435 (AWS Root Login)',
    simulationConfig: {
      interactivePrompt:
        'An L1 analyst reviews SL-90433 (NYC → Lagos in 19 min, 7 MFA push retries before acceptance) and proposes closing it as "User probably using a travel VPN." As SOC Lead auditing this triage, what is your decision?',
      decisionOptions: [
        {
          id: 'opt-a',
          label: 'Approve closure—corporate employees frequently use personal VPNs.',
          isCorrect: false,
          rationale: '7 MFA push retries followed by acceptance from an anomalous country is textbook MFA Push Fatigue account takeover.',
        },
        {
          id: 'opt-b',
          label: 'Reject closure; escalate immediately to L2, assign an owner, initiate out-of-band user verification, and prepare Okta/VPN session revocation.',
          isCorrect: true,
          rationale: 'Protects against active credential + MFA fatigue compromise while gathering direct user verification.',
        },
        {
          id: 'opt-c',
          label: 'Suppress the impossible travel rule globally for 7 days.',
          isCorrect: false,
          rationale: 'Disabling impossible travel detection creates a severe identity compromise blind spot.',
        },
      ],
      codeOrQueryTemplate:
        '_sourceCategory=corp/okta/auth | json "actor.alternateId", "outcome.result", "debugContext.debugData.pushRetries" as user, res, retries | where retries >= 5',
    },
    expectedOutcome: 'Live SIEM alert assigned/escalated in DB + verified MFA fatigue escalation judgment.',
    validationType: 'ALERT_TRIAGE_LIVE',
    hints: [
      'Assign SL-90433 or SL-90435 to an analyst in Module 02 so live DB validation confirms your operational action.',
      'Look at `pushRetries: 7` inside the raw JSON of SL-90433 — that is a classic MFA fatigue attack indicator.',
    ],
    detailedExplanation:
      'SOC Leads never accept assumption-based closures ("probably VPN"). Combining impossible geo velocity with repeated MFA push failures is high-confidence credential compromise requiring immediate escalation and session containment.',
  },
  {
    id: 'lab-03',
    code: 'LAB-03',
    moduleId: 'mod-03',
    title: 'P1 Incident Command: Ransomware Containment, Approval Gate & Executive CISO Advisory',
    difficulty: 'LEAD_COMMAND',
    estimatedMinutes: 30,
    businessScenario:
      'P1 Incident INC-2026-0413 just fired on Treasury workstation WKSTN-FIN-0942 (vssadmin delete shadows /all /quiet). L3 Engineer Arjun Mehta collected the process tree and queued simulated EDR network isolation awaiting SOC Lead authorization.',
    environmentDescription:
      'Live Incident Command Center (Module 05) with simulated response approval gates, client advisory log, and immutable audit trail.',
    initialState:
      'INC-2026-0413 is in INVESTIGATING stage with pending approval actions (act-4 EDR Isolation, act-5 C2 Domain Block) and Client Notified = No.',
    taskObjectives: [
      'Open Incident Command Center (Module 05) and inspect INC-2026-0413 IOCs, Evidence, and Timeline.',
      'Approve at least one pending simulated containment action in Module 05 (verified live in DB!).',
      'Send an initial executive CISO advisory on INC-2026-0413 or INC-2026-0412 (verified live in DB!).',
    ],
    instructions: [
      'Click "Open Incident Command Center" and select INC-2026-0413.',
      'Review the SHA-256 dropper hash and C2 domain in Overview.',
      'Go to "Response Approvals & Escalation" and click Approve on simulated EDR Host Isolation.',
      'Go to "Client Comms & Handoff" and log an executive advisory to Meridian CISO Catherine Brooks.',
      'Return here, answer the Incident Commander decision check, and click Validate Lab.',
    ],
    linkedOpsRoute: '/incidents',
    linkedOpsLabel: 'Open Incident Command Center (Module 05)',
    linkedEntityHint: 'Incident INC-2026-0413 (WKSTN-FIN-0942 Ransomware Precursor)',
    simulationConfig: {
      interactivePrompt:
        'Treasury leadership asks you to wait 2 hours before isolating WKSTN-FIN-0942 because a payroll batch is running. What is the right SOC Lead Incident Commander decision?',
      decisionOptions: [
        {
          id: 'opt-a',
          label: 'Wait 2 hours so payroll finishes uninterrupted.',
          isCorrect: false,
          rationale: 'Active ransomware precursor (vssadmin shadow deletion) can encrypt mapped finance shares and spread via SMB within minutes.',
        },
        {
          id: 'opt-b',
          label: 'Approve immediate simulated EDR network isolation + perimeter C2 block, preserve process evidence, notify CISO & Treasury VP immediately, and coordinate clean backup workstation for payroll.',
          isCorrect: true,
          rationale: 'Contains lateral encryption blast radius immediately while proactively briefing business leadership on continuity.',
        },
        {
          id: 'opt-c',
          label: 'Immediately wipe and re-image the laptop without collecting process tree or C2 evidence.',
          isCorrect: false,
          rationale: 'Destroys forensic evidence needed to verify whether lateral movement or domain credential theft already occurred.',
        },
      ],
    },
    expectedOutcome: 'Containment action approved and client communication logged in live Incident Command DB.',
    validationType: 'INCIDENT_COMMAND_LIVE',
    hints: [
      'Make sure you are signed in as SOC Lead or IR Lead so you have `incidents:approve_response` permission.',
      'Click Approve on a pending action inside INC-2026-0413 (or INC-2026-0412) and log a Client Advisory message.',
    ],
    detailedExplanation:
      'Active ransomware precursors have the shortest time-to-catastrophe of any enterprise threat. Decisive network isolation preserves evidence while stopping lateral SMB encryption, paired with transparent executive communication.',
  },
  {
    id: 'lab-04',
    code: 'LAB-04',
    moduleId: 'mod-04',
    title: 'AWS CloudTrail & Wiz CSPM Risk Prioritization and Exception Governance',
    difficulty: 'LEAD_COMMAND',
    estimatedMinutes: 25,
    businessScenario:
      'Wiz CSPM and AWS CloudTrail have flagged critical production risks in account 4829-1102-8831: Public S3 ledger bucket (WIZ-7702), IAM wildcard user (WIZ-7701), and a cross-account IAM role exception request from Application Engineering (WIZ-7711).',
    environmentDescription:
      'Live Cloud Security Command Center (Module 03) calculating dynamic Cloud Posture Score from persistent findings.',
    initialState:
      '8 AWS/Wiz findings loaded; WIZ-7711 is in EXCEPTION_REQUESTED state awaiting SOC Lead adjudication.',
    taskObjectives: [
      'Open Cloud Security Command Center (Module 03) and inspect the toxic risks on account 4829-1102-8831.',
      'Review WIZ-7711 (Cross-Account Role missing ExternalId) and either Approve (with compensating CloudTrail monitoring) or Reject the exception in Module 03.',
      'Prioritize public S3 exposure WIZ-7702 and verify live posture score recalculation.',
    ],
    instructions: [
      'Open Cloud Security Command Center (Module 03).',
      'Inspect WIZ-7702 (Public S3 Bucket, Risk 98) and WIZ-7701 (IAM AdministratorAccess, Risk 96).',
      'Select WIZ-7711, document compensating control notes, and click Approve 14-Day Exception or Reject Exception.',
      'Return here, select the right cloud governance prioritization, and click Validate Lab.',
    ],
    linkedOpsRoute: '/cloud',
    linkedOpsLabel: 'Open Cloud Security Command Center (Module 03)',
    linkedEntityHint: 'Findings WIZ-7702 (S3 Public) & WIZ-7711 (Exception Request)',
    simulationConfig: {
      interactivePrompt:
        'You have 15 minutes with Cloud Infrastructure Director Devon Brooks. Which finding order reflects true enterprise risk prioritization?',
      decisionOptions: [
        {
          id: 'opt-a',
          label: '1) 248-day billing ETL key -> 2) Cross-account ExternalId -> 3) Public Production Financial Ledger S3 Bucket.',
          isCorrect: false,
          rationale: 'Leaves an actively internet-exposed production financial ledger bucket exposed while fixing lower-urgency hygiene items.',
        },
        {
          id: 'opt-b',
          label: '1) Public Production S3 Ledger Bucket (WIZ-7702) + Active Compromised IAM Admin User (WIZ-7701) -> 2) Root Hardware MFA & Internet SSH/IMDSv1 (WIZ-7705/7714) -> 3) Time-bound exception on WIZ-7711 with CloudTrail monitoring.',
          isCorrect: true,
          rationale: 'Eliminates immediate active breach/exfiltration exposure first, followed by attack-path breakers and governed time-bound exceptions.',
        },
      ],
    },
    expectedOutcome: 'Live cloud finding reviewed/adjudicated in DB + accurate Wiz attack-path prioritization.',
    validationType: 'CLOUD_IAM_LIVE',
    hints: [
      'In Module 03, click WIZ-7711 and submit an exception decision (or update a finding’s owner/status) so live DB verification detects your action.',
    ],
    detailedExplanation:
      'Effective Cloud Security Leadership focuses engineering urgency on active internet exposure + sensitive data + admin IAM blast radius, while governing temporary exceptions strictly with expiration dates and compensating SIEM detections.',
  },
  {
    id: 'lab-05',
    code: 'LAB-05',
    moduleId: 'mod-05',
    title: 'Vulnerability Triage, Overdue Engineering Escalation & Remediation Verification',
    difficulty: 'OPERATIONAL',
    estimatedMinutes: 25,
    businessScenario:
      'Rapid7 and DAST reported critical exposures on the Partner API Gateway: VULN-301 (CVE-2025-21904, CVSS 9.8, EXPLOITED_IN_WILD) is 2 days overdue, while Engineering marked VULN-304 (DAST SSRF -> IMDS) as FIXED and wants it closed before the WBR.',
    environmentDescription:
      'Live Vulnerability Management workspace (Module 04) linked to Executive Dashboard metrics and Audit Trail.',
    initialState:
      'VULN-301 is IN_PROGRESS and overdue; VULN-304 is FIXED / RETEST_REQUESTED awaiting SOC verification.',
    taskObjectives: [
      'Open Vulnerability Management (Module 04) and filter Overdue Only to inspect VULN-301 and VULN-303.',
      'Log an engineering follow-up note on VULN-301 OR verify/close fixed finding VULN-304 in Module 04 (verified live in DB!).',
      'Apply risk-based prioritization criteria (CVSS + EPSS/KEV + Exposure + Asset Criticality).',
    ],
    instructions: [
      'Open Vulnerability Management (Module 04).',
      'Select VULN-301 (CVE-2025-21904) and log an engineering escalation follow-up note.',
      'Select VULN-304 (DAST SSRF) and click Verify Fix to move it to VERIFIED_FIXED.',
      'Return here, complete the prioritization decision check, and click Validate Lab.',
    ],
    linkedOpsRoute: '/vulnerabilities',
    linkedOpsLabel: 'Open Vulnerability Management (Module 04)',
    linkedEntityHint: 'VULN-301 (Overdue P1 CVE) & VULN-304 (Fixed DAST SSRF)',
    simulationConfig: {
      interactivePrompt:
        'Engineering says they patched VULN-304 in code and asks you to mark it CLOSED immediately without waiting for a DAST verification scan. How should the SOC Lead respond?',
      decisionOptions: [
        {
          id: 'opt-a',
          label: 'Close it immediately to keep Engineering happy before the WBR.',
          isCorrect: false,
          rationale: 'Unverified fixes frequently fail to deploy to production or miss bypass variants, leaving the vulnerability live.',
        },
        {
          id: 'opt-b',
          label: 'Keep status at FIXED / RETEST_REQUESTED until Rapid7/DAST verification confirms remediation in production, then transition VERIFIED → CLOSED with scan evidence.',
          isCorrect: true,
          rationale: 'Preserves independent audit assurance and ensures the vulnerability is truly eradicated in production.',
        },
      ],
    },
    expectedOutcome: 'Live engineering follow-up or verification recorded in DB + verified risk-based vuln lifecycle governance.',
    validationType: 'VULN_TRIAGE_LIVE',
    hints: [
      'In Module 04, log a follow-up note on VULN-301 or click Verify Fix on VULN-304 before clicking Validate Lab.',
    ],
    detailedExplanation:
      'Independent verification (FIXED → VERIFIED → CLOSED) separates mature enterprise vulnerability management from checkbox security.',
  },
  {
    id: 'lab-06',
    code: 'LAB-06',
    moduleId: 'mod-06',
    title: 'Netskope CASB / DLP Exfiltration & Shadow IT Policy Violation Investigation',
    difficulty: 'OPERATIONAL',
    estimatedMinutes: 20,
    businessScenario:
      'Netskope inline DLP triggered two events: (1) A marketing analyst accidentally pasted a public brochure into an unsanctioned AI writer; (2) Service account svc-ledger-sync uploaded a 4.8 GB encrypted archive from production S3 to personal Mega.nz (INC-2026-0415).',
    environmentDescription:
      'Netskope DLP telemetry integrated with Sumo Logic SIEM (SL-90428) and Incident Command Center (INC-2026-0415).',
    initialState:
      'Alert SL-90428 and Incident INC-2026-0415 are active; Netskope adapter capabilities visible in Integration Readiness.',
    taskObjectives: [
      'Inspect INC-2026-0415 in Incident Command Center and review its Netskope DLP evidence.',
      'Differentiate benign Shadow IT coaching incidents from P1 regulated data exfiltration.',
      'Determine the exact multi-tool containment + legal escalation path.',
    ],
    instructions: [
      'Open Incident Command Center (Module 05) and review INC-2026-0415 (Data Exfiltration).',
      'Inspect the Netskope URL IOC, CloudTrail S3 correlation, and client executive bridge communication.',
      'Select the optimal SOC Lead response strategy below and submit.',
    ],
    linkedOpsRoute: '/incidents',
    linkedOpsLabel: 'Inspect INC-2026-0415 (Netskope DLP)',
    linkedEntityHint: 'Incident INC-2026-0415 & Alert SL-90428',
    simulationConfig: {
      interactivePrompt:
        'How should the SOC Lead handle BOTH Netskope events simultaneously?',
      decisionOptions: [
        {
          id: 'opt-a',
          label: 'Treat both identically as P1 breaches and lock out both accounts permanently.',
          isCorrect: false,
          rationale: 'Over-reacting to a non-sensitive public brochure wastes P1 focus and damages business trust.',
        },
        {
          id: 'opt-b',
          label: 'Handle the public brochure Shadow IT upload via Netskope user coaching + acceptable-use policy review, while treating the 4.8 GB Mega.nz financial ledger upload as P1 Data Exfiltration (block egress, revoke S3 presigned URLs, scope CloudTrail objects, notify CISO & Legal).',
          isCorrect: true,
          rationale: 'Applies proportional risk-based governance—swift P1 containment + regulatory scoping for sensitive data egress, pragmatic coaching for non-sensitive Shadow IT.',
        },
      ],
    },
    expectedOutcome: 'Demonstrated mastery of Netskope SWG/CASB/DLP triage and proportional data-exfiltration escalation.',
    validationType: 'NETSKOPE_DLP_DECISION',
    hints: [
      'Always evaluate data classification (Public vs Regulated Financial PII) and volume/intent.',
    ],
    detailedExplanation:
      'Netskope delivers maximum business value when paired with risk-tiered responses: automated coaching for low-risk Shadow IT and rapid P1 blocking + Legal/CISO escalation for regulated data exfiltration.',
  },
  {
    id: 'lab-07',
    code: 'LAB-07',
    moduleId: 'mod-07',
    title: 'Jira Security Operations: Confidential Incident vs Engineering Remediation Workflow',
    difficulty: 'FOUNDATION',
    estimatedMinutes: 15,
    businessScenario:
      'An auditor is reviewing your SOC Jira governance for SOC 2 Type II compliance and asks how you prevent insider tip-off on active breaches while holding Engineering accountable for overdue vulnerability fixes.',
    environmentDescription:
      'SOC LEAD OS linked Jira tickets (SOC-4102..4111 for Incidents, SEC-8841/8849 for Engineering Remediation) + Immutable Audit Log (Module 11).',
    initialState:
      '6 linked Jira tickets active across Incidents, Cloud Findings, and Vulnerabilities.',
    taskObjectives: [
      'Inspect linked Jira ticket keys across Incident Command (Module 05) and Vulnerability Management (Module 04).',
      'Verify RBAC & audit trail capture in Audit & Access Control (Module 11).',
      'Design a compliant Jira security project and closure control structure.',
    ],
    instructions: [
      'Review linked Jira keys (`SOC-4102`, `SEC-8841`, `SEC-8849`) across Modules 04 and 05.',
      'Evaluate the Jira workflow design question below and submit for validation.',
    ],
    linkedOpsRoute: '/audit',
    linkedOpsLabel: 'Inspect Immutable Audit Trail (Module 11)',
    linkedEntityHint: 'Jira Tickets SOC-4102, SEC-8841, SEC-8849 & Audit Logs',
    simulationConfig: {
      interactivePrompt:
        'Which Jira security operations architecture satisfies SOC 2 auditors AND keeps engineering remediation moving fast?',
      decisionOptions: [
        {
          id: 'opt-a',
          label: 'Put all active breaches and vulnerability tickets in one open company-wide board so everyone can comment and close tickets freely.',
          isCorrect: false,
          rationale: 'Exposes active breach forensics/PII to unauthorized staff and lets developers close unverified vulnerabilities.',
        },
        {
          id: 'opt-b',
          label: 'Isolate active breaches in an RBAC-restricted SOC Incident project (SOC-*), track fixes in a collaborative Engineering project (SEC-*) with mandatory owner/due-date/priority, and require SOC verification before Closed.',
          isCorrect: true,
          rationale: 'Protects breach confidentiality while maintaining transparent engineering accountability and auditable closure evidence.',
        },
      ],
    },
    expectedOutcome: 'Validated enterprise Jira project separation, ownership enforcement, and audit-ready closure workflow.',
    validationType: 'JIRA_TICKET_DECISION',
    hints: [
      'Separate confidential active breaches from collaborative engineering remediation boards.',
    ],
    detailedExplanation:
      'Clean Jira architecture protects sensitive incident telemetry while eliminating orphaned engineering tickets and producing effortless SOC 2 / ISO 27001 audit evidence.',
  },
  {
    id: 'lab-08',
    code: 'LAB-08',
    moduleId: 'mod-08',
    title: 'SOC Team Leadership: Crisis Workload Rebalancing & India Analyst Coaching',
    difficulty: 'LEAD_COMMAND',
    estimatedMinutes: 25,
    businessScenario:
      'Multiple P1 incidents are active while an India L2 analyst is overloaded and a junior L1 analyst needs targeted coaching after escalating a ransomware precursor cleanly.',
    environmentDescription:
      'Live Team Management workspace (Module 06) calculating real-time analyst ticket loads from SQL alerts & incidents.',
    initialState:
      '11 SOC team members across US Command & India Pods; live ticket assignments visible per analyst.',
    taskObjectives: [
      'Open Team Management (Module 06) and inspect active ticket distribution across L1, L2, and L3 analysts.',
      'Reassign at least one open ticket OR record a structured coaching feedback note in Module 06 (verified live in DB!).',
      'Apply fair, metric-balanced people leadership during simultaneous incidents.',
    ],
    instructions: [
      'Open Team Management (Module 06).',
      'Select an analyst with active tickets and reassign a non-critical ticket to an available colleague, OR select an India analyst and log a coaching note.',
      'Return here, complete the crisis leadership scenario check, and click Validate Lab.',
    ],
    linkedOpsRoute: '/team',
    linkedOpsLabel: 'Open Team Management (Module 06)',
    linkedEntityHint: 'Live Ticket Reassignment & Coaching Feedback Log',
    simulationConfig: {
      interactivePrompt:
        'An India L2 analyst angrily posts in a shared channel that "L1 keeps escalating half-baked alerts." What is the strongest SOC Lead intervention?',
      decisionOptions: [
        {
          id: 'opt-a',
          label: 'Reprimand the L1 analyst publicly in the same channel to enforce discipline.',
          isCorrect: false,
          rationale: 'Public shaming destroys psychological safety, hurts retention, and makes L1 hesitant to escalate real P1 threats.',
        },
        {
          id: 'opt-b',
          label: 'De-escalate calmly offline, review 5 sample escalated tickets objectively, publish a clear 4-item L1→L2 Escalation Checklist, and pair L2 with L1 for a 30-minute overlap coaching huddle.',
          isCorrect: true,
          rationale: 'Fixes the systemic process gap, builds cross-tier empathy, and permanently elevates escalation quality.',
        },
      ],
    },
    expectedOutcome: 'Live team coaching or workload reassignment persisted in DB + strong cross-tier conflict resolution.',
    validationType: 'TEAM_WORKLOAD_LIVE',
    hints: [
      'Log a new coaching note or execute a live ticket reassignment in Module 06 so DB validation confirms your leadership action.',
    ],
    detailedExplanation:
      'Great SOC Leads treat cross-tier friction as a process clarity opportunity—fixing escalation checklists and coaching privately rather than blaming publicly.',
  },
  {
    id: 'lab-09',
    code: 'LAB-09',
    moduleId: 'mod-09',
    title: 'SLA Engine Calibration & Missed-P1 Corrective Action Plan (CAP)',
    difficulty: 'LEAD_COMMAND',
    estimatedMinutes: 25,
    businessScenario:
      'Meridian FinTech just renewed their Tier-1 contract tightening P1 Acknowledgement SLA to 10 minutes and P1 Resolution Target to 180 minutes, and requested a transparent Corrective Action Plan for an overnight SLA breach.',
    environmentDescription:
      'Live SLA & Service Delivery Engine (Module 08) with configurable P1–P4 policy database table.',
    initialState:
      'Default P1 SLA is 15m Ack / 30m Triage / 45m Esc / 240m Resolution; live countdowns calculate from DB.',
    taskObjectives: [
      'Open SLA & Service Delivery (Module 08) and inspect breached/at-risk tickets and aging buckets.',
      'Update a contractual SLA policy threshold in Module 08 (verified live in DB & Audit Log!).',
      'Select the executive-grade Corrective Action Plan response for a missed P1 SLA.',
    ],
    instructions: [
      'Open SLA & Service Delivery (Module 08).',
      'Inspect the live SLA countdown queue and configurable policy table.',
      'Save an updated SLA threshold (e.g., tune P1 or P2 minutes) and verify instant compliance recalculation.',
      'Return here, answer the CAP decision prompt, and click Validate Lab.',
    ],
    linkedOpsRoute: '/sla',
    linkedOpsLabel: 'Open SLA & Service Delivery (Module 08)',
    linkedEntityHint: 'Configurable P1–P4 Policy Table & Live Breach Queue',
    simulationConfig: {
      interactivePrompt:
        'A P1 alert breached its 15-minute acknowledgement SLA by 8 minutes during an unscheduled scanner noise burst. Which executive CAP builds the highest CISO trust?',
      decisionOptions: [
        {
          id: 'opt-a',
          label: 'Configure a script to auto-acknowledge all P1 alerts after 1 minute so the SLA report always shows 100%.',
          isCorrect: false,
          rationale: 'Fraudulent SLA gaming destroys client trust and hides dangerous response latency.',
        },
        {
          id: 'opt-b',
          label: 'Proactively report exact timestamps & confirmed zero blast radius, identify systemic root cause (unscheduled scan noise during shift change), and commit to dated fixes: P1 SMS/Pager override + scanner change-window integration + overlap queue check.',
          isCorrect: true,
          rationale: 'Demonstrates executive integrity, root-cause thinking, and verifiable systemic reliability.',
        },
      ],
    },
    expectedOutcome: 'Live SLA policy configuration audited in DB + executive CAP mastery.',
    validationType: 'SLA_POLICY_LIVE',
    hints: [
      'Ensure you are signed in as SOC Lead or Administrator and click Save on a priority row in Module 08.',
    ],
    detailedExplanation:
      'Enterprise clients respect honest, proactive ownership backed by systemic fixes far more than suspicious 100% vanity metrics.',
  },
  {
    id: 'lab-10',
    code: 'LAB-10',
    moduleId: 'mod-10',
    title: 'Prepare & Export an Executive Monthly SOC Service Review (MBR)',
    difficulty: 'LEAD_COMMAND',
    estimatedMinutes: 25,
    businessScenario:
      'Meridian CISO Catherine Brooks has requested the Monthly Service Review (MBR) report ahead of Friday’s Board Audit Committee, along with updated Risk Register mitigation tracking.',
    environmentDescription:
      'Live Client Governance workspace (Module 09) with real-time PDF/CSV generator reading SQL operational state.',
    initialState:
      'Client profile, 5 stakeholders, WBR/MBR/QBR reviews, 3 Risk Register items, and 3 Action Items active.',
    taskObjectives: [
      'Open Client Governance (Module 09) and review WBR/MBR/QBR cards and Risk Register.',
      'Export a live PDF or CSV report from Module 09 (verified directly in `client_reports` DB table!).',
      'Frame executive messaging around business risk reduction and concrete decisions needed.',
    ],
    instructions: [
      'Open Client Governance (Module 09).',
      'Select Monthly Service Review (MBR) or Weekly Operational Review (WBR) and click Export Live PDF or Export CSV.',
      'Optionally add a governance action item or approve a review card.',
      'Return here, answer the CISO briefing decision check, and click Validate Lab.',
    ],
    linkedOpsRoute: '/client',
    linkedOpsLabel: 'Open Client Governance (Module 09)',
    linkedEntityHint: 'Live PDF/CSV Report Export & Risk Register',
    simulationConfig: {
      interactivePrompt:
        'You have 10 minutes to open the Monthly Service Review with the CISO and VP of Engineering. What should your opening slide highlight?',
      decisionOptions: [
        {
          id: 'opt-a',
          label: 'Raw JSON dumps of 12 Sumo Logic queries and every blocked scanner IP address.',
          isCorrect: false,
          rationale: 'Overwhelms executives with raw noise instead of actionable business risk and decisions.',
        },
        {
          id: 'opt-b',
          label: 'Executive Risk Scorecard (SLA Compliance %, P1/P2 Containment Outcomes, Cloud Posture Trajectory), Top 3 Engineering Blockers needing executive unblocking (overdue P1 CVE & AWS OIDC migration), and dated Action Items.',
          isCorrect: true,
          rationale: 'Translates technical operations into executive risk clarity and drives immediate stakeholder alignment.',
        },
      ],
    },
    expectedOutcome: 'Live PDF/CSV report generated and logged in `client_reports` + executive communication validation.',
    validationType: 'CLIENT_REPORT_LIVE',
    hints: [
      'Click "Export Live PDF" or "Export CSV" inside Module 09 so the report record is saved to the database before validating.',
    ],
    detailedExplanation:
      'Executive reporting succeeds when every chart connects directly to a business risk reduction milestone or a concrete leadership decision.',
  },
  {
    id: 'lab-11',
    code: 'LAB-11',
    moduleId: 'mod-11',
    title: 'Zero-Drop Follow-the-Sun India ↔ US Shift Handover Execution',
    difficulty: 'OPERATIONAL',
    estimatedMinutes: 20,
    businessScenario:
      'Your 8-hour US shift is ending with active P1/P2 incidents, overdue vulnerability follow-ups, and pending client responses. You must guarantee zero dropped work when handing off to India Pod Alpha.',
    environmentDescription:
      'Live Shift Handover Management (Module 07) auto-compiling unresolved work from all operational tables.',
    initialState:
      'HO-2026-1201-IN2US (India→US) is waiting acceptance; outgoing US→India handover not yet generated for today’s shift.',
    taskObjectives: [
      'Open Shift Handover Management (Module 07) and accept incoming handover HO-2026-1201-IN2US.',
      'Auto-generate a live US_TO_INDIA handover packet capturing all current unresolved tickets and blockers (verified live in DB!).',
      'Verify formal two-party acknowledgement discipline.',
    ],
    instructions: [
      'Open Shift Handover Management (Module 07).',
      'Accept HO-2026-1201-IN2US if still pending.',
      'Use "Auto-Generate From Live Records" with direction US → India and record any active shift blocker.',
      'Return here, answer the shift continuity check, and click Validate Lab.',
    ],
    linkedOpsRoute: '/handovers',
    linkedOpsLabel: 'Open Shift Handover Management (Module 07)',
    linkedEntityHint: 'Accept HO-2026-1201-IN2US & Generate US_TO_INDIA Handover',
    simulationConfig: {
      interactivePrompt:
        'It is 18:00 EST and the incoming India Shift Lead is 10 minutes late joining the handover call while a P1 ransomware investigation is active. What do you do?',
      decisionOptions: [
        {
          id: 'opt-a',
          label: 'Post the ticket ID in Slack and log off promptly at 18:00 EST.',
          isCorrect: false,
          rationale: 'Leaves an active P1 incident orphaned with zero confirmed ownership.',
        },
        {
          id: 'opt-b',
          label: 'Remain on duty maintaining P1 ownership, page the India Shift Lead / backup L3 Lead, conduct a brief live briefing once joined, and log off ONLY after formal Handover Acceptance is recorded.',
          isCorrect: true,
          rationale: 'Enforces unbroken chain of custody and zero-drop 24×7 operational accountability.',
        },
      ],
    },
    expectedOutcome: 'Live handover accepted/generated in DB + verified zero-drop shift transition discipline.',
    validationType: 'HANDOVER_LIVE',
    hints: [
      'Click "Accept Ownership" on HO-2026-1201-IN2US or click "Auto-Generate From Live Records" in Module 07.',
    ],
    detailedExplanation:
      'Chain of custody on P1 threats is sacred—automated DB handover compilation paired with explicit incoming sign-off eliminates shift-boundary failures.',
  },
  {
    id: 'lab-12',
    code: 'LAB-12',
    moduleId: 'mod-12',
    title: 'Python Automation Lab: Alert Enrichment, SLA Breach Detector & Vulnerability Aging Script',
    difficulty: 'OPERATIONAL',
    estimatedMinutes: 30,
    businessScenario:
      'You want to eliminate 6 hours/week of manual reporting by deploying a Python automation pipeline that enriches open SIEM alerts, flags SLA breaches in UTC, and exports overdue Critical/High Rapid7 & GHAS vulnerabilities for the WBR.',
    environmentDescription:
      'SOC LEAD OS REST API (`/api/alerts`, `/api/sla/overview`, `/api/vulnerabilities`) + Python 3 automation design sandbox.',
    initialState:
      'Live JSON telemetry available across SOC LEAD OS endpoints; need safe, timezone-aware, secret-free Python logic.',
    taskObjectives: [
      'Design a safe REST API authentication pattern using environment variables (zero hardcoded secrets).',
      'Implement UTC timezone-aware elapsed SLA minute calculation.',
      'Build deduplicated overdue vulnerability CSV reporting grouped by remediation owner.',
    ],
    instructions: [
      'Review the Python SOC automation script template below covering Alert Enrichment, SLA Breach Detection, and Vulnerability Aging.',
      'Audit the security and correctness requirements (env var auth, UTC timestamps, HTTP timeouts, error handling).',
      'Write or refine your automation logic notes and complete the validation check below.',
    ],
    linkedOpsRoute: '/analytics',
    linkedOpsLabel: 'Compare Live Output in SOC Analytics (Module 12)',
    linkedEntityHint: 'REST APIs: /api/alerts, /api/sla/overview, /api/vulnerabilities',
    simulationConfig: {
      interactivePrompt:
        'Review this junior engineer’s Python SLA script snippet:\n`resp = requests.get("http://soc/api/alerts?token=hardcoded123")`\n`elapsed = (datetime.now() - datetime.strptime(a["ts"], "%Y-%m-%d %H:%M")).seconds / 60`\nWhich set of defects MUST you fix before approving it for production SOC use?',
      decisionOptions: [
        {
          id: 'opt-a',
          label: 'None—it runs on localhost so it is ready for production.',
          isCorrect: false,
          rationale: 'Contains 4 critical production bugs (hardcoded token in URL, no timeout, naive local time, `.seconds` wraps after 24h!).',
        },
        {
          id: 'opt-b',
          label: 'Move token to `os.environ` + `Authorization: Bearer` header, add `timeout=15` + `raise_for_status()`, use timezone-aware UTC `datetime.now(timezone.utc)`, and use `.total_seconds() / 60` (never `.seconds`, which drops whole days!).',
          isCorrect: true,
          rationale: 'Fixes credential leakage, hanging cron jobs, IST/EST timezone drift, and the infamous Python timedelta `.seconds` vs `.total_seconds()` bug.',
        },
      ],
      codeOrQueryTemplate:
        'import os, csv, requests\nfrom datetime import datetime, timezone\n\nAPI = os.environ.get("SOC_API_URL", "http://localhost:4000/api")\nHEADERS = {"Authorization": f"Bearer {os.environ[\'SOC_API_TOKEN\']}"}\n\ndef detect_sla_breaches(alerts, policies):\n    now = datetime.now(timezone.utc)\n    breaches = []\n    for a in alerts:\n        if a["status"] in ("RESOLVED", "CLOSED"):\n            continue\n        ts = datetime.fromisoformat(a["event_timestamp"].replace("Z", "+00:00"))\n        elapsed_min = (now - ts).total_seconds() / 60.0\n        target = policies[a["priority"]]["resolution_minutes"]\n        if elapsed_min > target:\n            breaches.append((a["alert_code"], round(elapsed_min - target, 1)))\n    return breaches',
    },
    expectedOutcome: 'Verified production-safe Python SOC automation script handling UTC SLA math and secret hygiene.',
    validationType: 'PYTHON_AUTOMATION_LAB',
    hints: [
      'Watch out for Python `timedelta.seconds` vs `timedelta.total_seconds()`—`.seconds` ignores full days and breaks >24h aging calculations!',
      'Never pass Bearer tokens in URL query parameters or hardcode secrets.',
    ],
    detailedExplanation:
      'Production SOC automation must combine clean Python data processing (`total_seconds()`, UTC ISO parsing, `csv.DictWriter`) with strict security hygiene (env-loaded Bearer headers, timeouts, and error handling).',
  },
];

export interface CapstoneStepDef {
  id: string;
  order: number;
  title: string;
  pillar: 'TECHNICAL' | 'LEADERSHIP' | 'COMMUNICATION' | 'OPERATIONAL';
  linkedRoute: string;
  linkedModule: string;
  description: string;
  howVerified: string;
}

export const CAPSTONE_STEPS: CapstoneStepDef[] = [
  { id: 'cap-1', order: 1, title: 'Accept Incoming India-to-US Shift Handover', pillar: 'OPERATIONAL', linkedRoute: '/handovers', linkedModule: 'Module 07 · Shift Handovers', description: 'Review HO-2026-1201-IN2US and formally accept shift ownership.', howVerified: 'Verifies an INDIA_TO_US handover has status ACCEPTED in DB.' },
  { id: 'cap-2', order: 2, title: 'Complete Start-of-Shift Playbook Checks', pillar: 'OPERATIONAL', linkedRoute: '/my-shift', linkedModule: 'MY SOC SHIFT', description: 'Complete at least 3 operational tasks inside MY SOC SHIFT.', howVerified: 'Verifies >= 3 completed tasks in `shift_tasks`.' },
  { id: 'cap-3', order: 3, title: 'Triage & Assign Unassigned High/Critical SIEM Alerts', pillar: 'TECHNICAL', linkedRoute: '/siem', linkedModule: 'Module 02 · SIEM Operations', description: 'Assign an analyst or escalate previously unassigned alert SL-90433 or SL-90435.', howVerified: 'Verifies alert assignment/escalation audit entry or updated owner in `alerts`.' },
  { id: 'cap-4', order: 4, title: 'Escalate a Threat Creating a Linked Incident & Jira Ticket', pillar: 'TECHNICAL', linkedRoute: '/siem', linkedModule: 'Module 02 → Module 05', description: 'Escalate an alert or incident tier to create a formal incident/handoff record.', howVerified: 'Verifies `ALERT_ESCALATED` or `INCIDENT_ESCALATED` audit entry.' },
  { id: 'cap-5', order: 5, title: 'Approve Authorized Incident Containment Action (Simulated)', pillar: 'LEADERSHIP', linkedRoute: '/incidents', linkedModule: 'Module 05 · Incident Command', description: 'Review and approve a pending simulated containment action on an active P1 incident.', howVerified: 'Verifies `RESPONSE_ACTION_APPROVED` or `RUNBOOK_APPROVED` audit log.' },
  { id: 'cap-6', order: 6, title: 'Coordinate Analysts & Record Coaching / Workload Rebalance', pillar: 'LEADERSHIP', linkedRoute: '/team', linkedModule: 'Module 06 · Team Management', description: 'Reassign a ticket for workload balance or record coaching feedback for a SOC analyst.', howVerified: 'Verifies `TICKET_REASSIGNED` or `COACHING_FEEDBACK_RECORDED` audit entry.' },
  { id: 'cap-7', order: 7, title: 'Review AWS & Wiz Cloud Posture Findings', pillar: 'TECHNICAL', linkedRoute: '/cloud', linkedModule: 'Module 03 · Cloud Security', description: 'Prioritize an AWS/Wiz finding or adjudicate exception request WIZ-7711.', howVerified: 'Verifies `CLOUD_FINDING_UPDATED` or `CLOUD_EXCEPTION_*` audit entry.' },
  { id: 'cap-8', order: 8, title: 'Drive Overdue Vulnerability Remediation & Verification', pillar: 'TECHNICAL', linkedRoute: '/vulnerabilities', linkedModule: 'Module 04 · Vulnerability Mgmt', description: 'Log an engineering follow-up on overdue CVE-2025-21904 or verify fixed VULN-304.', howVerified: 'Verifies `VULNERABILITY_UPDATED` or `VULNERABILITY_FOLLOWUP_LOGGED` audit entry.' },
  { id: 'cap-9', order: 9, title: 'Communicate Active Threat Status to Client Stakeholders', pillar: 'COMMUNICATION', linkedRoute: '/incidents', linkedModule: 'Module 05 · Client Comms', description: 'Send a structured executive advisory to Meridian CISO on an active P1 incident.', howVerified: 'Verifies `CLIENT_NOTIFIED` audit log or incident comms record.' },
  { id: 'cap-10', order: 10, title: 'Audit SLA Compliance & Service Delivery Thresholds', pillar: 'OPERATIONAL', linkedRoute: '/sla', linkedModule: 'Module 08 · SLA Delivery', description: 'Review live SLA countdowns and validate/tune contractual priority policies.', howVerified: 'Verifies `SLA_POLICY_UPDATED` audit entry or active SLA review.' },
  { id: 'cap-11', order: 11, title: 'Produce Executive Service Delivery Report (PDF / CSV)', pillar: 'COMMUNICATION', linkedRoute: '/client', linkedModule: 'Module 09 · Client Governance', description: 'Generate a live operational PDF or CSV report for client leadership.', howVerified: 'Verifies >= 1 generated report in `client_reports`.' },
  { id: 'cap-12', order: 12, title: 'Compile Outgoing End-of-Shift US → India Handover', pillar: 'LEADERSHIP', linkedRoute: '/handovers', linkedModule: 'Module 07 · Shift Handovers', description: 'Auto-generate a US_TO_INDIA handover packet with live unresolved work & blockers.', howVerified: 'Verifies `HANDOVER_GENERATED` audit entry for a new shift handover.' },
];
