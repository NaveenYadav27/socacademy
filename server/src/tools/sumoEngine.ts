import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/adapter.js';
import { recordAuditLog } from '../middleware/audit.js';
import type { AuthUser } from '../middleware/auth.js';

export interface SumoRawLog {
  id: string;
  timestamp: string;
  collector: string;
  _sourceCategory: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';
  host: string;
  user: string;
  source_ip: string;
  dest_ip: string;
  eventName: string;
  status: string;
  mitre: string;
  message: string;
  fields: Record<string, string | number | boolean>;
}

function minsAgo(m: number): string {
  return new Date(Date.now() - m * 60_000).toISOString();
}

export function getSumoLogDataset(): SumoRawLog[] {
  return [
    // AWS CloudTrail logs
    { id: 'log-1', timestamp: minsAgo(95), collector: 'AWS-CloudTrail-Hosted', _sourceCategory: 'prod/aws/cloudtrail', severity: 'CRITICAL', host: 'iam.amazonaws.com', user: 'aws-prod-iam-ci-deployer', source_ip: '185.220.101.47', dest_ip: '52.94.236.248', eventName: 'AttachUserPolicy', status: 'SUCCESS', mitre: 'T1098.001', message: 'AttachUserPolicy AdministratorAccess to aws-prod-iam-ci-deployer from AS205100 Tor Exit', fields: { policyArn: 'arn:aws:iam::aws:policy/AdministratorAccess', accountId: '4829-1102-8831', userAgent: 'aws-cli/2.15.0' } },
    { id: 'log-2', timestamp: minsAgo(94), collector: 'AWS-CloudTrail-Hosted', _sourceCategory: 'prod/aws/cloudtrail', severity: 'CRITICAL', host: 'iam.amazonaws.com', user: 'aws-prod-iam-ci-deployer', source_ip: '185.220.101.47', dest_ip: '52.94.236.248', eventName: 'CreateAccessKey', status: 'SUCCESS', mitre: 'T1098.001', message: 'CreateAccessKey minted AKIA4X99812KSIMULATED outside CI/CD window', fields: { accessKeyId: 'AKIA4X99812KSIMULATED', accountId: '4829-1102-8831' } },
    { id: 'log-3', timestamp: minsAgo(88), collector: 'AWS-CloudTrail-Hosted', _sourceCategory: 'prod/aws/cloudtrail', severity: 'HIGH', host: 'secretsmanager.amazonaws.com', user: 'aws-prod-iam-ci-deployer', source_ip: '185.220.101.47', dest_ip: '52.94.236.248', eventName: 'GetSecretValue', status: 'SUCCESS', mitre: 'T1552.005', message: 'Accessed secret prod-db-creds via rogue IAM access key', fields: { secretId: 'prod-db-creds', accountId: '4829-1102-8831' } },
    { id: 'log-4', timestamp: minsAgo(52), collector: 'AWS-CloudTrail-Hosted', _sourceCategory: 'prod/aws/cloudtrail', severity: 'HIGH', host: 's3.amazonaws.com', user: 'nalvarez@meridianfintech.com', source_ip: '10.42.18.14', dest_ip: '52.217.132.18', eventName: 'PutBucketPolicy', status: 'SUCCESS', mitre: 'T1530', message: 'PutBucketPolicy Principal="*" applied on meridian-prod-ledger-exports-s3', fields: { bucket: 'meridian-prod-ledger-exports-s3', publicRead: true } },
    { id: 'log-5', timestamp: minsAgo(19), collector: 'AWS-CloudTrail-Hosted', _sourceCategory: 'prod/aws/cloudtrail', severity: 'CRITICAL', host: 'signin.aws.amazon.com', user: 'root', source_ip: '45.134.26.191', dest_ip: '54.239.28.85', eventName: 'ConsoleLogin', status: 'FAILURE', mitre: 'T1078.004', message: 'AWS Root ConsoleLogin attempt without hardware MFA from residential proxy', fields: { mfaUsed: 'No', accountId: '4829-1102-8831' } },

    // Okta & VPN Authentication logs
    { id: 'log-6', timestamp: minsAgo(32), collector: 'Okta-Cloud2Cloud', _sourceCategory: 'corp/auth/okta', severity: 'MEDIUM', host: 'okta.meridianfintech.com', user: 'jmartinez@meridianfintech.com', source_ip: '197.210.70.114', dest_ip: '198.51.100.10', eventName: 'user.authentication.mfa', status: 'FAILURE', mitre: 'T1621', message: 'MFA push challenge rejected (attempt 1 of 7) from Lagos, NG', fields: { country: 'NG', pushRetries: 1 } },
    { id: 'log-7', timestamp: minsAgo(30), collector: 'Okta-Cloud2Cloud', _sourceCategory: 'corp/auth/okta', severity: 'HIGH', host: 'okta.meridianfintech.com', user: 'jmartinez@meridianfintech.com', source_ip: '197.210.70.114', dest_ip: '198.51.100.10', eventName: 'user.authentication.mfa', status: 'FAILURE', mitre: 'T1621', message: 'MFA push fatigue burst (attempts 2-6) from Lagos, NG', fields: { country: 'NG', pushRetries: 6 } },
    { id: 'log-8', timestamp: minsAgo(26), collector: 'Okta-Cloud2Cloud', _sourceCategory: 'corp/auth/okta', severity: 'HIGH', host: 'vpn-us-east-gw02', user: 'jmartinez@meridianfintech.com', source_ip: '197.210.70.114', dest_ip: '198.51.100.10', eventName: 'user.session.start', status: 'SUCCESS', mitre: 'T1078', message: 'Impossible travel VPN login accepted after 7 MFA pushes (NYC -> Lagos in 19m)', fields: { country: 'NG', pushRetries: 7, velocityKmH: 26800 } },
    { id: 'log-9', timestamp: minsAgo(48), collector: 'Linux-Installed-01', _sourceCategory: 'corp/auth/ssh', severity: 'MEDIUM', host: 'prod-bastion-01.corp.meridian', user: 'root', source_ip: '103.149.86.21', dest_ip: '10.42.18.204', eventName: 'sshd.failed_password', status: 'FAILURE', mitre: 'T1110.001', message: 'Failed password for invalid user root from 103.149.86.21 port 52910 ssh2', fields: { attempts: 184, port: 22 } },
    { id: 'log-10', timestamp: minsAgo(44), collector: 'Linux-Installed-01', _sourceCategory: 'corp/auth/ssh', severity: 'HIGH', host: 'prod-bastion-01.corp.meridian', user: 'svc_deploy', source_ip: '103.149.86.21', dest_ip: '10.42.18.204', eventName: 'sshd.accepted_password', status: 'SUCCESS', mitre: 'T1078', message: 'Accepted password for svc_deploy from 103.149.86.21 after brute-force burst', fields: { port: 22, authMethod: 'password' } },

    // Endpoint / EDR logs
    { id: 'log-11', timestamp: minsAgo(39), collector: 'EDR-Hosted-Stream', _sourceCategory: 'corp/edr/endpoint', severity: 'CRITICAL', host: 'WKSTN-FIN-0942.corp.meridian', user: 'rkim@meridianfintech.com', source_ip: '10.18.94.42', dest_ip: '10.18.0.12', eventName: 'ProcessRollup2', status: 'ALERT', mitre: 'T1490', message: 'vssadmin.exe delete shadows /all /quiet spawned by WINWORD.EXE -> powershell.exe', fields: { parentProcess: 'WINWORD.EXE', commandLine: 'vssadmin.exe delete shadows /all /quiet' } },
    { id: 'log-12', timestamp: minsAgo(37), collector: 'EDR-Hosted-Stream', _sourceCategory: 'corp/edr/endpoint', severity: 'CRITICAL', host: 'WKSTN-FIN-0942.corp.meridian', user: 'rkim@meridianfintech.com', source_ip: '10.18.94.42', dest_ip: '185.220.101.47', eventName: 'NetworkConnectIP4', status: 'ALERT', mitre: 'T1071.001', message: 'Outbound C2 beacon from payload.dll to cdn-update-sync.xyz:443', fields: { domain: 'cdn-update-sync.xyz', dstPort: 443 } },
    { id: 'log-13', timestamp: minsAgo(62), collector: 'EDR-Hosted-Stream', _sourceCategory: 'corp/edr/endpoint', severity: 'HIGH', host: 'LAPTOP-ENG-2214.corp.meridian', user: 'sokafor@meridianfintech.com', source_ip: '10.22.14.88', dest_ip: '91.214.124.19', eventName: 'PowerShellScriptBlock', status: 'ALERT', mitre: 'T1003.001', message: 'EventID 4104 EncodedCommand attempting comsvcs.dll MiniDump against lsass.exe', fields: { eventId: 4104, targetProcess: 'lsass.exe' } },

    // DNS logs
    { id: 'log-14', timestamp: minsAgo(36), collector: 'CoreDNS-Syslog', _sourceCategory: 'corp/net/dns', severity: 'HIGH', host: 'dns-corp-01', user: 'rkim@meridianfintech.com', source_ip: '10.18.94.42', dest_ip: '10.18.0.53', eventName: 'DNSQuery', status: 'RESOLVED', mitre: 'T1071.004', message: 'Suspicious newly registered domain lookup: cdn-update-sync.xyz (A record)', fields: { qtype: 'A', domain: 'cdn-update-sync.xyz', domainAgeDays: 2 } },
    { id: 'log-15', timestamp: minsAgo(22), collector: 'CoreDNS-Syslog', _sourceCategory: 'corp/net/dns', severity: 'HIGH', host: 'dns-corp-01', user: 'rkim@meridianfintech.com', source_ip: '10.18.94.42', dest_ip: '10.18.0.53', eventName: 'DNSQuery', status: 'RESOLVED', mitre: 'T1048.003', message: 'High-entropy TXT query 4d6572696469616e4c6564676572.exfil-dns.biz (DNS Tunneling)', fields: { qtype: 'TXT', domain: 'exfil-dns.biz', entropy: 4.82 } },

    // Firewall logs
    { id: 'log-16', timestamp: minsAgo(140), collector: 'PaloAlto-CloudSyslog', _sourceCategory: 'corp/net/firewall', severity: 'CRITICAL', host: 'fw-edge-us-east-01', user: 'svc-ledger-sync', source_ip: '10.42.18.204', dest_ip: '66.203.125.15', eventName: 'TRAFFIC_ALLOW', status: 'ALLOW', mitre: 'T1567.002', message: 'Large outbound HTTPS transfer 4.8 GB to Mega.nz storage endpoint', fields: { dstPort: 443, bytesOut: 5153960755, app: 'mega-cloud' } },
    { id: 'log-17', timestamp: minsAgo(330), collector: 'PaloAlto-CloudSyslog', _sourceCategory: 'corp/net/firewall', severity: 'LOW', host: 'fw-internal-02', user: 'svc-rapid7-scanner', source_ip: '10.42.2.15', dest_ip: '10.42.18.204', eventName: 'PORT_SWEEP', status: 'ALLOW', mitre: 'T1046', message: 'Authorized Rapid7 InsightVM weekly scan (CHG-22014) across 10.42.0.0/16', fields: { portsProbed: 1024, changeTicket: 'CHG-22014' } },
    { id: 'log-18', timestamp: minsAgo(41), collector: 'PaloAlto-CloudSyslog', _sourceCategory: 'corp/net/firewall', severity: 'HIGH', host: 'fw-edge-us-east-01', user: 'svc_deploy', source_ip: '10.42.18.204', dest_ip: '185.220.101.47', eventName: 'TRAFFIC_ALLOW', status: 'ALLOW', mitre: 'T1571', message: 'Outbound non-standard TCP/4444 reverse-shell session established to 185.220.101.47', fields: { dstPort: 4444, bytesOut: 842100 } },

    // Application (Partner API Gateway) logs
    { id: 'log-19', timestamp: minsAgo(65), collector: 'Payments-HTTP-Source', _sourceCategory: 'prod/app/payments', severity: 'HIGH', host: 'api.meridianfintech.com', user: 'unauthenticated', source_ip: '172.64.118.42', dest_ip: '198.51.100.44', eventName: 'POST /oauth/token', status: '401', mitre: 'T1110.004', message: 'Credential stuffing burst: 401 Unauthorized on /oauth/token (batch 1)', fields: { httpStatus: 401, reqCount: 2800 } },
    { id: 'log-20', timestamp: minsAgo(64), collector: 'Payments-HTTP-Source', _sourceCategory: 'prod/app/payments', severity: 'HIGH', host: 'api.meridianfintech.com', user: 'unauthenticated', source_ip: '172.64.118.42', dest_ip: '198.51.100.44', eventName: 'POST /oauth/token', status: '401', mitre: 'T1110.004', message: 'Credential stuffing burst: 401 Unauthorized on /oauth/token (batch 2)', fields: { httpStatus: 401, reqCount: 3150 } },
    { id: 'log-21', timestamp: minsAgo(15), collector: 'Payments-HTTP-Source', _sourceCategory: 'prod/app/payments', severity: 'CRITICAL', host: 'api.meridianfintech.com', user: 'unauthenticated', source_ip: '45.155.205.49', dest_ip: '198.51.100.44', eventName: 'POST /v2/webhooks/preview', status: '200', mitre: 'T1190', message: 'SSRF probe targeting http://169.254.169.254/latest/meta-data/iam/security-credentials/', fields: { httpStatus: 200, targetUrl: '169.254.169.254' } },
  ];
}

