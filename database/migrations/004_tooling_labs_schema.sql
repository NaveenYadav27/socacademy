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
