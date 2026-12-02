-- SOC LEAD OS + Academy + Tooling Labs — Cloudflare D1 Schema
-- Generated: 2026-12-01T16:58:59.583Z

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
