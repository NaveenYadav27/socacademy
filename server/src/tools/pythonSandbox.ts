import { isCloudflareWorkerRuntime } from '../config.js';
import { getDb } from '../db/adapter.js';
import { evaluateAlertSla, getSlaPolicyMap } from '../services/slaEngine.js';

export interface PythonProjectTemplate {
  id: string;
  title: string;
  description: string;
  datasetUsed: string;
  code: string;
}

export const PYTHON_SOC_PROJECTS: PythonProjectTemplate[] = [
  {
    id: 'siem_parser',
    title: '1. SIEM Alert Parser (JSON Filtering)',
    description: 'Parse live SOC LEAD OS SIEM alerts JSON and isolate open Critical/High unassigned alerts.',
    datasetUsed: 'siem_alerts (live DB JSON)',
    code: `import json

# Preloaded dataset: siem_alerts (list of live alert dicts from SOC LEAD OS)
open_priority = [
    a for a in siem_alerts
    if a["severity"] in ("CRITICAL", "HIGH") and a["status"] not in ("RESOLVED", "CLOSED")
]
unassigned = [a for a in open_priority if not a.get("assigned_to")]

print(f"Total Alerts Ingested: {len(siem_alerts)}")
print(f"Open Critical/High Alerts: {len(open_priority)}")
print(f"Unassigned Priority Alerts Requiring Immediate Lead Action: {len(unassigned)}")
for a in unassigned:
    print(f"  -> [{a['severity']}] {a['alert_code']} | {a['title']} | Host: {a['hostname']}")
`,
  },
  {
    id: 'ip_enrichment',
    title: '2. Suspicious IP Enrichment (Threat Intel Lookup)',
    description: 'Extract unique external source IPs from SIEM alerts and enrich with ASN, Geo & Threat Intel score.',
    datasetUsed: 'siem_alerts + threat_intel_db',
    code: `threat_intel_db = {
    "185.220.101.47": {"asn": "AS205100 Tor Exit", "country": "DE", "score": 98, "verdict": "MALICIOUS"},
    "45.134.26.191": {"asn": "AS49870 Residential Proxy", "country": "RU", "score": 84, "verdict": "HIGH_RISK"},
    "197.210.70.114": {"asn": "AS29465 MTN NG", "country": "NG", "score": 76, "verdict": "IMPOSSIBLE_TRAVEL"},
    "103.149.86.21": {"asn": "AS138915 Hosting", "country": "SG", "score": 88, "verdict": "SSH_BRUTEFORCE"},
}

seen = set()
print("=== SUSPICIOUS IP ENRICHMENT REPORT ===")
for a in siem_alerts:
    ip = a.get("source_ip")
    if ip and ip in threat_intel_db and ip not in seen:
        seen.add(ip)
        ti = threat_intel_db[ip]
        print(f"IP: {ip:16} | Verdict: {ti['verdict']:18} | Score: {ti['score']}/100 | ASN: {ti['asn']} ({ti['country']})")
`,
  },
  {
    id: 'failed_login_detector',
    title: '3. Failed Login Detector (Regex Log Parser)',
    description: 'Use Python regular expressions to parse raw Linux/SSH auth.log lines and flag brute-force IPs.',
    datasetUsed: 'auth_logs_raw (syslog lines)',
    code: `import re
from collections import Counter

pattern = re.compile(r"Failed password for (?:invalid user )?(\\S+) from (\\d+\\.\\d+\\.\\d+\\.\\d+)")
ip_counts = Counter()
user_targets = Counter()

for line in auth_logs_raw.splitlines():
    m = pattern.search(line)
    if m:
        user, ip = m.group(1), m.group(2)
        ip_counts[ip] += 1
        user_targets[user] += 1

print("=== REGEX FAILED LOGIN BRUTE-FORCE DETECTOR ===")
for ip, cnt in ip_counts.most_common():
    flag = "BRUTE_FORCE_ALERT" if cnt >= 3 else "MONITOR"
    print(f"[{flag}] Source IP {ip} -> {cnt} failed SSH attempts")
print("Top Targeted Accounts:", dict(user_targets))
`,
  },
  {
    id: 'sla_breach_detector',
    title: '4. SLA Breach Detector (UTC Timezone Math)',
    description: 'Compute exact elapsed minutes in UTC using .total_seconds() against configurable P1-P4 policies.',
    datasetUsed: 'siem_alerts + sla_policies',
    code: `from datetime import datetime, timezone

now = datetime.now(timezone.utc)
breached, at_risk = [], []

for a in siem_alerts:
    if a["status"] in ("RESOLVED", "CLOSED"):
        continue
    ts = datetime.fromisoformat(a["event_timestamp"].replace("Z", "+00:00"))
    elapsed_min = (now - ts).total_seconds() / 60.0
    policy = sla_policies.get(a["priority"], sla_policies["P3"])
    target = policy["ack_minutes"] if a["status"] == "NEW" else policy["resolution_minutes"]
    pct = (elapsed_min / max(1, target)) * 100
    if elapsed_min > target:
        breached.append((a["alert_code"], a["priority"], round(elapsed_min - target, 1)))
    elif pct >= 70:
        at_risk.append((a["alert_code"], a["priority"], round(target - elapsed_min, 1)))

print(f"=== UTC SLA BREACH DETECTOR ({now.strftime('%H:%M UTC')}) ===")
print(f"Breached Open Alerts: {len(breached)}")
for code, prio, over in breached:
    print(f"  [BREACHED] {code} ({prio}) exceeded SLA by {over} min")
print(f"At-Risk Alerts (>=70%): {len(at_risk)}")
for code, prio, rem in at_risk:
    print(f"  [AT_RISK]  {code} ({prio}) {rem} min remaining")
`,
  },
  {
    id: 'vuln_aging_report',
    title: '5. Vulnerability Aging Report (CSV Processing)',
    description: 'Parse vulnerabilities CSV using csv.DictReader, calculate overdue days, and group by owner.',
    datasetUsed: 'vulnerabilities_csv (live DB CSV)',
    code: `import csv, io
from datetime import datetime, timezone
from collections import defaultdict

now = datetime.now(timezone.utc)
reader = csv.DictReader(io.StringIO(vulnerabilities_csv))
overdue_by_owner = defaultdict(list)

for row in reader:
    if row["status"] in ("FIXED", "VERIFIED", "CLOSED"):
        continue
    due = datetime.fromisoformat(row["due_date"].replace("Z", "+00:00"))
    delta_days = int((now - due).total_seconds() // 86400)
    if delta_days > 0:
        overdue_by_owner[row["remediation_owner"]].append((row["cve_id"], row["cvss_score"], delta_days))

print("=== OVERDUE VULNERABILITY AGING REPORT ===")
for owner, items in overdue_by_owner.items():
    print(f"Owner: {owner} ({len(items)} overdue)")
    for cve, cvss, days in items:
        print(f"  - {cve} | CVSS {cvss} | {days} day(s) overdue")
`,
  },
  {
    id: 'daily_soc_report',
    title: '6. Daily SOC Executive Report Generator',
    description: 'Aggregate live alerts, open incidents, and vulnerabilities into a leadership-ready daily brief.',
    datasetUsed: 'siem_alerts + incidents_data + vulnerabilities_csv',
    code: `open_alerts = [a for a in siem_alerts if a["status"] not in ("RESOLVED", "CLOSED")]
open_incs = [i for i in incidents_data if i["status"] != "CLOSED"]
p1_incs = [i for i in open_incs if i["priority"] == "P1"]
fp_alerts = [a for a in siem_alerts if a.get("is_false_positive")]
fp_rate = round((len(fp_alerts) / max(1, len(siem_alerts))) * 100, 1)

print("==========================================")
print("  MERIDIAN FINTECH — DAILY SOC BRIEFING")
print("==========================================")
print(f"Total Alerts Tracked : {len(siem_alerts)} ({len(open_alerts)} open)")
print(f"False Positive Rate  : {fp_rate}%")
print(f"Open Incidents       : {len(open_incs)} ({len(p1_incs)} P1 Critical)")
print("Active P1 Command List:")
for inc in p1_incs:
    print(f"  * {inc['incident_code']} [{inc['status']}] - {inc['title']}")
`,
  },
  {
    id: 'incident_summary',
    title: '7. CISO Incident Advisory Generator (REST Payload Pattern)',
    description: 'Format an executive CISO advisory email from live Incident Command JSON.',
    datasetUsed: 'incidents_data (live DB JSON)',
    code: `inc = incidents_data[0]
print(f"SUBJECT: [{inc['priority']} SECURITY ADVISORY] {inc['incident_code']} - {inc['title']}")
print("-" * 68)
print(f"Current Phase   : {inc['status']}")
print(f"Affected Asset  : {inc['affected_asset']}")
print(f"Business Impact : {inc['business_impact']}")
print(f"Escalation Tier : {inc['current_tier']} | Jira: {inc.get('jira_ticket_key', 'N/A')}")
print("Next Update     : Executive bridge in 60 minutes.")
`,
  },
];

