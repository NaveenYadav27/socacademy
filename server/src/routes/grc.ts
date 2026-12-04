import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/adapter.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { requireCourseEntitlement, SOC_COURSES } from '../middleware/entitlements.js';
import { recordAuditLog } from '../middleware/audit.js';
import { buildEnterprisePdf } from '../services/pdfBuilder.js';
import { ensureGrcSeedData } from '../grc/grcSeed.js';
import {
  calculateRiskScores,
  computeComplianceMatrix,
  computeGrcExecutiveDashboard,
  getObjectRelationshipGraph,
  runSocIncidentToGrcWorkflow,
  runSocVendorIncidentToGrcWorkflow,
  runSocVulnerabilityToGrcWorkflow,
} from '../grc/grcEngine.js';
import {
  GRC_ACADEMY_MODULES,
  GRC_CERTIFICATION_BRIDGE,
  GRC_FRAMEWORK_LEARNING_GUIDES,
} from '../grc/grcAcademyData.js';
import { GRC_SIMULATORS, runGrcSimulator } from '../grc/grcSimulators.js';

export const grcRouter = Router();
grcRouter.use(authenticate);
grcRouter.use(requireCourseEntitlement([SOC_COURSES.GRC], 'GRC_ACADEMY_AND_OS'));

grcRouter.use(async (_req, _res, next) => {
  try {
    await ensureGrcSeedData();
    next();
  } catch (err) {
    next(err);
  }
});

// 1. Executive GRC Command Center & Relationship Graph
grcRouter.get('/executive', async (_req, res) => {
  const data = await computeGrcExecutiveDashboard();
  res.json(data);
});

grcRouter.get('/graph', async (req, res) => {
  const entityType = String(req.query.entityType || 'RISK');
  const entityId = String(req.query.entityId || 'rsk-1');
  const graph = await getObjectRelationshipGraph(entityType, entityId);
  res.json(graph);
});

// 2. Governance Management
grcRouter.get('/governance', async (_req, res) => {
  const db = getDb();
  const [org, nodes, objectives, processes, committees, raci, decisions, meetings] = await Promise.all([
    db.queryOne<any>("SELECT * FROM grc_organizations WHERE id = 'org-meridian'"),
    db.query<any>('SELECT * FROM grc_org_nodes ORDER BY sort_order ASC'),
    db.query<any>('SELECT * FROM grc_business_objectives ORDER BY code ASC'),
    db.query<any>('SELECT * FROM grc_business_processes ORDER BY code ASC'),
    db.query<any>('SELECT * FROM grc_committees ORDER BY name ASC'),
    db.query<any>('SELECT * FROM grc_raci_matrix ORDER BY domain, activity'),
    db.query<any>('SELECT * FROM grc_management_decisions ORDER BY decision_date DESC'),
    db.query<any>('SELECT * FROM grc_governance_meetings ORDER BY meeting_date DESC'),
  ]);
  res.json({
    organization: org,
    orgHierarchy: nodes.rows,
    objectives: objectives.rows,
    processes: processes.rows,
    committees: committees.rows,
    raciMatrix: raci.rows,
    decisions: decisions.rows,
    meetings: meetings.rows,
  });
});

grcRouter.post('/governance/nodes', requirePermission('grc:manage'), async (req, res) => {
  const { parentId, title, ownerName, lineOfDefense, decisionRights, responsibilities } = req.body || {};
  if (!title || !ownerName) {
    res.status(400).json({ error: 'title and ownerName are required' });
    return;
  }
  const db = getDb();
  const id = `org-n-${uuidv4().slice(0, 6)}`;
  await db.query(
    `INSERT INTO grc_org_nodes (id, org_id, parent_id, title, owner_name, line_of_defense, decision_rights, responsibilities, sort_order)
     VALUES ($1,'org-meridian',$2,$3,$4,$5,$6,$7,99)`,
    [id, parentId || 'org-n3', title, ownerName, lineOfDefense || 'LINE_1', decisionRights || 'Operational execution', responsibilities || 'Supports enterprise governance controls']
  );
  await recordAuditLog({ user: req.user, action: 'GRC_ORG_NODE_CREATED', entityType: 'GRC_GOVERNANCE', recordId: id, newValue: { title, ownerName, lineOfDefense } });
  res.status(201).json({ id, title });
});

grcRouter.post('/governance/raci', requirePermission('grc:manage'), async (req, res) => {
  const { activity, domain, responsible, accountable, consulted, informed } = req.body || {};
  if (!activity || !responsible || !accountable) {
    res.status(400).json({ error: 'activity, responsible, and accountable are required' });
    return;
  }
  const db = getDb();
  const id = `raci-${uuidv4().slice(0, 6)}`;
  await db.query(
    `INSERT INTO grc_raci_matrix (id, activity, domain, responsible, accountable, consulted, informed, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [id, activity, domain || 'Governance', responsible, accountable, consulted || 'GRC / Legal', informed || 'Executive Leadership', new Date().toISOString()]
  );
  await recordAuditLog({ user: req.user, action: 'GRC_RACI_ADDED', entityType: 'GRC_GOVERNANCE', recordId: id, newValue: { activity, accountable } });
  res.status(201).json({ id });
});

grcRouter.post('/governance/decisions', requirePermission('grc:manage'), async (req, res) => {
  const { committeeId, title, decisionType, rationale, decidedBy, linkedEntityType, linkedEntityId, status } = req.body || {};
  if (!title || !rationale) {
    res.status(400).json({ error: 'title and rationale are required' });
    return;
  }
  const db = getDb();
  const id = `dec-${uuidv4().slice(0, 6)}`;
  const code = `DEC-2026-${Math.floor(10 + Math.random() * 89)}`;
  const today = new Date().toISOString().slice(0, 10);
  const review = new Date(Date.now() + 90 * 86_400_000).toISOString().slice(0, 10);
  await db.query(
    `INSERT INTO grc_management_decisions (id, decision_code, committee_id, title, decision_type, rationale, decided_by, linked_entity_type, linked_entity_id, status, decision_date, review_due_date)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
    [id, code, committeeId || 'com-sec-steer', title, decisionType || 'STRATEGIC', rationale, decidedBy || req.user?.fullName || 'CISO', linkedEntityType || null, linkedEntityId || null, status || 'APPROVED', today, review]
  );
  await recordAuditLog({ user: req.user, action: 'GRC_DECISION_LOGGED', entityType: 'GRC_GOVERNANCE', recordId: code, newValue: { title, status: status || 'APPROVED' } });
  res.status(201).json({ id, decisionCode: code });
});

grcRouter.patch('/governance/decisions/:id', requirePermission('grc:approve'), async (req, res) => {
  const id = String(req.params.id);
  const { status } = req.body || {};
  const db = getDb();
  await db.query('UPDATE grc_management_decisions SET status = $1 WHERE id = $2', [status || 'APPROVED', id]);
  await recordAuditLog({ user: req.user, action: 'GRC_DECISION_UPDATED', entityType: 'GRC_GOVERNANCE', recordId: id, newValue: { status } });
  res.json({ ok: true });
});

// 3. Enterprise Risk Management & Risk Register
grcRouter.get('/risks', async (_req, res) => {
  const db = getDb();
  const [risks, details, threats, processes, assets, controls, mappings, assessments, org] = await Promise.all([
    db.query<any>('SELECT * FROM risk_register ORDER BY updated_at DESC'),
    db.query<any>('SELECT * FROM grc_risk_details'),
    db.query<any>('SELECT * FROM grc_threats ORDER BY code ASC'),
    db.query<any>('SELECT * FROM grc_business_processes ORDER BY code ASC'),
    db.query<any>('SELECT id, name, asset_type, criticality FROM assets ORDER BY criticality ASC'),
    db.query<any>('SELECT id, control_code, title, effectiveness_result, lifecycle_status FROM grc_controls ORDER BY control_code ASC'),
    db.query<any>("SELECT * FROM grc_control_mappings WHERE target_type = 'RISK'"),
    db.query<any>('SELECT * FROM grc_risk_assessments ORDER BY assessed_at DESC LIMIT 30'),
    db.queryOne<any>("SELECT * FROM grc_organizations WHERE id = 'org-meridian'"),
  ]);

  const detMap = new Map(details.rows.map((d) => [d.risk_id, d]));
  const procMap = new Map(processes.rows.map((p) => [p.id, p]));
  const ctlMap = new Map(controls.rows.map((c) => [c.id, c]));

  const items = risks.rows.map((r) => {
    const d = detMap.get(r.id);
    const linkedControls = mappings.rows
      .filter((m) => m.target_id === r.id)
      .map((m) => ctlMap.get(m.control_id))
      .filter(Boolean);
    return {
      ...r,
      details: d || null,
      businessProcess: d?.business_process_id ? procMap.get(d.business_process_id) || null : null,
      linkedControls,
      outsideAppetite: Number(d?.residual_score ?? 8) > Number(org?.risk_appetite_max ?? 10) && r.status !== 'CLOSED',
    };
  });

  res.json({
    organization: org,
    risks: items,
    threats: threats.rows,
    processes: processes.rows,
    assets: assets.rows,
    controls: controls.rows,
    recentAssessments: assessments.rows,
  });
});

