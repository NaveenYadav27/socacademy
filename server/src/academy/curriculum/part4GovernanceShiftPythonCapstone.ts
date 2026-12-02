import type { AcademyModule, LevelDefinition } from '../types.js';

export const PART4_MODULES: AcademyModule[] = [
  {
    id: 'mod-10',
    code: 'MODULE 10',
    subsectionSlug: 'client-governance',
    title: 'Client Engagement and Governance',
    levelNumber: 5,
    levelName: 'LEVEL 5 — CLIENT GOVERNANCE AND EXECUTIVE COMMUNICATION',
    competencyDomain: 'GOVERNANCE',
    estimatedMinutes: 85,
    summary:
      'Master client-facing SOC leadership: technical vs executive reporting, WBR/MBR/QBR governance meetings, enterprise risk registers, audit evidence packages, third-party/vendor risk reviews, and executive stakeholder management.',
    linkedOpsRoute: '/client',
    linkedOpsLabel: 'Open Client Governance (Module 09)',
    socLeadExerciseSummary:
      'Prepare and export a live Monthly Service Review (MBR) PDF & CSV report from real operational records, update the Enterprise Risk Register, and record stakeholder decisions.',
    concepts: [
      {
        id: 'c-10-1',
        moduleId: 'mod-10',
        title: 'Executive Communication, WBR / MBR / QBR Governance, Risk Registers & Audit Evidence',
        learningObjective:
          'Translate raw SOC telemetry into board-ready WBR/MBR/QBR governance briefings, maintain an actionable Enterprise Risk Register, manage vendor/audit due diligence, and align client engineering and executive stakeholders.',
        whyItMattersToSocLead:
          'CISOs and VPs of Engineering do not renew SOC programs because you closed 4,000 alerts—they renew because you reduced measurable business risk, communicated transparently during crises, drove overdue cloud/CVE fixes to closure, and delivered clean evidence during SOC 2 / PCI / regulatory audits.',
        realWorldExample:
          'In Module 09 (Client Governance), Marcus Vance runs Meridian FinTech’s Weekly Operational Review (WBR), Monthly Service Review (MBR), and Quarterly Business Review (QBR) for CISO Catherine Brooks, Cloud Director Devon Brooks, VP AppSec Maya Lin, and Legal Counsel Jonathan Hayes—backed by live PDF/CSV exports and tracked Risk Register entries RSK-001 through RSK-003.',
        dailyLifeAnalogy:
          'A skilled commercial airline captain speaks differently to air traffic control (precise altitude, knots, headings = Technical Reporting) than to passengers (clear, calm arrival status and safety reassurance = Executive Reporting). Both are 100% accurate—just framed for what each audience needs to decide.',
        diagramType: 'SOC_ORG_HIERARCHY',
        diagramCaption: 'Client Governance & Executive Communication Cadence: SOC Telemetry → WBR / MBR / QBR → Risk Register & Decisions',
        technicalExplanation:
          'Structured Client Governance Cadence:\n1. Weekly Business / Operational Review (WBR — 30 min, Technical Directors + Security Ops): Active P1/P2 incident status, unassigned/overdue engineering remediation tickets, noisy alert tuning requests, upcoming change windows.\n2. Monthly Service Review (MBR — 60 min, Security Leadership + Client CISO): SLA compliance trend, MTTA/MTTR trajectory, cloud posture score movement, vulnerability burn-down by business unit, false-positive rate, and Corrective Action Plans.\n3. Quarterly Business Review (QBR — 90 min, CISO + Executive Leadership): Macro threat landscape, MITRE ATT&CK coverage maturity, risk register burn-down, 24×7 staffing capacity forecast, and next-quarter roadmap approvals.\n\nRisk Register, Vendor Risk & Audit Evidence:\n• Risk Register tracks systemic exposures (e.g., RSK-001 Static AWS IAM Keys) with Likelihood × Impact, single accountable Owner, Mitigation Plan, and Target Date—turning recurring alerts into permanent architecture fixes.\n• Audit Evidence & Third-Party Due Diligence: SOC 2 Type II, ISO 27001, PCI-DSS, and NYDFS auditors require immutable proof of alert review, incident response timelines, access reviews, vulnerability verification, and shift handover sign-offs. SOC LEAD OS’s immutable Audit Log (Module 11) and Client Reports history deliver audit-ready evidence on demand.',
        toolDemonstration: {
          toolName: 'SOC LEAD OS · Client Governance & Live PDF/CSV Exporter (Module 09)',
          scenario: 'Generating live Monthly Service Review PDF and Incident Summary CSV directly from SQL operational tables.',
          commandOrQuery: 'GET /api/client/reports/export?type=MONTHLY_SERVICE&format=PDF  +  POST /api/client/risks',
          outputInterpretation:
            'Streams an executive-formatted PDF containing live KPIs, SLA by priority, active incidents, cloud findings, vulnerabilities, and risk register items—and logs REPORT_EXPORTED in the audit trail.',
        },
        practicalWalkthrough: [
          'Open Client Governance (Module 09) and inspect Meridian FinTech’s Executive Stakeholder Directory and WBR/MBR/QBR review cards.',
          'Select "Monthly Service Review (MBR)" in the top export selector and click Export Live PDF to inspect a real data-driven report.',
          'Add or update an action item in Client Action Items & Approvals and review how open client dependencies appear automatically in Shift Handovers.',
        ],
        commonMistakes: [
          'Presenting raw SIEM query dumps and IP lists in a CISO QBR instead of business risk, SLA trends, and executive decisions needed.',
          'Ending governance meetings without documented Action Items, named owners, and due dates.',
          'Scrambling to gather screenshots 2 days before an annual SOC 2 audit instead of maintaining continuous audit-ready records.',
        ],
        socLeadDecisionPerspective:
          'Every executive meeting should end with three crystal-clear outputs: (1) What risk went DOWN this period, (2) What top 3 risks require leadership decision/unblocking RIGHT NOW, and (3) Exact owners and target dates.',
        interviewQuestions: [
          {
            question: 'How do you structure a Monthly SOC Service Review (MBR) for a demanding FinTech CISO?',
            whatIsTested: 'Executive presence, metric storytelling, and proactive governance leadership.',
            modelAnswer:
              'I lead with an Executive Risk & Health Scorecard on page 1 (SLA compliance, P1/P2 summary, Cloud Posture Score, Overdue Critical CVEs). Next, I cover Notable Incidents & Lessons Learned, followed by SLA/MTTA/MTTR trends (owning any miss transparently with a CAP). Then I present the Top 5 Engineering Remediation Blockers where I need CISO/VP Engineering air cover, and finish with agreed Action Items and dates.',
          },
        ],
        assessmentQuestions: [
          {
            id: 'q-10-1-a',
            question: 'What is the primary purpose of maintaining a Client Risk Register alongside daily SIEM alert triage?',
            options: [
              'To replace the SIEM entirely',
              'To elevate recurring systemic weaknesses (like static IAM keys or public S3 drift) into executive-sponsored architectural remediation with owners and target dates',
              'To list every individual port-scan IP address',
              'To avoid conducting post-incident reviews',
            ],
            correctIndex: 1,
            explanation:
              'Alerts treat symptoms; the Risk Register drives permanent executive-backed architectural risk reduction.',
          },
        ],
        practicalExercise: {
          title: 'Generate Live MBR Report & Log Governance Action Item in Module 09',
          instructions:
            'Open Client Governance (Module 09), export a live PDF or CSV report, approve the WBR review card, and log a new stakeholder action item.',
          linkedRoute: '/client',
          linkedModuleName: 'Client Governance (Module 09)',
          linkedRecordHint: 'Monthly Service Review Export & Action Items Panel',
          expectedDeliverable: 'Exported live report logged in audit trail + updated client governance record.',
        },
        keyTakeaways: [
          'Frame executive governance around business risk reduction, SLA transparency, and clear decisions needed.',
          'Run disciplined WBR (tactical), MBR (service delivery), and QBR (strategic) cadences.',
          'Continuous immutable audit trails make SOC 2 / ISO / regulatory compliance effortless.',
        ],
      },
    ],
  },
  {
    id: 'mod-11',
    code: 'MODULE 11',
    subsectionSlug: 'shift-management',
    title: 'Shift Handover and US Operations',
    levelNumber: 4,
    levelName: 'LEVEL 4 — TEAM AND SERVICE DELIVERY MANAGEMENT',
    competencyDomain: 'LEADERSHIP',
    estimatedMinutes: 75,
    summary:
      'Master 24×7 follow-the-sun shift transitions between India SOC pods and US business-hour operations: structured handover packets, open P1/P2 continuity, SLA-sensitive alerts, blockers, verbal overlap huddles, and formal timestamped sign-off.',
    linkedOpsRoute: '/handovers',
    linkedOpsLabel: 'Open Shift Handover Management (Module 07)',
    socLeadExerciseSummary:
      'Acknowledge and accept incoming India-to-US handover HO-2026-1201-IN2US, resolve pending blockers, and auto-compile a complete end-of-shift US-to-India handover packet.',
    concepts: [
      {
        id: 'c-11-1',
        moduleId: 'mod-11',
        title: 'Follow-the-Sun India ↔ US Shift Handover Protocol & Zero-Drop Operational Continuity',
        learningObjective:
          'Execute zero-drop India-to-US and US-to-India shift handovers capturing open P1/P2 incidents, unassigned/SLA-sensitive tickets, pending client responses, blockers, and explicit incoming lead acceptance.',
        whyItMattersToSocLead:
          'Industry post-mortems repeatedly prove that major breaches escalate from "contained" to "catastrophic" during the 30-minute gap between shifts—when outgoing teams log off assuming the incoming shift saw a Slack thread, and the incoming team assumes an open ticket is already handled. Formal, system-generated handovers with explicit acceptance eliminate this blind spot permanently.',
        realWorldExample:
          'At 08:30 EST (19:00 IST), outgoing India L3 Lead Arjun Mehta submits HO-2026-1201-IN2US listing 3 active P1 incidents, 2 unassigned alerts approaching SLA, 2 overdue vulnerabilities, and 2 pending client/cloud approvals. US Lead Marcus Vance reviews the briefing during the live 15-minute overlap huddle, verifies checklist items, and clicks "Accept Ownership" — writing an immutable audit timestamp.',
        dailyLifeAnalogy:
          'In hospital ICU nursing, bedside shift handover (SBAR: Situation, Background, Assessment, Recommendation) is legally required before an outgoing nurse can clock out. You never leave a critical patient’s IV status on a sticky note—both outgoing and incoming leads verify every vital sign and sign the chart.',
        diagramType: 'SHIFT_HANDOVER_FLOW',
        diagramCaption: 'Interactive India ↔ US Follow-the-Sun Shift Handover & Formal Sign-Off Workflow',
        technicalExplanation:
          'The 8 Non-Negotiable Components of an Enterprise Shift Handover:\n1. Shift Window & Named Leads: Exact UTC/EST/IST timestamps, Outgoing Lead, Incoming Lead.\n2. Open P1/P2 Incidents: Current NIST stage, containment status, exact next milestone, Incident Commander.\n3. Unresolved & Unassigned SIEM Alerts: Any alert still NEW/TRIAGING or approaching triage SLA.\n4. SLA-Sensitive Tickets: Explicit list of tickets >70% consumed or already breached.\n5. Pending Investigations: Ongoing L2/L3 forensics or awaiting user confirmation (e.g., Samuel Okafor PowerShell verification).\n6. Vulnerability & Cloud Follow-Ups: Overdue P1 CVEs and public cloud exposures requiring engineering push.\n7. Pending Client / Engineering Responses: Who we are waiting on, since when, and when to escalate next.\n8. Explicit Blockers & Assigned Next Actions: Actionable checklist + formal Incoming Lead Acknowledgement & Acceptance timestamp.\n\nGolden Rule of Handover Automation:\nNever rely on manual copy-pasting from memory—auto-compile open work directly from the live database, then layer human leadership context (blockers, client mood, next actions) on top.',
        toolDemonstration: {
          toolName: 'SOC LEAD OS · Auto-Compiled Shift Handover Engine (Module 07)',
          scenario: 'Auto-generating a US-to-India handover from live unresolved DB state and signing off acceptance.',
          commandOrQuery: 'POST /api/handovers/generate { direction: "US_TO_INDIA" }  ->  POST /api/handovers/:id/acknowledge { accept: true }',
          outputInterpretation:
            'Queries live open P1/P2 incidents, unresolved alerts, live SLA countdowns, overdue vulns, and pending client actions—guaranteeing zero forgotten tickets.',
        },
        practicalWalkthrough: [
          'Explore each node of the Shift Handover Workflow diagram above.',
          'Open Shift Handover Management (Module 07) and inspect HO-2026-1201-IN2US (India→US).',
          'Click "Accept Ownership" if pending, then use the top bar to Auto-Generate a live US→India handover packet and inspect how live records populate every section automatically.',
        ],
        commonMistakes: [
          'Using informal Slack messages ("pretty quiet shift, check Jira") as a shift handover.',
          'Logging off before the incoming lead explicitly acknowledges and accepts open P1 incidents.',
          'Omitting "waiting on client/engineering" dependencies so nobody follows up for 16 hours.',
        ],
        socLeadDecisionPerspective:
          'Ownership never evaporates into thin air: the Outgoing Lead retains 100% accountability for every P1/P2 incident until the Incoming Lead formally clicks Accept.',
        interviewQuestions: [
          {
            question: 'What makes a 24×7 India-to-US SOC shift handover fail, and how do you engineer a zero-drop handover process?',
            whatIsTested: 'Real-world follow-the-sun operations maturity.',
            modelAnswer:
              'Handovers fail when they rely on manual memory, lack explicit sign-off, or skip live overlap discussion. I eliminate drops with three controls: (1) Auto-compiled handover briefs pulled directly from live SIEM/Incident/SLA records so no P1/P2 or SLA-at-risk ticket can be forgotten; (2) A mandatory 15-minute live verbal overlap huddle for active P1/P2 context and blockers; and (3) Explicit Incoming Lead acceptance logged with an immutable audit timestamp before the outgoing lead signs off.',
          },
        ],
        assessmentQuestions: [
          {
            id: 'q-11-1-a',
            question: 'During shift transition, when does accountability for an active P1 incident transfer from the outgoing India Lead to the incoming US Lead?',
            options: [
              'Automatically at 08:00 EST on the clock even if no one joined',
              'Only after the incoming US Lead reviews the handover packet, confirms open P1 status/blockers, and formally acknowledges/accepts ownership',
              'As soon as the outgoing lead sends a Slack emoji',
              'Only after the incident is closed',
            ],
            correctIndex: 1,
            explanation:
              'Explicit two-party acceptance prevents orphaned P1 incidents during shift boundaries.',
          },
        ],
        practicalExercise: {
          title: 'Accept Incoming India Handover & Auto-Generate End-of-Shift US→India Handover',
          instructions:
            'Open Shift Handover Management (Module 07), accept HO-2026-1201-IN2US, and auto-generate a new US_TO_INDIA handover packet with a recorded blocker.',
          linkedRoute: '/handovers',
          linkedModuleName: 'Shift Handover Management (Module 07)',
          linkedRecordHint: 'HO-2026-1201-IN2US + Auto-Generate Live Handover',
          expectedDeliverable: 'Accepted incoming handover and auto-compiled outgoing handover stored in DB.',
        },
        keyTakeaways: [
          'Auto-compile shift handovers from live database records so zero tickets slip through cracks.',
          'Pair structured written handover packets with a focused EST/IST overlap verbal huddle.',
          'Outgoing ownership never ends until Incoming Lead explicitly accepts.',
        ],
      },
    ],
  },
  {
    id: 'mod-12',
    code: 'MODULE 12',
    subsectionSlug: 'tools-mastery',
    title: 'Python Automation for SOC Leads',
    levelNumber: 2,
    levelName: 'LEVEL 2 — TECHNICAL SOC OPERATIONS',
    competencyDomain: 'TECHNICAL',
    estimatedMinutes: 105,
    summary:
      'Build practical Python automation for enterprise SOC leadership: JSON/CSV processing, REST API authentication, log parsing, alert enrichment, automated SLA breach detection, Jira ticket automation, daily SOC reports, and vulnerability aging scripts.',
    linkedOpsRoute: '/analytics',
    linkedOpsLabel: 'Compare Automated Metrics in SOC Analytics (Module 12)',
    socLeadExerciseSummary:
      'Build and validate 5 practical SOC Python automation patterns: Alert Enrichment, SLA Breach Detector, Daily SOC Report Generator, Incident Summary Generator, and Vulnerability Aging Report.',
    concepts: [
      {
        id: 'c-12-1',
        moduleId: 'mod-12',
        title: 'Python REST APIs, JSON/CSV Log Processing, Alert Enrichment & SLA / Jira / Vulnerability Automation',
        learningObjective:
          'Write clean, resilient Python scripts using `requests`, `json`, `csv`, and `datetime` to enrich SIEM alerts, detect SLA breaches, automate Jira tickets, and generate daily executive SOC and vulnerability aging reports.',
        whyItMattersToSocLead:
          'An SOC Lead who can automate repetitive reporting, SLA checks, and API enrichments saves their team 15–20 hours every week and eliminates human spreadsheet errors. Even when L3 engineers build larger SOAR playbooks, your Python fluency lets you review code safely, prototype executive metrics rapidly, and spot broken API integrations immediately.',
        realWorldExample:
          'Instead of spending 90 minutes every Friday manually copying Rapid7 CVEs and Sumo Logic alert counts into Excel, an SOC Lead runs a 45-line Python script that calls the REST API with Bearer token auth, flags every overdue P1/P2 CVE and SLA-at-risk alert, auto-opens Jira follow-up comments, and outputs a clean CSV/Markdown briefing.',
        dailyLifeAnalogy:
          'Running an enterprise SOC without Python automation is like running an accounting firm with a pocket calculator and paper ledgers—you spend 80% of your day copying numbers instead of making strategic decisions. Python is your tireless digital chief-of-staff.',
        diagramType: 'PYTHON_SOC_PIPELINE',
        diagramCaption: 'Interactive Python SOC Automation Pipeline: Auth & Fetch → JSON Parse & Enrich → SLA/Aging Logic → Jira/CSV/Executive Output',
        technicalExplanation:
          '5 High-Value Python Automation Blueprints Every SOC Lead Must Master:\n1. Alert Enrichment Script: Reads SIEM JSON alerts, extracts source_ip/user_identity, queries Threat Intel / Asset Inventory APIs with timeouts and retry handling, and appends ASN, geo, and asset criticality.\n2. SLA Breach Detector: Parses ISO-8601 `event_timestamp` with `datetime.fromisoformat()`, computes elapsed minutes against configurable P1–P4 SLA dictionary, flags `AT_RISK (>=70%)` and `BREACHED (<0m)`, and posts webhook notifications.\n3. Daily SOC Report Generator: Aggregates total alerts, critical/high counts, MTTA/MTTR, SLA compliance %, and open incidents from JSON API into formatted CSV/Markdown summary.\n4. Incident Summary Generator: Compiles incident timeline, IOCs, evidence hashes, and containment actions into an executive CISO advisory template.\n5. Vulnerability Aging Report: Loads Rapid7/GHAS JSON/CSV exports, computes `(today - due_date).days` per owner, filters overdue CVSS >= 7.0 items, and groups by Engineering Director for WBR escalation.\n\nProduction Security Rules for SOC Scripts:\n• NEVER hardcode API keys or tokens in `.py` files—always load via `os.environ["API_TOKEN"]`.\n• Always pass `timeout=15`, check `resp.raise_for_status()`, and handle pagination & HTTP 429 rate limits.\n• Keep destructive response actions dry-run/approval-gated by default.',
        toolDemonstration: {
          toolName: 'Python 3 · Live SOC LEAD OS SLA Breach & Vuln Aging Automation',
          scenario: 'Authenticating against REST API, computing live SLA breaches, and generating overdue vulnerability CSV.',
          commandOrQuery:
            'import os, csv, requests\nfrom datetime import datetime, timezone\n\nTOKEN = os.environ["SOC_API_TOKEN"]\nHEADERS = {"Authorization": f"Bearer {TOKEN}"}\n\n# 1. Alert Enrichment + SLA Breach Detection\nalerts = requests.get("http://localhost:4000/api/alerts", headers=HEADERS, timeout=15).json()["alerts"]\nbreached = [a for a in alerts if a["sla"]["breached"] and a["status"] not in ("RESOLVED", "CLOSED")]\nprint(f"[SLA DETECTOR] Open Breached Alerts: {len(breached)}")\n\n# 2. Vulnerability Aging Report CSV\nvulns = requests.get("http://localhost:4000/api/vulnerabilities", headers=HEADERS, timeout=15).json()["vulnerabilities"]\nwith open("overdue_vulns.csv", "w", newline="") as f:\n    writer = csv.DictWriter(f, fieldnames=["cve_id", "cvss_score", "remediation_owner", "daysRemaining"])\n    writer.writeheader()\n    for v in vulns:\n        if v["overdue"]:\n            writer.writerow({k: v[k] for k in writer.fieldnames})',
          outputInterpretation:
            'Directly queries SOC LEAD OS live REST endpoints using environment-variable auth, detects real breached open alerts, and exports an executive-ready overdue vulnerability aging CSV.',
        },
        practicalWalkthrough: [
          'Click through each stage of the Python SOC Automation Pipeline diagram above.',
          'Review the 5 automation patterns (Alert Enrichment, SLA Detector, Daily Report, Incident Summary, Vuln Aging) and test your Python logic in the Practical Scenario Lab.',
          'Compare your script’s logic against live `/api/sla/overview` and `/api/vulnerabilities` outputs inside SOC LEAD OS.',
        ],
        commonMistakes: [
          'Hardcoding Jira or Sumo Logic API tokens inside scripts committed to GitHub (immediately triggering GHAS Secret Scanning P1 alerts!).',
          'Using naive local timestamps instead of UTC timezone-aware `datetime` objects—causing 5.5-hour IST / 5-hour EST SLA calculation bugs.',
          'Omitting `timeout` and error handling on REST calls, causing scheduled cron jobs to hang indefinitely.',
        ],
        socLeadDecisionPerspective:
          'Automate anything your team repeats more than twice a week, keep scripts small, readable, and version-controlled, and always enforce secret hygiene and UTC timestamps.',
        interviewQuestions: [
          {
            question: 'How would you use Python to automate daily SLA breach monitoring and Jira escalation for overdue critical vulnerabilities?',
            whatIsTested: 'Practical scripting fluency, API authentication safety, and timezone-aware SLA math.',
            modelAnswer:
              'I write a scheduled Python job that authenticates via environment-stored API tokens, pulls open alerts/vulnerabilities via paginated REST calls with timeouts, converts all ISO timestamps to UTC, compares elapsed age against our configurable P1–P4 SLA table, flags tickets at >=70% threshold or overdue, posts structured Jira comments/reminders via the Jira REST API (with deduplication so we don’t spam), and archives a daily CSV summary for WBR metrics.',
          },
        ],
        assessmentQuestions: [
          {
            id: 'q-12-1-a',
            question: 'When calculating SLA durations across US (EST) and India (IST) SOC shifts in Python, what is the single most important timestamp rule?',
            options: [
              'Store timestamps as local strings without timezones',
              'Always parse and compare timestamps in timezone-aware UTC (ISO-8601) before converting only for display',
              'Round all timestamps to the nearest day',
              'Subtract 5 hours manually from every timestamp',
            ],
            correctIndex: 1,
            explanation:
              'Mixing EST, EDT (daylight savings), and IST (+05:30) causes silent 1-hour or 10.5-hour SLA errors. All backend calculations must use timezone-aware UTC.',
          },
          {
            id: 'q-12-1-b',
            question: 'How must API tokens for Sumo Logic, Wiz, and Jira be supplied to SOC Python automation scripts?',
            options: [
              'Hardcoded at the top of the Python file for convenience',
              'Loaded securely at runtime from environment variables or a Secrets Manager—never committed to Git',
              'Stored in a public S3 bucket',
              'Passed inside query string URLs logged by proxies',
            ],
            correctIndex: 1,
            explanation:
              'Hardcoded tokens leak into Git history and trigger GHAS Secret Scanning compromises.',
          },
        ],
        practicalExercise: {
          title: 'Complete the Python SOC Automation Practical Lab',
          instructions:
            'Open Practical Scenario Labs and complete Lab LAB-12 (Python Alert Enrichment, SLA Breach Detector & Vulnerability Aging Automation).',
          linkedRoute: '/academy/labs',
          linkedModuleName: 'Practical Scenario Labs (LAB-12)',
          linkedRecordHint: 'Lab LAB-12 · Python SOC Automation Engine',
          expectedDeliverable: 'Validated Python automation workflow design & code logic.',
        },
        keyTakeaways: [
          'Use Python `requests`, `json`, `csv`, and UTC `datetime` to eliminate manual SOC reporting drudgery.',
          'Never hardcode credentials—always load tokens from environment variables or Secrets Manager.',
          'Always deduplicate automated Jira/Slack notifications so automation helps instead of spamming.',
        ],
      },
    ],
  },
  {
    id: 'mod-13',
    code: 'MODULE 13',
    subsectionSlug: 'labs',
    title: 'SOC Leadership Capstone Simulation',
    levelNumber: 6,
    levelName: 'LEVEL 6 — ENTERPRISE SOC LEAD SIMULATION',
    competencyDomain: 'LEADERSHIP',
    estimatedMinutes: 120,
    summary:
      'Execute a complete end-to-end Enterprise SOC Operations Lead shift inside live SOC LEAD OS: India handover takeover, SIEM triage, P1 Incident Command, analyst delegation, AWS/Wiz posture review, CVE prioritization, client comms, SLA audit, outgoing handover, and executive service delivery report.',
    linkedOpsRoute: '/academy/labs',
    linkedOpsLabel: 'Launch 12-Step SOC Leadership Capstone',
    socLeadExerciseSummary:
      'Complete all 12 verifiable enterprise SOC Lead Capstone steps across the live operational platform and earn your 4-pillar Executive Readiness Score (Technical, Leadership, Communication, Operational).',
    concepts: [
      {
        id: 'c-13-1',
        moduleId: 'mod-13',
        title: 'Full-Shift Enterprise SOC Operations Lead Command Synthesis',
        learningObjective:
          'Synthesize technical investigation, cloud/vulnerability risk prioritization, 24×7 India/US team leadership, SLA governance, and client CISO communication across one complete, verifiable enterprise shift.',
        whyItMattersToSocLead:
          'Knowing isolated concepts is not enough—real SOC leadership happens when an incoming handover, two P1 threats, an unassigned root-login alert, an overdue CVE, an overloaded analyst, and a CISO briefing all collide in the same 8-hour shift. The Capstone proves you can orchestrate the entire command center calmly and accurately.',
        realWorldExample:
          'Your Capstone runs directly against Meridian FinTech’s live SOC LEAD OS operational state: accepting HO-2026-1201-IN2US, triaging unassigned alerts, commanding P1 containment approvals, reviewing AWS Wiz exceptions, verifying overdue CVEs, balancing India/US team tickets, exporting a live executive PDF report, and compiling your US→India handover.',
        dailyLifeAnalogy:
          'This is your commercial pilot simulator check-ride: every gauge, radio call, weather alert, and emergency checklist runs simultaneously while an examiner evaluates both technical flight control and crew leadership.',
        diagramType: 'SOC_SHIFT_LIFECYCLE',
        diagramCaption: 'End-to-End 12-Step Enterprise SOC Lead Capstone Evaluation Architecture',
        technicalExplanation:
          'Capstone 4-Pillar Evaluation Model (100 Points Total):\n1. Technical Decisions (25%): Accurate SIEM triage, justified severity classification, AWS/Wiz risk prioritization, vulnerability verification.\n2. Leadership & Team Coordination (25%): Protecting analyst capacity, clean escalation handoffs, coaching/workload balance, approving containment runbooks responsibly.\n3. Client Communication & Governance (25%): Proactive CISO incident advisories, Risk Register/Action tracking, live executive service report delivery.\n4. Operational & SLA Performance (25%): Handover continuity (incoming acceptance + outgoing live auto-generation), SLA policy oversight, and complete audit trail integrity.',
        toolDemonstration: {
          toolName: 'SOC LEAD OS · Live Capstone Telemetry Validator',
          scenario: 'Automatically inspecting live database records across all 12 modules to score Capstone completion.',
          commandOrQuery: 'POST /api/academy/capstone/evaluate  ->  Verifies 12 real operational actions across SQL tables',
          outputInterpretation:
            'The Capstone evaluator queries real operational records (handovers, alerts, incidents, cloud findings, vulnerabilities, team reassignments, SLA checks, client reports, and audit logs) to compute your objective 4-pillar readiness score.',
        },
        practicalWalkthrough: [
          'Navigate to Practical Scenario Labs → Enterprise Capstone tab.',
          'Click "Start / Evaluate Live Capstone" to view real-time checkmarks for all 12 shift objectives.',
          'Use each step’s direct deep-link into the operational SOC LEAD OS module to execute the required command action, then re-evaluate to lock in your Leadership Capstone score.',
        ],
        commonMistakes: [
          'Treating the Capstone like a multiple-choice quiz instead of actually operating the real workflows across all modules.',
          'Forgetting end-of-shift hygiene: leaving open alerts unassigned or skipping the US→India handover report.',
        ],
        socLeadDecisionPerspective:
          'Execute calmly in priority order: (1) Handover & P1 Containment first, (2) Unassigned SLA risks second, (3) Cloud/CVE remediation & Client Comms third, (4) Outgoing handover & service report to close the shift cleanly.',
        interviewQuestions: [
          {
            question: 'Describe your end-to-end daily operating rhythm as an Enterprise SOC Operations Lead from shift start to shift handover.',
            whatIsTested: 'Holistic executive mastery of the entire SOC Lead role.',
            modelAnswer:
              'I start with the India-to-US handover huddle, confirming active P1/P2 status, blockers, and India analyst capacity. Immediately I clear unassigned P1/P2 alerts and intervene on any SLA-at-risk tickets. During active hours I command escalations, approve containment runbooks, review AWS/Wiz toxic attack paths and overdue CVEs with Engineering owners, run analyst QA coaching, and keep the Client CISO updated. Before shift end I audit zero unassigned P1/P2 ownership, auto-compile the US-to-India handover with blockers and next actions, and obtain formal acceptance from the incoming India Lead.',
          },
        ],
        assessmentQuestions: [
          {
            id: 'q-13-1-a',
            question: 'At the start of a chaotic US morning shift with an incoming India handover, an active P1 ransomware incident awaiting host isolation approval, and a low-priority P4 scanner alert, what is the right command order?',
            options: [
              'Close the P4 scanner alert first to pad ticket metrics',
              'Accept handover context -> Immediately review & approve P1 ransomware containment -> Assign unassigned P1/P2 SLA risks -> Drive Cloud/CVE follow-ups & Client CISO briefing',
              'Wait until the Weekly Business Review to discuss the P1 incident',
              'Disable all SIEM alerts until the afternoon',
            ],
            correctIndex: 1,
            explanation:
              'Always neutralize active P1 business-impacting threats and SLA breaches first before lower-priority hygiene.',
          },
        ],
        practicalExercise: {
          title: 'Complete the 12-Step Enterprise SOC Leadership Capstone',
          instructions:
            'Open Practical Scenario Labs → SOC Leadership Capstone tab, execute all 12 operational shift responsibilities across SOC LEAD OS, and submit for 4-pillar scoring.',
          linkedRoute: '/academy/labs',
          linkedModuleName: 'SOC Leadership Capstone Engine',
          linkedRecordHint: '12-Step Verifiable Full-Shift Enterprise Simulation',
          expectedDeliverable: 'Completed Capstone run with >=75% overall readiness score.',
        },
        keyTakeaways: [
          'True SOC Lead readiness unites technical depth, calm P1 command, people leadership, SLA rigor, and executive governance.',
          'Every Capstone objective maps directly to real day-one expectations of an Enterprise SOC Operations Lead.',
        ],
      },
    ],
  },
];

