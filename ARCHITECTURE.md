# SOC LEAD OS — Enterprise Architecture & Data Model

## 1. Architectural Overview

SOC LEAD OS is an interconnected enterprise Security Operations Leadership & Command Platform built on a modular full-stack architecture:

- **Frontend**: React 19, Vite, TypeScript, Tailwind CSS v4, Apache ECharts, Lucide React icons.
- **Backend**: Node.js (v24), Express, TypeScript, modular service & route layers, PDFKit & CSV live report generation.
- **Persistence**: Dual-engine relational database adapter supporting **PostgreSQL / Supabase** (`DATABASE_URL=postgresql://...`) and zero-configuration local **SQLite** (`node:sqlite` backed by `data/soc-lead-os.db`), executing a shared relational schema and migrations.
- **Shared Event & Correlation Model**: All security telemetry (SIEM Alerts, AWS CloudTrail, Wiz CSPM, Netskope DLP, Rapid7/GHAS Vulnerabilities, Jira Tickets, Incidents, Handovers, SLA Timers, Audit Logs) shares foreign keys and a unified `EventBus` so every workflow state transition propagates deterministically across all 12 modules and the `MY SOC SHIFT` workspace.

```mermaid
flowchart LR
    SIM[Simulation Engine / Adapters] --> BUS[Shared Operational Event Bus]
    BUS --> SIEM[SIEM Alerts]
    BUS --> CLOUD[AWS & Wiz Findings]
    BUS --> VULN[Vulnerabilities]
    SIEM -->|Escalation / Criteria| INC[Incident Command]
    CLOUD -->|Correlated Risk| INC
    INC --> SLA[SLA Engine]
    SIEM --> SLA
    VULN --> SLA
    INC --> HO[Shift Handovers]
    SIEM --> HO
    INC --> MET[Live Metrics & Analytics]
    SLA --> MET
    TEAM[Team & Workload] <--> SIEM
    TEAM <--> INC
    RBAC[Auth & RBAC] --> AUDIT[Immutable Audit Log]
```

## 2. Shared Relational Data Model

Core persistent entities stored in `database/schema.sql`:

| Table | Purpose | Cross-Module Links |
|---|---|---|
| `roles` / `users` | 7 RBAC roles + 11 SOC team profiles (India & US shifts), availability, onboarding, training | Referenced by all assignments, audit logs, handovers |
| `sla_policies` | Configurable P1–P4 Acknowledgement, Triage, Escalation & Resolution targets | Drives live SLA calculations across alerts, incidents & vulns |
| `assets` | Enterprise AWS, endpoint, app & repo assets with criticality and owner | Linked to alerts, cloud findings, vulns, incidents |
| `alerts` | Sumo Logic SIEM alerts, MITRE ATT&CK, enrichment, raw JSON, correlation group, workflow | Links to `users`, `assets`, `incidents`, `jira_tickets` |
| `incidents` | Full incident records (lifecycle, IOCs, evidence, timeline, comms, escalations, PIR) | Links to `alerts`, `users`, `assets`, `jira_tickets` |
| `cloud_findings` | AWS IAM/CloudTrail/S3/EC2/Root + Wiz CSPM findings, exceptions & posture | Links to `assets`, `users`, `incidents` |
| `vulnerabilities` | Rapid7, GHAS, SAST, DAST findings with CVE/CVSS & remediation workflow | Links to `assets`, `users`, `jira_tickets` |
| `jira_tickets` | Linked operational / engineering remediation tickets | Links to alerts, incidents, vulns |
| `runbooks` & `runbook_executions` | 9 full 10-section runbooks + live execution tracking & SOC Lead approvals | Links to `alerts`, `incidents`, `users` |
| `shift_handovers` | India↔US handovers auto-compiled from live unresolved work + checklists & sign-off | Aggregates live `incidents`, `alerts`, `vulnerabilities` |
| `shift_tasks` | Persisted `MY SOC SHIFT` start/during/end shift daily checklist | Links to active shift and live module states |
| `coaching_notes` | SOC Lead analyst performance & coaching feedback | Links to `users` |
| `client_profile`, `client_stakeholders`, `client_reviews`, `risk_register`, `client_actions`, `client_reports` | Client governance, WBR/MBR/QBR, risks, decisions, exported reports | Aggregates live posture, SLA, incident & vuln metrics |
| `audit_logs` | Immutable record of logins, assignments, severity changes, escalations, approvals, closures, exports | Links to `users` and target `record_id` |
| `simulation_state` | Persisted simulation status, active scenario, speed, generated counters | Drives `SimulationEngine` |

## 3. Role-Based Access Control (RBAC)

| Role | View Ops | Triage Alerts | Assign/Reassign | Escalate | Approve Response | Config SLA | Manage Team/Coaching | Client Governance / Export | Manage Users / Audit |
|---|---|---|---|---|---|---|---|---|---|
| `ADMINISTRATOR` | Full | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Full |
| `SOC_LEAD` | Full | Yes | Yes | Yes | Yes | Yes | Yes | Yes | View Audit |
| `IR_LEAD` | Full | Yes | Yes | Yes | Yes | No | Limited | Yes | View Audit |
| `L3_ENGINEER` | Ops | Yes | Self/L2 | Yes | Request | No | No | Read | Self |
| `L2_ANALYST` | Ops | Yes | Self | Yes | Request | No | No | Read | Self |
| `L1_ANALYST` | Ops | Yes | Self | To L2 | No | No | No | No | Self |
| `CLIENT_VIEWER` | Exec/Client | No | No | No | Approve Risk | No | No | Read/Export | No |

## 4. Integration Readiness Boundary

All 8 external adapters (`Sumo Logic`, `Wiz`, `Netskope`, `Rapid7`, `GitHub Advanced Security`, `AWS IAM`, `AWS CloudTrail`, `Jira REST API`) implement a strict `IntegrationAdapter` contract. By default every adapter reports `mode: "SIMULATED"` and `connected: false` until valid credentials are supplied via environment variables and connectivity verification succeeds.
