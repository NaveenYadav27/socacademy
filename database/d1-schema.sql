-- SOC LEAD OS + Academy + Tooling Labs — Cloudflare D1 Schema
-- Generated: 2026-12-02T03:28:48.949Z

-- === Migration: 001_initial_schema.sql ===
-- ==============================================================================
-- SOC LEAD OS — Migration 001: Core Enterprise Relational Schema
-- Compatible with PostgreSQL 15+ / Supabase and SQLite 3 (via Node SQLite)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS schema_migrations (
  version TEXT PRIMARY KEY,
  applied_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS roles (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  permissions_json TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS teams (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  region TEXT NOT NULL,
  timezone TEXT NOT NULL,
  shift_window TEXT NOT NULL,
  lead_user_id TEXT
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  title TEXT NOT NULL,
  role_code TEXT NOT NULL REFERENCES roles(code),
  tier TEXT NOT NULL, -- LEAD, L1, L2, L3, IR, CLIENT, ADMIN
  team_id TEXT REFERENCES teams(id),
  region TEXT NOT NULL, -- US, INDIA
  shift_name TEXT NOT NULL, -- US_DAY, INDIA_SHIFT_A, INDIA_SHIFT_B, INDIA_SHIFT_C, EXECUTIVE
  availability TEXT NOT NULL DEFAULT 'AVAILABLE', -- AVAILABLE, BUSY, IN_INCIDENT, OFF_SHIFT, ON_LEAVE
  max_capacity INTEGER NOT NULL DEFAULT 6,
  sla_score REAL NOT NULL DEFAULT 96.0,
  quality_score REAL NOT NULL DEFAULT 92.0,
  escalations_handled INTEGER NOT NULL DEFAULT 0,
  training_progress INTEGER NOT NULL DEFAULT 100,
  onboarding_status TEXT NOT NULL DEFAULT 'COMPLETED', -- COMPLETED, IN_PROGRESS, SHADOWING
  skills_json TEXT NOT NULL DEFAULT '[]',
  last_login_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sla_policies (
  priority TEXT PRIMARY KEY, -- P1, P2, P3, P4
  label TEXT NOT NULL,
  ack_minutes INTEGER NOT NULL,
  triage_minutes INTEGER NOT NULL,
  escalation_minutes INTEGER NOT NULL,
  resolution_minutes INTEGER NOT NULL,
  updated_by TEXT,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS assets (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  asset_type TEXT NOT NULL, -- AWS_IAM, AWS_S3, AWS_EC2, ENDPOINT, APPLICATION, REPOSITORY, NETWORK
  environment TEXT NOT NULL, -- PRODUCTION, STAGING, CORPORATE
  cloud_account TEXT,
  region TEXT,
  owner_name TEXT NOT NULL,
  owner_email TEXT NOT NULL,
  business_unit TEXT NOT NULL,
  criticality TEXT NOT NULL, -- CRITICAL, HIGH, MEDIUM, LOW
  exposure TEXT NOT NULL DEFAULT 'INTERNAL', -- PUBLIC, INTERNAL, RESTRICTED
  ip_address TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS jira_tickets (
  id TEXT PRIMARY KEY,
  ticket_key TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  ticket_type TEXT NOT NULL, -- INCIDENT, ALERT, VULNERABILITY, CLOUD_REMEDIATION
  priority TEXT NOT NULL,
  status TEXT NOT NULL, -- OPEN, IN_PROGRESS, WAITING_ENGINEERING, RESOLVED, CLOSED
  assignee_name TEXT NOT NULL,
  reporter_name TEXT NOT NULL,
  linked_entity_type TEXT,
  linked_entity_id TEXT,
  is_simulated INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS alerts (
  id TEXT PRIMARY KEY,
  alert_code TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  source_system TEXT NOT NULL DEFAULT 'Sumo Logic SIEM',
  detection_rule TEXT NOT NULL,
  severity TEXT NOT NULL, -- CRITICAL, HIGH, MEDIUM, LOW
  priority TEXT NOT NULL, -- P1, P2, P3, P4
  status TEXT NOT NULL, -- NEW, ACKNOWLEDGED, TRIAGING, INVESTIGATING, ESCALATED, RESOLVED, CLOSED
  source_ip TEXT,
  destination_ip TEXT,
  user_identity TEXT,
  hostname TEXT,
  asset_id TEXT REFERENCES assets(id),
  mitre_tactic TEXT,
  mitre_technique TEXT,
  correlation_id TEXT,
  enrichment_json TEXT NOT NULL DEFAULT '{}',
  raw_event_json TEXT NOT NULL DEFAULT '{}',
  assigned_to TEXT REFERENCES users(id),
  escalated_to_tier TEXT,
  incident_id TEXT,
  jira_ticket_key TEXT,
  is_suppressed INTEGER NOT NULL DEFAULT 0,
  is_false_positive INTEGER NOT NULL DEFAULT 0,
  severity_justification TEXT,
  resolution_evidence TEXT,
  notes_json TEXT NOT NULL DEFAULT '[]',
  is_simulated INTEGER NOT NULL DEFAULT 1,
  event_timestamp TEXT NOT NULL,
  acknowledged_at TEXT,
  triaged_at TEXT,
  resolved_at TEXT,
  closed_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS incidents (
  id TEXT PRIMARY KEY,
  incident_code TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  scenario_tag TEXT,
  severity TEXT NOT NULL, -- CRITICAL, HIGH, MEDIUM, LOW
  priority TEXT NOT NULL, -- P1, P2, P3, P4
  status TEXT NOT NULL, -- DETECTED, TRIAGED, INVESTIGATING, CONTAINMENT, ERADICATION, RECOVERY, POST_INCIDENT_REVIEW, CLOSED
  detection_source TEXT NOT NULL,
  asset_id TEXT REFERENCES assets(id),
  affected_asset TEXT NOT NULL,
  business_impact TEXT NOT NULL,
  assigned_to TEXT REFERENCES users(id),
  commander_id TEXT REFERENCES users(id),
  current_tier TEXT NOT NULL DEFAULT 'L2', -- L1, L2, L3, IR
  jira_ticket_key TEXT,
  timeline_json TEXT NOT NULL DEFAULT '[]',
  evidence_json TEXT NOT NULL DEFAULT '[]',
  iocs_json TEXT NOT NULL DEFAULT '[]',
  response_actions_json TEXT NOT NULL DEFAULT '[]',
  escalation_history_json TEXT NOT NULL DEFAULT '[]',
  communication_history_json TEXT NOT NULL DEFAULT '[]',
  handoff_package_json TEXT NOT NULL DEFAULT '{}',
  post_incident_review_json TEXT NOT NULL DEFAULT '{}',
  resolution_summary TEXT,
  client_notified INTEGER NOT NULL DEFAULT 0,
  is_simulated INTEGER NOT NULL DEFAULT 1,
  detected_at TEXT NOT NULL,
  acknowledged_at TEXT,
  contained_at TEXT,
  resolved_at TEXT,
  closed_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS cloud_findings (
  id TEXT PRIMARY KEY,
  finding_code TEXT UNIQUE NOT NULL,
  provider TEXT NOT NULL DEFAULT 'AWS',
  source_tool TEXT NOT NULL, -- AWS IAM, AWS CloudTrail, Wiz CSPM, Netskope
  resource_type TEXT NOT NULL, -- IAM_USER, IAM_ROLE, IAM_POLICY, ACCESS_KEY, CLOUDTRAIL, SECURITY_GROUP, S3_BUCKET, EC2_INSTANCE, ROOT_ACCOUNT, AUTH_ANOMALY
  resource_name TEXT NOT NULL,
  account_id TEXT NOT NULL,
  region TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL, -- PUBLIC_EXPOSURE, EXCESSIVE_PERMISSIONS, MISCONFIGURATION, VULNERABLE_WORKLOAD, IDENTITY_RISK, INTERNET_EXPOSURE
  severity TEXT NOT NULL, -- CRITICAL, HIGH, MEDIUM, LOW
  risk_score INTEGER NOT NULL, -- 0-100
  asset_id TEXT REFERENCES assets(id),
  asset_owner TEXT NOT NULL,
  business_criticality TEXT NOT NULL,
  remediation_deadline TEXT NOT NULL,
  recommended_remediation TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'OPEN', -- OPEN, ASSIGNED, IN_REMEDIATION, EXCEPTION_REQUESTED, EXCEPTION_APPROVED, RESOLVED
  assigned_to TEXT REFERENCES users(id),
  exception_reason TEXT,
  exception_approved_by TEXT,
  exception_expires_at TEXT,
  related_incident_id TEXT,
  is_simulated INTEGER NOT NULL DEFAULT 1,
  detected_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS vulnerabilities (
  id TEXT PRIMARY KEY,
  vuln_code TEXT UNIQUE NOT NULL,
  cve_id TEXT NOT NULL,
  cvss_score REAL NOT NULL,
  severity TEXT NOT NULL, -- CRITICAL, HIGH, MEDIUM, LOW
  priority TEXT NOT NULL, -- P1, P2, P3, P4
  source_scanner TEXT NOT NULL, -- Rapid7, GitHub Advanced Security, SAST, DAST
  affected_application TEXT NOT NULL,
  affected_repository TEXT,
  asset_id TEXT REFERENCES assets(id),
  vulnerability_type TEXT NOT NULL,
  exploitability TEXT NOT NULL, -- EXPLOITED_IN_WILD, POC_AVAILABLE, HIGH, MEDIUM, LOW
  business_impact TEXT NOT NULL,
  remediation_owner TEXT NOT NULL,
  soc_owner_id TEXT REFERENCES users(id),
  due_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'DETECTED', -- DETECTED, VALIDATED, ASSIGNED, IN_PROGRESS, FIXED, VERIFIED, CLOSED
  verification_status TEXT NOT NULL DEFAULT 'PENDING', -- PENDING, RETEST_REQUESTED, VERIFIED_FIXED, FALSE_POSITIVE, RISK_ACCEPTED
  false_positive_reason TEXT,
  risk_acceptance_reason TEXT,
  risk_approved_by TEXT,
  followup_notes_json TEXT NOT NULL DEFAULT '[]',
  jira_ticket_key TEXT,
  is_simulated INTEGER NOT NULL DEFAULT 1,
  detected_at TEXT NOT NULL,
  fixed_at TEXT,
  verified_at TEXT,
  closed_at TEXT,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS runbooks (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  trigger_condition TEXT NOT NULL,
  severity TEXT NOT NULL,
  requires_approval INTEGER NOT NULL DEFAULT 1,
  initial_validation_json TEXT NOT NULL,
  evidence_collection_json TEXT NOT NULL,
  investigation_procedure_json TEXT NOT NULL,
  decision_criteria_json TEXT NOT NULL,
  approved_response_actions_json TEXT NOT NULL,
  escalation_criteria_json TEXT NOT NULL,
  communication_template TEXT NOT NULL,
  closure_requirements_json TEXT NOT NULL,
  avg_execution_minutes INTEGER NOT NULL DEFAULT 25,
  success_rate REAL NOT NULL DEFAULT 95.0,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS runbook_executions (
  id TEXT PRIMARY KEY,
  runbook_id TEXT NOT NULL REFERENCES runbooks(id),
  runbook_title TEXT NOT NULL,
  linked_entity_type TEXT, -- ALERT, INCIDENT, CLOUD_FINDING, VULNERABILITY
  linked_entity_id TEXT,
  executed_by TEXT NOT NULL REFERENCES users(id),
  status TEXT NOT NULL, -- IN_PROGRESS, AWAITING_APPROVAL, APPROVED, COMPLETED, REJECTED
  completed_steps_json TEXT NOT NULL DEFAULT '[]',
  approval_required INTEGER NOT NULL DEFAULT 1,
  approved_by TEXT REFERENCES users(id),
  approved_at TEXT,
  notes TEXT,
  started_at TEXT NOT NULL,
  completed_at TEXT
);

CREATE TABLE IF NOT EXISTS shift_handovers (
  id TEXT PRIMARY KEY,
  handover_code TEXT UNIQUE NOT NULL,
  direction TEXT NOT NULL, -- INDIA_TO_US, US_TO_INDIA
  shift_start TEXT NOT NULL,
  shift_end TEXT NOT NULL,
  outgoing_lead_id TEXT NOT NULL REFERENCES users(id),
  incoming_lead_id TEXT NOT NULL REFERENCES users(id),
  status TEXT NOT NULL DEFAULT 'DRAFT', -- DRAFT, SUBMITTED, ACKNOWLEDGED, ACCEPTED
  summary_text TEXT NOT NULL,
  open_p1_p2_incidents_json TEXT NOT NULL DEFAULT '[]',
  unresolved_alerts_json TEXT NOT NULL DEFAULT '[]',
  pending_investigations_json TEXT NOT NULL DEFAULT '[]',
  sla_sensitive_tickets_json TEXT NOT NULL DEFAULT '[]',
  vuln_followups_json TEXT NOT NULL DEFAULT '[]',
  pending_client_responses_json TEXT NOT NULL DEFAULT '[]',
  blockers_json TEXT NOT NULL DEFAULT '[]',
  next_actions_json TEXT NOT NULL DEFAULT '[]',
  checklist_json TEXT NOT NULL DEFAULT '[]',
  notes TEXT,
  acknowledged_by TEXT REFERENCES users(id),
  acknowledged_at TEXT,
  accepted_by TEXT REFERENCES users(id),
  accepted_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS shift_tasks (
  id TEXT PRIMARY KEY,
  phase TEXT NOT NULL, -- START_OF_SHIFT, DURING_SHIFT, END_OF_SHIFT
  sort_order INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  linked_module TEXT NOT NULL,
  completed INTEGER NOT NULL DEFAULT 0,
  completed_by TEXT,
  completed_at TEXT,
  shift_date TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS coaching_notes (
  id TEXT PRIMARY KEY,
  analyst_id TEXT NOT NULL REFERENCES users(id),
  author_id TEXT NOT NULL REFERENCES users(id),
  category TEXT NOT NULL, -- QUALITY, SLA, ESCALATION, TECHNICAL, ONBOARDING
  rating INTEGER NOT NULL, -- 1-5
  feedback TEXT NOT NULL,
  action_plan TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS client_profiles (
  id TEXT PRIMARY KEY,
  organization_name TEXT NOT NULL,
  industry TEXT NOT NULL,
  tier TEXT NOT NULL,
  contract_start TEXT NOT NULL,
  contract_end TEXT NOT NULL,
  primary_region TEXT NOT NULL,
  cloud_footprint TEXT NOT NULL,
  soc_coverage TEXT NOT NULL,
  account_lead TEXT NOT NULL,
  ciso_name TEXT NOT NULL,
  ciso_email TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS client_stakeholders (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES client_profiles(id),
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  department TEXT NOT NULL,
  email TEXT NOT NULL,
  escalation_tier TEXT NOT NULL, -- EXECUTIVE, TECHNICAL, INCIDENT_COMMS
  timezone TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS client_reviews (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES client_profiles(id),
  review_type TEXT NOT NULL, -- WBR, MBR, QBR
  period_label TEXT NOT NULL,
  scheduled_date TEXT NOT NULL,
  status TEXT NOT NULL, -- SCHEDULED, IN_REVIEW, APPROVED, PUBLISHED
  executive_summary TEXT NOT NULL,
  highlights_json TEXT NOT NULL DEFAULT '[]',
  decisions_json TEXT NOT NULL DEFAULT '[]',
  approved_by TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS risk_register (
  id TEXT PRIMARY KEY,
  risk_code TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  severity TEXT NOT NULL,
  likelihood TEXT NOT NULL,
  impact TEXT NOT NULL,
  owner TEXT NOT NULL,
  mitigation_plan TEXT NOT NULL,
  status TEXT NOT NULL, -- OPEN, MITIGATING, ACCEPTED, CLOSED
  target_date TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS client_actions (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  owner TEXT NOT NULL,
  due_date TEXT NOT NULL,
  priority TEXT NOT NULL,
  status TEXT NOT NULL, -- OPEN, IN_PROGRESS, COMPLETED, BLOCKED
  decision_note TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS client_reports (
  id TEXT PRIMARY KEY,
  report_type TEXT NOT NULL, -- EXECUTIVE_SUMMARY, WEEKLY_OPS, MONTHLY_SERVICE, QBR, INCIDENT_SUMMARY, VULNERABILITY_SUMMARY, SLA_REPORT
  format TEXT NOT NULL, -- PDF, CSV
  title TEXT NOT NULL,
  generated_by TEXT NOT NULL REFERENCES users(id),
  metrics_snapshot_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  user_name TEXT NOT NULL,
  user_role TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  record_id TEXT NOT NULL,
  previous_value TEXT,
  new_value TEXT,
  outcome TEXT NOT NULL DEFAULT 'SUCCESS', -- SUCCESS, DENIED, FAILED
  ip_address TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS simulation_state (
  id TEXT PRIMARY KEY,
  is_running INTEGER NOT NULL DEFAULT 0,
  speed_multiplier INTEGER NOT NULL DEFAULT 1,
  active_scenario TEXT NOT NULL DEFAULT 'CONTINUOUS_MIXED',
  events_generated INTEGER NOT NULL DEFAULT 0,
  last_tick_at TEXT,
  started_at TEXT,
  updated_at TEXT NOT NULL
);

-- === Migration: 002_views_and_indexes.sql ===
-- ==============================================================================
-- SOC LEAD OS — Migration 002: Operational Indexes
-- ==============================================================================

CREATE INDEX IF NOT EXISTS idx_alerts_status_severity ON alerts(status, severity);
CREATE INDEX IF NOT EXISTS idx_alerts_assigned_to ON alerts(assigned_to);
CREATE INDEX IF NOT EXISTS idx_alerts_incident_id ON alerts(incident_id);
CREATE INDEX IF NOT EXISTS idx_alerts_created_at ON alerts(created_at);

CREATE INDEX IF NOT EXISTS idx_incidents_status_priority ON incidents(status, priority);
CREATE INDEX IF NOT EXISTS idx_incidents_assigned_to ON incidents(assigned_to);

CREATE INDEX IF NOT EXISTS idx_cloud_findings_status_severity ON cloud_findings(status, severity);
CREATE INDEX IF NOT EXISTS idx_vulns_status_due ON vulnerabilities(status, due_date);
CREATE INDEX IF NOT EXISTS idx_handovers_created_at ON shift_handovers(created_at);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity_type, record_id);
CREATE INDEX IF NOT EXISTS idx_runbook_exec_status ON runbook_executions(status);

-- === Migration: 003_academy_schema.sql ===
-- ==============================================================================
-- SOC LEAD OS — Migration 003: SOC Lead Preparation & Learning Academy Schema
-- Compatible with PostgreSQL 15+ / Supabase and SQLite 3 (node:sqlite)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS academy_concept_progress (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  module_id TEXT NOT NULL,
  concept_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'IN_PROGRESS', -- NOT_STARTED, IN_PROGRESS, COMPLETED
  quiz_score INTEGER NOT NULL DEFAULT 0, -- 0-100
  quiz_attempts INTEGER NOT NULL DEFAULT 0,
  quiz_answers_json TEXT NOT NULL DEFAULT '{}',
  exercise_completed INTEGER NOT NULL DEFAULT 0,
  exercise_notes TEXT,
  completed_at TEXT,
  updated_at TEXT NOT NULL,
  UNIQUE(user_id, concept_id)
);

CREATE TABLE IF NOT EXISTS academy_lab_submissions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  lab_id TEXT NOT NULL,
  module_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'IN_PROGRESS', -- IN_PROGRESS, PASSED, NEEDS_REVIEW
  score INTEGER NOT NULL DEFAULT 0, -- 0-100
  checks_passed_json TEXT NOT NULL DEFAULT '[]',
  learner_response_json TEXT NOT NULL DEFAULT '{}',
  hints_used INTEGER NOT NULL DEFAULT 0,
  attempts INTEGER NOT NULL DEFAULT 1,
  completed_at TEXT,
  updated_at TEXT NOT NULL,
  UNIQUE(user_id, lab_id)
);

CREATE TABLE IF NOT EXISTS academy_interview_sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  mode TEXT NOT NULL DEFAULT 'MOCK_INTERVIEW', -- PRACTICE, MOCK_INTERVIEW
  category_filter TEXT NOT NULL DEFAULT 'ALL',
  total_questions INTEGER NOT NULL DEFAULT 0,
  overall_score INTEGER NOT NULL DEFAULT 0,
  category_scores_json TEXT NOT NULL DEFAULT '{}',
  responses_json TEXT NOT NULL DEFAULT '[]',
  feedback_summary TEXT,
  completed_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS academy_capstone_runs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  status TEXT NOT NULL DEFAULT 'IN_PROGRESS', -- IN_PROGRESS, COMPLETED
  steps_json TEXT NOT NULL DEFAULT '[]',
  technical_score INTEGER NOT NULL DEFAULT 0,
  leadership_score INTEGER NOT NULL DEFAULT 0,
  communication_score INTEGER NOT NULL DEFAULT 0,
  operational_score INTEGER NOT NULL DEFAULT 0,
  overall_score INTEGER NOT NULL DEFAULT 0,
  evaluator_feedback TEXT,
  started_at TEXT NOT NULL,
  completed_at TEXT,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_acad_concept_user ON academy_concept_progress(user_id, module_id);
CREATE INDEX IF NOT EXISTS idx_acad_lab_user ON academy_lab_submissions(user_id, module_id);
CREATE INDEX IF NOT EXISTS idx_acad_interview_user ON academy_interview_sessions(user_id, completed_at);
CREATE INDEX IF NOT EXISTS idx_acad_capstone_user ON academy_capstone_runs(user_id, updated_at);

-- === Migration: 004_tooling_labs_schema.sql ===
-- ==============================================================================
-- SOC LEAD OS — Migration 004: Complete SOC Tooling Lab Environment Schema
-- Compatible with PostgreSQL 15+ / Supabase and SQLite 3 (node:sqlite)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS tool_lab_progress (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  tool_id TEXT NOT NULL,
  lab_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'IN_PROGRESS', -- IN_PROGRESS, PASSED, NEEDS_REVIEW
  score INTEGER NOT NULL DEFAULT 0,
  evidence_json TEXT NOT NULL DEFAULT '{}',
  completed_at TEXT,
  updated_at TEXT NOT NULL,
  UNIQUE(user_id, tool_id, lab_id)
);

CREATE TABLE IF NOT EXISTS tool_assessments (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  tool_id TEXT NOT NULL,
  score INTEGER NOT NULL DEFAULT 0,
  passed INTEGER NOT NULL DEFAULT 0,
  answers_json TEXT NOT NULL DEFAULT '{}',
  attempts INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL,
  UNIQUE(user_id, tool_id)
);

CREATE TABLE IF NOT EXISTS cross_tool_scenarios (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  scenario_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'IN_PROGRESS', -- IN_PROGRESS, COMPLETED
  steps_completed_json TEXT NOT NULL DEFAULT '[]',
  linked_records_json TEXT NOT NULL DEFAULT '{}',
  score INTEGER NOT NULL DEFAULT 0,
  completed_at TEXT,
  updated_at TEXT NOT NULL,
  UNIQUE(user_id, scenario_id)
);

CREATE TABLE IF NOT EXISTS sumo_saved_artifacts (
  id TEXT PRIMARY KEY,
  artifact_type TEXT NOT NULL, -- SCHEDULED_SEARCH, MONITOR, TUNING_RULE, DASHBOARD
  name TEXT NOT NULL,
  query TEXT NOT NULL,
  schedule_cron TEXT,
  severity TEXT DEFAULT 'MEDIUM',
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS rapid7_scans (
  id TEXT PRIMARY KEY,
  scan_name TEXT NOT NULL,
  target_scope TEXT NOT NULL,
  scan_template TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'COMPLETED',
  assets_scanned INTEGER NOT NULL DEFAULT 0,
  critical_found INTEGER NOT NULL DEFAULT 0,
  high_found INTEGER NOT NULL DEFAULT 0,
  medium_found INTEGER NOT NULL DEFAULT 0,
  started_by TEXT NOT NULL,
  started_at TEXT NOT NULL,
  completed_at TEXT
);

CREATE TABLE IF NOT EXISTS netskope_events (
  id TEXT PRIMARY KEY,
  event_code TEXT UNIQUE NOT NULL,
  event_type TEXT NOT NULL, -- DLP, CASB, SWG, SHADOW_IT
  severity TEXT NOT NULL,
  user_email TEXT NOT NULL,
  device_name TEXT NOT NULL,
  app_name TEXT NOT NULL,
  app_cci INTEGER NOT NULL,
  activity TEXT NOT NULL,
  object_name TEXT,
  file_size_mb REAL DEFAULT 0,
  dlp_policy TEXT,
  action_taken TEXT NOT NULL, -- ALERT, COACHED, BLOCKED, QUARANTINED
  investigation_status TEXT NOT NULL DEFAULT 'OPEN', -- OPEN, INVESTIGATING, ESCALATED, CLOSED
  linked_incident_id TEXT,
  timestamp TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ghas_appsec_findings (
  id TEXT PRIMARY KEY,
  finding_code TEXT UNIQUE NOT NULL,
  tool_source TEXT NOT NULL, -- GHAS_CODE, GHAS_SECRET, GHAS_DEPENDABOT, SAST, DAST
  repository TEXT NOT NULL,
  application TEXT NOT NULL,
  title TEXT NOT NULL,
  cwe_id TEXT NOT NULL,
  owasp_category TEXT,
  severity TEXT NOT NULL,
  file_path TEXT,
  line_number INTEGER,
  vulnerable_snippet TEXT,
  remediation_guidance TEXT NOT NULL,
  developer_owner TEXT NOT NULL,
  pr_number INTEGER,
  status TEXT NOT NULL DEFAULT 'OPEN', -- OPEN, VALIDATED, JIRA_ASSIGNED, REMEDIATED, VERIFIED_CLOSED, FALSE_POSITIVE
  jira_ticket_key TEXT,
  validation_notes TEXT,
  detected_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS jira_ticket_comments (
  id TEXT PRIMARY KEY,
  ticket_id TEXT NOT NULL REFERENCES jira_tickets(id),
  author_name TEXT NOT NULL,
  body TEXT NOT NULL,
  attachment_name TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_tool_lab_user ON tool_lab_progress(user_id, tool_id);
CREATE INDEX IF NOT EXISTS idx_tool_assess_user ON tool_assessments(user_id, tool_id);
CREATE INDEX IF NOT EXISTS idx_cross_scenario_user ON cross_tool_scenarios(user_id, scenario_id);
CREATE INDEX IF NOT EXISTS idx_netskope_type ON netskope_events(event_type, severity);
CREATE INDEX IF NOT EXISTS idx_ghas_tool_source ON ghas_appsec_findings(tool_source, status);

-- === Migration: 005_grc_os_schema.sql ===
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
