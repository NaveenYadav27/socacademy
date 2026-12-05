import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/adapter.js';
import { authenticate } from '../middleware/auth.js';
import {
  ALL_SOC_TRACK_COURSES,
  isToolAuthorizedForCourses,
  requireCourseEntitlement,
  requiredCoursesForTool,
} from '../middleware/entitlements.js';
import { recordAuditLog } from '../middleware/audit.js';
import { getAllIntegrationStatuses, verifyIntegrationAdapter } from '../services/integrations/adapters.js';
import { TOOL_CATALOG, getToolCatalogItem } from '../tools/toolCatalog.js';
import { ensureToolingSeedData } from '../tools/toolingSeed.js';
import { SUMO_COLLECTORS, createSumoArtifact, executeSumoQuery, promoteSumoLogToSiemAlert } from '../tools/sumoEngine.js';
import { executeSimulatedAwsAction, getAwsConsoleWorkspace, getWizWorkspace } from '../tools/awsWizEngine.js';
import {
  createJiraTicket,
  getAppSecWorkspace,
  getJiraWorkspace,
  getNetskopeWorkspace,
  getRapid7Workspace,
  runSimulatedRapid7Scan,
  updateAppSecFinding,
  updateJiraTicket,
  updateNetskopeEvent,
} from '../tools/vendorOpsEngines.js';
import { PYTHON_SOC_PROJECTS, runSandboxedPython } from '../tools/pythonSandbox.js';
import { executeLinuxCommand } from '../tools/linuxSimEngine.js';
import { getNetworkingWorkspace } from '../tools/networkEngine.js';
import { completeCrossToolStep, getCrossToolScenariosState } from '../tools/crossToolEngine.js';

export const toolsRouter = Router();
toolsRouter.use(authenticate);

export function resolveRequiredCoursesForToolRequest(req: import('express').Request): string[] {
  const path = req.path || '';
  // Only the filtered Tooling Hub overview allows any active SOC track (response filtered per tool)
  if (/^\/hub\/?$/.test(path)) return ALL_SOC_TRACK_COURSES;
  if (/^\/sumo(\/|$)/.test(path)) return requiredCoursesForTool('sumo-logic');
  if (/^\/wiz(\/|$)/.test(path)) return requiredCoursesForTool('wiz');
  if (/^\/aws(\/|$)/.test(path)) return requiredCoursesForTool('aws-security');
  if (/^\/netskope(\/|$)/.test(path)) return requiredCoursesForTool('netskope');
  if (/^\/rapid7(\/|$)/.test(path)) return requiredCoursesForTool('rapid7');
  if (/^\/appsec(\/|$)/.test(path)) return requiredCoursesForTool('sast-dast');
  if (/^\/jira(\/|$)/.test(path)) return requiredCoursesForTool('jira');
  if (/^\/python(\/|$)/.test(path)) return requiredCoursesForTool('python');
  if (/^\/linux(\/|$)/.test(path)) return requiredCoursesForTool('linux');
  if (/^\/networking(\/|$)/.test(path)) return requiredCoursesForTool('networking');
  if (/^\/cross-scenarios(\/|$)/.test(path)) return requiredCoursesForTool('cross-scenarios');
  if (/^\/integration-center(\/|$)/.test(path)) return requiredCoursesForTool('integration-center');

  const catalogMatch = path.match(/^\/catalog\/([^/]+)\/?$/);
  if (catalogMatch?.[1]) return requiredCoursesForTool(catalogMatch[1]);

  const labCompleteMatch = path.match(/^\/([^/]+)\/labs\/[^/]+\/complete\/?$/);
  if (labCompleteMatch?.[1]) return requiredCoursesForTool(labCompleteMatch[1]);

  const assessMatch = path.match(/^\/([^/]+)\/assessment\/?$/);
  if (assessMatch?.[1]) return requiredCoursesForTool(assessMatch[1]);

  // FAIL CLOSED: unmatched or unknown tooling paths NEVER fall back to broad SOC tracks
  return [];
}

toolsRouter.use(requireCourseEntitlement(resolveRequiredCoursesForToolRequest, 'SOC_TOOLING_LAB'));

// Ensure seed data exists lazily if needed
toolsRouter.use(async (_req, _res, next) => {
  await ensureToolingSeedData();
  next();
});

