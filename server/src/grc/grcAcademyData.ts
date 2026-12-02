export interface GrcConcept {
  id: string;
  conceptTitle: string;
  learningObjective: string;
  businessContext: string;
  realLifeExample: string;
  dailyLifeAnalogy: string;
  visualWorkflow: string[];
  detailedExplanation: string;
  enterpriseApplication: string;
  practicalWalkthrough: string;
  commonMistakes: string[];
  grcProfessionalResponsibility: string;
  interviewQuestions: Array<{ question: string; modelAnswer: string }>;
  knowledgeCheck: {
    id: string;
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
  practicalExercise: {
    title: string;
    route: string;
    instructions: string;
  };
  keyTakeaways: string[];
}

export interface GrcKnowledgeCheck {
  id: string;
  moduleId: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface GrcModule00Lab {
  id: string;
  number: number;
  title: string;
  objective: string;
  prompt: string;
  options?: string[];
  expectedAnswer: string;
  linkedRoute: string;
  explanation: string;
}

export interface GrcLearningModule {
  id: string;
  code: string;
  phase: 'PHASE 1 — FOUNDATION' | 'PHASE 2 — CORE GRC' | 'PHASE 3 — COMPANY PRACTICE' | 'PHASE 4 — PROFESSIONAL READINESS';
  weekRange: string;
  durationMinutes: number;
  title: string;
  summary: string;
  linkedAppRoute: string;
  concepts: GrcConcept[]; // 4 per module => 72 total
  checks: GrcKnowledgeCheck[]; // 3 per module => 54 total
  beginnerTopics?: Array<{ number: number; topic: string; explanation: string; meridianCase: string }>;
  module00Labs?: GrcModule00Lab[];
}

interface RawModuleSpec {
  id: string;
  code: string;
  phase: GrcLearningModule['phase'];
  weekRange: string;
  durationMinutes: number;
  title: string;
  summary: string;
  linkedAppRoute: string;
  concepts: Array<{
    title: string;
    objective: string;
    context: string;
    example: string;
    analogy: string;
    workflow: string[];
    explanation: string;
    application: string;
    walkthrough: string;
    mistakes: string[];
    responsibility: string;
    interviewQ: string;
    interviewA: string;
    checkQ: string;
    checkOpts: string[];
    checkCorrect: number;
    checkExp: string;
    exerciseTitle: string;
    exerciseInstructions: string;
    takeaways: string[];
  }>;
  extraChecks: Array<{
    q: string;
    opts: string[];
    correct: number;
    exp: string;
  }>;
}

export const MODULE_00_FOURTEEN_TOPICS = [
  { number: 1, topic: 'What is an organization?', explanation: 'An organization is a structured group of people, processes, capital, and technology working together to deliver value to customers, regulators, and shareholders.', meridianCase: 'Meridian FinTech unites Executive Leadership, Engineering, Cloud Ops, Finance, Legal, Compliance, Audit, and 24x7 SOC teams to deliver digital banking.' },
  { number: 2, topic: 'How does a company operate?', explanation: 'Companies translate strategic goals into repeatable business processes supported by IT assets, employees, and third-party vendors.', meridianCase: 'Meridian FinTech runs 5 core processes—led by its Customer Banking Portal (BP-01) and Payment Settlement (BP-02)—on AWS, Okta, and Stripe.' },
  { number: 3, topic: 'What is a business objective?', explanation: 'A measurable goal the organization must achieve to succeed (growth, uptime, trust, profitability, regulatory standing).', meridianCase: 'OBJ-01: Deliver a 99.95% available online customer banking portal with zero unauthorized customer PII disclosures.' },
  { number: 4, topic: 'Why does a company need governance?', explanation: 'Without governance, teams make conflicting decisions, take hidden risks, ignore regulations, and leave ownership ambiguous during crises.', meridianCase: 'Governance ensures the Board sets Risk Appetite (<= 10), CISO approves policies, and Cloud Ops cannot bypass IAM controls for speed.' },
  { number: 5, topic: 'What is governance?', explanation: 'The system of leadership, decision rights, policies, committees, and accountability that directs and monitors the organization toward its objectives.', meridianCase: 'Board Risk Committee -> CEO -> CISO/CRO -> ISSC & CAB -> Operational Teams (Line 1), GRC (Line 2), Internal Audit (Line 3).' },
  { number: 6, topic: 'What is risk?', explanation: 'The effect of uncertainty on business objectives—measured by combining the likelihood of an adverse threat exploiting a vulnerability and its business impact.', meridianCase: 'RSK-004: Compromised IAM credentials exploiting excessive permissions on the customer database -> confidentiality breach & GDPR fines.' },
  { number: 7, topic: 'What is compliance?', explanation: 'Adhering to applicable laws (GDPR), contractual standards (PCI DSS, SOC 2), industry standards (ISO 27001), and internal policies—proven via verified evidence and testing.', meridianCase: 'Meridian FinTech must prove compliance with PCI DSS 4.0.1 for payment rails, GDPR Art. 32/33 for EU customers, and SOC 2 for enterprise merchants.' },
  { number: 8, topic: 'How governance, risk and compliance connect', explanation: 'Governance sets direction & appetite; Risk identifies what could derail objectives; Controls mitigate risk; Compliance proves legal/standard obligations are met via Evidence & Audit.', meridianCase: 'Business Objective -> Banking Portal Process -> AWS Assets -> IAM Risk -> Access Policy -> MFA/Least Privilege Controls -> ISO/SOC2 -> Evidence -> Audit -> Board Review.' },
  { number: 9, topic: 'What happens when GRC is absent?', explanation: 'Organizations suffer preventable breaches, failed customer audits, regulatory fines, stalled enterprise sales, unclear crisis accountability, and unmonitored vendor leaks.', meridianCase: 'Without GRC, static AWS keys (INC-2026-101) and expired vendor SOC 2 reports (Snowflake) go untracked until a major breach halts payments.' },
  { number: 10, topic: 'What does a GRC professional do?', explanation: 'Facilitates risk assessments, drafts policies, maps controls across frameworks, collects/reviews evidence, tracks remediation, evaluates vendors, and briefs executives.', meridianCase: 'Translates technical SOC alerts (Sumo Logic/Wiz/Rapid7) into business risk exposure, compliance impact, and actionable Board decisions.' },
  { number: 11, topic: 'GRC versus cybersecurity', explanation: 'Cybersecurity engineering builds and operates technical defenses (SIEM, firewalls, IAM, patching); GRC ensures those defenses align to business risk, policy, and verifiable compliance.', meridianCase: 'SOC Lead Marcus Vance isolates a compromised IAM key; GRC updates RSK-001, flags CTL-001 for retesting, attaches evidence, and notifies the ISSC.' },
  { number: 12, topic: 'GRC versus audit', explanation: 'GRC (2nd Line) partners with business teams to build policies, risk programs, and compliance readiness; Internal Audit (3rd Line) independently verifies effectiveness for the Board.', meridianCase: 'GRC helps Devon Brooks prepare IAM evidence; Internal Auditor Rajesh Verma independently samples 15 accounts and issues Finding AUD-F01.' },
  { number: 13, topic: 'GRC versus IT operations', explanation: 'IT Operations (1st Line) builds, deploys, patches, and keeps systems running; GRC sets risk guardrails, tracks exceptions, and verifies controls operate consistently.', meridianCase: 'Cloud Engineering deploys S3 buckets; GRC verifies S3 Public Access Block policy compliance and escalates drift.' },
  { number: 14, topic: 'How GRC works in a real company', explanation: 'GRC is a continuous closed-loop cycle—not a once-a-year spreadsheet. Every incident, CVE, new vendor, and product launch automatically updates risks, controls, and compliance.', meridianCase: 'Explore the live 16-stage Meridian FinTech chain in GRC Executive Dashboard & Risk Register to see every link working in real time.' },
];

export const MODULE_00_LABS: GrcModule00Lab[] = [
  { id: 'm00-lab-1', number: 1, title: 'Classify Governance, Risk & Compliance Activities', objective: 'Distinguish G vs R vs C in real company tasks.', prompt: 'Which pillar does "Board Risk Committee approving enterprise Risk Appetite <= 10 and delegating authority to CISO" belong to?', options: ['Governance', 'Risk Assessment', 'Compliance Testing', 'IT Operations'], expectedAnswer: 'Governance', linkedRoute: '/grc/governance', explanation: 'Setting decision rights, risk appetite, and executive accountability is the core of Governance.' },
  { id: 'm00-lab-2', number: 2, title: 'Create a Structured Risk Statement', objective: 'Combine Cause + Event + Business Consequence.', prompt: 'Which statement is a complete enterprise GRC risk statement?', options: ['AWS IAM is misconfigured', 'Due to excessive static IAM permissions, a compromised admin key could enable unauthorized customer DB access resulting in PII breach and GDPR fines', 'We need to install MFA', 'SOC received 12 alerts'], expectedAnswer: 'Due to excessive static IAM permissions, a compromised admin key could enable unauthorized customer DB access resulting in PII breach and GDPR fines', linkedRoute: '/grc/risk', explanation: 'A proper risk statement links Cause -> Threat/Event -> Business Consequence.' },
  { id: 'm00-lab-3', number: 3, title: 'Calculate Likelihood & Impact (5x5 Matrix)', objective: 'Compute inherent risk and check appetite.', prompt: 'If Likelihood = 4 (High) and Impact = 5 (Critical), what is the Inherent Risk Score and is it above Meridian FinTech appetite (<= 10)?', options: ['9 — Inside Appetite', '20 — CRITICAL, Outside Appetite', '15 — Medium, Inside Appetite', '25 — Low Priority'], expectedAnswer: '20 — CRITICAL, Outside Appetite', linkedRoute: '/grc/risk', explanation: 'Inherent Risk = 4 x 5 = 20 (CRITICAL), exceeding Meridian FinTech appetite threshold of 10.' },
  { id: 'm00-lab-4', number: 4, title: 'Design a Security Control', objective: 'Choose preventive automated defense over manual review alone.', prompt: 'Which control best prevents public S3 customer ledger exposure before it happens?', options: ['Annual policy reminder email', 'Automated Preventive AWS Organizations SCP enforcing S3 Block Public Access', 'Monthly manual spreadsheet check', 'Waiting for a customer complaint'], expectedAnswer: 'Automated Preventive AWS Organizations SCP enforcing S3 Block Public Access', linkedRoute: '/grc/controls', explanation: 'Automated preventive controls stop misconfigurations before exposure rather than finding them weeks later.' },
  { id: 'm00-lab-5', number: 5, title: 'Identify Required Audit Evidence', objective: 'Understand that policies alone never prove operating effectiveness.', prompt: 'To verify Access Control CTL-001 is operating effectively, what evidence is required beyond the Access Control Policy PDF?', options: ['Only the signed policy PDF', 'AWS IAM configuration export + completed quarterly access review sign-offs + passing sample test results', 'A verbal confirmation from engineering', 'An expired spreadsheet from last year'], expectedAnswer: 'AWS IAM configuration export + completed quarterly access review sign-offs + passing sample test results', linkedRoute: '/grc/evidence', explanation: 'Auditors require current operational evidence AND independent test results—never a policy document alone.' },
  { id: 'm00-lab-6', number: 6, title: 'Connect a Cloud Incident to a GRC Risk', objective: 'Link SOC P1 incidents to enterprise risk & control re-evaluation.', prompt: 'When SOC detects INC-2026-101 (AWS IAM Admin Escalation), what must GRC do immediately?', options: ['Ignore it because SOC handles incidents', 'Update RSK-001 residual risk, flag CTL-001 for effectiveness review, attach incident evidence, open remediation issue, and notify management', 'Mark ISO 27001 A.5.15 automatically compliant', 'Delete the asset from CMDB'], expectedAnswer: 'Update RSK-001 residual risk, flag CTL-001 for effectiveness review, attach incident evidence, open remediation issue, and notify management', linkedRoute: '/grc/simulators', explanation: 'SOC incidents are real-world control failure signals that must feed back into enterprise risk, controls, evidence, and leadership review.' },
  { id: 'm00-lab-7', number: 7, title: 'Present a Risk to Management', objective: 'Communicate risk in business impact, appetite, and decision options.', prompt: 'How should a GRC professional brief the CISO & Board on RSK-001?', options: ['Dump 500 raw CloudTrail JSON lines', 'Present business impact, inherent vs residual score (20 -> 16 vs appetite <= 10), affected compliance frameworks, treatment cost/timeline, and explicit approval decision needed', 'Say everything is green to avoid escalation', 'Hide overdue items until next quarter'], expectedAnswer: 'Present business impact, inherent vs residual score (20 -> 16 vs appetite <= 10), affected compliance frameworks, treatment cost/timeline, and explicit approval decision needed', linkedRoute: '/grc/reporting', explanation: 'Executives need business consequence, appetite comparison, remediation trade-offs, and clear decisions.' },
];

const RAW_MODULES: RawModuleSpec[] = [
  {
    id: 'grc-m00', code: 'Module 00', phase: 'PHASE 1 — FOUNDATION', weekRange: 'Week 1', durationMinutes: 120,
    title: 'Welcome to GRC (Complete 2-Hour Beginner Foundation)',
    summary: 'Start from zero: learn how Meridian FinTech operates its Online Customer Banking Portal and how Governance, Risk, and Compliance connect end-to-end.',
    linkedAppRoute: '/grc',
    concepts: [
      {
        title: 'How an Organization Operates Around Business Objectives',
        objective: 'Explain how business objectives drive processes, IT assets, and security priorities.',
        context: 'GRC never exists in isolation—every policy, control, and audit exists to protect a company’s business objectives.',
        example: 'Meridian FinTech’s objective OBJ-01 (99.95% banking portal uptime & zero PII breach) depends on AWS, Partner API Gateway, Customer DB, and Okta.',
        analogy: 'Think of running an airline: the business objective is flying passengers safely on time; maintenance checklists, air traffic rules, and inspections all protect that objective.',
        workflow: ['Business Objective (OBJ-01)', 'Business Process (Banking Portal)', 'Supporting Assets (AWS/DB/API)', 'Risks & Controls', 'Verified Trust'],
        explanation: 'Organizations turn strategy into repeatable business processes powered by people, technology assets, and third-party vendors. Before evaluating a single security control, a GRC professional maps what the business is trying to achieve and which processes and assets are mission-critical.',
        application: 'In Meridian FinTech, clicking Business Process BP-01 in the Relationship Graph reveals every dependent AWS asset, threat, risk, policy, control, and compliance requirement.',
        walkthrough: 'Open GRC Executive Dashboard -> click RSK-004 -> trace upward to BP-01 (Banking Portal) and OBJ-01.',
        mistakes: ['Treating security controls as isolated IT checklists disconnected from business revenue or customer trust.', 'Failing to identify process owners before assigning risk ownership.'],
        responsibility: 'Map business objectives and critical processes first so security spend focuses on crown-jewel assets.',
        interviewQ: 'Why must a GRC analyst understand business objectives before assessing cybersecurity risks?',
        interviewA: 'Because risk is defined as the effect of uncertainty on business objectives. Without knowing which processes drive revenue, customer trust, or legal duties, you cannot accurately measure business impact or prioritize remediation.',
        checkQ: 'What is the starting anchor of the enterprise GRC relationship chain?',
        checkOpts: ['Firewall logs', 'Business Objective & Business Process', 'Audit checklist', 'Antivirus alerts'],
        checkCorrect: 1,
        checkExp: 'Every GRC program starts with Business Objectives and the Business Processes that deliver them.',
        exerciseTitle: 'Trace Meridian FinTech Banking Portal Chain',
        exerciseInstructions: 'Open GRC Executive Dashboard and click RSK-004 to inspect the full 16-stage Business Objective -> Management Review relationship chain.',
        takeaways: ['GRC protects business value, not just servers.', 'Objectives -> Processes -> Assets define business context.', 'Always tie technical risk back to business consequence.'],
      },
      {
        title: 'Governance vs. Risk vs. Compliance — The Connected Triad',
        objective: 'Distinguish Governance, Risk, and Compliance and explain how they reinforce each other.',
        context: 'Beginners often confuse compliance checklists with risk management or governance.',
        example: 'Governance = Board sets Risk Appetite <= 10; Risk = Assess IAM key takeover (score 20 -> 16); Compliance = Prove ISO 27001 A.5.15 & SOC 2 CC6.1 via verified evidence.',
        analogy: 'Driving a car: Governance is the driver choosing destination and speed limit rules; Risk is watching icy roads and blind spots; Compliance is obeying traffic laws and passing annual safety inspection.',
        workflow: ['Governance (Direction & Accountability)', 'Risk Management (Uncertainty & Prioritization)', 'Controls (Mitigation)', 'Compliance (Proof of Obligation)'],
        explanation: 'Governance defines WHO decides and WHAT rules apply. Risk Management identifies WHAT could go wrong, HOW bad it would be, and HOW to reduce it within appetite. Compliance ensures the company meets external laws, contracts, and standards with verifiable evidence.',
        application: 'In SOC LEAD OS, the global GRC KPI Ribbon displays live Governance (Policies/Decisions), Risk (Open Risks/Appetite), and Compliance (Frameworks/Audit Readiness) on every tab.',
        walkthrough: 'Compare Governance Management, Enterprise Risk Register, and Compliance Management tabs to see each pillar sharing the same live records.',
        mistakes: ['Assuming compliance equals security—you can pass a point-in-time audit while still having critical unpatched risks.', 'Writing policies with no enforcement or executive accountability.'],
        responsibility: 'Keep Governance, Risk, and Compliance synchronized so changes in one automatically update the others.',
        interviewQ: 'Can an organization be compliant with a standard yet still insecure?',
        interviewA: 'Yes. Compliance checks minimum requirements often at a point in time, whereas real threats evolve daily. Risk-driven GRC continuously links live SOC detections and vulnerabilities to controls beyond bare minimum checklists.',
        checkQ: 'Which statement best differentiates Governance from Compliance?',
        checkOpts: ['They are identical terms', 'Governance sets direction, authority, and accountability; Compliance proves adherence to external/internal obligations', 'Compliance sets Board strategy; Governance runs firewalls', 'Governance is only for external auditors'],
        checkCorrect: 1,
        checkExp: 'Governance directs and oversees accountability; Compliance verifies adherence to legal, contractual, and policy obligations.',
        exerciseTitle: 'Classify 5 Meridian FinTech Activities',
        exerciseInstructions: 'Complete Module 00 Lab #1 below to classify real Meridian FinTech GRC actions.',
        takeaways: ['Governance = steer & hold accountable.', 'Risk = quantify & treat uncertainty.', 'Compliance = prove obligations are genuinely met.'],
      },
      {
        title: 'GRC vs. Cybersecurity Operations (SOC) vs. Audit vs. IT Ops',
        objective: 'Clarify role boundaries across IT Ops, SOC, GRC, and Internal Audit using the Three Lines Model.',
        context: 'Confusion between SOC, IT, GRC, and Audit causes finger-pointing and breaks auditor independence.',
        example: 'IT/Cloud Ops (Line 1) configures AWS IAM; SOC (Line 1/2) monitors alerts & contains INC-2026-101; GRC (Line 2) maintains risks/policies/frameworks; Internal Audit (Line 3) independently tests CTL-001.',
        analogy: 'In a restaurant: Chefs cook (Line 1), Kitchen Manager enforces hygiene rules (Line 2), and Independent Health Inspector scores the kitchen for the owner (Line 3).',
        workflow: ['Line 1: IT, Engineering & SOC (Own & Operate)', 'Line 2: GRC, Risk & Privacy (Guide & Monitor)', 'Line 3: Internal Audit (Independent Assurance)', 'Board Oversight'],
        explanation: 'The IIA Three Lines Model prevents conflicts of interest. Line 1 owns risks and runs controls daily. Line 2 (GRC/CISO/DPO) sets frameworks, facilitates assessments, and monitors compliance. Line 3 (Internal Audit) reports to the Board Audit Committee and independently tests whether Lines 1 and 2 actually work.',
        application: 'Inspect Governance Management -> Organization Hierarchy to view Meridian FinTech’s 7-tier Three Lines structure.',
        walkthrough: 'Open Governance Management and compare decision rights for SOC Lead (Line 1), GRC Office (Line 2), and VP Internal Audit (Line 3).',
        mistakes: ['Asking Internal Audit to design or operate the controls they will later audit.', 'Treating GRC as the owner of technical remediation instead of the business/engineering asset owner.'],
        responsibility: 'Enforce clear ownership and preserve Line 3 audit independence.',
        interviewQ: 'Why must Internal Audit report functionally to the Board Audit Committee instead of the CIO or CISO?',
        interviewA: 'To preserve independence and objectivity. If Internal Audit reported to the CIO or CISO, management could suppress critical findings affecting their own departments.',
        checkQ: 'Which line of defense provides independent assurance directly to the Board Audit Committee?',
        checkOpts: ['First Line (IT Ops)', 'Second Line (GRC & Compliance)', 'Third Line (Internal Audit)', 'External Vendors'],
        checkCorrect: 2,
        checkExp: 'Internal Audit is the Third Line of Defense providing independent assurance to the Board.',
        exerciseTitle: 'Inspect Meridian FinTech Three Lines Hierarchy',
        exerciseInstructions: 'Open Governance Management and review the Board, Executive, Line 1, Line 2, and Line 3 nodes.',
        takeaways: ['Line 1 owns & operates controls.', 'Line 2 sets standards & monitors risk/compliance.', 'Line 3 audits independently for the Board.'],
      },
      {
        title: 'What Happens When GRC Is Absent — The Cost of Disconnected Operations',
        objective: 'Explain business consequences of operating without integrated GRC and how SOC-to-GRC closes the gap.',
        context: 'Boards fund GRC when they see concrete financial, regulatory, and operational exposure.',
        example: 'Without GRC, Meridian FinTech’s static AWS key (INC-2026-101), overdue API CVE-2025-21904, and expired Snowflake SOC 2 report sit in disconnected silos until a breach halts merchant settlements ($185K/hr).',
        analogy: 'Flying a commercial jet with working engines but disconnected cockpit warning lights—pilots only learn about an oil leak after the engine fails.',
        workflow: ['Siloed Alerts & Spreadsheets', 'Unnoticed Control Drift', 'Security Breach / Failed Audit', 'Integrated GRC Closed Loop'],
        explanation: 'Disconnected spreadsheets create false confidence. An integrated GRC operating system connects real-time SOC detections, vulnerability scans, vendor alerts, and audit findings directly into enterprise risk scores and executive dashboards.',
        application: 'Run the live SOC-to-GRC Integration Workflows in GRC Simulation Center to watch a SOC incident automatically update Enterprise Risk, Control Effectiveness, Evidence, Remediation, and Management Review.',
        walkthrough: 'Open GRC Simulation Center -> trigger SOC Incident to GRC Workflow on INC-2026-101 and observe the live database updates.',
        mistakes: ['Updating the risk register only once a year before an audit.', 'Keeping SOC incidents isolated from GRC compliance and Board reporting.'],
        responsibility: 'Ensure live operational signals continuously refresh GRC risk and compliance posture.',
        interviewQ: 'What is the biggest weakness of spreadsheet-based GRC programs?',
        interviewA: 'Spreadsheets become stale immediately, fail to link risks to live incidents/vulnerabilities/controls, lack immutable audit trails, and give executives outdated point-in-time snapshots.',
        checkQ: 'How does integrated SOC-to-GRC improve enterprise security posture?',
        checkOpts: ['It eliminates the need for firewalls', 'It automatically connects live incidents, CVEs, and DLP alerts to enterprise risks, controls, evidence, and executive decisions', 'It replaces Internal Audit', 'It marks all controls compliant automatically'],
        checkCorrect: 1,
        checkExp: 'Integrated SOC-to-GRC turns real-time detections into continuous risk, control, and compliance assurance.',
        exerciseTitle: 'Execute a Live SOC-to-GRC Incident Sync',
        exerciseInstructions: 'Visit GRC Simulation Center and run Workflow 1 (SOC Incident -> GRC Risk & Control Update).',
        takeaways: ['Siloed GRC creates blind spots and audit surprises.', 'Live SOC telemetry makes GRC continuous.', 'Every incident is a real-world control test.'],
      },
    ],
    extraChecks: [
      { q: 'In the Meridian FinTech Banking Portal case, which sequence accurately reflects the GRC lifecycle?', opts: ['Audit -> Threat -> Objective -> Policy', 'Objective -> Process -> Asset -> Risk -> Control -> Compliance -> Evidence -> Audit -> Management Review', 'Vendor -> Firewall -> Policy -> Objective', 'Evidence -> Incident -> Objective -> Asset'], correct: 1, exp: 'GRC flows from Business Objectives through Processes, Assets, Risks, Controls, Compliance, Evidence, Audit, and Management Review.' },
      { q: 'Does uploading a signed Policy PDF automatically prove a control is EFFECTIVE?', opts: ['Yes, always', 'No — control effectiveness requires operational evidence and independent testing', 'Yes, for ISO 27001 only', 'Only if uploaded by an admin'], correct: 1, exp: 'A policy only proves intent/design; effectiveness requires runtime evidence and control testing.' },
      { q: 'Who ultimately owns a business risk in an enterprise GRC program?', opts: ['The junior SOC analyst', 'The accountable Business/Executive Risk Owner', 'The external auditor', 'The SIEM vendor'], correct: 1, exp: 'Risk ownership rests with accountable business/executive leaders who have authority and budget to treat or escalate it.' },
    ],
  },
];

// Compact declarative specs for Modules 01 through 17 (4 concepts + 3 checks each => 72 total concepts, 54 total checks!)
const ADDITIONAL_MODULE_TEMPLATES: Array<{
  id: string; code: string; phase: GrcLearningModule['phase']; week: string; mins: number;
  title: string; summary: string; route: string;
  topics: Array<[string, string, string, string, string, string]>; // [title, objective, example, analogy, explanation, interviewQ]
}> = [
  {
    id: 'grc-m01', code: 'Module 01', phase: 'PHASE 1 — FOUNDATION', week: 'Week 1–2', mins: 60,
    title: 'Organization and Business Fundamentals',
    summary: 'Understand corporate structures, revenue value streams, business processes, stakeholders, and regulatory accountability.',
    route: '/grc/assets',
    topics: [
      ['Value Streams & Critical Business Processes', 'Map revenue-generating processes to IT dependencies.', 'Banking Portal (BP-01) and Payment Settlement (BP-02) drive $450M annual merchant volume.', 'A hospital’s emergency room depends on power, lab systems, and medical records.', 'Critical processes define business criticality, downtime cost ($185K/hr), and regulatory scope before technical controls are selected.', 'How do you identify crown-jewel business processes in a new company?'],
      ['Stakeholder Ecosystem & Legal Obligations', 'Identify internal and external stakeholders shaping GRC.', 'Customers, merchant banks, EU data regulators, card networks, and shareholders all impose obligations on Meridian FinTech.', 'Homeownership involves mortgage lenders, city building codes, and insurance rules.', 'Balancing shareholder growth with customer trust and regulatory mandates is the central mission of enterprise GRC.', 'How do stakeholder expectations shape a cybersecurity roadmap?'],
      ['Organizational Functions & Cross-Department Dependencies', 'Explain how Engineering, Finance, HR, Legal, Procurement, and SOC interact.', 'HR onboarding feeds Okta SSO; Procurement onboards Snowflake; Legal reviews GDPR DPAs.', 'An orchestra needs strings, brass, and percussion reading the same score.', 'Security failures frequently occur at handoffs between departments—like unrevoked contractor access or shadow SaaS purchases.', 'Why do many security gaps occur at departmental boundaries?'],
      ['Linking Business Criticality to CIA & Recovery Targets', 'Translate business impact into Confidentiality, Integrity, Availability, RTO, and RPO.', 'S3 Ledger Exports require CIA 5/5/4 and RTO <= 2h, RPO = 0.', 'A vault needs high confidentiality; an ICU monitor needs 99.999% availability.', 'Asset business context prevents overspending on low-value dev servers while under-protecting production payment systems.', 'How do CIA ratings drive control selection?'],
    ],
  },
  {
    id: 'grc-m02', code: 'Module 02', phase: 'PHASE 1 — FOUNDATION', week: 'Week 2', mins: 60,
    title: 'Governance Fundamentals',
    summary: 'Master Board oversight, decision rights, delegation of authority, Three Lines Model, governance charters, and RACI matrices.',
    route: '/grc/governance',
    topics: [
      ['Corporate, IT & Cybersecurity Governance', 'Differentiate corporate, IT, and cybersecurity governance layers.', 'Board Risk Committee oversees CISO security strategy aligned to corporate revenue goals.', 'City council sets laws, transport authority plans highways, traffic engineering designs signals.', 'Governance aligns technology investments and risk-taking with board-approved enterprise strategy.', 'What is the difference between governance and management?'],
      ['Decision Rights & Delegation of Authority', 'Define who may approve policies, accept risks, or grant exceptions.', 'CISO approves <= 90d exceptions; residual risks > 14 escalate to Board Risk Committee.', 'Bank tellers approve $500 refunds; branch managers approve $10K; HQ approves $1M.', 'Explicit authority thresholds prevent unapproved risk-taking by individual teams.', 'Who should approve a risk acceptance above enterprise risk appetite?'],
      ['Governance Committees, Charters & Cadence', 'Operate Risk & Audit Committees, ISSC, and CAB effectively.', 'Monthly ISSC reviews SOC P1 incidents, overdue CVEs, and policy approvals with tracked minutes.', 'Regular aircraft crew briefings ensure everyone knows weather, fuel, and contingency plans.', 'Committees turn governance from static documents into recurring executive decision forums with documented actions.', 'What belongs on a monthly Security Steering Committee agenda?'],
      ['RACI Accountability & Three Lines Model', 'Build unambiguous RACI matrices with exactly one Accountable owner.', 'POL-001: GRC Responsible, CISO Accountable, Legal/SOC Consulted, All Staff Informed.', 'A surgical team has one Lead Surgeon accountable even though nurses and anesthesiologists participate.', 'Exactly one Accountable (A) role per activity eliminates ownership diffusion during incidents and audits.', 'Why must every RACI row have only one Accountable (A) owner?'],
    ],
  },
  {
    id: 'grc-m03', code: 'Module 03', phase: 'PHASE 1 — FOUNDATION', week: 'Week 3', mins: 60,
    title: 'Risk Management Fundamentals',
    summary: 'Learn the exact relationship between Assets, Threats, Vulnerabilities, Likelihood, Impact, Inherent vs. Residual Risk, and Appetite.',
    route: '/grc/risk',
    topics: [
      ['Asset, Threat, Vulnerability & Risk Distinguished', 'Correctly distinguish threats, vulnerabilities, and risks in every discussion.', 'Asset = Customer DB; Threat = Compromised Admin; Vulnerability = Excessive IAM Permissions; Risk = Unauthorized PII Exposure.', 'House = Asset; Burglar = Threat; Unlocked Door = Vulnerability; Theft Loss = Risk.', 'Mixing up vulnerabilities with risks causes teams to chase low-impact CVEs on isolated dev hosts while ignoring critical IAM exposure.', 'Explain the difference between a threat, a vulnerability, and a risk with an example.'],
      ['Likelihood, Impact & 5x5 Risk Scoring', 'Calculate Inherent Risk = Likelihood x Impact on a configurable 5x5 matrix.', 'RSK-001: Likelihood 5 x Impact 5 = Inherent 25 (CRITICAL).', 'Weather forecast probability multiplied by storm damage cost determines hurricane preparedness.', 'Standardized 1–5 rubrics with dollar and operational definitions prevent subjective "gut-feel" risk ratings.', 'How do you make qualitative 5x5 risk scoring consistent across departments?'],
      ['Inherent Risk vs. Residual Risk', 'Evaluate risk exposure before and after existing effective controls.', 'RSK-004 drops from Inherent 20 to Residual 10 only when MFA, least privilege, and monitoring operate effectively.', 'Driving fast without seatbelts/brakes (inherent) vs. with working ABS brakes and airbags (residual).', 'Controls reduce likelihood or impact—but ineffective or untested controls provide zero legitimate risk reduction.', 'When can a team legitimately lower a risk from inherent to residual?'],
      ['Risk Appetite, Tolerance & Capacity', 'Apply Board risk appetite thresholds to trigger treatment or escalation.', 'Meridian FinTech Appetite <= 10, Tolerance <= 14, Capacity <= 20.', 'Budget target ($100/day = appetite), max flex ($140 = tolerance), account limit ($200 = capacity).', 'Appetite tells leadership how much residual risk is acceptable to pursue business goals; anything higher requires treatment or Board sign-off.', 'Differentiate risk appetite, risk tolerance, and risk capacity.'],
    ],
  },
  {
    id: 'grc-m04', code: 'Module 04', phase: 'PHASE 1 — FOUNDATION', week: 'Week 3–4', mins: 60,
    title: 'Compliance Fundamentals',
    summary: 'Differentiate laws, contractual obligations, industry standards, voluntary frameworks, and internal policies—and avoid false compliance.',
    route: '/grc/compliance',
    topics: [
      ['Laws vs. Contracts vs. Standards vs. Policies', 'Classify obligations accurately by legal force and enforcement mechanism.', 'GDPR = Law; PCI DSS 4.0.1 & SOC 2 = Contractual; ISO 27001 = Standard; NIST CSF = Voluntary; POL-002 = Internal Policy.', 'Tax law (mandatory statute) vs. lease agreement (contract) vs. fitness plan (voluntary).', 'Misclassifying a binding law (GDPR 72h breach reporting) as optional creates catastrophic regulatory exposure.', 'How does a regulatory requirement differ from a voluntary framework like NIST CSF?'],
      ['Compliance Applicability & Scoping', 'Determine which requirements apply based on data, geography, and systems.', 'PCI DSS applies to Payment Gateway & S3 Ledger CDE; GDPR applies to EU customer data in Banking Portal.', 'Marine safety rules apply to boats, not bicycles—scoping focuses effort where rules truly apply.', 'Documenting scoping and Not-Applicable rationales prevents wasted audit effort and surprises.', 'How do you determine framework applicability for a SaaS company?'],
      ['Why Mapped Controls Are Not Automatically Compliant', 'Evaluate compliance using Applicability + Implementation + Verified Evidence + Testing.', 'CTL-001 is mapped to ISO 27001 A.5.15, yet A.5.15 stays NON_COMPLIANT because EVD-004 was REJECTED and CTL-001 tested INEFFECTIVE.', 'Having a fire extinguisher on the floor plan doesn’t pass inspection if the tank is empty.', 'True compliance requires current verified evidence and passing control tests—never checkbox mapping.', 'Why does mapping a control to a compliance requirement not automatically make it compliant?'],
      ['Continuous Compliance vs. Point-in-Time Audits', 'Transition from frantic annual evidence scrambles to continuous automated assurance.', 'Sumo Logic, Wiz, and Rapid7 continuously feed compliance evidence into GRC Control Monitoring.', 'Continuous heart-rate telemetry versus one doctor visit per year.', 'Continuous compliance catches control drift within hours instead of discovering failures 11 months later during an audit.', 'How do you move an organization from annual audit panic to continuous compliance?'],
    ],
  },
  {
    id: 'grc-m05', code: 'Module 05', phase: 'PHASE 2 — CORE GRC', week: 'Week 4–5', mins: 60,
    title: 'Enterprise Risk Management (ERM)',
    summary: 'Operate the full ERM lifecycle: identification, analysis, evaluation, treatment strategies (Mitigate/Accept/Transfer/Avoid), and live risk registers.',
    route: '/grc/risk-register',
    topics: [
      ['End-to-End Risk Management Lifecycle', 'Run risk identification, analysis, evaluation, treatment, monitoring, and reporting.', 'Meridian FinTech evaluates RSK-001 through RSK-006 continuously across workshops and SOC telemetry.', 'Medical diagnosis -> lab test -> treatment prescription -> follow-up checkup.', 'Risk management is a living loop: new architectures, incidents, and CVEs trigger reassessment.', 'Walk through the complete enterprise risk management lifecycle.'],
      ['The Four Risk Treatment Options', 'Select Mitigate, Accept, Transfer, or Avoid based on cost-benefit and appetite.', 'Mitigate RSK-001 via GitHub OIDC; Transfer cyber financial tail risk via cyber insurance; Avoid storing raw CVV.', 'Rain risk: carry umbrella (mitigate), buy weather insurance (transfer), stay indoors (avoid), get wet (accept).', 'Risk acceptance is never passive neglect—it requires formal documented executive approval and a review expiry date.', 'When is Risk Acceptance appropriate, and what governance controls must surround it?'],
      ['Operating an Interconnected Enterprise Risk Register', 'Maintain complete risk records linked to processes, assets, controls, and issues.', 'Click any row in Enterprise Risk Register to reveal linked threats, SOC incidents, controls, evidence, and remediation.', 'A live flight control radar instead of a static printed map.', 'Every risk entry must hold a named owner, cause-event-consequence statement, scores, treatment plan, and target date.', 'What mandatory fields make an Enterprise Risk Register actionable for executives?'],
      ['Risk Aggregation & Portfolio Prioritization', 'Compare risks across departments and allocate finite remediation budgets.', 'Use Simulator #2 to optimize a $250K budget across 4 above-appetite risks.', 'Balancing a financial portfolio so no single sector outage bankrupts the firm.', 'Aggregating related asset risks reveals systemic root causes—like weak IAM across multiple applications.', 'How do you prioritize 50 open risks when engineering only has capacity to fix 5 this quarter?'],
    ],
  },
  {
    id: 'grc-m06', code: 'Module 06', phase: 'PHASE 2 — CORE GRC', week: 'Week 5', mins: 60,
    title: 'Cybersecurity Governance',
    summary: 'Align cybersecurity strategy, CISO accountability, security steering committees, exception governance, and Board-level cyber risk reporting.',
    route: '/grc/governance',
    topics: [
      ['Aligning Cybersecurity Strategy to Business Growth', 'Connect security investments to product velocity and customer trust.', 'Achieving SOC 2 Type II unlocks enterprise merchant deals for Meridian FinTech.', 'Good brakes allow a race car to drive faster safely.', 'Effective cybersecurity governance enables business growth while bounding downside loss.', 'How do you justify a security control investment to a CFO?'],
      ['Security Steering Committee (ISSC) Operations', 'Chair cross-functional monthly governance reviews that unblock remediation.', 'ISSC escalates overdue Partner API CVE-2025-21904 and approves AWS OIDC budget.', 'A ship’s bridge meeting coordinating navigation, engine room, and safety officer.', 'Cross-functional visibility prevents security from becoming a lone voice ignored by product teams.', 'Who should sit on an Information Security Steering Committee?'],
      ['Policy Exception Governance & Compensating Controls', 'Manage temporary policy exceptions with expiry dates and compensating controls.', 'EXC-001 allows 30-day TLS 1.1 partner callback ONLY with AWS WAF CIDR allowlist + real-time SIEM alert.', 'A temporary spare tire with a 50 mph speed limit and 50-mile maximum distance.', 'Permanent exceptions are hidden risk acceptances; every exception needs compensating controls, approval, and an expiration date.', 'What makes a policy exception process well-governed versus rubber-stamping?'],
      ['Board Cybersecurity Oversight & Fiduciary Duty', 'Translate technical posture into Board-ready risk, compliance, and resilience metrics.', 'Board Risk Committee receives GRC Maturity Radar, Top Risks Outside Appetite, and Audit Finding Trends.', 'Board members need dashboard gauges (speed, fuel, engine temp), not raw spark-plug waveforms.', 'Boards expect clear visibility into material cyber risks, regulatory readiness, and incident preparedness.', 'What metrics should a CISO present to the Board of Directors quarterly?'],
    ],
  },
  {
    id: 'grc-m07', code: 'Module 07', phase: 'PHASE 2 — CORE GRC', week: 'Week 6', mins: 60,
    title: 'Policies, Standards and Procedures',
    summary: 'Design a complete enterprise policy hierarchy, version control, approval workflows, employee acknowledgements, and review lifecycles.',
    route: '/grc/policies',
    topics: [
      ['Policy vs. Standard vs. Procedure vs. Guideline', 'Structure governance documentation so policies stay stable while technical configs evolve.', 'Policy = Require strong auth (POL-003); Standard = FIDO2 MFA & >=14 chars; Procedure = Okta enrollment steps; Guideline = Password manager tips.', 'Constitution (Policy) -> Traffic Laws (Standards) -> Driver Manual Steps (Procedures) -> Driving Tips (Guidelines).', 'Putting specific tool commands inside high-level policies forces constant Board re-approvals every time tech changes.', 'Explain the hierarchy of Policies, Standards, Procedures, and Guidelines.'],
      ['Policy Lifecycle & Version Governance', 'Manage DRAFT -> IN_REVIEW -> APPROVED -> PUBLISHED -> EXPIRED workflows.', 'POL-012 is IN_REVIEW for S3 SCP updates; POL-014 is EXPIRED and flagged as Audit Finding AUD-F04.', 'Passport renewal cycles ensure identification stays current and trusted.', 'Expired unreviewed policies signal governance breakdown to SOC 2 and ISO 27001 auditors.', 'What should happen when a security policy approaches its annual review date?'],
      ['Employee Acknowledgement & Enforcement', 'Track workforce policy acceptance and tie violations to clear consequences.', 'Acceptable Use Policy (POL-004) requires annual workforce acknowledgement tracked per user.', 'Signing a rental agreement confirms the tenant read and accepted the rules.', 'Without tracked employee acknowledgement, HR and Legal struggle to enforce policy violations.', 'Why do auditors sample employee policy acknowledgement records?'],
      ['Linking Policies to Controls & Frameworks', 'Eliminate "shelfware" policies by mapping every policy clause to enforceable controls.', 'POL-002 (Access Control) maps directly to CTL-001 (IAM Least Privilege) and ISO A.5.15 / SOC 2 CC6.1.', 'A speed limit sign backed by speed cameras and radar enforcement.', 'Every policy requirement must connect to at least one operational control and compliance obligation.', 'How do you prevent security policies from becoming unread shelfware?'],
    ],
  },
  {
    id: 'grc-m08', code: 'Module 08', phase: 'PHASE 2 — CORE GRC', week: 'Week 6–7', mins: 60,
    title: 'Security Controls and Control Testing',
    summary: 'Design preventive, detective, and corrective controls, operate the control lifecycle, and test design vs. operating effectiveness.',
    route: '/grc/controls',
    topics: [
      ['Preventive, Detective & Corrective Controls', 'Combine defense-in-depth control types across manual and automated layers.', 'Preventive = AWS SCP S3 block (CTL-013); Detective = Sumo Logic SIEM (CTL-006); Corrective = Immutable Backup Restore (CTL-010).', 'Door lock (preventive), burglar alarm (detective), fire extinguisher/insurance (corrective).', 'Preventive automated controls offer the highest reliability; detective and corrective controls provide essential resilience when prevention fails.', 'Give enterprise examples of preventive, detective, and corrective controls.'],
      ['Control Lifecycle Management', 'Track controls from DESIGNED -> APPROVED -> IMPLEMENTED -> OPERATING -> TESTED -> EFFECTIVE/INEFFECTIVE -> REMEDIATION.', 'CTL-001 moved to INEFFECTIVE after 3/15 static IAM key exceptions and entered REMEDIATION.', 'Building a bridge: blueprint -> permit -> construction -> open -> load test -> repair.', 'Controls degrade over time due to configuration drift, turnover, and new deployments—lifecycle tracking keeps failures visible.', 'What is the difference between a control being IMPLEMENTED versus EFFECTIVE?'],
      ['Design Effectiveness vs. Operating Effectiveness', 'Test both whether a control CAN work on paper and whether it ACTUALLY worked over time.', 'CTL-007 (Vuln Mgmt) is well-designed (weekly Rapid7 scans), but Operating Effectiveness is PARTIAL because 2 Critical CVEs breached 7-day SLA.', 'A gym membership (good design) vs. actually working out 3x/week for 6 months (operating effectiveness).', 'SOC 2 Type I tests Design at a point in time; SOC 2 Type II tests Operating Effectiveness across a 6–12 month audit period.', 'Explain the difference between Testing of Design (ToD) and Testing of Operating Effectiveness (ToE).'],
      ['Audit Sampling & Exception Evaluation', 'Select appropriate sample sizes and evaluate root cause when control exceptions appear.', 'Testing 15 of 60 privileged IAM accounts uncovered 3 static keys (20% failure rate -> INEFFECTIVE).', 'Quality control inspectors sampling batches off a factory line to catch defective parts.', 'A single systemic exception invalidates blanket effectiveness claims and requires root-cause remediation plus re-testing.', 'How do you decide whether a control test exception is isolated or systemic?'],
    ],
  },
  {
    id: 'grc-m09', code: 'Module 09', phase: 'PHASE 2 — CORE GRC', week: 'Week 7', mins: 60,
    title: 'GRC Frameworks and Standards Mastery',
    summary: 'Navigate ISO 27001/27002, NIST CSF 2.0, NIST 800-53, SOC 2, PCI DSS 4.0.1, GDPR, CIS Controls v8, and COBIT 2019 using crosswalks.',
    route: '/grc/frameworks',
    topics: [
      ['ISO/IEC 27001:2022 & ISO 27002:2022 Architecture', 'Understand Clauses 4–10 (ISMS management system) and the 4 Annex A themes.', 'Meridian FinTech operates an ISMS with Statement of Applicability (SoA) covering Organizational, People, Physical, and Technological controls.', 'ISO 27001 is the recipe for running a safe restaurant; ISO 27002 is the detailed cookbook for each safety practice.', 'Clauses 4–10 are mandatory for certification; Annex A controls are selected based on risk assessment.', 'What is the Statement of Applicability (SoA) in ISO 27001?'],
      ['NIST CSF 2.0 & NIST SP 800-53 Rev. 5', 'Apply Govern-Identify-Protect-Detect-Respond-Recover alongside deep 800-53 control families.', 'NIST CSF 2.0 elevated GOVERN (GV) to the center, connecting executive oversight to technical PR/DE/RS/RC controls.', 'NIST CSF is the executive city map; NIST 800-53 is the detailed street-level engineering blueprint.', 'Organizations use NIST CSF for executive communication and NIST 800-53 for deep technical control specifications.', 'Why did NIST CSF 2.0 add the new Govern (GV) function?'],
      ['SOC 2 Trust Services Criteria & PCI DSS 4.0.1', 'Differentiate flexible AICPA SOC 2 criteria from prescriptive PCI DSS payment requirements.', 'SOC 2 CC6/CC7/CC8 builds enterprise customer trust; PCI DSS Req 3/6/10 strictly governs payment gateway CDE.', 'SOC 2 asks you to prove your chosen controls meet principles; PCI DSS gives exact mandatory lock specifications.', 'FinTechs typically maintain both: SOC 2 for enterprise SaaS buyers and PCI DSS for card processing rails.', 'How does SOC 2 Type I differ from SOC 2 Type II?'],
      ['Multi-Framework Cross-Mapping ("Test Once, Satisfy Many")', 'Reduce audit fatigue by mapping one strong internal control across multiple frameworks.', 'CTL-001 maps simultaneously to ISO A.5.15, NIST PR.AA-05, NIST 800-53 AC-6, SOC 2 CC6.1, and CIS 5.', 'One university transcript satisfying prerequisites for multiple graduate programs.', 'Unified control frameworks prevent engineers from answering 5 separate auditors asking the same MFA question.', 'How do you design a unified control framework to reduce audit fatigue?'],
    ],
  },
  {
    id: 'grc-m10', code: 'Module 10', phase: 'PHASE 3 — COMPANY PRACTICE', week: 'Week 8', mins: 60,
    title: 'Compliance Management Operations',
    summary: 'Run gap assessments, evidence verification workflows, regulatory change tracking, and defensible compliance dashboards.',
    route: '/grc/compliance',
    topics: [
      ['Conducting Structured Compliance Gap Assessments', 'Compare current control state against target framework requirements to build a gap roadmap.', 'Meridian FinTech’s PCI DSS 4.0.1 gap assessment identified overdue CVE-2025-21904 (Req 6.3).', 'Comparing your packing list against airline requirements before reaching the airport gate.', 'Gap assessments prioritize remediation by regulatory deadline and risk severity before external auditors arrive.', 'How do you execute a compliance gap assessment from scratch?'],
      ['Evidence Quality Standards (Sufficiency, Reliability, Currency)', 'Validate whether collected artifacts truly prove control operation.', 'EVD-004 (incomplete access review) was REJECTED; EVD-011 (expired SOC 2) was flagged EXPIRED.', 'A blurry cropped photo without a date stamp will not hold up as proof of delivery.', 'Auditors evaluate IPE (Information Provided by Entity): completeness, accuracy, timestamp, source system, and reviewer sign-off.', 'What makes audit evidence strong versus weak or rejected?'],
      ['Managing Regulatory Change & Contractual Commitments', 'Track evolving laws (GDPR, PCI DSS 4.0.1) and customer DPA security addendums.', 'PCI DSS 4.0.1 introduced new future-dated e-commerce & continuous monitoring mandates.', 'Updating tax software when annual tax rules change so filings stay accurate.', 'Proactive regulatory horizon scanning gives engineering months of runway instead of last-minute fire drills.', 'How do you track and operationalize new regulatory requirements?'],
      ['Honest Compliance Reporting Without Greenwashing', 'Report accurate compliant, partially compliant, and non-compliant percentages.', 'Compliance Management dynamically scores requirements based on verified evidence + passing tests.', 'An honest medical chart saves lives; hiding symptoms causes emergencies.', 'Inflating compliance dashboards destroys CISO credibility the moment an external auditor samples a control.', 'How should you communicate a non-compliant control gap to leadership?'],
    ],
  },
  {
    id: 'grc-m11', code: 'Module 11', phase: 'PHASE 3 — COMPANY PRACTICE', week: 'Week 8–9', mins: 60,
    title: 'Audit Management',
    summary: 'Plan and execute risk-based internal and external audits from scope through control testing, findings, management response, and validated closure.',
    route: '/grc/audits',
    topics: [
      ['Internal vs. External vs. Regulatory Audits', 'Understand objectives, independence, and audiences of each audit type.', 'AUD-2026-01 (Internal ISO 27001), AUD-2026-02 (External SOC 2), AUD-2026-03 (PCI Follow-Up).', 'Practice exam (Internal Audit) vs. official board certification exam (External Audit).', 'Strong internal audits find and fix control failures privately before external auditors or regulators discover them.', 'What is the primary role of Internal Audit compared to External Audit?'],
      ['Risk-Based Audit Planning, Scope & Criteria', 'Focus limited audit hours on highest-risk processes, assets, and recent incidents.', 'Auditing AWS IAM and Partner API Gateway first because of INC-2026-101 and high business criticality.', 'Inspecting load-bearing bridge cables before checking sidewalk paint.', 'Every audit starts with written Scope, Objectives, Criteria (the standard), and Risk-Based Sampling plan.', 'What is risk-based auditing and why is it preferred over checklist auditing?'],
      ['Writing High-Impact Audit Findings (CCCE Model)', 'Document Criteria, Condition, Cause, Effect, and Recommendation clearly.', 'AUD-F01: Criteria (POL-002/ISO A.5.15), Condition (3/15 static keys), Cause (pre-OIDC CI), Effect (account takeover risk).', 'A mechanic’s report stating safety spec, worn brake thickness, why it wore, accident risk, and repair needed.', 'Clear root-cause findings lead to permanent fixes instead of superficial band-aids.', 'What are the 5 classic elements of a well-written audit finding?'],
      ['Management Response, Remediation & Independent Closure', 'Ensure findings cannot close until remediation is independently retested.', 'Every audit finding in GRC OS automatically creates a tracked Remediation Issue linked to Jira.', 'A teacher grades the corrected homework before changing the failing mark.', 'Auditors never close a finding based solely on management’s promise—they verify closure evidence and re-test.', 'When is an internal audit finding ready to be formally closed?'],
    ],
  },
  {
    id: 'grc-m12', code: 'Module 12', phase: 'PHASE 3 — COMPANY PRACTICE', week: 'Week 9', mins: 60,
    title: 'Third-Party and Vendor Risk Management (TPRM)',
    summary: 'Assess SaaS, cloud, and supply chain risk using due diligence questionnaires, SOC 2/ISO/pentest reviews, DPAs, and continuous monitoring.',
    route: '/grc/vendors',
    topics: [
      ['Outsourcing, Cloud & Fourth-Party Subprocessor Risk', 'Recognize that you can outsource a service, never ultimate accountability.', 'Meridian FinTech relies on AWS, Stripe, Okta, Snowflake—plus their subprocessors (Azure, Cloudflare, Equinix).', 'Hiring a caterer doesn’t absolve a hotel if guests get food poisoning.', 'Mapping fourth-party concentration risk reveals hidden single points of failure across critical vendors.', 'Why must vendor risk assessments examine subprocessors (fourth parties)?'],
      ['Vendor Tiering & Inherent Risk Classification', 'Tier vendors (Critical/High/Medium/Low) by data sensitivity and operational criticality before sending questionnaires.', 'AWS & Stripe (Critical/Restricted) receive full SOC 2 + pentest + BCP review; low-risk office supplies get minimal check.', 'Airport security screens cockpit crew far more deeply than gift-shop shoppers.', 'Tiering focuses analyst bandwidth on critical data processors instead of treating every vendor identically.', 'What criteria determine whether a vendor is Critical tier?'],
      ['Reviewing SOC 2 Reports, ISO Certs, Pentests & DPAs', 'Read SOC 2 opinion, period covered, bridge letters, exceptions, and CUECs.', 'Snowflake’s SOC 2 expired 15 days ago -> conditional approval + ISS-003 requiring updated Type II report.', 'Checking both the inspection sticker date AND any noted defects before buying a used car.', 'Complementary User Entity Controls (CUECs) in a vendor’s SOC 2 tell you what YOUR company must configure to stay secure.', 'What are CUECs in a vendor SOC 2 report and why do they matter?'],
      ['Continuous Vendor Monitoring & Shadow IT Discovery', 'Integrate Netskope CASB/DLP with GRC to catch unsanctioned SaaS apps.', 'Netskope NSK-8801 caught a 4.8 GB ledger upload to unsanctioned Mega.nz -> triggered emergency TPRM workflow.', 'Door cameras alerting you to unapproved deliveries arriving at the back entrance.', 'Onboarding reviews alone miss Shadow IT and mid-contract vendor breaches—continuous monitoring closes the gap.', 'How do SOC tools like Netskope strengthen Third-Party Risk Management?'],
    ],
  },
  {
    id: 'grc-m13', code: 'Module 13', phase: 'PHASE 3 — COMPANY PRACTICE', week: 'Week 10', mins: 60,
    title: 'Asset, Data and Privacy Governance',
    summary: 'Govern asset business context, data classification, GDPR ROPA inventories, DPIAs, cross-border transfers, retention, and 72-hour breach response.',
    route: '/grc/privacy',
    topics: [
      ['Asset Business Context & Data Classification', 'Connect technical CMDB assets to business owners, CIA ratings, and Restricted/Confidential labels.', 'All 8 SOC assets in Meridian FinTech are enriched with business owners, processes, RTO/RPO, and regulatory scope.', 'Labeling shipping boxes "Fragile/Hazardous" so handlers apply the right protection.', 'You cannot protect or classify what you don’t know you own—shared SOC+GRC asset context eliminates duplicate CMDBs.', 'Why should SOC and GRC share one unified asset inventory?'],
      ['Personal Data, ROPA & Data Flow Mapping', 'Maintain a Record of Processing Activities (ROPA) documenting lawful basis, subjects, processors, and flows.', 'ROPA-001 maps Customer Onboarding PII from Browser -> CloudFront -> Partner API -> AWS KMS RDS/S3.', 'A city water map tracing every pipe from reservoir to home.', 'Data flow maps expose unencrypted hops, unintended copies, and cross-border transfer requirements.', 'What is a Record of Processing Activities (ROPA) under GDPR?'],
      ['Privacy Impact Assessments (PIA / DPIA)', 'Assess privacy risk BEFORE launching high-risk processing of sensitive PII or new AI/analytics vendors.', 'ROPA-002 (Merchant Settlement to Snowflake) requires DPIA completion verifying minimization & SCCs.', 'Conducting an environmental impact review before building a factory near a river.', 'DPIAs embed Privacy by Design early when architecture changes are cheap and fast.', 'When is a Data Protection Impact Assessment (DPIA) required?'],
      ['Data Retention, Minimization & 72-Hour Breach Management', 'Limit data storage to statutory need and run defensible 72-hour GDPR breach assessments.', 'BRCH-2026-01 documents blocked Mega.nz exfiltration (INC-2026-104) under GDPR Art. 33(5) internal register.', 'Shredding old tax boxes after 7 years lowers fire load and theft exposure.', 'Keeping unneeded sensitive PII increases breach blast radius and regulatory penalty exposure.', 'What triggers the GDPR 72-hour supervisory authority breach notification clock?'],
    ],
  },
  {
    id: 'grc-m14', code: 'Module 14', phase: 'PHASE 3 — COMPANY PRACTICE', week: 'Week 10–11', mins: 60,
    title: 'Business Continuity and Disaster Recovery (BCM / DR)',
    summary: 'Execute Business Impact Analyses (BIA), calculate RTO/RPO/MTPD, map critical dependencies, and validate recovery via DR & tabletop drills.',
    route: '/grc/bcm',
    topics: [
      ['Business Impact Analysis (BIA) & MTPD', 'Quantify hourly financial, regulatory, and reputational downtime impact per process.', 'Core Payment Settlement loses $185,000/hour with MTPD = 4 hours; Banking Portal loses $145,000/hour.', 'Prioritizing which hospital wings get backup generator power first during a blackout.', 'BIA translates technical outages into executive dollar impact so recovery budgets match true criticality.', 'What is Maximum Tolerable Period of Disruption (MTPD) in a BIA?'],
      ['RTO & RPO Engineering Alignment', 'Set Recovery Time Objective (max downtime) and Recovery Point Objective (max data loss).', 'Payment Settlement requires RTO <= 2h and RPO = 0 (synchronous replication + immutable WORM backups).', 'RTO = how fast the store reopens after a fire; RPO = how many minutes of sales receipts were lost.', 'Lower RTO/RPO requires exponentially higher architecture cost (active-active vs. cold backup).', 'Explain the difference between RTO and RPO using a real business example.'],
      ['Recovery Strategies & Immutable Ransomware Backups', 'Design off-site, immutable (WORM) backups immune to attacker deletion.', 'AWS Backup Vault Lock enabled on Meridian FinTech ledger archives; restored cleanly in 42 minutes (BCT-2026-03).', 'Keeping a sealed duplicate house key in a bank safe deposit box rather than next to the front door.', 'Modern ransomware targets online backups first—immutability and isolated restore testing are non-negotiable.', 'Why are immutable backups critical for ransomware resilience?'],
      ['Tabletop Exercises, Failover Drills & Lessons Learned', 'Validate plans under pressure and track post-exercise remediation gaps.', 'BCT-2026-02 exposed a 45-minute Legal/PR notification drafting delay—prompting pre-approved templates.', 'Fire drills reveal blocked exits before an actual fire happens.', 'An untested DR plan is an assumption, not a capability.', 'Why do organizations run tabletop exercises in addition to technical failover drills?'],
    ],
  },
  {
    id: 'grc-m15', code: 'Module 15', phase: 'PHASE 3 — COMPANY PRACTICE', week: 'Week 11', mins: 60,
    title: 'Issues, Exceptions and Remediation Management',
    summary: 'Unify remediation across audits, compliance gaps, CVEs, SOC incidents, and vendor findings with root-cause analysis and closure validation.',
    route: '/grc/issues',
    topics: [
      ['Unified Remediation Intake Across 8 Sources', 'Consolidate audit findings, SOC incidents, CVEs, vendor gaps, and exceptions into one tracked engine.', 'GRC Issues links ISS-001..ISS-006 directly to Jira tickets (SEC-8841, SOC-4109), Risks, and Controls.', 'One hospital triage board instead of 8 disconnected clipboards.', 'Unified tracking prevents critical findings from falling between Security, Engineering, and Audit queues.', 'Why should organizations maintain a single unified Issues & Remediation register?'],
      ['Root Cause Analysis (5 Whys) vs. Symptom Patching', 'Fix underlying systemic causes rather than only patching one surface artifact.', 'Symptom: hardcoded AWS key in repo. Root cause: no GitHub OIDC role & push protection disabled.', 'Fixing a leaking roof instead of endlessly emptying a bucket on the floor.', 'Auditors look for sustainable root-cause remediation so the same finding does not recur next year.', 'Give an example of fixing a symptom versus fixing a root cause in GRC.'],
      ['Remediation SLAs, Escalation & Overdue Governance', 'Enforce severity-based due dates and escalate overdue items to ISSC.', 'ISS-002 (CVE-2025-21904) flagged OVERDUE past 7-day Critical SLA and escalated to Executive Action List.', 'Air traffic control alerting supervisors when a delayed flight nears crew-limit thresholds.', 'Clear SLA escalation paths ensure engineering prioritizes critical security debt over routine backlog features.', 'How do you handle an engineering team that repeatedly misses Critical remediation SLAs?'],
      ['Evidence-Backed Closure Validation & Retesting', 'Verify remediation through independent evidence review and control retest before closing.', 'Closing ISS-002 requires merged PR #519 + clean Rapid7 verification rescan + CTL-007 retest.', 'Testing the fixed brakes on a track before handing keys back to the driver.', 'Prematurely closing unverified issues causes repeat audit findings and false risk reductions.', 'What steps are required before closing a Critical remediation issue?'],
    ],
  },
  {
    id: 'grc-m16', code: 'Module 16', phase: 'PHASE 4 — PROFESSIONAL READINESS', week: 'Week 11–12', mins: 60,
    title: 'GRC Reporting, KRIs and Management Reviews',
    summary: 'Design leading Key Risk Indicators (KRIs), GRC maturity models, executive Board packs, and data-driven management reviews.',
    route: '/grc/reporting',
    topics: [
      ['Leading KRIs vs. Lagging KPIs', 'Build early-warning KRIs with Green/Amber/Red thresholds tied to specific risks.', 'KRI-001 (Risks Outside Appetite), KRI-002 (Overdue Critical CVEs), KRI-005 (Expiring Vendor Certs).', 'Oil pressure gauge warning you early (KRI) vs. counting tow-truck bills after engine seizure (lagging KPI).', 'Good KRIs predict rising risk exposure early enough for management to intervene before an incident.', 'What is the difference between a KPI and a KRI? Give two cybersecurity KRI examples.'],
      ['GRC Program Maturity Modeling (CMMI 1–5)', 'Assess maturity honestly across Governance, Risk, Compliance, Controls, Vendors, and BCM/Privacy.', 'Meridian FinTech Maturity Radar highlights Third-Party Risk as the top investment gap.', 'Fitness assessment measuring cardio, strength, and mobility separately rather than one vague guess.', 'Target maturity is rarely 5 everywhere—align target maturity to business risk and regulatory complexity.', 'Why shouldn’t every company blindly target CMMI Maturity Level 5 in every domain?'],
      ['Executive & Board GRC Pack Storytelling', 'Structure concise executive packs: Posture Summary -> Top Risks Outside Appetite -> Compliance & Audit -> Decisions Needed.', 'Use GRC Reporting & Analytics to export live PDF & CSV Board GRC Packs directly from DB records.', 'A 1-page executive weather briefing rather than a 400-page meteorological dataset.', 'Executives appreciate candor, trend direction, financial context, and explicit decision requests.', 'What 5 sections belong in a quarterly Board GRC briefing?'],
      ['Management Reviews & Continuous Improvement (ISO Clause 9.3)', 'Run structured management reviews that allocate budget, adjust appetite, and close governance loops.', 'ISSC & Board Risk Committee decisions are logged in grc_management_decisions with review dates.', 'Post-season sports review adjusting training, roster, and playbook for the next championship.', 'ISO 27001 Clause 9.3 explicitly requires documented top-management reviews of ISMS performance.', 'What inputs and outputs are required for an ISO 27001 Management Review?'],
    ],
  },
  {
    id: 'grc-m17', code: 'Module 17', phase: 'PHASE 4 — PROFESSIONAL READINESS', week: 'Week 12', mins: 90,
    title: 'Enterprise GRC Capstone and Certification Bridge',
    summary: 'Operate Meridian FinTech’s full integrated GRC program end-to-end and bridge foundational mastery to ISO 27001, CISA, CRISC, CGRC, and COBIT certifications.',
    route: '/grc/simulators',
    topics: [
      ['End-to-End Enterprise GRC Operations Capstone', 'Execute an entire quarterly Meridian FinTech GRC cycle connecting SOC, Risk, Controls, Compliance, Vendor, Audit, and Board.', 'Combine Simulators #1–#8 and live SOC-to-GRC workflows to bring Meridian FinTech inside risk appetite.', 'A flight simulator checkride combining navigation, emergency procedures, and tower communication.', 'Demonstrating end-to-end competency proves readiness for GRC Analyst, Risk Analyst, Compliance Specialist, or Internal Auditor roles.', 'Walk me through how you would stand up a GRC program in your first 90 days.'],
      ['GRC Interview Mastery & Behavioral Storytelling', 'Answer technical and scenario GRC interview questions using Business Context -> Action -> Measurable Risk Outcome.', 'Explain how you handled a resistant engineering owner missing a critical CVE SLA using risk impact + exception governance.', 'Preparing clear real-world stories before stepping on stage.', 'Interviewers hire GRC professionals who influence without authority, communicate clearly, and stay pragmatic.', 'How do you handle a business leader who wants to bypass a security policy to launch faster?'],
      ['Navigating Global GRC Certifications Strategically', 'Choose the right certification path based on career track (Implementer vs. Auditor vs. Risk vs. Governance).', 'ISO 27001 Foundation/LI (ISMS), ISO 27001 LA & CISA (Audit), CRISC (Risk), CGRC (Governance/Compliance), COBIT (IT Gov).', 'Selecting a medical specialty after completing core medical school foundations.', 'Knowledge mastery comes first; certifications validate structured syllabus coverage and formal experience eligibility.', 'How do CISA, CRISC, and ISO 27001 Lead Auditor differ in career focus?'],
      ['Ethical Conduct, Independence & Lifelong GRC Practice', 'Uphold integrity, confidentiality, honest reporting, and continuous learning as a GRC professional.', 'Refuse to falsify evidence dates, hide overdue critical findings, or claim unverified compliance.', 'An engineer signing off on bridge safety puts public trust above schedule pressure.', 'Trust is a GRC professional’s single most valuable asset—credibility takes years to build and seconds to lose.', 'What would you do if a manager asked you to hide an ineffective control from an external auditor?'],
    ],
  },
];

function buildAllModules(): GrcLearningModule[] {
  const result: GrcLearningModule[] = [];

  // Module 00 (rich beginner foundation)
  const m0 = RAW_MODULES[0];
  result.push({
    id: m0.id,
    code: m0.code,
    phase: m0.phase,
    weekRange: m0.weekRange,
    durationMinutes: m0.durationMinutes,
    title: m0.title,
    summary: m0.summary,
    linkedAppRoute: m0.linkedAppRoute,
    beginnerTopics: MODULE_00_FOURTEEN_TOPICS,
    module00Labs: MODULE_00_LABS,
    concepts: m0.concepts.map((c, idx) => ({
      id: `${m0.id}-c${idx + 1}`,
      conceptTitle: c.title,
      learningObjective: c.objective,
      businessContext: c.context,
      realLifeExample: c.example,
      dailyLifeAnalogy: c.analogy,
      visualWorkflow: c.workflow,
      detailedExplanation: c.explanation,
      enterpriseApplication: c.application,
      practicalWalkthrough: c.walkthrough,
      commonMistakes: c.mistakes,
      grcProfessionalResponsibility: c.responsibility,
      interviewQuestions: [{ question: c.interviewQ, modelAnswer: c.interviewA }],
      knowledgeCheck: {
        id: `${m0.id}-ck-c${idx + 1}`,
        question: c.checkQ,
        options: c.checkOpts,
        correctIndex: c.checkCorrect,
        explanation: c.checkExp,
      },
      practicalExercise: {
        title: c.exerciseTitle,
        route: m0.linkedAppRoute,
        instructions: c.exerciseInstructions,
      },
      keyTakeaways: c.takeaways,
    })),
    checks: m0.extraChecks.map((ck, idx) => ({
      id: `${m0.id}-q${idx + 1}`,
      moduleId: m0.id,
      question: ck.q,
      options: ck.opts,
      correctIndex: ck.correct,
      explanation: ck.exp,
    })),
  });

  // Modules 01..17 (68 concepts + 51 checks => Total: 18 modules, 72 concepts, 54 checks!)
  for (const spec of ADDITIONAL_MODULE_TEMPLATES) {
    const concepts: GrcConcept[] = spec.topics.map((t, idx) => {
      const [title, objective, example, analogy, explanation, interviewQ] = t;
      return {
        id: `${spec.id}-c${idx + 1}`,
        conceptTitle: title,
        learningObjective: objective,
        businessContext: `Applied within Meridian FinTech (${spec.title}) to protect the Customer Banking Portal, Core Payments, and AWS infrastructure.`,
        realLifeExample: example,
        dailyLifeAnalogy: analogy,
        visualWorkflow: ['Business Context', title, 'Meridian FinTech Control / Record', 'Evidence & Verification', 'Management Review'],
        detailedExplanation: explanation,
        enterpriseApplication: `Directly operationalized in Meridian FinTech via ${spec.route} and connected to the unified 16-stage GRC Relationship Graph.`,
        practicalWalkthrough: `Navigate to ${spec.route}, inspect live Meridian FinTech records related to "${title}", and trace their linked risks, controls, and evidence.`,
        commonMistakes: [
          `Treating "${title}" as an isolated compliance paper exercise disconnected from operational reality.`,
          'Failing to assign a single accountable owner, review cadence, or verifiable evidence trail.',
        ],
        grcProfessionalResponsibility: `Guide Line-1 owners to operationalize "${title}" consistently, monitor gaps honestly, and report risk exposure to leadership.`,
        interviewQuestions: [
          {
            question: interviewQ,
            modelAnswer: `${explanation} In practice at an enterprise like Meridian FinTech: ${example}`,
          },
        ],
        knowledgeCheck: {
          id: `${spec.id}-ck-c${idx + 1}`,
          question: `Which practice best demonstrates mastery of "${title}" at Meridian FinTech?`,
          options: [
            `Connecting "${title}" to business impact, accountable ownership, verifiable evidence, and continuous monitoring`,
            'Maintaining an unreviewed static spreadsheet updated once every two years',
            'Assuming compliance without testing operational controls',
            'Delegating executive risk accountability entirely to external auditors',
          ],
          correctIndex: 0,
          explanation: `${explanation} Always link GRC activities to business objectives, named ownership, and verifiable evidence.`,
        },
        practicalExercise: {
          title: `Apply ${title} in Meridian FinTech`,
          route: spec.route,
          instructions: `Open ${spec.route}, inspect the live Meridian FinTech records, and perform a hands-on assessment or review action.`,
        },
        keyTakeaways: [
          objective,
          `Meridian FinTech case: ${example}`,
          'Always verify operating effectiveness with current evidence and immutable audit logs.',
        ],
      };
    });

    const checks: GrcKnowledgeCheck[] = [
      {
        id: `${spec.id}-q1`,
        moduleId: spec.id,
        question: `[${spec.code}] What is the primary business goal of ${spec.title}?`,
        options: [
          spec.summary,
          'Creating standalone PDFs with no operational link to IT or SOC',
          'Bypassing risk assessments to speed up unapproved production changes',
          'Replacing technical engineering teams entirely',
        ],
        correctIndex: 0,
        explanation: spec.summary,
      },
      {
        id: `${spec.id}-q2`,
        moduleId: spec.id,
        question: `[${spec.code}] In Meridian FinTech, how does "${spec.topics[0][0]}" connect to the rest of the GRC operating system?`,
        options: [
          'It operates in an isolated silo',
          'It links relationally to business processes, assets, risks, controls, compliance requirements, evidence, and management reviews',
          'It only applies when an external regulator visits',
          'It automatically marks all linked frameworks 100% compliant',
        ],
        correctIndex: 1,
        explanation: 'Every GRC object in Meridian FinTech connects through explicit relational mappings so changes ripple across risk and compliance.',
      },
      {
        id: `${spec.id}-q3`,
        moduleId: spec.id,
        question: `[${spec.code}] Which common GRC mistake should you avoid when executing "${spec.topics[2][0]}"?`,
        options: [
          'Assigning clear ownership and testing effectiveness',
          'Linking findings to remediation tickets',
          'Treating policy documents or unverified mappings as proof of control effectiveness without testing',
          'Briefing executive leadership on gaps outside appetite',
        ],
        correctIndex: 2,
        explanation: 'Never treat unverified mappings or policy documents alone as proof of operating effectiveness.',
      },
    ];

    result.push({
      id: spec.id,
      code: spec.code,
      phase: spec.phase,
      weekRange: spec.week,
      durationMinutes: spec.mins,
      title: spec.title,
      summary: spec.summary,
      linkedAppRoute: spec.route,
      concepts,
      checks,
    });
  }

  return result;
}

export const GRC_ACADEMY_MODULES: GrcLearningModule[] = buildAllModules();

export const GRC_FRAMEWORK_LEARNING_GUIDES = [
  {
    code: 'ISO27001',
    name: 'ISO/IEC 27001:2022',
    obligationType: 'Industry Standard (Certifiable ISMS)',
    purpose: 'Establishes a risk-based Information Security Management System (ISMS) spanning Clauses 4–10 and 93 Annex A controls.',
    applicability: 'Global organizations seeking independent accredited ISMS certification to demonstrate systematic security management to customers and regulators.',
    structure: 'Mandatory Management Clauses (4 Context, 5 Leadership, 6 Planning, 7 Support, 8 Operation, 9 Performance Evaluation, 10 Improvement) + Annex A (Organizational, People, Physical, Technological).',
    controlExamples: ['A.5.15 Access Control -> CTL-001 IAM Least Privilege', 'A.8.8 Technical Vulnerabilities -> CTL-007 Rapid7/GHAS', 'A.8.16 Monitoring Activities -> CTL-006 Sumo Logic SIEM'],
    implementationSteps: ['Define ISMS scope & context', 'Run risk assessment & treatment plan', 'Produce Statement of Applicability (SoA)', 'Implement Annex A controls & collect evidence', 'Conduct Internal Audit & Management Review (Clause 9.3)'],
    evidenceExamples: ['Signed ISMS Scope & Policy', 'Risk Register & SoA', 'Quarterly Access Review logs', 'Internal Audit report & Management Review minutes'],
    assessmentMethodology: 'Stage 1 Documentation Review followed by Stage 2 Operating Effectiveness Audit and annual surveillance audits by an accredited Certification Body.',
    practicalScenario: 'Meridian FinTech must close AUD-F01 (static IAM keys) before its ISO 27001 Stage 2 surveillance audit.',
    interviewQuestions: ['What is the difference between ISO 27001 Clauses 4–10 and Annex A?', 'Why is the Statement of Applicability (SoA) critical?'],
  },
  {
    code: 'ISO27002',
    name: 'ISO/IEC 27002:2022',
    obligationType: 'Voluntary Guidance Standard',
    purpose: 'Provides detailed implementation guidance and attributes for the 93 security controls referenced in ISO 27001 Annex A.',
    applicability: 'Used alongside ISO 27001 by security engineers and GRC teams designing practical controls; organizations do NOT certify directly against ISO 27002.',
    structure: '4 Themes: Organizational (37), People (8), Physical (14), Technological (34), tagged by Control Type, InfoSec Properties (CIA), Cybersecurity Concepts, and Operational Capabilities.',
    controlExamples: ['8.24 Use of Cryptography -> CTL-005 AWS KMS & TLS 1.3', '5.24 Incident Management Planning -> CTL-009 NIST IR Playbooks', '8.13 Information Backup -> CTL-010 WORM Vault Lock'],
    implementationSteps: ['Select applicable Annex A controls', 'Consult ISO 27002 implementation guidance', 'Tailor to AWS/SaaS architecture', 'Define measurable test criteria'],
    evidenceExamples: ['AWS KMS rotation policy', 'IR playbooks & PIR reports', 'Quarterly backup restore drill logs'],
    assessmentMethodology: 'Evaluated through ISO 27001 internal audits and control effectiveness testing.',
    practicalScenario: 'Use ISO 27002 8.24 guidance to eliminate legacy MD5 and TLS 1.1 findings surfaced in Meridian FinTech SAST/DAST labs.',
    interviewQuestions: ['Can a company get certified to ISO 27002?', 'How did the 2022 update reorganize ISO 27002 controls?'],
  },
  {
    code: 'NISTCSF',
    name: 'NIST Cybersecurity Framework 2.0',
    obligationType: 'Voluntary Risk Framework',
    purpose: 'Provides a common executive and operational taxonomy to manage cybersecurity risk across 6 core functions.',
    applicability: 'Widely adopted by enterprises, critical infrastructure, and Boards worldwide regardless of industry.',
    structure: '6 Functions: Govern (GV), Identify (ID), Protect (PR), Detect (DE), Respond (RS), Recover (RC) -> Categories -> Subcategories + Implementation Tiers (1–4) + Profiles.',
    controlExamples: ['GV.RM-01 Risk Appetite -> Board Charter', 'PR.AA-05 Least Privilege -> CTL-001', 'DE.CM-01 Continuous Monitoring -> CTL-006', 'RS.MI-01 Containment -> CTL-009'],
    implementationSteps: ['Build Current Profile vs. Target Profile', 'Establish Govern (GV) risk appetite & roles', 'Prioritize gaps by business risk', 'Track maturity progress quarterly'],
    evidenceExamples: ['Current vs. Target Profile gap matrix', 'Risk Appetite statement', 'SIEM & IR operational KPIs'],
    assessmentMethodology: 'Self-assessment or independent maturity review scoring Implementation Tiers (Partial, Risk Informed, Repeatable, Adaptive).',
    practicalScenario: 'Brief Meridian FinTech’s Board using NIST CSF 2.0 Functions showing strong Detect/Respond (SOC) vs. Protect/Govern gaps (IAM & Vendors).',
    interviewQuestions: ['Why did NIST CSF 2.0 introduce the Govern (GV) function?', 'How are Current and Target Profiles used?'],
  },
  {
    code: 'NIST80053',
    name: 'NIST SP 800-53 Rev. 5',
    obligationType: 'Voluntary / US Federal Standard Catalog',
    purpose: 'Deep technical and privacy control catalog covering 20 control families (AC, AU, CM, IR, RA, SC, SI, PT, etc.).',
    applicability: 'Mandatory for US federal systems (FISMA/FedRAMP) and used globally by mature enterprises as a technical control reference.',
    structure: '20 Control Families with base controls, control enhancements, and Low/Moderate/High/Privacy baselines.',
    controlExamples: ['AC-6 Least Privilege -> CTL-001', 'AU-6 Audit Review -> CTL-006', 'RA-5 Vulnerability Scanning -> CTL-007'],
    implementationSteps: ['Categorize system impact (FIPS 199)', 'Select baseline controls', 'Tailor and document System Security Plan (SSP)', 'Assess via NIST SP 800-53A procedures'],
    evidenceExamples: ['System Security Plan (SSP)', 'POA&M remediation tracker', 'Automated configuration & scan artifacts'],
    assessmentMethodology: 'Examine, Interview, and Test (NIST SP 800-53A) with continuous monitoring.',
    practicalScenario: 'Map Meridian FinTech’s Rapid7 & GHAS workflows to RA-5 and link overdue flaws into a POA&M-style remediation plan.',
    interviewQuestions: ['What are the three assessment methods in NIST SP 800-53A?', 'How do NIST CSF and NIST 800-53 complement each other?'],
  },
  {
    code: 'SOC2',
    name: 'SOC 2 Trust Services Criteria (AICPA)',
    obligationType: 'Contractual / Market Attestation',
    purpose: 'Independent CPA attestation demonstrating that a service organization’s controls safeguard customer data across Trust Services Categories.',
    applicability: 'Essential for B2B SaaS, FinTech, and cloud service providers selling to enterprise customers.',
    structure: 'Security (Common Criteria CC1–CC9, mandatory) + optional Availability, Processing Integrity, Confidentiality, Privacy.',
    controlExamples: ['CC6.1 Logical Access -> CTL-001 & CTL-002', 'CC7.2 Monitoring -> CTL-006', 'CC8.1 Change Mgmt -> CTL-008', 'CC9.2 Vendor Risk -> CTL-012'],
    implementationSteps: ['Choose Trust Services Categories & audit window', 'Run readiness assessment', 'Remediate design/evidence gaps', 'Complete Type I (point-in-time) then Type II (6–12 months)'],
    evidenceExamples: ['Population lists + sampled PR approvals', 'MFA & access review logs', 'Vendor SOC 2 reviews', 'Incident tickets'],
    assessmentMethodology: 'Independent AICPA CPA firm performs Type I (design) or Type II (design + operating effectiveness over observation window).',
    practicalScenario: 'Prepare Meridian FinTech for SOC 2 Type II by resolving Snowflake’s expired vendor cert (CC9.2) and Q4 IAM access review (CC6.1).',
    interviewQuestions: ['What is the difference between SOC 1, SOC 2, and SOC 3?', 'What is a SOC 2 bridge letter?'],
  },
  {
    code: 'PCIDSS',
    name: 'PCI DSS 4.0.1',
    obligationType: 'Contractual Industry Standard (Card Networks)',
    purpose: 'Protects cardholder data environments (CDE) across 12 prescriptive security requirements.',
    applicability: 'Mandatory via acquiring bank/card brand contracts for any entity storing, processing, or transmitting payment card data.',
    structure: '6 Goals / 12 Requirements covering Network Security, Secure Config, Account Data Protection, Encryption, Malware, Secure Software, Access, Auth, Physical, Logging, Testing, and Policies.',
    controlExamples: ['Req 3.5 Protect Stored Data -> CTL-005', 'Req 6.3 Vulnerability Patching -> CTL-007', 'Req 10.2 Audit Logs -> CTL-006'],
    implementationSteps: ['Minimize & segment CDE scope (tokenization)', 'Validate all 12 requirements + ASV external scans', 'Complete SAQ or QSA Report on Compliance (ROC)'],
    evidenceExamples: ['CDE network segmentation diagram', 'ASV quarterly scan passes', 'Critical CVE patch records', 'KMS & CloudTrail logs'],
    assessmentMethodology: 'Self-Assessment Questionnaire (SAQ) or Qualified Security Assessor (QSA) annual Report on Compliance (ROC).',
    practicalScenario: 'Close Partner API CVE-2025-21904 (ISS-002) and verify S3 encryption to pass PCI DSS 4.0.1 follow-up audit AUD-2026-03.',
    interviewQuestions: ['Why is CDE scope reduction (such as tokenization via Stripe) the #1 PCI DSS strategy?', 'What is the difference between an SAQ and a ROC?'],
  },
  {
    code: 'GDPR',
    name: 'EU General Data Protection Regulation (2016/679)',
    obligationType: 'Binding Law / Regulation',
    purpose: 'Protects fundamental privacy rights of individuals in the EU/EEA regarding personal data processing and cross-border transfers.',
    applicability: 'Legally binding on any organization processing personal data of EU data subjects, regardless of company headquarters.',
    structure: 'Core Principles (Art. 5), Lawful Basis (Art. 6), Data Subject Rights (Arts. 12–23), Controller/Processor Duties (Arts. 24–31), Security & Breach Notification (Arts. 32–34), DPIA (Art. 35), Transfers (Ch. V).',
    controlExamples: ['Art. 32 Technical Security -> CTL-005 & CTL-013', 'Art. 33 72-Hour Breach Notice -> CTL-009 & Breach Register', 'Art. 35 DPIA -> Privacy Inventory'],
    implementationSteps: ['Maintain ROPA inventory & lawful basis', 'Execute DPAs & SCCs with processors', 'Run DPIAs for high-risk processing', 'Operate DSAR & 72-hour breach workflows'],
    evidenceExamples: ['ROPA register', 'Completed DPIAs', 'Signed DPAs', 'Data Breach Register (Art. 33(5))'],
    assessmentMethodology: 'Internal DPO compliance monitoring, DPIAs, and supervisory authority investigations with penalties up to 4% of global turnover.',
    practicalScenario: 'Document blocked Mega.nz ledger exfiltration (INC-2026-104) in BRCH-2026-01 with DPO risk determination.',
    interviewQuestions: ['What is the difference between a Data Controller and a Data Processor?', 'When does the 72-hour breach notification requirement apply?'],
  },
  {
    code: 'CISV8',
    name: 'CIS Critical Security Controls v8',
    obligationType: 'Industry Best-Practice Standard',
    purpose: 'Prioritized, threat-informed catalog of 18 practical cyber defense controls organized by organizational maturity.',
    applicability: 'Ideal prescriptive engineering baseline for organizations of all sizes via Implementation Groups IG1, IG2, and IG3.',
    structure: '18 Controls (153 Safeguards) across Asset Inventory, Data Protection, Secure Config, Account Mgmt, Vulnerability Mgmt, Audit Logs, Incident Response, Penetration Testing.',
    controlExamples: ['CIS 5 Account Management -> CTL-001', 'CIS 7 Continuous Vuln Mgmt -> CTL-007', 'CIS 8 Audit Log Mgmt -> CTL-006'],
    implementationSteps: ['Achieve IG1 essential cyber hygiene first', 'Expand to IG2 enterprise controls', 'Automate IG3 continuous assurance'],
    evidenceExamples: ['Automated asset & IAM inventories', 'Weekly vulnerability scan trends', 'Centralized SIEM retention logs'],
    assessmentMethodology: 'Safeguard-by-safeguard policy + implementation + automation + reporting scoring.',
    practicalScenario: 'Use CIS Control 5 & 7 to justify automating IAM key rotation and Rapid7 SLA enforcement at Meridian FinTech.',
    interviewQuestions: ['What are CIS Implementation Groups IG1, IG2, and IG3?', 'Why is CIS Control 1 (Asset Inventory) first?'],
  },
  {
    code: 'COBIT2019',
    name: 'COBIT 2019 (ISACA)',
    obligationType: 'Voluntary Enterprise IT Governance Framework',
    purpose: 'Bridges business goals and IT governance by clearly separating Governance (EDM) from Management (APO, BAI, DSS, MEA).',
    applicability: 'Used by CIOs, CROs, IT auditors, and enterprise governance leaders aligning IT value delivery with risk optimization.',
    structure: '5 Domains (40 Objectives): EDM (Evaluate, Direct, Monitor — Governance) + APO, BAI, DSS, MEA (Management).',
    controlExamples: ['EDM03 Ensured Risk Optimization -> Board Risk Appetite Charter & KRI Dashboard', 'MEA02 Internal Control System -> Internal Audit Program'],
    implementationSteps: ['Cascade stakeholder needs -> Enterprise Goals -> Alignment Goals -> Governance Objectives', 'Tailor using COBIT Design Factors', 'Measure capability levels (0–5)'],
    evidenceExamples: ['IT Governance Charter', 'KRI & Board Risk Committee Minutes', 'Capability Maturity Assessments'],
    assessmentMethodology: 'CMMI-aligned process capability scoring (Levels 0–5) across selected governance & management objectives.',
    practicalScenario: 'Demonstrate COBIT EDM03 at Meridian FinTech by linking Board Risk Appetite (<= 10) directly to live KRI escalations.',
    interviewQuestions: ['How does COBIT 2019 separate Governance from Management?', 'What is the COBIT Goals Cascade?'],
  },
];

export const GRC_CERTIFICATION_BRIDGE = {
  disclaimer:
    'SOC LEAD OS / GRC Learning Academy provides foundational education, operational practice, and syllabus-aligned preparation. This platform does NOT issue, endorse, or confer official vendor certifications—formal certification requires meeting each credentialing body’s independent exam and work-experience eligibility criteria.',
  pathways: [
    {
      id: 'cert-iso-li',
      name: 'ISO/IEC 27001 Foundation & Lead Implementer',
      body: 'PECB / Exemplar Global / Accredited Bodies',
      targetRole: 'GRC Analyst, Information Security Manager, ISMS Implementer',
      knowledgeCovered: 'ISMS Clauses 4–10, Risk Assessment, Statement of Applicability, Annex A Controls, Policy & Evidence Management.',
      mappedModules: ['Module 00', 'Module 04', 'Module 05', 'Module 07', 'Module 08', 'Module 09', 'Module 10'],
      examPrepFocus: 'Clause sequence, SoA justification, risk treatment planning, and Management Review (Clause 9.3).',
      formalEligibility: 'Foundation: no prerequisites. Lead Implementer certification typically requires passing the accredited exam plus documented ISMS implementation experience.',
    },
    {
      id: 'cert-iso-la',
      name: 'ISO/IEC 27001 Lead Auditor',
      body: 'PECB / IRCA / CQI Accredited Bodies',
      targetRole: 'Internal Auditor, External ISMS Auditor, Assurance Lead',
      knowledgeCovered: 'ISO 19011 auditing principles, auditor independence, audit planning, sampling, nonconformity writing, and closure verification.',
      mappedModules: ['Module 02', 'Module 08', 'Module 09', 'Module 10', 'Module 11', 'Module 15'],
      examPrepFocus: 'Major vs. Minor nonconformities, audit evidence sufficiency, Stage 1 vs. Stage 2 audits, and follow-up validation.',
      formalEligibility: 'Passing accredited Lead Auditor exam plus documented audit-day logs under accredited certification body rules.',
    },
    {
      id: 'cert-cisa',
      name: 'CISA — Certified Information Systems Auditor',
      body: 'ISACA',
      targetRole: 'IT Auditor, Internal Audit Manager, Assurance Specialist',
      knowledgeCovered: 'IS Auditing Process, IT Governance & Management, Systems Acquisition/Change, Operations & Resilience (BCM), Information Asset Protection.',
      mappedModules: ['Module 02', 'Module 06', 'Module 08', 'Module 11', 'Module 14', 'Module 15', 'Module 16'],
      examPrepFocus: 'Thinking like an independent 3rd-Line auditor ("FIRST / BEST / MOST" risk-based judgment questions).',
      formalEligibility: 'Passing the official ISACA CISA exam + 5 years of verified IS auditing/control/security experience (waivers available per ISACA policy).',
    },
    {
      id: 'cert-crisc',
      name: 'CRISC — Certified in Risk and Information Systems Control',
      body: 'ISACA',
      targetRole: 'Enterprise Risk Manager, GRC Lead, Cyber Risk Strategist',
      knowledgeCovered: 'Governance, IT Risk Assessment, Risk Response & Reporting, Information Technology & Security Controls, KRIs.',
      mappedModules: ['Module 02', 'Module 03', 'Module 05', 'Module 06', 'Module 08', 'Module 12', 'Module 16'],
      examPrepFocus: 'Aligning risk appetite, evaluating inherent vs. residual risk, designing KRIs, and recommending business-aligned treatments.',
      formalEligibility: 'Passing the official ISACA CRISC exam + 3 years of verified risk management & IS control experience.',
    },
    {
      id: 'cert-cgrc',
      name: 'CGRC — Certified in Governance, Risk and Compliance',
      body: 'ISC2',
      targetRole: 'Compliance Manager, Risk & Authorization Professional, GRC Architect',
      knowledgeCovered: 'RMF / NIST 800-53 authorization, security & privacy risk management, control selection, assessment, continuous monitoring.',
      mappedModules: ['Module 04', 'Module 05', 'Module 08', 'Module 09', 'Module 10', 'Module 13', 'Module 16'],
      examPrepFocus: 'Categorization, control selection/tailoring, assessment authorization packages, and continuous monitoring.',
      formalEligibility: 'Passing the official ISC2 CGRC exam + 2 years of cumulative paid experience in CGRC domains + ISC2 endorsement.',
    },
    {
      id: 'cert-cobit',
      name: 'COBIT 2019 Foundation',
      body: 'ISACA',
      targetRole: 'IT Governance Lead, CIO Advisor, GRC Consultant',
      knowledgeCovered: 'Governance vs. Management (EDM vs. APO/BAI/DSS/MEA), Goals Cascade, Design Factors, Performance & Capability Management.',
      mappedModules: ['Module 01', 'Module 02', 'Module 06', 'Module 09', 'Module 16', 'Module 17'],
      examPrepFocus: '6 governance system principles, 7 governance components, Goals Cascade, and Design Factors.',
      formalEligibility: 'Passing the official ISACA COBIT 2019 Foundation certificate exam (no prior work-experience requirement).',
    },
  ],
};
