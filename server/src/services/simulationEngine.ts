import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/adapter.js';
import { seedDatabase } from '../db/seed.js';
import { recordAuditLog } from '../middleware/audit.js';
import { socEventBus } from './eventBus.js';

export type SimulationScenario =
  | 'CONTINUOUS_MIXED'
  | 'AWS_IAM_COMPROMISE'
  | 'RANSOMWARE_OUTBREAK'
  | 'DATA_EXFILTRATION'
  | 'CRITICAL_VULN_SURGE';

interface ScenarioTemplate {
  alertTitle: string;
  alertDesc: string;
  rule: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM';
  priority: 'P1' | 'P2' | 'P3';
  sourceIp: string;
  destIp: string;
  userIdentity: string;
  hostname: string;
  assetId: string;
  mitreTactic: string;
  mitreTechnique: string;
  autoCreateIncident: boolean;
  scenarioTag: string;
  businessImpact: string;
  createCloudFinding?: {
    sourceTool: string;
    resourceType: string;
    resourceName: string;
    category: string;
    riskScore: number;
    recommendedRemediation: string;
  };
  createVulnerability?: {
    cveId: string;
    cvss: number;
    scanner: string;
    app: string;
    repo: string;
    vulnType: string;
    exploitability: string;
  };
}

const SCENARIO_TEMPLATES: Record<Exclude<SimulationScenario, 'CONTINUOUS_MIXED'>, ScenarioTemplate[]> = {
  AWS_IAM_COMPROMISE: [
    {
      alertTitle: '[SIM] AWS CloudTrail: Unauthorized PutUserPolicy Wildcard Admin Grant',
      alertDesc: 'Simulated IAM privilege escalation detected via CloudTrail PutUserPolicy from anonymous VPN exit node.',
      rule: 'SUMO-AWS-IAM-011',
      severity: 'CRITICAL',
      priority: 'P1',
      sourceIp: '194.26.135.82',
      destIp: '52.94.236.248',
      userIdentity: 'svc-terraform-prod',
      hostname: 'iam.amazonaws.com',
      assetId: 'ast-aws-iam',
      mitreTactic: 'Privilege Escalation',
      mitreTechnique: 'T1098.003',
      autoCreateIncident: true,
      scenarioTag: 'AWS_IAM_COMPROMISE',
      businessImpact: 'Unauthorized administrative access to production AWS IAM and Secrets Manager.',
      createCloudFinding: {
        sourceTool: 'AWS CloudTrail + Wiz CSPM',
        resourceType: 'IAM_POLICY',
        resourceName: 'inline-wildcard-admin-sim',
        category: 'EXCESSIVE_PERMISSIONS',
        riskScore: 95,
        recommendedRemediation: 'Delete inline wildcard policy, revoke active STS credentials, and audit CloudTrail trail.',
      },
    },
  ],
  RANSOMWARE_OUTBREAK: [
    {
      alertTitle: '[SIM] EDR Critical: Mass SMB Share Enumeration & Backup Service Termination',
      alertDesc: 'Simulated ransomware lateral movement detected stopping VSS and SQL backup services on finance host.',
      rule: 'SUMO-EDR-RANSOM-004',
      severity: 'CRITICAL',
      priority: 'P1',
      sourceIp: '10.18.94.42',
      destIp: '10.18.0.25',
      userIdentity: 'rkim@meridianfintech.com',
      hostname: 'WKSTN-FIN-0942.corp.meridian',
      assetId: 'ast-end-fin09',
      mitreTactic: 'Impact',
      mitreTechnique: 'T1486',
      autoCreateIncident: true,
      scenarioTag: 'RANSOMWARE_ALERT',
      businessImpact: 'Potential encryption of Treasury financial workpapers and SMB file server.',
    },
  ],
  DATA_EXFILTRATION: [
    {
      alertTitle: '[SIM] Netskope DLP: Anomalous 2.1 GB Encrypted Archive Upload to External Cloud',
      alertDesc: 'Simulated Netskope + CloudTrail correlation detecting sensitive ledger archive transfer to personal storage.',
      rule: 'SUMO-DLP-EXFIL-009',
      severity: 'CRITICAL',
      priority: 'P1',
      sourceIp: '10.42.18.204',
      destIp: '104.18.22.91',
      userIdentity: 'svc-ledger-sync',
      hostname: 'ec2-prod-payment-gateway-04',
      assetId: 'ast-s3-ledger',
      mitreTactic: 'Exfiltration',
      mitreTechnique: 'T1567.002',
      autoCreateIncident: true,
      scenarioTag: 'DATA_EXFILTRATION',
      businessImpact: 'Potential unauthorized exfiltration of customer settlement records.',
      createCloudFinding: {
        sourceTool: 'Netskope + Wiz CSPM',
        resourceType: 'S3_BUCKET',
        resourceName: 'meridian-prod-ledger-exports-s3',
        category: 'PUBLIC_EXPOSURE',
        riskScore: 93,
        recommendedRemediation: 'Revoke presigned URLs, lock down bucket egress VPC endpoint policy, and rotate IAM credentials.',
      },
    },
  ],
  CRITICAL_VULN_SURGE: [
    {
      alertTitle: '[SIM] WAF & Rapid7 Alert: Active Exploit Probe Targeting Partner API Gateway',
      alertDesc: 'Simulated external scanning and exploit attempts matching newly disclosed critical RCE vulnerability.',
      rule: 'SUMO-WAF-EXPLOIT-014',
      severity: 'HIGH',
      priority: 'P2',
      sourceIp: '45.155.205.49',
      destIp: '198.51.100.44',
      userIdentity: 'unauthenticated',
      hostname: 'api.meridianfintech.com',
      assetId: 'ast-app-portal',
      mitreTactic: 'Initial Access',
      mitreTechnique: 'T1190',
      autoCreateIncident: false,
      scenarioTag: 'VULNERABILITY_EXPLOIT',
      businessImpact: 'Public-facing Partner API Gateway exposed to zero-day exploitation probes.',
      createVulnerability: {
        cveId: `CVE-2026-${Math.floor(10000 + Math.random() * 89999)}`,
        cvss: 9.4,
        scanner: 'Rapid7 + GitHub Advanced Security',
        app: 'Meridian Partner API Gateway',
        repo: 'meridian-org/partner-api-gw',
        vulnType: 'Remote Code Execution in JSON Parser',
        exploitability: 'EXPLOITED_IN_WILD',
      },
    },
  ],
};