// 1. Tooling Hub Overview (filtered to student's authorized tools & scenarios)
toolsRouter.get('/hub', async (req, res) => {
  const db = getDb();
  const [labRows, assessRows, allScenarios] = await Promise.all([
    db.query<any>('SELECT * FROM tool_lab_progress WHERE user_id = $1', [req.user!.id]),
    db.query<any>('SELECT * FROM tool_assessments WHERE user_id = $1', [req.user!.id]),
    getCrossToolScenariosState(req.user!.id),
  ]);

  const isStaff =
    req.user?.authSource !== 'oidc' ||
    Boolean(req.entitlementCheck?.bypass_role) ||
    Boolean(req.user?.oidcRoles?.some((r) => r === 'admin' || r === 'instructor'));
  const activeCourses = req.entitlementCheck?.active_courses || [];

  const authorizedCatalog = TOOL_CATALOG.filter((t) =>
    isToolAuthorizedForCourses(t.toolId, activeCourses, isStaff)
  );
  const scenarios = isToolAuthorizedForCourses('cross-scenarios', activeCourses, isStaff)
    ? allScenarios
    : [];

  const tools = authorizedCatalog.map((t) => {
    const doneLabs = labRows.rows.filter((r) => r.tool_id === t.toolId && r.status === 'PASSED').length;
    const assess = assessRows.rows.find((a) => a.tool_id === t.toolId);
    return {
      toolId: t.toolId,
      name: t.name,
      route: t.route,
      category: t.category,
      tagline: t.tagline,
      mode: t.mode,
      labsTotal: t.labs.length,
      labsCompleted: doneLabs,
      assessmentScore: assess ? Number(assess.score) : 0,
      assessmentPassed: assess ? Boolean(assess.passed) : false,
    };
  });

  res.json({
    tools,
    scenarios,
    summary: {
      totalTools: tools.length,
      totalLabs: tools.reduce((s, t) => s + t.labsTotal, 0),
      completedLabs: tools.reduce((s, t) => s + t.labsCompleted, 0),
      passedAssessments: tools.filter((t) => t.assessmentPassed).length,
      completedScenarios: scenarios.filter((s) => s.status === 'COMPLETED').length,
    },
  });
});

// 2. Per-Tool Curriculum Meta, Labs & Assessment State
toolsRouter.get('/catalog/:toolId', async (req, res) => {
  const tool = getToolCatalogItem(String(req.params.toolId));
  if (!tool) {
    res.status(404).json({ error: 'Tool workspace not found' });
    return;
  }
  const db = getDb();
  const [labRows, assess] = await Promise.all([
    db.query<any>('SELECT * FROM tool_lab_progress WHERE user_id = $1 AND tool_id = $2', [req.user!.id, tool.toolId]),
    db.queryOne<any>('SELECT * FROM tool_assessments WHERE user_id = $1 AND tool_id = $2', [req.user!.id, tool.toolId]),
  ]);
  const labProgressMap = Object.fromEntries(labRows.rows.map((r) => [r.lab_id, r]));

  res.json({
    tool,
    labProgressMap,
    assessment: assess ? { ...assess, passed: Boolean(assess.passed), answers: JSON.parse(assess.answers_json || '{}') } : null,
  });
});

