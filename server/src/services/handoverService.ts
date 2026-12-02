import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/adapter.js';
import { evaluateAlertSla, evaluateIncidentSla, getSlaPolicyMap } from './slaEngine.js';

export async function generateLiveHandoverDraft(params: {
  direction: 'INDIA_TO_US' | 'US_TO_INDIA';
  outgoingLeadId: string;
  incomingLeadId: string;
  shiftStart?: string;
  shiftEnd?: string;
  notes?: string;
  customBlockers?: string[];
}) {
  const db = getDb();
  const policies = await getSlaPolicyMap();
  const now = new Date();
  const nowIso = now.toISOString();
  const shiftStart = params.shiftStart || new Date(now.getTime() - 8 * 3_600_000).toISOString();
  const shiftEnd = params.shiftEnd || nowIso;

  const [incidentsRes, alertsRes, vulnsRes, usersRes, clientActionsRes, runbooksRes] = await Promise.all([
    db.query<any>("SELECT * FROM incidents WHERE status != 'CLOSED' ORDER BY priority ASC, detected_at DESC"),
    db.query<any>("SELECT * FROM alerts WHERE status NOT IN ('RESOLVED', 'CLOSED') ORDER BY priority ASC, event_timestamp DESC"),
    db.query<any>("SELECT * FROM vulnerabilities WHERE status NOT IN ('VERIFIED', 'CLOSED') ORDER BY cvss_score DESC"),
    db.query<any>('SELECT id, full_name, tier FROM users'),
    db.query<any>("SELECT * FROM client_actions WHERE status != 'COMPLETED' ORDER BY priority ASC"),
    db.query<any>("SELECT * FROM runbook_executions WHERE status = 'AWAITING_APPROVAL'"),
  ]);

  const userMap: Record<string, string> = {};
  for (const u of usersRes.rows) userMap[u.id] = u.full_name;

  const openP1P2Incidents = incidentsRes.rows
    .filter((i) => i.priority === 'P1' || i.priority === 'P2')
    .map((i) => ({
      id: i.id,
      code: i.incident_code,
      title: i.title,
      priority: i.priority,
      status: i.status,
      owner: i.assigned_to ? userMap[i.assigned_to] || i.assigned_to : 'Unassigned',
      sla: evaluateIncidentSla(i, policies, nowIso),
    }));

  const unresolvedAlerts = alertsRes.rows.map((a) => ({
    id: a.id,
    code: a.alert_code,
    title: a.title,
    severity: a.severity,
    priority: a.priority,
    status: a.status,
    owner: a.assigned_to ? userMap[a.assigned_to] || a.assigned_to : 'Unassigned',
    sla: evaluateAlertSla(a, policies, nowIso),
  }));

  const pendingInvestigations = [
    ...incidentsRes.rows
      .filter((i) => ['TRIAGED', 'INVESTIGATING', 'CONTAINMENT'].includes(i.status))
      .map((i) => ({ id: i.id, code: i.incident_code, title: i.title, owner: i.assigned_to ? userMap[i.assigned_to] : 'Unassigned' })),
    ...alertsRes.rows
      .filter((a) => ['TRIAGING', 'INVESTIGATING'].includes(a.status) && !a.incident_id)
      .map((a) => ({ id: a.id, code: a.alert_code, title: a.title, owner: a.assigned_to ? userMap[a.assigned_to] : 'Unassigned' })),
  ];

  const slaSensitiveTickets = [
    ...unresolvedAlerts
      .filter((a) => a.sla.breached || a.sla.atRisk)
      .map((a) => ({
        code: a.code,
        type: 'ALERT',
        priority: a.priority,
        status: a.sla.status,
        remaining: `${a.sla.remainingMinutes} min`,
        owner: a.owner,
      })),
    ...openP1P2Incidents
      .filter((i) => i.sla.breached || i.sla.atRisk)
      .map((i) => ({
        code: i.code,
        type: 'INCIDENT',
        priority: i.priority,
        status: i.sla.status,
        remaining: `${i.sla.remainingMinutes} min`,
        owner: i.owner,
      })),
  ];

  const vulnFollowups = vulnsRes.rows
    .filter((v) => v.priority === 'P1' || v.status === 'FIXED' || new Date(v.due_date).getTime() < now.getTime())
    .map((v) => ({
      id: v.id,
      code: v.vuln_code,
      cve: v.cve_id,
      owner: v.remediation_owner,
      status: v.status,
      overdue: new Date(v.due_date).getTime() < now.getTime(),
      dueDate: v.due_date.slice(0, 10),
    }));

  const pendingClientResponses = clientActionsRes.rows.map((ca) => ({
    id: ca.id,
    stakeholder: ca.owner,
    topic: ca.title,
    priority: ca.priority,
    status: ca.status,
    dueDate: ca.due_date,
  }));

  const autoBlockers: string[] = [...(params.customBlockers || [])];
  if (runbooksRes.rows.length > 0) {
    autoBlockers.push(`${runbooksRes.rows.length} runbook response action(s) awaiting SOC Lead approval.`);
  }
  const unassignedOpen = unresolvedAlerts.filter((a) => a.owner === 'Unassigned').length;
  if (unassignedOpen > 0) {
    autoBlockers.push(`${unassignedOpen} unresolved SIEM alert(s) currently unassigned.`);
  }
  const overdueVulns = vulnFollowups.filter((v) => v.overdue).length;
  if (overdueVulns > 0) {
    autoBlockers.push(`${overdueVulns} overdue vulnerability remediation item(s) require engineering escalation.`);
  }

  const nextActions = [
    ...openP1P2Incidents.slice(0, 3).map((i) => ({
      action: `Drive ${i.code} (${i.status}) to next containment/resolution milestone`,
      owner: i.owner,
    })),
    ...unresolvedAlerts
      .filter((a) => a.owner === 'Unassigned')
      .slice(0, 2)
      .map((a) => ({
        action: `Assign and triage ${a.code} (${a.severity})`,
        owner: userMap[params.incomingLeadId] || 'Incoming Lead',
      })),
  ];

  const summaryText = `Automated ${params.direction.replace(/_/g, ' ')} handover compiled from live SOC records: ${openP1P2Incidents.length} open P1/P2 incident(s), ${unresolvedAlerts.length} unresolved SIEM alert(s), ${slaSensitiveTickets.length} SLA-sensitive ticket(s), ${vulnFollowups.length} priority vulnerability follow-up(s), and ${pendingClientResponses.length} pending client governance item(s).`;

  const checklist = [
    { item: 'Open P1/P2 incidents and active containment actions verified', checked: true },
    { item: 'Unresolved alerts and SLA-at-risk countdowns reviewed', checked: true },
    { item: 'Pending client communications and escalations documented', checked: true },
    { item: 'Vulnerability follow-ups and blockers assigned', checked: true },
    { item: 'Incoming shift lead formal acknowledgement obtained', checked: false },
  ];

  const id = `ho-${uuidv4().slice(0, 8)}`;
  const datePart = nowIso.slice(0, 10).replace(/-/g, '');
  const dirShort = params.direction === 'INDIA_TO_US' ? 'IN2US' : 'US2IN';
  const handoverCode = `HO-${datePart}-${dirShort}-${Math.floor(100 + Math.random() * 900)}`;

  return {
    id,
    handover_code: handoverCode,
    direction: params.direction,
    shift_start: shiftStart,
    shift_end: shiftEnd,
    outgoing_lead_id: params.outgoingLeadId,
    incoming_lead_id: params.incomingLeadId,
    status: 'SUBMITTED',
    summary_text: summaryText,
    open_p1_p2_incidents: openP1P2Incidents,
    unresolved_alerts: unresolvedAlerts,
    pending_investigations: pendingInvestigations,
    sla_sensitive_tickets: slaSensitiveTickets,
    vuln_followups: vulnFollowups,
    pending_client_responses: pendingClientResponses,
    blockers: autoBlockers,
    next_actions: nextActions,
    checklist,
    notes: params.notes || '',
  };
}
