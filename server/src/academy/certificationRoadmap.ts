export interface CertificationTrack {
  id: string;
  stage: number;
  stageName: string;
  code: string;
  name: string;
  vendor: string;
  focus: string;
  targetTimeline: string;
  alignedAcademyModules: string[];
  whyItMattersForSocLead: string;
  keyDomains: string[];
  practicalReadinessChecks: string[];
}

export const CERTIFICATION_ROADMAP: CertificationTrack[] = [
  {
    id: 'cert-1',
    stage: 1,
    stageName: 'Stage 1 · SOC Operations & Blue-Team Foundations (Months 1–2)',
    code: 'BTL1 / CySA+',
    name: 'CompTIA CySA+ (CS0-003) & Blue Team Level 1',
    vendor: 'CompTIA / Security Blue Team',
    focus: 'Alert triage, SIEM log analysis, threat intelligence, vulnerability management, and NIST incident response execution.',
    targetTimeline: 'Weeks 1–8',
    alignedAcademyModules: ['MODULE 00', 'MODULE 01', 'MODULE 02', 'MODULE 05'],
    whyItMattersForSocLead:
      'Establishes rock-solid credibility with L1/L2 analysts when auditing investigations, validating CVEs, and coaching triage quality.',
    keyDomains: ['Security Operations & Monitoring', 'Vulnerability Management', 'Incident Response Management', 'Reporting & Communication'],
    practicalReadinessChecks: ['Complete Academy Levels 1 & 2', 'Pass LAB-00, LAB-02, LAB-05'],
  },
  {
    id: 'cert-2',
    stage: 2,
    stageName: 'Stage 2 · SIEM, Cloud & Tool Mastery (Months 3–4)',
    code: 'AWS SAA / SCS + Sumo Logic Cert',
    name: 'AWS Certified Security – Specialty & Sumo Logic Cloud SIEM Pro',
    vendor: 'Amazon Web Services / Sumo Logic',
    focus: 'AWS IAM least privilege, CloudTrail forensics, VPC/KMS/S3 guardrails, GuardDuty/Security Hub, and Sumo Logic Cloud SIEM engineering.',
    targetTimeline: 'Weeks 9–16',
    alignedAcademyModules: ['MODULE 02', 'MODULE 04', 'MODULE 06', 'MODULE 12'],
    whyItMattersForSocLead:
      'Enterprise FinTech and SaaS SOC Leads spend >50% of escalations on AWS IAM, CloudTrail, Wiz CSPM, and Sumo Logic detection pipelines.',
    keyDomains: ['AWS IAM & Identity Federation', 'CloudTrail / GuardDuty Threat Detection', 'Infrastructure & Data Protection (VPC/S3/KMS)', 'Sumo Logic Search, FERs & Insights'],
    practicalReadinessChecks: ['Complete Academy Level 3', 'Pass LAB-04 (AWS/Wiz) & LAB-12 (Python Automation)'],
  },
  {
    id: 'cert-3',
    stage: 3,
    stageName: 'Stage 3 · Incident Command & Advanced DFIR (Months 5–6)',
    code: 'GCIH / BTL2',
    name: 'GIAC Certified Incident Handler (GCIH) or Blue Team Level 2',
    vendor: 'SANS / GIAC',
    focus: 'Commanding P1 ransomware, credential theft, PowerShell forensics, cloud compromise, and threat-hunting containment.',
    targetTimeline: 'Weeks 17–24',
    alignedAcademyModules: ['MODULE 03', 'MODULE 06', 'MODULE 07'],
    whyItMattersForSocLead:
      'Gold-standard validation that you can step into a live P1 war room, command L3/IR responders, and contain adversaries under pressure.',
    keyDomains: ['Incident Handling & Command Process', 'Endpoint/PowerShell/Memory Forensics', 'Network & Cloud Containment', 'Post-Incident Root Cause Analysis'],
    practicalReadinessChecks: ['Pass LAB-03 (P1 Incident Command) & LAB-06 (Netskope Exfiltration)'],
  },
  {
    id: 'cert-4',
    stage: 4,
    stageName: 'Stage 4 · SOC Leadership, SLA Governance & Executive Delivery (Months 7–9)',
    code: 'GSOM / CISM',
    name: 'ISACA CISM (Certified Information Security Manager) / GIAC GSOM',
    vendor: 'ISACA / SANS',
    focus: '24×7 SOC team management, SLA/KPI governance, risk registers, WBR/MBR/QBR executive reporting, audit evidence, and stakeholder leadership.',
    targetTimeline: 'Months 7–9',
    alignedAcademyModules: ['MODULE 08', 'MODULE 09', 'MODULE 10', 'MODULE 11', 'MODULE 13'],
    whyItMattersForSocLead:
      'Bridges technical SOC mastery to CISO-level trust, client contract governance, offshore/onshore team leadership, and promotion to SOC Manager / Director.',
    keyDomains: ['Information Security Governance', 'Risk Management & Risk Registers', 'Security Program & Service Delivery (SLAs/KPIs)', 'Incident Management Governance'],
    practicalReadinessChecks: ['Complete Academy Levels 4, 5 & 6', 'Pass 12-Step Enterprise Capstone >= 80%', 'Score >= 80% on Mock Interview'],
  },
];