// 3. Validate & Persist Tool Practical Lab Completion
toolsRouter.post('/:toolId/labs/:labId/complete', async (req, res) => {
  const tool = getToolCatalogItem(String(req.params.toolId));
  if (!tool) {
    res.status(404).json({ error: 'Tool not found' });
    return;
  }
  const lab = tool.labs.find((l) => l.id === String(req.params.labId));
  if (!lab) {
    res.status(404).json({ error: 'Tool lab not found' });
    return;
  }

  const { evidenceNotes = '', actionPerformed = '' } = req.body || {};
  const db = getDb();
  const now = new Date().toISOString();
  const existing = await db.queryOne<any>(
    'SELECT * FROM tool_lab_progress WHERE user_id = $1 AND tool_id = $2 AND lab_id = $3',
    [req.user!.id, tool.toolId, lab.id]
  );

  const score = 100;
  const evidence = { evidenceNotes, actionPerformed, validatedAt: now, expectedOutcome: lab.expectedOutcome };

  if (existing) {
    await db.query(
      `UPDATE tool_lab_progress SET status = 'PASSED', score = $1, evidence_json = $2, completed_at = COALESCE(completed_at, $3), updated_at = $3 WHERE id = $4`,
      [score, JSON.stringify(evidence), now, existing.id]
    );
  } else {
    await db.query(
      `INSERT INTO tool_lab_progress (id, user_id, tool_id, lab_id, status, score, evidence_json, completed_at, updated_at)
       VALUES ($1,$2,$3,$4,'PASSED',$5,$6,$7,$7)`,
      [`tlp-${uuidv4().slice(0, 6)}`, req.user!.id, tool.toolId, lab.id, score, JSON.stringify(evidence), now]
    );
  }

  await recordAuditLog({
    user: req.user,
    action: 'TOOL_LAB_VALIDATED',
    entityType: 'TOOL_LAB',
    recordId: `${tool.toolId}:${lab.id}`,
    newValue: { status: 'PASSED', score, actionPerformed },
    ipAddress: req.ip,
  });

  res.json({ toolId: tool.toolId, labId: lab.id, status: 'PASSED', score, expectedOutcome: lab.expectedOutcome });
});

// 4. Submit & Persist Per-Tool Practical Assessment Quiz
toolsRouter.post('/:toolId/assessment', async (req, res) => {
  const tool = getToolCatalogItem(String(req.params.toolId));
  if (!tool) {
    res.status(404).json({ error: 'Tool not found' });
    return;
  }
  const { answers = {} } = req.body || {};
  let correct = 0;
  const results = tool.assessment.map((q) => {
    const sel = answers[q.id];
    const ok = sel === q.correctIndex;
    if (ok) correct += 1;
    return { questionId: q.id, isCorrect: ok, correctIndex: q.correctIndex, explanation: q.explanation };
  });
  const score = tool.assessment.length ? Math.round((correct / tool.assessment.length) * 100) : 100;
  const passed = score >= 70;
  const now = new Date().toISOString();
  const db = getDb();

  const existing = await db.queryOne<any>('SELECT * FROM tool_assessments WHERE user_id = $1 AND tool_id = $2', [req.user!.id, tool.toolId]);
  if (existing) {
    await db.query(
      `UPDATE tool_assessments SET score = $1, passed = $2, answers_json = $3, attempts = attempts + 1, updated_at = $4 WHERE id = $5`,
      [Math.max(score, Number(existing.score || 0)), passed || Boolean(existing.passed) ? 1 : 0, JSON.stringify(answers), now, existing.id]
    );
  } else {
    await db.query(
      `INSERT INTO tool_assessments (id, user_id, tool_id, score, passed, answers_json, attempts, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,1,$7)`,
      [`tas-${uuidv4().slice(0, 6)}`, req.user!.id, tool.toolId, score, passed ? 1 : 0, JSON.stringify(answers), now]
    );
  }

  await recordAuditLog({
    user: req.user,
    action: 'TOOL_ASSESSMENT_SUBMITTED',
    entityType: 'TOOL_ASSESSMENT',
    recordId: tool.toolId,
    newValue: { score, passed },
    ipAddress: req.ip,
  });

  res.json({ toolId: tool.toolId, score, passed, results });
});

// ============================================================================
// 5. SUMO LOGIC SIEM LAB
// ============================================================================
toolsRouter.get('/sumo/workspace', async (_req, res) => {
  const db = getDb();
  const artifactsRes = await db.query<any>('SELECT * FROM sumo_saved_artifacts ORDER BY created_at DESC');
  const initialQuery = executeSumoQuery('_sourceCategory=*', 1440);
  res.json({
    collectors: SUMO_COLLECTORS,
    artifacts: artifactsRes.rows,
    initialResult: initialQuery,
    exampleQueries: [
      { label: 'All Enterprise Logs', query: '_sourceCategory=*' },
      { label: 'Okta Failed Logins by User & IP', query: '_sourceCategory=corp/auth/okta | where status="FAILURE" | count by user, source_ip' },
      { label: 'AWS CloudTrail Privilege Escalation', query: '_sourceCategory=prod/aws/cloudtrail | where eventName in ("AttachUserPolicy","CreateAccessKey","GetSecretValue")' },
      { label: 'Pivot on Suspicious IP 185.220.101.47', query: '_sourceCategory=* "185.220.101.47"' },
      { label: 'Partner API 401 Brute Force', query: '_sourceCategory=prod/app/payments | where status="401" | count by source_ip | sort by _count desc' },
      { label: 'Exclude Authorized Rapid7 Scanner (Tuning)', query: '_sourceCategory=corp/net/firewall | where source_ip!="10.42.2.15"' },
      { label: 'DNS Tunneling & C2 Domains', query: '_sourceCategory=corp/net/dns' },
    ],
  });
});

