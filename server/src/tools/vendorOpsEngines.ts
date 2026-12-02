import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/adapter.js';
import { recordAuditLog } from '../middleware/audit.js';
import type { AuthUser } from '../middleware/auth.js';

// ============================================================================
// NETSKOPE SSE / CASB / DLP ENGINE
// ============================================================================
export async function getNetskopeWorkspace(filterType = 'ALL', search = '') {
  const db = getDb();
  const { rows } = await db.query<any>('SELECT * FROM netskope_events ORDER BY timestamp DESC');
  let filtered = rows;
  if (filterType && filterType !== 'ALL') filtered = filtered.filter((r) => r.event_type === filterType);
  if (search) {
    const q = search.toLowerCase();
    filtered = filtered.filter((r) => JSON.stringify(r).toLowerCase().includes(q));
  }

  const shadowItApps = [
    { app: 'Mega.nz (Personal)', category: 'Cloud Storage', cci: 38, risk: 'CRITICAL', users: 1, uploadMb: 4820.5, status: 'BLOCKED' },
    { app: 'PasteGen.io (Shadow AI)', category: 'Generative AI / Code Paste', cci: 29, risk: 'HIGH', users: 2, uploadMb: 0.4, status: 'COACHED' },
    { app: 'WeTransfer (Free)', category: 'File Transfer', cci: 44, risk: 'MEDIUM', users: 3, uploadMb: 42.0, status: 'MONITORED' },
    { app: 'Dropbox (Personal)', category: 'Cloud Storage', cci: 58, risk: 'HIGH', users: 1, uploadMb: 6.7, status: 'BLOCKED' },
    { app: 'Google Drive (Personal)', category: 'Cloud Storage', cci: 62, risk: 'HIGH', users: 2, uploadMb: 18.4, status: 'ALERT' },
  ];

  return {
    events: filtered,
    shadowItApps,
    summary: {
      totalEvents: rows.length,
      dlpViolations: rows.filter((r) => r.event_type === 'DLP').length,
      casbEvents: rows.filter((r) => r.event_type === 'CASB').length,
      swgThreats: rows.filter((r) => r.event_type === 'SWG').length,
      shadowItDetected: rows.filter((r) => r.event_type === 'SHADOW_IT').length,
      blockedCount: rows.filter((r) => r.action_taken === 'BLOCKED').length,
    },
  };
}

export async function updateNetskopeEvent(user: AuthUser, id: string, actionTaken?: string, investigationStatus?: string, escalateToSoc?: boolean) {
  const db = getDb();
  const existing = await db.queryOne<any>('SELECT * FROM netskope_events WHERE id = $1', [id]);
  if (!existing) throw new Error('Netskope event not found');

  const now = new Date().toISOString();
  let linkedIncId = existing.linked_incident_id;

  if (escalateToSoc && !linkedIncId) {
    const incId = `inc-nsk-${uuidv4().slice(0, 6)}`;
    const incCode = `INC-2026-${Math.floor(6000 + Math.random() * 3000)}`;
    const jiraKey = `SOC-${Math.floor(6000 + Math.random() * 3000)}`;
    await db.query(
      `INSERT INTO jira_tickets (id, ticket_key, title, ticket_type, priority, status, assignee_name, reporter_name, linked_entity_type, linked_entity_id, is_simulated, created_at, updated_at)
       VALUES ($1,$2,$3,'INCIDENT','P1','OPEN','Priya Nair',$4,'INCIDENT',$5,1,$6,$6)`,
      [`jra-${uuidv4().slice(0, 6)}`, jiraKey, `Netskope ${existing.event_type}: ${existing.object_name} to ${existing.app_name}`, user.fullName, incId, now]
    );
    await db.query(
      `INSERT INTO incidents (
        id, incident_code, title, description, scenario_tag, severity, priority, status,
        detection_source, affected_asset, business_impact, assigned_to, commander_id, current_tier,
        jira_ticket_key, timeline_json, evidence_json, iocs_json, response_actions_json,
        escalation_history_json, communication_history_json, handoff_package_json, post_incident_review_json,
        client_notified, is_simulated, detected_at, acknowledged_at, created_at, updated_at
      ) VALUES ($1,$2,$3,$4,'DATA_EXFILTRATION',$5,'P1','TRIAGED','Netskope SSE/DLP Lab',$6,$7,'usr-l3-2',$8,'L3',$9,$10,'[]','[]','[]','[]','[]','{}','{}',0,1,$11,$11,$11,$11)`,
      [
        incId,
        incCode,
        `Netskope ${existing.event_type} Escalation: ${existing.object_name || existing.app_name}`,
        `User ${existing.user_email} on ${existing.device_name} triggered ${existing.dlp_policy} (${existing.file_size_mb} MB to ${existing.app_name}).`,
        existing.severity,
        existing.device_name,
        `Potential unauthorized cloud data transfer via ${existing.app_name}.`,
        user.id,
        jiraKey,
        JSON.stringify([{ ts: now, actor: user.fullName, phase: 'TRIAGED', detail: `Escalated Netskope event ${existing.event_code} to Incident ${incCode}.` }]),
        now,
      ]
    );
    linkedIncId = incId;
  }

  await db.query(
    `UPDATE netskope_events SET action_taken = $1, investigation_status = $2, linked_incident_id = $3 WHERE id = $4`,
    [actionTaken || existing.action_taken, escalateToSoc ? 'ESCALATED' : investigationStatus || existing.investigation_status, linkedIncId, id]
  );

  await recordAuditLog({
    user,
    action: escalateToSoc ? 'NETSKOPE_ESCALATED_TO_INCIDENT' : 'NETSKOPE_POLICY_UPDATED',
    entityType: 'NETSKOPE',
    recordId: existing.event_code,
    newValue: { actionTaken: actionTaken || existing.action_taken, investigationStatus, linkedIncId },
  });

  return db.queryOne('SELECT * FROM netskope_events WHERE id = $1', [id]);
}

