import type { AcademyModule } from '../types.js';

export const PART3_MODULES: AcademyModule[] = [
  {
    id: 'mod-06',
    code: 'MODULE 06',
    subsectionSlug: 'tools-mastery',
    title: 'Netskope and Enterprise Security Tools',
    levelNumber: 2,
    levelName: 'LEVEL 2 — TECHNICAL SOC OPERATIONS',
    competencyDomain: 'TECHNICAL',
    estimatedMinutes: 75,
    summary:
      'Master Netskope Secure Web Gateway (SWG), CASB, SASE/SSE architecture, DLP data protection policies, Shadow IT discovery, cloud application visibility, and user activity monitoring.',
    linkedOpsRoute: '/incidents',
    linkedOpsLabel: 'Inspect Netskope DLP Incident INC-2026-0415',
    socLeadExerciseSummary:
      'Investigate a Netskope DLP bulk upload policy violation correlated with AWS S3 ledger access and decide between user coaching, policy block, or P1 data-exfiltration escalation.',
    concepts: [
      {
        id: 'c-06-1',
        moduleId: 'mod-06',
        title: 'Netskope SASE / SSE Architecture: SWG, CASB, DLP & Shadow IT Investigation',
        learningObjective:
          'Explain how Netskope unifies Secure Web Gateway (SWG), Cloud Access Security Broker (CASB), and Data Loss Prevention (DLP) inside a SASE/SSE architecture to inspect TLS traffic, govern Shadow IT, and stop cloud data exfiltration.',
        whyItMattersToSocLead:
          'In cloud-first enterprises, over 80% of sensitive data movement happens over HTTPS to SaaS apps (Google Drive, Slack, GitHub, Personal Mega/Dropbox, GenAI tools). Traditional perimeter firewalls see only encrypted port 443. Netskope gives your SOC granular visibility into WHO uploaded WHAT file to WHICH instance (Corporate vs Personal) and enables instant policy containment.',
        realWorldExample:
          'Alert SL-90428 and Incident INC-2026-0415 were detected when Netskope DLP policy FIN-PII-BULK inspected an encrypted outbound upload of 4.8 GB from corporate egress to a personal Mega.nz tenant. Correlated with CloudTrail S3 GetObject bursts on meridian-prod-ledger-exports-s3, SOC Lead Marcus Vance approved immediate Netskope egress blocking.',
        dailyLifeAnalogy:
          'A traditional firewall is a highway toll booth that only checks license plates (IP addresses). Netskope SWG + CASB + DLP is an airport customs checkpoint that inspects the traveler’s identity (User), checks if the airline is approved (Sanctioned vs Shadow IT), scans luggage X-rays for confidential blueprints (DLP content inspection), and stops unauthorized exports at the gate.',
        diagramType: 'NETSKOPE_SASE_FLOW',
        diagramCaption: 'Interactive Netskope SASE / SSE Inspection Flow: Endpoint Steering → TLS Inspection → CASB/SWG → DLP Engine → SIEM/SOC',
        technicalExplanation:
          'Key Netskope & SSE Pillars for SOC Operations:\n• SASE (Secure Access Service Edge) & SSE (Security Service Edge): Converges cloud-delivered security controls (SWG + CASB + ZTNA + DLP) close to remote users rather than backhauling traffic to legacy headquarters data centers.\n• Secure Web Gateway (SWG): Inspects web/HTTPS traffic in real time, blocks malicious URLs/phishing/C2 downloads, enforces Acceptable Use Policies.\n• CASB (Cloud Access Security Broker): Provides API-based (data-at-rest in M365/AWS/Google/Slack) and inline (real-time steering client) visibility into cloud apps. Distinguishes Corporate Instance vs Personal Instance (e.g., allowing upload to Corporate OneDrive while blocking Personal OneDrive).\n• Shadow IT Discovery: Scores thousands of SaaS apps via Cloud Confidence Index (CCI) to expose unsanctioned file-sharing, AI, or code-paste tools.\n• DLP (Data Loss Prevention): Applies regex, Exact Data Match (EDM), ML classifiers, and file-fingerprint policies to detect PII, PCI, source code, or financial ledgers leaving corporate control.\n• User Activity Monitoring & Risk Scoring (UBA): Surfaces impossible cloud behavior—such as a departing employee downloading 500 SharePoint files and uploading them to personal storage.',
        toolDemonstration: {
          toolName: 'Netskope Tenant & Sumo Logic DLP Correlation',
          scenario: 'Correlating Netskope inline DLP policy violations with AWS S3 data access.',
          commandOrQuery:
            '_sourceCategory=prod/netskope/alerts\n| json "alert_type", "app", "activity", "user", "object", "dlp_rule", "file_size" as type, app, act, user, obj, rule, bytes\n| where type="DLP" and act="Upload"\n| where bytes > 104857600\n| sort by bytes desc',
          outputInterpretation:
            'Highlights high-volume (>100 MB) DLP uploads to unsanctioned apps like Mega.nz or Personal Dropbox, feeding directly into SOC LEAD OS Alert SL-90428 and Incident INC-2026-0415.',
        },
        practicalWalkthrough: [
          'Click through the Netskope SASE/SSE Inspection Flow diagram above to inspect inline vs API inspection modes.',
          'Open Incident Command Center (Module 05), select INC-2026-0415 (Data Exfiltration), and inspect its Netskope DLP evidence (dlp_bulk_transfer_48gb.json) and executed containment action.',
          'Open Simulation & Integration Readiness to inspect the Netskope adapter capabilities and required tenant environment variables.',
        ],
        commonMistakes: [
          'Running DLP policies in "Block Everything" mode on day one without a Monitor/Coaching tuning phase—breaking legitimate business workflows and forcing executives to demand DLP be turned off.',
          'Ignoring Shadow IT alerts until a major data leak occurs through an unsanctioned personal cloud app.',
          'Failing to correlate Netskope DLP alerts with HR offboarding/insider-risk context and AWS S3 access logs.',
        ],
        socLeadDecisionPerspective:
          'Treat DLP alerts along a spectrum: accidental employee upload of an internal PDF to a personal drive gets coaching + policy block; bulk encrypted archive upload of customer financial ledgers to an anonymous cloud host triggers immediate P1 Incident Command + Legal notification.',
        interviewQuestions: [
          {
            question: 'Explain the difference between inline CASB and API-based CASB in Netskope, and when an SOC needs both.',
            whatIsTested: 'Practical architectural mastery of enterprise cloud data protection.',
            modelAnswer:
              'Inline CASB steers real-time user traffic through Netskope proxies to block risky actions BEFORE data leaves (e.g., blocking upload of a PII spreadsheet to personal Mega.nz or Shadow IT). API-based CASB connects directly to sanctioned SaaS APIs (M365, Google Workspace, Slack, AWS) to scan data already at rest—catching external public sharing links or malware uploaded from unmanaged devices. Enterprises need both for complete coverage.',
          },
        ],
        assessmentQuestions: [
          {
            id: 'q-06-1-a',
            question: 'Which Netskope capability distinguishes uploading a sensitive file to Corporate Google Drive (allowed) vs Personal Google Drive (blocked)?',
            options: [
              'Legacy Layer-3 IP routing',
              'Inline CASB Instance Awareness combined with DLP Policy Enforcement',
              'DNS TTL caching',
              'Manual antivirus signature scanning',
            ],
            correctIndex: 1,
            explanation:
              'Instance-aware inline CASB inspects tenant headers and payloads to allow sanctioned corporate instances while blocking personal cloud exfiltration.',
          },
        ],
        practicalExercise: {
          title: 'Investigate Netskope DLP Incident INC-2026-0415',
          instructions:
            'Open Incident Command Center (Module 05), inspect INC-2026-0415 (4.8 GB S3 Ledger Exfiltration), examine the Netskope evidence & IOC URL, and verify client executive communication.',
          linkedRoute: '/incidents',
          linkedModuleName: 'Incident Command Center (Module 05)',
          linkedRecordHint: 'Incident INC-2026-0415 & Alert SL-90428',
          expectedDeliverable: 'Verified multi-source Netskope + CloudTrail correlation analysis.',
        },
        keyTakeaways: [
          'Netskope unifies SWG, CASB, and DLP to give SOC visibility into encrypted SaaS and Shadow IT traffic.',
          'Use both Inline (real-time prevention) and API-based (at-rest governance) controls.',
          'Always correlate bulk DLP events with identity, CloudTrail, and legal notification obligations.',
        ],
      },
    ],
  },
  {
    id: 'mod-07',
    code: 'MODULE 07',
    subsectionSlug: 'tools-mastery',
    title: 'Jira Security Operations',
    levelNumber: 2,
    levelName: 'LEVEL 2 — TECHNICAL SOC OPERATIONS',
    competencyDomain: 'TECHNICAL',
    estimatedMinutes: 60,
    summary:
      'Master Jira Service Management and Jira Security Operations: project structure, issue types, custom security workflows, priorities, components, SLA tracking, engineering vulnerability tickets, change management, and audit history.',
    linkedOpsRoute: '/incidents',
    linkedOpsLabel: 'Inspect Linked Jira Tickets Across Incidents & Vulns',
    socLeadExerciseSummary:
      'Trace end-to-end ticket ownership from SIEM alert escalation through linked Jira ticket creation (SOC-4102 / SEC-8841), engineering follow-up, and auditable closure verification.',
    concepts: [
      {
        id: 'c-07-1',
        moduleId: 'mod-07',
        title: 'Jira Security Operations: Issue Governance, Workflows, SLAs & Cross-Team Remediation Tracking',
        learningObjective:
          'Design and operate enterprise Jira security workflows connecting SOC incidents, cloud misconfigurations, and engineering vulnerability remediation with clear ownership, SLAs, and immutable audit history.',
        whyItMattersToSocLead:
          'If an investigation or remediation request lives only in Slack messages or emails, it disappears within 48 hours and fails every SOC 2 / ISO 27001 / PCI audit. Jira is the system of record bridging SOC operations with Cloud Infrastructure, Application Engineering, and Client Governance.',
        realWorldExample:
          'In SOC LEAD OS, every escalated P1/P2 incident automatically links to a Jira Incident ticket (SOC-4102, SOC-4105, SOC-4108, SOC-4111), while overdue vulnerability VULN-301 links to SEC-8841 assigned to VP App Engineering Maya Lin, and public S3 finding WIZ-7702 links to SEC-8849 assigned to Nadia Alvarez.',
        dailyLifeAnalogy:
          'Jira in a SOC is like an air traffic control flight strip board: every active threat and remediation has one official strip showing priority, exact owner, current stage, SLA clock, and full handoff log—so nothing ever falls out of the sky between shifts or departments.',
        diagramType: 'VULN_LIFECYCLE',
        diagramCaption: 'Jira Security Operations Ticket Lifecycle: Detection → Issue Creation → Engineering Execution → SOC Verification → Audit Archive',
        technicalExplanation:
          'Enterprise Jira Architecture for SOC Leads:\n• Project Separation & Permissions: Keep sensitive active breaches in a restricted Security Incident project (`SOC-*` — RBAC restricted to SOC/IR/CISO) separate from the Engineering Remediation project (`SEC-*` — visible to Dev/Cloud owners).\n• Core Issue Types:\n  - Security Incident (`SOC-*`): Tracks P1–P4 threats, linked alerts, containment approvals, PIR.\n  - Vulnerability Remediation (`SEC-*`): Tracks Rapid7/GHAS/SAST/DAST CVEs with CVSS, repo, due date.\n  - Cloud Misconfiguration (`SEC-*`): Tracks AWS/Wiz remediation and time-bound exceptions.\n  - Detection Engineering / Tuning: Tracks L3 Sumo Logic rule requests and false-positive fixes.\n  - Security Change / CAB Review: Tracks firewall, IAM SCP, or production patching change windows.\n• Fields & Components: Always enforce mandatory Assignee, Priority (P1–P4), Component (AWS-IAM, Payments-API, Endpoint), Linked Asset, SLA Due Date, and Resolution Code.\n• Audit History: Jira transitions, comments, approvals, and attachments create an immutable chain of evidence demanded by external auditors.',
        toolDemonstration: {
          toolName: 'Jira JQL & SOC LEAD OS Linked Ticket Synchronization',
          scenario: 'Querying overdue P1/P2 security tickets across Engineering & SOC queues for daily standup.',
          commandOrQuery:
            'project in (SOC, SEC) AND priority in (P1, P2) AND status not in (Resolved, Closed) AND duedate <= now() ORDER BY priority ASC, created ASC',
          outputInterpretation:
            'Surfaces overdue engineering ticket SEC-8841 (CVE-2025-21904) and open P1 incident tickets SOC-4102/4105/4111 so the SOC Lead can drive escalation before WBR.',
        },
        practicalWalkthrough: [
          'Open Incident Command Center (Module 05) and verify linked Jira keys (SOC-4102, SOC-4105, SOC-4108, SOC-4111) on active incidents.',
          'Open SIEM Operations (Module 02) and escalate an alert to observe automatic linked Incident + Jira ticket generation.',
          'Open Audit & Access Control (Module 11) to confirm immutable history of every assignment, status transition, and closure.',
        ],
        commonMistakes: [
          'Logging confidential P1 breach details in a company-wide public Jira project accessible to every employee and contractor.',
          'Creating Jira tickets with empty Assignees or vague titles ("Fix AWS issue")—guaranteeing they sit untouched for months.',
          'Allowing Engineering to close security tickets as "Won’t Fix" without SOC Lead risk-acceptance sign-off.',
        ],
        socLeadDecisionPerspective:
          'A ticket without a single named owner and a clear due date is a wish, not a remediation plan. Audit "Waiting on Engineering" queues twice weekly and escalate overdue P1/P2 tickets directly to engineering directors before SLA breach.',
        interviewQuestions: [
          {
            question: 'How do you structure Jira projects and workflows to manage both confidential incidents and cross-team vulnerability remediation?',
            whatIsTested: 'Operational governance, RBAC hygiene, and cross-functional remediation accountability.',
            modelAnswer:
              'I split Jira into two linked projects: a strictly permissioned SOC Incident project (`SOC`) for active investigations/forensics accessible only to SOC, IR, and Legal/CISO; and a collaborative Security Remediation project (`SEC`) for engineering vulnerabilities and cloud fixes. Every `SEC` ticket enforces mandatory Owner, Component, CVSS/Priority, SLA Due Date, and a two-step closure workflow (`Fixed by Engineering` → `Verified by SOC`) so nothing closes without rescan evidence.',
          },
        ],
        assessmentQuestions: [
          {
            id: 'q-07-1-a',
            question: 'Why should confidential P1 Incident tickets be housed in a separate RBAC-restricted Jira project from general Engineering vulnerability tickets?',
            options: [
              'Because Jira limits projects to 10 tickets each',
              'To enforce need-to-know confidentiality during active breaches (preventing insider tip-off or sensitive PII/IOC leaks) while still tracking engineering fixes transparently',
              'To prevent SOC Leads from seeing incident tickets',
              'Because vulnerability tickets do not need audit history',
            ],
            correctIndex: 1,
            explanation:
              'Active breach investigations may involve insider threats, legal holds, or unpatched zero-days that must remain strictly restricted on a need-to-know basis.',
          },
        ],
        practicalExercise: {
          title: 'Escalate Alert to Generate Linked Incident & Jira Ticket',
          instructions:
            'Open SIEM Operations (Module 02), select an unassigned or open alert (e.g., SL-90435), escalate to L2/L3 with Create Incident enabled, and verify the newly generated Jira key in Incident Command Center.',
          linkedRoute: '/siem',
          linkedModuleName: 'SIEM Operations → Incident Command',
          linkedRecordHint: 'Alert SL-90435 → New Incident + Jira SOC-xxxx',
          expectedDeliverable: 'New linked Incident and Jira key created and audited.',
        },
        keyTakeaways: [
          'Separate confidential Incident Jira projects from collaborative Engineering Remediation projects.',
          'Every security ticket requires one named owner, priority, SLA due date, and evidence-backed closure.',
          'Audit ticket aging and "Waiting on Engineering" blockers weekly.',
        ],
      },
    ],
  },
  {
    id: 'mod-08',
    code: 'MODULE 08',
    subsectionSlug: 'team-leadership',
    title: 'SOC Team Leadership',
    levelNumber: 4,
    levelName: 'LEVEL 4 — TEAM AND SERVICE DELIVERY MANAGEMENT',
    competencyDomain: 'LEADERSHIP',
    estimatedMinutes: 95,
    summary:
      'Lead a 24×7 India and US SOC workforce: staffing and shift scheduling, capacity planning, overload detection, performance QA, structured coaching, junior onboarding, conflict management, and crisis delegation.',
    linkedOpsRoute: '/team',
    linkedOpsLabel: 'Open Team Management (Module 06)',
    socLeadExerciseSummary:
      'Manage a simulated 10+ analyst global team during simultaneous P1 incidents, an unexpected analyst absence, and an overloaded L2 queue—rebalancing work and documenting coaching.',
    concepts: [
      {
        id: 'c-08-1',
        moduleId: 'mod-08',
        title: 'Leading a 24×7 India & US SOC Team: Workload Balancing, Coaching, Onboarding & Crisis Management',
        learningObjective:
          'Calculate realistic analyst capacity, spot early burnout/overload signals, conduct data-backed coaching and QA reviews, run structured L1 onboarding, and resolve cross-tier escalations and conflicts calmly.',
        whyItMattersToSocLead:
          'SOC analyst attrition averages 25–35% industry-wide because of poor leadership, unfair shift loads, and endless repetitive alert noise. Great SOC Leads retain top talent by protecting realistic capacity limits, giving actionable coaching instead of blame, creating clear L1→L2→L3 growth paths, and stepping in decisively when crisis spikes hit.',
        realWorldExample:
          'In Module 06 (Team Management), Aditya Verma (Junior L1, 68% training, SHADOWING) and Karthik Reddy (L1, 82% training, IN_PROGRESS) need paired mentoring and lower capacity caps (5–7 alerts), while Rohan Kulkarni (L2) and Arjun Mehta (L3) are actively engaged in P1 incidents. When a second P1 fires and an L2 calls out sick, the SOC Lead immediately shifts routine P3 tickets away from P1 responders and pairs L1 analysts on clear enrichment tasks.',
        dailyLifeAnalogy:
          'Leading a 24×7 SOC is like coaching a championship basketball team during overtime: you watch player stamina (Capacity & Utilization), call smart substitutions before stars exhaust themselves (Reassignment), review game tape constructively after the match (Ticket QA & Coaching), and mentor rookies gradually instead of throwing them unassisted into the finals (Structured Onboarding).',
        diagramType: 'SOC_ORG_HIERARCHY',
        diagramCaption: 'Interactive 24×7 SOC Workforce, Shift Pods, Capacity Guardrails & Coaching Loop',
        technicalExplanation:
          'Operational People Leadership Pillars:\n1. 24×7 Shift Scheduling & Coverage Math: Covering a single 24×7 seat requires ~4.8–5.2 FTEs accounting for weekends, PTO, sick leave, and overlap handovers. Never schedule zero-overlap shifts—build 30-minute overlap windows for live verbal + written handovers.\n2. Capacity & Overload Detection: Track live Active Incidents + Active Alerts vs Max Capacity per tier (e.g., L1: 6–7 alerts; L2: 5–6 investigations; L3/IR: 1–2 P1 incidents max). Anyone at >=85% utilization or juggling 2+ P1s is overloaded and will make avoidable errors.\n3. Quality Assurance & Constructive Coaching: Audit 5–10 closed tickets per analyst weekly using a consistent rubric (Triage Accuracy, Raw Evidence Quality, MITRE Mapping, SLA Timeliness, Documentation Clarity). Deliver coaching with the SBI model (Situation → Behavior → Impact → Growth Action Plan).\n4. Structured 30-60-90 Day Onboarding:\n   - Days 1–30 (SHADOWING): Observe L1/L2 triage, master Sumo Logic searches, complete SOC Academy Modules 00–02.\n   - Days 31–60 (IN_PROGRESS): Handle P3/P4 queue with L2 peer review on every closure.\n   - Days 61–90 (COMPLETED): Independent L1 shift ownership + P1/P2 escalation drills.\n5. Conflict & Escalation Management: Classic L1 vs L2 friction ("L1 escalates junk!" vs "L2 rejects valid tickets!") is fixed with objective Escalation Checklists (minimum 4 required enrichment artifacts before L2 handoff), never by blaming individuals publicly.',
        toolDemonstration: {
          toolName: 'SOC LEAD OS · Team Management & Coaching Log (Module 06)',
          scenario: 'Detecting overloaded analysts, reassigning open tickets, updating availability, and recording coaching plans.',
          commandOrQuery: 'POST /api/team/reassign { entityType: "ALERT", entityId: "...", toUserId: "usr-l2-2" }  +  POST /api/team/usr-l1-2/coaching',
          outputInterpretation:
            'Reassignment immediately recalculates utilization bars across Module 01 and Module 06, while coaching notes persist with category, 1–5 rating, and action plan.',
        },
        practicalWalkthrough: [
          'Open Team Management (Module 06) and inspect every member’s availability, active tickets, SLA score, quality score, and training progress.',
          'Select an analyst with active tickets, select another available analyst from the "Reassign to..." dropdown, and move a ticket to balance workload.',
          'Select Karthik Reddy or Aditya Verma and record a structured SBI coaching note with an actionable next step.',
        ],
        commonMistakes: [
          'Rewarding analysts solely on "number of tickets closed"—which encourages rushing, shallow investigations, and false-negative closures.',
          'Ignoring a silent, overloaded top performer until they burn out and resign.',
          'Handling L1/L2 escalation friction through harsh public Slack messages instead of fixing broken escalation checklists and coaching privately.',
        ],
        socLeadDecisionPerspective:
          'When simultaneous P1 incidents hit alongside an analyst absence: (1) Pause all non-urgent P4 triage & routine meetings, (2) Dedicate L3/IR strictly to P1 containment, (3) Move P2/P3 alerts to available L1/L2 analysts, (4) Step in personally as Incident Commander and Client communicator, and (5) Document the staffing stress objectively for post-shift review.',
        interviewQuestions: [
          {
            question: 'Two P1 incidents erupt simultaneously, an L2 analyst is out sick, and your L2 queue is overloaded. How do you manage the team as SOC Lead?',
            whatIsTested: 'Crisis workforce prioritization, calm delegation, and SLA triage under real constraints.',
            modelAnswer:
              'I immediately triage by business risk: assign one dedicated technical lead (IR Lead / L3) per P1 incident and clear ALL non-P1 tickets off their plates. I temporarily freeze P4 low-priority triage and administrative tasks, pull an available L2 or senior L1 to guard incoming P1/P2 acknowledgement SLAs, take personal ownership of client executive updates and approval bottlenecks, and activate on-call backup if containment extends beyond 2 hours.',
          },
        ],
        assessmentQuestions: [
          {
            id: 'q-08-1-a',
            question: 'Why is measuring SOC analysts ONLY by raw ticket closure volume a dangerous leadership mistake?',
            options: [
              'Because SIEM systems do not count closed tickets',
              'It incentivizes shallow triage, premature false-positive closures, and burnout while penalizing analysts who take time to investigate genuine complex threats',
              'Because L1 analysts should never close tickets',
              'Ticket volume has no connection to workload',
            ],
            correctIndex: 1,
            explanation:
              'Healthy SOC performance balances Speed (MTTA/SLA) with Investigation Quality Score, Escalation Accuracy, and Learning Growth.',
          },
        ],
        practicalExercise: {
          title: 'Rebalance Team Workload & Record Coaching Feedback in Module 06',
          instructions:
            'Open Team Management (Module 06), reassign at least one open alert/incident to balance team load, and log a constructive coaching note for an India SOC analyst.',
          linkedRoute: '/team',
          linkedModuleName: 'Team Management (Module 06)',
          linkedRecordHint: 'Team Roster & Live Reassignment + Coaching Panel',
          expectedDeliverable: 'Rebalanced ticket assignment and persisted coaching feedback note.',
        },
        keyTakeaways: [
          'Balance speed (SLA/MTTA) with investigation quality—never manage purely by raw ticket volume.',
          'Protect P1 responders by clearing non-critical tickets off their queue immediately.',
          'Use objective escalation checklists and structured SBI coaching to eliminate L1/L2 friction.',
        ],
      },
    ],
  },
  {
    id: 'mod-09',
    code: 'MODULE 09',
    subsectionSlug: 'sla-delivery',
    title: 'SLA, KPI and Service Delivery Management',
    levelNumber: 4,
    levelName: 'LEVEL 4 — TEAM AND SERVICE DELIVERY MANAGEMENT',
    competencyDomain: 'GOVERNANCE',
    estimatedMinutes: 85,
    summary:
      'Master SLA vs SLO vs KPI governance, MTTD, MTTA, MTTR, alert/incident aging, backlog control, false-positive rate, escalation compliance, and crafting executive Corrective Action Plans (CAPs) for missed P1 SLAs.',
    linkedOpsRoute: '/sla',
    linkedOpsLabel: 'Open SLA & Service Delivery Engine (Module 08)',
    socLeadExerciseSummary:
      'Audit live SLA breaches and at-risk countdowns in Module 08, configure contractual P1–P4 targets, and write an executive Root Cause & Corrective Action Plan for a missed P1 SLA.',
    concepts: [
      {
        id: 'c-09-1',
        moduleId: 'mod-09',
        title: 'SLA vs SLO vs KPI, Core SOC Metrics (MTTD / MTTA / MTTR) & Missed-SLA Corrective Action Plans',
        learningObjective:
          'Differentiate SLAs, SLOs, and KPIs; compute and diagnose MTTD, MTTA, MTTR, backlog aging, and escalation compliance; and lead transparent Corrective Action Plans when contractual SLAs breach.',
        whyItMattersToSocLead:
          'Contractual SLAs are how enterprise clients measure whether your SOC is reliable or failing. Missing a single P1 acknowledgement SLA without an immediate, honest root-cause explanation and systemic fix erodes months of trust. Conversely, setting internal SLOs tighter than client SLAs creates an early-warning buffer that keeps compliance consistently above 98%.',
        realWorldExample:
          'Meridian FinTech’s contractual P1 SLA is 15-minute Acknowledgement and 30-minute Triage. By configuring an internal At-Risk SLO warning at 70% elapsed time (10.5 minutes), SOC LEAD OS flags unassigned P1 alert SL-90435 in the top command bar so the SOC Lead intervenes before breach—or, if breached during a surge, produces an audited Corrective Action Plan (CAP).',
        dailyLifeAnalogy:
          'If your flight boards at 09:00 (Client SLA), arriving at the airport gate at 08:30 is your personal buffer (Internal SLO), while your average commute time, TSA wait time, and on-time boarding rate over 12 months are your performance telemetry (KPIs).',
        diagramType: 'SLA_CALCULATION_FLOW',
        diagramCaption: 'Interactive SOC SLA Timer Engine: Event Time → MTTD → MTTA → Triage → Escalation → MTTR & Breach Alerting',
        technicalExplanation:
          'SLA / SLO / KPI Framework:\n• SLA (Service Level Agreement): Legally or contractually binding commitment to the client (e.g., "98% of P1 alerts acknowledged within 15 minutes"). Never hardcode client SLAs—always configure per contract.\n• SLO (Service Level Objective): Stricter internal operational target (e.g., "Alert SOC Lead at 70% of SLA window — 10.5 min for P1") creating a safety margin.\n• KPI (Key Performance Indicator): Operational health metrics measuring effectiveness beyond contractual penalties.\n\nEssential SOC Time & Quality Formulas:\n• MTTD (Mean Time to Detect): Average time from actual threat occurrence to SIEM alert generation. Improved by better log ingestion and detection engineering.\n• MTTA (Mean Time to Acknowledge): Average time from alert generation to human analyst acknowledgement/assignment. Improved by 24×7 staffing discipline and noise reduction.\n• MTTR (Mean Time to Resolve / Contain): Average time from detection to threat containment/closure. Improved by automated runbooks, pre-approved response playbooks, and clear escalation paths.\n• Ticket Aging & Backlog Trend: Tracks how long unresolved tickets sit open (<30m, 30m–1h, 1–4h, 4–24h, >24h). Growing >24h backlog signals broken engineering handoffs or understaffing.\n• Escalation Compliance & Detection Effectiveness: Measures % of escalations accepted as valid by L2/L3 and % of alerts that are True Positives vs False Positives.\n\nAnatomy of an Executive Missed-P1 SLA Corrective Action Plan (CAP):\n1. Transparent Facts: Exact ticket ID, timestamps, target vs actual duration (never hide or manipulate timestamps!).\n2. Business Impact Assessment: Confirm whether the delay caused expanded blast radius.\n3. 5-Whys Root Cause: Identify systemic cause (e.g., alert storm from unscheduled Rapid7 scan buried P1 queue during shift handover).\n4. Immediate Containment + Permanent Systemic Fix: Named owner + target date (e.g., P1 pager override + scanner suppression + handover overlap check).',
        toolDemonstration: {
          toolName: 'SOC LEAD OS · SLA & Service Delivery Engine (Module 08)',
          scenario: 'Evaluating live SLA countdowns, aging buckets, and tuning contractual P1–P4 policy targets.',
          commandOrQuery: 'GET /api/sla/overview  +  PUT /api/sla/policies/P1 { ack_minutes, triage_minutes, escalation_minutes, resolution_minutes }',
          outputInterpretation:
            'Every alert and incident dynamically recalculates remainingMinutes, percentConsumed, AT_RISK (>=70%), and BREACHED (<0m) whenever policy targets change.',
        },
        practicalWalkthrough: [
          'Interact with the SLA Calculation Visualization diagram above to inspect each clock boundary (MTTD, MTTA, Triage, MTTR).',
          'Open SLA & Service Delivery (Module 08), review the live Open Queue SLA Countdowns table ordered by urgency, and identify any breached or at-risk tickets.',
          'Review the Configurable Priority SLA Targets editor and inspect how changing a target immediately recalculates compliance across Module 01 and Module 08.',
        ],
        commonMistakes: [
          'Gaming SLA metrics by auto-acknowledging alerts with a bot while no human actually reads them—clients and auditors see straight through this and lose all trust.',
          'Hardcoding generic SLA targets instead of configuring client-specific contractual priorities.',
          'Reporting only "average" MTTA/MTTR—hiding terrible P1 tail latencies (always track P1 separately from P3/P4!).',
        ],
        socLeadDecisionPerspective:
          'Never cover up a missed SLA. Deliver the breach notification proactively BEFORE the client discovers it, paired with confirmed zero-impact verification and a concrete, dated systemic fix.',
        interviewQuestions: [
          {
            question: 'Your team missed a P1 15-minute acknowledgement SLA by 12 minutes during an overnight shift. How do you communicate this to the Client CISO?',
            whatIsTested: 'Executive integrity, accountability without blame-shifting, and systemic corrective planning.',
            modelAnswer:
              'I notify the CISO proactively before the weekly review—never wait to be caught. I present four concise elements: (1) Exact timeline facts (alert fired 02:14, acknowledged 02:41, contained 03:05); (2) Confirmed impact (threat contained before lateral movement); (3) Systemic root cause (not blaming an individual—e.g., noisy log burst masked P1 visual queue during shift change); and (4) Concrete Corrective Action Plan with owner and date (dedicated P1 audio/SMS paging + tuned noisy rule + mandatory overlap queue check).',
          },
        ],
        assessmentQuestions: [
          {
            id: 'q-09-1-a',
            question: 'An alert fires at 10:00, an analyst acknowledges it at 10:08, containment finishes at 10:55, and full closure completes at 11:30. What are the Ack Time (MTTA sample) and Resolution Time (MTTR sample)?',
            options: [
              'Ack = 55m, Resolution = 8m',
              'Ack = 8 minutes, Resolution = 90 minutes (and Mean Time to Contain = 55 minutes)',
              'Ack = 90 minutes, Resolution = 8 minutes',
              'Both equal 45 minutes',
            ],
            correctIndex: 1,
            explanation:
              'Acknowledgement measures Detection -> Human Ack (8m); Containment measures Detection -> Contained (55m); Resolution measures Detection -> Closed/Resolved (90m).',
          },
        ],
        practicalExercise: {
          title: 'Audit Breached/At-Risk Queue & Verify SLA Configuration in Module 08',
          instructions:
            'Open SLA & Service Delivery (Module 08), inspect the live breached and at-risk tickets, examine the aging chart, and review P1–P4 policy thresholds.',
          linkedRoute: '/sla',
          linkedModuleName: 'SLA & Service Delivery (Module 08)',
          linkedRecordHint: 'Configurable P1–P4 Policies & Live Countdown Table',
          expectedDeliverable: 'Reviewed live SLA metrics and verified breach root-cause analysis.',
        },
        keyTakeaways: [
          'SLAs are client promises; SLOs are stricter internal early-warning buffers; KPIs track continuous operational maturity.',
          'Always segment MTTA/MTTR by priority (P1 vs P4)—blended averages hide P1 failures.',
          'Own missed SLAs proactively with transparent facts and systemic Corrective Action Plans.',
        ],
      },
    ],
  },
];
