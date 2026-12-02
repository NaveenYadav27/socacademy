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