class SimulationEngine {
  private timer: NodeJS.Timeout | null = null;
  private isRunning = false;
  private speedMultiplier = 1;
  private activeScenario: SimulationScenario = 'CONTINUOUS_MIXED';

  async getState() {
    const db = getDb();
    let row = await db.queryOne<any>("SELECT * FROM simulation_state WHERE id = 'default'");
    if (!row) {
      const now = new Date().toISOString();
      await db.query(
        `INSERT INTO simulation_state (id, is_running, speed_multiplier, active_scenario, events_generated, last_tick_at, started_at, updated_at)
         VALUES ('default', 0, 1, 'CONTINUOUS_MIXED', 0, $1, NULL, $1)`,
        [now]
      );
      row = await db.queryOne<any>("SELECT * FROM simulation_state WHERE id = 'default'");
    }
    this.isRunning = Boolean(row.is_running) && this.timer !== null;
    this.speedMultiplier = Number(row.speed_multiplier || 1);
    this.activeScenario = (row.active_scenario || 'CONTINUOUS_MIXED') as SimulationScenario;

    return {
      isRunning: this.isRunning,
      speedMultiplier: this.speedMultiplier,
      activeScenario: this.activeScenario,
      eventsGenerated: Number(row.events_generated || 0),
      lastTickAt: row.last_tick_at,
      startedAt: row.started_at,
      availableScenarios: [
        { id: 'CONTINUOUS_MIXED', name: 'Continuous 24x7 Enterprise SOC Telemetry', description: 'Rotates across AWS IAM, Ransomware, Exfiltration, and Critical CVE scenarios.' },
        { id: 'AWS_IAM_COMPROMISE', name: 'AWS IAM Privilege Escalation Scenario', description: 'Triggers CloudTrail alert, Wiz finding, auto-escalated P1 incident, analyst assignment, and Jira ticket.' },
        { id: 'RANSOMWARE_OUTBREAK', name: 'Ransomware Containment Scenario', description: 'Generates EDR shadow-copy & SMB enumeration alert linked to P1 Incident Command.' },
        { id: 'DATA_EXFILTRATION', name: 'S3 & Netskope Data Exfiltration Scenario', description: 'Generates correlated Netskope DLP + S3 cloud exposure + P1 exfiltration incident.' },
        { id: 'CRITICAL_VULN_SURGE', name: 'Rapid7 / GHAS Critical CVE Surge', description: 'Creates actively exploited CVE vulnerability, WAF probe SIEM alert, and remediation tracking.' },
      ],
    };
  }