// ============================================================================
// RAPID7 INSIGHTVM ENGINE
// ============================================================================
export async function getRapid7Workspace() {
  const db = getDb();
  const [assetsRes, vulnsRes, scansRes] = await Promise.all([
    db.query<any>('SELECT * FROM assets ORDER BY criticality ASC'),
    db.query<any>('SELECT * FROM vulnerabilities ORDER BY cvss_score DESC'),
    db.query<any>('SELECT * FROM rapid7_scans ORDER BY started_at DESC'),
  ]);

  const nowMs = Date.now();
  const vulns = vulnsRes.rows.map((v) => {
    const daysOpen = Math.max(1, Math.floor((nowMs - new Date(v.detected_at).getTime()) / 86_400_000));
    const overdue = !['FIXED', 'VERIFIED', 'CLOSED'].includes(v.status) && new Date(v.due_date).getTime() < nowMs;
    const realRiskScore = Math.min(1000, Math.round(Number(v.cvss_score) * 75 + (v.exploitability === 'EXPLOITED_IN_WILD' ? 250 : v.exploitability === 'POC_AVAILABLE' ? 140 : 60)));
    return { ...v, daysOpen, overdue, realRiskScore };
  });

  return {
    assets: assetsRes.rows,
    vulnerabilities: vulns,
    scans: scansRes.rows,
    summary: {
      discoveredAssets: assetsRes.rows.length,
      totalVulns: vulns.length,
      criticalCount: vulns.filter((v) => v.severity === 'CRITICAL' && v.status !== 'CLOSED').length,
      overdueCount: vulns.filter((v) => v.overdue).length,
      avgRealRisk: vulns.length ? Math.round(vulns.reduce((s, v) => s + v.realRiskScore, 0) / vulns.length) : 0,
      scansCompleted: scansRes.rows.length,
    },
  };
}

export async function runSimulatedRapid7Scan(user: AuthUser, scanName: string, targetScope: string, scanTemplate: string) {
  const db = getDb();
  const id = `r7-scan-${uuidv4().slice(0, 6)}`;
  const now = new Date().toISOString();
  const vulnsRes = await db.query<any>("SELECT severity FROM vulnerabilities WHERE status != 'CLOSED'");
  const crit = vulnsRes.rows.filter((v) => v.severity === 'CRITICAL').length;
  const high = vulnsRes.rows.filter((v) => v.severity === 'HIGH').length;
  const med = vulnsRes.rows.filter((v) => v.severity === 'MEDIUM').length;

  await db.query(
    `INSERT INTO rapid7_scans (id, scan_name, target_scope, scan_template, status, assets_scanned, critical_found, high_found, medium_found, started_by, started_at, completed_at)
     VALUES ($1,$2,$3,$4,'COMPLETED',8,$5,$6,$7,$8,$9,$9)`,
    [id, scanName || 'On-Demand Enterprise Audit Scan', targetScope || '10.42.0.0/16, 198.51.100.0/24', scanTemplate || 'Full Audit + Exploitability', crit, high, med, user.fullName, now]
  );

  await recordAuditLog({
    user,
    action: 'RAPID7_SCAN_EXECUTED',
    entityType: 'VULNERABILITY',
    recordId: id,
    newValue: { scanName, targetScope, crit, high },
  });

  return db.queryOne('SELECT * FROM rapid7_scans WHERE id = $1', [id]);
}