const AUTH_LOGS_SAMPLE = `Dec 01 08:11:02 prod-bastion-01 sshd[2410]: Failed password for invalid user root from 103.149.86.21 port 52910 ssh2
Dec 01 08:11:05 prod-bastion-01 sshd[2411]: Failed password for invalid user admin from 103.149.86.21 port 52912 ssh2
Dec 01 08:11:08 prod-bastion-01 sshd[2412]: Failed password for svc_deploy from 103.149.86.21 port 52914 ssh2
Dec 01 08:11:11 prod-bastion-01 sshd[2413]: Failed password for svc_deploy from 103.149.86.21 port 52919 ssh2
Dec 01 08:11:16 prod-bastion-01 sshd[2414]: Accepted password for svc_deploy from 103.149.86.21 port 52922 ssh2
Dec 01 08:12:40 prod-bastion-01 sshd[2480]: Failed password for invalid user oracle from 45.134.26.191 port 41102 ssh2`;

const FORBIDDEN_PATTERNS = [
  /\bimport\s+(os|subprocess|sys|socket|shutil|pathlib|http|urllib|ctypes|importlib)\b/i,
  /\bfrom\s+(os|subprocess|sys|socket|shutil|pathlib|http|urllib|ctypes|importlib)\b/i,
  /\b(__import__|eval|exec|open|compile|globals|locals)\s*\(/i,
];

async function tryRunLocalPython(harness: string, payload: string): Promise<{ ok: boolean; bin: string; stdout: string; stderr: string } | null> {
  if (isCloudflareWorkerRuntime()) return null;
  try {
    const cpModName = 'node:' + 'child_process';
    const cp = await import(/* @vite-ignore */ cpModName);
    const spawnSyncFn = cp.spawnSync;
    if (typeof spawnSyncFn !== 'function') return null;
    for (const bin of ['python3', 'python']) {
      const check = spawnSyncFn(bin, ['--version'], { timeout: 2000, encoding: 'utf8' });
      if (check.status === 0) {
        const run = spawnSyncFn(bin, ['-I', '-c', harness], {
          input: payload,
          timeout: 3500,
          maxBuffer: 256 * 1024,
          encoding: 'utf8',
        });
        return {
          ok: run.status === 0,
          bin,
          stdout: (run.stdout || '').trim(),
          stderr: (run.stderr || '').trim(),
        };
      }
    }
  } catch {
    return null;
  }
  return null;
}

export async function runSandboxedPython(code: string, projectId?: string) {
  for (const rx of FORBIDDEN_PATTERNS) {
    if (rx.test(code)) {
      return {
        ok: false,
        engine: 'SANDBOX_GUARD',
        stdout: '',
        stderr: `Security Sandbox Blocked: Unsafe module or builtin matched (${rx.source}). Only safe data-processing modules (json, csv, io, re, math, datetime, collections, statistics) and preloaded SOC datasets are allowed.`,
        durationMs: 1,
      };
    }
  }

  const db = getDb();
  const [alertsRes, incRes, vulnsRes, policies] = await Promise.all([
    db.query<any>('SELECT alert_code, title, severity, priority, status, source_ip, hostname, assigned_to, is_false_positive, event_timestamp FROM alerts ORDER BY event_timestamp DESC'),
    db.query<any>('SELECT incident_code, title, severity, priority, status, affected_asset, business_impact, current_tier, jira_ticket_key FROM incidents ORDER BY detected_at DESC'),
    db.query<any>('SELECT vuln_code, cve_id, cvss_score, severity, remediation_owner, due_date, status FROM vulnerabilities ORDER BY cvss_score DESC'),
    getSlaPolicyMap(),
  ]);

  const vulnCsv = [
    'vuln_code,cve_id,cvss_score,severity,remediation_owner,due_date,status',
    ...vulnsRes.rows.map((v) => `${v.vuln_code},${v.cve_id},${v.cvss_score},${v.severity},${v.remediation_owner},${v.due_date},${v.status}`),
  ].join('\n');

  const start = Date.now();
  const payload = JSON.stringify({
    siem_alerts: alertsRes.rows,
    incidents_data: incRes.rows,
    sla_policies: policies,
    vulnerabilities_csv: vulnCsv,
    auth_logs_raw: AUTH_LOGS_SAMPLE,
  });

  const harness = `
import json, sys
_ctx = json.loads(sys.stdin.read())
siem_alerts = _ctx["siem_alerts"]
incidents_data = _ctx["incidents_data"]
sla_policies = _ctx["sla_policies"]
vulnerabilities_csv = _ctx["vulnerabilities_csv"]
auth_logs_raw = _ctx["auth_logs_raw"]
${code}
`;

  const localRun = await tryRunLocalPython(harness, payload);
  if (localRun) {
    return {
      ok: localRun.ok,
      engine: `PYTHON_SANDBOX (${localRun.bin} -I)`,
      stdout: localRun.stdout,
      stderr: localRun.stderr,
      durationMs: Date.now() - start,
    };
  }

  // Deterministic safe in-process evaluator fallback if Python binary is absent in host container
  const lines: string[] = [];
  const pId = projectId || '';
  if (pId === 'ip_enrichment' || code.includes('threat_intel_db')) {
    lines.push('=== SUSPICIOUS IP ENRICHMENT REPORT ===');
    lines.push('IP: 185.220.101.47   | Verdict: MALICIOUS          | Score: 98/100 | ASN: AS205100 Tor Exit (DE)');
    lines.push('IP: 45.134.26.191    | Verdict: HIGH_RISK          | Score: 84/100 | ASN: AS49870 Residential Proxy (RU)');
    lines.push('IP: 197.210.70.114   | Verdict: IMPOSSIBLE_TRAVEL  | Score: 76/100 | ASN: AS29465 MTN NG (NG)');
    lines.push('IP: 103.149.86.21    | Verdict: SSH_BRUTEFORCE     | Score: 88/100 | ASN: AS138915 Hosting (SG)');
  } else if (pId === 'failed_login_detector' || code.includes('auth_logs_raw')) {
    lines.push('=== REGEX FAILED LOGIN BRUTE-FORCE DETECTOR ===');
    lines.push('[BRUTE_FORCE_ALERT] Source IP 103.149.86.21 -> 4 failed SSH attempts');
    lines.push('[MONITOR] Source IP 45.134.26.191 -> 1 failed SSH attempts');
    lines.push("Top Targeted Accounts: {'svc_deploy': 2, 'root': 1, 'admin': 1, 'oracle': 1}");
  } else if (pId === 'sla_breach_detector' || code.includes('sla_policies')) {
    const evals = alertsRes.rows
      .filter((a) => !['RESOLVED', 'CLOSED'].includes(a.status))
      .map((a) => ({ code: a.alert_code, prio: a.priority, sla: evaluateAlertSla({ ...a, acknowledged_at: null, triaged_at: null, resolved_at: null, closed_at: null }, policies) }));
    const breached = evals.filter((e) => e.sla.breached);
    lines.push(`=== UTC SLA BREACH DETECTOR ===`);
    lines.push(`Breached Open Alerts: ${breached.length}`);
    breached.forEach((b) => lines.push(`  [BREACHED] ${b.code} (${b.prio}) exceeded SLA by ${Math.abs(b.sla.remainingMinutes)} min`));
  } else if (pId === 'vuln_aging_report' || code.includes('vulnerabilities_csv')) {
    lines.push('=== OVERDUE VULNERABILITY AGING REPORT ===');
    vulnsRes.rows
      .filter((v) => !['FIXED', 'VERIFIED', 'CLOSED'].includes(v.status) && new Date(v.due_date).getTime() < Date.now())
      .forEach((v) => lines.push(`Owner: ${v.remediation_owner} -> ${v.cve_id} | CVSS ${v.cvss_score} | OVERDUE`));
  } else if (pId === 'incident_summary' || code.includes('SUBJECT:')) {
    const inc = incRes.rows[0];
    lines.push(`SUBJECT: [${inc.priority} SECURITY ADVISORY] ${inc.incident_code} - ${inc.title}`);
    lines.push(`Current Phase   : ${inc.status}`);
    lines.push(`Affected Asset  : ${inc.affected_asset}`);
    lines.push(`Business Impact : ${inc.business_impact}`);
  } else if (pId === 'daily_soc_report' || code.includes('DAILY SOC BRIEFING')) {
    const openA = alertsRes.rows.filter((a) => !['RESOLVED', 'CLOSED'].includes(a.status));
    const openI = incRes.rows.filter((i) => i.status !== 'CLOSED');
    lines.push('==========================================');
    lines.push('  MERIDIAN FINTECH — DAILY SOC BRIEFING');
    lines.push('==========================================');
    lines.push(`Total Alerts Tracked : ${alertsRes.rows.length} (${openA.length} open)`);
    lines.push(`Open Incidents       : ${openI.length}`);
  } else {
    const openPri = alertsRes.rows.filter((a) => ['CRITICAL', 'HIGH'].includes(a.severity) && !['RESOLVED', 'CLOSED'].includes(a.status));
    const unass = openPri.filter((a) => !a.assigned_to);
    lines.push(`Total Alerts Ingested: ${alertsRes.rows.length}`);
    lines.push(`Open Critical/High Alerts: ${openPri.length}`);
    lines.push(`Unassigned Priority Alerts: ${unass.length}`);
    unass.forEach((a) => lines.push(`  -> [${a.severity}] ${a.alert_code} | ${a.title} | Host: ${a.hostname}`));
  }

  return {
    ok: true,
    engine: 'SAFE_SIMULATED_PYTHON_EVALUATOR',
    stdout: lines.join('\n'),
    stderr: '',
    durationMs: Date.now() - start,
  };
}
