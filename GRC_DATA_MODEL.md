# GRC OS — Enterprise Data Model (`005_grc_os_schema.sql`)

## 1. Reuse of Existing SOC LEAD OS Tables (Zero Duplication)
| Existing Table | How GRC OS Extends / Reuses It |
|---|---|
| `users` & `roles` | Shared workforce directory, policy acknowledgements, awareness completion, RBAC (`grc:read/manage/approve/audit`). |
| `assets` | 1:1 extended by `grc_asset_context` (`asset_id PRIMARY KEY REFERENCES assets(id)`) with Business Owner, CIA, RTO/RPO, Geo, Vendor, Regulatory scope. |
| `risk_register` | 1:1 extended by `grc_risk_details` (`risk_id PRIMARY KEY REFERENCES risk_register(id)`) with Cause/Event/Consequence, 5×5 Inherent/Residual scores, Appetite, Treatment & Approval. |
| `incidents` | Linked directly to `grc_risk_details`, `grc_data_breaches`, `grc_evidence`, and `grc_issues` via SOC-to-GRC workflows. |
| `vulnerabilities` | Linked directly to `grc_risk_details`, `assets`, and `grc_issues`. |
| `jira_tickets` | Auto-created by Audit Findings (`AUD-F*`), Unified Issues (`ISS-*`), and SOC-to-GRC syncs. |
| `netskope_events` | Correlated into `grc_vendors` and `grc_vendor_assessments` for Shadow IT & Third-Party incidents. |
| `audit_logs` | Single immutable audit trail capturing all SOC + GRC mutations. |

## 2. GRC Relational Entity Catalog (34 New Tables)
- **Organization & Business Context:** `grc_organizations`, `grc_org_nodes`, `grc_business_objectives`, `grc_business_processes`, `grc_asset_context`
- **Governance:** `grc_committees`, `grc_raci_matrix`, `grc_management_decisions`, `grc_governance_meetings`
- **Risk Management:** `grc_threats`, `grc_risk_details`, `grc_risk_assessments`, `grc_kris`
- **Policy Management:** `grc_policies`, `grc_policy_acknowledgements`, `grc_exceptions`
- **Compliance & Controls:** `grc_frameworks`, `grc_framework_requirements`, `grc_controls`, `grc_control_mappings` (explicit M:N join connecting Controls ↔ Risks, Policies, Framework Requirements, Assets), `grc_control_tests`, `grc_evidence`
- **Third-Party Risk:** `grc_vendors`, `grc_vendor_assessments`
- **Audit & Unified Remediation:** `grc_audits`, `grc_audit_findings`, `grc_issues`
- **Resilience, Awareness & Privacy:** `grc_bia_records`, `grc_bc_tests`, `grc_awareness_campaigns`, `grc_privacy_inventory`, `grc_data_breaches`
- **Learning & Simulators:** `grc_academy_progress`, `grc_simulator_runs`

## 3. Cloudflare D1 Compatibility
- Generated & verified in `database/d1-schema.sql` (5 migrations) and `database/d1-seed.sql` (441 rows across 70 tables) with strict `PRAGMA foreign_keys = ON` replay validation.