// ============================================================================
// GHAS + SAST + DAST APPSEC ENGINE
// ============================================================================
export async function getAppSecWorkspace(mode: 'ghas' | 'sast-dast') {
  const db = getDb();
  const { rows } = await db.query<any>('SELECT * FROM ghas_appsec_findings ORDER BY detected_at DESC');
  const ghasRows = rows.filter((r) => r.tool_source.startsWith('GHAS'));
  const sastRows = rows.filter((r) => r.tool_source === 'SAST' || r.tool_source === 'GHAS_CODE' || r.tool_source === 'GHAS_SECRET');
  const dastRows = rows.filter((r) => r.tool_source === 'DAST');

  const repositories = [
    { name: 'meridian-org/auth-token-service', branch: 'main', secretScanning: true, codeql: true, dependabot: true, openCritical: rows.filter((r) => r.repository === 'meridian-org/auth-token-service' && r.severity === 'CRITICAL' && r.status !== 'VERIFIED_CLOSED').length, owner: 'Maya Lin' },
    { name: 'meridian-org/partner-api-gw', branch: 'main', secretScanning: true, codeql: true, dependabot: true, openCritical: rows.filter((r) => r.repository === 'meridian-org/partner-api-gw' && r.severity === 'CRITICAL' && r.status !== 'VERIFIED_CLOSED').length, owner: 'Maya Lin' },
    { name: 'meridian-org/ledger-worker', branch: 'main', secretScanning: true, codeql: true, dependabot: true, openCritical: rows.filter((r) => r.repository === 'meridian-org/ledger-worker' && r.severity === 'CRITICAL' && r.status !== 'VERIFIED_CLOSED').length, owner: 'Nadia Alvarez' },
    { name: 'meridian-org/soc-portal-ui', branch: 'main', secretScanning: true, codeql: true, dependabot: false, openCritical: 0, owner: 'Samuel Okafor' },
  ];

  return {
    mode,
    repositories,
    findings: mode === 'ghas' ? ghasRows : [...sastRows, ...dastRows],
    sastFindings: sastRows,
    dastFindings: dastRows,
    allFindings: rows,
    summary: {
      total: rows.length,
      secrets: rows.filter((r) => r.tool_source === 'GHAS_SECRET').length,
      codeScanning: rows.filter((r) => r.tool_source === 'GHAS_CODE' || r.tool_source === 'SAST').length,
      dependabot: rows.filter((r) => r.tool_source === 'GHAS_DEPENDABOT').length,
      dast: dastRows.length,
      verifiedClosed: rows.filter((r) => r.status === 'VERIFIED_CLOSED').length,
    },
  };
}

export async function updateAppSecFinding(user: AuthUser, id: string, body: { status?: string; validationNotes?: string; createJira?: boolean }) {
  const db = getDb();
  const existing = await db.queryOne<any>('SELECT * FROM ghas_appsec_findings WHERE id = $1', [id]);
  if (!existing) throw new Error('AppSec finding not found');
  const now = new Date().toISOString();
  let jiraKey = existing.jira_ticket_key;

  if (body.createJira && !jiraKey) {
    jiraKey = `SEC-${Math.floor(8900 + Math.random() * 1000)}`;
    await db.query(
      `INSERT INTO jira_tickets (id, ticket_key, title, ticket_type, priority, status, assignee_name, reporter_name, linked_entity_type, linked_entity_id, is_simulated, created_at, updated_at)
       VALUES ($1,$2,$3,'VULNERABILITY',$4,'OPEN',$5,$6,'APPSEC_FINDING',$7,1,$8,$8)`,
      [`jra-${uuidv4().slice(0, 6)}`, jiraKey, `[${existing.finding_code}] ${existing.title}`, existing.severity === 'CRITICAL' ? 'P1' : 'P2', existing.developer_owner, user.fullName, existing.id, now]
    );
  }

  const nextStatus = body.createJira ? 'JIRA_ASSIGNED' : body.status || existing.status;
  await db.query(
    `UPDATE ghas_appsec_findings SET status = $1, validation_notes = $2, jira_ticket_key = $3, updated_at = $4 WHERE id = $5`,
    [nextStatus, body.validationNotes ?? existing.validation_notes, jiraKey, now, id]
  );

  await recordAuditLog({
    user,
    action: 'APPSEC_FINDING_UPDATED',
    entityType: 'APPSEC_FINDING',
    recordId: existing.finding_code,
    previousValue: existing.status,
    newValue: { status: nextStatus, jiraKey },
  });

  return db.queryOne('SELECT * FROM ghas_appsec_findings WHERE id = $1', [id]);
}