grcRouter.post('/risks', requirePermission('grc:manage'), async (req, res) => {
  const b = req.body || {};
  if (!b.title || !b.owner) {
    res.status(400).json({ error: 'title and owner are required' });
    return;
  }
  const db = getDb();
  const now = new Date().toISOString();
  const id = `rsk-${uuidv4().slice(0, 6)}`;
  const code = `RSK-${Math.floor(100 + Math.random() * 899)}`;
  const calc = calculateRiskScores(b.likelihood ?? 4, b.impact ?? 4, b.controlEffectivenessPct ?? 35, 10);
  const targetDate = b.targetDate || new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10);

  await db.query(
    `INSERT INTO risk_register (id, risk_code, title, category, severity, likelihood, impact, owner, mitigation_plan, status, target_date, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
    [
      id, code, b.title, b.category || 'Cyber & Cloud Risk', calc.residualBand,
      calc.likelihood >= 4 ? 'HIGH' : calc.likelihood >= 3 ? 'MEDIUM' : 'LOW',
      calc.impact >= 5 ? 'CRITICAL' : calc.impact >= 4 ? 'HIGH' : 'MEDIUM',
      b.owner, b.treatmentPlan || 'Implement preventive & detective controls and validate via audit testing.',
      b.status || 'OPEN', targetDate, now,
    ]
  );

  await db.query(
    `INSERT INTO grc_risk_details (
      risk_id, business_process_id, description, risk_cause, risk_event, business_consequence,
      threat_ids_json, asset_ids_json, vuln_ids_json, incident_ids_json,
      likelihood_score, impact_score, inherent_score, control_effectiveness_pct,
      residual_likelihood, residual_impact, residual_score, appetite_threshold,
      treatment_strategy, approval_status, review_date, updated_at
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'[]','[]',$9,$10,$11,$12,$13,$14,$15,10,$16,'PENDING_APPROVAL',$17,$18)`,
    [
      id, b.businessProcessId || 'proc-portal', b.description || b.title,
      b.cause || 'Control gap or configuration weakness',
      b.riskEvent || 'Unauthorized access or service disruption',
      b.businessConsequence || 'Financial loss, operational disruption, and regulatory exposure',
      JSON.stringify(Array.isArray(b.threatIds) ? b.threatIds : ['thr-1']),
      JSON.stringify(Array.isArray(b.assetIds) ? b.assetIds : ['ast-app-portal']),
      calc.likelihood, calc.impact, calc.inherentScore, calc.controlEffectivenessPct,
      calc.residualLikelihood, calc.residualImpact, calc.residualScore,
      b.treatmentStrategy || 'MITIGATE', targetDate, now,
    ]
  );

  if (Array.isArray(b.controlIds)) {
    for (const cid of b.controlIds) {
      await db.query(
        `INSERT OR IGNORE INTO grc_control_mappings (id, control_id, target_type, target_id, mapping_rationale)
         VALUES ($1,$2,'RISK',$3,'Linked during interactive GRC risk assessment')`,
        [`cmap-${uuidv4().slice(0, 8)}`, cid, id]
      );
    }
  }

  await recordAuditLog({ user: req.user, action: 'GRC_RISK_CREATED', entityType: 'RISK_REGISTER', recordId: code, newValue: { title: b.title, inherent: calc.inherentScore, residual: calc.residualScore } });
  res.status(201).json({ id, riskCode: code, calculation: calc });
});

grcRouter.post('/risks/:id/assess', requirePermission('grc:manage'), async (req, res) => {
  const riskId = String(req.params.id);
  const { likelihood, impact, controlEffectivenessPct, treatmentStrategy, treatmentPlan, status, notes } = req.body || {};
  const db = getDb();
  const risk = await db.queryOne<any>('SELECT * FROM risk_register WHERE id = $1', [riskId]);
  if (!risk) {
    res.status(404).json({ error: 'Risk not found' });
    return;
  }

  const calc = calculateRiskScores(likelihood ?? 3, impact ?? 4, controlEffectivenessPct ?? 45, 10);
  const now = new Date().toISOString();
  await db.query(
    `UPDATE grc_risk_details SET likelihood_score = $1, impact_score = $2, inherent_score = $3,
     control_effectiveness_pct = $4, residual_likelihood = $5, residual_impact = $6, residual_score = $7,
     treatment_strategy = COALESCE($8, treatment_strategy), updated_at = $9 WHERE risk_id = $10`,
    [calc.likelihood, calc.impact, calc.inherentScore, calc.controlEffectivenessPct, calc.residualLikelihood, calc.residualImpact, calc.residualScore, treatmentStrategy || null, now, riskId]
  );
  await db.query(
    `UPDATE risk_register SET severity = $1, mitigation_plan = COALESCE($2, mitigation_plan), status = COALESCE($3, status), updated_at = $4 WHERE id = $5`,
    [calc.residualBand, treatmentPlan || null, status || null, now, riskId]
  );
  await db.query(
    `INSERT INTO grc_risk_assessments (id, risk_id, assessor_name, likelihood_score, impact_score, inherent_score, control_effectiveness_pct, residual_score, notes, assessed_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [`ra-${uuidv4().slice(0, 6)}`, riskId, req.user?.fullName || 'GRC Analyst', calc.likelihood, calc.impact, calc.inherentScore, calc.controlEffectivenessPct, calc.residualScore, notes || 'Interactive risk reassessment completed.', now]
  );

  await recordAuditLog({ user: req.user, action: 'GRC_RISK_ASSESSED', entityType: 'RISK_REGISTER', recordId: risk.risk_code, newValue: calc });
  res.json({ ok: true, riskId, calculation: calc });
});

grcRouter.patch('/risks/:id/approve', requirePermission('grc:approve'), async (req, res) => {
  const riskId = String(req.params.id);
  const { approvalStatus } = req.body || {};
  const db = getDb();
  const now = new Date().toISOString();
  await db.query(
    `UPDATE grc_risk_details SET approval_status = $1, approved_by = $2, updated_at = $3 WHERE risk_id = $4`,
    [approvalStatus || 'APPROVED', req.user?.fullName || 'CISO', now, riskId]
  );
  await recordAuditLog({ user: req.user, action: 'GRC_RISK_APPROVED', entityType: 'RISK_REGISTER', recordId: riskId, newValue: { approvalStatus: approvalStatus || 'APPROVED' } });
  res.json({ ok: true });
});

// 4. Compliance Management & Cross-Mapping
grcRouter.get('/compliance', async (_req, res) => {
  const data = await computeComplianceMatrix();
  const db = getDb();
  const controls = await db.query<any>('SELECT id, control_code, title, category, lifecycle_status, effectiveness_result FROM grc_controls ORDER BY control_code ASC');
  res.json({ ...data, controls: controls.rows });
});

grcRouter.patch('/compliance/requirements/:id', requirePermission('grc:manage'), async (req, res) => {
  const id = String(req.params.id);
  const { applicability, gapNotes, ownerName } = req.body || {};
  const db = getDb();
  await db.query(
    `UPDATE grc_framework_requirements SET applicability = COALESCE($1, applicability), gap_notes = COALESCE($2, gap_notes), owner_name = COALESCE($3, owner_name) WHERE id = $4`,
    [applicability || null, gapNotes ?? null, ownerName || null, id]
  );
  await recordAuditLog({ user: req.user, action: 'GRC_REQUIREMENT_UPDATED', entityType: 'GRC_COMPLIANCE', recordId: id, newValue: { applicability, gapNotes } });
  res.json({ ok: true });
});

grcRouter.post('/compliance/mappings', requirePermission('grc:manage'), async (req, res) => {
  const { controlId, targetType, targetId, rationale } = req.body || {};
  if (!controlId || !targetType || !targetId) {
    res.status(400).json({ error: 'controlId, targetType, and targetId are required' });
    return;
  }
  const db = getDb();
  const id = `cmap-${uuidv4().slice(0, 8)}`;
  await db.query(
    `INSERT OR IGNORE INTO grc_control_mappings (id, control_id, target_type, target_id, mapping_rationale) VALUES ($1,$2,$3,$4,$5)`,
    [id, controlId, targetType, targetId, rationale || 'Enterprise control cross-mapping (subject to evidence & testing validation).']
  );
  await recordAuditLog({ user: req.user, action: 'GRC_CONTROL_MAPPED', entityType: 'GRC_COMPLIANCE', recordId: `${controlId}->${targetId}`, newValue: { targetType, rationale } });
  res.status(201).json({ id });
});

// 5. Policy Management
grcRouter.get('/policies', async (req, res) => {
  const db = getDb();
  const [pols, acks, users, mappings, controls] = await Promise.all([
    db.query<any>('SELECT * FROM grc_policies ORDER BY policy_code ASC'),
    db.query<any>('SELECT * FROM grc_policy_acknowledgements'),
    db.query<any>('SELECT COUNT(*) as cnt FROM users'),
    db.query<any>("SELECT * FROM grc_control_mappings WHERE target_type = 'POLICY'"),
    db.query<any>('SELECT id, control_code, title, effectiveness_result FROM grc_controls'),
  ]);
  const totalUsers = Number(users.rows[0]?.cnt || 13);
  const ctlMap = new Map(controls.rows.map((c) => [c.id, c]));
  const items = pols.rows.map((p) => {
    const pAcks = acks.rows.filter((a) => a.policy_id === p.id);
    return {
      ...p,
      acknowledgementCount: pAcks.length,
      totalEmployees: totalUsers,
      userAcknowledged: pAcks.some((a) => a.user_id === req.user?.id),
      linkedControls: mappings.rows.filter((m) => m.target_id === p.id).map((m) => ctlMap.get(m.control_id)).filter(Boolean),
    };
  });
  res.json({ policies: items });
});

