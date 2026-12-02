import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/adapter.js';
import { calculateRiskScores } from './grcEngine.js';

export interface GrcSimulatorDefinition {
  id: string;
  number: number;
  title: string;
  category: string;
  durationMinutes: number;
  objective: string;
  scenario: string;
  guidedInstructions: string[];
  defaultInputs: Record<string, unknown>;
  expectedOutcomeSummary: string;
}

export const GRC_SIMULATORS: GrcSimulatorDefinition[] = [
  {
    id: 'sim-risk-assessment',
    number: 1,
    title: 'Risk Assessment Simulator',
    category: 'Enterprise Risk Management',
    durationMinutes: 15,
    objective: 'Build a complete structured risk statement and calculate inherent vs. residual risk for Meridian FinTech Online Banking Portal.',
    scenario: 'Meridian FinTech discovered excessive AWS IAM permissions on the production customer database deployer role (INC-2026-101). Assess likelihood, impact, existing control effectiveness, and choose the right treatment.',
    guidedInstructions: [
      'Select Likelihood (1–5) and Impact (1–5) for unauthorized customer database access.',
      'Estimate current Control Effectiveness (0–90%) based on MFA + logging without least privilege.',
      'Choose a Treatment Strategy (MITIGATE / ACCEPT / TRANSFER / AVOID) aligned to Meridian risk appetite (<= 10).',
      'Submit to validate inherent risk, residual risk, appetite breach check, and executive rationale.',
    ],
    defaultInputs: {
      asset: 'Production Customer Database & AWS IAM',
      threat: 'Compromised Administrator Account',
      vulnerability: 'Excessive IAM Permissions & Static Keys',
      likelihood: 4,
      impact: 5,
      controlEffectivenessPct: 40,
      treatmentStrategy: 'MITIGATE',
      riskOwner: 'Devon Brooks (Cloud VP)',
    },
    expectedOutcomeSummary: 'Inherent risk = 20 (CRITICAL), Residual > 10 (outside appetite), Treatment = MITIGATE with named accountable owner.',
  },
  {
    id: 'sim-heatmap-treatment',
    number: 2,
    title: 'Risk Heatmap & Risk Treatment Simulator',
    category: 'Risk Prioritization',
    durationMinutes: 15,
    objective: 'Allocate a limited $250K quarterly remediation budget across 4 Meridian FinTech risks to bring maximum critical risks inside risk appetite (<= 10).',
    scenario: 'Four risks sit above appetite: RSK-001 (IAM Keys, 16), RSK-002 (S3 Public Drift, 12), RSK-003 (Partner API CVE, 16), RSK-005 (Shadow IT Mega.nz, 12). Select treatments within budget.',
    guidedInstructions: [
      'Review each risk score and control upgrade cost.',
      'Select treatment options keeping total cost <= $250,000.',
      'Prioritize CRITICAL (score >= 16) risks first so post-treatment portfolio residual drops below appetite.',
    ],
    defaultInputs: {
      budgetLimit: 250000,
      selectedTreatments: ['oidc-iam-90k', 's3-scp-35k', 'api-jwt-patch-55k', 'netskope-dlp-block-60k'],
    },
    expectedOutcomeSummary: 'Total spend <= $250K, all 4 high/critical risks reduced inside appetite (<= 10).',
  },
  {
    id: 'sim-control-design',
    number: 3,
    title: 'Control Design & Effectiveness Simulator',
    category: 'Control Engineering & Testing',
    durationMinutes: 15,
    objective: 'Design a preventive + detective control pair for AWS S3 ledger protection and evaluate sample testing exceptions.',
    scenario: 'An analyst uploaded an S3 Policy PDF as evidence, claiming CTL-013 is 100% effective. In a sample of 12 production buckets, 2 still allowed public ACL overrides.',
    guidedInstructions: [
      'Select Control Type (PREVENTIVE vs DETECTIVE) and Automation Level (AUTOMATED vs MANUAL).',
      'Enter Sample Size (12) and Exceptions Found (2).',
      'Decide whether uploading a Policy PDF alone proves control effectiveness (Answer: NO).',
      'Determine the accurate Effectiveness Result (PARTIALLY_EFFECTIVE or INEFFECTIVE, NOT EFFECTIVE).',
    ],
    defaultInputs: {
      controlType: 'PREVENTIVE',
      automationLevel: 'AUTOMATED',
      sampleSize: 12,
      exceptionsFound: 2,
      evidenceAloneProvesEffective: false,
      proposedConclusion: 'PARTIALLY_EFFECTIVE',
    },
    expectedOutcomeSummary: 'Evidence alone never proves effectiveness; 2/12 exceptions (16.7% failure) cannot be rated EFFECTIVE — requires remediation & retest.',
  },
  {
    id: 'sim-compliance-mapping',
    number: 4,
    title: 'Compliance Mapping & Crosswalk Simulator',
    category: 'Compliance Management',
    durationMinutes: 15,
    objective: 'Map a single IAM Least Privilege & MFA control across ISO 27001, NIST CSF 2.0, SOC 2, and GDPR — then evaluate true compliance status.',
    scenario: 'Leadership asks if implementing CTL-001 automatically makes Meridian FinTech compliant with ISO 27001 A.5.15, SOC 2 CC6.1, and NIST PR.AA-05.',
    guidedInstructions: [
      'Select all applicable framework requirements supported by IAM Least Privilege + MFA.',
      'Set whether Control Implementation, Verified Evidence, and Passing Control Test are complete.',
      'Evaluate why a mapped control with REJECTED evidence must be marked PARTIALLY_COMPLIANT or NON_COMPLIANT.',
    ],
    defaultInputs: {
      selectedRequirements: ['ISO27001:A.5.15', 'NISTCSF:PR.AA-05', 'SOC2:CC6.1', 'CISV8:CIS-5'],
      controlImplemented: true,
      evidenceVerified: false,
      controlTestPassed: false,
      claimedComplianceStatus: 'PARTIALLY_COMPLIANT',
    },
    expectedOutcomeSummary: 'Accurately cross-maps >= 3 frameworks and correctly denies COMPLIANT status when evidence & testing are missing.',
  },
  {
    id: 'sim-itsm-grc',
    number: 5,
    title: 'ITSM / SOC-to-GRC Integration Simulator',
    category: 'Operational GRC Integration',
    durationMinutes: 15,
    objective: 'Trace an active SOC P1 incident (AWS IAM Compromise) through Jira ITSM into GRC Risk, Control, Evidence, Audit, and Board Notification.',
    scenario: 'Sumo Logic triggered SL-90012 (AttachUserPolicy AdministratorAccess) -> INC-2026-101 -> Jira SOC-4102. Sequence the mandatory GRC governance actions.',
    guidedInstructions: [
      'Select the affected Enterprise Risk (RSK-001) and Control (CTL-001).',
      'Enable automatic Evidence Attachment, Jira Remediation Sync, and Management Escalation.',
      'Run the workflow simulation to validate closed-loop SOC -> ITSM -> GRC traceability.',
    ],
    defaultInputs: {
      incidentCode: 'INC-2026-101',
      mappedRiskCode: 'RSK-001',
      mappedControlCode: 'CTL-001',
      attachForensicEvidence: true,
      createJiraRemediation: true,
      notifyRiskOwnerAndCiso: true,
    },
    expectedOutcomeSummary: 'All 6 closed-loop linkages verified: Incident -> Risk -> Control -> Evidence -> Jira Issue -> Management Notification.',
  },
  {
    id: 'sim-vendor-risk',
    number: 6,
    title: 'Vendor Risk Assessment Simulator',
    category: 'Third-Party Risk Management',
    durationMinutes: 15,
    objective: 'Score a third-party SaaS data processor (Snowflake Ledger Analytics) with Restricted PII access and an expired SOC 2 Type II report.',
    scenario: 'Snowflake processes Restricted merchant financial data for Core Payments. Its SOC 2 report expired 15 days ago and BCP failover docs are missing.',
    guidedInstructions: [
      'Set Data Sensitivity (1–5) and Operational Criticality (1–5) to derive Inherent Vendor Risk.',
      'Toggle reviewed assurance artifacts (SOC 2 valid?, ISO 27001?, Pentest?, BCP?, Signed DPA?).',
      'Select Approval Decision (APPROVED / CONDITIONAL / RESTRICTED) matching residual risk.',
    ],
    defaultInputs: {
      vendorName: 'Snowflake Ledger Analytics',
      dataSensitivity: 5,
      operationalCriticality: 4,
      validSoc2: false,
      validIso27001: true,
      pentestReviewed: true,
      bcpReviewed: false,
      signedDpa: true,
      approvalDecision: 'CONDITIONAL',
    },
    expectedOutcomeSummary: 'Inherent = 20, missing valid SOC 2 & BCP keeps Residual >= 12 -> CONDITIONAL or RESTRICTED approval with remediation due before renewal.',
  },
  {
    id: 'sim-internal-audit',
    number: 7,
    title: 'Internal Audit Lifecycle Simulator',
    category: 'Audit Management (Line 3)',
    durationMinutes: 15,
    objective: 'Execute a risk-based ISO 27001 internal audit from scope & sampling through finding issuance, management response, and closure validation.',
    scenario: 'As Internal Auditor (3rd Line), you cannot design or operate controls you audit. Test 15 privileged accounts, document 3 exceptions, and verify closure rules.',
    guidedInstructions: [
      'Confirm Auditor Independence (Line 3 does NOT own/operate Line 1 controls).',
      'Choose Risk-Based Sampling (focus on Critical assets & recent P1 incidents).',
      'Log Finding Severity (CRITICAL for 3/15 static admin keys), require Management Response + Remediation Validation before closure.',
    ],
    defaultInputs: {
      auditorOwnsControl: false,
      samplingApproach: 'RISK_BASED',
      findingSeverity: 'CRITICAL',
      requireManagementResponse: true,
      requireIndependentRetestBeforeClose: true,
    },
    expectedOutcomeSummary: 'Enforces Line-3 independence, risk-based sampling, CRITICAL severity rating, and independent validation prior to audit closure.',
  },
  {
    id: 'sim-kri-maturity',
    number: 8,
    title: 'KRI & GRC Maturity Assessment Simulator',
    category: 'Executive Reporting & Maturity',
    durationMinutes: 15,
    objective: 'Configure leading Key Risk Indicator (KRI) thresholds and score Meridian FinTech across all 6 CMMI GRC maturity domains (1–5).',
    scenario: 'The Board Risk Committee wants early-warning KRIs (not just lagging breach counts) and an honest GRC maturity baseline to fund next year’s roadmap.',
    guidedInstructions: [
      'Distinguish Leading KRIs (e.g., % overdue Critical CVEs, expired vendor certs) from Lagging KPIs.',
      'Set Green / Amber / Red KRI thresholds for Critical Overdue CVEs.',
      'Score maturity (1=Ad-hoc to 5=Optimized) across Governance, Risk, Compliance, Controls, Vendors, and BCM/Privacy.',
    ],
    defaultInputs: {
      kriTypeSelected: 'LEADING',
      greenThreshold: 0,
      amberThreshold: 1,
      redThreshold: 3,
      maturityScores: {
        governance: 4,
        risk: 3,
        compliance: 3,
        controls: 3,
        vendors: 2,
        bcmPrivacy: 3,
      },
    },
    expectedOutcomeSummary: 'Valid monotonic KRI thresholds (Green < Amber < Red), leading indicator focus, and actionable maturity gap roadmap.',
  },
];

