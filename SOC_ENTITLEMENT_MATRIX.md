# SOC Academy — Authoritative Course-to-Resource Entitlement Matrix

Every protected endpoint in `socacademy.cyberbodha.com` enforces live server-side course entitlement verification against `POST auth.cyberbodha.com/api/v1/entitlements/verify` (see `server/src/middleware/entitlements.ts`).

## 1. SOC Lead Academy Modules, Concepts, Labs & Assessments (`/api/academy/*`)

| Resource / API | Level | `soc-l1-analyst` | `soc-l2-analyst` | `soc-l3-engineer` | `soc-analyst-professional` | `siem-engineering-operations` | `soc-lead-program` | `soc-grc-governance` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `mod-00`, `mod-01` (`foundations`, concepts, labs) | L1 | **ALLOW** | DENY | DENY | **ALLOW** | DENY | **ALLOW** | DENY |
| `mod-02` (`siem`, Sumo Logic concepts, labs) | L2 | DENY | **ALLOW** | DENY | **ALLOW** | **ALLOW** | **ALLOW** | DENY |
| `mod-06` (Netskope), `mod-07` (Jira), `mod-12` (Python) | L2 | DENY | **ALLOW** | DENY | **ALLOW** | DENY | **ALLOW** | DENY |
| `mod-03` (IR), `mod-04` (AWS/Wiz), `mod-05` (Vuln Mgmt) | L3 | DENY | DENY | **ALLOW** | **ALLOW** | DENY | **ALLOW** | DENY |
| `mod-08`, `mod-09`, `mod-11` (Team/SLA/Shift) | L4 | DENY | DENY | DENY | DENY | DENY | **ALLOW** | DENY |
| `mod-10` (Client Governance) | L5 | DENY | DENY | DENY | DENY | DENY | **ALLOW** | DENY |
| `mod-13` & `POST /api/academy/capstone/evaluate` | L6 | DENY | DENY | DENY | DENY | DENY | **ALLOW** | DENY |
| `/overview`, `/labs`, `/interview`, `/certifications`, `/report/pdf` | Filtered | **ALLOW (L1 filtered)** | **ALLOW (L2 filtered)** | **ALLOW (L3 filtered)** | **ALLOW (L1–L3 filtered)** | **ALLOW (mod-02 filtered)** | **ALLOW (All L1–L6)** | **DENY (403)** |

## 2. SOC Tooling Labs (`/api/tools/*`)

| Tool / Workspace API | `soc-l1-analyst` | `soc-l2-analyst` | `soc-l3-engineer` | `soc-analyst-professional` | `siem-engineering-operations` | `soc-lead-program` | `soc-grc-governance` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `sumo-logic` (`/sumo/*`, `/catalog/sumo-logic`) | **ALLOW** | **ALLOW** | DENY | **ALLOW** | **ALLOW** | **ALLOW** | DENY |
| `linux`, `networking`, `jira` | **ALLOW** | **ALLOW** | DENY | **ALLOW** | DENY | **ALLOW** | DENY |
| `netskope`, `python` | DENY | **ALLOW** | DENY | **ALLOW** | DENY | **ALLOW** | DENY |
| `wiz`, `aws-security`, `rapid7`, `github-security`, `sast-dast` | DENY | DENY | **ALLOW** | **ALLOW** | DENY | **ALLOW** | DENY |
| `cross-scenarios`, `integration-center` | DENY | **ALLOW** | **ALLOW** | **ALLOW** | DENY | **ALLOW** | DENY |
| `GET /api/tools/hub` | **Filtered (4 tools)** | **Filtered (6 tools)** | **Filtered (5 tools)** | **All 11 tools** | **Filtered (1 tool: Sumo)** | **All 11 tools** | **DENY (403)** |
| Any unmatched `/api/tools/*` or unknown tool/module/concept/lab/subsection | **DENY (403 fail-closed)** | **DENY (403 fail-closed)** | **DENY (403 fail-closed)** | **DENY (403 fail-closed)** | **DENY (403 fail-closed)** | **DENY (403 fail-closed)** | **DENY (403 fail-closed)** |

> **Subsection & Fail-Closed Guarantees:**
> - `requiredCoursesForSubsection()` computes the **strict intersection** across all constituent modules (never a union), preventing partial-module entitlement from unlocking an entire subsection.
> - `/api/academy/overview`, `/api/academy/subsection/:slug`, `/api/academy/modules/:moduleId`, and `/api/academy/labs` filter `conceptProgressMap`, `labSubmissionsMap`, and `latestCapstone` strictly to authorized modules.
> - `resolveRequiredCoursesForToolRequest()` uses anchored route patterns and **fails closed (`[]` → HTTP `403`, `unmapped_resource_denied`)** on any unmatched path or unknown tool ID.

## 3. SOC Operational Command Center & GRC Isolation

| API Surface | Any Active SOC Track (`L1`, `L2`, `L3`, `Analyst`, `SIEM`, `Lead`) | `soc-grc-governance` Only | No Active Enrollment / Revoked / Expired |
| :--- | :---: | :---: | :---: |
| SOC Ops (`/api/dashboard`, `/api/shift`, `/api/alerts`, `/api/cloud`, `/api/vulnerabilities`, `/api/incidents`, `/api/team`, `/api/handovers`, `/api/sla`, `/api/client`, `/api/runbooks`, `/api/analytics`, `/api/simulation`, `/api/integrations`) | **ALLOW** | **DENY (403)** | **DENY (403)** |
| Enterprise GRC OS, 18-Module GRC Academy, 8 Simulators, GRC PDF Export (`/api/grc/*`) | **DENY (403)** | **ALLOW** | **DENY (403)** |
| Audit Trail (`/api/audit/*`) | **DENY (403 — requires `audit:read`)** | **DENY (403)** | **DENY (403)** |

## 4. Staff Role Bypass & RBAC Separation

| OIDC Role | Mapped Local RBAC Role | Course Entitlement Bypass | `/api/audit/logs` (`audit:read`) | `/api/auth/switch-persona` |
| :--- | :--- | :---: | :---: | :---: |
| `student` | `L1_ANALYST` | **NO** (strictly enforced per matrix above) | **DENY (403)** | **DENY (403 + Audit)** |
| `instructor` | `SOC_LEAD` | **YES** (`bypass_role: instructor` for teaching SOC & GRC) | **ALLOW** (`SOC_LEAD` has `audit:read`) | **DENY (403 — Admin only for OIDC)** |
| `admin` | `ADMINISTRATOR` | **YES** (`bypass_role: admin`) | **ALLOW** | **ALLOW** |
| Legacy local operators (`LEGACY_DEMO_AUTH_ENABLED=true`) | Seeded role (`SOC_LEAD`, `L1_ANALYST`, `CLIENT_VIEWER`, etc.) | Legacy mode preserved for existing operator/demo workflows | Enforced via RBAC permissions | Allowed in legacy mode only |
