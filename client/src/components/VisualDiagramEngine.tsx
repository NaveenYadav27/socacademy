import React, { useState } from 'react';
import { Layers, ArrowRight, ShieldAlert, CheckCircle2, AlertTriangle } from 'lucide-react';

interface StageNode {
  id: string;
  label: string;
  sublabel: string;
  color: string;
  roleOwner: string;
  tools: string;
  whatHappens: string;
  socLeadCheckpoint: string;
  failureMode: string;
}

const DIAGRAM_CATALOG: Record<string, { title: string; subtitle: string; nodes: StageNode[] }> = {
  SOC_ORG_HIERARCHY: {
    title: '24×7 Enterprise SOC Organizational Hierarchy & Decision Authority',
    subtitle: 'Click any tier to inspect accountability, tools, SOC Lead checkpoints, and operational risks.',
    nodes: [
      { id: 'l1', label: 'L1 Triage Analysts (4)', sublabel: 'India Pods A/B/C · 24×7', color: 'border-cyan-500/50 bg-cyan-500/10 text-cyan-300', roleOwner: 'Sneha, Karthik, Divya, Aditya', tools: 'Sumo Logic SIEM, Runbooks, Okta/VPN Logs', whatHappens: 'Continuous 24×7 queue monitoring, initial alert validation (TP vs FP), IP/user enrichment, and rapid escalation within triage SLA.', socLeadCheckpoint: 'Audit 5–10 L1 closures weekly; enforce 4-item enrichment checklist before L2 escalation; protect L1 from parser engineering.', failureMode: 'L1 spends 60m deep-diving one alert while P1 acknowledgement SLAs breach.' },
      { id: 'l2', label: 'L2 Investigation Analysts (3)', sublabel: 'India Pods A/B · Correlation', color: 'border-blue-500/50 bg-blue-500/10 text-blue-300', roleOwner: 'Rohan, Ananya, Vikram', tools: 'Sumo Logic, CloudTrail, Rapid7, GHAS, Jira', whatHappens: 'Multi-source alert correlation, PowerShell/phishing forensics, incident scoping, Jira ticket ownership, and vulnerability validation.', socLeadCheckpoint: 'Monitor L2 utilization (<80%); unblock cross-team engineering stalls; mentor L1→L2 career progression.', failureMode: 'L2 queue gridlock when L1 escalates unenriched alerts or L2 juggles >6 investigations.' },
      { id: 'l3', label: 'L3 Security Engineers (2)', sublabel: 'India Pods A/C · Deep Forensics', color: 'border-indigo-500/50 bg-indigo-500/10 text-indigo-300', roleOwner: 'Arjun Mehta, Priya Nair', tools: 'AWS IAM/CloudTrail, Wiz CSPM, Netskope, Python, FERs', whatHappens: 'Complex AWS IAM & DLP forensics, Sumo Logic detection engineering, false-positive rule tuning, proactive threat hunting.', socLeadCheckpoint: 'Shield L3 from routine P4 noise; align weekly detection tuning sprints with top false-positive rules.', failureMode: 'Broken parsers go unnoticed or L3 burns out fighting routine spam.' },
      { id: 'ir', label: 'Incident Response Lead (1)', sublabel: 'Global 24×7 On-Call · P1 DFIR', color: 'border-red-500/50 bg-red-500/10 text-red-300', roleOwner: 'Elena Rostova', tools: 'Incident Command, EDR Isolation, Cloud Containment', whatHappens: 'Drives P1 containment, eradication, cryptographic evidence chain-of-custody, and deep root-cause forensics.', socLeadCheckpoint: 'Pair IR Lead (technical containment) with SOC Lead (executive command & client bridge) during P1 war rooms.', failureMode: 'Containment delayed or destructive actions executed without business impact check.' },
      { id: 'lead', label: 'SOC Operations Lead (1)', sublabel: 'US Business Hours · Command', color: 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300', roleOwner: 'Marcus Vance', tools: 'MY SOC SHIFT, SLA Engine, Handover, Client Governance', whatHappens: 'Owns US shift command, India↔US continuity, SLA/KPI compliance, containment approvals, workload balance, coaching, and CISO WBR/MBR/QBR.', socLeadCheckpoint: 'Balance technical escalation leadership with service delivery governance and proactive client communication.', failureMode: 'Acting as a lone-wolf Super-L3 analyst while ignoring SLA breaches, handovers, and client stakeholders.' },
    ],
  },
  SOC_SHIFT_LIFECYCLE: {
    title: '24×7 Follow-the-Sun Operating Shift & Governance Lifecycle',
    subtitle: 'Explore each operational phase from India overnight takeover through US command to end-of-shift sign-off.',
    nodes: [
      { id: 's1', label: '1. India Overnight Pods', sublabel: '22:00–14:30 IST', color: 'border-indigo-500/50 bg-indigo-500/10 text-indigo-300', roleOwner: 'India Pods A & C', tools: 'SIEM, CloudTrail, Runbooks', whatHappens: '24×7 alert monitoring, initial P1/P2 containment escalation, overnight evidence gathering, and draft handover compilation.', socLeadCheckpoint: 'Ensure India pod leads have explicit runbook authority to contain overnight P1 threats without waiting for US morning.', failureMode: 'Overnight P1 threats stall 5 hours waiting for US morning sign-off.' },
      { id: 's2', label: '2. EST/IST Overlap Huddle', sublabel: '08:30–11:30 EST', color: 'border-cyan-500/50 bg-cyan-500/10 text-cyan-300', roleOwner: 'US Lead + India Pod B/A', tools: 'Shift Handover (Module 07), MY SOC SHIFT', whatHappens: 'Formal review of HO-IN2US packet, P1/P2 war-room alignment, analyst coaching, and formal incoming ownership acceptance.', socLeadCheckpoint: 'Verify zero unassigned P1/P2 alerts and accept handover with immutable timestamp.', failureMode: 'Informal Slack handoff drops pending client approvals or SLA-at-risk alerts.' },
      { id: 's3', label: '3. US Active Command', sublabel: '09:00–17:00 EST', color: 'border-blue-500/50 bg-blue-500/10 text-blue-300', roleOwner: 'US SOC Lead + IR + Client', tools: 'Incident Command, Cloud, Vulns, SLA Engine', whatHappens: 'Approve containment actions, drive AWS/Wiz & CVE remediation with US engineering directors, brief CISO, run WBR/MBR.', socLeadCheckpoint: 'Audit SLA countdowns continuously; keep engineering blockers moving with dated commitments.', failureMode: 'Reactive firefighting prevents engineering follow-ups and executive updates.' },
      { id: 's4', label: '4. End-of-Shift Handover', sublabel: '17:30–18:00 EST', color: 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300', roleOwner: 'US Lead → India Pod C', tools: 'Auto-Handover Generator, Audit Trail', whatHappens: 'Verify zero unassigned critical queues, auto-compile US→India handover from live DB records, document blockers, capture India acceptance.', socLeadCheckpoint: 'Never log off while a P1 incident lacks confirmed incoming acceptance.', failureMode: 'Orphaned P1 escalations during the 18:00 EST transition gap.' },
    ],
  },
  SIEM_DATA_FLOW: {
    title: 'Sumo Logic SIEM Ingestion, Normalization, Cloud SIEM Signals & Tuning Flow',
    subtitle: 'Inspect every stage from raw telemetry generation through Cloud SIEM Insights to L1/L2 triage and L3 tuning.',
    nodes: [
      { id: 'd1', label: '1. Telemetry Sources', sublabel: 'AWS · EDR · Okta · Netskope', color: 'border-slate-500/60 bg-slate-800/60 text-slate-200', roleOwner: 'Cloud & IT Infra', tools: 'CloudTrail, Sysmon/EDR, Okta, Firewall, Netskope', whatHappens: 'Endpoints, identity providers, and AWS services emit raw security events continuously.', socLeadCheckpoint: 'Verify critical production assets (especially all AWS regions) actually emit telemetry.', failureMode: 'Blind spots in non-default AWS regions or unmonitored SaaS apps.' },
      { id: 'd2', label: '2. Collectors & Sources', sublabel: 'Installed & Hosted', color: 'border-cyan-500/50 bg-cyan-500/10 text-cyan-300', roleOwner: 'L3 Detection Eng', tools: 'Sumo Logic Installed/Hosted Collectors, _sourceCategory', whatHappens: 'Collectors ingest via HTTP, S3, Cloud Syslog, or host agents and stamp structured _sourceCategory metadata.', socLeadCheckpoint: 'Monitor collector ingestion heartbeat alerts every shift.', failureMode: 'Silent collector outage blinds SIEM for hours without alerting.' },
      { id: 'd3', label: '3. Parsing & Normalization', sublabel: 'FERs & Schema Mappers', color: 'border-blue-500/50 bg-blue-500/10 text-blue-300', roleOwner: 'L3 Detection Eng', tools: 'Field Extraction Rules (FER), Cloud SIEM Mappers', whatHappens: 'Extracts raw JSON/syslog into normalized Records (src_ip, user_username, action, hostname) and indexes into retention partitions.', socLeadCheckpoint: 'Watch for sudden zero-hit rules after application log format changes.', failureMode: 'Schema drift breaks detection rules silently.' },
      { id: 'd4', label: '4. Rules → Signals → Insights', sublabel: 'Entity Correlation', color: 'border-orange-500/50 bg-orange-500/10 text-orange-300', roleOwner: 'Sumo Logic Cloud SIEM', tools: 'Scheduled Searches, Signals, Entity Risk Scoring', whatHappens: 'Rules fire Signals tagged with MITRE ATT&CK; Cloud SIEM clusters Signals by Entity into high-fidelity Insights.', socLeadCheckpoint: 'Measure Detection Precision % and False-Positive Rate weekly.', failureMode: 'Alerting on raw single Signals buries L1 in alert fatigue.' },
      { id: 'd5', label: '5. SOC Triage & Tuning Loop', sublabel: 'L1/L2/L3 Feedback', color: 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300', roleOwner: 'SOC Lead + L1/L2/L3', tools: 'SIEM Operations (Module 02), SOC Analytics', whatHappens: 'Analysts enrich, assign, escalate real threats, and feed scoped FP tuning requests (IP + account + window) back to L3.', socLeadCheckpoint: 'Approve only narrowly scoped suppressions—never global rule disablement.', failureMode: 'Global suppression creates dangerous detection blind spots.' },
    ],
  },
  IR_LIFECYCLE: {
    title: 'NIST SP 800-61 Incident Response Lifecycle & SOC Lead Command Gates',
    subtitle: 'Click each phase to view technical actions, evidence preservation rules, and Incident Commander approvals.',
    nodes: [
      { id: 'ir1', label: '1. Preparation', sublabel: 'Runbooks & Access', color: 'border-slate-500/60 bg-slate-800/60 text-slate-200', roleOwner: 'SOC Lead + L3', tools: 'Runbook Center (Module 10), RBAC, Contact Tree', whatHappens: 'Maintain 10-section runbooks, validate logging, drill escalation bridges, keep stakeholder contacts current.', socLeadCheckpoint: 'Run quarterly tabletop drills across AWS IAM and ransomware playbooks.', failureMode: 'Discovering expired credentials or missing CloudTrail logs during a live P1.' },
      { id: 'ir2', label: '2. Detection & Analysis', sublabel: 'Scope · IOCs · Evidence', color: 'border-cyan-500/50 bg-cyan-500/10 text-cyan-300', roleOwner: 'L1 → L2 → L3', tools: 'SIEM, CloudTrail, EDR, SHA-256 Evidence Locker', whatHappens: 'Correlate telemetry, classify P1–P4, construct chronological timeline, extract IOCs, and preserve hashed evidence.', socLeadCheckpoint: 'Verify evidence is hashed BEFORE eradication; separate Scribe from Technical Lead.', failureMode: 'Re-imaging hosts early and destroying root cause evidence.' },
      { id: 'ir3', label: '3. Containment', sublabel: 'Stop Blast Radius', color: 'border-red-500/50 bg-red-500/10 text-red-300', roleOwner: 'IR Lead + SOC Lead Approval', tools: 'EDR Host Isolation, IAM DenyAll, Netskope Block', whatHappens: 'Isolate endpoints, revoke rogue IAM keys/STS sessions, block C2 domains and unsanctioned cloud egress (simulated/approved).', socLeadCheckpoint: 'Authorize containment decisively after business-impact check; brief CISO within 30m.', failureMode: 'Paralysis by analysis while ransomware encrypts network shares.' },
      { id: 'ir4', label: '4. Eradication & Recovery', sublabel: 'Clean & Restore', color: 'border-amber-500/50 bg-amber-500/10 text-amber-300', roleOwner: 'IR Lead + Infra Eng', tools: 'Secret Rotation, Patching, Clean Backups', whatHappens: 'Eliminate persistence (scheduled tasks, rogue policies), rotate exposed credentials, restore clean systems under heightened monitoring.', socLeadCheckpoint: 'Confirm fleet-wide IOC sweep is clean before declaring recovery.', failureMode: 'Restoring systems without closing initial entry vector leads to re-infection.' },
      { id: 'ir5', label: '5. Post-Incident Review', sublabel: 'Blameless RCA & Fixes', color: 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300', roleOwner: 'SOC Lead + CISO', tools: 'PIR Tab (Module 05), Risk Register (Module 09)', whatHappens: 'Conduct blameless 5-Whys RCA, publish new detection rules, update Risk Register, and track preventative engineering fixes.', socLeadCheckpoint: 'Ensure every P1 closes with a completed PIR and dated preventative actions.', failureMode: 'Skipping PIR allows identical breaches to repeat.' },
    ],
  },
  AWS_IAM_RELATIONS: {
    title: 'AWS Security Architecture: IAM Policy Evaluation, Network & Detection Controls',
    subtitle: 'Explore how AWS Root, IAM Roles/STS, SCPs, VPC/S3/KMS, and CloudTrail/GuardDuty interlock.',
    nodes: [
      { id: 'a1', label: 'Root & AWS Orgs SCPs', sublabel: 'Top-Level Guardrails', color: 'border-red-500/50 bg-red-500/10 text-red-300', roleOwner: 'CISO + Cloud Platform', tools: 'Hardware FIDO2 MFA, Organizations SCPs', whatHappens: 'Root account locked in vault with zero access keys; SCPs enforce Explicit Deny guardrails (block public S3, block disabling CloudTrail).', socLeadCheckpoint: 'Treat ANY Root ConsoleLogin (e.g., SL-90435) as immediate P1 investigation.', failureMode: 'Unprotected root login or missing SCPs allowing account-wide drift.' },
      { id: 'a2', label: 'IAM Roles, OIDC & STS', sublabel: 'Short-Lived Identity', color: 'border-cyan-500/50 bg-cyan-500/10 text-cyan-300', roleOwner: 'Cloud Engineering', tools: 'IAM Roles, OIDC Federation, Permission Boundaries', whatHappens: 'Workloads and CI/CD pipelines assume temporary STS credentials instead of static long-lived IAM User access keys.', socLeadCheckpoint: 'Drive Risk Register RSK-001 eliminating static CI/CD keys and >90-day keys.', failureMode: 'Leaked static AKIA keys grant persistent administrative takeover.' },
      { id: 'a3', label: 'VPC, SGs, EC2 IMDSv2', sublabel: 'Network & Compute', color: 'border-blue-500/50 bg-blue-500/10 text-blue-300', roleOwner: 'Infra Engineering', tools: 'Security Groups, NACLs, IMDSv2, SSM Session Mgr', whatHappens: 'Stateful Security Groups block 0.0.0.0/0 on SSH/RDP; IMDSv2 blocks GET-based SSRF metadata token theft.', socLeadCheckpoint: 'Escalate internet-facing EC2 hosts running IMDSv1 + open SSH (WIZ-7705/7714).', failureMode: 'Open SSH + IMDSv1 turns web SSRF into AWS IAM role takeover.' },
      { id: 'a4', label: 'S3 & KMS Encryption', sublabel: 'Crown-Jewel Data', color: 'border-orange-500/50 bg-orange-500/10 text-orange-300', roleOwner: 'Data Engineering', tools: 'S3 Block Public Access, Bucket Policies, KMS CMK', whatHappens: 'Account-level Public Access Block prevents wildcard Principal "*" policies; KMS CMKs control decryption auditability.', socLeadCheckpoint: 'Treat public production ledger buckets (WIZ-7702) as immediate P1 remediation.', failureMode: 'IaC drift attaches Principal "*" exposing customer ledgers publicly.' },
      { id: 'a5', label: 'CloudTrail · GuardDuty · Config', sublabel: 'Native Telemetry', color: 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300', roleOwner: 'SOC + L3 Eng', tools: 'Multi-Region CloudTrail, GuardDuty, Security Hub, Wiz', whatHappens: 'Records every control/data plane API call across all regions and feeds Sumo Logic SIEM + Wiz CSPM.', socLeadCheckpoint: 'Verify multi-region CloudTrail + S3 Data Events enabled on crown-jewel buckets.', failureMode: 'Single-region logging misses attacker activity in unused AWS regions.' },
    ],
  },
  CLOUD_ATTACK_PATH: {
    title: 'Wiz CSPM Toxic Combination Attack Path Visualization',
    subtitle: 'Trace how four individual weaknesses chain into a Critical Production Takeover—and where to break the chain.',
    nodes: [
      { id: 'cp1', label: '1. Public Internet Exposure', sublabel: 'ALB / SG 0.0.0.0/0', color: 'border-orange-500/50 bg-orange-500/10 text-orange-300', roleOwner: 'Network / Infra', tools: 'Wiz Network Exposure Graph', whatHappens: 'Partner API Gateway / EC2 workload is reachable directly from the public internet.', socLeadCheckpoint: 'Always check Effective Exposure first—internet reachability multiplies risk 10×.', failureMode: 'Treating public and private assets with identical priority.' },
      { id: 'cp2', label: '2. Exploitable Workload / SSRF', sublabel: 'CVE + IMDSv1 Enabled', color: 'border-red-500/50 bg-red-500/10 text-red-300', roleOwner: 'AppSec + Rapid7/DAST', tools: 'Wiz CWPP, DAST VULN-304, WIZ-7714', whatHappens: 'Attacker exploits SSRF or Auth Bypass on EC2 workload and queries 169.254.169.254 via IMDSv1.', socLeadCheckpoint: 'Enforce IMDSv2 + emergency WAF virtual patch to snap this attack hop immediately.', failureMode: 'Allowing IMDSv1 on internet-facing web instances.' },
      { id: 'cp3', label: '3. Over-Privileged IAM Role', sublabel: 'AdministratorAccess / s3:*', color: 'border-red-600/60 bg-red-500/15 text-red-200', roleOwner: 'Cloud IAM Team', tools: 'Wiz Identity Graph, AWS IAM', whatHappens: 'Stolen role credentials inherit excessive IAM permissions (GetSecretValue, s3:GetObject on all buckets).', socLeadCheckpoint: 'Enforce least-privilege IAM policies and short-lived scoped roles.', failureMode: 'Wildcard Resource: "*" policies turn single-host bugs into account-wide breaches.' },
      { id: 'cp4', label: '4. Sensitive Data Exfiltration', sublabel: 'Production Ledger S3', color: 'border-purple-500/50 bg-purple-500/10 text-purple-300', roleOwner: 'Core Payments + Legal', tools: 'CloudTrail, Netskope DLP, S3 Logs', whatHappens: 'Attacker extracts financial settlement exports and secrets from production S3/Secrets Manager.', socLeadCheckpoint: 'Present the complete 4-hop attack path to CISO & Cloud VP to secure same-day engineering priority.', failureMode: 'Sending flat finding lists that hide the crown-jewel impact.' },
    ],
  },
  VULN_LIFECYCLE: {
    title: 'Enterprise Vulnerability Management & Verification Lifecycle',
    subtitle: 'Explore multi-scanner ingestion, EPSS/KEV risk scoring, Jira accountability, and independent SOC verification.',
    nodes: [
      { id: 'v1', label: '1. Multi-Scanner Discovery', sublabel: 'Rapid7 · GHAS · SAST · DAST', color: 'border-cyan-500/50 bg-cyan-500/10 text-cyan-300', roleOwner: 'AppSec & Vuln Ops', tools: 'Rapid7 InsightVM, GitHub Advanced Security, SAST, DAST', whatHappens: 'Discovers OS/infra CVEs, source-code CWEs, hardcoded secrets, and runtime web/API vulnerabilities.', socLeadCheckpoint: 'Ensure 100% asset discovery coverage and GHAS secret push-protection.', failureMode: 'Shadow cloud assets or repositories left unscanned.' },
      { id: 'v2', label: '2. Risk-Based Prioritization', sublabel: 'CVSS + EPSS/KEV + Exposure', color: 'border-orange-500/50 bg-orange-500/10 text-orange-300', roleOwner: 'SOC L2 + SOC Lead', tools: 'Vulnerability Management (Module 04)', whatHappens: 'Validates true exploitability (KEV/EPSS), checks internet exposure & business criticality, filters false positives.', socLeadCheckpoint: 'Put KEV + Public + Production CVEs (VULN-301) and leaked secrets at #1.', failureMode: 'Chasing 500 CVSS 7.5 internal flaws while an exploited public P1 sits overdue.' },
      { id: 'v3', label: '3. Jira Ownership & Patching', sublabel: 'Assigned → In Progress → Fixed', color: 'border-blue-500/50 bg-blue-500/10 text-blue-300', roleOwner: 'Engineering Owners', tools: 'Jira SEC-* Tickets, WAF Virtual Patching', whatHappens: 'Named Engineering Director/Owner patches code/AMI within SLA; SOC applies compensating WAF rule if needed.', socLeadCheckpoint: 'Track overdue tickets weekly and escalate past-due P1s in WBR.', failureMode: 'Unassigned tickets stalling indefinitely in engineering backlogs.' },
      { id: 'v4', label: '4. Independent Verification', sublabel: 'Fixed → Verified → Closed', color: 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300', roleOwner: 'SOC L2/L3 Verification', tools: 'Rapid7/DAST Rescan, Audit Trail', whatHappens: 'SOC runs targeted verification scan to prove production remediation before moving VERIFIED → CLOSED.', socLeadCheckpoint: 'Never let developers self-close vulnerability tickets without rescan proof.', failureMode: 'Code fixed in dev branch but never deployed to production.' },
    ],
  },
  NETSKOPE_SASE_FLOW: {
    title: 'Netskope SASE / SSE Cloud Data Protection & DLP Inspection Architecture',
    subtitle: 'Click each stage to trace how Netskope governs encrypted SaaS uploads, Shadow IT, and bulk exfiltration.',
    nodes: [
      { id: 'n1', label: '1. User & Endpoint Steering', sublabel: 'Netskope Client / ZTNA', color: 'border-slate-500/60 bg-slate-800/60 text-slate-200', roleOwner: 'Endpoint Eng', tools: 'Netskope Steering Client', whatHappens: 'Steers remote and corporate web/cloud egress traffic to nearest Netskope cloud security POP.', socLeadCheckpoint: 'Verify steering client health across finance & engineering endpoints.', failureMode: 'Unmanaged devices bypassing inline inspection.' },
      { id: 'n2', label: '2. TLS Decrypt & SWG/CASB', sublabel: 'Instance Awareness', color: 'border-cyan-500/50 bg-cyan-500/10 text-cyan-300', roleOwner: 'Security Eng', tools: 'Netskope SWG + Inline CASB + CCI', whatHappens: 'Inspects HTTPS payloads, distinguishes Corporate vs Personal cloud instances, scores Shadow IT via CCI.', socLeadCheckpoint: 'Audit high-risk Shadow IT file-sharing and unsanctioned AI apps monthly.', failureMode: 'Blind port-443 tunnels hiding exfiltration to Mega.nz or Personal Drive.' },
      { id: 'n3', label: '3. DLP Policy Engine', sublabel: 'PII / PCI / Ledger Match', color: 'border-orange-500/50 bg-orange-500/10 text-orange-300', roleOwner: 'DLP & SOC Lead', tools: 'EDM, File Fingerprints, Policy Actions', whatHappens: 'Evaluates content against DLP profiles—triggers user coaching for low-risk errors or blocks bulk sensitive uploads.', socLeadCheckpoint: 'Tune Monitor -> Coach -> Block progressively to prevent business disruption.', failureMode: 'Untuned aggressive blocking breaks business apps and causes policy rollback.' },
      { id: 'n4', label: '4. SIEM Correlation & Incident', sublabel: 'SOC P1 Escalation', color: 'border-red-500/50 bg-red-500/10 text-red-300', roleOwner: 'SOC L3 + Lead + Legal', tools: 'Sumo Logic SL-90428 + Incident INC-2026-0415', whatHappens: 'Correlates Netskope DLP upload with AWS CloudTrail S3 GetObject burst; triggers P1 Containment + CISO/Legal bridge.', socLeadCheckpoint: 'Immediately notify Legal Counsel when regulated PII/financial exfiltration is confirmed.', failureMode: 'Treating bulk data loss as a routine IT policy violation.' },
    ],
  },
  ESCALATION_FLOWCHART: {
    title: 'Enterprise Threat Classification & Multi-Tier Escalation Flowchart',
    subtitle: 'Follow the exact decision criteria governing Event → Alert → L1/L2/L3/IR Escalation → Executive Notification.',
    nodes: [
      { id: 'e1', label: '1. Raw Event & SIEM Rule', sublabel: 'Automated Signal', color: 'border-slate-500/60 bg-slate-800/60 text-slate-200', roleOwner: 'Sumo Logic SIEM', tools: 'Detection Rules + Threat Intel', whatHappens: 'Raw telemetry triggers detection rule and enters SIEM queue with P1–P4 SLA timer started.', socLeadCheckpoint: 'Ensure every critical asset maps to accurate Priority (Severity × Criticality).', failureMode: 'Critical production alerts misclassified as P4.' },
      { id: 'e2', label: '2. L1 Triage & Enrichment', sublabel: 'Ack & Validate', color: 'border-cyan-500/50 bg-cyan-500/10 text-cyan-300', roleOwner: 'L1 Analyst', tools: 'SIEM Operations (Module 02)', whatHappens: 'Verifies TP vs FP, enriches IP/ASN/user/host, checks correlated +/-30m events. Closes verified FP with evidence or escalates TP.', socLeadCheckpoint: 'Require documented evidence for every closure and enrichment before escalation.', failureMode: 'Premature FP closure without checking raw JSON or correlated signals.' },
      { id: 'e3', label: '3. L2 / L3 Escalation', sublabel: 'Incident + Jira Created', color: 'border-orange-500/50 bg-orange-500/10 text-orange-300', roleOwner: 'L2 / L3 Specialist', tools: 'Incident Command + Jira SOC-*', whatHappens: 'Escalation creates linked Incident, Jira ticket, and Handoff Package; deep forensic scoping and containment proposal drafted.', socLeadCheckpoint: 'Confirm blast radius and MITRE ATT&CK kill-chain stage.', failureMode: 'Escalating without handoff summary forces L3 to redo investigation from scratch.' },
      { id: 'e4', label: '4. IR & SOC Lead Command', sublabel: 'Approval + Client CISO', color: 'border-red-500/50 bg-red-500/10 text-red-300', roleOwner: 'SOC Lead + IR Lead', tools: 'Approval Gate + CISO Bridge', whatHappens: 'SOC Lead authorizes simulated containment controls, commands war room, and delivers 30–60m executive updates to Client CISO.', socLeadCheckpoint: 'Maintain calm facts-first communication and audit every approval.', failureMode: 'Unapproved disruptive actions or silent radio silence to executives.' },
    ],
  },
  SHIFT_HANDOVER_FLOW: {
    title: 'Zero-Drop India ↔ US Shift Handover Workflow',
    subtitle: 'Inspect how automated database compilation + live overlap briefing + explicit acceptance prevent orphaned threats.',
    nodes: [
      { id: 'h1', label: '1. Pre-Handover Queue Audit', sublabel: 'T - 30 min', color: 'border-cyan-500/50 bg-cyan-500/10 text-cyan-300', roleOwner: 'Outgoing Shift Lead', tools: 'MY SOC SHIFT + SIEM Queue', whatHappens: 'Verify zero P1/P2 tickets are left unassigned, update all incident timelines, and record active engineering/client blockers.', socLeadCheckpoint: 'Never pass an un-triaged unassigned P1 alert silently across shifts.', failureMode: 'Leaving stale ticket statuses that mislead the incoming shift.' },
      { id: 'h2', label: '2. Auto-Compile Live Brief', sublabel: 'DB Snapshot', color: 'border-blue-500/50 bg-blue-500/10 text-blue-300', roleOwner: 'SOC LEAD OS Engine', tools: 'Shift Handover Generator (Module 07)', whatHappens: 'Queries SQL live for open P1/P2 incidents, unresolved alerts, SLA-sensitive tickets, overdue vulns, and pending client responses.', socLeadCheckpoint: 'Layer human leadership context (client sentiment, blocker escalation plan) onto automated snapshot.', failureMode: 'Manual copy-pasting omits SLA-at-risk alerts.' },
      { id: 'h3', label: '3. Live Overlap Briefing', sublabel: '15-min EST/IST Huddle', color: 'border-indigo-500/50 bg-indigo-500/10 text-indigo-300', roleOwner: 'Outgoing + Incoming Leads', tools: 'Live Voice/Video Huddle', whatHappens: 'Walk through active P1 containment status, confirm incoming analyst staffing, and clarify exact next 2-hour actions.', socLeadCheckpoint: 'Confirm incoming lead understands pending executive communication deadlines.', failureMode: 'Skipping verbal overlap during active P1 incidents.' },
      { id: 'h4', label: '4. Formal Acceptance & Audit', sublabel: 'Timestamped Sign-Off', color: 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300', roleOwner: 'Incoming Shift Lead', tools: 'Accept Ownership + Audit Log', whatHappens: 'Incoming Lead verifies checklist and clicks Accept Ownership—transferring accountability with immutable audit timestamp.', socLeadCheckpoint: 'Outgoing lead stays on duty until formal acceptance is recorded.', failureMode: 'Logging off before incoming lead confirms readiness.' },
    ],
  },
  SLA_CALCULATION_FLOW: {
    title: 'Configurable SLA, Internal SLO & MTTD / MTTA / MTTR Clock Engine',
    subtitle: 'Inspect every timestamp boundary powering contractual SLA compliance and breach prevention.',
    nodes: [
      { id: 'sl1', label: 'T0 · Threat Occurs → Detected', sublabel: 'MTTD Window', color: 'border-slate-500/60 bg-slate-800/60 text-slate-200', roleOwner: 'Detection Engineering', tools: 'Sumo Logic Rules, GuardDuty, EDR', whatHappens: 'Measures elapsed time from malicious activity to SIEM alert generation (Mean Time to Detect).', socLeadCheckpoint: 'Shorten MTTD via real-time CloudTrail/EDR ingestion and high-fidelity rules.', failureMode: 'Batch log ingestion delays MTTD by hours.' },
      { id: 'sl2', label: 'T1 · Alert Fired → Human Ack', sublabel: 'MTTA & Ack SLA (P1: 15m)', color: 'border-cyan-500/50 bg-cyan-500/10 text-cyan-300', roleOwner: 'L1 / Duty Analyst', tools: 'SLA Engine (Module 08)', whatHappens: 'Measures time until human analyst claims/acknowledges ticket. Internal SLO fires AT_RISK warning at 70% elapsed.', socLeadCheckpoint: 'Intervene immediately when any P1/P2 hits 70% AT_RISK threshold.', failureMode: 'Auto-acknowledging via bot fakes MTTA and hides real response gaps.' },
      { id: 'sl3', label: 'T2 · Triage & Escalation', sublabel: 'P1 Triage 30m / Esc 45m', color: 'border-orange-500/50 bg-orange-500/10 text-orange-300', roleOwner: 'L1 → L2 → L3 / IR', tools: 'SIEM + Incident Command', whatHappens: 'Validates threat and escalates confirmed P1/P2 to specialist responders within contractual escalation SLA.', socLeadCheckpoint: 'Track P1/P2 metrics separately from P3/P4 so averages never mask P1 latency.', failureMode: 'Waiting too long to escalate ambiguous critical alerts.' },
      { id: 'sl4', label: 'T3 · Contained → Resolved', sublabel: 'MTTR & CAP Governance', color: 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300', roleOwner: 'SOC Lead + IR Lead', tools: 'Runbooks + Client Governance', whatHappens: 'Measures full resolution time (MTTR). Any breach triggers a transparent 5-Whys Corrective Action Plan (CAP).', socLeadCheckpoint: 'Configure client-specific P1–P4 SLAs dynamically in Module 08—never hardcode.', failureMode: 'Hiding SLA breaches instead of delivering proactive systemic CAPs.' },
    ],
  },
  PYTHON_SOC_PIPELINE: {
    title: 'Python Automation Pipeline for Enterprise SOC Leads',
    subtitle: 'Inspect secure credential loading, UTC SLA calculation, enrichment, and automated Jira/CSV reporting.',
    nodes: [
      { id: 'py1', label: '1. Secure Auth & Fetch', sublabel: 'os.environ + Bearer + Timeout', color: 'border-cyan-500/50 bg-cyan-500/10 text-cyan-300', roleOwner: 'SOC Automation', tools: 'Python `os`, `requests`', whatHappens: 'Loads API secrets from environment variables (never hardcoded), sends Bearer header with `timeout=15` and `raise_for_status()`.', socLeadCheckpoint: 'Audit every script for zero hardcoded tokens and HTTP 429 retry backoff.', failureMode: 'Committed API key triggers GHAS Secret Scanning P1 compromise.' },
      { id: 'py2', label: '2. Parse & Enrich JSON', sublabel: 'Threat Intel + Asset Map', color: 'border-blue-500/50 bg-blue-500/10 text-blue-300', roleOwner: 'Enrichment Script', tools: 'Python `json`, REST lookups', whatHappens: 'Parses SIEM/Rapid7/Wiz JSON payloads and appends asset criticality, ASN reputation, and owner email.', socLeadCheckpoint: 'Use `.get()` defensive parsing so missing JSON keys never crash cron jobs.', failureMode: 'Unhandled KeyError aborts entire overnight reporting script.' },
      { id: 'py3', label: '3. UTC SLA & Aging Math', sublabel: 'timezone.utc + total_seconds()', color: 'border-orange-500/50 bg-orange-500/10 text-orange-300', roleOwner: 'SLA Breach Detector', tools: 'Python `datetime.timezone.utc`', whatHappens: 'Computes exact elapsed minutes in UTC using `.total_seconds() / 60` against P1–P4 policies and flags overdue CVEs.', socLeadCheckpoint: 'Never use naive local time or `.seconds` (which truncates days!).', failureMode: 'EST/IST offset errors cause 5.5-hour false SLA breach alarms.' },
      { id: 'py4', label: '4. Deduplicated Actions & CSV', sublabel: 'Jira API + Executive Report', color: 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300', roleOwner: 'SOC Lead Reporting', tools: 'Python `csv.DictWriter`, Jira REST', whatHappens: 'Exports clean WBR/MBR CSVs, posts deduplicated Jira follow-ups, and keeps destructive actions dry-run/approval-gated.', socLeadCheckpoint: 'Deduplicate alerts/comments so automation helps engineers instead of spamming.', failureMode: 'Infinite loop posting 500 duplicate Jira comments overnight.' },
    ],
  },
};

export const VisualDiagramEngine: React.FC<{ diagramType: string; caption?: string }> = ({ diagramType, caption }) => {
  const def = DIAGRAM_CATALOG[diagramType] || DIAGRAM_CATALOG.SIEM_DATA_FLOW;
  const [activeId, setActiveId] = useState<string>(def.nodes[0]?.id || '');

  const activeNode = def.nodes.find((n) => n.id === activeId) || def.nodes[0];

  return (
    <div className="rounded-xl bg-[#090f1d] border border-cyan-500/30 p-4 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-400">
            <Layers className="w-3.5 h-3.5" />
            Interactive Architecture & Workflow Visualizer
          </div>
          <h4 className="text-sm font-bold text-white mt-0.5">{def.title}</h4>
          <p className="text-[11px] text-slate-400">{caption || def.subtitle}</p>
        </div>
        <span className="text-[10px] font-mono px-2 py-1 rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/30 self-start">
          Click any stage to inspect
        </span>
      </div>

      {/* Interactive Flow Nodes */}
      <div className="flex flex-wrap items-center gap-2">
        {def.nodes.map((node, idx) => {
          const isSelected = activeNode?.id === node.id;
          return (
            <React.Fragment key={node.id}>
              <button
                type="button"
                onClick={() => setActiveId(node.id)}
                className={`flex-1 min-w-[155px] text-left p-3 rounded-lg border transition-all ${node.color} ${
                  isSelected ? 'ring-2 ring-cyan-400 scale-[1.01] shadow-lg' : 'opacity-80 hover:opacity-100'
                }`}
              >
                <div className="text-xs font-bold leading-snug">{node.label}</div>
                <div className="text-[10px] font-mono opacity-80 mt-0.5">{node.sublabel}</div>
              </button>
              {idx < def.nodes.length - 1 && (
                <ArrowRight className="w-4 h-4 text-slate-500 shrink-0 hidden md:block" />
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Selected Stage Deep Inspection Panel */}
      {activeNode && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-3.5 rounded-lg bg-slate-950/90 border border-slate-800 text-xs">
          <div className="space-y-1">
            <div className="text-[10px] font-mono uppercase text-cyan-400">Operational Mechanics</div>
            <div className="text-slate-200 leading-relaxed">{activeNode.whatHappens}</div>
            <div className="text-[11px] font-mono text-slate-400 pt-1">
              Owner: <span className="text-white">{activeNode.roleOwner}</span>
            </div>
            <div className="text-[11px] font-mono text-indigo-300">Tools: {activeNode.tools}</div>
          </div>

          <div className="p-2.5 rounded bg-emerald-500/5 border border-emerald-500/25 space-y-1">
            <div className="text-[10px] font-mono uppercase text-emerald-400 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> SOC Lead Command Checkpoint
            </div>
            <div className="text-slate-200 leading-relaxed">{activeNode.socLeadCheckpoint}</div>
          </div>

          <div className="p-2.5 rounded bg-red-500/5 border border-red-500/25 space-y-1">
            <div className="text-[10px] font-mono uppercase text-red-400 flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5" /> Common Operational Failure Mode
            </div>
            <div className="text-red-200/90 leading-relaxed">{activeNode.failureMode}</div>
            <div className="text-[10px] text-slate-500 pt-1 flex items-center gap-1">
              <ShieldAlert className="w-3 h-3 text-amber-400" /> Prevent via runbooks & shift QA
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
