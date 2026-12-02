-- ==============================================================================
-- SOC LEAD OS — Migration 005: Enterprise GRC Command Center & Learning Academy
-- Fully relational, Cloudflare D1 / SQLite 3 / PostgreSQL 15+ compatible.
-- Reuses existing users, assets, risk_register, incidents, vulnerabilities,
-- cloud_findings, jira_tickets, netskope_events, and audit_logs without duplication.
-- ==============================================================================

-- 1. Organization, Business Objectives & Business Processes (Meridian FinTech)
CREATE TABLE IF NOT EXISTS grc_organizations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  industry TEXT NOT NULL,
  description TEXT NOT NULL,
  risk_appetite_max INTEGER NOT NULL DEFAULT 10,
  risk_tolerance_max INTEGER NOT NULL DEFAULT 14,
  risk_capacity_max INTEGER NOT NULL DEFAULT 20,
  charter_summary TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS grc_org_nodes (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES grc_organizations(id),
  parent_id TEXT,
  title TEXT NOT NULL,
  owner_name TEXT NOT NULL,
  line_of_defense TEXT NOT NULL, -- BOARD, EXECUTIVE, LINE_1, LINE_2, LINE_3
  decision_rights TEXT NOT NULL,
  responsibilities TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS grc_business_objectives (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES grc_organizations(id),
  code TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  executive_sponsor TEXT NOT NULL,
  target_kpi TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ON_TRACK'
);

CREATE TABLE IF NOT EXISTS grc_business_processes (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES grc_organizations(id),
  objective_id TEXT NOT NULL REFERENCES grc_business_objectives(id),
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  department TEXT NOT NULL,
  process_owner TEXT NOT NULL,
  criticality TEXT NOT NULL, -- CRITICAL, HIGH, MEDIUM, LOW
  rto_hours INTEGER NOT NULL DEFAULT 4,
  rpo_hours INTEGER NOT NULL DEFAULT 1,
  dependencies_json TEXT NOT NULL DEFAULT '[]',
  regulatory_scope_json TEXT NOT NULL DEFAULT '[]',
  description TEXT NOT NULL
);

-- 2. Governance Management (Committees, RACI, Decisions, Calendar & Minutes)
CREATE TABLE IF NOT EXISTS grc_committees (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  chair_name TEXT NOT NULL,
  cadence TEXT NOT NULL, -- MONTHLY, QUARTERLY, BIWEEKLY
  charter TEXT NOT NULL,
  members_json TEXT NOT NULL DEFAULT '[]',
  next_meeting_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ACTIVE'
);

CREATE TABLE IF NOT EXISTS grc_raci_matrix (
  id TEXT PRIMARY KEY,
  activity TEXT NOT NULL,
  domain TEXT NOT NULL,
  responsible TEXT NOT NULL,
  accountable TEXT NOT NULL,
  consulted TEXT NOT NULL,
  informed TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS grc_management_decisions (
  id TEXT PRIMARY KEY,
  decision_code TEXT UNIQUE NOT NULL,
  committee_id TEXT REFERENCES grc_committees(id),
  title TEXT NOT NULL,
  decision_type TEXT NOT NULL, -- RISK_ACCEPTANCE, POLICY_APPROVAL, BUDGET, EXCEPTION, STRATEGIC
  rationale TEXT NOT NULL,
  decided_by TEXT NOT NULL,
  linked_entity_type TEXT,
  linked_entity_id TEXT,
  status TEXT NOT NULL DEFAULT 'APPROVED', -- PENDING, APPROVED, REJECTED, EXPIRED
  decision_date TEXT NOT NULL,
  review_due_date TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS grc_governance_meetings (
  id TEXT PRIMARY KEY,
  committee_id TEXT NOT NULL REFERENCES grc_committees(id),
  meeting_title TEXT NOT NULL,
  meeting_date TEXT NOT NULL,
  status TEXT NOT NULL, -- SCHEDULED, COMPLETED, OVERDUE
  minutes_summary TEXT NOT NULL,
  action_items_json TEXT NOT NULL DEFAULT '[]'
);

-- 3. Asset & Business Context Extension (1:1 with existing SOC `assets`)
CREATE TABLE IF NOT EXISTS grc_asset_context (
  asset_id TEXT PRIMARY KEY REFERENCES assets(id),
  business_owner TEXT NOT NULL,
  technical_owner TEXT NOT NULL,
  business_process_id TEXT REFERENCES grc_business_processes(id),
  data_classification TEXT NOT NULL, -- RESTRICTED, CONFIDENTIAL, INTERNAL, PUBLIC
  confidentiality_rating INTEGER NOT NULL DEFAULT 3, -- 1-5
  integrity_rating INTEGER NOT NULL DEFAULT 3,       -- 1-5
  availability_rating INTEGER NOT NULL DEFAULT 3,    -- 1-5
  rto_hours INTEGER NOT NULL DEFAULT 4,
  rpo_hours INTEGER NOT NULL DEFAULT 1,
  geographic_location TEXT NOT NULL,
  vendor_id TEXT,
  regulatory_applicability_json TEXT NOT NULL DEFAULT '[]',
  updated_at TEXT NOT NULL
);

-- 4. Threats & Extended Enterprise Risk Details (1:1 with existing `risk_register`)
CREATE TABLE IF NOT EXISTS grc_threats (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL, -- CYBER, CLOUD, INSIDER, THIRD_PARTY, OPERATIONAL, COMPLIANCE
  mitre_mapping TEXT,
  description TEXT NOT NULL,
  typical_likelihood INTEGER NOT NULL DEFAULT 3
);

CREATE TABLE IF NOT EXISTS grc_risk_details (
  risk_id TEXT PRIMARY KEY REFERENCES risk_register(id),
  business_process_id TEXT REFERENCES grc_business_processes(id),
  description TEXT NOT NULL,
  risk_cause TEXT NOT NULL,
  risk_event TEXT NOT NULL,
  business_consequence TEXT NOT NULL,
  threat_ids_json TEXT NOT NULL DEFAULT '[]',
  asset_ids_json TEXT NOT NULL DEFAULT '[]',
  vuln_ids_json TEXT NOT NULL DEFAULT '[]',
  incident_ids_json TEXT NOT NULL DEFAULT '[]',
  likelihood_score INTEGER NOT NULL DEFAULT 3, -- 1-5
  impact_score INTEGER NOT NULL DEFAULT 4,     -- 1-5
  inherent_score INTEGER NOT NULL DEFAULT 12,  -- L * I (1-25)
  control_effectiveness_pct INTEGER NOT NULL DEFAULT 40, -- 0-100
  residual_likelihood INTEGER NOT NULL DEFAULT 2,
  residual_impact INTEGER NOT NULL DEFAULT 4,
  residual_score INTEGER NOT NULL DEFAULT 8,
  appetite_threshold INTEGER NOT NULL DEFAULT 10,
  treatment_strategy TEXT NOT NULL DEFAULT 'MITIGATE', -- MITIGATE, ACCEPT, TRANSFER, AVOID
  approval_status TEXT NOT NULL DEFAULT 'PENDING_APPROVAL', -- PENDING_APPROVAL, APPROVED, ESCALATED
  approved_by TEXT,
  review_date TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS grc_risk_assessments (
  id TEXT PRIMARY KEY,
  risk_id TEXT NOT NULL REFERENCES risk_register(id),
  assessor_name TEXT NOT NULL,
  likelihood_score INTEGER NOT NULL,
  impact_score INTEGER NOT NULL,
  inherent_score INTEGER NOT NULL,
  control_effectiveness_pct INTEGER NOT NULL,
  residual_score INTEGER NOT NULL,
  notes TEXT NOT NULL,
  assessed_at TEXT NOT NULL
);

-- 5. Policy Management (14 enterprise categories)
CREATE TABLE IF NOT EXISTS grc_policies (
  id TEXT PRIMARY KEY,
  policy_code TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  version TEXT NOT NULL DEFAULT '1.0',
  summary TEXT NOT NULL,
  policy_body TEXT NOT NULL,
  owner_name TEXT NOT NULL,
  approver_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PUBLISHED', -- DRAFT, IN_REVIEW, APPROVED, PUBLISHED, EXPIRED
  review_frequency_days INTEGER NOT NULL DEFAULT 365,
  effective_date TEXT NOT NULL,
  next_review_date TEXT NOT NULL,
  acknowledgement_required INTEGER NOT NULL DEFAULT 1,
  revision_history_json TEXT NOT NULL DEFAULT '[]',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS grc_policy_acknowledgements (
  id TEXT PRIMARY KEY,
  policy_id TEXT NOT NULL REFERENCES grc_policies(id),
  user_id TEXT NOT NULL REFERENCES users(id),
  policy_version TEXT NOT NULL,
  acknowledged_at TEXT NOT NULL,
  UNIQUE(policy_id, user_id, policy_version)
);

-- 6. Compliance Framework Library & Requirements (9 Major Frameworks)
CREATE TABLE IF NOT EXISTS grc_frameworks (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  version TEXT NOT NULL,
  obligation_type TEXT NOT NULL, -- LAW_REGULATION, CONTRACTUAL, VOLUNTARY_FRAMEWORK, INDUSTRY_STANDARD, INTERNAL_POLICY
  authority TEXT NOT NULL,
  applicability_status TEXT NOT NULL DEFAULT 'APPLICABLE', -- APPLICABLE, PARTIAL, REFERENCE_ONLY
  description TEXT NOT NULL,
  disclaimer TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS grc_framework_requirements (
  id TEXT PRIMARY KEY,
  framework_id TEXT NOT NULL REFERENCES grc_frameworks(id),
  req_code TEXT NOT NULL,
  domain TEXT NOT NULL,
  title TEXT NOT NULL,
  requirement_text TEXT NOT NULL,
  applicability TEXT NOT NULL DEFAULT 'APPLICABLE', -- APPLICABLE, NOT_APPLICABLE
  evidence_guidance TEXT NOT NULL,
  owner_name TEXT NOT NULL,
  gap_notes TEXT
);

-- 7. Enterprise Control Library, Explicit Relationship Mappings & Control Tests
CREATE TABLE IF NOT EXISTS grc_controls (
  id TEXT PRIMARY KEY,
  control_code TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  objective TEXT NOT NULL,
  description TEXT NOT NULL,
  control_type TEXT NOT NULL, -- PREVENTIVE, DETECTIVE, CORRECTIVE
  automation_level TEXT NOT NULL, -- AUTOMATED, SEMI_AUTOMATED, MANUAL
  owner_name TEXT NOT NULL,
  frequency TEXT NOT NULL, -- CONTINUOUS, DAILY, WEEKLY, MONTHLY, QUARTERLY, ANNUAL
  lifecycle_status TEXT NOT NULL DEFAULT 'OPERATING', -- DESIGNED, APPROVED, IMPLEMENTED, OPERATING, TESTED, EFFECTIVE, INEFFECTIVE, REMEDIATION
  evidence_requirements TEXT NOT NULL,
  testing_methodology TEXT NOT NULL,
  effectiveness_result TEXT NOT NULL DEFAULT 'NOT_TESTED', -- EFFECTIVE, PARTIALLY_EFFECTIVE, INEFFECTIVE, NOT_TESTED
  last_tested_at TEXT,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS grc_control_mappings (
  id TEXT PRIMARY KEY,
  control_id TEXT NOT NULL REFERENCES grc_controls(id),
  target_type TEXT NOT NULL, -- RISK, FRAMEWORK_REQ, POLICY, ASSET
  target_id TEXT NOT NULL,
  mapping_rationale TEXT NOT NULL,
  UNIQUE(control_id, target_type, target_id)
);

CREATE TABLE IF NOT EXISTS grc_control_tests (
  id TEXT PRIMARY KEY,
  control_id TEXT NOT NULL REFERENCES grc_controls(id),
  tester_name TEXT NOT NULL,
  sample_size INTEGER NOT NULL DEFAULT 10,
  exceptions_found INTEGER NOT NULL DEFAULT 0,
  result TEXT NOT NULL, -- EFFECTIVE, PARTIALLY_EFFECTIVE, INEFFECTIVE
  evidence_ids_json TEXT NOT NULL DEFAULT '[]',
  test_notes TEXT NOT NULL,
  tested_at TEXT NOT NULL
);

-- 8. Evidence Repository
CREATE TABLE IF NOT EXISTS grc_evidence (
  id TEXT PRIMARY KEY,
  evidence_code TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  evidence_type TEXT NOT NULL, -- POLICY, SCREENSHOT, SYSTEM_CONFIG, ACCESS_REVIEW, CLOUD_LOG, VULN_REPORT, AUDIT_REPORT, APPROVAL_RECORD, TRAINING_RECORD, INCIDENT_REPORT, VENDOR_CERT
  description TEXT NOT NULL,
  control_id TEXT REFERENCES grc_controls(id),
  requirement_id TEXT REFERENCES grc_framework_requirements(id),
  owner_name TEXT NOT NULL,
  artifact_ref TEXT NOT NULL,
  collection_date TEXT NOT NULL,
  review_date TEXT,
  valid_until TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'COLLECTED', -- COLLECTED, IN_REVIEW, VERIFIED, REJECTED, EXPIRED
  verified_by TEXT,
  version TEXT NOT NULL DEFAULT '1.0',
  version_history_json TEXT NOT NULL DEFAULT '[]',
  updated_at TEXT NOT NULL
);

-- 9. Third-Party & Vendor Risk Management
CREATE TABLE IF NOT EXISTS grc_vendors (
  id TEXT PRIMARY KEY,
  vendor_code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  service_provided TEXT NOT NULL,
  business_owner TEXT NOT NULL,
  data_access_scope TEXT NOT NULL,
  criticality TEXT NOT NULL, -- CRITICAL, HIGH, MEDIUM, LOW
  data_classification TEXT NOT NULL,
  geographic_exposure TEXT NOT NULL,
  certifications_json TEXT NOT NULL DEFAULT '[]',
  subprocessors_json TEXT NOT NULL DEFAULT '[]',
  assessment_status TEXT NOT NULL DEFAULT 'ASSESSED', -- PENDING, IN_PROGRESS, ASSESSED, OVERDUE, REMEDIATION
  inherent_risk_score INTEGER NOT NULL DEFAULT 15,
  residual_risk_score INTEGER NOT NULL DEFAULT 9,
  contract_renewal_date TEXT NOT NULL,
  cert_expiry_date TEXT NOT NULL,
  approval_status TEXT NOT NULL DEFAULT 'APPROVED', -- PENDING, APPROVED, CONDITIONAL, RESTRICTED
  linked_process_ids_json TEXT NOT NULL DEFAULT '[]',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS grc_vendor_assessments (
  id TEXT PRIMARY KEY,
  vendor_id TEXT NOT NULL REFERENCES grc_vendors(id),
  assessor_name TEXT NOT NULL,
  questionnaire_json TEXT NOT NULL DEFAULT '[]',
  soc2_reviewed INTEGER NOT NULL DEFAULT 0,
  iso_reviewed INTEGER NOT NULL DEFAULT 0,
  pentest_reviewed INTEGER NOT NULL DEFAULT 0,
  bcp_reviewed INTEGER NOT NULL DEFAULT 0,
  inherent_score INTEGER NOT NULL,
  residual_score INTEGER NOT NULL,
  findings_summary TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'COMPLETED',
  assessed_at TEXT NOT NULL
);

-- 10. Internal & External Audit Management
CREATE TABLE IF NOT EXISTS grc_audits (
  id TEXT PRIMARY KEY,
  audit_code TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  audit_type TEXT NOT NULL, -- INTERNAL, EXTERNAL, REGULATORY, FOLLOW_UP
  framework_id TEXT REFERENCES grc_frameworks(id),
  lead_auditor TEXT NOT NULL,
  scope TEXT NOT NULL,
  objectives TEXT NOT NULL,
  criteria TEXT NOT NULL,
  lifecycle_stage TEXT NOT NULL DEFAULT 'CONTROL_TESTING', -- AUDIT_PLAN, SCOPE_DEFINITION, RISK_ASSESSMENT, CONTROL_TESTING, EVIDENCE_REVIEW, FINDINGS, MANAGEMENT_RESPONSE, REMEDIATION, VALIDATION, CLOSED
  completion_pct INTEGER NOT NULL DEFAULT 45,
  sampling_method TEXT NOT NULL,
  start_date TEXT NOT NULL,
  target_close_date TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS grc_audit_findings (
  id TEXT PRIMARY KEY,
  finding_code TEXT UNIQUE NOT NULL,
  audit_id TEXT NOT NULL REFERENCES grc_audits(id),
  title TEXT NOT NULL,
  severity TEXT NOT NULL, -- CRITICAL, HIGH, MEDIUM, LOW
  control_id TEXT REFERENCES grc_controls(id),
  risk_id TEXT REFERENCES risk_register(id),
  evidence_id TEXT REFERENCES grc_evidence(id),
  observation TEXT NOT NULL,
  management_response TEXT,
  status TEXT NOT NULL DEFAULT 'OPEN', -- OPEN, MANAGEMENT_RESPONDED, IN_REMEDIATION, VALIDATED, CLOSED
  due_date TEXT NOT NULL,
  linked_issue_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- 11. Unified Issues, Remediation & Policy Exceptions (Linked to Jira & SOC)
CREATE TABLE IF NOT EXISTS grc_issues (
  id TEXT PRIMARY KEY,
  issue_code TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  source_type TEXT NOT NULL, -- AUDIT_FINDING, COMPLIANCE_GAP, RISK_TREATMENT, VULNERABILITY, SOC_INCIDENT, VENDOR_ASSESSMENT, POLICY_EXCEPTION, CONTROL_FAILURE
  source_ref_id TEXT,
  severity TEXT NOT NULL, -- CRITICAL, HIGH, MEDIUM, LOW
  business_impact TEXT NOT NULL,
  owner_name TEXT NOT NULL,
  root_cause TEXT NOT NULL,
  corrective_action TEXT NOT NULL,
  due_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'OPEN', -- OPEN, IN_PROGRESS, VALIDATION_PENDING, CLOSED, OVERDUE
  validation_notes TEXT,
  closure_approved_by TEXT,
  jira_ticket_key TEXT,
  linked_risk_id TEXT REFERENCES risk_register(id),
  linked_control_id TEXT REFERENCES grc_controls(id),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS grc_exceptions (
  id TEXT PRIMARY KEY,
  exception_code TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  policy_id TEXT REFERENCES grc_policies(id),
  control_id TEXT REFERENCES grc_controls(id),
  risk_id TEXT REFERENCES risk_register(id),
  requestor TEXT NOT NULL,
  compensating_controls TEXT NOT NULL,
  justification TEXT NOT NULL,
  approver TEXT,
  status TEXT NOT NULL DEFAULT 'PENDING', -- PENDING, APPROVED, REJECTED, EXPIRED
  expiry_date TEXT NOT NULL,
  created_at TEXT NOT NULL
);

-- 12. Business Continuity, Disaster Recovery & Awareness
CREATE TABLE IF NOT EXISTS grc_bia_records (
  id TEXT PRIMARY KEY,
  process_id TEXT NOT NULL REFERENCES grc_business_processes(id),
  financial_impact_per_hour INTEGER NOT NULL,
  regulatory_impact TEXT NOT NULL,
  reputational_impact TEXT NOT NULL,
  mtpd_hours INTEGER NOT NULL,
  rto_hours INTEGER NOT NULL,
  rpo_hours INTEGER NOT NULL,
  recovery_strategy TEXT NOT NULL,
  backup_frequency TEXT NOT NULL,
  last_reviewed_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS grc_bc_tests (
  id TEXT PRIMARY KEY,
  test_code TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  test_type TEXT NOT NULL, -- TABLETOP, FAILOVER, BACKUP_RESTORE, CRISIS_SIMULATION
  process_id TEXT REFERENCES grc_business_processes(id),
  scenario TEXT NOT NULL,
  target_rto_hours INTEGER NOT NULL,
  achieved_rto_hours REAL NOT NULL,
  outcome TEXT NOT NULL, -- PASSED, PASSED_WITH_GAPS, FAILED
  lessons_learned TEXT NOT NULL,
  conducted_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS grc_awareness_campaigns (
  id TEXT PRIMARY KEY,
  campaign_code TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  topic TEXT NOT NULL, -- PHISHING, GRC_BASICS, PRIVACY_GDPR, CLOUD_IAM, INSIDER_THREAT
  target_audience TEXT NOT NULL,
  total_assigned INTEGER NOT NULL,
  completed_count INTEGER NOT NULL,
  phish_click_rate_pct REAL NOT NULL DEFAULT 0,
  due_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ACTIVE'
);

-- 13. Privacy & Data Protection
CREATE TABLE IF NOT EXISTS grc_privacy_inventory (
  id TEXT PRIMARY KEY,
  record_code TEXT UNIQUE NOT NULL,
  activity_name TEXT NOT NULL,
  business_process_id TEXT REFERENCES grc_business_processes(id),
  data_categories_json TEXT NOT NULL DEFAULT '[]',
  contains_sensitive_pii INTEGER NOT NULL DEFAULT 0,
  lawful_basis TEXT NOT NULL, -- CONTRACT, LEGAL_OBLIGATION, CONSENT, LEGITIMATE_INTEREST
  data_subjects TEXT NOT NULL,
  storage_asset_id TEXT REFERENCES assets(id),
  processor_vendor_id TEXT REFERENCES grc_vendors(id),
  cross_border_transfers TEXT NOT NULL,
  retention_period TEXT NOT NULL,
  data_flow_summary TEXT NOT NULL,
  dpia_status TEXT NOT NULL DEFAULT 'COMPLETED', -- REQUIRED, IN_PROGRESS, COMPLETED, NOT_REQUIRED
  last_retention_review TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS grc_data_breaches (
  id TEXT PRIMARY KEY,
  breach_code TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  linked_incident_id TEXT REFERENCES incidents(id),
  affected_records_est INTEGER NOT NULL,
  data_types TEXT NOT NULL,
  regulator_notification_required INTEGER NOT NULL DEFAULT 0,
  notification_deadline_72h TEXT,
  status TEXT NOT NULL DEFAULT 'ASSESSING', -- ASSESSING, CONTAINED, NOTIFIED, CLOSED
  dpo_notes TEXT NOT NULL,
  detected_at TEXT NOT NULL
);

-- 14. Key Risk Indicators (KRIs)
CREATE TABLE IF NOT EXISTS grc_kris (
  id TEXT PRIMARY KEY,
  kri_code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  linked_risk_id TEXT REFERENCES risk_register(id),
  metric_source TEXT NOT NULL, -- LIVE_SOC_ALERTS, LIVE_VULNS, LIVE_CLOUD, LIVE_SLA, LIVE_VENDORS, LIVE_TRAINING
  current_value REAL NOT NULL,
  unit TEXT NOT NULL,
  green_threshold REAL NOT NULL,
  amber_threshold REAL NOT NULL,
  red_threshold REAL NOT NULL,
  trend TEXT NOT NULL DEFAULT 'STABLE', -- IMPROVING, STABLE, WORSENING
  updated_at TEXT NOT NULL
);

-- 15. GRC Learning Academy & Interactive Simulators Persistence
CREATE TABLE IF NOT EXISTS grc_academy_progress (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  item_type TEXT NOT NULL, -- CONCEPT, CHECK, LAB, MODULE_ASSESSMENT
  module_id TEXT NOT NULL,
  item_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'COMPLETED',
  score INTEGER NOT NULL DEFAULT 100,
  response_json TEXT NOT NULL DEFAULT '{}',
  updated_at TEXT NOT NULL,
  UNIQUE(user_id, item_type, item_id)
);

CREATE TABLE IF NOT EXISTS grc_simulator_runs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  simulator_id TEXT NOT NULL,
  score INTEGER NOT NULL,
  passed INTEGER NOT NULL DEFAULT 0,
  input_json TEXT NOT NULL DEFAULT '{}',
  output_json TEXT NOT NULL DEFAULT '{}',
  feedback TEXT NOT NULL,
  completed_at TEXT NOT NULL
);

-- Indexes for fast D1 / SQLite / Postgres joins
CREATE INDEX IF NOT EXISTS idx_grc_mappings_control ON grc_control_mappings(control_id);
CREATE INDEX IF NOT EXISTS idx_grc_mappings_target ON grc_control_mappings(target_type, target_id);
CREATE INDEX IF NOT EXISTS idx_grc_evidence_control ON grc_evidence(control_id);
CREATE INDEX IF NOT EXISTS idx_grc_findings_audit ON grc_audit_findings(audit_id);
CREATE INDEX IF NOT EXISTS idx_grc_issues_status ON grc_issues(status, severity);
CREATE INDEX IF NOT EXISTS idx_grc_acad_user ON grc_academy_progress(user_id, module_id);
CREATE INDEX IF NOT EXISTS idx_grc_sim_user ON grc_simulator_runs(user_id, simulator_id);