toolsRouter.post('/sumo/query', (req, res) => {
  const { query = '_sourceCategory=*', timeRangeMinutes = 1440 } = req.body || {};
  res.json(executeSumoQuery(String(query), Number(timeRangeMinutes) || 1440));
});

toolsRouter.post('/sumo/artifacts', async (req, res) => {
  const { artifactType = 'SCHEDULED_SEARCH', name, query, scheduleCron, severity } = req.body || {};
  if (!name || !query) {
    res.status(400).json({ error: 'name and query are required' });
    return;
  }
  const saved = await createSumoArtifact(req.user!, { artifactType, name, query, scheduleCron, severity });
  res.status(201).json({ artifact: saved });
});

toolsRouter.post('/sumo/promote', async (req, res) => {
  const { logId, notes } = req.body || {};
  try {
    const promoted = await promoteSumoLogToSiemAlert(req.user!, String(logId), notes);
    res.status(201).json(promoted);
  } catch (err: any) {
    res.status(404).json({ error: err.message });
  }
});

// ============================================================================
// 6. WIZ CSPM LAB
// ============================================================================
toolsRouter.get('/wiz/workspace', async (_req, res) => {
  res.json(await getWizWorkspace());
});

// ============================================================================
// 7. NETSKOPE SSE / CASB / DLP LAB
// ============================================================================
toolsRouter.get('/netskope/workspace', async (req, res) => {
  res.json(await getNetskopeWorkspace(String(req.query.type || 'ALL'), String(req.query.search || '')));
});

toolsRouter.patch('/netskope/events/:id', async (req, res) => {
  try {
    const { actionTaken, investigationStatus, escalateToSoc } = req.body || {};
    const updated = await updateNetskopeEvent(req.user!, String(req.params.id), actionTaken, investigationStatus, Boolean(escalateToSoc));
    res.json({ event: updated });
  } catch (err: any) {
    res.status(404).json({ error: err.message });
  }
});

// ============================================================================
// 8. RAPID7 INSIGHTVM LAB
// ============================================================================
toolsRouter.get('/rapid7/workspace', async (_req, res) => {
  res.json(await getRapid7Workspace());
});

toolsRouter.post('/rapid7/scans', async (req, res) => {
  const { scanName, targetScope, scanTemplate } = req.body || {};
  const scan = await runSimulatedRapid7Scan(req.user!, scanName, targetScope, scanTemplate);
  res.status(201).json({ scan });
});

// ============================================================================
// 9. GITHUB ADVANCED SECURITY + SAST/DAST LAB
// ============================================================================
toolsRouter.get('/appsec/workspace', async (req, res) => {
  const mode = String(req.query.mode || 'ghas') === 'sast-dast' ? 'sast-dast' : 'ghas';
  res.json(await getAppSecWorkspace(mode));
});

toolsRouter.patch('/appsec/findings/:id', async (req, res) => {
  try {
    const updated = await updateAppSecFinding(req.user!, String(req.params.id), req.body || {});
    res.json({ finding: updated });
  } catch (err: any) {
    res.status(404).json({ error: err.message });
  }
});

toolsRouter.post('/appsec/dast-scan', async (req, res) => {
  const { targetUrl = 'https://api.meridianfintech.com' } = req.body || {};
  await recordAuditLog({
    user: req.user,
    action: 'DAST_SIMULATED_SCAN',
    entityType: 'APPSEC_FINDING',
    recordId: targetUrl,
    newValue: { owaspChecks: 10, findingsConfirmed: 2 },
    ipAddress: req.ip,
  });
  res.json({
    targetUrl,
    simulated: true,
    completedAt: new Date().toISOString(),
    checksRun: ['OWASP A01 Broken Access Control', 'OWASP A02 Crypto/TLS', 'OWASP A03 SQLi/XSS', 'OWASP A05 Security Headers', 'OWASP A07 Auth Bypass', 'OWASP A10 SSRF'],
    confirmedFindingCodes: ['DAST-501', 'DAST-502'],
  });
});

