import type { InterviewQuestion } from './types.js';

export const INTERVIEW_QUESTIONS: InterviewQuestion[] = [
  // TECHNICAL
  {
    id: 'iq-tech-1',
    category: 'TECHNICAL',
    difficulty: 'LEAD',
    question: 'An AWS CloudTrail alert shows AttachUserPolicy (AdministratorAccess) followed 40 seconds later by CreateAccessKey on a CI/CD service account from a foreign IP. Walk through your exact technical investigation and containment sequence.',
    whatInterviewerTests: 'Deep AWS IAM & CloudTrail forensic fluency, order of containment vs evidence preservation, and persistence hunting.',
    modelAnswer:
      'First, verify source IP ASN/geo and confirm against approved CI/CD IP ranges and change tickets. Immediately query CloudTrail for all API calls by that principal over the past 24–72 hours (especially GetSecretValue, AssumeRole, PutBucketPolicy, CreateUser, Lambda updates). Preserve raw CloudTrail JSON with hashes. Execute containment: revoke the newly minted access key and compromised original key, attach an explicit DenyAll quarantine policy (which overrides all Allows), and invalidate active STS sessions. In eradication, rotate every secret/DB credential the principal could have read, and migrate the CI/CD pipeline from static keys to short-lived OIDC IAM Roles.',
    realWorldExample: 'Directly modeled by live Incident INC-2026-0412 and alerts SL-90411 / SL-90412 in SOC LEAD OS.',
    followUpQuestions: [
      'Why does attaching an explicit DenyAll inline policy work even if AdministratorAccess is still attached?',
      'What if the attacker already called sts:AssumeRole into a secondary AWS account before you revoked the IAM user key?',
    ],
    commonIncorrectAnswers: [
      'Deleting the IAM user immediately without preserving CloudTrail evidence or checking STS sessions and accessed secrets.',
      'Only emailing the DevOps engineer to ask if it was them while leaving the rogue admin key active for hours.',
    ],
    practicalDemoRoute: '/incidents',
    practicalDemoLabel: 'Demonstrate on INC-2026-0412',
    evaluationKeywords: ['cloudtrail', 'revoke', 'deny', 'sts', 'secrets', 'oidc', 'evidence', 'persistence'],
  },
  {
    id: 'iq-tech-2',
    category: 'TECHNICAL',
    difficulty: 'SENIOR',
    question: 'Explain the difference between CVE, CVSS, CWE, and EPSS, and how you combine them to prioritize a 500-vulnerability backlog.',
    whatInterviewerTests: 'Modern risk-based vulnerability management maturity beyond blind CVSS sorting.',
    modelAnswer:
      'CVE uniquely identifies a specific published flaw; CWE classifies the underlying software weakness pattern (e.g., CWE-89 SQLi) to guide systemic engineering fixes; CVSS scores technical severity (0–10); EPSS estimates the 30-day probability of real-world exploitation (0–100%). To prioritize 500 findings, I intersect CISA KEV / high EPSS + External Internet Exposure + Production Asset Criticality + Absence of Compensating Controls (like WAF). That immediately isolates the top 5–10 true breach-risk vulnerabilities.',
    realWorldExample: 'VULN-301 (CVE-2025-21904, CVSS 9.8, EXPLOITED_IN_WILD on public Partner API Gateway) outranks internal medium/high CVEs in Module 04.',
    followUpQuestions: [
      'When would a CVSS 7.5 vulnerability outrank a CVSS 9.8 vulnerability?',
      'How do you verify a vulnerability is actually remediated rather than relying on a developer closing the Jira ticket?',
    ],
    commonIncorrectAnswers: [
      'Sorting strictly by CVSS descending regardless of whether the host is internet-facing or actively exploited.',
      'Confusing CWE (weakness category) with CVE (specific instance).',
    ],
    practicalDemoRoute: '/vulnerabilities',
    practicalDemoLabel: 'Demonstrate in Module 04',
    evaluationKeywords: ['cve', 'cwe', 'cvss', 'epss', 'kev', 'exposure', 'criticality', 'verify'],
  },
  {
    id: 'iq-tech-3',
    category: 'TECHNICAL',
    difficulty: 'LEAD',
    question: 'How does an SSRF vulnerability on an internet-facing EC2 workload escalate to full AWS account takeover, and what controls break that chain?',
    whatInterviewerTests: 'Cloud attack-path fluency combining AppSec (DAST/SSRF), EC2 metadata, and IAM least privilege.',
    modelAnswer:
      'With IMDSv1 enabled, an attacker exploiting SSRF makes a plain HTTP GET request to 169.254.169.254/latest/meta-data/iam/security-credentials/<role>, stealing temporary IAM role credentials. From their own laptop they then use those credentials against AWS APIs. We break the chain at three layers: (1) Enforce IMDSv2 (HttpTokens=required, requiring a PUT session token header that simple GET SSRF cannot forge), (2) Scope the EC2 IAM role to strict least privilege, and (3) Monitor GuardDuty UnauthorizedAccess:IAMUser/InstanceCredentialExfiltration.OutsideAWS.',
    realWorldExample: 'Correlated across DAST finding VULN-304 (SSRF -> IMDS) and Wiz finding WIZ-7714 (IMDSv1 enabled on ec2-prod-payment-gateway-04).',
    followUpQuestions: [
      'How can you enforce IMDSv2 across all new EC2 launches across 18 AWS accounts?',
    ],
    commonIncorrectAnswers: [
      'Claiming a Security Group blocks access to 169.254.169.254 (IMDS is link-local on the host hypervisor, not blocked by Security Groups).',
    ],
    practicalDemoRoute: '/cloud',
    practicalDemoLabel: 'Demonstrate on WIZ-7714',
    evaluationKeywords: ['imdsv2', '169.254.169.254', 'ssrf', 'iam', 'least privilege', 'guardduty', 'httptokens'],
  },
  // SCENARIO-BASED
  {
    id: 'iq-scen-1',
    category: 'SCENARIO_BASED',
    difficulty: 'LEAD',
    question: 'At 08:45 EST during India-to-US handover, three things happen at once: a ransomware vssadmin alert fires on a Finance PC, an unscheduled Rapid7 scan floods 400 port-sweep alerts, and the CISO calls asking about yesterday’s SLA report. Walk through your exact actions over the next 20 minutes.',
    whatInterviewerTests: 'Ruthless operational prioritization, delegation under pressure, and executive composure.',
    modelAnswer:
      'Minute 0–3: Declare the ransomware alert (vssadmin shadow deletion) as P1 priority #1—assign L3/IR Lead immediately to verify process tree and prepare EDR host isolation. Minute 3–5: Delegate the Rapid7 alert flood to an L2/L3 engineer to validate the scan source IP/change ticket and apply a scoped temporary suppression so the SIEM queue stays legible for real P1 alerts. Minute 5–10: Approve host isolation + C2 block once validated and confirm no SMB lateral spread. Minute 10–15: Call the CISO back concisely—brief them on the active P1 containment first (demonstrating proactive command), and commit to sending the full SLA report walkthrough at 11:00 EST once P1 containment stabilizes.',
    realWorldExample: 'Mirrors active SOC LEAD OS queue with INC-2026-0413 (vssadmin) + SL-90401 (Rapid7 scanner noise).',
    followUpQuestions: [
      'What if the CISO insists on walking through the SLA report right this second?',
      'How do you ensure L1 doesn’t miss a second real P1 hidden inside the 400 Rapid7 alerts?',
    ],
    commonIncorrectAnswers: [
      'Spending 20 minutes on the phone about yesterday’s SLA report while ransomware spreads across Finance shares.',
      'Disabling SIEM alerting globally to stop the Rapid7 flood.',
    ],
    practicalDemoRoute: '/my-shift',
    practicalDemoLabel: 'Practice in MY SOC SHIFT',
    evaluationKeywords: ['p1', 'ransomware', 'isolate', 'delegate', 'suppress', 'ciso', 'prioritize', 'blast radius'],
  },
  {
    id: 'iq-scen-2',
    category: 'SCENARIO_BASED',
    difficulty: 'LEAD',
    question: 'Netskope DLP detects a 4.8 GB encrypted upload from a production data pipeline to a personal Mega.nz account. The pipeline owner claims it is "just testing." How do you investigate and govern this?',
    whatInterviewerTests: 'Skeptical verification, multi-source correlation, and legal/regulatory escalation.',
    modelAnswer:
      'Never accept verbal "just testing" assurances when 4.8 GB of production data exits to an unsanctioned personal cloud service. Immediately enforce a Netskope egress block on Mega.nz, revoke temporary S3 presigned URLs/credentials, and correlate CloudTrail S3 GetObject logs to verify exactly which buckets and files were read. Check DLP content inspection hashes for PII/financial ledgers. Preserve forensic evidence and notify Client CISO and Legal Counsel promptly if regulated data left corporate control—while documenting policy violations formally.',
    realWorldExample: 'Directly reflected in live Incident INC-2026-0415 and Alert SL-90428.',
    followUpQuestions: [
      'Why is engaging Legal Counsel early critical in a confirmed data exfiltration incident?',
    ],
    commonIncorrectAnswers: [
      'Closing the incident because the employee said it was testing.',
      'Deleting the Netskope log entry after blocking.',
    ],
    practicalDemoRoute: '/incidents',
    practicalDemoLabel: 'Inspect INC-2026-0415',
    evaluationKeywords: ['netskope', 'block', 'cloudtrail', 's3', 'pii', 'legal', 'ciso', 'verify'],
  },
  // MANAGEMENT
  {
    id: 'iq-mgmt-1',
    category: 'MANAGEMENT',
    difficulty: 'LEAD',
    question: 'How do you manage, coach, and prevent burnout across a 24×7 India-based SOC team while leading from US business hours?',
    whatInterviewerTests: 'Offshore/onshore team leadership maturity, retention discipline, and objective workload governance.',
    modelAnswer:
      'First, establish clear shift pods with named India pod leads and mandatory 30-minute overlap windows with US operations. Second, track objective capacity metrics (active tickets vs max capacity, P1 concentration, night-shift rotation fairness) so top performers aren’t silently overloaded. Third, invest heavily in noise reduction—fixing the top 10 noisy SIEM rules reduces burnout more than any pep talk. Fourth, run structured weekly ticket QA and 1:1 coaching during EST/IST overlap using the SBI model, paired with clear L1→L2→L3 training milestones.',
    realWorldExample: 'Modeled in Module 06 (Team Management) tracking India Pods Alpha/Bravo/Night Watch, utilization bars, onboarding status, and coaching logs.',
    followUpQuestions: [
      'What KPIs tell you an analyst is burning out before they submit their resignation?',
    ],
    commonIncorrectAnswers: [
      'Only interacting with the offshore team when an SLA breaches.',
      'Measuring analyst success purely by maximum daily ticket closures.',
    ],
    practicalDemoRoute: '/team',
    practicalDemoLabel: 'Demonstrate in Module 06',
    evaluationKeywords: ['overlap', 'capacity', 'burnout', 'coaching', 'qa', 'noise', 'pod lead', 'onboarding'],
  },
  {
    id: 'iq-mgmt-2',
    category: 'MANAGEMENT',
    difficulty: 'LEAD',
    question: 'Your L1 analysts complain that L2 rejects their escalations rudely, while L2 complains L1 escalates unenriched garbage. How do you fix this permanently?',
    whatInterviewerTests: 'Conflict resolution, process engineering, and healthy team culture.',
    modelAnswer:
      'Treat it as a missing-contract problem, not a personality war. Hold a calm joint working session with L1 and L2 leads to define a crystal-clear 5-point Escalation Checklist (asset criticality, user identity, IP/ASN enrichment, correlated +/-30m events, specific hypothesis). Embed that checklist directly into alert escalation templates. Audit escalation quality weekly, coach both sides privately on respectful peer feedback, and measure Escalation Acceptance Rate % as a shared team metric.',
    realWorldExample: 'Tracked via Escalation Quality % in SOC Analytics (Module 12) and Coaching Feedback in Team Management (Module 06).',
    followUpQuestions: [
      'What target Escalation Quality % do you consider healthy in an enterprise SOC?',
    ],
    commonIncorrectAnswers: [
      'Telling L1 to stop escalating unless they are 100% certain (causes missed breaches!).',
    ],
    practicalDemoRoute: '/analytics',
    practicalDemoLabel: 'View Escalation Quality in Module 12',
    evaluationKeywords: ['checklist', 'enrichment', 'process', 'coaching', 'escalation quality', 'shared', 'private'],
  },
  // CLIENT-FACING
  {
    id: 'iq-cli-1',
    category: 'CLIENT_FACING',
    difficulty: 'LEAD',
    question: 'An angry Client VP of Engineering refuses to patch an overdue CVSS 9.8 vulnerability before Friday’s release and says "your SOC alerts are slowing down our roadmap." How do you handle the call?',
    whatInterviewerTests: 'Executive diplomacy, business-aligned persuasion, and risk governance firmness.',
    modelAnswer:
      'Stay calm and validate their business pressure—we share the same goal of safe revenue growth. Shift immediately from compliance language to concrete business risk: show that CVE-2025-21904 is actively exploited in the wild on their public Partner API Gateway, meaning an attacker can forge settlement tokens within hours of launch. Offer constructive partnership: deploy a compensating WAF virtual patch rule immediately if a 48-hour bridge is unavoidable, log a formal time-bound risk exception requiring CISO + VP Engineering co-sign, and schedule verified rescanning right after the patch window.',
    realWorldExample: 'Models VULN-301 (CVE-2025-21904) and WIZ-7711 exception governance in Modules 03, 04, and 09.',
    followUpQuestions: [
      'What if the VP still refuses both WAF mitigation and CISO sign-off?',
    ],
    commonIncorrectAnswers: [
      'Arguing emotionally or threatening them without proposing compensating controls.',
      'Quietly dropping the vulnerability off the report to avoid conflict.',
    ],
    practicalDemoRoute: '/client',
    practicalDemoLabel: 'Demonstrate in Module 09',
    evaluationKeywords: ['business risk', 'exploited', 'compensating', 'waf', 'exception', 'ciso', 'time-bound'],
  },
  {
    id: 'iq-cli-2',
    category: 'CLIENT_FACING',
    difficulty: 'PRINCIPAL',
    question: 'Walk me through how you run a Quarterly Business Review (QBR) for a FinTech CISO using operational SOC data.',
    whatInterviewerTests: 'Strategic storytelling, executive reporting, and linking daily SOC operations to business outcomes.',
    modelAnswer:
      'I structure a QBR into five executive chapters: (1) Quarter-in-Review Risk Scorecard (SLA compliance, MTTA/MTTR trend, Cloud Posture score, major P1/P2 outcomes); (2) Threat Landscape & MITRE ATT&CK Coverage (top adversary tactics targeting our industry and newly engineered detections); (3) Systemic Risk Register Burn-Down (progress on static IAM keys, S3 SCPs, overdue CVE cohorts); (4) Operational Maturity & 24×7 Staffing Health (false-positive reduction, automation hours saved, analyst readiness); and (5) Next-Quarter Strategic Decisions & Roadmap Approvals.',
    realWorldExample: 'Backed directly by QBR card and live PDF/CSV reporting in Client Governance (Module 09).',
    followUpQuestions: [
      'Which single metric do CISOs care about most during a QBR, and why?',
    ],
    commonIncorrectAnswers: [
      'Spending 45 minutes reading out raw alert totals ("We received 1,245,890 events!").',
    ],
    practicalDemoRoute: '/client',
    practicalDemoLabel: 'Open QBR & PDF Export (Module 09)',
    evaluationKeywords: ['scorecard', 'mttr', 'mitre', 'risk register', 'posture', 'decisions', 'roadmap'],
  },
  // LEADERSHIP
  {
    id: 'iq-lead-1',
    category: 'LEADERSHIP',
    difficulty: 'LEAD',
    question: 'Your SOC missed two P1 acknowledgement SLAs this month. How do you diagnose the root cause and present the Corrective Action Plan to leadership?',
    whatInterviewerTests: 'Systemic root-cause analysis, integrity, and service-delivery ownership.',
    modelAnswer:
      'First, pull exact timestamp telemetry for both tickets (detection -> queue arrival -> human ack -> containment) and check concurrent queue spikes, shift handover boundaries, and staffing coverage. Never stop at "an analyst was slow"—apply 5-Whys to find systemic gaps (e.g., noisy rule flooded console during shift transition, no out-of-band P1 pager escalation). Present a concise CAP proactively to the client: transparent facts, confirmed business impact, root cause, and 3 concrete systemic fixes with owners and target dates, plus an internal 70%-elapsed At-Risk SLO warning.',
    realWorldExample: 'Live SLA engine (Module 08) tracks configurable P1–P4 targets, 70% At-Risk alerts, and aging buckets.',
    followUpQuestions: [
      'What is the difference between an SLA, an SLO, and a KPI in your CAP?',
    ],
    commonIncorrectAnswers: [
      'Blaming an offshore junior analyst by name in front of the client.',
      'Suggesting auto-acknowledging alerts with a script to hide the latency.',
    ],
    practicalDemoRoute: '/sla',
    practicalDemoLabel: 'Demonstrate in Module 08',
    evaluationKeywords: ['proactive', '5-whys', 'systemic', 'slo', 'cap', 'root cause', 'pager', 'owner'],
  },
  {
    id: 'iq-lead-2',
    category: 'LEADERSHIP',
    difficulty: 'LEAD',
    question: 'How do you ensure zero operational drops during daily India-to-US and US-to-India shift handovers?',
    whatInterviewerTests: '24×7 operational discipline and handover engineering.',
    modelAnswer:
      'I enforce three mandatory pillars: (1) Automated handover compilation directly from the live database so every open P1/P2 incident, unassigned alert, SLA-at-risk ticket, overdue CVE, and pending client response is automatically listed—zero manual memory gaps; (2) A focused 15-minute live EST/IST overlap huddle to discuss active P1 nuances, client sentiment, and blockers; and (3) Explicit Incoming Lead Acceptance with immutable audit timestamp—the outgoing lead retains ownership until acceptance is signed.',
    realWorldExample: 'Implemented directly in Shift Handover Management (Module 07) and MY SOC SHIFT.',
    followUpQuestions: [
      'What belongs in a handover packet vs what creates handover bloat?',
    ],
    commonIncorrectAnswers: [
      'Relying on informal end-of-shift Slack messages without sign-off.',
    ],
    practicalDemoRoute: '/handovers',
    practicalDemoLabel: 'Demonstrate in Module 07',
    evaluationKeywords: ['automated', 'overlap', 'acceptance', 'blockers', 'p1/p2', 'audit', 'ownership'],
  },
  // INCIDENT COMMAND
  {
    id: 'iq-ic-1',
    category: 'INCIDENT_COMMAND',
    difficulty: 'PRINCIPAL',
    question: 'As Incident Commander during a live P1 breach, what mistakes cause war rooms to descend into chaos, and how do you run a tight bridge?',
    whatInterviewerTests: 'Real Incident Command System (ICS) discipline and executive communication hygiene.',
    modelAnswer:
      'War rooms fail when 30 people talk over each other, executives interrupt analysts mid-forensics, nobody tracks the timeline, and containment happens without approval. As Incident Commander I enforce clear ICS roles: (1) One Technical Lead drives forensics/containment; (2) One Scribe maintains live timeline, IOCs, and evidence hashes; (3) I own decisions, response approvals, and a separate executive update cadence every 30–60 minutes so executives stay informed without disrupting technical investigators. Every 15 minutes I run a 60-second round-robin: Confirmed Facts, Active Blockers, Next 15-Minute Actions.',
    realWorldExample: 'Directly supported by Incident Command Center (Module 05) timeline, evidence locker, approval gates, and client comms tabs.',
    followUpQuestions: [
      'When do you engage Legal Counsel and External DFIR retainers during a P1 incident?',
    ],
    commonIncorrectAnswers: [
      'Jumping into SSH/EDR consoles yourself while nobody coordinates escalation or CISO updates.',
    ],
    practicalDemoRoute: '/incidents',
    practicalDemoLabel: 'Open Incident Command (Module 05)',
    evaluationKeywords: ['scribe', 'technical lead', 'cadence', 'approval', 'timeline', 'facts', 'separate', 'delegate'],
  },
  // TOOL-SPECIFIC
  {
    id: 'iq-tool-1',
    category: 'TOOL_SPECIFIC',
    difficulty: 'SENIOR',
    question: 'In Sumo Logic, how do Collectors, Source Categories, Field Extraction Rules, and Cloud SIEM Insights work together—and how do you tune a noisy detection rule safely?',
    whatInterviewerTests: 'Hands-on Sumo Logic architecture and detection engineering fluency.',
    modelAnswer:
      'Installed or Hosted Collectors ingest raw logs tagged with hierarchical _sourceCategory metadata (e.g., prod/aws/cloudtrail). Field Extraction Rules (FERs) and Cloud SIEM Mappers parse raw text/JSON into normalized schema fields. Detection rules evaluate normalized Records to emit Signals tied to Entities (user, IP, host), and Cloud SIEM clusters Signals into high-fidelity Insights once an Entity’s risk score crosses threshold. To tune a noisy rule safely, validate root cause with change evidence, scope exclusions narrowly using 2–3 combined attributes (e.g., specific scanner IP + service account + window), set an expiration review date, and verify zero regression with test events.',
    realWorldExample: 'Reflected in Sumo Logic SIEM Operations (Module 02) alerts SL-90401 (Rapid7 FP) and SL-90411/90412 (correlated IAM signals).',
    followUpQuestions: [
      'When would you choose a Sumo Logic Hosted Collector over an Installed Collector?',
    ],
    commonIncorrectAnswers: [
      'Disabling a noisy detection rule globally or whitelisting an entire /16 corporate subnet.',
    ],
    practicalDemoRoute: '/siem',
    practicalDemoLabel: 'Demonstrate in Module 02',
    evaluationKeywords: ['collector', 'sourcecategory', 'fer', 'signals', 'insights', 'entity', 'scoped', 'regression'],
  },
  {
    id: 'iq-tool-2',
    category: 'TOOL_SPECIFIC',
    difficulty: 'SENIOR',
    question: 'How do Wiz CSPM attack paths differ from legacy cloud compliance checklists, and how do you integrate Wiz findings into SOC operations?',
    whatInterviewerTests: 'Modern CNAPP/CSPM operationalization and cross-team remediation.',
    modelAnswer:
      'Legacy CSPM tools output flat lists of thousands of isolated configuration checks (e.g., 800 open security groups) without workload or identity context. Wiz builds an agentless security graph identifying Toxic Combinations—where external internet exposure, an exploitable CVE or cleartext secret, excessive IAM privileges, and sensitive data intersect. In the SOC, we route Critical Wiz attack paths directly into Sumo Logic/Incident Command for immediate triage, assign asset owners with risk-based deadlines, govern temporary exceptions strictly with compensating CloudTrail rules, and track Cloud Posture Score in monthly client governance.',
    realWorldExample: 'Live Wiz findings WIZ-7701, WIZ-7702, WIZ-7711, WIZ-7714 in Cloud Security Command Center (Module 03).',
    followUpQuestions: [
      'How does Wiz detect workload vulnerabilities and secrets without deploying CPU-heavy agents?',
    ],
    commonIncorrectAnswers: [
      'Treating Wiz strictly as an annual compliance audit tool rather than live SOC risk telemetry.',
    ],
    practicalDemoRoute: '/cloud',
    practicalDemoLabel: 'Demonstrate in Module 03',
    evaluationKeywords: ['attack path', 'toxic combination', 'agentless', 'exposure', 'identity', 'exception', 'posture'],
  },
];