export const SUMO_COLLECTORS = [
  { id: 'col-1', name: 'AWS-CloudTrail-Hosted', type: 'Hosted Collector', sourceType: 'AWS S3 / CloudTrail', sourceCategory: 'prod/aws/cloudtrail', status: 'HEALTHY', eventsPerMin: 412 },
  { id: 'col-2', name: 'Okta-Cloud2Cloud', type: 'Hosted Collector', sourceType: 'Cloud-to-Cloud API', sourceCategory: 'corp/auth/okta', status: 'HEALTHY', eventsPerMin: 285 },
  { id: 'col-3', name: 'EDR-Hosted-Stream', type: 'Hosted Collector', sourceType: 'HTTP Source (JSON)', sourceCategory: 'corp/edr/endpoint', status: 'HEALTHY', eventsPerMin: 940 },
  { id: 'col-4', name: 'PaloAlto-CloudSyslog', type: 'Hosted Collector', sourceType: 'Cloud Syslog (TLS)', sourceCategory: 'corp/net/firewall', status: 'HEALTHY', eventsPerMin: 1620 },
  { id: 'col-5', name: 'CoreDNS-Syslog', type: 'Installed Collector', sourceType: 'Syslog UDP/514', sourceCategory: 'corp/net/dns', status: 'HEALTHY', eventsPerMin: 1180 },
  { id: 'col-6', name: 'Linux-Installed-01', type: 'Installed Collector', sourceType: 'Local File (/var/log/auth.log)', sourceCategory: 'corp/auth/ssh', status: 'HEALTHY', eventsPerMin: 145 },
  { id: 'col-7', name: 'Payments-HTTP-Source', type: 'Hosted Collector', sourceType: 'HTTP Logs & Metrics', sourceCategory: 'prod/app/payments', status: 'HEALTHY', eventsPerMin: 730 },
];