  async start(scenario?: SimulationScenario, speed?: number) {
    const db = getDb();
    if (scenario) this.activeScenario = scenario;
    if (speed) this.speedMultiplier = Math.max(1, Math.min(10, speed));
    this.isRunning = true;
    const now = new Date().toISOString();

    await db.query(
      `UPDATE simulation_state SET is_running = 1, speed_multiplier = $1, active_scenario = $2, started_at = $3, updated_at = $3 WHERE id = 'default'`,
      [this.speedMultiplier, this.activeScenario, now]
    );

    this.restartInterval();
    return this.getState();
  }

  async pause() {
    const db = getDb();
    this.isRunning = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    const now = new Date().toISOString();
    await db.query(`UPDATE simulation_state SET is_running = 0, updated_at = $1 WHERE id = 'default'`, [now]);
    return this.getState();
  }

  async setSpeed(speed: number) {
    const db = getDb();
    this.speedMultiplier = Math.max(1, Math.min(10, speed));
    await db.query(`UPDATE simulation_state SET speed_multiplier = $1, updated_at = $2 WHERE id = 'default'`, [
      this.speedMultiplier,
      new Date().toISOString(),
    ]);
    if (this.isRunning) this.restartInterval();
    return this.getState();
  }

  async setScenario(scenario: SimulationScenario) {
    const db = getDb();
    this.activeScenario = scenario;
    await db.query(`UPDATE simulation_state SET active_scenario = $1, updated_at = $2 WHERE id = 'default'`, [
      this.activeScenario,
      new Date().toISOString(),
    ]);
    return this.getState();
  }

  async reset() {
    await this.pause();
    await seedDatabase(getDb(), true);
    return this.getState();
  }

  private restartInterval() {
    if (this.timer) clearInterval(this.timer);
    // Base tick every 25s divided by speed multiplier (min 4s)
    const intervalMs = Math.max(4000, Math.round(25000 / this.speedMultiplier));
    this.timer = setInterval(() => {
      this.triggerScenarioEvent(this.activeScenario).catch((err) => {
        console.error('Simulation tick error:', err);
      });
    }, intervalMs);
  }

