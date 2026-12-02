# GRC Lab & Simulator Completion Matrix

## 1. Module 00 — 7 Beginner Hands-On Labs (`/grc/academy` → Module 00 Tab)
| # | Lab Title | Objective | Validation & Persistence | Linked Operational Route |
|---|---|---|---|---|
| 1 | Classify Governance, Risk & Compliance Activities | Distinguish G vs R vs C in real company actions | Persisted in `grc_academy_progress` | `/grc/governance` |
| 2 | Create a Structured Risk Statement | Connect Cause + Threat/Event + Business Consequence | Persisted in `grc_academy_progress` | `/grc/risk` |
| 3 | Calculate Likelihood & Impact (5×5 Matrix) | Compute inherent risk vs. risk appetite (<= 10) | Persisted in `grc_academy_progress` | `/grc/risk` |
| 4 | Design a Security Control | Prefer automated preventive AWS SCP guardrails | Persisted in `grc_academy_progress` | `/grc/controls` |
| 5 | Identify Required Audit Evidence | Recognize policies alone never prove effectiveness | Persisted in `grc_academy_progress` | `/grc/evidence` |
| 6 | Connect a Cloud Incident to a GRC Risk | Link SOC INC-2026-101 to RSK-001, CTL-001 & ISSC | Persisted in `grc_academy_progress` | `/grc/simulators` |
| 7 | Present a Risk to Management | Brief executives on impact, appetite, and decisions | Persisted in `grc_academy_progress` | `/grc/reporting` |

## 2. All 8 Interactive GRC Simulators (`/grc/simulators`)
| # | Simulator | Inputs & Live Engine Logic | Persistence Table | Automated Test |
|---|---|---|---|---|
| 1 | **Risk Assessment Simulator** | 5×5 L×I, Control Effectiveness %, Treatment Strategy vs. Appetite (<= 10) | `grc_simulator_runs` | **PASS** (Test #17) |
| 2 | **Risk Heatmap & Risk Treatment Simulator** | $250K quarterly remediation budget optimization across 4 above-appetite risks | `grc_simulator_runs` | **PASS** (Test #17) |
| 3 | **Control Design & Effectiveness Simulator** | Preventive/Automated design, sample size vs. exceptions, rejects policy-only assurance | `grc_simulator_runs` | **PASS** (Test #17) |
| 4 | **Compliance Mapping Simulator** | Multi-framework crosswalk + refuses `COMPLIANT` without evidence & test pass | `grc_simulator_runs` | **PASS** (Test #17) |
| 5 | **ITSM / SOC-to-GRC Integration Simulator** | Closed-loop Incident → Risk → Control → Evidence → Jira → CISO Escalation | `grc_simulator_runs` | **PASS** (Test #17) |
| 6 | **Vendor Risk Assessment Simulator** | Data Sensitivity × Criticality + SOC 2/ISO/Pentest/BCP/DPA weighted residual scoring | `grc_simulator_runs` | **PASS** (Test #17) |
| 7 | **Internal Audit Lifecycle Simulator** | Line-3 independence, risk-based sampling, CRITICAL finding & independent validation | `grc_simulator_runs` | **PASS** (Test #17) |
| 8 | **KRI & GRC Maturity Assessment Simulator** | Leading KRI thresholds (Green < Amber < Red) + 6-domain CMMI maturity scoring | `grc_simulator_runs` | **PASS** (Test #17) |