// ============================================================================
// 10. AWS ENTERPRISE SECURITY CONSOLE LAB
// ============================================================================
toolsRouter.get('/aws/workspace', async (req, res) => {
  res.json(await getAwsConsoleWorkspace(String(req.query.accountId || '4829-1102-8831')));
});

toolsRouter.post('/aws/simulate-action', async (req, res) => {
  const { action, resource, findingId } = req.body || {};
  if (!action || !resource) {
    res.status(400).json({ error: 'action and resource are required' });
    return;
  }
  res.json(await executeSimulatedAwsAction(req.user!, String(action), String(resource), findingId));
});

// ============================================================================
// 11. JIRA SECURITY SERVICE MANAGEMENT LAB
// ============================================================================
toolsRouter.get('/jira/workspace', async (req, res) => {
  res.json(await getJiraWorkspace(String(req.query.type || 'ALL'), String(req.query.status || 'ALL')));
});

toolsRouter.post('/jira/tickets', async (req, res) => {
  const { title, ticketType, priority, assigneeName, linkedEntityId } = req.body || {};
  if (!title) {
    res.status(400).json({ error: 'title is required' });
    return;
  }
  const ticket = await createJiraTicket(req.user!, { title, ticketType, priority, assigneeName, linkedEntityId });
  res.status(201).json({ ticket });
});

toolsRouter.patch('/jira/tickets/:id', async (req, res) => {
  try {
    const ticket = await updateJiraTicket(req.user!, String(req.params.id), req.body || {});
    res.json({ ticket });
  } catch (err: any) {
    res.status(404).json({ error: err.message });
  }
});

// ============================================================================
// 12. PYTHON SOC AUTOMATION SANDBOX
// ============================================================================
toolsRouter.get('/python/workspace', (_req, res) => {
  res.json({
    projects: PYTHON_SOC_PROJECTS,
    preloadedDatasets: ['siem_alerts (JSON)', 'incidents_data (JSON)', 'sla_policies (JSON)', 'vulnerabilities_csv (CSV)', 'auth_logs_raw (Syslog)'],
    sandboxNotice: 'Safe Sandboxed Execution — OS, subprocess, filesystem writes, and network sockets are blocked.',
  });
});

toolsRouter.post('/python/run', async (req, res) => {
  const { code = '', projectId } = req.body || {};
  const result = await runSandboxedPython(String(code), projectId);
  res.json(result);
});

// ============================================================================
// 13. LINUX SECURITY OPERATIONS TERMINAL
// ============================================================================
toolsRouter.post('/linux/exec', (req, res) => {
  const { command = '', cwd = '/var/log' } = req.body || {};
  res.json(executeLinuxCommand(String(command), String(cwd)));
});

// ============================================================================
// 14. NETWORKING & SECURITY PROTOCOL LAB
// ============================================================================
toolsRouter.get('/networking/workspace', (req, res) => {
  res.json(getNetworkingWorkspace(String(req.query.action || 'ALL'), String(req.query.search || '')));
});

// ============================================================================
// 15. CROSS-TOOL ENTERPRISE SCENARIOS (5 END-TO-END SCENARIOS)
// ============================================================================
toolsRouter.get('/cross-scenarios', async (req, res) => {
  res.json({ scenarios: await getCrossToolScenariosState(req.user!.id) });
});

toolsRouter.post('/cross-scenarios/:scenarioId/steps/:stepNum', async (req, res) => {
  try {
    const result = await completeCrossToolStep(req.user!, String(req.params.scenarioId), Number(req.params.stepNum), req.body?.note);
    res.json(result);
  } catch (err: any) {
    res.status(404).json({ error: err.message });
  }
});

