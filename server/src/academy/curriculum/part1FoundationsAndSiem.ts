import type { AcademyModule } from '../types.js';

export const PART1_MODULES: AcademyModule[] = [
  {
    id: 'mod-00',
    code: 'MODULE 00',
    subsectionSlug: 'foundations',
    title: 'Understanding the SOC Lead Role',
    levelNumber: 1,
    levelName: 'LEVEL 1 — SOC FUNDAMENTALS',
    competencyDomain: 'LEADERSHIP',
    estimatedMinutes: 75,
    summary:
      'Master the enterprise SOC mission, L1/L2/L3/Lead/Manager boundaries, US-onshore and India-offshore 24×7 delivery models, escalation hierarchies, and the balance between technical command and contractual service delivery.',
    linkedOpsRoute: '/team',
    linkedOpsLabel: 'Open Team Management (Module 06)',
    socLeadExerciseSummary:
      'Build an enterprise SOC organizational hierarchy across US Command and India 3-shift pods and map explicit accountability to L1, L2, L3, IR Lead, and SOC Operations Lead.',
    concepts: [
      {
        id: 'c-00-1',
        moduleId: 'mod-00',
        title: 'Enterprise SOC Mission, Tier Hierarchy & Role Boundaries (L1 / L2 / L3 / Lead / Manager)',
        learningObjective:
          'Differentiate the exact operational duties, decision rights, and escalation thresholds of L1 Analysts, L2 Analysts, L3 Engineers, SOC Operations Leads, and SOC Managers in a 24×7 enterprise security organization.',
        whyItMattersToSocLead:
          'Most SOC breakdowns occur because role boundaries blur under pressure: L1 analysts spend 90 minutes deep-diving a forensic binary while P1 alerts breach acknowledgement SLAs, or L3 engineers get pulled into routine phishing triage instead of fixing broken detection rules. As SOC Lead, you own operational choreography, escalation discipline, and workload balance across every tier.',
        realWorldExample:
          'At Meridian FinTech, during a simultaneous AWS IAM compromise (INC-2026-0412) and Treasury ransomware precursor (INC-2026-0413), L1 immediately validates telemetry and escalates within 9 minutes, L2 decodes artifacts and correlates CloudTrail/EDR logs, L3 executes deep threat hunting and detection engineering, the IR Lead drives containment forensics, while the SOC Operations Lead commands prioritization, approves simulated containment actions, protects SLA compliance, and briefs the Client CISO.',
        dailyLifeAnalogy:
          'Think of a Level-1 Trauma Hospital ER: Triage Nurses (L1) rapidly assess incoming patients and flag life-threatening emergencies; Emergency Physicians (L2) diagnose complex cases and stabilize patients; Surgical Specialists (L3/IR) perform intricate interventions; the Attending Shift Director (SOC Lead) allocates beds, prevents doctor burnout, approves critical procedures, and updates families (Clients); while the Hospital Administrator (SOC Manager) owns annual budget, hiring, and vendor contracts.',
        diagramType: 'SOC_ORG_HIERARCHY',
        diagramCaption: 'Interactive 24×7 Enterprise SOC Organizational Structure & Escalation Authority',
        technicalExplanation:
          'A Security Operations Center (SOC) is the centralized nerve center responsible for continuous prevention, detection, analysis, response, and reporting of cybersecurity threats. Modern enterprise SOCs operate on a tiered functional model to optimize Mean Time to Acknowledge (MTTA) and Mean Time to Resolve (MTTR) while controlling analyst cognitive load.\n\n• L1 Triage Analysts (24×7 front line): Monitor SIEM queues continuously, perform initial alert validation (True Positive vs False Positive), apply standard enrichment (IP reputation, asset criticality, user identity), close benign alerts with evidence, and escalate suspected threats within triage SLA.\n• L2 Investigation Analysts: Own deeper multi-source correlation (SIEM + CloudTrail + EDR + Netskope), scope lateral movement, collect forensic evidence, open Jira incident tickets, draft containment proposals, and manage P2/P3 incidents end-to-end.\n• L3 Security Engineers / Threat Hunters: Handle complex cloud IAM forensics, reverse-engineer obfuscated scripts, tune noisy Sumo Logic rules, build new MITRE ATT&CK detections, run proactive hunts, and partner with Cloud/AppSec engineering.\n• SOC Operations Lead (Player-Coach Commander): Bridges technical execution and client service delivery. Unlike an SOC Manager (who focuses on HR, budgets, hiring, and quarterly commercial governance), the SOC Lead is hands-on during shifts—commanding P1 escalations, auditing ticket quality, coaching analysts, enforcing SLAs, reviewing AWS/Wiz risks, and ensuring zero drop-off across shift handovers.',
        toolDemonstration: {
          toolName: 'SOC LEAD OS · Team Management & Executive Command',
          scenario: 'Auditing real-time tier distribution and overload conditions across US Command and India Pods.',
          commandOrQuery: 'GET /api/team  ->  Inspect structure { socLeads: 1, l1Analysts: 4, l2Analysts: 3, l3Engineers: 2, irLeads: 1 }',
          outputInterpretation:
            'Look at utilizationPct (assignedTicketsCount / maxCapacity). Whenever any L2/L3 engineer exceeds 80% utilization while P1 incidents are active, the SOC Lead must immediately rebalance non-critical tickets to available L1/L2 analysts.',
        },
        practicalWalkthrough: [
          'Open Module 06 (Team Management) and inspect the 11-person operational roster spanning US Command and India Pods Alpha, Bravo, and Night Watch.',
          'Check each tier’s live assigned tickets versus maximum capacity and note any analyst marked IN_INCIDENT or BUSY.',
          'Review who owns active P1 incidents (Elena Rostova IR, Arjun Mehta L3, Priya Nair L3) versus routine SIEM triage (Sneha Patel L1, Karthik Reddy L1).',
          'Practice reassigning a non-critical alert away from an analyst working a P1 incident to preserve focus and SLA compliance.',
        ],
        commonMistakes: [
          'Acting like a Super-L3 analyst: diving into a single log file for 3 hours while ignoring unassigned P1 alerts, SLA breaches, and client updates.',
          'Allowing L1 analysts to escalate raw alerts without initial enrichment (IP ASN, asset owner, user verification), causing L2 queue gridlock.',
          'Confusing SOC Lead accountability with SOC Manager responsibilities—failing to intervene in real-time shift bottlenecks.',
        ],
        socLeadDecisionPerspective:
          'Your golden leadership rule is Leverage Over Heroics: ask "Who is the right tier for this task, do they have clear decision criteria, and what risk is left unmonitored if I do this myself?" Protect L3 focus for high-complexity threats while coaching L1/L2 to elevate their investigation quality.',
        interviewQuestions: [
          {
            question: 'How does an SOC Operations Lead differ from a Senior L3 Analyst and an SOC Manager?',
            whatIsTested: 'Clarity on operational command vs deep individual contribution vs people/budget management.',
            modelAnswer:
              'A Senior L3 excels at deep technical forensics and detection engineering on individual threats. An SOC Manager focuses on hiring, budgets, vendor contracts, and strategic roadmap. An SOC Operations Lead sits at the operational bridge: accountable for live shift execution, SLA/KPI delivery, P1 incident command, workload balancing across US/India tiers, analyst quality coaching, and executive client communication.',
          },
        ],
        assessmentQuestions: [
          {
            id: 'q-00-1-a',
            question: 'An L1 analyst has spent 45 minutes reverse-engineering a PowerShell payload while two P1 alerts sit unacknowledged in the SIEM queue. What is the SOC Lead’s primary intervention?',
            options: [
              'Let the L1 finish so they learn reverse engineering on the job.',
              'Reassign the deep PowerShell analysis to L2/L3 immediately, refocus L1 on P1 acknowledgement SLA triage, and schedule structured L1 coaching afterward.',
              'Close the two P1 alerts temporarily to stop the SLA clock.',
              'Escalate directly to HR for performance failure.',
            ],
            correctIndex: 1,
            explanation:
              'Tier discipline protects MTTA/SLA compliance. Deep deobfuscation belongs with L2/L3; L1 must maintain front-line triage velocity while receiving structured coaching off-critical-path.',
          },
          {
            id: 'q-00-1-b',
            question: 'Which responsibility belongs uniquely to the SOC Operations Lead rather than solely to an L3 Engineer?',
            options: [
              'Writing a Sumo Logic regex parser',
              'Balancing 24×7 shift workloads, enforcing contractual SLAs, and delivering client executive incident updates',
              'Decoding a Base64 payload',
              'Running a single Rapid7 asset scan',
            ],
            correctIndex: 1,
            explanation:
              'The SOC Lead uniquely combines technical oversight with 24×7 service delivery, SLA governance, team capacity management, and client stakeholder communication.',
          },
        ],
        practicalExercise: {
          title: 'Audit SOC Roster & Rebalance Active Queue Ownership',
          instructions:
            'Navigate to Team Management (Module 06), inspect the US + India pod hierarchy, check each analyst’s active tickets, and verify onboarding status for junior L1 analysts.',
          linkedRoute: '/team',
          linkedModuleName: 'Team Management (Module 06)',
          linkedRecordHint: 'Review Marcus Vance (Lead), Elena Rostova (IR), Arjun Mehta (L3), Rohan Kulkarni (L2), Karthik Reddy (L1)',
          expectedDeliverable: 'Verified shift coverage and recorded workload assessment in your exercise notes.',
        },
        keyTakeaways: [
          'Clear L1/L2/L3/IR/Lead boundaries prevent SLA breaches and L2/L3 burnout.',
          'The SOC Lead owns BOTH technical escalation quality and contractual service delivery.',
          'Never sacrifice queue visibility and P1 command to act as a lone-wolf investigator.',
        ],
      },
      {
        id: 'c-00-2',
        moduleId: 'mod-00',
        title: '24×7 Onshore US & Offshore India Operating Model, Cadence & Service Delivery',
        learningObjective:
          'Operate a follow-the-sun US-business-hour and India 3-shift SOC delivery model while balancing daily technical operations with weekly, monthly, and quarterly service governance.',
        whyItMattersToSocLead:
          'Managing a distributed US-onshore and India-offshore SOC is a core enterprise requirement. Time-zone gaps create silent failure points: overnight India escalations stall waiting for US client approvals, or US engineering changes trigger alert storms during India night shifts. You are the glue connecting both regions into one seamless 24×7 defense operation.',
        realWorldExample:
          'Meridian FinTech’s SOC runs three overlapping 8.5-hour India pods (Alpha 06:00–14:30 IST, Bravo 14:00–22:30 IST, Night Watch 22:00–06:30 IST) synchronized with the US Operations Lead (08:00–18:00 EST). During the 3-hour morning EST / evening IST overlap window (08:30–11:30 EST / 19:00–22:00 IST), the US Lead reviews India’s handover, runs joint P1 war rooms, approves containment actions, and coaches India L1/L2 analysts directly.',
        dailyLifeAnalogy:
          'A follow-the-sun SOC operates like an Olympic 4×400m relay race: raw speed matters far less than a flawless baton pass inside the exchange zone. If the runner drops the baton (incomplete handover notes, unclear incident ownership, or undocumented client promises), the entire team loses regardless of individual talent.',
        diagramType: 'SOC_SHIFT_LIFECYCLE',
        diagramCaption: '24×7 Follow-the-Sun Operating Cadence: India Pods ↔ US Command Overlap & Governance Rhythm',
        technicalExplanation:
          'Operating an enterprise managed or hybrid SOC requires mastering two parallel tracks:\n\n1. Technical Operations (Real-Time Defense): Continuous alert monitoring, threat correlation, incident containment, cloud misconfiguration response, vulnerability triage, and runbook execution.\n2. Service Delivery (Contractual Reliability): SLA compliance (MTTA/MTTD/MTTR), ticket quality assurance, staffing coverage, handover continuity, client WBR/MBR/QBR reporting, risk register tracking, and audit readiness.\n\nCadence of an Enterprise SOC Lead:\n• Daily: Review India-to-US handover, audit unassigned P1/P2 alerts and SLA countdowns, command active incidents, approve containment actions, follow up overdue critical vulnerabilities/AWS risks, update client stakeholders, and execute US-to-India handover.\n• Weekly: Run Weekly Operational Review (WBR), audit false-positive trends and detection tuning backlog, conduct 1:1 quality/coaching checks with India pod leads.\n• Monthly: Deliver Monthly Service Review (MBR) covering SLA trends, MTTR/MTTA improvement, cloud posture trajectory, and vulnerability burn-down.\n• Quarterly: Lead Quarterly Business Review (QBR) with Client CISO covering threat intelligence landscape, detection coverage maturity (MITRE ATT&CK), staffing capacity, and strategic roadmap.',
        toolDemonstration: {
          toolName: 'SOC LEAD OS · MY SOC SHIFT & Shift Handover',
          scenario: 'Synchronizing EST & IST clocks and executing the 3-phase daily SOC Lead playbook.',
          commandOrQuery: 'GET /api/shift/workspace  +  GET /api/dashboard/topbar (EST & IST live clocks)',
          outputInterpretation:
            'The top command bar permanently pairs EST and IST time with active India analyst counts and US shift status so every escalation decision accounts for live regional staffing.',
        },
        practicalWalkthrough: [
          'Open MY SOC SHIFT and examine the three structured operational phases: Start of Shift, During Shift, and End of Shift.',
          'Observe the EST and IST clocks in the top navigation bar alongside India active analyst count.',
          'Review incoming handover HO-2026-1201-IN2US and inspect how overnight India Pod work links directly into US morning priorities.',
        ],
        commonMistakes: [
          'Treating offshore India teams as passive "ticket pushers" instead of empowering pod leads with clear authority, shared context, and two-way feedback.',
          'Scheduling major client remediation reviews without checking India/US overlap windows, cutting off the L3 engineer who investigated the incident.',
          'Focusing 100% on daily fires while letting weekly tuning and monthly executive reporting slip until the night before a QBR.',
        ],
        socLeadDecisionPerspective:
          'Build systems that work when you sleep. Documented runbooks, explicit escalation thresholds, and disciplined overlap huddles ensure India pods make confident 03:00 EST decisions without waiting 5 hours for US wake-up.',
        interviewQuestions: [
          {
            question: 'How do you maintain high quality and seamless continuity when leading an offshore India 24×7 SOC team from US business hours?',
            whatIsTested: 'Cross-cultural leadership, shift overlap mechanics, handover rigor, and QA governance.',
            modelAnswer:
              'I institutionalize a structured 30-minute overlap handover ritual using automated ticket summaries, clear P1/P2 escalation matrices, and named shift leads in every India pod. I run weekly ticket QA sampling and coaching during the EST/IST overlap window, track analyst capacity objectively to prevent burnout, and ensure India engineers co-own detection tuning and post-incident reviews so they feel like one unified team.',
          },
        ],
        assessmentQuestions: [
          {
            id: 'q-00-2-a',
            question: 'What is the fundamental distinction between Technical Operations and Service Delivery in an enterprise SOC?',
            options: [
              'Technical Operations uses Python; Service Delivery only uses spreadsheets.',
              'Technical Operations executes threat detection and incident response; Service Delivery ensures measurable SLA compliance, handover reliability, governance reporting, and client trust.',
              'Service Delivery replaces Technical Operations once SIEM rules are tuned.',
              'Technical Operations is offshore only; Service Delivery is onshore only.',
            ],
            correctIndex: 1,
            explanation:
              'A great SOC Lead integrates both: strong technical defense paired with predictable, auditable SLA delivery and executive governance.',
          },
        ],
        practicalExercise: {
          title: 'Walk Through the Complete US Morning Takeover in MY SOC SHIFT',
          instructions:
            'Open MY SOC SHIFT, inspect the incoming India-to-US handover card, verify active P1/P2 incidents, and check off completed Start-of-Shift items.',
          linkedRoute: '/my-shift',
          linkedModuleName: 'MY SOC SHIFT Workspace',
          linkedRecordHint: 'Handover HO-2026-1201-IN2US & Start-of-Shift Checklist',
          expectedDeliverable: 'Start-of-Shift operational review validated with live shift checklist.',
        },
        keyTakeaways: [
          'The EST/IST overlap window is your highest-leverage coaching and incident-alignment time.',
          'Technical excellence without SLA/governance discipline fails enterprise clients.',
          'Daily, weekly, monthly, and quarterly rhythms keep the SOC proactive instead of reactive.',
        ],
      },
    ],
  },
  {
    id: 'mod-01',
    code: 'MODULE 01',
    subsectionSlug: 'foundations',
    title: 'SOC Operations Fundamentals',
    levelNumber: 1,
    levelName: 'LEVEL 1 — SOC FUNDAMENTALS',
    competencyDomain: 'TECHNICAL',
    estimatedMinutes: 70,
    summary:
      'Master the end-to-end SOC operating lifecycle: event vs alert vs incident distinction, threat intelligence enrichment, severity vs priority matrices, MITRE ATT&CK mapping, and standard operating procedures.',
    linkedOpsRoute: '/',
    linkedOpsLabel: 'Open Executive Command Center (Module 01)',
    socLeadExerciseSummary:
      'Trace a complete SOC operating shift from raw event ingestion through alert triage, MITRE ATT&CK mapping, incident escalation, and executive KPI reporting.',
    concepts: [
      {
        id: 'c-01-1',
        moduleId: 'mod-01',
        title: 'Event vs Alert vs Incident, Severity vs Priority & MITRE ATT&CK Operational Mapping',
        learningObjective:
          'Distinguish raw security events, correlated alerts, and formal incidents; apply business-impact severity/priority matrices; and operationalize MITRE ATT&CK tactics and techniques during triage.',
        whyItMattersToSocLead:
          'Misclassifying events as incidents floods leadership bridges with noise, while downgrading high-impact threats causes breaches. Furthermore, mapping alerts to MITRE ATT&CK lets an SOC Lead spot multi-stage intrusion chains (e.g., Initial Access T1078 → Privilege Escalation T1098 → Exfiltration T1567) instead of treating alerts as isolated events.',
        realWorldExample:
          'When CloudTrail emits an AttachUserPolicy event (raw event), Sumo Logic rule SUMO-AWS-IAM-004 fires a Critical Alert (SL-90411) mapped to MITRE Privilege Escalation T1098.001. Because it targets a Critical Production AWS account from a Tor exit node and correlates with CreateAccessKey (SL-90412), it meets formal escalation criteria and becomes P1 Incident INC-2026-0412.',
        dailyLifeAnalogy:
          'In home security: every motion sensor ping is an Event (wind, pet, or person); a midnight glass-break sensor trigger is an Alert; a confirmed intruder inside the house requiring police dispatch is an Incident. MITRE ATT&CK is the burglary playbook describing how intruders scout, pick locks, disable cameras, and steal valuables.',
        diagramType: 'ESCALATION_FLOWCHART',
        diagramCaption: 'Event → Alert → Correlated Incident Classification & MITRE ATT&CK Escalation Decision Tree',
        technicalExplanation:
          '1. Event: Any observable log record across infrastructure (successful SSH login, DNS query, S3 GetObject). Enterprises ingest millions to billions of events daily.\n2. Alert: An automated signal generated when events match a detection rule, anomaly threshold, or threat-intelligence indicator. Alerts require analyst triage.\n3. Incident: A validated security event or correlated alert cluster that threatens confidentiality, integrity, or availability of enterprise assets and requires structured containment and formal tracking.\n\nSeverity vs Priority Matrix:\n• Severity measures technical threat magnitude (CRITICAL, HIGH, MEDIUM, LOW) based on attacker capability and exploitability.\n• Priority (P1–P4) determines operational response speed and SLA targets by combining Technical Severity × Asset Business Criticality. A Medium vulnerability on an isolated test box is P4; the same technical weakness on a public Production Payment Gateway becomes P2 or P1.\n\nMITRE ATT&CK Operationalization:\n• Tactics answer WHY the adversary acted (Initial Access, Execution, Persistence, Privilege Escalation, Credential Access, Lateral Movement, Collection, Exfiltration, Impact).\n• Techniques/Sub-techniques answer HOW (e.g., T1003.001 LSASS Memory, T1490 Inhibit System Recovery via vssadmin). SOC Leads use ATT&CK coverage matrices to spot blind spots and guide L2/L3 hunting.',
        toolDemonstration: {
          toolName: 'SOC LEAD OS · Executive Command & SIEM Stream',
          scenario: 'Correlating alert severity, MITRE ATT&CK techniques, and active incident lifecycle metrics.',
          commandOrQuery: 'GET /api/alerts  ->  Inspect { correlation_id: "CORR-IAM-412", mitre_tactic: "Privilege Escalation", mitre_technique: "T1098.001", priority: "P1" }',
          outputInterpretation:
            'Notice how SL-90411 and SL-90412 share correlation_id CORR-IAM-412 and map to sequential ATT&CK stages (Privilege Escalation + Persistence), immediately justifying P1 escalation.',
        },
        practicalWalkthrough: [
          'Open Executive Command Center (Module 01) and inspect live Total Alerts vs Open Incidents vs Active Investigations.',
          'Open SIEM Operations (Module 02) and click SL-90411 to view its MITRE ATT&CK mapping, Threat Intel enrichment score (98), and correlated event SL-90412.',
          'Compare a Critical alert on a Production AWS root account (SL-90435, P1) with a Low scanner alert (SL-90401, P4 False Positive).',
        ],
        commonMistakes: [
          'Using Severity and Priority interchangeably without factoring in business criticality of the affected asset.',
          'Closing individual alerts in isolation without checking correlated events across the same user identity, host, or source IP.',
          'Treating MITRE ATT&CK tags as decorative labels instead of using them to predict the attacker’s next stage (e.g., seeing Credential Access and immediately hunting for Lateral Movement).',
        ],
        socLeadDecisionPerspective:
          'Always enforce justified severity overrides. In SOC LEAD OS, changing alert severity requires written justification and writes an immutable audit log entry—teaching analysts that every classification decision must withstand client and regulatory audit.',
        interviewQuestions: [
          {
            question: 'Explain how you determine P1 vs P2 priority when a high-severity alert fires on a staging server versus a production payment server.',
            whatIsTested: 'Business-risk thinking rather than blind reliance on default SIEM rule severity.',
            modelAnswer:
              'Priority equals Technical Severity weighted by Business Criticality and Blast Radius. A High alert on an isolated staging host with synthetic data is typically P3 unless it shares IAM roles or network pathways into production. The same alert on a production payment gateway handling regulated customer PII is P1 because of direct revenue, regulatory, and trust impact.',
          },
        ],
        assessmentQuestions: [
          {
            id: 'q-01-1-a',
            question: 'An alert shows vssadmin.exe delete shadows /all /quiet on a Treasury Finance workstation. Which MITRE ATT&CK tactic and technique apply, and what priority should the SOC Lead assign?',
            options: [
              'Discovery (T1046) — Priority P4',
              'Impact — Inhibit System Recovery (T1490) — Priority P1 Critical',
              'Reconnaissance (T1595) — Priority P3',
              'Resource Development (T1583) — Priority P2',
            ],
            correctIndex: 1,
            explanation:
              'Deleting Volume Shadow Copies is classic ransomware precursor behavior (MITRE Impact / T1490) requiring immediate P1 response and host isolation.',
          },
        ],
        practicalExercise: {
          title: 'Inspect Live MITRE ATT&CK Correlation Across Executive & SIEM Modules',
          instructions:
            'Open SIEM Operations, review SL-90411 and SL-90419, examine their MITRE ATT&CK tactics, and review correlated events.',
          linkedRoute: '/siem',
          linkedModuleName: 'SIEM Operations (Module 02)',
          linkedRecordHint: 'Alerts SL-90411 (T1098.001) and SL-90419 (T1490)',
          expectedDeliverable: 'Confirmed understanding of event-to-alert-to-incident correlation in live telemetry.',
        },
        keyTakeaways: [
          'Events are raw facts; Alerts are suspicious signals; Incidents are validated threats impacting the business.',
          'Priority combines Technical Severity with Asset Criticality and Exposure.',
          'MITRE ATT&CK turns isolated alerts into predictable attacker kill-chains.',
        ],
      },
    ],
  },
  {
    id: 'mod-02',
    code: 'MODULE 02',
    subsectionSlug: 'siem',
    title: 'SIEM Architecture and Sumo Logic',
    levelNumber: 2,
    levelName: 'LEVEL 2 — TECHNICAL SOC OPERATIONS',
    competencyDomain: 'TECHNICAL',
    estimatedMinutes: 110,
    summary:
      'Master end-to-end SIEM pipelines (ingestion, parsing, normalization, indexing, correlation, retention), Sumo Logic Collectors, Sources, Search Operators, Scheduled Searches, Cloud SIEM Signals/Insights, and false-positive tuning.',
    linkedOpsRoute: '/siem',
    linkedOpsLabel: 'Open Sumo Logic SIEM Operations (Module 02)',
    socLeadExerciseSummary:
      'Review an L1 analyst’s Sumo Logic triage investigation, audit raw JSON and enrichment evidence, and decide whether to close, tune/suppress, investigate further, or escalate to L2/L3.',
    concepts: [
      {
        id: 'c-02-1',
        moduleId: 'mod-02',
        title: 'SIEM Data Pipeline & Sumo Logic Collection Architecture (Collectors, Sources & Normalization)',
        learningObjective:
          'Explain how telemetry flows from endpoints, firewalls, and AWS into Sumo Logic via Installed/Hosted Collectors, Source Categories, parsing, normalization, and retention tiers.',
        whyItMattersToSocLead:
          'A SIEM is blind to anything it fails to ingest or parse properly. When an auditor asks "Did we detect AWS IAM changes last Tuesday?" or when detection rules silently stop firing after a log format update, the SOC Lead must diagnose whether the break occurred at the collector, source category, field extraction rule, or SIEM correlation layer.',
        realWorldExample:
          'After Meridian FinTech upgraded its Partner API Gateway, JSON auth logs shifted a field name from client_ip to x_forwarded_for. Because the Sumo Logic Field Extraction Rule (FER) was not updated, brute-force detection rule SUMO-API-BF-002 stopped matching for 6 hours until the SOC Lead noticed zero auth hits on the health dashboard and tasked L3 to update the parser.',
        dailyLifeAnalogy:
          'Think of an international postal sorting hub: Mailboxes and trucks (Installed & Hosted Collectors) gather parcels from every city (Log Sources); barcode labels (Source Categories like prod/aws/cloudtrail) route them; scanners translate foreign addresses into one standard format (Parsing & Normalization); warehouse shelves organize them for instant retrieval (Indexing & Retention).',
        diagramType: 'SIEM_DATA_FLOW',
        diagramCaption: 'Interactive SIEM & Sumo Logic Pipeline: Log Sources → Collectors → Parsing/FER → Cloud SIEM Signals → Insights',
        technicalExplanation:
          'SIEM Architecture Stages:\n1. Log Sources: OS logs (Windows Security/Sysmon, Linux auditd), network (Firewall, VPN, DNS), cloud (AWS CloudTrail, GuardDuty, S3 Access Logs), SaaS (Okta, M365, Netskope, GitHub).\n2. Ingestion & Sumo Logic Collectors:\n   • Installed Collectors: Lightweight agent installed on on-prem/EC2 servers to tail local files, Windows Event Logs, or receive Syslog.\n   • Hosted Collectors (Cloud-to-Cloud): Serverless Sumo Logic endpoints ingesting via HTTP Sources, AWS S3 CloudTrail Sources, Cloud Syslog, or Cloud-to-Cloud API integrations.\n   • Source Categories (_sourceCategory): Hierarchical metadata tags (e.g., prod/aws/cloudtrail, corp/okta/auth) used to scope queries fast and control RBAC/retention.\n3. Parsing & Normalization: Field Extraction Rules (FERs) and Cloud SIEM Mappers extract raw log text/JSON into standardized schema fields (srcDevice_ip, user_username, action, destDevice_hostname) so one rule works across vendors.\n4. Indexing, Partitions & Retention: Hot partitions power sub-second threat hunting (30–90 days); Infrequent/Audit tiers hold compliance archives (1–7 years) cost-effectively.\n5. Correlation, Monitors & Cloud SIEM: Raw logs generate Signals (individual rule matches), which Cloud SIEM clusters by Entity (user, IP, hostname) into high-fidelity Insights once risk scores exceed threshold.',
        toolDemonstration: {
          toolName: 'Sumo Logic Log Search & Cloud SIEM',
          scenario: 'Detecting AWS IAM privilege escalation and access key minting from anomalous IPs.',
          commandOrQuery:
            '_sourceCategory=prod/aws/cloudtrail\n| json "eventName", "sourceIPAddress", "userIdentity.userName", "requestParameters.policyArn" as event, src_ip, actor, policy nodrop\n| where event in ("AttachUserPolicy", "CreateAccessKey", "PutUserPolicy")\n| count by actor, src_ip, event, policy\n| sort by _count desc',
          outputInterpretation:
            'Immediately isolates actor=aws-prod-iam-ci-deployer executing AttachUserPolicy (AdministratorAccess) and CreateAccessKey from 185.220.101.47, matching alerts SL-90411 and SL-90412.',
        },
        practicalWalkthrough: [
          'Click through each stage of the interactive SIEM Data Flow diagram above to inspect inputs, outputs, and failure modes.',
          'Open SIEM Operations (Module 02), select SL-90411, and inspect the Raw Sumo Logic Event JSON panel alongside the Enrichment JSON panel.',
          'Trace how raw fields (eventName, sourceIPAddress, userAgent) were normalized into alert metadata (User Identity, Source IP, MITRE Technique).',
        ],
        commonMistakes: [
          'Running broad wildcard searches (_sourceCategory=*) without scoping time range or sourceCategory, causing slow investigations during P1 outages.',
          'Failing to monitor collector ingestion health—missing silent log-source dropouts for days.',
          'Alerting directly on every raw Signal instead of using Entity-based Insights or correlation thresholds, burying L1 in alert fatigue.',
        ],
        socLeadDecisionPerspective:
          'Treat SIEM telemetry health like life-support monitoring. Review ingestion drop alerts every shift, mandate standardized _sourceCategory naming conventions, and track detection coverage against high-risk enterprise assets.',
        interviewQuestions: [
          {
            question: 'In Sumo Logic Cloud SIEM, what is the difference between a Record, a Signal, and an Insight?',
            whatIsTested: 'Hands-on mastery of Sumo Logic Cloud SIEM architecture.',
            modelAnswer:
              'A Record is a normalized, parsed log event mapped to the Cloud SIEM schema. A Signal is generated when a Record matches a detection rule (carrying a severity score and Entity). An Insight is a correlated cluster of multiple Signals tied to the same Entity (e.g., an IAM user or workstation) whose cumulative activity score crosses the alert threshold—dramatically reducing alert fatigue for SOC analysts.',
          },
        ],
        assessmentQuestions: [
          {
            id: 'q-02-1-a',
            question: 'Which Sumo Logic component is best suited for ingesting AWS CloudTrail logs directly from an S3 bucket without managing an EC2 agent?',
            options: [
              'Installed Collector with Local File Source',
              'Hosted Collector with AWS S3 / CloudTrail Source',
              'Windows Event Forwarding Collector',
              'Manual CSV Upload',
            ],
            correctIndex: 1,
            explanation:
              'Hosted Collectors are cloud-native, agentless collectors in Sumo Logic ideal for AWS S3, CloudTrail, HTTP, and SaaS API ingestion.',
          },
          {
            id: 'q-02-1-b',
            question: 'Why does Cloud SIEM cluster Signals into Entity-based Insights?',
            options: [
              'To delete old logs automatically',
              'To correlate lower-level suspicious behaviors around a single user, host, or IP into high-fidelity actionable investigations',
              'To bypass log retention requirements',
              'To disable MITRE ATT&CK tagging',
            ],
            correctIndex: 1,
            explanation:
              'Clustering Signals around an Entity surfaces multi-step attacks (like brute force followed by privilege escalation) while dramatically reducing L1 alert noise.',
          },
        ],
        practicalExercise: {
          title: 'Inspect Raw Sumo Logic Event JSON & Correlated Signals',
          instructions:
            'Open SIEM Operations (Module 02), inspect alerts SL-90411 and SL-90412, compare their Raw JSON payloads, and add a triage note documenting the entity correlation.',
          linkedRoute: '/siem',
          linkedModuleName: 'SIEM Operations (Module 02)',
          linkedRecordHint: 'Alerts SL-90411 & SL-90412 (Correlation CORR-IAM-412)',
          expectedDeliverable: 'Verified raw JSON field inspection and correlation note logged in SIEM Operations.',
        },
        keyTakeaways: [
          'Strong _sourceCategory taxonomy and Field Extraction Rules are the foundation of fast investigations.',
          'Hosted Collectors handle cloud/SaaS telemetry; Installed Collectors handle on-prem/host logs.',
          'Cloud SIEM Signals + Entity Context -> Insights solve L1 alert fatigue.',
        ],
      },
      {
        id: 'c-02-2',
        moduleId: 'mod-02',
        title: 'Detection Engineering, Search Operators, False-Positive Tuning & L1 Investigation QA',
        learningObjective:
          'Write Sumo Logic search queries for brute-force and admin anomalies, engineer disciplined false-positive tuning without creating blind spots, and perform SOC Lead QA reviews of L1 investigations.',
        whyItMattersToSocLead:
          'When false-positive rates exceed 25–30%, analysts experience alert fatigue and start rubber-stamping real breaches as benign. Yet reckless alert suppression creates catastrophic blind spots. The SOC Lead governs the tuning feedback loop: auditing L1 closures, approving scoped exceptions, and prioritizing L3 detection improvements.',
        realWorldExample:
          'Rapid7 internal vulnerability scans (SL-90401) triggered 40 port-sweep alerts every Tuesday night. Instead of disabling rule SUMO-NET-SCAN-008 globally, the SOC Lead instructed L3 to add a tightly scoped suppression matching ONLY source_ip=10.42.2.15 AND user=svc-rapid7-scanner during approved change windows—cutting false positives by 18% while preserving detection of unauthorized internal scanning.',
        dailyLifeAnalogy:
          'Tuning a SIEM rule is like calibrating a smoke detector in a commercial kitchen: unplugging the battery stops the nuisance alarms but burns down the restaurant. Moving the sensor slightly and pairing heat + particulate thresholds eliminates cooking steam false alarms while still catching real fires immediately.',
        diagramType: 'SIEM_DATA_FLOW',
        diagramCaption: 'Detection Tuning & L1 Quality Assurance Closed-Loop Workflow',
        technicalExplanation:
          'Core Sumo Logic Investigation Operators:\n• Scope & Filter: `_sourceCategory=corp/vpn/auth "FAILURE" | where !(src_ip in ("10.0.0.0/8"))`\n• Parse: `| json auto` or `| parse "user=* src=* status=*" as user, src_ip, status`\n• Aggregate: `| timeslice 5m | count as fails by _timeslice, src_ip, user | where fails >= 50`\n• Enrich & Threat Intel: `| lookup type, actor from sumo://threat/cs on threat=src_ip`\n• Scheduled Searches & Monitors: Run automated detection queries on sliding windows (e.g., every 5 minutes over 15-minute data) to trigger alerts, webhooks, or Jira tickets.\n\nFalse-Positive Tuning Discipline:\n1. Never tune without validating root cause (e.g., verify Change Ticket CHG-22014 for scanner traffic).\n2. Scope exclusions narrowly using at least 2–3 combined attributes (IP + Service Account + Process Path + Hostname).\n3. Set expiration review dates on temporary suppressions.\n4. Track False Positive Rate (%) and Escalation Quality (%) weekly in SOC Analytics (Module 12).\n\nSOC Lead QA Review Checklist for L1 Tickets:\n• Did the analyst verify asset criticality and user identity?\n• Did they inspect raw event fields (not just the alert title)?\n• Did they check correlated events +/- 30 minutes?\n• Is closure evidence specific and reproducible, or vague ("looks fine")?',
        toolDemonstration: {
          toolName: 'Sumo Logic Scheduled Search · Brute-Force & Impossible Travel',
          scenario: 'Detecting distributed credential stuffing and rapid multi-country VPN authentication.',
          commandOrQuery:
            '_sourceCategory=corp/okta/auth\n| json "outcome.result", "actor.alternateId", "client.geographicalContext.country", "client.ipAddress" as result, user, country, ip\n| where result="SUCCESS"\n| count_distinct(country) as countries, values(country) as country_list, values(ip) as ips by user\n| where countries > 1',
          outputInterpretation:
            'Surfaces jmartinez@meridianfintech.com authenticating from US and NG within 19 minutes (alert SL-90433), triggering impossible-travel triage and MFA push-fatigue inspection.',
        },
        practicalWalkthrough: [
          'Inspect closed false-positive alert SL-90401 in SIEM Operations and review its documented Change Ticket evidence (CHG-22014).',
          'Inspect open alert SL-90433 (Impossible Travel VPN Login) — evaluate why pushRetries=7 indicates MFA fatigue rather than harmless travel.',
          'Review Module 12 (SOC Analytics) to verify live Detection Precision % and False-Positive Rate % by MITRE tactic.',
        ],
        commonMistakes: [
          'Suppressing an entire detection rule or whitelisting a broad CIDR subnet instead of a specific service identity.',
          'Accepting L1 closure notes like "false positive, closed" without documented verification evidence.',
          'Ignoring recurring noisy rules because "L1 is fast at closing them"—wasting hundreds of analyst hours monthly.',
        ],
        socLeadDecisionPerspective:
          'When reviewing an L1 investigation, ask three questions: (1) Could an attacker mimic this exact benign pattern? (2) Does the evidence actually prove benign intent? (3) If this is a real false positive, should L3 engineer a scoped rule improvement this sprint?',
        interviewQuestions: [
          {
            question: 'Your SOC false-positive rate jumped to 42% this month. Walk me through your 30-day tuning plan as SOC Lead.',
            whatIsTested: 'Structured detection engineering governance and metric-driven leadership.',
            modelAnswer:
              'First, I export top 10 noisiest rules by volume and FP ratio—typically 20% of rules cause 80% of noise. Second, I sample 25 closed FP tickets per rule with L3 engineers to confirm true root cause (misconfigured scanner, outdated asset group, missing threshold). Third, we implement narrowly scoped exceptions or convert noisy single-event rules into entity-correlated Insights, track FP rate drop weekly, and verify zero regression in MITRE detection coverage via purple-team test events.',
          },
        ],
        assessmentQuestions: [
          {
            id: 'q-02-2-a',
            question: 'An L1 analyst asks to suppress alert rule SUMO-NET-SCAN-008 globally because Rapid7 scans trigger it weekly. What should the SOC Lead decide?',
            options: [
              'Approve disabling the rule globally to save L1 time.',
              'Reject global disablement; approve a narrowly scoped exclusion matching only the verified Rapid7 scanner IP + service account during approved scan windows, logged with change ticket reference.',
              'Delete the Rapid7 collector from Sumo Logic.',
              'Tell L1 to ignore all network alerts permanently.',
            ],
            correctIndex: 1,
            explanation:
              'Global disablement creates a huge detection blind spot for real attacker reconnaissance. Narrow multi-attribute scoping removes noise safely.',
          },
        ],
        practicalExercise: {
          title: 'Perform SOC Lead Triage & Escalation Decision on Unassigned Alert SL-90433',
          instructions:
            'Open SIEM Operations (Module 02), review SL-90433 (Impossible Travel VPN Login with 7 MFA push retries), assign it to an L2 analyst or escalate to L2 with documented justification.',
          linkedRoute: '/siem',
          linkedModuleName: 'SIEM Operations (Module 02)',
          linkedRecordHint: 'Alert SL-90433 (Impossible Travel VPN Login)',
          expectedDeliverable: 'Assigned or escalated alert with documented investigation rationale.',
        },
        keyTakeaways: [
          'Scope false-positive exclusions narrowly using multiple verified attributes—never disable rules blindly.',
          'Enforce evidence-backed closure quality on every L1 ticket.',
          'Use Sumo Logic aggregations (timeslice, count_distinct, threat lookups) to separate noise from attacks.',
        ],
      },
    ],
  },
];