grcRouter.post('/policies', requirePermission('grc:manage'), async (req, res) => {
  const { title, category, summary, policyBody, ownerName, approverName, reviewFrequencyDays } = req.body || {};
  if (!title || !category) {
    res.status(400).json({ error: 'title and category are required' });
    return;
  }
  const db = getDb();
  const now = new Date().toISOString();
  const id = `pol-${uuidv4().slice(0, 6)}`;
  const code = `POL-${Math.floor(100 + Math.random() * 899)}`;
  const days = Number(reviewFrequencyDays || 365);
  await db.query(
    `INSERT INTO grc_policies (id, policy_code, title, category, version, summary, policy_body, owner_name, approver_name, status, review_frequency_days, effective_date, next_review_date, acknowledgement_required, revision_history_json, updated_at)
     VALUES ($1,$2,$3,$4,'1.0',$5,$6,$7,$8,'DRAFT',$9,$10,$11,1,$12,$13)`,
    [
      id, code, title, category, summary || title, policyBody || `${title}\n\nMandatory Meridian FinTech security standard.`,
      ownerName || req.user?.fullName || 'GRC Office', approverName || 'Catherine Brooks (CISO)', days,
      now.slice(0, 10), new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10),
      JSON.stringify([{ version: '1.0', date: now.slice(0, 10), author: req.user?.fullName || 'GRC', note: 'Initial draft created.' }]),
      now,
    ]
  );
  await recordAuditLog({ user: req.user, action: 'GRC_POLICY_CREATED', entityType: 'GRC_POLICY', recordId: code, newValue: { title, category } });
  res.status(201).json({ id, policyCode: code });
});

grcRouter.patch('/policies/:id/status', requirePermission('grc:approve'), async (req, res) => {
  const id = String(req.params.id);
  const { status, bumpVersion, note } = req.body || {};
  const db = getDb();
  const pol = await db.queryOne<any>('SELECT * FROM grc_policies WHERE id = $1', [id]);
  if (!pol) {
    res.status(404).json({ error: 'Policy not found' });
    return;
  }
  const now = new Date().toISOString();
  let version = pol.version;
  const hist = JSON.parse(pol.revision_history_json || '[]');
  if (bumpVersion) {
    const parts = String(version).split('.');
    version = `${parts[0] || '1'}.${Number(parts[1] || 0) + 1}`;
  }
  hist.unshift({ version, date: now.slice(0, 10), author: req.user?.fullName || 'CISO', note: note || `Status updated to ${status}` });
  const nextReview = status === 'PUBLISHED' ? new Date(Date.now() + Number(pol.review_frequency_days || 365) * 86_400_000).toISOString().slice(0, 10) : pol.next_review_date;
  await db.query(
    `UPDATE grc_policies SET status = $1, version = $2, next_review_date = $3, revision_history_json = $4, updated_at = $5 WHERE id = $6`,
    [status || 'PUBLISHED', version, nextReview, JSON.stringify(hist), now, id]
  );
  await recordAuditLog({ user: req.user, action: 'GRC_POLICY_STATUS_CHANGED', entityType: 'GRC_POLICY', recordId: pol.policy_code, previousValue: pol.status, newValue: { status, version } });
  res.json({ ok: true, version, status });
});

grcRouter.post('/policies/:id/acknowledge', async (req, res) => {
  const id = String(req.params.id);
  const db = getDb();
  const pol = await db.queryOne<any>('SELECT * FROM grc_policies WHERE id = $1', [id]);
  if (!pol) {
    res.status(404).json({ error: 'Policy not found' });
    return;
  }
  await db.query(
    `INSERT OR IGNORE INTO grc_policy_acknowledgements (id, policy_id, user_id, policy_version, acknowledged_at)
     VALUES ($1,$2,$3,$4,$5)`,
    [`pack-${id}-${req.user?.id}`, id, req.user?.id || 'usr-lead-1', pol.version, new Date().toISOString()]
  );
  await recordAuditLog({ user: req.user, action: 'GRC_POLICY_ACKNOWLEDGED', entityType: 'GRC_POLICY', recordId: pol.policy_code, newValue: { version: pol.version } });
  res.json({ ok: true });
});

// 6. Control Management & Control Testing
grcRouter.get('/controls', async (_req, res) => {
  const db = getDb();
  const [ctls, maps, tests, evds] = await Promise.all([
    db.query<any>('SELECT * FROM grc_controls ORDER BY control_code ASC'),
    db.query<any>('SELECT * FROM grc_control_mappings'),
    db.query<any>('SELECT * FROM grc_control_tests ORDER BY tested_at DESC'),
    db.query<any>('SELECT * FROM grc_evidence ORDER BY collection_date DESC'),
  ]);
  const items = ctls.rows.map((c) => ({
    ...c,
    mappings: maps.rows.filter((m) => m.control_id === c.id),
    tests: tests.rows.filter((t) => t.control_id === c.id),
    evidence: evds.rows.filter((e) => e.control_id === c.id),
  }));
  res.json({ controls: items });
});

grcRouter.post('/controls', requirePermission('grc:manage'), async (req, res) => {
  const b = req.body || {};
  if (!b.title || !b.category) {
    res.status(400).json({ error: 'title and category are required' });
    return;
  }
  const db = getDb();
  const now = new Date().toISOString();
  const id = `ctl-${uuidv4().slice(0, 6)}`;
  const code = `CTL-${Math.floor(100 + Math.random() * 899)}`;
  await db.query(
    `INSERT INTO grc_controls (id, control_code, title, category, objective, description, control_type, automation_level, owner_name, frequency, lifecycle_status, evidence_requirements, testing_methodology, effectiveness_result, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'DESIGNED',$11,$12,'NOT_TESTED',$13)`,
    [
      id, code, b.title, b.category, b.objective || b.title, b.description || b.title,
      b.controlType || 'PREVENTIVE', b.automationLevel || 'AUTOMATED', b.ownerName || req.user?.fullName || 'Control Owner',
      b.frequency || 'QUARTERLY', b.evidenceRequirements || 'System config export + sign-off log.',
      b.testingMethodology || 'Sample 10 items and verify runtime enforcement.', now,
    ]
  );
  await recordAuditLog({ user: req.user, action: 'GRC_CONTROL_CREATED', entityType: 'GRC_CONTROL', recordId: code, newValue: { title: b.title, category: b.category } });
  res.status(201).json({ id, controlCode: code });
});

grcRouter.patch('/controls/:id/lifecycle', requirePermission('grc:manage'), async (req, res) => {
  const id = String(req.params.id);
  const { lifecycleStatus } = req.body || {};
  const db = getDb();
  await db.query('UPDATE grc_controls SET lifecycle_status = $1, updated_at = $2 WHERE id = $3', [lifecycleStatus, new Date().toISOString(), id]);
  await recordAuditLog({ user: req.user, action: 'GRC_CONTROL_LIFECYCLE_UPDATED', entityType: 'GRC_CONTROL', recordId: id, newValue: { lifecycleStatus } });
  res.json({ ok: true });
});