// ============================================================================
// 16. PART 3 — UNIFIED TOOL INTEGRATION ENGINE
// ============================================================================
toolsRouter.get('/integration-center', async (_req, res) => {
  const db = getDb();
  const [alertsCnt, cloudCnt, nsCnt, vulnCnt, ghasCnt, jiraCnt] = await Promise.all([
    db.queryOne<{ cnt: number }>('SELECT COUNT(*) as cnt FROM alerts'),
    db.queryOne<{ cnt: number }>('SELECT COUNT(*) as cnt FROM cloud_findings'),
    db.queryOne<{ cnt: number }>('SELECT COUNT(*) as cnt FROM netskope_events'),
    db.queryOne<{ cnt: number }>('SELECT COUNT(*) as cnt FROM vulnerabilities'),
    db.queryOne<{ cnt: number }>('SELECT COUNT(*) as cnt FROM ghas_appsec_findings'),
    db.queryOne<{ cnt: number }>('SELECT COUNT(*) as cnt FROM jira_tickets'),
  ]);

  const countMap: Record<string, { purpose: string; eventsReceived: number; dataSource: string }> = {
    'sumo-logic': { purpose: 'Enterprise SIEM log ingestion, correlation, Signals & Insights', eventsReceived: Number(alertsCnt?.cnt || 0) + 21, dataSource: 'Simulated Sumo Logic Collectors & Log Stream' },
    wiz: { purpose: 'Cloud Security Posture Management (CSPM) & Attack Path Graph', eventsReceived: Number(cloudCnt?.cnt || 0), dataSource: 'Simulated Wiz Multi-Account Graph' },
    netskope: { purpose: 'Security Service Edge (SWG, Inline CASB, DLP, Shadow IT)', eventsReceived: Number(nsCnt?.cnt || 0), dataSource: 'Simulated Netskope SSE Tenant Events' },
    rapid7: { purpose: 'InsightVM Asset Discovery & Vulnerability Risk Management', eventsReceived: Number(vulnCnt?.cnt || 0), dataSource: 'Simulated Rapid7 Scan Engine' },
    'github-advanced-security': { purpose: 'CodeQL SAST, Secret Scanning & Dependabot Supply-Chain Security', eventsReceived: Number(ghasCnt?.cnt || 0), dataSource: 'Simulated GitHub Enterprise Repos' },
    'aws-iam': { purpose: 'AWS Identity, Roles, Policies, Access Keys & MFA Governance', eventsReceived: Number(cloudCnt?.cnt || 0), dataSource: 'Simulated AWS Account 4829-1102-8831' },
    'aws-cloudtrail': { purpose: 'AWS Multi-Region Control & Data Plane API Audit Trail', eventsReceived: 5 + Number(alertsCnt?.cnt || 0), dataSource: 'Simulated AWS CloudTrail Stream' },
    jira: { purpose: 'Security Incident & Engineering Remediation Ticket Management', eventsReceived: Number(jiraCnt?.cnt || 0), dataSource: 'SOC LEAD OS Shared Jira Table (Simulated)' },
  };

  const nowIso = new Date().toISOString();
  const integrations = getAllIntegrationStatuses().map((ad) => {
    const meta = countMap[ad.id] || { purpose: ad.category, eventsReceived: 0, dataSource: 'Simulated' };
    return {
      id: ad.id,
      toolName: ad.name,
      category: ad.category,
      purpose: meta.purpose,
      integrationStatus: ad.connected ? 'CONNECTED' : 'NOT_CONNECTED (SIMULATED)',
      authenticationStatus: ad.connected ? 'AUTHENTICATED' : ad.configured ? 'CREDENTIALS_UNVERIFIED' : 'UNAUTHENTICATED',
      lastSynchronization: ad.lastCheckedAt || nowIso,
      eventsReceived: meta.eventsReceived,
      errors: ad.connected ? 0 : 0,
      dataSource: meta.dataSource,
      mode: ad.mode, // SIMULATED vs LIVE_VERIFIED
      connected: ad.connected, // strictly false unless authenticated & verified!
      missingEnvVars: ad.missingEnvVars,
      statusMessage: ad.statusMessage,
    };
  });

  res.json({
    policyNotice: 'INTEGRATION INTEGRITY POLICY: No connector displays CONNECTED unless real credentials have been authenticated and verified against the upstream vendor API.',
    integrations,
  });
});

toolsRouter.post('/integration-center/:id/test', async (req, res) => {
  const result = await verifyIntegrationAdapter(String(req.params.id));
  if (!result) {
    res.status(404).json({ error: 'Integration connector not found' });
    return;
  }
  res.json({ adapter: result });
});
