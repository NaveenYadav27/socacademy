import { getDb } from '../db/adapter.js';

export interface SlaPolicy {
  priority: string;
  label: string;
  ack_minutes: number;
  triage_minutes: number;
  escalation_minutes: number;
  resolution_minutes: number;
  updated_by: string | null;
  updated_at: string;
}

export interface ComputedSla {
  priority: string;
  stage: 'ACKNOWLEDGEMENT' | 'TRIAGE' | 'RESOLUTION' | 'MET';
  targetMinutes: number;
  elapsedMinutes: number;
  remainingMinutes: number;
  percentConsumed: number;
  status: 'ON_TRACK' | 'AT_RISK' | 'BREACHED' | 'MET';
  ackDurationMinutes: number | null;
  resolveDurationMinutes: number | null;
  breached: boolean;
  atRisk: boolean;
}

export async function getSlaPolicyMap(): Promise<Record<string, SlaPolicy>> {
  const db = getDb();
  const { rows } = await db.query<SlaPolicy>('SELECT * FROM sla_policies ORDER BY priority ASC');
  const map: Record<string, SlaPolicy> = {};
  for (const r of rows) {
    map[r.priority] = r;
  }
  return map;
}

function diffMinutes(startIso: string, endIso: string): number {
  const start = new Date(startIso).getTime();
  const end = new Date(endIso).getTime();
  return Math.max(0, Math.round(((end - start) / 60_000) * 10) / 10);
}

export function evaluateAlertSla(
  alert: {
    priority: string;
    status: string;
    event_timestamp: string;
    acknowledged_at: string | null;
    triaged_at: string | null;
    resolved_at: string | null;
    closed_at: string | null;
  },
  policies: Record<string, SlaPolicy>,
  nowIso: string = new Date().toISOString()
): ComputedSla {
  const policy = policies[alert.priority] || policies.P3 || {
    priority: alert.priority,
    label: alert.priority,
    ack_minutes: 60,
    triage_minutes: 120,
    escalation_minutes: 240,
    resolution_minutes: 1440,
    updated_by: null,
    updated_at: nowIso,
  };

  const ackDuration = alert.acknowledged_at ? diffMinutes(alert.event_timestamp, alert.acknowledged_at) : null;
  const endTs = alert.resolved_at || alert.closed_at;
  const resolveDuration = endTs ? diffMinutes(alert.event_timestamp, endTs) : null;

  if (alert.status === 'RESOLVED' || alert.status === 'CLOSED') {
    const elapsed = resolveDuration ?? diffMinutes(alert.event_timestamp, nowIso);
    const breached = elapsed > policy.resolution_minutes || (ackDuration !== null && ackDuration > policy.ack_minutes);
    return {
      priority: alert.priority,
      stage: 'MET',
      targetMinutes: policy.resolution_minutes,
      elapsedMinutes: elapsed,
      remainingMinutes: Math.max(0, Math.round((policy.resolution_minutes - elapsed) * 10) / 10),
      percentConsumed: Math.min(100, Math.round((elapsed / policy.resolution_minutes) * 100)),
      status: breached ? 'BREACHED' : 'MET',
      ackDurationMinutes: ackDuration,
      resolveDurationMinutes: resolveDuration,
      breached,
      atRisk: false,
    };
  }

  let stage: 'ACKNOWLEDGEMENT' | 'TRIAGE' | 'RESOLUTION' = 'RESOLUTION';
  let targetMinutes = policy.resolution_minutes;

  if (!alert.acknowledged_at && alert.status === 'NEW') {
    stage = 'ACKNOWLEDGEMENT';
    targetMinutes = policy.ack_minutes;
  } else if (!alert.triaged_at && (alert.status === 'ACKNOWLEDGED' || alert.status === 'TRIAGING')) {
    stage = 'TRIAGE';
    targetMinutes = policy.triage_minutes;
  }

  const elapsed = diffMinutes(alert.event_timestamp, nowIso);
  const remaining = Math.round((targetMinutes - elapsed) * 10) / 10;
  const pct = Math.round((elapsed / Math.max(1, targetMinutes)) * 100);
  const breached = remaining < 0;
  const atRisk = !breached && pct >= 70;

  return {
    priority: alert.priority,
    stage,
    targetMinutes,
    elapsedMinutes: elapsed,
    remainingMinutes: remaining,
    percentConsumed: Math.min(200, pct),
    status: breached ? 'BREACHED' : atRisk ? 'AT_RISK' : 'ON_TRACK',
    ackDurationMinutes: ackDuration,
    resolveDurationMinutes: null,
    breached,
    atRisk,
  };
}

export function evaluateIncidentSla(
  incident: {
    priority: string;
    status: string;
    detected_at: string;
    acknowledged_at: string | null;
    resolved_at: string | null;
    closed_at: string | null;
  },
  policies: Record<string, SlaPolicy>,
  nowIso: string = new Date().toISOString()
): ComputedSla {
  const policy = policies[incident.priority] || policies.P2 || {
    priority: incident.priority,
    label: incident.priority,
    ack_minutes: 30,
    triage_minutes: 60,
    escalation_minutes: 120,
    resolution_minutes: 480,
    updated_by: null,
    updated_at: nowIso,
  };

  const ackDuration = incident.acknowledged_at ? diffMinutes(incident.detected_at, incident.acknowledged_at) : null;
  const endTs = incident.resolved_at || incident.closed_at;
  const resolveDuration = endTs ? diffMinutes(incident.detected_at, endTs) : null;

  if (incident.status === 'CLOSED') {
    const elapsed = resolveDuration ?? diffMinutes(incident.detected_at, nowIso);
    const breached = elapsed > policy.resolution_minutes;
    return {
      priority: incident.priority,
      stage: 'MET',
      targetMinutes: policy.resolution_minutes,
      elapsedMinutes: elapsed,
      remainingMinutes: Math.max(0, Math.round((policy.resolution_minutes - elapsed) * 10) / 10),
      percentConsumed: Math.min(100, Math.round((elapsed / policy.resolution_minutes) * 100)),
      status: breached ? 'BREACHED' : 'MET',
      ackDurationMinutes: ackDuration,
      resolveDurationMinutes: resolveDuration,
      breached,
      atRisk: false,
    };
  }

  const stage = !incident.acknowledged_at ? 'ACKNOWLEDGEMENT' : 'RESOLUTION';
  const targetMinutes = stage === 'ACKNOWLEDGEMENT' ? policy.ack_minutes : policy.resolution_minutes;
  const elapsed = diffMinutes(incident.detected_at, nowIso);
  const remaining = Math.round((targetMinutes - elapsed) * 10) / 10;
  const pct = Math.round((elapsed / Math.max(1, targetMinutes)) * 100);
  const breached = remaining < 0;
  const atRisk = !breached && pct >= 70;

  return {
    priority: incident.priority,
    stage,
    targetMinutes,
    elapsedMinutes: elapsed,
    remainingMinutes: remaining,
    percentConsumed: Math.min(200, pct),
    status: breached ? 'BREACHED' : atRisk ? 'AT_RISK' : 'ON_TRACK',
    ackDurationMinutes: ackDuration,
    resolveDurationMinutes: null,
    breached,
    atRisk,
  };
}