export const LEVEL_DEFINITIONS: LevelDefinition[] = [
  {
    level: 1,
    code: 'LEVEL 1',
    title: 'SOC FUNDAMENTALS',
    description: 'Master the SOC Lead role, L1/L2/L3/IR boundaries, 24×7 US/India delivery models, alert/incident taxonomy, and MITRE ATT&CK.',
    moduleIds: ['mod-00', 'mod-01'],
    requiredLabCount: 1,
    minAvgQuizScore: 70,
  },
  {
    level: 2,
    code: 'LEVEL 2',
    title: 'TECHNICAL SOC OPERATIONS',
    description: 'Master SIEM & Sumo Logic engineering, Netskope SASE/CASB/DLP, Jira Security Operations, and Python SOC automation.',
    moduleIds: ['mod-02', 'mod-06', 'mod-07', 'mod-12'],
    requiredLabCount: 3,
    minAvgQuizScore: 70,
  },
  {
    level: 3,
    code: 'LEVEL 3',
    title: 'INCIDENT AND CLOUD SECURITY LEADERSHIP',
    description: 'Command NIST incident response, 7 enterprise threat scenarios, AWS IAM/CloudTrail/Wiz CSPM, and Rapid7/GHAS/SAST/DAST vulnerability management.',
    moduleIds: ['mod-03', 'mod-04', 'mod-05'],
    requiredLabCount: 3,
    minAvgQuizScore: 75,
  },
  {
    level: 4,
    code: 'LEVEL 4',
    title: 'TEAM AND SERVICE DELIVERY MANAGEMENT',
    description: 'Lead 24×7 India/US analyst workloads, coaching & onboarding, configurable SLA/SLO/KPI governance, and zero-drop shift handovers.',
    moduleIds: ['mod-08', 'mod-09', 'mod-11'],
    requiredLabCount: 3,
    minAvgQuizScore: 75,
  },
  {
    level: 5,
    code: 'LEVEL 5',
    title: 'CLIENT GOVERNANCE AND EXECUTIVE COMMUNICATION',
    description: 'Lead WBR/MBR/QBR executive reviews, Risk Registers, audit evidence reporting, and pass SOC Lead interview readiness.',
    moduleIds: ['mod-10'],
    requiredLabCount: 1,
    minAvgQuizScore: 80,
  },
  {
    level: 6,
    code: 'LEVEL 6',
    title: 'ENTERPRISE SOC LEAD SIMULATION',
    description: 'Complete the 12-step verifiable Enterprise SOC Leadership Capstone across live operational modules.',
    moduleIds: ['mod-13'],
    requiredLabCount: 1,
    minAvgQuizScore: 80,
  },
];
