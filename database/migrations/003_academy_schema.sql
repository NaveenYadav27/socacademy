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