grcRouter.post('/controls/:id/test', requirePermission('grc:manage'), async (req, res) => {
  const id = String(req.params.id);
  const { sampleSize, exceptionsFound, result, testNotes, evidenceIds } = req.body || {};
  const db = getDb();
  const ctl = await db.queryOne<any>('SELECT * FROM grc_controls WHERE id = $1', [id]);
  if (!ctl) {
    res.status(404).json({ error: 'Control not found' });
    return;
  }
  const now = new Date().toISOString();
  const testId = `ctst-${uuidv4().slice(0, 6)}`;
  const exc = Number(exceptionsFound ?? 0);
  const computedResult = result || (exc === 0 ? 'EFFECTIVE' : exc <= 2 ? 'PARTIALLY_EFFECTIVE' : 'INEFFECTIVE');
  const nextLifecycle = computedResult === 'EFFECTIVE' ? 'EFFECTIVE' : computedResult === 'INEFFECTIVE' ? 'INEFFECTIVE' : 'REMEDIATION';

  await db.query(
    `INSERT INTO grc_control_tests (id, control_id, tester_name, sample_size, exceptions_found, result, evidence_ids_json, test_notes, tested_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [testId, id, req.user?.fullName || 'Auditor', Number(sampleSize || 10), exc, computedResult, JSON.stringify(evidenceIds || []), testNotes || 'Control operating effectiveness tested.', now]
  );
  await db.query(
    `UPDATE grc_controls SET effectiveness_result = $1, lifecycle_status = $2, last_tested_at = $3, updated_at = $3 WHERE id = $4`,
    [computedResult, nextLifecycle, now, id]
  );

  // If control tested INEFFECTIVE, automatically open a Unified Remediation Issue!
  let autoIssueCode: string | null = null;
  if (computedResult === 'INEFFECTIVE') {
    const issueId = `iss-ctl-${uuidv4().slice(0, 6)}`;
    autoIssueCode = `ISS-CTL-${Math.floor(100 + Math.random() * 899)}`;
    const riskLink = await db.queryOne<any>("SELECT target_id FROM grc_control_mappings WHERE control_id = $1 AND target_type = 'RISK' LIMIT 1", [id]);
    await db.query(
      `INSERT INTO grc_issues (id, issue_code, title, source_type, source_ref_id, severity, business_impact, owner_name, root_cause, corrective_action, due_date, status, linked_risk_id, linked_control_id, created_at, updated_at)
       VALUES ($1,$2,$3,'CONTROL_FAILURE',$4,'HIGH',$5,$6,$7,$8,$9,'OPEN',$10,$11,$12,$12)`,
      [
        issueId, autoIssueCode, `Control Failure Remediation: ${ctl.control_code} (${ctl.title})`, testId,
        `Control ${ctl.control_code} failed operating effectiveness testing (${exc}/${sampleSize || 10} exceptions).`,
        ctl.owner_name, testNotes || 'Testing exceptions exceeded acceptable threshold.',
        `Remediate control gaps in ${ctl.control_code}, collect fresh evidence, and submit for independent retest.`,
        new Date(Date.now() + 14 * 86_400_000).toISOString().slice(0, 10), riskLink?.target_id || null, id, now,
      ]
    );
  }

  await recordAuditLog({ user: req.user, action: 'GRC_CONTROL_TESTED', entityType: 'GRC_CONTROL', recordId: ctl.control_code, newValue: { result: computedResult, exceptionsFound: exc, autoIssueCode } });
  res.status(201).json({ testId, result: computedResult, lifecycleStatus: nextLifecycle, autoIssueCode });
});

// 7. Asset & Business Context (Reusing existing SOC `assets`)
grcRouter.get('/assets', async (_req, res) => {
  const db = getDb();
  const [assets, ctxs, procs, risks, riskDets, maps, ctls, vnds] = await Promise.all([
    db.query<any>('SELECT * FROM assets ORDER BY criticality ASC, name ASC'),
    db.query<any>('SELECT * FROM grc_asset_context'),
    db.query<any>('SELECT * FROM grc_business_processes'),
    db.query<any>('SELECT id, risk_code, title, severity, status FROM risk_register'),
    db.query<any>('SELECT risk_id, asset_ids_json, residual_score FROM grc_risk_details'),
    db.query<any>("SELECT * FROM grc_control_mappings WHERE target_type = 'ASSET'"),
    db.query<any>('SELECT id, control_code, title, effectiveness_result FROM grc_controls'),
    db.query<any>('SELECT id, vendor_code, name FROM grc_vendors'),
  ]);
  const ctxMap = new Map(ctxs.rows.map((c) => [c.asset_id, c]));
  const procMap = new Map(procs.rows.map((p) => [p.id, p]));
  const ctlMap = new Map(ctls.rows.map((c) => [c.id, c]));
  const vndMap = new Map(vnds.rows.map((v) => [v.id, v]));

  const items = assets.rows.map((a) => {
    const ctx = ctxMap.get(a.id) || null;
    const linkedRisks = riskDets.rows
      .filter((d) => {
        try {
          return (JSON.parse(d.asset_ids_json || '[]') as string[]).includes(a.id);
        } catch {
          return false;
        }
      })
      .map((d) => {
        const r = risks.rows.find((x) => x.id === d.risk_id);
        return r ? { ...r, residualScore: d.residual_score } : null;
      })
      .filter(Boolean);
    const linkedControls = maps.rows.filter((m) => m.target_id === a.id).map((m) => ctlMap.get(m.control_id)).filter(Boolean);
    return {
      ...a,
      context: ctx,
      businessProcess: ctx?.business_process_id ? procMap.get(ctx.business_process_id) || null : null,
      vendor: ctx?.vendor_id ? vndMap.get(ctx.vendor_id) || null : null,
      linkedRisks,
      linkedControls,
    };
  });

  res.json({ assets: items, processes: procs.rows, vendors: vnds.rows });
});

grcRouter.patch('/assets/:id/context', requirePermission('grc:manage'), async (req, res) => {
  const assetId = String(req.params.id);
  const b = req.body || {};
  const db = getDb();
  const now = new Date().toISOString();
  await db.query(
    `INSERT INTO grc_asset_context (asset_id, business_owner, technical_owner, business_process_id, data_classification, confidentiality_rating, integrity_rating, availability_rating, rto_hours, rpo_hours, geographic_location, vendor_id, regulatory_applicability_json, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
     ON CONFLICT(asset_id) DO UPDATE SET
       business_owner = excluded.business_owner,
       technical_owner = excluded.technical_owner,
       business_process_id = excluded.business_process_id,
       data_classification = excluded.data_classification,
       confidentiality_rating = excluded.confidentiality_rating,
       integrity_rating = excluded.integrity_rating,
       availability_rating = excluded.availability_rating,
       rto_hours = excluded.rto_hours,
       rpo_hours = excluded.rpo_hours,
       geographic_location = excluded.geographic_location,
       vendor_id = excluded.vendor_id,
       regulatory_applicability_json = excluded.regulatory_applicability_json,
       updated_at = excluded.updated_at`,
    [
      assetId, b.businessOwner || 'Unassigned', b.technicalOwner || 'Unassigned', b.businessProcessId || 'proc-portal',
      b.dataClassification || 'CONFIDENTIAL', Number(b.confidentialityRating || 4), Number(b.integrityRating || 4),
      Number(b.availabilityRating || 4), Number(b.rtoHours || 4), Number(b.rpoHours || 1),
      b.geographicLocation || 'US-East', b.vendorId || null, JSON.stringify(b.regulatoryApplicability || ['SOC 2', 'ISO 27001']), now,
    ]
  );
  await recordAuditLog({ user: req.user, action: 'GRC_ASSET_CONTEXT_UPDATED', entityType: 'ASSET', recordId: assetId, newValue: b });
  res.json({ ok: true });
});

// 8. Vendor & Third-Party Risk Management
grcRouter.get('/vendors', async (_req, res) => {
  const db = getDb();
  const [vendors, assessments, netskope] = await Promise.all([
    db.query<any>('SELECT * FROM grc_vendors ORDER BY residual_risk_score DESC'),
    db.query<any>('SELECT * FROM grc_vendor_assessments ORDER BY assessed_at DESC'),
    db.query<any>('SELECT id, event_code, event_type, severity, app_name, object_name, user_email FROM netskope_events ORDER BY timestamp DESC'),
  ]);
  const items = vendors.rows.map((v) => ({
    ...v,
    assessments: assessments.rows.filter((a) => a.vendor_id === v.id),
  }));
  res.json({ vendors: items, netskopeEvents: netskope.rows });
});

grcRouter.post('/vendors', requirePermission('grc:manage'), async (req, res) => {
  const b = req.body || {};
  if (!b.name || !b.serviceProvided) {
    res.status(400).json({ error: 'name and serviceProvided are required' });
    return;
  }
  const db = getDb();
  const now = new Date().toISOString();
  const id = `vnd-${uuidv4().slice(0, 6)}`;
  const code = `VND-${Math.floor(100 + Math.random() * 899)}`;
  await db.query(
    `INSERT INTO grc_vendors (id, vendor_code, name, service_provided, business_owner, data_access_scope, criticality, data_classification, geographic_exposure, certifications_json, subprocessors_json, assessment_status, inherent_risk_score, residual_risk_score, contract_renewal_date, cert_expiry_date, approval_status, linked_process_ids_json, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'PENDING',$12,$13,$14,$15,'PENDING',$16,$17)`,
    [
      id, code, b.name, b.serviceProvided, b.businessOwner || req.user?.fullName || 'Procurement',
      b.dataAccessScope || 'Confidential operational metadata', b.criticality || 'HIGH',
      b.dataClassification || 'CONFIDENTIAL', b.geographicExposure || 'US / EU',
      JSON.stringify(b.certifications || ['SOC 2 Type II']), JSON.stringify(b.subprocessors || ['AWS']),
      Number(b.inherentRiskScore || 16), Number(b.residualRiskScore || 12),
      b.contractRenewalDate || new Date(Date.now() + 365 * 86_400_000).toISOString().slice(0, 10),
      b.certExpiryDate || new Date(Date.now() + 180 * 86_400_000).toISOString().slice(0, 10),
      JSON.stringify(b.linkedProcessIds || ['proc-vendor']), now,
    ]
  );
  await recordAuditLog({ user: req.user, action: 'GRC_VENDOR_ADDED', entityType: 'GRC_VENDOR', recordId: code, newValue: { name: b.name, criticality: b.criticality } });
  res.status(201).json({ id, vendorCode: code });
});

grcRouter.post('/vendors/:id/assess', requirePermission('grc:manage'), async (req, res) => {
  const vendorId = String(req.params.id);
  const b = req.body || {};
  const db = getDb();
  const vendor = await db.queryOne<any>('SELECT * FROM grc_vendors WHERE id = $1', [vendorId]);
  if (!vendor) {
    res.status(404).json({ error: 'Vendor not found' });
    return;
  }

  const questionnaire: Array<{ q: string; weight: number; score: number }> = Array.isArray(b.questionnaire) && b.questionnaire.length > 0
    ? b.questionnaire
    : [
        { q: 'Encryption at rest (AES-256) & TLS 1.2+ enforced?', weight: 20, score: b.soc2Reviewed ? 20 : 12 },
        { q: 'Valid SOC 2 Type II or ISO 27001 certification reviewed?', weight: 25, score: b.soc2Reviewed && b.isoReviewed ? 25 : b.soc2Reviewed || b.isoReviewed ? 15 : 0 },
        { q: 'Annual penetration test & remediation verified?', weight: 20, score: b.pentestReviewed ? 20 : 5 },
        { q: 'Tested BCP/DR & subprocessor oversight?', weight: 15, score: b.bcpReviewed ? 15 : 5 },
        { q: 'Signed DPA & 24h breach notification clause?', weight: 20, score: 15 },
      ];

  const totalWeight = Math.max(1, questionnaire.reduce((s, item) => s + Number(item.weight || 0), 0));
  const earnedScore = questionnaire.reduce((s, item) => s + Number(item.score || 0), 0);
  const assurancePct = Math.max(0, Math.min(95, Math.round((earnedScore / totalWeight) * 100)));
  const inherent = Number(b.inherentScore || vendor.inherent_risk_score || 16);
  const residual = Math.max(1, Math.round(inherent * (1 - (assurancePct / 100) * 0.72)));
  const approvalStatus = residual > 14 ? 'RESTRICTED' : residual > 10 ? 'CONDITIONAL' : 'APPROVED';
  const assessmentStatus = residual > 10 ? 'REMEDIATION' : 'ASSESSED';
  const now = new Date().toISOString();
  const vaId = `va-${uuidv4().slice(0, 6)}`;

  await db.query(
    `INSERT INTO grc_vendor_assessments (id, vendor_id, assessor_name, questionnaire_json, soc2_reviewed, iso_reviewed, pentest_reviewed, bcp_reviewed, inherent_score, residual_score, findings_summary, status, assessed_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
    [
      vaId, vendorId, req.user?.fullName || 'GRC Assessor', JSON.stringify(questionnaire),
      b.soc2Reviewed ? 1 : 0, b.isoReviewed ? 1 : 0, b.pentestReviewed ? 1 : 0, b.bcpReviewed ? 1 : 0,
      inherent, residual, b.findingsSummary || `Assurance score ${assurancePct}% -> Residual vendor risk ${residual}/25 (${approvalStatus}).`,
      assessmentStatus, now,
    ]
  );
  await db.query(
    `UPDATE grc_vendors SET inherent_risk_score = $1, residual_risk_score = $2, assessment_status = $3, approval_status = $4, updated_at = $5 WHERE id = $6`,
    [inherent, residual, assessmentStatus, approvalStatus, now, vendorId]
  );

  // Auto-open remediation issue if residual risk exceeds appetite (> 10)
  let issueCode: string | null = null;
  if (residual > 10) {
    const issueId = `iss-va-${uuidv4().slice(0, 6)}`;
    issueCode = `ISS-VND-${Math.floor(100 + Math.random() * 899)}`;
    await db.query(
      `INSERT INTO grc_issues (id, issue_code, title, source_type, source_ref_id, severity, business_impact, owner_name, root_cause, corrective_action, due_date, status, linked_risk_id, linked_control_id, created_at, updated_at)
       VALUES ($1,$2,$3,'VENDOR_ASSESSMENT',$4,$5,$6,$7,$8,$9,$10,'OPEN','rsk-5','ctl-12',$11,$11)`,
      [
        issueId, issueCode, `Vendor Risk Remediation Required: ${vendor.name} (Residual ${residual}/25)`, vaId,
        residual >= 16 ? 'CRITICAL' : 'HIGH', `Third-party supplier ${vendor.name} scored above risk appetite (${residual}/25).`,
        vendor.business_owner, 'Incomplete vendor assurance artifacts (SOC 2 / Pentest / BCP).',
        'Collect missing vendor assurance reports or apply compensating technical restrictions prior to renewal.',
        new Date(Date.now() + 21 * 86_400_000).toISOString().slice(0, 10), now,
      ]
    );
  }

  await recordAuditLog({ user: req.user, action: 'GRC_VENDOR_ASSESSED', entityType: 'GRC_VENDOR', recordId: vendor.vendor_code, newValue: { inherent, residual, assurancePct, approvalStatus, issueCode } });
  res.status(201).json({ assessmentId: vaId, inherent, residual, assurancePct, approvalStatus, issueCode });
});

// 9. Audit Management (Findings automatically create Remediation Issues + Jira!)
grcRouter.get('/audits', async (_req, res) => {
  const db = getDb();
  const [audits, findings, frameworks, controls, risks, evidence] = await Promise.all([
    db.query<any>('SELECT * FROM grc_audits ORDER BY start_date DESC'),
    db.query<any>('SELECT * FROM grc_audit_findings ORDER BY created_at DESC'),
    db.query<any>('SELECT id, code, name FROM grc_frameworks'),
    db.query<any>('SELECT id, control_code, title FROM grc_controls'),
    db.query<any>('SELECT id, risk_code, title FROM risk_register'),
    db.query<any>('SELECT id, evidence_code, title, status FROM grc_evidence'),
  ]);
  const items = audits.rows.map((a) => ({
    ...a,
    framework: frameworks.rows.find((f) => f.id === a.framework_id) || null,
    findings: findings.rows.filter((f) => f.audit_id === a.id),
  }));
  res.json({ audits: items, controls: controls.rows, risks: risks.rows, evidence: evidence.rows, frameworks: frameworks.rows });
});

grcRouter.post('/audits', requirePermission('grc:audit'), async (req, res) => {
  const b = req.body || {};
  if (!b.title || !b.scope) {
    res.status(400).json({ error: 'title and scope are required' });
    return;
  }
  const db = getDb();
  const now = new Date().toISOString();
  const id = `aud-${uuidv4().slice(0, 6)}`;
  const code = `AUD-2026-${Math.floor(10 + Math.random() * 89)}`;
  await db.query(
    `INSERT INTO grc_audits (id, audit_code, title, audit_type, framework_id, lead_auditor, scope, objectives, criteria, lifecycle_stage, completion_pct, sampling_method, start_date, target_close_date, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'AUDIT_PLAN',15,$10,$11,$12,$13)`,
    [
      id, code, b.title, b.auditType || 'INTERNAL', b.frameworkId || 'fw-iso27001',
      b.leadAuditor || req.user?.fullName || 'Internal Audit', b.scope, b.objectives || 'Evaluate control design and operating effectiveness.',
      b.criteria || 'ISO/IEC 27001:2022 & Meridian FinTech Policies', b.samplingMethod || 'Risk-based stratified sampling',
      now.slice(0, 10), new Date(Date.now() + 45 * 86_400_000).toISOString().slice(0, 10), now,
    ]
  );
  await recordAuditLog({ user: req.user, action: 'GRC_AUDIT_CREATED', entityType: 'GRC_AUDIT', recordId: code, newValue: { title: b.title } });
  res.status(201).json({ id, auditCode: code });
});

grcRouter.patch('/audits/:id/stage', requirePermission('grc:audit'), async (req, res) => {
  const id = String(req.params.id);
  const { lifecycleStage, completionPct } = req.body || {};
  const db = getDb();
  await db.query('UPDATE grc_audits SET lifecycle_stage = $1, completion_pct = $2, updated_at = $3 WHERE id = $4', [lifecycleStage, Number(completionPct ?? 50), new Date().toISOString(), id]);
  await recordAuditLog({ user: req.user, action: 'GRC_AUDIT_STAGE_UPDATED', entityType: 'GRC_AUDIT', recordId: id, newValue: { lifecycleStage, completionPct } });
  res.json({ ok: true });
});

grcRouter.post('/audits/:id/findings', requirePermission('grc:audit'), async (req, res) => {
  const auditId = String(req.params.id);
  const b = req.body || {};
  if (!b.title || !b.observation) {
    res.status(400).json({ error: 'title and observation are required' });
    return;
  }
  const db = getDb();
  const now = new Date().toISOString();
  const findingId = `af-${uuidv4().slice(0, 6)}`;
  const findingCode = `AUD-F${Math.floor(10 + Math.random() * 89)}`;
  const issueId = `iss-af-${uuidv4().slice(0, 6)}`;
  const issueCode = `ISS-AUD-${Math.floor(100 + Math.random() * 899)}`;
  const jiraKey = `GRC-${Math.floor(5000 + Math.random() * 4000)}`;
  const dueDate = b.dueDate || new Date(Date.now() + 14 * 86_400_000).toISOString().slice(0, 10);

  await db.query(
    `INSERT INTO jira_tickets (id, ticket_key, title, ticket_type, priority, status, assignee_name, reporter_name, linked_entity_type, linked_entity_id, is_simulated, created_at, updated_at)
     VALUES ($1,$2,$3,'AUDIT_REMEDIATION',$4,'OPEN',$5,$6,'GRC_AUDIT_FINDING',$7,1,$8,$8)`,
    [`jra-${uuidv4().slice(0, 6)}`, jiraKey, `[${findingCode}] ${b.title}`, b.severity === 'CRITICAL' ? 'P1' : 'P2', b.ownerName || 'Devon Brooks', req.user?.fullName || 'Internal Audit', findingId, now]
  );

  await db.query(
    `INSERT INTO grc_issues (id, issue_code, title, source_type, source_ref_id, severity, business_impact, owner_name, root_cause, corrective_action, due_date, status, jira_ticket_key, linked_risk_id, linked_control_id, created_at, updated_at)
     VALUES ($1,$2,$3,'AUDIT_FINDING',$4,$5,$6,$7,$8,$9,$10,'OPEN',$11,$12,$13,$14,$14)`,
    [
      issueId, issueCode, `Audit Remediation (${findingCode}): ${b.title}`, findingId,
      b.severity || 'HIGH', b.businessImpact || 'Control gap surfaced during audit testing impacting compliance assurance.',
      b.ownerName || 'Devon Brooks', b.observation, b.correctiveAction || 'Remediate control gap, upload verified evidence, and pass audit follow-up test.',
      dueDate, jiraKey, b.riskId || 'rsk-1', b.controlId || 'ctl-01', now,
    ]
  );

  await db.query(
    `INSERT INTO grc_audit_findings (id, finding_code, audit_id, title, severity, control_id, risk_id, evidence_id, observation, management_response, status, due_date, linked_issue_id, created_at, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'OPEN',$11,$12,$13,$13)`,
    [findingId, findingCode, auditId, b.title, b.severity || 'HIGH', b.controlId || 'ctl-01', b.riskId || 'rsk-1', b.evidenceId || null, b.observation, b.managementResponse || null, dueDate, issueId, now]
  );

  await recordAuditLog({ user: req.user, action: 'GRC_AUDIT_FINDING_CREATED', entityType: 'GRC_AUDIT', recordId: findingCode, newValue: { issueCode, jiraKey, severity: b.severity } });
  res.status(201).json({ findingId, findingCode, linkedIssueId: issueId, issueCode, jiraTicketKey: jiraKey });
});

grcRouter.patch('/audits/findings/:findingId', requirePermission('grc:manage'), async (req, res) => {
  const findingId = String(req.params.findingId);
  const { managementResponse, status } = req.body || {};
  const db = getDb();
  await db.query(
    `UPDATE grc_audit_findings SET management_response = COALESCE($1, management_response), status = COALESCE($2, status), updated_at = $3 WHERE id = $4`,
    [managementResponse ?? null, status || null, new Date().toISOString(), findingId]
  );
  await recordAuditLog({ user: req.user, action: 'GRC_AUDIT_FINDING_UPDATED', entityType: 'GRC_AUDIT', recordId: findingId, newValue: { status } });
  res.json({ ok: true });
});

// 10. Evidence Management
grcRouter.get('/evidence', async (_req, res) => {
  const db = getDb();
  const [evds, ctls, reqs] = await Promise.all([
    db.query<any>('SELECT * FROM grc_evidence ORDER BY collection_date DESC'),
    db.query<any>('SELECT id, control_code, title, effectiveness_result FROM grc_controls ORDER BY control_code ASC'),
    db.query<any>('SELECT id, req_code, title FROM grc_framework_requirements ORDER BY req_code ASC'),
  ]);
  res.json({ evidence: evds.rows, controls: ctls.rows, requirements: reqs.rows });
});

grcRouter.post('/evidence', requirePermission('grc:manage'), async (req, res) => {
  const b = req.body || {};
  if (!b.title || !b.evidenceType) {
    res.status(400).json({ error: 'title and evidenceType are required' });
    return;
  }
  const db = getDb();
  const now = new Date().toISOString();
  const id = `evd-${uuidv4().slice(0, 6)}`;
  const code = `EVD-${Math.floor(100 + Math.random() * 899)}`;
  await db.query(
    `INSERT INTO grc_evidence (id, evidence_code, title, evidence_type, description, control_id, requirement_id, owner_name, artifact_ref, collection_date, valid_until, status, version, version_history_json, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'COLLECTED','1.0',$12,$13)`,
    [
      id, code, b.title, b.evidenceType, b.description || b.title, b.controlId || null, b.requirementId || null,
      b.ownerName || req.user?.fullName || 'GRC Owner', b.artifactRef || `s3://meridian-grc-vault/uploads/${code}.pdf`,
      now.slice(0, 10), b.validUntil || new Date(Date.now() + 90 * 86_400_000).toISOString().slice(0, 10),
      JSON.stringify([{ version: '1.0', date: now.slice(0, 10), actor: req.user?.fullName || 'User', note: 'Uploaded; awaiting independent review & control test.' }]),
      now,
    ]
  );
  await recordAuditLog({ user: req.user, action: 'GRC_EVIDENCE_UPLOADED', entityType: 'GRC_EVIDENCE', recordId: code, newValue: { title: b.title, controlId: b.controlId } });
  res.status(201).json({ id, evidenceCode: code, note: 'Evidence uploaded (status: COLLECTED). Evidence upload alone does not mark the control EFFECTIVE until verified and control testing passes.' });
});

grcRouter.patch('/evidence/:id/review', requirePermission('grc:manage'), async (req, res) => {
  const id = String(req.params.id);
  const { status, reviewNote } = req.body || {};
  const db = getDb();
  const ev = await db.queryOne<any>('SELECT * FROM grc_evidence WHERE id = $1', [id]);
  if (!ev) {
    res.status(404).json({ error: 'Evidence not found' });
    return;
  }
  const now = new Date().toISOString();
  const hist = JSON.parse(ev.version_history_json || '[]');
  hist.unshift({ version: ev.version, date: now.slice(0, 10), actor: req.user?.fullName || 'Reviewer', note: reviewNote || `Review status set to ${status}` });
  await db.query(
    `UPDATE grc_evidence SET status = $1, review_date = $2, verified_by = $3, version_history_json = $4, updated_at = $5 WHERE id = $6`,
    [status || 'VERIFIED', now.slice(0, 10), req.user?.fullName || 'Reviewer', JSON.stringify(hist), now, id]
  );
  await recordAuditLog({ user: req.user, action: 'GRC_EVIDENCE_REVIEWED', entityType: 'GRC_EVIDENCE', recordId: ev.evidence_code, previousValue: ev.status, newValue: { status, reviewNote } });
  res.json({ ok: true, status });
});

// 11. Unified Issues, Remediation & Exceptions
grcRouter.get('/issues', async (_req, res) => {
  const db = getDb();
  const [issues, exceptions, jira] = await Promise.all([
    db.query<any>('SELECT * FROM grc_issues ORDER BY due_date ASC'),
    db.query<any>('SELECT * FROM grc_exceptions ORDER BY created_at DESC'),
    db.query<any>('SELECT ticket_key, title, status, priority, assignee_name FROM jira_tickets ORDER BY updated_at DESC LIMIT 25'),
  ]);
  res.json({ issues: issues.rows, exceptions: exceptions.rows, jiraTickets: jira.rows });
});

grcRouter.post('/issues', requirePermission('grc:manage'), async (req, res) => {
  const b = req.body || {};
  if (!b.title || !b.correctiveAction) {
    res.status(400).json({ error: 'title and correctiveAction are required' });
    return;
  }
  const db = getDb();
  const now = new Date().toISOString();
  const id = `iss-${uuidv4().slice(0, 6)}`;
  const code = `ISS-${Math.floor(100 + Math.random() * 899)}`;
  const jiraKey = b.createJira ? `GRC-${Math.floor(6000 + Math.random() * 3000)}` : null;

  if (jiraKey) {
    await db.query(
      `INSERT INTO jira_tickets (id, ticket_key, title, ticket_type, priority, status, assignee_name, reporter_name, linked_entity_type, linked_entity_id, is_simulated, created_at, updated_at)
       VALUES ($1,$2,$3,'GRC_REMEDIATION',$4,'OPEN',$5,$6,'GRC_ISSUE',$7,1,$8,$8)`,
      [`jra-${uuidv4().slice(0, 6)}`, jiraKey, `[${code}] ${b.title}`, b.severity === 'CRITICAL' ? 'P1' : 'P2', b.ownerName || 'Devon Brooks', req.user?.fullName || 'GRC', id, now]
    );
  }

  await db.query(
    `INSERT INTO grc_issues (id, issue_code, title, source_type, source_ref_id, severity, business_impact, owner_name, root_cause, corrective_action, due_date, status, jira_ticket_key, linked_risk_id, linked_control_id, created_at, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'OPEN',$12,$13,$14,$15,$15)`,
    [
      id, code, b.title, b.sourceType || 'COMPLIANCE_GAP', b.sourceRefId || null, b.severity || 'HIGH',
      b.businessImpact || 'Impacts security posture and compliance coverage.', b.ownerName || 'Devon Brooks',
      b.rootCause || 'Control implementation gap', b.correctiveAction,
      b.dueDate || new Date(Date.now() + 14 * 86_400_000).toISOString().slice(0, 10), jiraKey, b.linkedRiskId || null, b.linkedControlId || null, now,
    ]
  );
  await recordAuditLog({ user: req.user, action: 'GRC_ISSUE_CREATED', entityType: 'GRC_ISSUE', recordId: code, newValue: { sourceType: b.sourceType, jiraKey } });
  res.status(201).json({ id, issueCode: code, jiraTicketKey: jiraKey });
});

grcRouter.patch('/issues/:id', requirePermission('grc:manage'), async (req, res) => {
  const id = String(req.params.id);
  const { status, validationNotes } = req.body || {};
  const db = getDb();
  const now = new Date().toISOString();
  const approvedBy = status === 'CLOSED' ? req.user?.fullName || 'SOC/GRC Lead' : null;
  await db.query(
    `UPDATE grc_issues SET status = COALESCE($1, status), validation_notes = COALESCE($2, validation_notes), closure_approved_by = COALESCE($3, closure_approved_by), updated_at = $4 WHERE id = $5`,
    [status || null, validationNotes ?? null, approvedBy, now, id]
  );
  await recordAuditLog({ user: req.user, action: 'GRC_ISSUE_UPDATED', entityType: 'GRC_ISSUE', recordId: id, newValue: { status, approvedBy } });
  res.json({ ok: true });
});

grcRouter.post('/exceptions', requirePermission('grc:manage'), async (req, res) => {
  const b = req.body || {};
  const db = getDb();
  const id = `exc-${uuidv4().slice(0, 6)}`;
  const code = `EXC-${Math.floor(100 + Math.random() * 899)}`;
  await db.query(
    `INSERT INTO grc_exceptions (id, exception_code, title, policy_id, control_id, risk_id, requestor, compensating_controls, justification, status, expiry_date, created_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'PENDING',$10,$11)`,
    [id, code, b.title || 'Temporary Policy Exception', b.policyId || 'pol-02', b.controlId || 'ctl-01', b.riskId || 'rsk-1', req.user?.fullName || 'Owner', b.compensatingControls || 'Continuous SIEM alerting & restricted CIDR.', b.justification || 'Time-bound migration window.', b.expiryDate || new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10), new Date().toISOString()]
  );
  await recordAuditLog({ user: req.user, action: 'GRC_EXCEPTION_REQUESTED', entityType: 'GRC_EXCEPTION', recordId: code, newValue: { title: b.title } });
  res.status(201).json({ id, exceptionCode: code });
});

grcRouter.patch('/exceptions/:id', requirePermission('grc:approve'), async (req, res) => {
  const id = String(req.params.id);
  const { status } = req.body || {};
  const db = getDb();
  await db.query('UPDATE grc_exceptions SET status = $1, approver = $2 WHERE id = $3', [status || 'APPROVED', req.user?.fullName || 'CISO', id]);
  await recordAuditLog({ user: req.user, action: 'GRC_EXCEPTION_DECIDED', entityType: 'GRC_EXCEPTION', recordId: id, newValue: { status } });
  res.json({ ok: true });
});

// 12. Business Continuity Management (BCM / DR)
grcRouter.get('/bcm', async (_req, res) => {
  const db = getDb();
  const [procs, bias, tests] = await Promise.all([
    db.query<any>('SELECT * FROM grc_business_processes ORDER BY rto_hours ASC'),
    db.query<any>('SELECT * FROM grc_bia_records ORDER BY financial_impact_per_hour DESC'),
    db.query<any>('SELECT * FROM grc_bc_tests ORDER BY conducted_at DESC'),
  ]);
  res.json({ processes: procs.rows, biaRecords: bias.rows, bcTests: tests.rows });
});

grcRouter.post('/bcm/tests', requirePermission('grc:manage'), async (req, res) => {
  const b = req.body || {};
  const db = getDb();
  const id = `bct-${uuidv4().slice(0, 6)}`;
  const code = `BCT-2026-${Math.floor(10 + Math.random() * 89)}`;
  const target = Number(b.targetRtoHours || 2);
  const achieved = Number(b.achievedRtoHours || 1.8);
  const outcome = achieved <= target ? 'PASSED' : achieved <= target * 1.5 ? 'PASSED_WITH_GAPS' : 'FAILED';
  await db.query(
    `INSERT INTO grc_bc_tests (id, test_code, title, test_type, process_id, scenario, target_rto_hours, achieved_rto_hours, outcome, lessons_learned, conducted_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
    [id, code, b.title || 'DR Failover Exercise', b.testType || 'TABLETOP', b.processId || 'proc-portal', b.scenario || 'Simulated AWS region failure & crisis communications test.', target, achieved, outcome, b.lessonsLearned || 'Recorded recovery timing and follow-up improvements.', new Date().toISOString()]
  );
  await recordAuditLog({ user: req.user, action: 'GRC_BC_TEST_RECORDED', entityType: 'GRC_BCM', recordId: code, newValue: { target, achieved, outcome } });
  res.status(201).json({ id, testCode: code, outcome });
});

// 13. Security Awareness & Training
grcRouter.get('/awareness', async (_req, res) => {
  const db = getDb();
  const [campaigns, users, acks] = await Promise.all([
    db.query<any>('SELECT * FROM grc_awareness_campaigns ORDER BY due_date ASC'),
    db.query<any>('SELECT id, full_name, title, role_code, region, training_progress, onboarding_status FROM users ORDER BY training_progress ASC'),
    db.query<any>('SELECT COUNT(*) as cnt FROM grc_policy_acknowledgements'),
  ]);
  res.json({ campaigns: campaigns.rows, workforce: users.rows, totalPolicyAcks: Number(acks.rows[0]?.cnt || 0) });
});

grcRouter.post('/awareness', requirePermission('grc:manage'), async (req, res) => {
  const b = req.body || {};
  const db = getDb();
  const id = `awr-${uuidv4().slice(0, 6)}`;
  const code = `TRN-2026-${Math.floor(10 + Math.random() * 89)}`;
  await db.query(
    `INSERT INTO grc_awareness_campaigns (id, campaign_code, title, topic, target_audience, total_assigned, completed_count, phish_click_rate_pct, due_date, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'ACTIVE')`,
    [id, code, b.title || 'GRC & Phishing Awareness Campaign', b.topic || 'GRC_BASICS', b.targetAudience || 'All Staff', Number(b.totalAssigned || 420), Number(b.completedCount || 0), Number(b.phishClickRatePct || 0), b.dueDate || new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10)]
  );
  await recordAuditLog({ user: req.user, action: 'GRC_AWARENESS_CREATED', entityType: 'GRC_AWARENESS', recordId: code, newValue: { title: b.title } });
  res.status(201).json({ id, campaignCode: code });
});

// 14. Privacy & Data Protection
grcRouter.get('/privacy', async (_req, res) => {
  const db = getDb();
  const [inventory, breaches, incidents, assets, vendors] = await Promise.all([
    db.query<any>('SELECT * FROM grc_privacy_inventory ORDER BY record_code ASC'),
    db.query<any>('SELECT * FROM grc_data_breaches ORDER BY detected_at DESC'),
    db.query<any>('SELECT id, incident_code, title, severity, status FROM incidents ORDER BY detected_at DESC'),
    db.query<any>('SELECT id, name FROM assets'),
    db.query<any>('SELECT id, name FROM grc_vendors'),
  ]);
  res.json({ inventory: inventory.rows, breaches: breaches.rows, incidents: incidents.rows, assets: assets.rows, vendors: vendors.rows });
});

grcRouter.post('/privacy/inventory', requirePermission('grc:manage'), async (req, res) => {
  const b = req.body || {};
  const db = getDb();
  const id = `prv-${uuidv4().slice(0, 6)}`;
  const code = `ROPA-${Math.floor(100 + Math.random() * 899)}`;
  await db.query(
    `INSERT INTO grc_privacy_inventory (id, record_code, activity_name, business_process_id, data_categories_json, contains_sensitive_pii, lawful_basis, data_subjects, storage_asset_id, processor_vendor_id, cross_border_transfers, retention_period, data_flow_summary, dpia_status, last_retention_review)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
    [
      id, code, b.activityName || 'New Personal Data Processing Activity', b.businessProcessId || 'proc-portal',
      JSON.stringify(b.dataCategories || ['Name', 'Email', 'Account ID']), b.containsSensitivePii ? 1 : 0,
      b.lawfulBasis || 'CONTRACT', b.dataSubjects || 'Customers', b.storageAssetId || 'ast-app-portal',
      b.processorVendorId || 'vnd-aws', b.crossBorderTransfers || 'US-East (SCCs executed)',
      b.retentionPeriod || '5 years', b.dataFlowSummary || 'Portal -> API -> KMS Encrypted Storage',
      b.containsSensitivePii ? 'REQUIRED' : 'NOT_REQUIRED', new Date().toISOString().slice(0, 10),
    ]
  );
  await recordAuditLog({ user: req.user, action: 'GRC_PRIVACY_ROPA_ADDED', entityType: 'GRC_PRIVACY', recordId: code, newValue: { activityName: b.activityName } });
  res.status(201).json({ id, recordCode: code });
});

grcRouter.post('/privacy/breaches', requirePermission('grc:manage'), async (req, res) => {
  const b = req.body || {};
  const db = getDb();
  const id = `brch-${uuidv4().slice(0, 6)}`;
  const code = `BRCH-2026-${Math.floor(10 + Math.random() * 89)}`;
  const now = new Date();
  await db.query(
    `INSERT INTO grc_data_breaches (id, breach_code, title, linked_incident_id, affected_records_est, data_types, regulator_notification_required, notification_deadline_72h, status, dpo_notes, detected_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'ASSESSING',$9,$10)`,
    [
      id, code, b.title || 'Suspected Personal Data Exposure', b.linkedIncidentId || null,
      Number(b.affectedRecordsEst || 0), b.dataTypes || 'Customer PII',
      b.regulatorNotificationRequired ? 1 : 0, new Date(now.getTime() + 72 * 3_600_000).toISOString(),
      b.dpoNotes || 'Under DPO 72-hour risk-to-rights assessment.', now.toISOString(),
    ]
  );
  await recordAuditLog({ user: req.user, action: 'GRC_DATA_BREACH_LOGGED', entityType: 'GRC_PRIVACY', recordId: code, newValue: { title: b.title } });
  res.status(201).json({ id, breachCode: code });
});

// 15. Framework Library & Crosswalk
grcRouter.get('/frameworks/library', async (_req, res) => {
  const compliance = await computeComplianceMatrix();
  res.json({
    guides: GRC_FRAMEWORK_LEARNING_GUIDES,
    frameworks: compliance.frameworks,
    crosswalk: compliance.crosswalk,
    disclaimer: GRC_CERTIFICATION_BRIDGE.disclaimer,
  });
});

// 16. GRC Executive PDF & CSV Reporting
grcRouter.get('/reports/export', requirePermission('reports:export'), async (req, res) => {
  const format = String(req.query.format || 'PDF').toUpperCase();
  const exec = await computeGrcExecutiveDashboard();
  const stamp = new Date().toISOString().slice(0, 10);

  await recordAuditLog({ user: req.user, action: 'GRC_REPORT_EXPORTED', entityType: 'GRC_REPORT', recordId: `GRC-${format}-${stamp}`, newValue: { format } });

  if (format === 'CSV') {
    const lines = [
      'Domain,Metric,Value',
      `Governance,Active Policies,${exec.governance.activePolicies}`,
      `Governance,Pending Policy Approvals,${exec.governance.pendingPolicyApprovals}`,
      `Governance,Overdue Governance Reviews,${exec.governance.overdueGovernanceReviews}`,
      `Risk,Total Identified Risks,${exec.risk.totalRisks}`,
      `Risk,Critical Risks,${exec.risk.criticalRisks}`,
      `Risk,High Risks,${exec.risk.highRisks}`,
      `Risk,Inherent Exposure Avg,${exec.risk.inherentExposure}`,
      `Risk,Residual Exposure Avg,${exec.risk.residualExposure}`,
      `Risk,Risks Outside Appetite,${exec.risk.risksOutsideAppetite}`,
      `Compliance,Applicable Frameworks,${exec.compliance.applicableFrameworks}`,
      `Compliance,Overall Compliance Coverage %,${exec.compliance.complianceCoveragePct}%`,
      `Compliance,Effective Controls,${exec.compliance.compliantControls}`,
      `Audit,Active Audits,${exec.audit.activeAudits}`,
      `Audit,Open Audit Findings,${exec.audit.openAuditFindings}`,
      `Audit,Overdue Remediation,${exec.audit.overdueRemediation}`,
      `ThirdParty,Total Vendors,${exec.thirdParty.totalVendors}`,
      `ThirdParty,High-Risk Vendors,${exec.thirdParty.highRiskVendors}`,
      `ThirdParty,Expiring Certs,${exec.thirdParty.expiringCertifications}`,
    ];
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="meridian-grc-executive-${stamp}.csv"`);
    res.send(lines.join('\n'));
    return;
  }

  const pdf = buildEnterprisePdf({
    eyebrow: 'GRC COMMAND CENTER · MERIDIAN FINTECH BOARD PACK',
    title: 'Enterprise Governance, Risk & Compliance Executive Report',
    subtitle: `Generated: ${new Date().toUTCString()}  |  Appetite Threshold: <= ${exec.risk.appetiteThreshold}  |  Live Relational Telemetry`,
    sections: [
      {
        heading: '1. Governance & Oversight Summary',
        lines: [
          `Active Published Policies: ${exec.governance.activePolicies} | Pending Approvals: ${exec.governance.pendingPolicyApprovals} | Overdue Reviews: ${exec.governance.overdueGovernanceReviews}`,
          `Management Decisions Recorded: ${exec.governance.managementDecisions} | Outstanding Governance Actions: ${exec.governance.outstandingActions}`,
        ],
      },
      {
        heading: '2. Enterprise Risk Posture',
        lines: [
          `Total Risks: ${exec.risk.totalRisks} (Critical: ${exec.risk.criticalRisks}, High: ${exec.risk.highRisks}, Medium: ${exec.risk.mediumRisks}, Low: ${exec.risk.lowRisks})`,
          `Average Inherent Exposure: ${exec.risk.inherentExposure}/25 -> Average Residual Exposure: ${exec.risk.residualExposure}/25 (Appetite <= ${exec.risk.appetiteThreshold})`,
          `Risks Outside Appetite: ${exec.risk.risksOutsideAppetite} | Accepted Risks: ${exec.risk.acceptedRisks} | Overdue Treatments: ${exec.risk.overdueTreatments}`,
          ...exec.topRisks.slice(0, 6).map((r: any) => `[${r.residualBand} | Residual ${r.residualScore}/25] ${r.risk_code}: ${r.title} (Owner: ${r.owner})`),
        ],
      },
      {
        heading: '3. Compliance Coverage & Control Assurance',
        lines: [
          `Applicable Frameworks: ${exec.compliance.applicableFrameworks} | Overall Verified Compliance Coverage: ${exec.compliance.complianceCoveragePct}%`,
          `Controls: ${exec.compliance.compliantControls} Effective, ${exec.compliance.partiallyCompliantControls} Partially Effective, ${exec.compliance.nonCompliantControls} Ineffective/Untested`,
          ...exec.charts.complianceByFramework.map((f: any) => `${f.name}: ${f.coveragePct}% (${f.compliant} Compliant, ${f.partial} Partial, ${f.nonCompliant} Non-Compliant)`),
        ],
      },
      {
        heading: '4. Audit Findings & Third-Party Risk',
        lines: [
          `Active Audits: ${exec.audit.activeAudits} (${exec.audit.auditCompletionPct}% avg completion) | Open Findings: ${exec.audit.openAuditFindings} (Critical: ${exec.audit.criticalAuditFindings})`,
          `Total Vendors: ${exec.thirdParty.totalVendors} (Critical: ${exec.thirdParty.criticalVendors}, High-Risk: ${exec.thirdParty.highRiskVendors}, Expiring Certs: ${exec.thirdParty.expiringCertifications})`,
        ],
      },
    ],
  });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="meridian-grc-executive-${stamp}.pdf"`);
  res.send(pdf);
});

// 17. GRC Learning Academy (18 Modules, 72 Concepts, 54 Knowledge Checks, Module 00 Labs, Certification Bridge)
grcRouter.get('/academy', async (req, res) => {
  const db = getDb();
  const userId = req.user!.id;
  const progressRows = await db.query<any>('SELECT * FROM grc_academy_progress WHERE user_id = $1', [userId]);
  const simRuns = await db.query<any>('SELECT * FROM grc_simulator_runs WHERE user_id = $1 ORDER BY completed_at DESC', [userId]);

  const completedConcepts = progressRows.rows.filter((p) => p.item_type === 'CONCEPT' && p.status === 'COMPLETED').length;
  const completedChecks = progressRows.rows.filter((p) => p.item_type === 'CHECK' && Number(p.score) >= 70).length;
  const completedLabs = progressRows.rows.filter((p) => p.item_type === 'LAB' && Number(p.score) >= 70).length;

  const totalConcepts = GRC_ACADEMY_MODULES.reduce((s, m) => s + m.concepts.length, 0);
  const totalChecks = GRC_ACADEMY_MODULES.reduce((s, m) => s + m.checks.length, 0);

  res.json({
    summary: {
      totalModules: GRC_ACADEMY_MODULES.length,
      totalConcepts,
      completedConcepts,
      totalChecks,
      completedChecks,
      completedLabs,
      totalSimulators: GRC_SIMULATORS.length,
      passedSimulators: new Set(simRuns.rows.filter((r) => Number(r.passed) === 1).map((r) => r.simulator_id)).size,
      readinessPct: Math.round(((completedConcepts + completedChecks) / Math.max(1, totalConcepts + totalChecks)) * 100),
    },
    modules: GRC_ACADEMY_MODULES,
    certificationBridge: GRC_CERTIFICATION_BRIDGE,
    progress: progressRows.rows,
  });
});

grcRouter.post('/academy/progress', async (req, res) => {
  const { itemType, moduleId, itemId, status, score, response } = req.body || {};
  if (!itemType || !moduleId || !itemId) {
    res.status(400).json({ error: 'itemType, moduleId, and itemId are required' });
    return;
  }
  const db = getDb();
  const userId = req.user!.id;
  const now = new Date().toISOString();
  const id = `grcac-${uuidv4().slice(0, 8)}`;
  await db.query(
    `INSERT INTO grc_academy_progress (id, user_id, item_type, module_id, item_id, status, score, response_json, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
     ON CONFLICT(user_id, item_type, item_id) DO UPDATE SET
       status = excluded.status,
       score = excluded.score,
       response_json = excluded.response_json,
       updated_at = excluded.updated_at`,
    [id, userId, itemType, moduleId, itemId, status || 'COMPLETED', Number(score ?? 100), JSON.stringify(response || {}), now]
  );
  res.json({ ok: true, itemType, itemId, score: Number(score ?? 100) });
});

// 18. Interactive GRC Simulators (All 8 Simulators + Live SOC-to-GRC Workflows)
grcRouter.get('/simulators', async (req, res) => {
  const db = getDb();
  const userId = req.user!.id;
  const [runs, incidents, vulns, netskope] = await Promise.all([
    db.query<any>('SELECT * FROM grc_simulator_runs WHERE user_id = $1 ORDER BY completed_at DESC LIMIT 40', [userId]),
    db.query<any>('SELECT id, incident_code, title, severity, status, affected_asset FROM incidents ORDER BY detected_at DESC LIMIT 10'),
    db.query<any>('SELECT id, vuln_code, cve_id, cvss_score, severity, affected_application, source_scanner FROM vulnerabilities ORDER BY cvss_score DESC LIMIT 10'),
    db.query<any>('SELECT id, event_code, event_type, severity, app_name, object_name, user_email FROM netskope_events ORDER BY timestamp DESC LIMIT 10'),
  ]);
  res.json({
    simulators: GRC_SIMULATORS,
    runs: runs.rows,
    socEntities: {
      incidents: incidents.rows,
      vulnerabilities: vulns.rows,
      netskopeEvents: netskope.rows,
    },
  });
});

grcRouter.post('/simulators/:id/run', async (req, res) => {
  const simId = String(req.params.id);
  const result = await runGrcSimulator(simId, req.body || {}, req.user!.id);
  await recordAuditLog({ user: req.user, action: 'GRC_SIMULATOR_COMPLETED', entityType: 'GRC_SIMULATOR', recordId: simId, newValue: { score: result.score, passed: result.passed } });
  res.json(result);
});

// 19. Live End-to-End SOC-to-GRC Operational Integration Endpoints
grcRouter.post('/integrations/soc-incident', requirePermission('grc:manage'), async (req, res, next) => {
  try {
    const { incidentId } = req.body || {};
    const result = await runSocIncidentToGrcWorkflow(String(incidentId || 'inc-101'), req.user!);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

grcRouter.post('/integrations/soc-vulnerability', requirePermission('grc:manage'), async (req, res, next) => {
  try {
    const { vulnerabilityId } = req.body || {};
    const result = await runSocVulnerabilityToGrcWorkflow(String(vulnerabilityId || 'vln-1'), req.user!);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

grcRouter.post('/integrations/soc-vendor', requirePermission('grc:manage'), async (req, res, next) => {
  try {
    const { netskopeEventId } = req.body || {};
    const result = await runSocVendorIncidentToGrcWorkflow(String(netskopeEventId || 'ns-1'), req.user!);
    res.json(result);
  } catch (err) {
    next(err);
  }
});
