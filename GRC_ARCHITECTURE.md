# GRC OS — Enterprise Governance, Risk & Compliance Architecture

## 1. Architectural Integration Principle
**GRC OS** is built as a native extension of **SOC LEAD OS + SOC LEAD ACADEMY** inside `soc-lead-os/`, preserving 100% of existing SOC operational modules, Academy curricula, 14 SOC Tooling Labs, authentication, RBAC, audit logging, and Cloudflare Workers + D1 serverless deployment.

- **Single Shared Enterprise Core (Meridian FinTech):** Zero duplicated asset, incident, vulnerability, user, Jira, or audit tables.
- **Database Compatibility:** Migration `005_grc_os_schema.sql` runs cleanly across Cloudflare D1, local `node:sqlite`, and PostgreSQL 15+.
- **Runtime:** React 19 + TypeScript + Tailwind CSS v4 + ECharts frontend (`client/src/pages/grc/*`), Express API (`server/src/routes/grc.ts` mounted at `/api/grc`) running both locally on Node 24 and 24×7 globally on Cloudflare Workers (`httpServerHandler` + `env.DB` + `env.ASSETS`).

## 2. Interconnected 16-Stage Relational Architecture
Every GRC and SOC record links through explicit foreign keys and `grc_control_mappings`:

```text
Business Objective -> Business Process -> Shared SOC Asset (grc_asset_context)
  -> Threat -> SOC Vulnerability / SOC Incident -> Enterprise Risk (risk_register + grc_risk_details)
  -> Risk Owner -> Control (grc_controls) -> Policy (grc_policies)
  -> Compliance Requirement (9 Frameworks) -> Evidence (grc_evidence) -> Control Test (grc_control_tests)
  -> Audit Finding (grc_audit_findings) -> Unified Remediation Issue + Jira -> Vendor -> Management Review
```

Clicking any node anywhere in GRC OS opens `GrcRelationshipDrawer` (`GET /api/grc/graph?entityType=...&entityId=...`), allowing live graph pivoting across all 15 relational stages.

## 3. Navigation Architecture (All 20 Subsections)
Under **GRC COMMAND CENTER**:
1. `/grc` — GRC Executive Dashboard
2. `/grc/governance` — Governance Management
3. `/grc/risk` — Risk Management (5×5 Assessment Engine)
4. `/grc/compliance` — Compliance Management
5. `/grc/policies` — Policy Management
6. `/grc/controls` — Control Management
7. `/grc/risk-register` — Enterprise Risk Register
8. `/grc/assets` — Asset & Business Context
9. `/grc/vendors` — Vendor Risk Management
10. `/grc/vendor-assessments` — Third-Party Risk Assessment
11. `/grc/audits` — Audit Management
12. `/grc/evidence` — Evidence Management
13. `/grc/issues` — Issues & Remediation
14. `/grc/bcm` — Business Continuity Management
15. `/grc/awareness` — Security Awareness & Training
16. `/grc/privacy` — Privacy & Data Protection
17. `/grc/frameworks` — GRC Framework Library
18. `/grc/reporting` — Reporting & Analytics
19. `/grc/academy` — GRC Learning Academy
20. `/grc/simulators` — GRC Simulation Center

## 4. Security, RBAC & Audit Trail
- Existing JWT authentication (`authenticate`) protects all `/api/grc/*` endpoints.
- Granular GRC RBAC permissions (`grc:read`, `grc:manage`, `grc:approve`, `grc:audit`) enforce separation of duties across all 7 roles (e.g., `CLIENT_VIEWER` is read-only and receives HTTP `403` on write attempts).
- Every GRC mutation (risk creation/assessment, policy approval, control testing, evidence review, audit finding issuance, vendor assessment, SOC-to-GRC sync) writes an immutable entry to existing `audit_logs`.