export function executeSumoQuery(query: string, timeRangeMinutes = 1440) {
  const logs = getSumoLogDataset();
  const cutoff = Date.now() - timeRangeMinutes * 60_000;
  let filtered = logs.filter((l) => new Date(l.timestamp).getTime() >= cutoff);

  const stages = (query || '*').split('|').map((s) => s.trim()).filter(Boolean);
  const scopeStage = stages[0] || '*';

  // 1. Parse _sourceCategory filter
  const scMatch = scopeStage.match(/_sourceCategory=([^\s"]+)/i);
  if (scMatch && scMatch[1] !== '*') {
    const pattern = scMatch[1].replace(/\*/g, '').toLowerCase();
    filtered = filtered.filter((l) => l._sourceCategory.toLowerCase().includes(pattern));
  }

  // 2. Parse quoted or bare keyword tokens in scope stage
  const scopeWithoutCat = scopeStage.replace(/_sourceCategory=[^\s"]+/gi, '').trim();
  if (scopeWithoutCat && scopeWithoutCat !== '*') {
    const tokens = scopeWithoutCat.match(/"[^"]+"|\S+/g) || [];
    for (const rawTok of tokens) {
      const tok = rawTok.replace(/^"|"$/g, '').toLowerCase();
      if (!tok || tok === '*' || tok === 'and' || tok === 'or') continue;
      filtered = filtered.filter((l) => JSON.stringify(l).toLowerCase().includes(tok));
    }
  }

  let aggregation: { groupBy: string[]; rows: Record<string, string | number>[] } | null = null;
  const extractedFields = new Set<string>(['_sourceCategory', 'severity', 'host', 'user', 'source_ip', 'eventName', 'status', 'mitre']);

  // 3. Process pipe operators (where, count by, sort)
  for (const stage of stages.slice(1)) {
    const lower = stage.toLowerCase();
    if (lower.startsWith('where ')) {
      const expr = stage.slice(6).trim();
      const neq = expr.match(/^(\w+)\s*!=\s*"?([^"]+)"?$/);
      const eq = expr.match(/^(\w+)\s*=\s*"?([^"]+)"?$/);
      const inMatch = expr.match(/^(\w+)\s+in\s*\(([^)]+)\)/i);
      if (neq) {
        const [, field, val] = neq;
        filtered = filtered.filter((l: any) => String(l[field] ?? l.fields[field] ?? '').toLowerCase() !== val.toLowerCase());
      } else if (eq) {
        const [, field, val] = eq;
        filtered = filtered.filter((l: any) => String(l[field] ?? l.fields[field] ?? '').toLowerCase() === val.toLowerCase());
      } else if (inMatch) {
        const [, field, listStr] = inMatch;
        const vals = listStr.split(',').map((v) => v.trim().replace(/^"|"$/g, '').toLowerCase());
        filtered = filtered.filter((l: any) => vals.includes(String(l[field] ?? l.fields[field] ?? '').toLowerCase()));
      }
    } else if (lower.startsWith('count by ')) {
      const fields = stage.slice(9).split(',').map((f) => f.trim()).filter(Boolean);
      const counts = new Map<string, { row: Record<string, string | number>; _count: number }>();
      for (const l of filtered as any[]) {
        const keyParts = fields.map((f) => String(l[f] ?? l.fields[f] ?? 'N/A'));
        const key = keyParts.join('||');
        if (!counts.has(key)) {
          const rowObj: Record<string, string | number> = {};
          fields.forEach((f, i) => (rowObj[f] = keyParts[i]));
          counts.set(key, { row: rowObj, _count: 0 });
        }
        counts.get(key)!._count += 1;
      }
      aggregation = {
        groupBy: fields,
        rows: Array.from(counts.values())
          .map((v) => ({ ...v.row, _count: v._count }))
          .sort((a, b) => Number(b._count) - Number(a._count)),
      };
    } else if (lower.startsWith('sort by ') && aggregation) {
      const desc = lower.includes('desc');
      aggregation.rows.sort((a, b) => (desc ? Number(b._count) - Number(a._count) : Number(a._count) - Number(b._count)));
    }
  }

  for (const l of filtered) {
    Object.keys(l.fields).forEach((k) => extractedFields.add(k));
  }

  // Cloud SIEM Signals & Entity Insights derived dynamically
  const insights = [
    {
      id: 'INS-901',
      entity: 'aws-prod-iam-ci-deployer',
      entityType: 'IAM_USER',
      severity: 'CRITICAL',
      riskScore: 98,
      signalsCount: 3,
      tactics: ['Privilege Escalation', 'Persistence', 'Credential Access'],
      summary: 'AttachUserPolicy (AdministratorAccess) + CreateAccessKey + GetSecretValue from Tor Exit 185.220.101.47.',
      linkedIncident: 'INC-2026-0412',
    },
    {
      id: 'INS-902',
      entity: 'WKSTN-FIN-0942.corp.meridian',
      entityType: 'HOSTNAME',
      severity: 'CRITICAL',
      riskScore: 96,
      signalsCount: 4,
      tactics: ['Impact', 'Command & Control', 'Exfiltration'],
      summary: 'vssadmin shadow deletion + C2 beacon to cdn-update-sync.xyz + DNS tunneling to exfil-dns.biz.',
      linkedIncident: 'INC-2026-0413',
    },
    {
      id: 'INS-903',
      entity: 'jmartinez@meridianfintech.com',
      entityType: 'USER',
      severity: 'HIGH',
      riskScore: 84,
      signalsCount: 3,
      tactics: ['Credential Access', 'Initial Access'],
      summary: '7 MFA push fatigue attempts followed by impossible travel VPN login (NYC -> Lagos in 19m).',
      linkedAlert: 'SL-90433',
    },
  ];

  return {
    query,
    timeRangeMinutes,
    totalMatched: filtered.length,
    extractedFields: Array.from(extractedFields),
    events: filtered,
    aggregation,
    insights,
  };
}

export async function createSumoArtifact(user: AuthUser, body: { artifactType: string; name: string; query: string; scheduleCron?: string; severity?: string }) {
  const db = getDb();
  const id = `sumo-art-${uuidv4().slice(0, 6)}`;
  const now = new Date().toISOString();
  await db.query(
    `INSERT INTO sumo_saved_artifacts (id, artifact_type, name, query, schedule_cron, severity, status, created_by, created_at)
     VALUES ($1,$2,$3,$4,$5,$6,'ACTIVE',$7,$8)`,
    [id, body.artifactType, body.name, body.query, body.scheduleCron || null, body.severity || 'HIGH', user.fullName, now]
  );
  await recordAuditLog({
    user,
    action: 'SUMO_ARTIFACT_CREATED',
    entityType: 'SUMO_LOGIC',
    recordId: id,
    newValue: { type: body.artifactType, name: body.name },
  });
  return db.queryOne('SELECT * FROM sumo_saved_artifacts WHERE id = $1', [id]);
}

export async function promoteSumoLogToSiemAlert(user: AuthUser, logId: string, notes?: string) {
  const log = getSumoLogDataset().find((l) => l.id === logId);
  if (!log) throw new Error('Sumo Logic raw event not found');
  const db = getDb();
  const alertId = `alt-sumo-${uuidv4().slice(0, 6)}`;
  const alertCode = `SL-${Math.floor(92000 + Math.random() * 7900)}`;
  const now = new Date().toISOString();
  const prioMap: Record<string, string> = { CRITICAL: 'P1', HIGH: 'P2', MEDIUM: 'P3', LOW: 'P4', INFO: 'P4' };

  await db.query(
    `INSERT INTO alerts (
      id, alert_code, title, description, source_system, detection_rule, severity, priority, status,
      source_ip, destination_ip, user_identity, hostname, mitre_tactic, mitre_technique,
      correlation_id, enrichment_json, raw_event_json, notes_json, is_simulated, event_timestamp, created_at, updated_at
    ) VALUES ($1,$2,$3,$4,'Sumo Logic SIEM Lab',$5,$6,$7,'NEW',$8,$9,$10,$11,'Threat Detection',$12,$13,$14,$15,$16,1,$17,$17,$17)`,
    [
      alertId,
      alertCode,
      `[Sumo Lab] ${log.eventName}: ${log.message.slice(0, 90)}`,
      log.message,
      `SUMO-LAB-${log._sourceCategory.replace(/\//g, '-').toUpperCase()}`,
      log.severity === 'INFO' ? 'LOW' : log.severity,
      prioMap[log.severity] || 'P3',
      log.source_ip,
      log.dest_ip,
      log.user,
      log.host,
      log.mitre,
      `CORR-SUMO-${uuidv4().slice(0, 4).toUpperCase()}`,
      JSON.stringify({ sourceCategory: log._sourceCategory, collector: log.collector, promotedBy: user.fullName }),
      JSON.stringify(log),
      JSON.stringify(notes ? [{ ts: now, author: user.fullName, text: notes }] : []),
      now,
    ]
  );

  await recordAuditLog({
    user,
    action: 'SUMO_ALERT_PROMOTED',
    entityType: 'ALERT',
    recordId: alertCode,
    newValue: { fromLogId: logId, severity: log.severity },
  });

  return { alertId, alertCode, severity: log.severity };
}