  /**
   * Generates a fully interconnected simulated security event chain:
   * SIEM Alert -> Analyst Auto-Assignment -> SLA Timer Start -> (Optional) Cloud Finding / Vulnerability ->
   * (Criteria met) Incident Creation + Jira Ticket + Audit Log + EventBus notification.
   */
  async triggerScenarioEvent(scenario: SimulationScenario = this.activeScenario, triggeredBy?: { id?: string; fullName: string; roleCode: string }) {
    const db = getDb();
    const now = new Date().toISOString();

    const poolKeys: Exclude<SimulationScenario, 'CONTINUOUS_MIXED'>[] = [
      'AWS_IAM_COMPROMISE',
      'RANSOMWARE_OUTBREAK',
      'DATA_EXFILTRATION',
      'CRITICAL_VULN_SURGE',
    ];
    const chosenKey =
      scenario === 'CONTINUOUS_MIXED'
        ? poolKeys[Math.floor(Math.random() * poolKeys.length)]
        : scenario;

    const templates = SCENARIO_TEMPLATES[chosenKey] || SCENARIO_TEMPLATES.AWS_IAM_COMPROMISE;
    const tpl = templates[Math.floor(Math.random() * templates.length)];

    // Pick least-loaded available analyst for realistic assignment
    const analysts = await db.query<any>(
      `SELECT u.id, u.full_name, u.tier,
              (SELECT COUNT(*) FROM alerts a WHERE a.assigned_to = u.id AND a.status NOT IN ('RESOLVED','CLOSED')) +
              (SELECT COUNT(*) FROM incidents i WHERE i.assigned_to = u.id AND i.status != 'CLOSED') AS load_count
       FROM users u
       WHERE u.tier IN ('L1','L2','L3') AND u.availability IN ('AVAILABLE','BUSY')
       ORDER BY load_count ASC LIMIT 1`
    );
    const assignedAnalyst = analysts.rows[0] || null;

    const alertId = `alt-sim-${uuidv4().slice(0, 6)}`;
    const alertCode = `SL-${Math.floor(91000 + Math.random() * 8999)}`;
    const correlationId = `CORR-SIM-${uuidv4().slice(0, 5).toUpperCase()}`;

    let incidentId: string | null = null;
    let incidentCode: string | null = null;
    let jiraKey: string | null = null;

    // 1. If detection criteria met (P1/autoCreateIncident), create linked Incident + Jira ticket
    if (tpl.autoCreateIncident) {
      incidentId = `inc-sim-${uuidv4().slice(0, 6)}`;
      incidentCode = `INC-2026-${Math.floor(5000 + Math.random() * 4900)}`;
      jiraKey = `SOC-${Math.floor(4200 + Math.random() * 5000)}`;

      await db.query(
        `INSERT INTO jira_tickets (id, ticket_key, title, ticket_type, priority, status, assignee_name, reporter_name, linked_entity_type, linked_entity_id, is_simulated, created_at, updated_at)
         VALUES ($1,$2,$3,'INCIDENT',$4,'OPEN',$5,'SOC Simulation Engine','INCIDENT',$6,1,$7,$7)`,
        [`jra-${uuidv4().slice(0, 6)}`, jiraKey, tpl.alertTitle, tpl.priority, assignedAnalyst?.full_name || 'Marcus Vance', incidentId, now]
      );

      await db.query(
        `INSERT INTO incidents (
          id, incident_code, title, description, scenario_tag, severity, priority, status,
          detection_source, asset_id, affected_asset, business_impact, assigned_to, commander_id,
          current_tier, jira_ticket_key, timeline_json, evidence_json, iocs_json,
          response_actions_json, escalation_history_json, communication_history_json,
          handoff_package_json, post_incident_review_json, client_notified, is_simulated,
          detected_at, created_at, updated_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,'DETECTED','Sumo Logic SIEM (Simulated)',$8,$9,$10,$11,'usr-lead-1','L2',$12,$13,$14,$15,$16,'[]','[]','{}','{}',0,1,$17,$17,$17)`,
        [
          incidentId,
          incidentCode,
          tpl.alertTitle,
          tpl.alertDesc,
          tpl.scenarioTag,
          tpl.severity,
          tpl.priority,
          tpl.assetId,
          tpl.hostname,
          tpl.businessImpact,
          assignedAnalyst?.id || 'usr-l2-1',
          jiraKey,
          JSON.stringify([
            { ts: now, actor: 'Simulation Engine', phase: 'DETECTED', detail: `Auto-generated from correlated alert ${alertCode} (${tpl.rule}).` },
          ]),
          JSON.stringify([
            { id: `ev-${uuidv4().slice(0, 5)}`, type: 'Simulated Telemetry', label: `${alertCode}_raw_event.json`, collectedBy: 'Simulation Engine', hash: `sha256:sim-${uuidv4().slice(0, 8)}`, ts: now },
          ]),
          JSON.stringify([
            { type: 'IPv4', value: tpl.sourceIp, confidence: 'HIGH', context: `Simulated threat source for ${tpl.scenarioTag}` },
          ]),
          JSON.stringify([
            { id: `act-${uuidv4().slice(0, 5)}`, action: `Execute containment runbook for ${tpl.hostname} (Simulated)`, status: 'PENDING_APPROVAL', requestedBy: assignedAnalyst?.full_name || 'SOC Automation', approvedBy: null, ts: now },
          ]),
          now,
        ]
      );
    }

    // 2. Insert correlated SIEM Alert
    await db.query(
      `INSERT INTO alerts (
        id, alert_code, title, description, source_system, detection_rule, severity, priority, status,
        source_ip, destination_ip, user_identity, hostname, asset_id, mitre_tactic, mitre_technique,
        correlation_id, enrichment_json, raw_event_json, assigned_to, escalated_to_tier, incident_id,
        jira_ticket_key, is_suppressed, is_false_positive, notes_json, is_simulated,
        event_timestamp, created_at, updated_at
      ) VALUES ($1,$2,$3,$4,'Sumo Logic SIEM',$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,0,0,'[]',1,$23,$23,$23)`,
      [
        alertId,
        alertCode,
        tpl.alertTitle,
        tpl.alertDesc,
        tpl.rule,
        tpl.severity,
        tpl.priority,
        incidentId ? 'ESCALATED' : 'NEW',
        tpl.sourceIp,
        tpl.destIp,
        tpl.userIdentity,
        tpl.hostname,
        tpl.assetId,
        tpl.mitreTactic,
        tpl.mitreTechnique,
        correlationId,
        JSON.stringify({ simulated: true, scenario: chosenKey, threatIntelScore: tpl.severity === 'CRITICAL' ? 96 : 81 }),
        JSON.stringify({ simulated: true, rule: tpl.rule, sourceIp: tpl.sourceIp, user: tpl.userIdentity, host: tpl.hostname, timestamp: now }),
        assignedAnalyst?.id || null,
        incidentId ? 'L2' : null,
        incidentId,
        jiraKey,
        now,
      ]
    );

    // 3. Optional interconnected Cloud Finding
    let cloudFindingCode: string | null = null;
    if (tpl.createCloudFinding) {
      cloudFindingCode = `WIZ-SIM-${Math.floor(8000 + Math.random() * 1999)}`;
      await db.query(
        `INSERT INTO cloud_findings (
          id, finding_code, provider, source_tool, resource_type, resource_name, account_id, region,
          title, description, category, severity, risk_score, asset_id, asset_owner, business_criticality,
          remediation_deadline, recommended_remediation, status, assigned_to, related_incident_id,
          is_simulated, detected_at, updated_at
        ) VALUES ($1,$2,'AWS',$3,$4,$5,'4829-1102-8831','us-east-1',$6,$7,$8,$9,$10,$11,'Devon Brooks','CRITICAL',$12,$13,'OPEN',$14,$15,1,$16,$16)`,
        [
          `cld-sim-${uuidv4().slice(0, 6)}`,
          cloudFindingCode,
          tpl.createCloudFinding.sourceTool,
          tpl.createCloudFinding.resourceType,
          tpl.createCloudFinding.resourceName,
          tpl.alertTitle,
          tpl.alertDesc,
          tpl.createCloudFinding.category,
          tpl.severity,
          tpl.createCloudFinding.riskScore,
          tpl.assetId,
          new Date(Date.now() + 86_400_000).toISOString(),
          tpl.createCloudFinding.recommendedRemediation,
          assignedAnalyst?.id || 'usr-l3-1',
          incidentId,
          now,
        ]
      );
    }

    // 4. Optional interconnected Vulnerability Finding
    let vulnCode: string | null = null;
    if (tpl.createVulnerability) {
      vulnCode = `VULN-SIM-${Math.floor(400 + Math.random() * 599)}`;
      await db.query(
        `INSERT INTO vulnerabilities (
          id, vuln_code, cve_id, cvss_score, severity, priority, source_scanner, affected_application,
          affected_repository, asset_id, vulnerability_type, exploitability, business_impact,
          remediation_owner, soc_owner_id, due_date, status, verification_status, followup_notes_json,
          is_simulated, detected_at, updated_at
        ) VALUES ($1,$2,$3,$4,'CRITICAL','P1',$5,$6,$7,$8,$9,$10,$11,'Maya Lin',$12,$13,'DETECTED','PENDING','[]',1,$14,$14)`,
        [
          `vln-sim-${uuidv4().slice(0, 6)}`,
          vulnCode,
          tpl.createVulnerability.cveId,
          tpl.createVulnerability.cvss,
          tpl.createVulnerability.scanner,
          tpl.createVulnerability.app,
          tpl.createVulnerability.repo,
          tpl.assetId,
          tpl.createVulnerability.vulnType,
          tpl.createVulnerability.exploitability,
          tpl.businessImpact,
          assignedAnalyst?.id || 'usr-l2-2',
          new Date(Date.now() + 2 * 86_400_000).toISOString(),
          now,
        ]
      );
    }

    await db.query(
      `UPDATE simulation_state SET events_generated = events_generated + 1, last_tick_at = $1, updated_at = $1 WHERE id = 'default'`,
      [now]
    );

    await recordAuditLog({
      user: triggeredBy || { id: 'system', fullName: 'Simulation Engine', roleCode: 'SYSTEM' },
      action: 'SIMULATION_EVENT_GENERATED',
      entityType: 'SIMULATION',
      recordId: alertCode,
      newValue: { scenario: chosenKey, alertCode, incidentCode, cloudFindingCode, vulnCode, assignedTo: assignedAnalyst?.full_name },
      outcome: 'SUCCESS',
    });

    socEventBus.publish({
      type: 'SIMULATION_TICK',
      recordId: alertId,
      summary: `Simulated ${chosenKey}: ${alertCode}${incidentCode ? ` -> ${incidentCode}` : ''}`,
      severity: tpl.severity,
      timestamp: now,
    });

    return {
      scenario: chosenKey,
      alertId,
      alertCode,
      incidentId,
      incidentCode,
      cloudFindingCode,
      vulnCode,
      jiraKey,
      assignedTo: assignedAnalyst ? { id: assignedAnalyst.id, name: assignedAnalyst.full_name } : null,
      isSimulated: true,
      timestamp: now,
    };
  }
}

export const simulationEngine = new SimulationEngine();