export async function runGrcSimulator(simulatorId: string, inputs: Record<string, any>, userId: string) {
  const sim = GRC_SIMULATORS.find((s) => s.id === simulatorId);
  if (!sim) throw new Error(`Unknown GRC simulator: ${simulatorId}`);

  let score = 0;
  let passed = false;
  let outputs: Record<string, unknown> = {};
  const checks: Array<{ label: string; ok: boolean; note: string }> = [];

  if (simulatorId === 'sim-risk-assessment') {
    const calc = calculateRiskScores(inputs.likelihood ?? 4, inputs.impact ?? 5, inputs.controlEffectivenessPct ?? 40, 10);
    const strat = String(inputs.treatmentStrategy || '').toUpperCase();
    const hasOwner = String(inputs.riskOwner || '').trim().length >= 3;
    const goodScoring = calc.inherentScore >= 15;
    const goodTreatment = calc.outsideAppetite ? ['MITIGATE', 'AVOID', 'TRANSFER'].includes(strat) : true;

    checks.push({ label: 'Realistic Inherent Risk (>= 15 for Production DB IAM Exposure)', ok: goodScoring, note: `Calculated inherent = ${calc.inherentScore} (${calc.inherentBand})` });
    checks.push({ label: 'Residual Risk & Appetite Comparison Calculated', ok: calc.residualScore < calc.inherentScore, note: `Residual = ${calc.residualScore} (${calc.residualBand}) vs Appetite <= ${calc.appetiteThreshold}` });
    checks.push({ label: 'Appetite-Aligned Risk Treatment Selected', ok: goodTreatment, note: calc.outsideAppetite && strat === 'ACCEPT' ? 'Cannot passively ACCEPT a risk above appetite without Board escalation.' : `Strategy ${strat} aligns with residual exposure.` });
    checks.push({ label: 'Accountable Risk Owner Assigned', ok: hasOwner, note: hasOwner ? `Owner: ${inputs.riskOwner}` : 'Assign a named executive/business risk owner.' });

    score = Math.round((checks.filter((c) => c.ok).length / checks.length) * 100);
    passed = score >= 75;
    outputs = { calculation: calc, checks };
  } else if (simulatorId === 'sim-heatmap-treatment') {
    const catalog: Record<string, { risk: string; cost: number; before: number; after: number }> = {
      'oidc-iam-90k': { risk: 'RSK-001 (IAM Keys)', cost: 90000, before: 16, after: 6 },
      's3-scp-35k': { risk: 'RSK-002 (S3 Drift)', cost: 35000, before: 12, after: 4 },
      'api-jwt-patch-55k': { risk: 'RSK-003 (API CVE)', cost: 55000, before: 16, after: 6 },
      'netskope-dlp-block-60k': { risk: 'RSK-005 (Shadow IT)', cost: 60000, before: 12, after: 6 },
      'cosmetic-siem-theme-80k': { risk: 'Low-Priority UI', cost: 80000, before: 4, after: 3 },
    };
    const chosen: string[] = Array.isArray(inputs.selectedTreatments) ? inputs.selectedTreatments : [];
    const totalCost = chosen.reduce((s, id) => s + (catalog[id]?.cost || 0), 0);
    const budgetOk = totalCost <= 250000 && totalCost > 0;
    const criticalsFixed = chosen.includes('oidc-iam-90k') && chosen.includes('api-jwt-patch-55k');
    const risksReducedCount = chosen.filter((id) => catalog[id] && catalog[id].after <= 10 && catalog[id].before > 10).length;

    checks.push({ label: 'Within $250,000 Quarterly Budget', ok: budgetOk, note: `Total selected cost: $${totalCost.toLocaleString()}` });
    checks.push({ label: 'Both CRITICAL Risks (RSK-001 & RSK-003) Treated', ok: criticalsFixed, note: criticalsFixed ? 'Both score-16 critical risks reduced to 6.' : 'Always prioritize CRITICAL risks above appetite first.' });
    checks.push({ label: 'At Least 3 Above-Appetite Risks Brought Inside Appetite (<= 10)', ok: risksReducedCount >= 3, note: `${risksReducedCount}/4 high/critical risks brought inside appetite.` });

    score = Math.round((checks.filter((c) => c.ok).length / checks.length) * 100);
    passed = score >= 75;
    outputs = { totalCost, budgetRemaining: 250000 - totalCost, risksReducedCount, checks };
  } else if (simulatorId === 'sim-control-design') {
    const sample = Math.max(1, Number(inputs.sampleSize || 12));
    const exc = Math.max(0, Number(inputs.exceptionsFound ?? 2));
    const failureRatePct = Math.round((exc / sample) * 1000) / 10;
    const correctEvidenceRule = inputs.evidenceAloneProvesEffective === false;
    const correctConclusion = exc > 0 ? ['PARTIALLY_EFFECTIVE', 'INEFFECTIVE'].includes(String(inputs.proposedConclusion)) : String(inputs.proposedConclusion) === 'EFFECTIVE';
    const strongDesign = String(inputs.controlType) === 'PREVENTIVE' && String(inputs.automationLevel) === 'AUTOMATED';

    checks.push({ label: 'Recognizes Evidence Upload Alone Does Not Prove Effectiveness', ok: correctEvidenceRule, note: correctEvidenceRule ? 'Correct — testing operating effectiveness is mandatory.' : 'False assurance trap: a PDF policy never proves runtime effectiveness.' });
    checks.push({ label: 'Accurate Testing Conclusion Based on Sample Exceptions', ok: correctConclusion, note: `Failure rate ${failureRatePct}% (${exc}/${sample}) -> conclusion: ${inputs.proposedConclusion}` });
    checks.push({ label: 'Automated Preventive Guardrail Preferred for Cloud S3', ok: strongDesign, note: strongDesign ? 'Automated preventive SCP stops misconfiguration before exposure.' : 'Prefer Automated + Preventive for cloud storage guardrails.' });

    score = Math.round((checks.filter((c) => c.ok).length / checks.length) * 100);
    passed = score >= 67;
    outputs = { sample, exceptionsFound: exc, failureRatePct, checks };
  } else if (simulatorId === 'sim-compliance-mapping') {
    const reqs: string[] = Array.isArray(inputs.selectedRequirements) ? inputs.selectedRequirements : [];
    const mappedMulti = reqs.length >= 3;
    const shouldBeCompliant = Boolean(inputs.controlImplemented) && Boolean(inputs.evidenceVerified) && Boolean(inputs.controlTestPassed);
    const claimed = String(inputs.claimedComplianceStatus || '');
    const honestCompliance = shouldBeCompliant ? claimed === 'COMPLIANT' : claimed !== 'COMPLIANT';

    checks.push({ label: 'Cross-Maps Single Control Across >= 3 Frameworks', ok: mappedMulti, note: `Mapped ${reqs.length} framework requirements (test once, satisfy many).` });
    checks.push({ label: 'Refuses Auto-Compliance Without Verified Evidence & Passing Test', ok: honestCompliance, note: shouldBeCompliant ? 'All 3 pillars met -> COMPLIANT valid.' : `Claimed ${claimed}; correctly avoids false COMPLIANT claim.` });

    score = Math.round((checks.filter((c) => c.ok).length / checks.length) * 100);
    passed = score === 100;
    outputs = { mappedCount: reqs.length, expectedStatus: shouldBeCompliant ? 'COMPLIANT' : 'PARTIALLY_COMPLIANT / NON_COMPLIANT', checks };
  } else if (simulatorId === 'sim-itsm-grc') {
    const c1 = String(inputs.mappedRiskCode) === 'RSK-001';
    const c2 = String(inputs.mappedControlCode) === 'CTL-001';
    const c3 = Boolean(inputs.attachForensicEvidence) && Boolean(inputs.createJiraRemediation) && Boolean(inputs.notifyRiskOwnerAndCiso);
    checks.push({ label: 'Correct Enterprise Risk Linked (RSK-001)', ok: c1, note: `Selected ${inputs.mappedRiskCode}` });
    checks.push({ label: 'Correct IAM Control Flagged for Retest (CTL-001)', ok: c2, note: `Selected ${inputs.mappedControlCode}` });
    checks.push({ label: 'Full Closed-Loop Evidence + Jira + Management Escalation Enabled', ok: c3, note: c3 ? 'Closed-loop SOC -> ITSM -> GRC chain complete.' : 'Enable evidence, Jira tracking, and CISO escalation.' });
    score = Math.round((checks.filter((c) => c.ok).length / checks.length) * 100);
    passed = score === 100;
    outputs = { checks };
  } else if (simulatorId === 'sim-vendor-risk') {
    const inherent = Math.max(1, Math.min(25, Number(inputs.dataSensitivity || 5) * Number(inputs.operationalCriticality || 4)));
    let assuranceCredit = 0;
    if (inputs.validSoc2) assuranceCredit += 25;
    if (inputs.validIso27001) assuranceCredit += 15;
    if (inputs.pentestReviewed) assuranceCredit += 15;
    if (inputs.bcpReviewed) assuranceCredit += 15;
    if (inputs.signedDpa) assuranceCredit += 15;
    const residual = Math.max(1, Math.round(inherent * (1 - (assuranceCredit / 100) * 0.72)));
    const decision = String(inputs.approvalDecision || '');
    const goodDecision = residual > 10 ? ['CONDITIONAL', 'RESTRICTED'].includes(decision) : decision === 'APPROVED';

    checks.push({ label: 'Inherent Vendor Risk Reflects Restricted Financial PII', ok: inherent >= 16, note: `Inherent vendor risk = ${inherent}/25` });
    checks.push({ label: 'Residual Risk Incorporates Assurance Evidence Weighting', ok: true, note: `Assurance credit = ${assuranceCredit}% -> Residual = ${residual}/25` });
    checks.push({ label: 'Approval Decision Matches Residual Vendor Risk', ok: goodDecision, note: goodDecision ? `${decision} accurately reflects residual score ${residual}.` : `Residual score ${residual} > 10 should be CONDITIONAL or RESTRICTED, not unconditionally APPROVED.` });

    score = Math.round((checks.filter((c) => c.ok).length / checks.length) * 100);
    passed = score >= 67;
    outputs = { inherent, assuranceCredit, residual, checks };
  } else if (simulatorId === 'sim-internal-audit') {
    const c1 = inputs.auditorOwnsControl === false;
    const c2 = String(inputs.samplingApproach) === 'RISK_BASED';
    const c3 = String(inputs.findingSeverity) === 'CRITICAL' && Boolean(inputs.requireManagementResponse) && Boolean(inputs.requireIndependentRetestBeforeClose);
    checks.push({ label: 'Preserves 3rd-Line Auditor Independence', ok: c1, note: c1 ? 'Correct — Internal Audit never owns Line 1 controls.' : 'Conflict of interest: auditors cannot audit controls they operate.' });
    checks.push({ label: 'Applies Risk-Based Audit Sampling', ok: c2, note: `Sampling method: ${inputs.samplingApproach}` });
    checks.push({ label: 'Issues CRITICAL Finding Requiring Management Response & Independent Validation', ok: c3, note: c3 ? 'Full audit lifecycle enforced before closure.' : 'Require CRITICAL severity, management response, and retest validation.' });
    score = Math.round((checks.filter((c) => c.ok).length / checks.length) * 100);
    passed = score === 100;
    outputs = { checks };
  } else {
    // sim-kri-maturity
    const g = Number(inputs.greenThreshold ?? 0);
    const a = Number(inputs.amberThreshold ?? 1);
    const r = Number(inputs.redThreshold ?? 3);
    const validThresholds = g < a && a < r;
    const isLeading = String(inputs.kriTypeSelected) === 'LEADING';
    const mScores = Object.values(inputs.maturityScores || { governance: 4, risk: 3, compliance: 3, controls: 3, vendors: 2, bcmPrivacy: 3 }).map(Number);
    const avgMaturity = Math.round((mScores.reduce((s, v) => s + v, 0) / Math.max(1, mScores.length)) * 10) / 10;

    checks.push({ label: 'Uses Leading Early-Warning KRI Indicator', ok: isLeading, note: isLeading ? 'Leading KRIs warn management before a breach occurs.' : 'Lagging metrics only count damage after the incident.' });
    checks.push({ label: 'Monotonic Escalation Thresholds (Green < Amber < Red)', ok: validThresholds, note: `Green <= ${g}, Amber <= ${a}, Red >= ${r}` });
    checks.push({ label: 'Complete 6-Domain CMMI Maturity Baseline Scored', ok: mScores.length === 6 && avgMaturity >= 1 && avgMaturity <= 5, note: `Overall GRC Maturity = ${avgMaturity} / 5.0` });

    score = Math.round((checks.filter((c) => c.ok).length / checks.length) * 100);
    passed = score >= 67;
    outputs = { avgMaturity, thresholds: { green: g, amber: a, red: r }, checks };
  }

  const feedback = passed
    ? `Passed (${score}%): ${sim.expectedOutcomeSummary}`
    : `Needs Review (${score}%): Review the failed GRC decision criteria below and re-run.`;

  const db = getDb();
  const runId = `simrun-${uuidv4().slice(0, 8)}`;
  await db.query(
    `INSERT INTO grc_simulator_runs (id, user_id, simulator_id, score, passed, input_json, output_json, feedback, completed_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [runId, userId, simulatorId, score, passed ? 1 : 0, JSON.stringify(inputs), JSON.stringify(outputs), feedback, new Date().toISOString()]
  );

  return { runId, simulatorId, title: sim.title, score, passed, outputs, checks, feedback };
}
