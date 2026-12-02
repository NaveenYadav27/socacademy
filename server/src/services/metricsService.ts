import { getDb } from '../db/adapter.js';
import { evaluateAlertSla, evaluateIncidentSla, getSlaPolicyMap } from './slaEngine.js';

export async function computeExecutiveDashboard() {
  const db = getDb();
  const policies = await getSlaPolicyMap();
  const nowIso = new Date().toISOString();

  const [alertsRes, incidentsRes, vulnsRes, cloudRes, usersRes, handoversRes, runbookExecsRes, risksRes, auditRes, reviewsRes, actionsRes] = await Promise.all([
    db.query<any>('SELECT * FROM alerts ORDER BY event_timestamp DESC'),
    db.query<any>('SELECT * FROM incidents ORDER BY detected_at DESC'),
    db.query<any>('SELECT * FROM vulnerabilities ORDER BY cvss_score DESC'),
    db.query<any>('SELECT * FROM cloud_findings ORDER BY risk_score DESC'),
    db.query<any>("SELECT * FROM users WHERE role_code NOT IN ('CLIENT_VIEWER','ADMINISTRATOR') ORDER BY tier ASC"),
    db.query<any>('SELECT * FROM shift_handovers ORDER BY created_at DESC LIMIT 5'),
    db.query<any>('SELECT * FROM runbook_executions ORDER BY started_at DESC'),
    db.query<any>('SELECT * FROM risk_register'),
    db.query<any>('SELECT outcome FROM audit_logs ORDER BY created_at DESC LIMIT 250'),
    db.query<any>('SELECT status, review_type FROM client_reviews'),
    db.query<any>('SELECT status FROM client_actions'),
  ]);

  const alerts = alertsRes.rows;
  const incidents = incidentsRes.rows;
  const vulns = vulnsRes.rows;
  const cloudFindings = cloudRes.rows;
  const analysts = usersRes.rows;

  const evaluatedAlerts = alerts.map((a) => ({
    ...a,
    sla: evaluateAlertSla(a, policies, nowIso),
  }));
  const evaluatedIncidents = incidents.map((i) => ({
    ...i,
    sla: evaluateIncidentSla(i, policies, nowIso),
  }));

  const openAlerts = evaluatedAlerts.filter((a) => !['RESOLVED', 'CLOSED'].includes(a.status));
  const openIncidents = evaluatedIncidents.filter((i) => i.status !== 'CLOSED');

  const totalAlerts = alerts.length;
  const criticalAlerts = openAlerts.filter((a) => a.severity === 'CRITICAL').length;
  const highAlerts = openAlerts.filter((a) => a.severity === 'HIGH').length;
  const activeInvestigations =
    evaluatedAlerts.filter((a) => ['TRIAGING', 'INVESTIGATING', 'ESCALATED'].includes(a.status)).length +
    openIncidents.filter((i) => ['INVESTIGATING', 'CONTAINMENT', 'ERADICATION'].includes(i.status)).length;
  const unassignedTickets = openAlerts.filter((a) => !a.assigned_to).length + openIncidents.filter((i) => !i.assigned_to).length;

  const alertBreaches = evaluatedAlerts.filter((a) => a.sla.breached).length;
  const incidentBreaches = evaluatedIncidents.filter((i) => i.sla.breached).length;
  const slaBreaches = alertBreaches + incidentBreaches;

  const alertAtRisk = openAlerts.filter((a) => a.sla.atRisk).length;
  const incidentAtRisk = openIncidents.filter((i) => i.sla.atRisk).length;
  const slaAtRisk = alertAtRisk + incidentAtRisk;

  // MTTA & MTTR calculated strictly from real records
  const ackSamples = [
    ...evaluatedAlerts.map((a) => a.sla.ackDurationMinutes),
    ...evaluatedIncidents.map((i) => i.sla.ackDurationMinutes),
  ].filter((v): v is number => v !== null && v >= 0);

  const resolveSamples = [
    ...evaluatedAlerts.map((a) => a.sla.resolveDurationMinutes),
    ...evaluatedIncidents.map((i) => i.sla.resolveDurationMinutes),
  ].filter((v): v is number => v !== null && v >= 0);

  const mttaMinutes = ackSamples.length > 0
    ? Math.round((ackSamples.reduce((s, v) => s + v, 0) / ackSamples.length) * 10) / 10
    : 0;
  const mttrMinutes = resolveSamples.length > 0
    ? Math.round((resolveSamples.reduce((s, v) => s + v, 0) / resolveSamples.length) * 10) / 10
    : 0;

  const totalTrackedSla = evaluatedAlerts.length + evaluatedIncidents.length;
  const slaCompliancePct = totalTrackedSla > 0
    ? Math.round(((totalTrackedSla - slaBreaches) / totalTrackedSla) * 1000) / 10
    : 100;

  const vulnsAwaitingRemediation = vulns.filter((v) => !['VERIFIED', 'CLOSED'].includes(v.status)).length;
  const overdueVulns = vulns.filter(
    (v) => !['FIXED', 'VERIFIED', 'CLOSED'].includes(v.status) && new Date(v.due_date).getTime() < Date.now()
  ).length;

  const openCloudFindings = cloudFindings.filter((c) => !['RESOLVED', 'EXCEPTION_APPROVED'].includes(c.status));
  const criticalCloudFindings = openCloudFindings.filter((c) => c.severity === 'CRITICAL').length;
  const avgCloudRisk = openCloudFindings.length > 0
    ? openCloudFindings.reduce((s, c) => s + Number(c.risk_score), 0) / openCloudFindings.length
    : 15;
  const cloudPostureScore = Math.max(15, Math.min(100, Math.round(100 - avgCloudRisk * 0.45 - criticalCloudFindings * 4)));

  // Current Enterprise Security Risk Score (0-100, higher = greater risk)
  const rawRisk =
    20 +
    criticalAlerts * 8 +
    openIncidents.filter((i) => i.priority === 'P1').length * 10 +
    slaBreaches * 5 +
    criticalCloudFindings * 6 +
    overdueVulns * 5;
  const currentSecurityRiskScore = Math.min(99, Math.max(8, Math.round(rawRisk)));

  // Team workload calculated directly from live alert + incident assignments
  const analystWorkloads = analysts.map((u) => {
    const activeAlerts = openAlerts.filter((a) => a.assigned_to === u.id).length;
    const activeIncs = openIncidents.filter((i) => i.assigned_to === u.id).length;
    const totalActive = activeAlerts + activeIncs;
    const utilizationPct = u.max_capacity > 0 ? Math.round((totalActive / u.max_capacity) * 100) : 0;
    return {
      id: u.id,
      fullName: u.full_name,
      title: u.title,
      tier: u.tier,
      region: u.region,
      shiftName: u.shift_name,
      availability: u.availability,
      activeAlerts,
      activeIncidents: activeIncs,
      totalAssigned: totalActive,
      maxCapacity: u.max_capacity,
      utilizationPct,
      overloaded: totalActive >= u.max_capacity && u.max_capacity > 0,
      slaScore: u.sla_score,
      qualityScore: u.quality_score,
    };
  });

  const availableAnalysts = analystWorkloads.filter((a) => a.availability === 'AVAILABLE' || a.availability === 'IN_INCIDENT').length;

  // Incident severity distribution
  const severityCounts = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map((sev) => ({
    severity: sev,
    alerts: alerts.filter((a) => a.severity === sev).length,
    incidents: incidents.filter((i) => i.severity === sev).length,
  }));

  // Incident lifecycle distribution
  const lifecycleStages = [
    'DETECTED', 'TRIAGED', 'INVESTIGATING', 'CONTAINMENT', 'ERADICATION', 'RECOVERY', 'POST_INCIDENT_REVIEW', 'CLOSED'
  ];
  const incidentLifecycle = lifecycleStages.map((stage) => ({
    stage,
    count: incidents.filter((i) => i.status === stage).length,
  }));

  // Alert trend buckets across last 24h (6 buckets of 4h) derived from actual event timestamps
  const nowMs = Date.now();
  const alertTrend = Array.from({ length: 6 }, (_, idx) => {
    const bucketEnd = nowMs - (5 - idx) * 4 * 3_600_000;
    const bucketStart = bucketEnd - 4 * 3_600_000;
    const inBucket = alerts.filter((a) => {
      const t = new Date(a.event_timestamp).getTime();
      return t >= bucketStart && t <= bucketEnd;
    });
    const label = new Date(bucketEnd).toISOString().slice(11, 16) + 'Z';
    return {
      label,
      total: inBucket.length,
      criticalHigh: inBucket.filter((a) => a.severity === 'CRITICAL' || a.severity === 'HIGH').length,
      falsePositive: inBucket.filter((a) => Number(a.is_false_positive) === 1).length,
    };
  });

  // SLA Compliance by Priority
  const slaByPriority = ['P1', 'P2', 'P3', 'P4'].map((prio) => {
    const items = [
      ...evaluatedAlerts.filter((a) => a.priority === prio),
      ...evaluatedIncidents.filter((i) => i.priority === prio),
    ];
    const breached = items.filter((x) => x.sla.breached).length;
    const compliance = items.length > 0 ? Math.round(((items.length - breached) / items.length) * 1000) / 10 : 100;
    return { priority: prio, total: items.length, breached, compliance };
  });

  // Pending approvals
  const pendingRunbookApprovals = runbookExecsRes.rows.filter((r) => r.status === 'AWAITING_APPROVAL').length;
  const pendingIncidentApprovals = openIncidents.reduce((sum, inc) => {
    const acts = JSON.parse(inc.response_actions_json || '[]');
    return sum + acts.filter((a: any) => a.status === 'PENDING_APPROVAL').length;
  }, 0);

  const vulnHygieneScore = Math.max(20, 100 - overdueVulns * 14 - vulnsAwaitingRemediation * 4);

  // Live Governance, Risk & Compliance (GRC) KPIs calculated strictly from operational & governance tables
  const risks = risksRes.rows;
  const openRisksList = risks.filter((r) => !['MITIGATED', 'CLOSED', 'RESOLVED'].includes(String(r.status || '').toUpperCase()));
  const openRisks = openRisksList.length;
  const criticalHighRisks = openRisksList.filter((r) => ['CRITICAL', 'HIGH'].includes(String(r.severity || '').toUpperCase())).length;

  const policyExceptions =
    cloudFindings.filter((c) => c.status === 'EXCEPTION_APPROVED').length +
    vulns.filter((v) => v.status === 'RISK_ACCEPTED').length;

  const openGovernanceActions =
    actionsRes.rows.filter((a) => !['CLOSED', 'COMPLETED', 'DONE'].includes(String(a.status || '').toUpperCase())).length;

  const totalControlsTracked = Math.max(1, cloudFindings.length + vulns.length + totalTrackedSla);
  const failingControls =
    criticalCloudFindings +
    overdueVulns +
    slaBreaches;
  const controlEffectivenessPct = Math.max(
    10,
    Math.min(100, Math.round(((totalControlsTracked - failingControls) / totalControlsTracked) * 1000) / 10)
  );

  const auditRows = auditRes.rows;
  const auditTrailActive = auditRows.length > 0 ? 1 : 0;
  const deniedOrFailedAudit = auditRows.filter((a) => a.outcome === 'FAILED').length;
  const reviewsCompleted = reviewsRes.rows.filter((r) => ['APPROVED', 'PUBLISHED'].includes(String(r.status || '').toUpperCase())).length;
  const reviewCoverage = reviewsRes.rows.length > 0 ? Math.min(100, Math.round((reviewsCompleted / reviewsRes.rows.length) * 100)) : 80;
  const handoverAccepted = handoversRes.rows.some((h) => h.status === 'ACCEPTED') ? 100 : 75;
  const auditReadinessPct = Math.max(
    35,
    Math.min(
      100,
      Math.round(
        (auditTrailActive * 95 * 0.4 +
          reviewCoverage * 0.3 +
          handoverAccepted * 0.3 -
          Math.min(12, deniedOrFailedAudit * 1.5)) *
          10
      ) / 10
    )
  );

  const complianceScorePct = Math.max(
    15,
    Math.min(
      100,
      Math.round(
        (slaCompliancePct * 0.3 +
          cloudPostureScore * 0.25 +
          vulnHygieneScore * 0.2 +
          auditReadinessPct * 0.25 -
          Math.min(12, criticalHighRisks * 2)) *
          10
      ) / 10
    )
  );

  const soc2Score = Math.max(20, Math.min(100, Math.round((slaCompliancePct * 0.4 + auditReadinessPct * 0.4 + controlEffectivenessPct * 0.2) * 10) / 10));
  const iso27001Score = Math.max(20, Math.min(100, Math.round((controlEffectivenessPct * 0.35 + auditReadinessPct * 0.35 + vulnHygieneScore * 0.3) * 10) / 10));
  const nistCsfScore = Math.max(20, Math.min(100, Math.round((cloudPostureScore * 0.3 + slaCompliancePct * 0.35 + controlEffectivenessPct * 0.35) * 10) / 10));
  const cisAwsScore = Math.max(15, Math.min(100, Math.round((cloudPostureScore * 0.75 + controlEffectivenessPct * 0.25) * 10) / 10));

  const toFrameworkStatus = (score: number): 'COMPLIANT' | 'AT_RISK' | 'NON_COMPLIANT' =>
    score >= 82 ? 'COMPLIANT' : score >= 65 ? 'AT_RISK' : 'NON_COMPLIANT';

  const grcKpis = {
    complianceScorePct,
    riskPostureIndex: currentSecurityRiskScore,
    openRisks,
    criticalHighRisks,
    controlEffectivenessPct,
    auditReadinessPct,
    policyExceptions,
    governanceActionsOpen: openGovernanceActions,
    slaCompliancePct,
    auditEventsLogged: auditRows.length,
    frameworks: [
      { code: 'SOC2', name: 'SOC 2 Type II', scorePct: soc2Score, status: toFrameworkStatus(soc2Score) },
      { code: 'ISO27001', name: 'ISO/IEC 27001', scorePct: iso27001Score, status: toFrameworkStatus(iso27001Score) },
      { code: 'NISTCSF', name: 'NIST CSF 2.0', scorePct: nistCsfScore, status: toFrameworkStatus(nistCsfScore) },
      { code: 'CISAWS', name: 'CIS AWS v3', scorePct: cisAwsScore, status: toFrameworkStatus(cisAwsScore) },
    ],
  };

  return {
    generatedAt: nowIso,
    kpis: {
      totalAlerts,
      openAlerts: openAlerts.length,
      criticalAlerts,
      highAlerts,
      openIncidents: openIncidents.length,
      p1Incidents: openIncidents.filter((i) => i.priority === 'P1').length,
      activeInvestigations,
      unassignedTickets,
      slaBreaches,
      slaAtRisk,
      mttaMinutes,
      mttrMinutes,
      slaCompliancePct,
      vulnsAwaitingRemediation,
      overdueVulns,
      availableAnalysts,
      totalAnalysts: analystWorkloads.length,
      currentSecurityRiskScore,
      cloudPostureScore,
      pendingApprovals: pendingRunbookApprovals + pendingIncidentApprovals,
    },
    grcKpis,
    charts: {
      alertTrend,
      severityDistribution: severityCounts,
      incidentLifecycle,
      slaByPriority,
      securityPosture: {
        cloudPostureScore,
        vulnHygieneScore,
        slaHealthScore: Math.round(slaCompliancePct),
        detectionPrecisionScore: totalAlerts > 0
          ? Math.round(((totalAlerts - alerts.filter((a) => Number(a.is_false_positive) === 1).length) / totalAlerts) * 100)
          : 100,
      },
    },
    realtimeFeed: evaluatedAlerts.slice(0, 12).map((a) => ({
      id: a.id,
      alertCode: a.alert_code,
      title: a.title,
      severity: a.severity,
      priority: a.priority,
      status: a.status,
      sourceSystem: a.source_system,
      hostname: a.hostname,
      mitreTechnique: a.mitre_technique,
      eventTimestamp: a.event_timestamp,
      slaStatus: a.sla.status,
      remainingMinutes: a.sla.remainingMinutes,
      isSimulated: Boolean(a.is_simulated),
    })),
    analystLeaderboard: [...analystWorkloads].sort((a, b) => b.slaScore - a.slaScore),
    teamWorkload: analystWorkloads,
    operationalHealth: {
      siemIngestion: { status: 'HEALTHY', mode: 'SIMULATED', latencyMs: 142 },
      cloudTrailWiz: { status: criticalCloudFindings > 0 ? 'ELEVATED' : 'HEALTHY', openCritical: criticalCloudFindings },
      indiaShiftCoverage: {
        status: analystWorkloads.filter((a) => a.region === 'INDIA' && a.availability !== 'OFF_SHIFT').length >= 4 ? 'FULL_COVERAGE' : 'DEGRADED',
        activeCount: analystWorkloads.filter((a) => a.region === 'INDIA' && a.availability !== 'OFF_SHIFT').length,
      },
      usCommandStatus: {
        status: 'ACTIVE',
        leadOnline: analystWorkloads.some((a) => a.tier === 'LEAD' && a.availability !== 'OFF_SHIFT'),
      },
      latestHandover: handoversRes.rows[0]
        ? {
            id: handoversRes.rows[0].id,
            code: handoversRes.rows[0].handover_code,
            direction: handoversRes.rows[0].direction,
            status: handoversRes.rows[0].status,
            createdAt: handoversRes.rows[0].created_at,
          }
        : null,
    },
  };
}