// ============================================================================
// JIRA SECURITY SERVICE MANAGEMENT ENGINE
// ============================================================================
export async function getJiraWorkspace(filterType = 'ALL', filterStatus = 'ALL') {
  const db = getDb();
  const [ticketsRes, commentsRes] = await Promise.all([
    db.query<any>('SELECT * FROM jira_tickets ORDER BY created_at DESC'),
    db.query<any>('SELECT * FROM jira_ticket_comments ORDER BY created_at DESC'),
  ]);

  let tickets = ticketsRes.rows.map((t) => ({
    ...t,
    comments: commentsRes.rows.filter((c) => c.ticket_id === t.id),
  }));

  const weeklyReport = {
    totalTickets: ticketsRes.rows.length,
    openTickets: ticketsRes.rows.filter((t) => !['RESOLVED', 'CLOSED'].includes(t.status)).length,
    p1Open: ticketsRes.rows.filter((t) => t.priority === 'P1' && !['RESOLVED', 'CLOSED'].includes(t.status)).length,
    waitingEngineering: ticketsRes.rows.filter((t) => t.status === 'WAITING_ENGINEERING').length,
    closedThisWeek: ticketsRes.rows.filter((t) => ['RESOLVED', 'CLOSED'].includes(t.status)).length,
    byType: ['INCIDENT', 'VULNERABILITY', 'CLOUD_REMEDIATION', 'SECURITY_REQUEST', 'CHANGE_REQUEST'].map((tp) => ({
      type: tp,
      count: ticketsRes.rows.filter((t) => t.ticket_type === tp).length,
    })),
  };

  if (filterType !== 'ALL') tickets = tickets.filter((t) => t.ticket_type === filterType);
  if (filterStatus !== 'ALL') tickets = tickets.filter((t) => t.status === filterStatus);

  return { tickets, weeklyReport };
}

export async function createJiraTicket(user: AuthUser, body: { title: string; ticketType: string; priority: string; assigneeName: string; linkedEntityId?: string }) {
  const db = getDb();
  const id = `jra-${uuidv4().slice(0, 6)}`;
  const prefix = body.ticketType === 'INCIDENT' ? 'SOC' : 'SEC';
  const key = `${prefix}-${Math.floor(4300 + Math.random() * 5500)}`;
  const now = new Date().toISOString();

  await db.query(
    `INSERT INTO jira_tickets (id, ticket_key, title, ticket_type, priority, status, assignee_name, reporter_name, linked_entity_type, linked_entity_id, is_simulated, created_at, updated_at)
     VALUES ($1,$2,$3,$4,$5,'OPEN',$6,$7,$8,$9,1,$10,$10)`,
    [id, key, body.title, body.ticketType || 'INCIDENT', body.priority || 'P2', body.assigneeName || 'Rohan Kulkarni', user.fullName, body.ticketType || 'INCIDENT', body.linkedEntityId || null, now]
  );

  await recordAuditLog({
    user,
    action: 'JIRA_TICKET_CREATED',
    entityType: 'JIRA_TICKET',
    recordId: key,
    newValue: { title: body.title, type: body.ticketType, priority: body.priority, assignee: body.assigneeName },
  });

  return db.queryOne('SELECT * FROM jira_tickets WHERE id = $1', [id]);
}

export async function updateJiraTicket(user: AuthUser, id: string, body: { status?: string; priority?: string; assigneeName?: string; comment?: string; attachmentName?: string }) {
  const db = getDb();
  const existing = await db.queryOne<any>('SELECT * FROM jira_tickets WHERE id = $1', [id]);
  if (!existing) throw new Error('Jira ticket not found');
  const now = new Date().toISOString();

  await db.query(
    `UPDATE jira_tickets SET status = $1, priority = $2, assignee_name = $3, updated_at = $4 WHERE id = $5`,
    [body.status || existing.status, body.priority || existing.priority, body.assigneeName || existing.assignee_name, now, id]
  );

  if (body.comment && body.comment.trim()) {
    await db.query(
      `INSERT INTO jira_ticket_comments (id, ticket_id, author_name, body, attachment_name, created_at)
       VALUES ($1,$2,$3,$4,$5,$6)`,
      [`jcmt-${uuidv4().slice(0, 6)}`, id, user.fullName, body.comment.trim(), body.attachmentName || null, now]
    );
  }

  await recordAuditLog({
    user,
    action: 'JIRA_TICKET_UPDATED',
    entityType: 'JIRA_TICKET',
    recordId: existing.ticket_key,
    previousValue: { status: existing.status, priority: existing.priority, assignee: existing.assignee_name },
    newValue: { status: body.status || existing.status, priority: body.priority || existing.priority, assignee: body.assigneeName || existing.assignee_name },
  });

  return db.queryOne('SELECT * FROM jira_tickets WHERE id = $1', [id]);
}
