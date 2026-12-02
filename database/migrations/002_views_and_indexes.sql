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