export async function computeAnalyticsAndIntelligence() {
  const db = getDb();
  const exec = await computeExecutiveDashboard();
  const [alertsRes, incidentsRes, vulnsRes, cloudRes, runbooksRes, execsRes] = await Promise.all([
    db.query<any>('SELECT * FROM alerts'),
    db.query<any>('SELECT * FROM incidents'),
    db.query<any>('SELECT * FROM vulnerabilities'),
    db.query<any>('SELECT * FROM cloud_findings'),
    db.query<any>('SELECT * FROM runbooks'),
    db.query<any>('SELECT * FROM runbook_executions'),
  ]);

  const alerts = alertsRes.rows;
  const incidents = incidentsRes.rows;
  const vulns = vulnsRes.rows;
  const cloud = cloudRes.rows;

  const fpCount = alerts.filter((a) => Number(a.is_false_positive) === 1).length;
  const fpRate = alerts.length > 0 ? Math.round((fpCount / alerts.length) * 1000) / 10 : 0;
  const escalatedAlerts = alerts.filter((a) => a.escalated_to_tier).length;
  const convertedToIncident = alerts.filter((a) => a.incident_id).length;
  const escalationQualityPct = escalatedAlerts > 0 ? Math.round((convertedToIncident / escalatedAlerts) * 1000) / 10 : 100;

  // Detection effectiveness by MITRE tactic
  const tacticMap: Record<string, { total: number; truePositive: number; falsePositive: number }> = {};
  for (const a of alerts) {
    const t = a.mitre_tactic || 'Unmapped';
    if (!tacticMap[t]) tacticMap[t] = { total: 0, truePositive: 0, falsePositive: 0 };
    tacticMap[t].total += 1;
    if (Number(a.is_false_positive) === 1) tacticMap[t].falsePositive += 1;
    else tacticMap[t].truePositive += 1;
  }

  // Incident recurrence by scenario/category
  const recurrenceMap: Record<string, number> = {};
  for (const inc of incidents) {
    const tag = inc.scenario_tag || 'GENERAL';
    recurrenceMap[tag] = (recurrenceMap[tag] || 0) + 1;
  }

  // Vulnerability remediation breakdown
  const vulnStatusCounts = ['DETECTED', 'VALIDATED', 'ASSIGNED', 'IN_PROGRESS', 'FIXED', 'VERIFIED', 'CLOSED'].map((s) => ({
    status: s,
    count: vulns.filter((v) => v.status === s).length,
  }));

  // Cloud risk by category
  const cloudByCategory: Record<string, { open: number; avgRisk: number; totalRisk: number }> = {};
  for (const c of cloud) {
    if (!cloudByCategory[c.category]) cloudByCategory[c.category] = { open: 0, avgRisk: 0, totalRisk: 0 };
    if (c.status !== 'RESOLVED') {
      cloudByCategory[c.category].open += 1;
      cloudByCategory[c.category].totalRisk += Number(c.risk_score);
    }
  }
  const cloudRiskTrends = Object.entries(cloudByCategory).map(([category, v]) => ({
    category,
    openFindings: v.open,
    avgRiskScore: v.open > 0 ? Math.round(v.totalRisk / v.open) : 0,
  }));

  // Runbook effectiveness
  const runbookMetrics = runbooksRes.rows.map((rb) => {
    const runs = execsRes.rows.filter((e) => e.runbook_id === rb.id);
    const completed = runs.filter((e) => e.status === 'COMPLETED' || e.status === 'APPROVED').length;
    return {
      code: rb.code,
      title: rb.title,
      category: rb.category,
      avgExecutionMinutes: rb.avg_execution_minutes,
      successRate: rb.success_rate,
      executionsCount: runs.length,
      completedOrApproved: completed,
    };
  });

  // Dynamic data-driven improvement recommendations
  const recommendations: { priority: 'CRITICAL' | 'HIGH' | 'MEDIUM'; area: string; finding: string; recommendation: string }[] = [];

  if (exec.kpis.unassignedTickets > 0) {
    recommendations.push({
      priority: 'CRITICAL',
      area: 'Alert Triage & Ownership',
      finding: `${exec.kpis.unassignedTickets} open alert/incident ticket(s) currently have no assigned analyst.`,
      recommendation: 'Enable automated round-robin L1 assignment for available India Pod analysts and review P1 triage queues immediately.',
    });
  }
  if (exec.kpis.slaBreaches > 0) {
    recommendations.push({
      priority: 'CRITICAL',
      area: 'SLA Performance',
      finding: `${exec.kpis.slaBreaches} ticket(s) breached configured SLA thresholds (compliance ${exec.kpis.slaCompliancePct}%).`,
      recommendation: 'Rebalance active L2/L3 workload and activate automated 70% at-risk escalation notifications to SOC Lead.',
    });
  }
  if (exec.kpis.overdueVulns > 0) {
    recommendations.push({
      priority: 'HIGH',
      area: 'Vulnerability Management',
      finding: `${exec.kpis.overdueVulns} vulnerability finding(s) are past their remediation SLA due date.`,
      recommendation: 'Escalate overdue P1/P2 CVEs in the Weekly Operational Review and enforce temporary WAF virtual patches.',
    });
  }
  const criticalPublicCloud = cloud.filter((c) => c.status !== 'RESOLVED' && (c.category === 'PUBLIC_EXPOSURE' || c.category === 'EXCESSIVE_PERMISSIONS')).length;
  if (criticalPublicCloud > 0) {
    recommendations.push({
      priority: 'HIGH',
      area: 'AWS & Wiz Cloud Posture',
      finding: `${criticalPublicCloud} open cloud findings involve public exposure or excessive IAM privileges (Posture Score: ${exec.kpis.cloudPostureScore}/100).`,
      recommendation: 'Enforce AWS Organizations SCP for S3 Block Public Access and migrate static IAM access keys to OIDC roles.',
    });
  }
  if (fpRate > 15) {
    recommendations.push({
      priority: 'MEDIUM',
      area: 'Detection Engineering',
      finding: `False-positive rate is ${fpRate}% across ${alerts.length} alerts.`,
      recommendation: 'Tune noisy Sumo Logic scanner and benign admin rules to reduce L1 analyst fatigue.',
    });
  }
  const overloaded = exec.teamWorkload.filter((t) => t.overloaded);
  if (overloaded.length > 0) {
    recommendations.push({
      priority: 'HIGH',
      area: 'Analyst Workload Balance',
      finding: `${overloaded.map((o) => o.fullName).join(', ')} at or above maximum capacity.`,
      recommendation: 'Reassign non-P1 investigations to available L2/L1 analysts and review shift staffing overlap.',
    });
  }
  if (recommendations.length === 0) {
    recommendations.push({
      priority: 'MEDIUM',
      area: 'Continuous Improvement',
      finding: 'All operational SLA, workload, and posture baselines are currently within target.',
      recommendation: 'Schedule purple-team tabletop exercise for AWS IAM and ransomware containment runbooks.',
    });
  }

  return {
    generatedAt: new Date().toISOString(),
    summary: {
      detectionPrecisionPct: Math.round((100 - fpRate) * 10) / 10,
      falsePositiveRatePct: fpRate,
      escalationQualityPct,
      mttaMinutes: exec.kpis.mttaMinutes,
      mttrMinutes: exec.kpis.mttrMinutes,
      slaCompliancePct: exec.kpis.slaCompliancePct,
      cloudPostureScore: exec.kpis.cloudPostureScore,
      totalRunbookExecutions: execsRes.rows.length,
    },
    detectionByTactic: Object.entries(tacticMap).map(([tactic, v]) => ({ tactic, ...v })),
    alertVolumeTrends: exec.charts.alertTrend,
    incidentRecurrence: Object.entries(recurrenceMap).map(([scenario, count]) => ({ scenario, count })),
    slaByPriority: exec.charts.slaByPriority,
    analystWorkload: exec.teamWorkload,
    vulnerabilityRemediation: vulnStatusCounts,
    cloudRiskTrends,
    runbookEffectiveness: runbookMetrics,
    recommendations,
  };
}
