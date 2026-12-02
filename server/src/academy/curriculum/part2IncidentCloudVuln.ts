import type { AcademyModule } from '../types.js';

export const PART2_MODULES: AcademyModule[] = [
  {
    id: 'mod-03',
    code: 'MODULE 03',
    subsectionSlug: 'incident-response',
    title: 'Incident Response and Investigation',
    levelNumber: 3,
    levelName: 'LEVEL 3 — INCIDENT AND CLOUD SECURITY LEADERSHIP',
    competencyDomain: 'TECHNICAL',
    estimatedMinutes: 120,
    summary:
      'Command the NIST SP 800-61 incident response lifecycle, forensic evidence preservation, IOC extraction, attack timelines, root cause analysis, and SOC Lead coordination across 7 core enterprise threat scenarios.',
    linkedOpsRoute: '/incidents',
    linkedOpsLabel: 'Open Incident Command Center (Module 05)',
    socLeadExerciseSummary:
      'Assume Incident Commander control of simulated P1 Incident INC-2026-0413 (Ransomware Precursor), coordinate L1/L2/L3/IR escalation, approve simulated host isolation, notify Client CISO, and complete PIR.',
    concepts: [
      {
        id: 'c-03-1',
        moduleId: 'mod-03',
        title: 'NIST Incident Response Lifecycle, Evidence Preservation & Incident Command',
        learningObjective:
          'Direct an enterprise incident through all NIST IR phases—Preparation, Detection & Analysis, Containment, Eradication, Recovery, and Post-Incident Review—while enforcing chain-of-custody evidence preservation and executive communication.',
        whyItMattersToSocLead:
          'During a P1 breach, technical analysts can easily lose sight of the big picture: isolating a server before capturing volatile memory destroys forensic evidence, or delaying containment while investigating endlessly lets ransomware encrypt the entire domain. As Incident Commander, the SOC Lead balances speed of containment against business continuity and forensic integrity.',
        realWorldExample:
          'In Incident INC-2026-0412 (AWS IAM Compromise), Arjun (L3) first preserved CloudTrail JSON logs and Wiz attack-path snapshots with SHA-256 hashes (Evidence Preservation), then requested SOC Lead approval to revoke rogue access key AKIA4X99812K and apply a DenyAll quarantine policy (Containment), followed by Secrets Manager rotation (Eradication) and CISO executive bridge updates.',
        dailyLifeAnalogy:
          'Think of a Battalion Fire Chief at a high-rise fire: firefighters don’t all spray the same window. One crew stops the fire spreading to adjacent floors (Containment), another extinguishes the source (Eradication), investigators preserve arson clues before bulldozers arrive (Evidence Preservation), building inspectors certify structural safety before tenants return (Recovery), and the department updates fire codes afterward (Lessons Learned / PIR).',
        diagramType: 'IR_LIFECYCLE',
        diagramCaption: 'Interactive NIST SP 800-61 Incident Response Lifecycle & SOC Lead Command Checkpoints',
        technicalExplanation:
          'NIST SP 800-61 Operational Breakdown:\n1. Preparation: Runbooks tested, AWS/EDR/Netskope access verified, stakeholder contact trees up to date, logging retention validated.\n2. Detection & Analysis: Correlate multi-source telemetry, classify severity/priority, build chronological attack timeline, extract IOCs (IPs, SHA-256 hashes, domains, rogue IAM keys), preserve immutable forensic artifacts with cryptographic hashes.\n3. Containment: Stop the bleeding without tipping off the adversary prematurely or crashing critical revenue systems unnecessarily.\n   • Short-term containment: Host EDR isolation, IAM key revocation, firewall C2 block, Netskope egress block.\n   • Long-term containment: Segmenting compromised VLANs while rebuilding clean systems.\n4. Eradication: Remove persistence mechanisms (scheduled tasks, rogue IAM inline policies, web shells, backdoor accounts), patch initial vulnerability, rotate exposed credentials.\n5. Recovery: Restore from verified clean backups, re-enable services under heightened SIEM monitoring.\n6. Post-Incident Review (PIR / Lessons Learned): Blameless Root Cause Analysis (5 Whys), timeline review, MTTA/MTTR audit, detection gaps closed, and executive action items tracked in Client Governance.',
        toolDemonstration: {
          toolName: 'SOC LEAD OS · Incident Command Center (Module 05)',
          scenario: 'Reviewing Incident Commander dashboard for INC-2026-0412 and approving containment actions.',
          commandOrQuery: 'POST /api/incidents/inc-101/response-actions/act-3/approve  ->  Logs audit entry + appends timeline',
          outputInterpretation:
            'Every containment approval requires explicit SOC Lead / IR Lead permission, remains safely simulated until integrated, and writes both an Incident Timeline event and an immutable Audit Log entry.',
        },
        practicalWalkthrough: [
          'Open Incident Command Center (Module 05) and select INC-2026-0412 (AWS IAM Compromise).',
          'Examine the 8-stage lifecycle bar, Forensic Evidence Locker (with SHA-256 hashes), IOC list, and Investigation Timeline.',
          'Switch to the Response Approvals & Escalation tab to review pending containment actions awaiting SOC Lead authorization.',
          'Review the Client Comms & Handoff Package tab and Post-Incident Review tab.',
        ],
        commonMistakes: [
          'Re-imaging a compromised host before collecting process tree, volatile artifacts, or CloudTrail logs—destroying root cause evidence.',
          'Executing destructive containment (e.g., terminating a production payment server) without stakeholder impact check or documented approval.',
          'Skipping Post-Incident Reviews after containment, causing the exact same root cause to recur 60 days later.',
        ],
        socLeadDecisionPerspective:
          'Always separate Command from Execution in a P1 war room: assign one technical lead to forensics/containment, one analyst to timeline/IOCs, while YOU control escalation cadence, approval gates, SLA timers, and 60-minute executive client updates.',
        interviewQuestions: [
          {
            question: 'Walk me through how you command a P1 incident in the first 30 minutes as SOC Lead.',
            whatIsTested: 'Structured Incident Command composure, parallel task delegation, and executive communication.',
            modelAnswer:
              'Minute 0–5: Validate P1 scope and declare Incident Commander ownership, open a dedicated war room bridge and Jira incident ticket. Minute 5–15: Delegate technical scoping/evidence capture to L3/IR, verify no lateral spread across SIEM/EDR/CloudTrail, and evaluate immediate containment trade-offs. Minute 15–25: Approve containment controls (e.g., host isolation or IAM key revocation) with documented risk check. Minute 25–30: Issue the first concise executive advisory to the Client CISO stating confirmed facts, containment status, business impact, and exact time of the next update.',
          },
        ],
        assessmentQuestions: [
          {
            id: 'q-03-1-a',
            question: 'During a P1 investigation, why must forensic evidence (logs, hashes, process trees) be preserved BEFORE full eradication/re-imaging?',
            options: [
              'To delay containment indefinitely',
              'Because re-imaging destroys volatile artifacts needed to determine initial entry vector, blast radius, and regulatory disclosure scope',
              'Only to increase ticket length',
              'Evidence preservation is optional if antivirus ran',
            ],
            correctIndex: 1,
            explanation:
              'Without preserved forensic evidence, the organization cannot determine root cause, prove whether customer PII was accessed for regulatory reporting, or close the initial entry vector.',
          },
        ],
        practicalExercise: {
          title: 'Command P1 Ransomware Precursor Incident INC-2026-0413',
          instructions:
            'Open Incident Command Center (Module 05), select INC-2026-0413 (WKSTN-FIN-0942), review its IOCs and pending response actions, approve simulated EDR host isolation, and log an executive CISO advisory.',
          linkedRoute: '/incidents',
          linkedModuleName: 'Incident Command Center (Module 05)',
          linkedRecordHint: 'Incident INC-2026-0413 (Ransomware Precursor)',
          expectedDeliverable: 'Approved simulated host isolation + client advisory recorded on INC-2026-0413.',
        },
        keyTakeaways: [
          'Separate Incident Command (SOC Lead) from hands-on forensic execution (L3/IR).',
          'Preserve hashed evidence before eradication and never skip Post-Incident Reviews.',
          'Communicate facts, actions, impact, and next update time—never speculate to executives.',
        ],
      },
      {
        id: 'c-03-2',
        moduleId: 'mod-03',
        title: 'Investigating Core Enterprise Threat Scenarios (Ransomware, Phishing, PowerShell, Exfiltration & Cloud IAM)',
        learningObjective:
          'Recognize key forensic indicators, immediate containment priorities, and escalation triggers across the 7 core SOC threat scenarios: Ransomware, Phishing, Credential Compromise, Privilege Escalation, Data Exfiltration, Suspicious PowerShell, and Unauthorized AWS Access.',
        whyItMattersToSocLead:
          'Every threat category has a different "point of no return." Ransomware can encrypt mapped shares in 8 minutes; OAuth phishing silently reads executive mail for weeks; S3 exfiltration triggers 72-hour regulatory disclosure clocks. An SOC Lead must immediately recognize which playbook, evidence set, and stakeholder bridge each scenario demands.',
        realWorldExample:
          'SOC LEAD OS simulates four live concurrent scenarios: INC-2026-0412 (Unauthorized AWS IAM Admin Escalation), INC-2026-0413 (Ransomware vssadmin Precursor), INC-2026-0414 (Encoded PowerShell LSASS Dump), and INC-2026-0415 (4.8 GB S3 Financial Ledger Exfiltration via Netskope DLP). Each demands distinct evidence and containment choreography.',
        dailyLifeAnalogy:
          'Just as pilots memorize distinct emergency checklists for engine fire vs cabin depressurization vs hydraulic failure—because the wrong reaction makes a crisis worse—SOC Leads master distinct scenario playbooks so the first 5 minutes are automatic and decisive.',
        diagramType: 'ESCALATION_FLOWCHART',
        diagramCaption: 'Scenario-Driven Containment, Escalation & Legal/Client Notification Matrix',
        technicalExplanation:
          'Operational Playbook Essence Across All 7 Enterprise Scenarios:\n1. Ransomware (e.g., INC-2026-0413): Look for vssadmin/wbadmin/bcdedit shadow deletion, rapid file entropy spikes, SMB lateral sweeps. Priority #1: Immediate EDR host isolation + C2 block + AD krbtgt/service account check + backup immutability verification.\n2. Phishing & OAuth Consent (e.g., INC-2026-0409): Inspect SPF/DKIM/DMARC headers, proxy click logs, mailbox forwarding rules, and enterprise OAuth app grants. Purge across ALL recipients, revoke sessions/OAuth tokens.\n3. Credential Compromise / Impossible Travel (e.g., SL-90433): Look for MFA push fatigue, residential proxy ASNs, anomalous geo velocity. Verify out-of-band with user, revoke all IdP/VPN tokens, force password + phishing-resistant MFA reset.\n4. Privilege Escalation (e.g., INC-2026-0412): Look for AWS AttachUserPolicy/PutRolePolicy, Windows token manipulation, or AD Domain Admin group additions. Quarantine identity and audit all downstream API calls.\n5. Data Exfiltration (e.g., INC-2026-0415): Correlate Netskope DLP volume spikes with AWS S3 GetObject / CloudTrail / endpoint zip staging. Block egress immediately, capture exact object manifest, and engage Legal/CISO for regulatory notification clock.\n6. Suspicious PowerShell (e.g., INC-2026-0414): Decode Event ID 4104 Base64 payloads offline, check for comsvcs.dll MiniDump / LSASS access (T1003.001), WMI/Scheduled Task persistence, and outbound cradles.\n7. Unauthorized AWS Access (e.g., SL-90435 Root Login / INC-2026-0412): Check CloudTrail ConsoleLogin MFAUsed, CreateAccessKey, GetSecretValue, and IAM trust policies; revoke keys and rotate Secrets Manager values.',
        toolDemonstration: {
          toolName: 'SOC LEAD OS · Runbook Automation Center (Module 10)',
          scenario: 'Executing standardized 10-section enterprise runbooks across all 7 threat scenarios.',
          commandOrQuery: 'GET /api/runbooks  ->  RB-AWS-001, RB-AUTH-002, RB-EDR-003, RB-MAIL-004, RB-WIN-005, RB-DLP-006, RB-CLD-007, RB-VLN-008, RB-VPN-009',
          outputInterpretation:
            'Every runbook standardizes Trigger, Validation, Evidence, Investigation, Decision Criteria, Approved Response Actions, Escalation, Communication Template, and Closure Requirements.',
        },
        practicalWalkthrough: [
          'Open Runbook Automation Center (Module 10) and compare RB-EDR-003 (Malware/Ransomware) with RB-DLP-006 (Data Exfiltration).',
          'Notice how RB-DLP-006 mandates immediate Legal/Privacy notification alongside technical Netskope egress blocking.',
          'Inspect INC-2026-0414 (Encoded PowerShell) and INC-2026-0415 (Data Exfiltration) in Incident Command Center to compare IOCs and response actions.',
        ],
        commonMistakes: [
          'Handling an S3 data exfiltration incident purely as an IT ticket without engaging Legal Counsel and Client CISO early.',
          'Deleting a phishing email from only the reporting user’s inbox instead of hunting and purging all recipients across the tenant.',
          'Decoding suspicious PowerShell commands by accidentally executing them on an analyst workstation instead of offline Base64 decoding.',
        ],
        socLeadDecisionPerspective:
          'Under high pressure, rely on runbook decision criteria and checklists rather than memory. Ensure every high-impact containment action passes an explicit approval gate and updates the incident timeline.',
        interviewQuestions: [
          {
            question: 'You have a confirmed 4.8 GB upload of financial settlement records to Mega.nz from a production S3 bucket. What are your exact priorities as SOC Lead?',
            whatIsTested: 'Multi-tool correlation (Netskope + CloudTrail), containment speed, and regulatory/executive awareness.',
            modelAnswer:
              '1) Immediately block the destination egress in Netskope and revoke S3 presigned URLs / service credentials (with approval). 2) Correlate CloudTrail GetObject logs with Netskope file metadata to scope exact records exposed. 3) Preserve immutable evidence hashes. 4) Notify Client CISO and Legal Counsel immediately because regulated financial/PII egress may start statutory breach notification clocks (e.g., 72h GDPR/NYDFS).',
          },
        ],
        assessmentQuestions: [
          {
            id: 'q-03-2-a',
            question: 'In a suspicious PowerShell alert (Event ID 4104) accessing lsass.exe via comsvcs.dll, what is the adversary primarily attempting?',
            options: [
              'Updating Windows Defender definitions',
              'Dumping credentials/hashes from LSASS process memory (MITRE T1003.001)',
              'Compressing S3 bucket archives',
              'Rotating AWS KMS keys',
            ],
            correctIndex: 1,
            explanation:
              'Using comsvcs.dll MiniDump against lsass.exe is a well-known living-off-the-land credential dumping technique requiring credential resets and lateral-movement hunting.',
          },
        ],
        practicalExercise: {
          title: 'Review & Execute a Scenario Runbook in Module 10',
          instructions:
            'Open Runbook Automation Center (Module 10), inspect RB-DLP-006 (Data Exfiltration) and RB-EDR-003 (Malware Detection), and review the approval queue.',
          linkedRoute: '/runbooks',
          linkedModuleName: 'Runbook Automation Center (Module 10)',
          linkedRecordHint: 'Pending runbook execution rbx-2 (Malware Detection on inc-102)',
          expectedDeliverable: 'Reviewed 10-section runbook structure and approval gate workflow.',
        },
        keyTakeaways: [
          'Ransomware prioritizes immediate host isolation and backup protection.',
          'Data exfiltration requires parallel technical egress blocking AND immediate CISO/Legal scoping.',
          'Always hunt tenant-wide for IOCs after containing the first affected host or identity.',
        ],
      },
    ],
  },
  {
    id: 'mod-04',
    code: 'MODULE 04',
    subsectionSlug: 'cloud-security',
    title: 'AWS Security and Cloud Risk Management',
    levelNumber: 3,
    levelName: 'LEVEL 3 — INCIDENT AND CLOUD SECURITY LEADERSHIP',
    competencyDomain: 'TECHNICAL',
    estimatedMinutes: 115,
    summary:
      'Master AWS Global Infrastructure, IAM (Users, Roles, Policies, Federation, Access Keys, MFA), CloudTrail, CloudWatch, VPC/Security Groups/NACLs, EC2, S3, KMS, Config, GuardDuty, Security Hub, Shared Responsibility, and Wiz CSPM attack-path risk prioritization.',
    linkedOpsRoute: '/cloud',
    linkedOpsLabel: 'Open Cloud Security Command Center (Module 03)',
    socLeadExerciseSummary:
      'Review live AWS & Wiz CSPM findings in Module 03, trace toxic attack paths, prioritize findings by business criticality, and adjudicate an engineering risk exception request.',
    concepts: [
      {
        id: 'c-04-1',
        moduleId: 'mod-04',
        title: 'AWS Security Architecture: Shared Responsibility, IAM, VPC, S3, KMS & Native Security Services',
        learningObjective:
          'Explain the AWS Shared Responsibility Model, IAM least-privilege mechanics, VPC network boundaries, S3/KMS data controls, and how CloudTrail, GuardDuty, AWS Config, and Security Hub power cloud SOC detection.',
        whyItMattersToSocLead:
          'In cloud environments, identity IS the perimeter. A single leaked static IAM access key or wildcard S3 bucket policy can bypass every traditional firewall. An SOC Lead must speak fluent AWS architecture when directing L3 CloudTrail investigations and holding Cloud Infrastructure leaders accountable for remediation.',
        realWorldExample:
          'In Meridian’s AWS production account (4829-1102-8831), finding WIZ-7701 flagged IAM user aws-prod-iam-ci-deployer holding AdministratorAccess with an unrotated static key, while WIZ-7702 flagged public Principal "*" access on meridian-prod-ledger-exports-s3, and AWS-CT-409 flagged an attempted Root Console login without hardware MFA.',
        dailyLifeAnalogy:
          'The AWS Shared Responsibility Model is like leasing a vault inside a high-security bank: AWS secures the concrete walls, armed guards, and power (Security OF the Cloud), while YOU are responsible for who gets vault combinations (IAM), locking the safe door (S3 Public Access Block), keeping security cameras recording (CloudTrail), and encrypting the documents inside (KMS) — Security IN the Cloud.',
        diagramType: 'AWS_IAM_RELATIONS',
        diagramCaption: 'Interactive AWS IAM, STS Federation, VPC/S3/KMS & CloudTrail/GuardDuty Telemetry Architecture',
        technicalExplanation:
          'AWS Core Building Blocks for SOC Leads:\n• Global Infrastructure: Regions (isolated geographic clusters like us-east-1) contain multiple Availability Zones (AZs). IAM and Route53 are Global; EC2, VPC, S3 buckets, and GuardDuty operate regionally—always verify CloudTrail is configured as a Multi-Region Trail!\n• IAM & Identity Security:\n  - Root Account: Unrestricted superuser—lock with hardware FIDO2 MFA, zero access keys, monitor every ConsoleLogin as P1.\n  - IAM Users vs Roles: Avoid long-lived static Access Keys on IAM Users; use short-lived STS temporary credentials via IAM Roles and OIDC/SAML Identity Federation.\n  - Policies & Least Privilege: Explicit Deny ALWAYS overrides Allow (SCPs -> Permission Boundaries -> Resource Policies -> Identity Policies).\n• Network & Workload Controls:\n  - VPC isolates cloud subnets; Security Groups are stateful instance-level firewalls (never allow 0.0.0.0/0 on SSH/22 or RDP/3389); Network ACLs are stateless subnet-level filters.\n  - EC2 Metadata: Enforce IMDSv2 (HttpTokens=required) so SSRF vulnerabilities cannot steal IAM role tokens from 169.254.169.254.\n  - S3 & KMS: Enforce account-level S3 Block Public Access, disable ACLs, and encrypt sensitive buckets with KMS Customer Managed Keys (CMKs).\n• Native AWS Detection Stack:\n  - CloudTrail: Immutable audit ledger of every AWS API call (who, what, when, sourceIP, userAgent).\n  - CloudWatch: Operational metrics, log streams, and alarms.\n  - AWS Config: Continuous configuration drift tracking (e.g., SG opened to 0.0.0.0/0).\n  - GuardDuty: Managed threat detection analyzing CloudTrail, VPC Flow Logs, DNS, S3, and EKS.\n  - Security Hub: Central aggregation and CIS/PCI/AWS Foundational Security Best Practices compliance scoring.',
        toolDemonstration: {
          toolName: 'AWS CloudTrail & IAM Security Audit',
          scenario: 'Detecting static access key abuse, public S3 policies, and IMDSv1 exposure.',
          commandOrQuery:
            'aws cloudtrail lookup-events --lookup-attributes AttributeKey=Username,AttributeValue=aws-prod-iam-ci-deployer\naws s3api get-public-access-block --bucket meridian-prod-ledger-exports-s3\naws ec2 describe-instances --query "Reservations[].Instances[?MetadataOptions.HttpTokens!=\'required\'].InstanceId"',
          outputInterpretation:
            'Corroborates findings WIZ-7701 (wildcard IAM user), WIZ-7702 (disabled S3 public access block), and WIZ-7714 (EC2 IMDSv1 enabled on payment gateway).',
        },
        practicalWalkthrough: [
          'Explore the interactive AWS IAM & Cloud Security diagram above—click Root Account, IAM Roles/STS, CloudTrail, Security Groups, and S3/KMS nodes.',
          'Open Cloud Security Command Center (Module 03) and inspect the 9-component AWS Monitored Surface strip.',
          'Click WIZ-7702 (Public S3 Bucket) and AWS-CT-409 (Root Login Attempt) to inspect recommended cloud remediations and deadlines.',
        ],
        commonMistakes: [
          'Assuming AWS secures your S3 buckets or patches your EC2 OS—misunderstanding the Shared Responsibility boundary.',
          'Monitoring only us-east-1 CloudTrail logs while attackers spin up crypto-mining or IAM persistence in ap-southeast-1.',
          'Leaving IMDSv1 enabled on internet-facing EC2 workloads, turning a simple web SSRF bug into full IAM role theft.',
        ],
        socLeadDecisionPerspective:
          'Preventative guardrails beat endless alerts. Push Cloud Platform Engineering to deploy AWS Organizations Service Control Policies (SCPs) blocking root actions, public S3 policies, and IMDSv1—eliminating entire classes of P1 incidents permanently.',
        interviewQuestions: [
          {
            question: 'How does an SSRF vulnerability on an EC2 instance lead to full AWS account compromise, and how do you stop it?',
            whatIsTested: 'Deep cloud attack mechanics connecting AppSec, EC2 IMDS, and IAM least privilege.',
            modelAnswer:
              'If IMDSv1 is enabled, an attacker exploiting SSRF requests http://169.254.169.254/latest/meta-data/iam/security-credentials/<role> via a simple GET call and extracts temporary IAM role credentials. If that EC2 role is over-privileged, the attacker pivots into S3, Secrets Manager, or IAM. We stop it with defense-in-depth: enforce IMDSv2 (requiring PUT session token header), apply strict least-privilege IAM roles, and detect anomalous role usage from external IPs via GuardDuty/CloudTrail.',
          },
        ],
        assessmentQuestions: [
          {
            id: 'q-04-1-a',
            question: 'In AWS IAM policy evaluation logic, what happens when an identity policy Allows s3:GetObject, but an AWS Organizations SCP Explicitly Denies s3:GetObject?',
            options: [
              'The Allow wins because identity policies are closer to the user.',
              'The Explicit Deny ALWAYS wins across all AWS policy layers.',
              'AWS prompts the user for MFA to resolve the conflict.',
              'The request succeeds if the bucket is encrypted with KMS.',
            ],
            correctIndex: 1,
            explanation:
              'AWS IAM follows Default Deny -> Explicit Allow -> Explicit Deny Always Wins. This makes SCPs and quarantine DenyAll policies rock-solid containment controls.',
          },
        ],
        practicalExercise: {
          title: 'Prioritize AWS & Wiz Critical Findings in Module 03',
          instructions:
            'Open Cloud Security Command Center (Module 03), review WIZ-7702 (Public S3 Bucket) and WIZ-7705 (SSH 0.0.0.0/0 Security Group), assign SOC reviewers, and inspect exception request WIZ-7711.',
          linkedRoute: '/cloud',
          linkedModuleName: 'Cloud Security Command Center (Module 03)',
          linkedRecordHint: 'Findings WIZ-7701, WIZ-7702, WIZ-7711',
          expectedDeliverable: 'Reviewed cloud posture score, owner assignments, and exception workflow.',
        },
        keyTakeaways: [
          'Identity is the modern cloud perimeter: eliminate static IAM keys in favor of OIDC/STS Roles.',
          'Always enforce Multi-Region CloudTrail, hardware Root MFA, S3 Block Public Access, and IMDSv2.',
          'Explicit Deny always overrides Allow—use SCPs for preventative guardrails.',
        ],
      },
      {
        id: 'c-04-2',
        moduleId: 'mod-04',
        title: 'Wiz CSPM, Cloud Workload Protection, Toxic Attack Paths & Risk Exception Governance',
        learningObjective:
          'Use Wiz CSPM attack-path context (Exposure + Vulnerability + Identity + Sensitive Data) to separate toxic cloud risks from low-impact misconfigurations and govern time-bound security exceptions.',
        whyItMattersToSocLead:
          'Traditional CSPM tools dump 15,000 flat "misconfiguration" alerts onto engineering teams, who promptly ignore all of them. Wiz revolutionizes cloud risk by graphing Toxic Combinations (Attack Paths). As SOC Lead, presenting 4 verified toxic attack paths with business context earns immediate engineering action and CISO trust.',
        realWorldExample:
          'Wiz flagged finding WIZ-7714 (EC2 Payment Gateway with Internet Exposure + OpenSSL CVE + IMDSv1) paired with WIZ-7701 (CI/CD IAM admin path). Meanwhile, WIZ-7711 (Cross-Account Role missing ExternalId) had a legitimate 14-day vendor upgrade constraint—requiring the SOC Lead to govern a documented, time-bound exception with compensating CloudTrail monitoring rather than an indefinite ignore.',
        dailyLifeAnalogy:
          'A flat list of building flaws tells you "500 doors need paint and 1 basement door is unlocked." An Attack Path Graph highlights the ONE deadly combination: "Unlocked basement door + broken camera + unlocked staircase straight to the cash vault." You fix that toxic chain today, not the peeling paint.',
        diagramType: 'CLOUD_ATTACK_PATH',
        diagramCaption: 'Interactive Wiz Cloud Attack Path: Internet Exposure → Vulnerable Workload → IMDS/IAM Pivot → Sensitive Data',
        technicalExplanation:
          'Wiz Platform Capabilities for SOC Operations:\n• Agentless CSPM & CWPP: Scans cloud APIs and disk snapshots without impacting production workload CPU, detecting OS/package CVEs, secrets on disk, malware, and misconfigurations.\n• Toxic Combinations & Attack Paths: Connects graph edges across (1) Effective Network Exposure (Internet-facing ALB/SG), (2) Exploitable Workload Vulnerability or Cleartext Secret, (3) Effective IAM Permissions (Admin/SecretsRead), and (4) Data Sensitivity (PII/Financial S3/RDS).\n• Business Context Prioritization: Combines risk score (0–100), asset owner, production vs staging tag, and blast radius to set realistic remediation deadlines.\n• Exception Approval Governance: Engineering occasionally cannot remediate immediately without breaking revenue systems. A mature SOC Lead NEVER grants permanent exceptions—every exception requires: (a) written business justification, (b) compensating detection/control, (c) explicit SOC Lead/CISO sign-off, (d) strict expiration date (e.g., 14–30 days), and (e) immutable audit logging.',
        toolDemonstration: {
          toolName: 'SOC LEAD OS · Cloud Security Exception Workflow',
          scenario: 'Reviewing and adjudicating time-bound exception WIZ-7711 with audit logging.',
          commandOrQuery: 'POST /api/cloud/findings/cld-5/exception-decision  { approve: true, note: "14-day compensating CloudTrail alert active" }',
          outputInterpretation:
            'Transitions WIZ-7711 to EXCEPTION_APPROVED with automatic 14-day expiry timestamp and immutable audit entry, keeping Cloud Posture Score transparent.',
        },
        practicalWalkthrough: [
          'Interact with the Cloud Attack Path diagram above to trace each hop from public ingress to production ledger compromise.',
          'Open Cloud Security Command Center (Module 03), select WIZ-7711 (Cross-Account Role), review the vendor justification, and test approving or rejecting the exception.',
          'Observe how resolving or approving exceptions dynamically updates the Cloud Security Posture Score across Module 01 and Module 03.',
        ],
        commonMistakes: [
          'Sending raw 1,000-row CSPM CSV dumps to infrastructure teams without filtering for production exposure and attack-path reachability.',
          'Granting open-ended risk exceptions with no expiration date or compensating SIEM monitoring rule.',
        ],
        socLeadDecisionPerspective:
          'Lead with business risk, not compliance jargon. Tell the VP of Infrastructure: "Fixing these 3 attack paths cuts our production cloud takeover risk by 80% before Friday’s release"—you will get immediate engineering priority.',
        interviewQuestions: [
          {
            question: 'Engineering pushes back on remediating a High Wiz finding before a major product launch. How do you handle it as SOC Lead?',
            whatIsTested: 'Risk-based pragmatism, compensating controls, and structured exception governance.',
            modelAnswer:
              'First, I validate the actual attack path—is it internet-exposed with a toxic IAM path to production data, or mitigated by private subnets? If it represents imminent P1 takeover risk, I escalate to the CISO to hold launch or apply an immediate guardrail (WAF/SG/SCP). If risk can be temporarily bounded, I put it through a formal time-bound exception workflow (e.g., 14 days) with a mandatory compensating Sumo Logic detection rule and CISO/asset-owner sign-off.',
          },
        ],
        assessmentQuestions: [
          {
            id: 'q-04-2-a',
            question: 'Which four elements combine in Wiz to form a Critical "Toxic Combination" Attack Path?',
            options: [
              'Dark theme, fast Wi-Fi, Slack alerts, and Jira labels',
              'External/Internet Exposure + Exploitable Vulnerability/Secret + Excessive IAM Permissions + Sensitive Data/Crown-Jewel Asset',
              'Only missing AWS resource tags',
              'Only outdated S3 bucket naming conventions',
            ],
            correctIndex: 1,
            explanation:
              'Attack paths intersect exposure, exploitability, identity blast radius, and business data sensitivity to spotlight the true critical risks.',
          },
        ],
        practicalExercise: {
          title: 'Adjudicate Cloud Exception Request WIZ-7711',
          instructions:
            'In Cloud Security Command Center (Module 03), inspect WIZ-7711, document compensating CloudTrail AssumeRole monitoring, and approve or reject the 14-day exception.',
          linkedRoute: '/cloud',
          linkedModuleName: 'Cloud Security Command Center (Module 03)',
          linkedRecordHint: 'Finding WIZ-7711 (role-partner-analytics-cross-acct)',
          expectedDeliverable: 'Audited exception decision logged in Cloud Security and Audit Trail.',
        },
        keyTakeaways: [
          'Prioritize cloud findings by Attack Path reachability and business criticality—not flat finding counts.',
          'Every exception must have documented justification, compensating controls, an expiration date, and audit sign-off.',
        ],
      },
    ],
  },
  {
    id: 'mod-05',
    code: 'MODULE 05',
    subsectionSlug: 'vulnerability-mgmt',
    title: 'Vulnerability Management',
    levelNumber: 3,
    levelName: 'LEVEL 3 — INCIDENT AND CLOUD SECURITY LEADERSHIP',
    competencyDomain: 'TECHNICAL',
    estimatedMinutes: 100,
    summary:
      'Master the full vulnerability lifecycle (CVE, CVSS, CWE, EPSS, KEV, risk-based prioritization, SLAs, risk acceptance, verification) across Rapid7 InsightVM, SAST, DAST, and GitHub Advanced Security (GHAS).',
    linkedOpsRoute: '/vulnerabilities',
    linkedOpsLabel: 'Open Vulnerability Management (Module 04)',
    socLeadExerciseSummary:
      'Conduct an engineering remediation review on overdue P1 CVE-2025-21904, log follow-up accountability, validate a fixed DAST SSRF finding (VULN-304), and close verified tickets.',
    concepts: [
      {
        id: 'c-05-1',
        moduleId: 'mod-05',
        title: 'Risk-Based Vulnerability Management (CVE / CVSS / CWE / EPSS) & Tool Ecosystem (Rapid7, SAST, DAST, GHAS)',
        learningObjective:
          'Prioritize vulnerabilities beyond raw CVSS using EPSS, CISA KEV exploitability, and asset criticality, and orchestrate remediation across Rapid7, SAST, DAST, and GitHub Advanced Security.',
        whyItMattersToSocLead:
          'Security teams drown when they chase every CVSS 7.5 equally. An SOC Lead must know why a CVSS 7.8 actively exploited vulnerability on a public API gateway outranks a CVSS 9.0 theoretical flaw on an air-gapped build box—and how to partner with Engineering so fixes are actually deployed AND verified via rescan.',
        realWorldExample:
          'In Module 04, VULN-301 (CVE-2025-21904, Rapid7, CVSS 9.8, EXPLOITED_IN_WILD on public Partner API Gateway) is 2 days overdue and requires emergency WAF virtual patching + engineering escalation. Meanwhile, VULN-304 (DAST SSRF -> IMDS) is marked FIXED by engineering and awaits SOC verification rescan before closure.',
        dailyLifeAnalogy:
          'CVSS measures how dangerous a disease is if you catch it; EPSS measures the probability an outbreak is actually circulating in your city right now; Asset Criticality measures whether the patient is a healthy athlete or an ICU heart patient. Smart doctors triage by ALL three.',
        diagramType: 'VULN_LIFECYCLE',
        diagramCaption: 'Interactive Vulnerability Lifecycle: Multi-Scanner Discovery → Risk Prioritization → Engineering Patch → Rescan Verification',
        technicalExplanation:
          'Vulnerability Standards & Scoring:\n• CVE (Common Vulnerabilities and Exposures): Unique public identifier for a specific flaw (e.g., CVE-2025-21904).\n• CWE (Common Weakness Enumeration): Root software weakness class (e.g., CWE-89 SQL Injection, CWE-287 Auth Bypass) — used to fix systemic engineering patterns.\n• CVSS (0.0–10.0): Technical severity score (Attack Vector, Complexity, Privileges Required, CIA Impact).\n• EPSS (Exploit Prediction Scoring System, 0–100%): Data-driven probability that a CVE will be exploited in the wild in the next 30 days. Paired with CISA KEV (Known Exploited Vulnerabilities), EPSS cuts patch noise by >70%.\n\nEnterprise Scanner Ecosystem:\n1. Rapid7 InsightVM: Infrastructure, OS, container, and network asset discovery + authenticated vulnerability scanning + risk scoring + remediation projects.\n2. SAST (Static Application Security Testing): White-box analysis of source code in CI/CD catching SQL injection (CWE-89), hardcoded secrets, and unsafe deserialization before deployment.\n3. DAST (Dynamic Application Security Testing): Black-box runtime probing of live staging/prod web apps and APIs catching OWASP Top 10 flaws (auth bypass, SSRF, XSS, broken access control).\n4. GitHub Advanced Security (GHAS): Developer-native Code Scanning (CodeQL), Secret Scanning (with push protection), Dependabot dependency alerts, and Security Advisories.\n\nWorkflow Governance:\nDETECTED → VALIDATED → ASSIGNED → IN_PROGRESS → FIXED → VERIFIED → CLOSED.\nNever allow Engineering to mark a ticket CLOSED directly—Engineering marks FIXED; SOC verifies via rescan before VERIFIED → CLOSED.',
        toolDemonstration: {
          toolName: 'SOC LEAD OS · Vulnerability Management (Module 04)',
          scenario: 'Filtering overdue P1 vulnerabilities, logging engineering follow-ups, and verifying fixes.',
          commandOrQuery: 'GET /api/vulnerabilities?overdueOnly=true  ->  PATCH /api/vulnerabilities/vln-4 { status: "VERIFIED", verificationStatus: "VERIFIED_FIXED" }',
          outputInterpretation:
            'Verifying VULN-304 automatically transitions verification_status to VERIFIED_FIXED, logs an audit entry, and decrements Vulnerabilities Awaiting Remediation on the Executive Dashboard.',
        },
        practicalWalkthrough: [
          'Click through each stage of the Vulnerability Lifecycle diagram above.',
          'Open Vulnerability Management (Module 04) and toggle "Overdue Only" to isolate overdue P1/P2 vulnerabilities (VULN-301 and VULN-303).',
          'Select VULN-301 (CVE-2025-21904) and log an engineering follow-up note requesting hotfix deployment confirmation.',
          'Select VULN-304 (currently FIXED / RETEST_REQUESTED) and click Verify Fix after reviewing remediation details.',
        ],
        commonMistakes: [
          'Allowing developers to self-close vulnerability tickets without independent scanner verification.',
          'Prioritizing strictly by CVSS score without considering internet exposure, EPSS, or active exploitation.',
          'Ignoring SAST/GHAS secret scanning findings—leaked AWS keys in GitHub repos are exploited by automated bots within 3 minutes.',
        ],
        socLeadDecisionPerspective:
          'Partner with Engineering Leaders through transparent SLA dashboards and virtual-patching bridges. When a P1 CVE cannot be patched immediately, deploy a compensating WAF rule, document the temporary control, and track daily burn-down until verified clean.',
        interviewQuestions: [
          {
            question: 'You have 50 Critical/High CVEs discovered by Rapid7 and GHAS, but Engineering can only patch 5 this sprint. How do you decide which 5 go first?',
            whatIsTested: 'Risk-based vulnerability prioritization under real engineering constraints.',
            modelAnswer:
              'I rank by a four-factor risk formula: (1) Active exploitation (CISA KEV / high EPSS > 0.7), (2) Internet/external exposure on public gateways, (3) Asset business criticality (production payments/auth vs internal dev), and (4) Absence of compensating controls (like WAF blocking). Any leaked production secret in GHAS or actively exploited public auth bypass goes #1 immediately.',
          },
        ],
        assessmentQuestions: [
          {
            id: 'q-05-1-a',
            question: 'Which two vulnerabilities should ALWAYS jump to the top of an SOC Lead’s emergency remediation queue?',
            options: [
              'Low-CVSS internal documentation typos',
              'Hardcoded production AWS secrets in GitHub (GHAS) and actively exploited (KEV/high-EPSS) auth bypass on a public production API',
              'Deprecated CSS warnings on an offline test page',
              'Medium vulnerabilities with no known exploit on an air-gapped server',
            ],
            correctIndex: 1,
            explanation:
              'Exposed cloud credentials and actively exploited public authentication bypasses carry immediate breach probability and maximum business impact.',
          },
          {
            id: 'q-05-1-b',
            question: 'Why must SOC/Security verify remediation (FIXED → VERIFIED → CLOSED) rather than letting Engineering close tickets directly?',
            options: [
              'To slow down Agile sprints',
              'To independently confirm via Rapid7/SAST/DAST rescan that the patch actually deployed to production and eliminated the vulnerability',
              'Because Jira does not support the FIXED status',
              'Only to inflate SOC ticket metrics',
            ],
            correctIndex: 1,
            explanation:
              'Code fixes often stall in staging, get reverted in rollbacks, or only partially mitigate the CWE. Independent rescan verification provides auditable proof of risk closure.',
          },
        ],
        practicalExercise: {
          title: 'Follow Up Overdue CVE-2025-21904 & Verify Fixed SSRF VULN-304',
          instructions:
            'Open Vulnerability Management (Module 04), log an engineering follow-up note on overdue VULN-301, and verify fixed finding VULN-304.',
          linkedRoute: '/vulnerabilities',
          linkedModuleName: 'Vulnerability Management (Module 04)',
          linkedRecordHint: 'VULN-301 (Overdue P1 Rapid7) & VULN-304 (Fixed DAST SSRF)',
          expectedDeliverable: 'Logged follow-up note on VULN-301 and verified closure on VULN-304.',
        },
        keyTakeaways: [
          'Combine CVSS + EPSS/KEV + Internet Exposure + Asset Criticality for true risk-based prioritization.',
          'Rapid7 covers infra/hosts; SAST/GHAS cover code & secrets; DAST covers live runtime web/API behavior.',
          'Enforce independent verification (FIXED → VERIFIED → CLOSED) on every high-risk vulnerability.',
        ],
      },
    ],
  },
];
