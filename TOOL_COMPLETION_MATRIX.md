# SOC LEAD OS — Complete SOC Tooling Lab Completion Matrix

**Platform:** SOC LEAD OS + SOC LEAD ACADEMY + Complete SOC Tooling Lab Environment  
**Verification Date:** 2026-12-01  
**Automated Test Suite Status:** **15 / 15 PASS** (`server/tests/workflows.test.ts` — 0 failures)  
**Backend Production Build:** **PASS** (`tsc -p tsconfig.json` → `server/dist/`, 0 errors)  
**Database Migrations:** **APPLIED** (`001_initial_schema.sql`, `002_views_and_indexes.sql`, `003_academy_schema.sql`, `004_tooling_labs_schema.sql`)

---

## 1. Mandatory 14-Tool Verification Matrix

| # | Mandatory Tool | Workspace Route | Implemented Interactive Functionality | Guided Labs Implemented | Live SOC Module Linkage | Integration Status (Honest Policy) | Automated Test Verification |
|---|---|---|---|---|---|---|---|
| 1 | **Sumo Logic** | `/tools/sumo-logic` | Log sources & 7 collectors, raw JSON event explorer, field extraction, live query editor (`_sourceCategory`, `where`, `count by`, `sort by`), time ranges, Scheduled Searches, Monitors, Tuning Rules, Dashboards, Cloud SIEM Signals & Entity Insights | 7 labs (Failed login, Brute-force, Privileged account, Suspicious IP, Correlated events, Rule tuning, SOC dashboard) | Promotes raw logs directly into live `alerts` table (Module 02) & saves persisted `sumo_saved_artifacts` | `SIMULATED` (`connected: false`) | **PASS** (Test #13, #14) |
| 2 | **Wiz** | `/tools/wiz` | Multi-account posture dashboard, cloud asset inventory, interactive 4-hop Security Graph & Toxic Attack Paths, category/severity filters, identity/exposure/workload investigation, remediation tracking | 6 labs (Public S3, Excessive IAM, Vulnerable EC2/IMDSv1, Internet-exposed SG, Attack-path analysis, Cloud risk prioritization) | Syncs directly with `cloud_findings` (Module 03) & `assets` | `SIMULATED` (`connected: false`) | **PASS** (Test #13) |
| 3 | **Netskope** | `/tools/netskope` | SWG / CASB / DLP / Shadow IT telemetry explorer, Cloud Confidence Index (CCI) app discovery, file upload & user/device context, Block/Coach policy actions | 6 labs (Unauthorized cloud upload, Sensitive exfiltration, Shadow IT, Risky SaaS, DLP violation, SWG malware) | Escalates confirmed DLP/CASB events directly into live `incidents` & `jira_tickets` (Module 05) | `SIMULATED` (`connected: false`) | **PASS** (Test #13) |
| 4 | **Rapid7 InsightVM** | `/tools/rapid7` | Asset discovery & inventory, on-demand simulated vulnerability scanning, scan history, CVE/CVSS + Real Risk scoring (0–1000), overdue aging, Jira remediation creation, verification rescanning | 6 labs (Scan assets, Critical CVEs, Investigate CVE, Prioritize & Jira, Track overdue, Verify fixed) | Reads/writes live `vulnerabilities` (Module 04), `rapid7_scans`, and `jira_tickets` | `SIMULATED` (`connected: false`) | **PASS** (Test #13) |
| 5 | **GitHub Advanced Security (GHAS)** | `/tools/github-security` | Repository inventory, CodeQL code scanning, Secret scanning, Dependabot alerts, PR security review numbers, vulnerable source code viewer, developer ownership & verified closure | 6 labs (Hardcoded credential, SQL injection, Insecure dependency, Code scanning triage, Secret exposure, Remediation verification) | Persists `ghas_appsec_findings`, creates linked `SEC-*` `jira_tickets`, logs to `audit_logs` | `SIMULATED` (`connected: false`) | **PASS** (Test #13) |
| 6 | **AWS IAM** | `/tools/aws-security` | IAM Users, Groups, Roles (ExternalId checks), JSON Policy Explorer, Access Keys (rogue & >90d aged), MFA compliance, simulated DenyAll quarantine & key revocation | Covered in AWS Labs 1, 3, 6 (Unauthorized IAM, Excessive privileges, Suspicious access keys) | Syncs simulated remediation to `cloud_findings` (Module 03) & immutable `audit_logs` | `SIMULATED` (`connected: false`) | **PASS** (Test #13) |
| 7 | **AWS CloudTrail** | `/tools/aws-security` | Multi-account CloudTrail Event Explorer with search/filter across `AttachUserPolicy`, `CreateAccessKey`, `GetSecretValue`, `PutBucketPolicy`, `ConsoleLogin` (Root/No-MFA) | Covered in AWS Lab 2 (Analyze CloudTrail events) & Cross-Tool Scenario 1 | Correlated with Sumo Logic `prod/aws/cloudtrail`, `alerts`, and `incidents` | `SIMULATED` (`connected: false`) | **PASS** (Test #13) |
| 8 | **AWS Cloud Security Services** | `/tools/aws-security` | Multi-account console covering EC2 (IMDSv1/v2), S3 permissions & Public Access Block, VPC, Security Groups (`0.0.0.0/0` visualizer), Network ACLs, KMS rotation, CloudWatch alarms, AWS Config rules, GuardDuty findings, Security Hub score | Covered in AWS Labs 4, 5, 7 (Public S3, Insecure SGs, Prioritize GuardDuty/Config/Security Hub) | Syncs simulated S3/SG fixes to `cloud_findings` & `audit_logs` | `SIMULATED` (`connected: false`) | **PASS** (Test #13) |
| 9 | **Jira Service Management** | `/tools/jira` | Project separation (`SOC-*` Incident vs `SEC-*` Engineering), create P1/Vuln/Cloud/Change tickets, workflow transitions, assignee/priority updates, comments & evidence attachments, Weekly Security Ticket Report | 7 labs (Create P1 incident, Assign L2, Escalate, Create vuln ticket, Track engineering, Verify closure, Weekly report) | Directly backed by live shared `jira_tickets` + `jira_ticket_comments` used across Incidents, Alerts & Vulns | `SIMULATED` (`connected: false`) | **PASS** (Test #13) |
| 10 | **Python SOC Automation** | `/tools/python` | Interactive Python code editor with 7 preloaded projects, live DB datasets (`siem_alerts`, `incidents_data`, `sla_policies`, `vulnerabilities_csv`, `auth_logs_raw`), strict sandbox guard blocking OS/subprocess/network imports | 7 projects/labs (SIEM parser, IP enrichment, Regex failed login detector, UTC SLA breach detector, Vuln aging CSV, Daily SOC report, CISO incident summary) | Executes directly against live SOC LEAD OS database snapshots | `SANDBOXED_SIM` | **PASS** (Test #14) |
| 11 | **Linux Security Operations** | `/tools/linux` | Browser terminal connected to simulated compromised bastion `prod-bastion-01` supporting all 17+ required commands (`ls`, `cd`, `cat`, `grep`, `awk`, `sed`, `find`, `ps`, `top`, `netstat`, `ss`, `ip`, `journalctl`, `systemctl`, `chmod`, `chown`, `useradd`, `passwd`) + pipe chaining | 5 labs (Failed SSH auth, Suspicious processes, System logs/services, Unauthorized `svc_backdoor` account, Network C2 socket) | Linked into Cross-Tool Scenario 4 (`Compromised Linux Server`) & Sumo Logic `corp/auth/ssh` | `SANDBOXED_SIM` | **PASS** (Test #14) |
| 12 | **Networking & Security Protocols** | `/tools/networking` | Interactive enterprise topology & packet flow visualizer, OSI L2–L7 SOC artifact matrix, filterable Firewall Log Explorer, DNS Query & Tunneling Explorer, TCP Connection & TLS Visualizer | 4 labs (DNS tunneling detection, Firewall C2 port 4444, Lateral SMB 445 sweep, TLS & Packet flow) | Correlated with Linux bastion (`10.42.18.10`), Finance endpoint (`10.18.94.42`), and SIEM alerts | `SIMULATED` | **PASS** (Test #14) |
| 13 | **SAST** | `/tools/sast-dast` | Static source-code inspection for SQLi (`CWE-89`), DOM XSS (`CWE-79`), Hardcoded Secrets (`CWE-798`), Weak MD5/AES-ECB Crypto (`CWE-327`), validation & developer Jira assignment | Covered in AppSec Lab 1 & Cross-Tool Scenario 5 | Persists `ghas_appsec_findings` & creates live `SEC-*` `jira_tickets` | `SIMULATED` | **PASS** (Test #13, #14) |
| 14 | **DAST** | `/tools/sast-dast` | Safe simulated runtime web/API OWASP Top 10 scanner (`https://api.meridianfintech.com`), HTTP request/response payload capture for SSRF (`169.254.169.254` IMDS), missing HSTS/CSP headers, weak TLS 1.1 | Covered in AppSec Labs 2 & 3 & Cross-Tool Scenario 5 | Correlated with `VULN-304`, `WIZ-7714`, `jira_tickets`, and `audit_logs` | `SIMULATED` | **PASS** (Test #14) |

---

## 2. End-to-End Cross-Tool Enterprise Scenarios (Part 4)

| Scenario | Steps | Tools Orchestrated | Persistence & Verification |
|---|---|---|---|
| **Scenario 1 — AWS IAM Compromise** | 10 steps | AWS CloudTrail → Sumo Logic → SIEM Ops → Wiz CSPM → Jira → Team → Incident Command → Client Handoff → Closure | Persisted in `cross_tool_scenarios` (**PASS** Test #15) |
| **Scenario 2 — Cloud Data Exfiltration** | 8 steps | Netskope DLP → Sumo Logic → SIEM Ops → Netskope Block → Incident Command → Forensic Evidence → CISO/Legal → Closure | Persisted in `cross_tool_scenarios` (**PASS** Test #15) |
| **Scenario 3 — Critical Vulnerability** | 8 steps | Rapid7 InsightVM → GHAS → Vulnerability Mgmt → Jira → Engineering → SOC Lead Follow-Up → Verification Rescan → Closure | Persisted in `cross_tool_scenarios` (**PASS** Test #15) |
| **Scenario 4 — Compromised Linux Server** | 8 steps | Linux Auth Logs → Sumo Logic → Linux Terminal (`ps`/`ss`/`crontab`) → Networking Firewall → Team Assignment → Incident → SLA → Shift Handover | Persisted in `cross_tool_scenarios` (**PASS** Test #15) |
| **Scenario 5 — Secure Code Failure** | 7 steps | GHAS → SAST → DAST → Jira → Remediation → Security Validation → Verified Closure | Persisted in `cross_tool_scenarios` (**PASS** Test #15) |

---

## 3. Unified Tool Integration Engine Audit (Part 3)

Route: `/tools/integrations` (`GET /api/tools/integration-center`)

- Displays **Tool Name, Purpose, Integration Status, Authentication Status, Last Synchronization, Events Received (live DB count), Errors, Data Source, and Simulation/Live Mode** for all 8 enterprise connectors (`Sumo Logic`, `Wiz`, `Netskope`, `Rapid7`, `GitHub Advanced Security`, `AWS IAM`, `AWS CloudTrail`, `Jira`).
- Strictly enforces the honesty policy: **zero connectors report `CONNECTED` until authenticated and verified against a real vendor API** (verified in Test #15).
