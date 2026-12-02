import { DatabaseAdapter, getDb } from '../db/adapter.js';
import { isCloudflareWorkerRuntime } from '../config.js';

function hoursAgo(h: number): string {
  return new Date(Date.now() - h * 3_600_000).toISOString();
}

export async function ensureToolingSeedData(db: DatabaseAdapter = getDb()): Promise<void> {
  if (db.driver !== 'd1' && !isCloudflareWorkerRuntime()) {
    const migrateMod = '../db/' + 'migrate.js';
    const { runMigrations } = await import(/* @vite-ignore */ migrateMod);
    await runMigrations(db);
  }

  // 1. Seed Sumo Logic Saved Artifacts
  const sumoCnt = await db.queryOne<{ cnt: number }>('SELECT COUNT(*) as cnt FROM sumo_saved_artifacts');
  if (!sumoCnt || Number(sumoCnt.cnt) === 0) {
    const artifacts = [
      { id: 'sumo-art-1', type: 'SCHEDULED_SEARCH', name: 'AWS IAM Privilege Escalation Monitor', query: '_sourceCategory=prod/aws/cloudtrail | where eventName in ("AttachUserPolicy","CreateAccessKey","PutUserPolicy") | count by userIdentity, sourceIPAddress, eventName', cron: '*/5 * * * *', sev: 'CRITICAL' },
      { id: 'sumo-art-2', type: 'MONITOR', name: 'Okta & VPN Brute-Force Velocity (>5 Failures)', query: '_sourceCategory=corp/auth/okta | where status="FAILURE" | count by user, source_ip | where _count >= 5', cron: '*/5 * * * *', sev: 'HIGH' },
      { id: 'sumo-art-3', type: 'TUNING_RULE', name: 'Scoped Exclusion: Rapid7 Scanner Change Window', query: '_sourceCategory=corp/net/firewall | where !(source_ip="10.42.2.15" and user="svc-rapid7-scanner")', cron: null, sev: 'LOW' },
      { id: 'sumo-art-4', type: 'DASHBOARD', name: 'US/India 24x7 SOC Executive Threat Dashboard', query: '_sourceCategory=* | count by _sourceCategory, severity', cron: null, sev: 'MEDIUM' },
    ];
    for (const a of artifacts) {
      await db.query(
        `INSERT INTO sumo_saved_artifacts (id, artifact_type, name, query, schedule_cron, severity, status, created_by, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,'ACTIVE','Marcus Vance',$7)`,
        [a.id, a.type, a.name, a.query, a.cron, a.sev, hoursAgo(6)]
      );
    }
  }

  // 2. Seed Rapid7 Historical Scans
  const r7Cnt = await db.queryOne<{ cnt: number }>('SELECT COUNT(*) as cnt FROM rapid7_scans');
  if (!r7Cnt || Number(r7Cnt.cnt) === 0) {
    const scans = [
      { id: 'r7-scan-1', name: 'Weekly Production AWS & Partner API Full Audit', scope: '10.42.0.0/16, 198.51.100.0/24', tpl: 'Full Audit without Web Spider', assets: 8, crit: 2, high: 3, med: 1, by: 'Ananya Iyer', at: hoursAgo(24) },
      { id: 'r7-scan-2', name: 'Emergency CVE-2025-21904 Targeted Verification', scope: '198.51.100.44 (Partner API GW)', tpl: 'Targeted Zero-Day Verification', assets: 1, crit: 1, high: 0, med: 0, by: 'Marcus Vance', at: hoursAgo(4) },
    ];
    for (const s of scans) {
      await db.query(
        `INSERT INTO rapid7_scans (id, scan_name, target_scope, scan_template, status, assets_scanned, critical_found, high_found, medium_found, started_by, started_at, completed_at)
         VALUES ($1,$2,$3,$4,'COMPLETED',$5,$6,$7,$8,$9,$10,$10)`,
        [s.id, s.name, s.scope, s.tpl, s.assets, s.crit, s.high, s.med, s.by, s.at]
      );
    }
  }

  // 3. Seed Netskope SSE / CASB / DLP / Shadow IT Events
  const nsCnt = await db.queryOne<{ cnt: number }>('SELECT COUNT(*) as cnt FROM netskope_events');
  if (!nsCnt || Number(nsCnt.cnt) === 0) {
    const events = [
      { id: 'ns-1', code: 'NSK-8801', type: 'DLP', sev: 'CRITICAL', user: 'svc-ledger-sync@meridianfintech.com', dev: 'ec2-prod-payment-gateway-04', app: 'Mega.nz (Personal)', cci: 38, act: 'Upload', obj: 'meridian_ledger_q4_export.tar.gz.enc', mb: 4820.5, pol: 'FIN-PII-BULK-EGRESS', action: 'BLOCKED', st: 'ESCALATED', inc: 'inc-104', ts: hoursAgo(2.3) },
      { id: 'ns-2', code: 'NSK-8802', type: 'CASB', sev: 'HIGH', user: 'jmartinez@meridianfintech.com', dev: 'LAPTOP-SALES-1102', app: 'Google Drive (Personal)', cci: 62, act: 'Upload', obj: 'Merchant_Pricing_Contracts_2026.xlsx', mb: 18.4, pol: 'CORP-CONFIDENTIAL-PERSONAL-CLOUD', action: 'ALERT', st: 'OPEN', inc: null, ts: hoursAgo(1.4) },
      { id: 'ns-3', code: 'NSK-8803', type: 'SHADOW_IT', sev: 'HIGH', user: 'sokafor@meridianfintech.com', dev: 'LAPTOP-ENG-2214', app: 'Unsanctioned AI Code Paste (PasteGen.io)', cci: 29, act: 'Post', obj: 'auth_token_signing_snippet.ts', mb: 0.4, pol: 'SHADOW-AI-SOURCE-CODE-DLP', action: 'COACHED', st: 'OPEN', inc: null, ts: hoursAgo(1.1) },
      { id: 'ns-4', code: 'NSK-8804', type: 'SWG', sev: 'CRITICAL', user: 'rkim@meridianfintech.com', dev: 'WKSTN-FIN-0942', app: 'cdn-update-sync.xyz', cci: 12, act: 'Download', obj: 'invoice_viewer_update.dll', mb: 3.2, pol: 'SWG-MALWARE-NEW-DOMAIN', action: 'ALERT', st: 'INVESTIGATING', inc: 'inc-102', ts: hoursAgo(0.7) },
      { id: 'ns-5', code: 'NSK-8805', type: 'SHADOW_IT', sev: 'MEDIUM', user: 'tlee@meridianfintech.com', dev: 'LAPTOP-MKT-0411', app: 'WeTransfer (Free Tier)', cci: 44, act: 'Upload', obj: 'Q4_Partner_Brochure_Public.pdf', mb: 42.0, pol: 'SHADOW-IT-FILE-SHARING', action: 'COACHED', st: 'OPEN', inc: null, ts: hoursAgo(3.2) },
      { id: 'ns-6', code: 'NSK-8806', type: 'DLP', sev: 'HIGH', user: 'dpatel@meridianfintech.com', dev: 'LAPTOP-HR-0089', app: 'Dropbox (Personal)', cci: 58, act: 'Upload', obj: 'Employee_SSN_Payroll_Audit.csv', mb: 6.7, pol: 'HR-PII-SSN-EXACT-MATCH', action: 'BLOCKED', st: 'OPEN', inc: null, ts: hoursAgo(0.4) },
    ];
    for (const e of events) {
      await db.query(
        `INSERT INTO netskope_events (id, event_code, event_type, severity, user_email, device_name, app_name, app_cci, activity, object_name, file_size_mb, dlp_policy, action_taken, investigation_status, linked_incident_id, timestamp)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`,
        [e.id, e.code, e.type, e.sev, e.user, e.dev, e.app, e.cci, e.act, e.obj, e.mb, e.pol, e.action, e.st, e.inc, e.ts]
      );
    }
  }

  // 4. Seed GitHub Advanced Security + SAST + DAST Findings (with realistic vulnerable code snippets!)
  const ghasCnt = await db.queryOne<{ cnt: number }>('SELECT COUNT(*) as cnt FROM ghas_appsec_findings');
  if (!ghasCnt || Number(ghasCnt.cnt) === 0) {
    const findings = [
      {
        id: 'app-1', code: 'GHAS-SEC-101', src: 'GHAS_SECRET', repo: 'meridian-org/auth-token-service', app: 'Auth Token Service',
        title: 'Hardcoded AWS Production Access Key Committed in Deploy Script', cwe: 'CWE-798', owasp: 'A07:2021 Identification & Auth Failures', sev: 'CRITICAL',
        file: 'scripts/deploy_tokens.py', line: 14,
        snippet: 'AWS_ACCESS_KEY_ID = "AKIA4X99812KSIMULATED"\nAWS_SECRET_ACCESS_KEY = "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"\nclient = boto3.client("secretsmanager", aws_access_key_id=AWS_ACCESS_KEY_ID)',
        rem: 'Revoke exposed key AKIA4X99812KSIMULATED immediately in AWS IAM, scrub git history, enable GHAS Push Protection, and switch to GitHub OIDC IAM Role.',
        owner: 'Maya Lin', pr: 412, st: 'OPEN', jira: 'SEC-8841'
      },
      {
        id: 'app-2', code: 'GHAS-CODE-204', src: 'GHAS_CODE', repo: 'meridian-org/ledger-worker', app: 'Core Ledger Export Worker',
        title: 'SQL Injection via Unparameterized Merchant Filter Concatenation', cwe: 'CWE-89', owasp: 'A03:2021 Injection', sev: 'CRITICAL',
        file: 'src/export/ledgerQuery.ts', line: 58,
        snippet: 'export async function fetchMerchantLedger(merchantFilter: string) {\n  const sql = `SELECT * FROM settlement_ledger WHERE merchant_code = \'${merchantFilter}\'`;\n  return db.query(sql);\n}',
        rem: 'Replace string interpolation with parameterized prepared statement: db.query("SELECT * FROM settlement_ledger WHERE merchant_code = $1", [merchantFilter]).',
        owner: 'Nadia Alvarez', pr: 198, st: 'OPEN', jira: null
      },
      {
        id: 'app-3', code: 'GHAS-DEP-309', src: 'GHAS_DEPENDABOT', repo: 'meridian-org/partner-api-gw', app: 'Meridian Partner API Gateway',
        title: 'Critical JWT Verification Bypass in jsonwebtoken < 9.0.0 (CVE-2025-21904)', cwe: 'CWE-287', owasp: 'A06:2021 Vulnerable Components', sev: 'CRITICAL',
        file: 'package.json', line: 27,
        snippet: '"dependencies": {\n  "express": "^4.18.2",\n  "jsonwebtoken": "8.5.1",\n  "lodash": "4.17.19"\n}',
        rem: 'Upgrade jsonwebtoken to >= 9.0.2 and lodash to >= 4.17.21; enforce explicit algorithms:["RS256"] in jwt.verify().',
        owner: 'Maya Lin', pr: 519, st: 'VALIDATED', jira: 'SEC-8841'
      },
      {
        id: 'app-4', code: 'SAST-401', src: 'SAST', repo: 'meridian-org/soc-portal-ui', app: 'Internal Admin UI',
        title: 'Reflected / DOM XSS via dangerouslySetInnerHTML on Unsanitized Query Filter', cwe: 'CWE-79', owasp: 'A03:2021 Injection', sev: 'HIGH',
        file: 'src/components/LogSearchBanner.tsx', line: 31,
        snippet: 'const query = new URLSearchParams(window.location.search).get("q") || "";\nreturn <div dangerouslySetInnerHTML={{ __html: `Showing results for: ${query}` }} />;',
        rem: 'Remove dangerouslySetInnerHTML and render JSX text nodes directly ({query}) so React auto-escapes untrusted input.',
        owner: 'Samuel Okafor', pr: 88, st: 'OPEN', jira: null
      },
      {
        id: 'app-5', code: 'SAST-402', src: 'SAST', repo: 'meridian-org/auth-token-service', app: 'Auth Token Service',
        title: 'Insecure Cryptography: MD5 Password Hashing & AES-ECB Mode', cwe: 'CWE-327', owasp: 'A02:2021 Cryptographic Failures', sev: 'HIGH',
        file: 'src/crypto/legacyHash.js', line: 19,
        snippet: 'const hash = crypto.createHash("md5").update(userPassword).digest("hex");\nconst cipher = crypto.createCipheriv("aes-128-ecb", staticKey, null);',
        rem: 'Migrate password hashing to Argon2id / bcrypt (cost >= 12) and replace AES-ECB with AES-256-GCM with random 96-bit IVs.',
        owner: 'Maya Lin', pr: 415, st: 'OPEN', jira: null
      },
      {
        id: 'app-6', code: 'DAST-501', src: 'DAST', repo: 'meridian-org/partner-api-gw', app: 'Meridian Partner API Gateway',
        title: 'Runtime SSRF Endpoint Allows EC2 IMDSv1 Credential Theft (169.254.169.254)', cwe: 'CWE-918', owasp: 'A10:2021 Server-Side Request Forgery', sev: 'CRITICAL',
        file: 'POST https://api.meridianfintech.com/v2/webhooks/preview', line: 1,
        snippet: 'HTTP Request:\nPOST /v2/webhooks/preview HTTP/1.1\n{"callbackUrl": "http://169.254.169.254/latest/meta-data/iam/security-credentials/"}\n\nHTTP Response: 200 OK -> Returned IAM Role Name: prod-payment-gw-role',
        rem: 'Block RFC1918 & link-local 169.254.0.0/16 destinations in egress allowlist AND enforce EC2 IMDSv2 (HttpTokens=required).',
        owner: 'Devon Brooks', pr: null, st: 'OPEN', jira: null
      },
      {
        id: 'app-7', code: 'DAST-502', src: 'DAST', repo: 'meridian-org/partner-api-gw', app: 'Meridian Partner API Gateway',
        title: 'Missing Strict-Transport-Security (HSTS), CSP & Weak TLS 1.1 Supported', cwe: 'CWE-693', owasp: 'A05:2021 Security Misconfiguration', sev: 'MEDIUM',
        file: 'GET https://api.meridianfintech.com/login', line: 1,
        snippet: 'TLS Handshake: TLSv1.1 Negotiated (TLS_RSA_WITH_AES_128_CBC_SHA)\nMissing Headers: Strict-Transport-Security, Content-Security-Policy, X-Frame-Options',
        rem: 'Disable TLS 1.0/1.1 on ALB listener (enforce TLS 1.2+/1.3) and configure HSTS, CSP, and X-Content-Type-Options headers.',
        owner: 'Devon Brooks', pr: null, st: 'OPEN', jira: null
      },
    ];
    for (const f of findings) {
      await db.query(
        `INSERT INTO ghas_appsec_findings (
          id, finding_code, tool_source, repository, application, title, cwe_id, owasp_category,
          severity, file_path, line_number, vulnerable_snippet, remediation_guidance, developer_owner,
          pr_number, status, jira_ticket_key, detected_at, updated_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$18)`,
        [f.id, f.code, f.src, f.repo, f.app, f.title, f.cwe, f.owasp, f.sev, f.file, f.line, f.snippet, f.rem, f.owner, f.pr, f.st, f.jira, hoursAgo(8)]
      );
    }
  }

  // 5. Seed Jira Ticket Comments
  const cmtCnt = await db.queryOne<{ cnt: number }>('SELECT COUNT(*) as cnt FROM jira_ticket_comments');
  if (!cmtCnt || Number(cmtCnt.cnt) === 0) {
    await db.query(
      `INSERT INTO jira_ticket_comments (id, ticket_id, author_name, body, attachment_name, created_at)
       VALUES ('jcmt-1','jra-1','Arjun Mehta','CloudTrail JSON preserved and attached. Rogue key AKIA4X99812KSIMULATED confirmed from Tor exit 185.220.101.47.','CreateAccessKey_20261201.json',$1)`,
      [hoursAgo(1.2)]
    );
    await db.query(
      `INSERT INTO jira_ticket_comments (id, ticket_id, author_name, body, attachment_name, created_at)
       VALUES ('jcmt-2','jra-5','Ananya Iyer','Followed up with Maya Lin on overdue P1 CVE-2025-21904 hotfix ETA. Virtual WAF patch active in meantime.',NULL,$1)`,
      [hoursAgo(2.5)]
    );
  }
}
