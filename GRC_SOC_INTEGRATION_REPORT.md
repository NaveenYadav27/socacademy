# GRC ↔ SOC Lead OS Operational Integration Report

## 1. Shared Enterprise Architecture
GRC OS and SOC Lead OS operate on the **exact same database records** for Meridian FinTech (`assets`, `incidents`, `vulnerabilities`, `cloud_findings`, `risk_register`, `jira_tickets`, `netskope_events`, `users`, `audit_logs`).

## 2. Verified Live End-to-End SOC-to-GRC Workflows (`/grc/simulators` & `/api/grc/integrations/*`)

### Workflow 1 — Security Incident (`POST /api/grc/integrations/soc-incident`)
1. Reads active SOC Incident (e.g., `INC-2026-101` AWS IAM Compromise).
2. Matches affected Enterprise Risk (`RSK-001`) via linked incident/asset and recalculates residual risk using 5×5 scoring.
3. Flags mapped preventive control (`CTL-001`) to `REMEDIATION` / `PARTIALLY_EFFECTIVE` for re-testing.
4. Auto-attaches SOC Forensic Incident Package (`EVD-SOC-*`) to `grc_evidence` (`IN_REVIEW`).
5. Opens Unified Remediation Issue (`ISS-SOC-*`) linked to existing `jira_tickets`.
6. Queues Executive Management Review (`DEC-INC-*`) for CISO/ISSC sign-off and records `SOC_INCIDENT_TO_GRC_SYNC` in `audit_logs`.

### Workflow 2 — Critical Vulnerability (`POST /api/grc/integrations/soc-vulnerability`)
1. Reads live Rapid7/GHAS Vulnerability (`CVE-2025-21904` / `vln-101`).
2. Resolves shared SOC Asset (`ast-app-portal`) & linked Enterprise Risk (`RSK-003`).
3. Re-evaluates vulnerability control `CTL-007` and updates risk score.
4. Creates tracked Engineering Remediation Issue (`ISS-VLN-*`) linked to Jira and logs `SOC_VULNERABILITY_TO_GRC_SYNC` in `audit_logs`.

### Workflow 3 — Third-Party Vendor Security Incident (`POST /api/grc/integrations/soc-vendor`)
1. Reads live Netskope SSE/CASB/DLP Event (`NSK-8801` — 4.8 GB encrypted ledger upload to Mega.nz).
2. Identifies Vendor (`VND-007` / Shadow IT) and escalates status to `RESTRICTED` (Residual Risk ≥ 18/25).
3. Opens emergency `grc_vendor_assessments` record flagging DPA, breach SLA, and affected Business Processes.
4. Creates Remediation Issue (`ISS-VND-*`) for CISO/Procurement and logs `SOC_VENDOR_INCIDENT_TO_GRC_SYNC` in `audit_logs`.

## 3. Global GRC KPI Ribbon
Every operational SOC tab, Academy tab, Tooling Lab, and GRC tab displays the live database-computed GRC KPI bar (`Compliance %`, `Open Risks`, `Controls %`, `Audit Ready %`, `SLA Policy %`, `Exceptions`, and `SOC2 / ISO27001 / NISTCSF / CISAWS` badges) updated immediately upon any SOC or GRC workflow action.
