import { buildEnterprisePdf } from './pdfBuilder.js';
import { getDb } from '../db/adapter.js';
import { computeExecutiveDashboard } from './metricsService.js';

export type ReportType =
  | 'EXECUTIVE_SUMMARY'
  | 'WEEKLY_OPS'
  | 'MONTHLY_SERVICE'
  | 'QBR'
  | 'INCIDENT_SUMMARY'
  | 'VULNERABILITY_SUMMARY'
  | 'SLA_REPORT';

function escapeCsv(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function generateCsvReport(reportType: ReportType): Promise<{ filename: string; content: string; snapshot: Record<string, unknown> }> {
  const db = getDb();
  const exec = await computeExecutiveDashboard();
  const stamp = new Date().toISOString().slice(0, 10);

  if (reportType === 'INCIDENT_SUMMARY') {
    const { rows } = await db.query<any>('SELECT * FROM incidents ORDER BY detected_at DESC');
    const headers = ['Incident Code', 'Title', 'Priority', 'Severity', 'Status', 'Detection Source', 'Affected Asset', 'Tier', 'Client Notified', 'Detected At', 'Closed At', 'Simulated'];
    const lines = [
      headers.join(','),
      ...rows.map((r) =>
        [r.incident_code, r.title, r.priority, r.severity, r.status, r.detection_source, r.affected_asset, r.current_tier, r.client_notified ? 'Yes' : 'No', r.detected_at, r.closed_at || '', r.is_simulated ? 'SIMULATED' : 'LIVE']
          .map(escapeCsv)
          .join(',')
      ),
    ];
    return { filename: `soc-incidents-${stamp}.csv`, content: lines.join('\n'), snapshot: { count: rows.length, kpis: exec.kpis } };
  }

  if (reportType === 'VULNERABILITY_SUMMARY') {
    const { rows } = await db.query<any>('SELECT * FROM vulnerabilities ORDER BY cvss_score DESC');
    const headers = ['Code', 'CVE', 'CVSS', 'Severity', 'Scanner', 'Application', 'Repository', 'Exploitability', 'Owner', 'Due Date', 'Status', 'Verification'];
    const lines = [
      headers.join(','),
      ...rows.map((r) =>
        [r.vuln_code, r.cve_id, r.cvss_score, r.severity, r.source_scanner, r.affected_application, r.affected_repository || '', r.exploitability, r.remediation_owner, r.due_date, r.status, r.verification_status]
          .map(escapeCsv)
          .join(',')
      ),
    ];
    return { filename: `soc-vulnerabilities-${stamp}.csv`, content: lines.join('\n'), snapshot: { count: rows.length, kpis: exec.kpis } };
  }

  if (reportType === 'SLA_REPORT') {
    const headers = ['Priority', 'Total Tickets', 'Breached', 'Compliance %'];
    const lines = [
      headers.join(','),
      ...exec.charts.slaByPriority.map((s) => [s.priority, s.total, s.breached, `${s.compliance}%`].map(escapeCsv).join(',')),
      '',
      'Metric,Value',
      `MTTA (Minutes),${exec.kpis.mttaMinutes}`,
      `MTTR (Minutes),${exec.kpis.mttrMinutes}`,
      `Overall SLA Compliance %,${exec.kpis.slaCompliancePct}%`,
      `Active SLA Breaches,${exec.kpis.slaBreaches}`,
      `Tickets At Risk,${exec.kpis.slaAtRisk}`,
    ];
    return { filename: `soc-sla-report-${stamp}.csv`, content: lines.join('\n'), snapshot: { kpis: exec.kpis, slaByPriority: exec.charts.slaByPriority } };
  }

  // Executive / WBR / MBR / QBR comprehensive CSV
  const rows: [string, string | number][] = [
    ['Report Type', reportType],
    ['Generated At', exec.generatedAt],
    ['Total Alerts', exec.kpis.totalAlerts],
    ['Critical Open Alerts', exec.kpis.criticalAlerts],
    ['High Open Alerts', exec.kpis.highAlerts],
    ['Open Incidents', exec.kpis.openIncidents],
    ['Active P1 Incidents', exec.kpis.p1Incidents],
    ['Unassigned Tickets', exec.kpis.unassignedTickets],
    ['SLA Breaches', exec.kpis.slaBreaches],
    ['SLA Compliance %', `${exec.kpis.slaCompliancePct}%`],
    ['MTTA (min)', exec.kpis.mttaMinutes],
    ['MTTR (min)', exec.kpis.mttrMinutes],
    ['Cloud Security Posture Score', `${exec.kpis.cloudPostureScore}/100`],
    ['Enterprise Security Risk Score', `${exec.kpis.currentSecurityRiskScore}/100`],
    ['Vulnerabilities Awaiting Remediation', exec.kpis.vulnsAwaitingRemediation],
    ['Overdue Vulnerabilities', exec.kpis.overdueVulns],
  ];
  const content = ['Metric,Value', ...rows.map((r) => r.map(escapeCsv).join(','))].join('\n');
  return { filename: `soc-${reportType.toLowerCase()}-${stamp}.csv`, content, snapshot: { kpis: exec.kpis } };
}

export async function generatePdfReport(reportType: ReportType): Promise<{ filename: string; buffer: Buffer; snapshot: Record<string, unknown> }> {
  const db = getDb();
  const exec = await computeExecutiveDashboard();
  const client = await db.queryOne<any>('SELECT * FROM client_profiles LIMIT 1');
  const incidentsRes = await db.query<any>('SELECT * FROM incidents ORDER BY priority ASC, detected_at DESC LIMIT 10');
  const vulnsRes = await db.query<any>('SELECT * FROM vulnerabilities ORDER BY cvss_score DESC LIMIT 10');
  const cloudRes = await db.query<any>("SELECT * FROM cloud_findings WHERE status != 'RESOLVED' ORDER BY risk_score DESC LIMIT 8");
  const risksRes = await db.query<any>('SELECT * FROM risk_register ORDER BY severity ASC');

  const stamp = new Date().toISOString().slice(0, 10);
  const titleMap: Record<ReportType, string> = {
    EXECUTIVE_SUMMARY: 'Executive SOC Operations Summary',
    WEEKLY_OPS: 'Weekly Operational Review (WBR)',
    MONTHLY_SERVICE: 'Monthly Service Delivery Review (MBR)',
    QBR: 'Quarterly Business Review (QBR)',
    INCIDENT_SUMMARY: 'Enterprise Incident Command Summary',
    VULNERABILITY_SUMMARY: 'Vulnerability Management & Remediation Report',
    SLA_REPORT: 'SLA Performance & Service Delivery Report',
  };

  const buffer = buildEnterprisePdf({
    eyebrow: 'SOC LEAD OS — ENTERPRISE SECURITY OPERATIONS REPORT',
    title: titleMap[reportType] || reportType,
    subtitle: `Client: ${client?.organization_name || 'Enterprise Client'}  |  Generated: ${new Date().toUTCString()}  |  Telemetry Mode: SIMULATED + LIVE RECORDS`,
    sections: [
      {
        heading: '1. Operational KPI Snapshot',
        lines: [
          `Total Alerts: ${exec.kpis.totalAlerts} (Open Critical: ${exec.kpis.criticalAlerts}, Open High: ${exec.kpis.highAlerts})`,
          `Open Incidents: ${exec.kpis.openIncidents} (Active P1: ${exec.kpis.p1Incidents}) | Active Investigations: ${exec.kpis.activeInvestigations}`,
          `SLA Compliance: ${exec.kpis.slaCompliancePct}% | SLA Breaches: ${exec.kpis.slaBreaches} | At Risk: ${exec.kpis.slaAtRisk}`,
          `MTTA: ${exec.kpis.mttaMinutes} min | MTTR: ${exec.kpis.mttrMinutes} min | Unassigned Tickets: ${exec.kpis.unassignedTickets}`,
          `Cloud Security Posture Score: ${exec.kpis.cloudPostureScore}/100 | Security Risk Score: ${exec.kpis.currentSecurityRiskScore}/100`,
          `Vulnerabilities Awaiting Remediation: ${exec.kpis.vulnsAwaitingRemediation} (Overdue: ${exec.kpis.overdueVulns})`,
        ],
      },
      {
        heading: '2. SLA Compliance by Priority Tier',
        lines: exec.charts.slaByPriority.map(
          (row) => `${row.priority}: ${row.compliance}% compliance (${row.total} tracked, ${row.breached} breached)`
        ),
      },
      {
        heading: '3. Key Security Incidents',
        lines: incidentsRes.rows
          .slice(0, 6)
          .map((inc) => `[${inc.priority} / ${inc.status}] ${inc.incident_code} — ${inc.title} (Asset: ${inc.affected_asset})`),
      },
      {
        heading: '4. Top AWS & Wiz Cloud Risk Findings',
        lines: cloudRes.rows
          .slice(0, 5)
          .map((c) => `[${c.severity} | Risk ${c.risk_score}] ${c.finding_code} — ${c.title} (Owner: ${c.asset_owner}, Status: ${c.status})`),
      },
      {
        heading: '5. Priority Vulnerability Status',
        lines: vulnsRes.rows
          .slice(0, 5)
          .map((v) => `[${v.severity} | CVSS ${v.cvss_score}] ${v.cve_id} (${v.source_scanner}) — ${v.affected_application} | Status: ${v.status} | Owner: ${v.remediation_owner}`),
      },
      {
        heading: '6. Enterprise Risk Register Highlights',
        lines: risksRes.rows.map(
          (rk) => `[${rk.severity}] ${rk.risk_code}: ${rk.title} — Status: ${rk.status} (Owner: ${rk.owner}, Target: ${rk.target_date})`
        ),
      },
    ],
  });

  return {
    filename: `soc-${reportType.toLowerCase()}-${stamp}.pdf`,
    buffer,
    snapshot: { kpis: exec.kpis, generatedAt: exec.generatedAt },
  };
}
