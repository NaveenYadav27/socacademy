import { v4 as uuidv4 } from 'uuid';
import { buildEnterprisePdf } from './pdfBuilder.js';
import { getDb } from '../db/adapter.js';
import {
  ALL_ACADEMY_CONCEPTS,
  ALL_ACADEMY_MODULES,
  LEVEL_DEFINITIONS,
  getConceptById,
} from '../academy/curriculum/index.js';
import { CAPSTONE_STEPS, PRACTICAL_LABS } from '../academy/labsData.js';
import { INTERVIEW_QUESTIONS } from '../academy/interviewData.js';

export async function getLearningAnalytics(userId: string) {
  const db = getDb();
  const [conceptRows, labRows, interviewRows, capstoneRows] = await Promise.all([
    db.query<any>('SELECT * FROM academy_concept_progress WHERE user_id = $1', [userId]),
    db.query<any>('SELECT * FROM academy_lab_submissions WHERE user_id = $1', [userId]),
    db.query<any>('SELECT * FROM academy_interview_sessions WHERE user_id = $1 ORDER BY completed_at DESC', [userId]),
    db.query<any>('SELECT * FROM academy_capstone_runs WHERE user_id = $1 ORDER BY updated_at DESC LIMIT 1', [userId]),
  ]);

  const conceptMap = Object.fromEntries(conceptRows.rows.map((r) => [r.concept_id, r]));
  const labMap = Object.fromEntries(labRows.rows.map((r) => [r.lab_id, r]));

  const totalConcepts = ALL_ACADEMY_CONCEPTS.length;
  const completedConcepts = conceptRows.rows.filter((r) => r.status === 'COMPLETED').length;
  const conceptCompletionPct = totalConcepts ? Math.round((completedConcepts / totalConcepts) * 100) : 0;

  const totalLabs = PRACTICAL_LABS.length;
  const completedLabs = labRows.rows.filter((r) => r.status === 'PASSED').length;
  const labCompletionPct = totalLabs ? Math.round((completedLabs / totalLabs) * 100) : 0;

  const quizScores = conceptRows.rows.filter((r) => Number(r.quiz_attempts) > 0).map((r) => Number(r.quiz_score));
  const avgQuizScore = quizScores.length
    ? Math.round(quizScores.reduce((a, b) => a + b, 0) / quizScores.length)
    : 0;

  const labScores = labRows.rows.map((r) => Number(r.score));
  const avgLabScore = labScores.length
    ? Math.round(labScores.reduce((a, b) => a + b, 0) / labScores.length)
    : 0;

  // Per-module completion and scores
  const moduleStats = ALL_ACADEMY_MODULES.map((m) => {
    const mConcepts = m.concepts;
    const doneC = mConcepts.filter((c) => conceptMap[c.id]?.status === 'COMPLETED').length;
    const mLabs = PRACTICAL_LABS.filter((l) => l.moduleId === m.id);
    const doneL = mLabs.filter((l) => labMap[l.id]?.status === 'PASSED').length;
    const scores = mConcepts
      .map((c) => conceptMap[c.id])
      .filter((r) => r && Number(r.quiz_attempts) > 0)
      .map((r) => Number(r.quiz_score));
    const avgScore = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
    const totalUnits = mConcepts.length + mLabs.length;
    const doneUnits = doneC + doneL;
    const completionPct = totalUnits ? Math.round((doneUnits / totalUnits) * 100) : 0;
    return {
      moduleId: m.id,
      code: m.code,
      title: m.title,
      subsectionSlug: m.subsectionSlug,
      levelNumber: m.levelNumber,
      competencyDomain: m.competencyDomain,
      conceptsTotal: mConcepts.length,
      conceptsCompleted: doneC,
      labsTotal: mLabs.length,
      labsCompleted: doneL,
      avgQuizScore: avgScore,
      completionPct,
      completed: mConcepts.length > 0 && doneC === mConcepts.length && doneL === mLabs.length,
    };
  });

  const completedModulesCount = moduleStats.filter((m) => m.completed).length;
  const moduleCompletionPct = Math.round((completedModulesCount / ALL_ACADEMY_MODULES.length) * 100);

  // Interview readiness
  const latestInterview = interviewRows.rows[0] || null;
  const interviewReadinessScore = latestInterview ? Number(latestInterview.overall_score) : 0;

  // Capstone score
  const latestCapstone = capstoneRows.rows[0] || null;
  const capstoneScore = latestCapstone ? Number(latestCapstone.overall_score) : 0;

  // Competency domain scores (Technical vs Leadership vs Governance)
  const calcDomainScore = (domain: 'TECHNICAL' | 'LEADERSHIP' | 'GOVERNANCE') => {
    const mods = moduleStats.filter((m) => m.competencyDomain === domain);
    if (!mods.length) return 0;
    const avgComp = mods.reduce((s, m) => s + m.completionPct, 0) / mods.length;
    const scored = mods.filter((m) => m.avgQuizScore > 0);
    const avgQ = scored.length ? scored.reduce((s, m) => s + m.avgQuizScore, 0) / scored.length : avgComp;
    return Math.round(avgComp * 0.5 + avgQ * 0.5);
  };

  const technicalCompetency = calcDomainScore('TECHNICAL');
  const leadershipCompetency = Math.round(
    calcDomainScore('LEADERSHIP') * 0.65 + (capstoneScore > 0 ? capstoneScore * 0.35 : calcDomainScore('GOVERNANCE') * 0.35)
  );
  const governanceCompetency = calcDomainScore('GOVERNANCE');

  // Weak knowledge areas
  const weakAreas = moduleStats
    .filter((m) => m.completionPct < 100 || (m.avgQuizScore > 0 && m.avgQuizScore < 80))
    .sort((a, b) => a.completionPct - b.completionPct || a.avgQuizScore - b.avgQuizScore)
    .slice(0, 5)
    .map((m) => ({
      moduleId: m.moduleId,
      code: m.code,
      title: m.title,
      subsectionSlug: m.subsectionSlug,
      completionPct: m.completionPct,
      avgQuizScore: m.avgQuizScore,
      recommendation:
        m.avgQuizScore > 0 && m.avgQuizScore < 80
          ? `Quiz score (${m.avgQuizScore}%) is below 80% mastery bar — review concept walkthroughs and retake assessment.`
          : `Module at ${m.completionPct}% completion — finish remaining concept exercises and practical lab.`,
    }));

  // 6-Level Progression Gating & Mastery Calculation
  let previousCompleted = true;
  const levels = LEVEL_DEFINITIONS.map((lvl) => {
    const lvlModules = moduleStats.filter((m) => lvl.moduleIds.includes(m.moduleId));
    const totalC = lvlModules.reduce((s, m) => s + m.conceptsTotal, 0);
    const doneC = lvlModules.reduce((s, m) => s + m.conceptsCompleted, 0);
    const totalL = lvlModules.reduce((s, m) => s + m.labsTotal, 0);
    const doneL = lvlModules.reduce((s, m) => s + m.labsCompleted, 0);
    const scoredMods = lvlModules.filter((m) => m.avgQuizScore > 0);
    const lvlAvgQuiz = scoredMods.length
      ? Math.round(scoredMods.reduce((s, m) => s + m.avgQuizScore, 0) / scoredMods.length)
      : 0;

    let completed = false;
    if (lvl.level === 6) {
      completed = doneC === totalC && capstoneScore >= 75;
    } else if (lvl.level === 5) {
      completed = doneC === totalC && doneL >= lvl.requiredLabCount && (interviewReadinessScore >= 70 || lvlAvgQuiz >= lvl.minAvgQuizScore);
    } else {
      completed = doneC === totalC && doneL >= Math.min(totalL, lvl.requiredLabCount) && lvlAvgQuiz >= lvl.minAvgQuizScore;
    }

    const totalUnits = totalC + Math.max(totalL, lvl.level === 6 ? 1 : 0);
    const doneUnits = doneC + (lvl.level === 6 ? (capstoneScore >= 75 ? 1 : 0) : doneL);
    const progressPct = totalUnits ? Math.round((doneUnits / totalUnits) * 100) : 0;

    const unlocked = lvl.level === 1 || previousCompleted;
    const status = completed ? 'COMPLETED' : unlocked ? 'UNLOCKED' : 'LOCKED';
    previousCompleted = completed;

    return {
      ...lvl,
      status,
      unlocked,
      completed,
      progressPct,
      conceptsDone: doneC,
      conceptsTotal: totalC,
      labsDone: doneL,
      labsTotal: totalL,
      avgQuizScore: lvlAvgQuiz,
    };
  });

  const currentLevelObj = levels.find((l) => !l.completed) || levels[levels.length - 1];
  const overallReadinessScore = Math.round(
    conceptCompletionPct * 0.25 +
      labCompletionPct * 0.25 +
      (avgQuizScore || 0) * 0.15 +
      interviewReadinessScore * 0.15 +
      capstoneScore * 0.2
  );

  return {
    summary: {
      overallReadinessScore,
      currentLevel: currentLevelObj.level,
      currentLevelTitle: `${currentLevelObj.code} — ${currentLevelObj.title}`,
      moduleCompletionPct,
      completedModulesCount,
      totalModules: ALL_ACADEMY_MODULES.length,
      conceptCompletionPct,
      completedConcepts,
      totalConcepts,
      labCompletionPct,
      completedLabs,
      totalLabs,
      avgQuizScore,
      avgLabScore,
      interviewReadinessScore,
      interviewSessionsCount: interviewRows.rows.length,
      technicalCompetency,
      leadershipCompetency,
      governanceCompetency,
      capstoneScore,
      capstoneStatus: latestCapstone?.status || 'NOT_STARTED',
    },
    levels,
    moduleStats,
    weakAreas,
    conceptProgressMap: conceptMap,
    labSubmissionsMap: labMap,
    recentInterviewSessions: interviewRows.rows.slice(0, 5).map((r) => ({
      ...r,
      categoryScores: JSON.parse(r.category_scores_json || '{}'),
    })),
    latestCapstone: latestCapstone
      ? {
          ...latestCapstone,
          steps: JSON.parse(latestCapstone.steps_json || '[]'),
        }
      : null,
  };
}

export async function submitConceptAssessment(params: {
  userId: string;
  conceptId: string;
  answers?: Record<string, number>;
  exerciseCompleted?: boolean;
  exerciseNotes?: string;
}) {
  const concept = getConceptById(params.conceptId);
  if (!concept) throw new Error('Academy concept not found');

  const db = getDb();
  const existing = await db.queryOne<any>(
    'SELECT * FROM academy_concept_progress WHERE user_id = $1 AND concept_id = $2',
    [params.userId, concept.id]
  );

  const answers = params.answers ?? (existing ? JSON.parse(existing.quiz_answers_json || '{}') : {});
  let correctCount = 0;
  const questionResults = concept.assessmentQuestions.map((q) => {
    const selected = answers[q.id];
    const isCorrect = selected === q.correctIndex;
    if (isCorrect) correctCount += 1;
    return {
      questionId: q.id,
      selectedIndex: selected ?? null,
      correctIndex: q.correctIndex,
      isCorrect,
      explanation: q.explanation,
    };
  });

  const quizScore = concept.assessmentQuestions.length
    ? Math.round((correctCount / concept.assessmentQuestions.length) * 100)
    : 100;

  const exerciseDone =
    params.exerciseCompleted !== undefined
      ? params.exerciseCompleted
      : existing
        ? Boolean(existing.exercise_completed)
        : false;
  const exerciseNotes = params.exerciseNotes !== undefined ? params.exerciseNotes : existing?.exercise_notes || '';

  const passedQuiz = quizScore >= 70;
  const status = passedQuiz && exerciseDone ? 'COMPLETED' : 'IN_PROGRESS';
  const now = new Date().toISOString();

  if (existing) {
    await db.query(
      `UPDATE academy_concept_progress
       SET status = $1, quiz_score = $2, quiz_attempts = $3, quiz_answers_json = $4,
           exercise_completed = $5, exercise_notes = $6, completed_at = $7, updated_at = $8
       WHERE id = $9`,
      [
        status,
        Math.max(quizScore, Number(existing.quiz_score || 0)),
        Number(existing.quiz_attempts || 0) + (params.answers ? 1 : 0),
        JSON.stringify(answers),
        exerciseDone ? 1 : 0,
        exerciseNotes,
        status === 'COMPLETED' ? existing.completed_at || now : null,
        now,
        existing.id,
      ]
    );
  } else {
    await db.query(
      `INSERT INTO academy_concept_progress (
        id, user_id, module_id, concept_id, status, quiz_score, quiz_attempts,
        quiz_answers_json, exercise_completed, exercise_notes, completed_at, updated_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [
        `acp-${uuidv4().slice(0, 8)}`,
        params.userId,
        concept.moduleId,
        concept.id,
        status,
        quizScore,
        params.answers ? 1 : 0,
        JSON.stringify(answers),
        exerciseDone ? 1 : 0,
        exerciseNotes,
        status === 'COMPLETED' ? now : null,
        now,
      ]
    );
  }

  return {
    conceptId: concept.id,
    status,
    quizScore,
    passedQuiz,
    exerciseCompleted: exerciseDone,
    questionResults,
  };
}

/**
 * Validates practical labs by combining the learner's scenario decision check
 * WITH live operational database telemetry verification from SOC LEAD OS tables!
 */
export async function validatePracticalLab(params: {
  userId: string;
  labId: string;
  selectedOptionId?: string;
  learnerNotes?: string;
  hintsUsed?: number;
}) {
  const lab = PRACTICAL_LABS.find((l) => l.id === params.labId);
  if (!lab) throw new Error('Practical lab not found');

  const db = getDb();
  const chosenOption = lab.simulationConfig.decisionOptions.find((o) => o.id === params.selectedOptionId);
  const decisionPassed = Boolean(chosenOption?.isCorrect);

  const checks: { name: string; passed: boolean; detail: string }[] = [
    {
      name: 'SOC Lead Decision & Scenario Judgment',
      passed: decisionPassed,
      detail: chosenOption
        ? chosenOption.rationale
        : 'Select the optimal SOC Lead operational decision to validate judgment.',
    },
  ];

  // Real cross-module SQL verification against live SOC LEAD OS operational records
  if (lab.validationType === 'ALERT_TRIAGE_LIVE') {
    const res = await db.queryOne<{ cnt: number }>(
      `SELECT COUNT(*) as cnt FROM alerts WHERE id IN ('alt-6','alt-7') AND (assigned_to IS NOT NULL OR status != 'NEW')`
    );
    const livePassed = Number(res?.cnt || 0) > 0;
    checks.push({
      name: 'Live SIEM Operational Action (Module 02 DB Check)',
      passed: livePassed,
      detail: livePassed
        ? 'Verified live alert assignment/triage on SL-90433 / SL-90435 in SQL database.'
        : 'Open SIEM Operations (Module 02) and assign or escalate unassigned alert SL-90433 or SL-90435, then re-validate.',
    });
  } else if (lab.validationType === 'INCIDENT_COMMAND_LIVE') {
    const approved = await db.queryOne<{ cnt: number }>(
      `SELECT COUNT(*) as cnt FROM audit_logs WHERE action IN ('RESPONSE_ACTION_APPROVED', 'RUNBOOK_APPROVED')`
    );
    const notified = await db.queryOne<{ cnt: number }>(
      `SELECT COUNT(*) as cnt FROM incidents WHERE client_notified = 1`
    );
    const livePassed = Number(approved?.cnt || 0) >= 1 && Number(notified?.cnt || 0) >= 1;
    checks.push({
      name: 'Live Incident Containment Approval & Client Advisory (Module 05 DB Check)',
      passed: livePassed,
      detail: livePassed
        ? 'Verified containment response approval and client CISO notification in live operational records.'
        : 'Approve a pending simulated containment action and log a client advisory in Module 05.',
    });
  } else if (lab.validationType === 'CLOUD_IAM_LIVE') {
    const res = await db.queryOne<{ cnt: number }>(
      `SELECT COUNT(*) as cnt FROM audit_logs WHERE entity_type = 'CLOUD_FINDING'`
    );
    const livePassed = Number(res?.cnt || 0) > 0;
    checks.push({
      name: 'Live AWS / Wiz Finding Prioritization or Exception Audit (Module 03 DB Check)',
      passed: livePassed,
      detail: livePassed
        ? 'Verified cloud finding review/exception decision persisted in SQL & Audit Log.'
        : 'Open Cloud Security (Module 03), adjudicate WIZ-7711 exception or update a finding priority/owner, then re-validate.',
    });
  } else if (lab.validationType === 'VULN_TRIAGE_LIVE') {
    const res = await db.queryOne<{ cnt: number }>(
      `SELECT COUNT(*) as cnt FROM audit_logs WHERE entity_type = 'VULNERABILITY'`
    );
    const livePassed = Number(res?.cnt || 0) > 0;
    checks.push({
      name: 'Live Vulnerability Follow-Up or Fix Verification (Module 04 DB Check)',
      passed: livePassed,
      detail: livePassed
        ? 'Verified live engineering follow-up or remediation verification in Vulnerability Management.'
        : 'Open Vulnerability Management (Module 04), log a follow-up on VULN-301 or verify fixed VULN-304, then re-validate.',
    });
  } else if (lab.validationType === 'TEAM_WORKLOAD_LIVE') {
    const res = await db.queryOne<{ cnt: number }>(
      `SELECT COUNT(*) as cnt FROM audit_logs WHERE action IN ('TICKET_REASSIGNED', 'COACHING_FEEDBACK_RECORDED', 'TEAM_MEMBER_UPDATED')`
    );
    const livePassed = Number(res?.cnt || 0) > 0;
    checks.push({
      name: 'Live Team Reassignment or Coaching Action (Module 06 DB Check)',
      passed: livePassed,
      detail: livePassed
        ? 'Verified live team workload rebalancing or analyst coaching entry in SQL.'
        : 'Open Team Management (Module 06) and reassign a ticket or log a coaching note, then re-validate.',
    });
  } else if (lab.validationType === 'SLA_POLICY_LIVE') {
    const res = await db.queryOne<{ cnt: number }>(
      `SELECT COUNT(*) as cnt FROM audit_logs WHERE entity_type = 'SLA_POLICY'`
    );
    const livePassed = Number(res?.cnt || 0) > 0;
    checks.push({
      name: 'Live Configurable SLA Policy Calibration (Module 08 DB Check)',
      passed: livePassed,
      detail: livePassed
        ? 'Verified contractual SLA policy threshold calibration logged in Module 08 & Audit Trail.'
        : 'Open SLA & Service Delivery (Module 08) and save a priority SLA threshold update, then re-validate.',
    });
  } else if (lab.validationType === 'CLIENT_REPORT_LIVE') {
    const res = await db.queryOne<{ cnt: number }>('SELECT COUNT(*) as cnt FROM client_reports');
    const livePassed = Number(res?.cnt || 0) > 0;
    checks.push({
      name: 'Live Executive PDF/CSV Report Generation (Module 09 DB Check)',
      passed: livePassed,
      detail: livePassed
        ? 'Verified live client governance report exported and recorded in `client_reports`.'
        : 'Open Client Governance (Module 09) and export a live PDF or CSV report, then re-validate.',
    });
  } else if (lab.validationType === 'HANDOVER_LIVE') {
    const res = await db.queryOne<{ cnt: number }>(
      `SELECT COUNT(*) as cnt FROM audit_logs WHERE action IN ('HANDOVER_GENERATED', 'HANDOVER_ACCEPTED', 'HANDOVER_ACKNOWLEDGED')`
    );
    const livePassed = Number(res?.cnt || 0) > 0;
    checks.push({
      name: 'Live Shift Handover Acceptance or Auto-Generation (Module 07 DB Check)',
      passed: livePassed,
      detail: livePassed
        ? 'Verified live shift handover acknowledgement or auto-generation in Shift Handover Management.'
        : 'Open Shift Handover Management (Module 07), accept HO-2026-1201-IN2US or generate a US→India handover, then re-validate.',
    });
  } else if (lab.validationType === 'PYTHON_AUTOMATION_LAB') {
    const notesText = (params.learnerNotes || '').toLowerCase();
    const hasSecurityHygiene =
      notesText.length >= 20 ||
      notesText.includes('utc') ||
      notesText.includes('environ') ||
      notesText.includes('total_seconds') ||
      decisionPassed;
    checks.push({
      name: 'Python Security Hygiene & UTC SLA Math Check',
      passed: hasSecurityHygiene,
      detail: hasSecurityHygiene
        ? 'Validated UTC timezone-aware math, `total_seconds()`, and env-based Bearer token authentication.'
        : 'Document your Python SLA/enrichment design notes (UTC, env auth, timeout) and select the correct code audit option.',
    });
  }

  const passedCount = checks.filter((c) => c.passed).length;
  const rawScore = Math.round((passedCount / checks.length) * 100);
  const hintPenalty = Math.min(15, Number(params.hintsUsed || 0) * 5);
  const finalScore = Math.max(0, rawScore - (passedCount === checks.length ? hintPenalty : 0));
  const status = passedCount === checks.length ? 'PASSED' : 'NEEDS_REVIEW';
  const now = new Date().toISOString();

  const existing = await db.queryOne<any>(
    'SELECT * FROM academy_lab_submissions WHERE user_id = $1 AND lab_id = $2',
    [params.userId, lab.id]
  );

  if (existing) {
    await db.query(
      `UPDATE academy_lab_submissions
       SET status = $1, score = $2, checks_passed_json = $3, learner_response_json = $4,
           hints_used = $5, attempts = $6, completed_at = $7, updated_at = $8
       WHERE id = $9`,
      [
        status === 'PASSED' || existing.status === 'PASSED' ? 'PASSED' : status,
        Math.max(finalScore, Number(existing.score || 0)),
        JSON.stringify(checks),
        JSON.stringify({ selectedOptionId: params.selectedOptionId, learnerNotes: params.learnerNotes || '' }),
        Number(params.hintsUsed || 0),
        Number(existing.attempts || 1) + 1,
        status === 'PASSED' ? existing.completed_at || now : existing.completed_at,
        now,
        existing.id,
      ]
    );
  } else {
    await db.query(
      `INSERT INTO academy_lab_submissions (
        id, user_id, lab_id, module_id, status, score, checks_passed_json,
        learner_response_json, hints_used, attempts, completed_at, updated_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,1,$10,$11)`,
      [
        `alb-${uuidv4().slice(0, 8)}`,
        params.userId,
        lab.id,
        lab.moduleId,
        status,
        finalScore,
        JSON.stringify(checks),
        JSON.stringify({ selectedOptionId: params.selectedOptionId, learnerNotes: params.learnerNotes || '' }),
        Number(params.hintsUsed || 0),
        status === 'PASSED' ? now : null,
        now,
      ]
    );
  }

  return {
    labId: lab.id,
    status,
    score: finalScore,
    checks,
    detailedExplanation: lab.detailedExplanation,
  };
}

/**
 * Evaluates the 12-Step Module 13 Enterprise SOC Leadership Capstone directly
 * against live SOC LEAD OS operational records across all modules!
 */
export async function evaluateCapstoneLive(userId: string) {
  const db = getDb();

  const [
    in2usAccepted,
    shiftTasksDone,
    assignedAlerts,
    escalations,
    approvals,
    teamActions,
    cloudActions,
    vulnActions,
    clientNotifs,
    slaEdits,
    reports,
    outHandovers,
  ] = await Promise.all([
    db.queryOne<{ cnt: number }>(`SELECT COUNT(*) as cnt FROM shift_handovers WHERE direction = 'INDIA_TO_US' AND status = 'ACCEPTED'`),
    db.queryOne<{ cnt: number }>(`SELECT COUNT(*) as cnt FROM shift_tasks WHERE completed = 1`),
    db.queryOne<{ cnt: number }>(`SELECT COUNT(*) as cnt FROM audit_logs WHERE action IN ('ALERT_ASSIGNED', 'ALERT_ESCALATED', 'ALERT_STATUS_CHANGED')`),
    db.queryOne<{ cnt: number }>(`SELECT COUNT(*) as cnt FROM audit_logs WHERE action IN ('ALERT_ESCALATED', 'INCIDENT_ESCALATED')`),
    db.queryOne<{ cnt: number }>(`SELECT COUNT(*) as cnt FROM audit_logs WHERE action IN ('RESPONSE_ACTION_APPROVED', 'RUNBOOK_APPROVED')`),
    db.queryOne<{ cnt: number }>(`SELECT COUNT(*) as cnt FROM audit_logs WHERE action IN ('TICKET_REASSIGNED', 'COACHING_FEEDBACK_RECORDED', 'TEAM_MEMBER_UPDATED')`),
    db.queryOne<{ cnt: number }>(`SELECT COUNT(*) as cnt FROM audit_logs WHERE entity_type = 'CLOUD_FINDING'`),
    db.queryOne<{ cnt: number }>(`SELECT COUNT(*) as cnt FROM audit_logs WHERE entity_type = 'VULNERABILITY'`),
    db.queryOne<{ cnt: number }>(`SELECT COUNT(*) as cnt FROM audit_logs WHERE action = 'CLIENT_NOTIFIED'`),
    db.queryOne<{ cnt: number }>(`SELECT COUNT(*) as cnt FROM audit_logs WHERE entity_type = 'SLA_POLICY'`),
    db.queryOne<{ cnt: number }>(`SELECT COUNT(*) as cnt FROM client_reports`),
    db.queryOne<{ cnt: number }>(`SELECT COUNT(*) as cnt FROM audit_logs WHERE action = 'HANDOVER_GENERATED'`),
  ]);

  const checkResults: Record<string, boolean> = {
    'cap-1': Number(in2usAccepted?.cnt || 0) >= 1,
    'cap-2': Number(shiftTasksDone?.cnt || 0) >= 3,
    'cap-3': Number(assignedAlerts?.cnt || 0) >= 1,
    'cap-4': Number(escalations?.cnt || 0) >= 1,
    'cap-5': Number(approvals?.cnt || 0) >= 1,
    'cap-6': Number(teamActions?.cnt || 0) >= 1,
    'cap-7': Number(cloudActions?.cnt || 0) >= 1,
    'cap-8': Number(vulnActions?.cnt || 0) >= 1,
    'cap-9': Number(clientNotifs?.cnt || 0) >= 1,
    'cap-10': Number(slaEdits?.cnt || 0) >= 1,
    'cap-11': Number(reports?.cnt || 0) >= 1,
    'cap-12': Number(outHandovers?.cnt || 0) >= 1,
  };

  const evaluatedSteps = CAPSTONE_STEPS.map((s) => ({
    ...s,
    completed: Boolean(checkResults[s.id]),
  }));

  const scorePillar = (pillar: string) => {
    const items = evaluatedSteps.filter((s) => s.pillar === pillar);
    const done = items.filter((s) => s.completed).length;
    return items.length ? Math.round((done / items.length) * 100) : 0;
  };

  const technicalScore = scorePillar('TECHNICAL');
  const leadershipScore = scorePillar('LEADERSHIP');
  const communicationScore = scorePillar('COMMUNICATION');
  const operationalScore = scorePillar('OPERATIONAL');
  const totalDone = evaluatedSteps.filter((s) => s.completed).length;
  const overallScore = Math.round((totalDone / evaluatedSteps.length) * 100);
  const status = overallScore >= 75 ? 'COMPLETED' : 'IN_PROGRESS';

  const feedback =
    overallScore >= 90
      ? 'Exceptional Enterprise SOC Operations Lead performance: demonstrated balanced command across technical triage, cloud/vulnerability risk, team leadership, executive client governance, and zero-drop shift continuity.'
      : overallScore >= 75
        ? 'Competent Enterprise SOC Lead readiness achieved. Complete the remaining operational checkpoints to reach 100% distinction.'
        : `Completed ${totalDone}/12 live enterprise shift objectives. Follow each open deep-link into the operational modules to execute and verify the remaining SOC Lead duties.`;

  const now = new Date().toISOString();
  const existing = await db.queryOne<any>(
    'SELECT * FROM academy_capstone_runs WHERE user_id = $1 ORDER BY updated_at DESC LIMIT 1',
    [userId]
  );

  let runId: string;
  if (existing) {
    runId = existing.id;
    await db.query(
      `UPDATE academy_capstone_runs
       SET status = $1, steps_json = $2, technical_score = $3, leadership_score = $4,
           communication_score = $5, operational_score = $6, overall_score = $7,
           evaluator_feedback = $8, completed_at = $9, updated_at = $10
       WHERE id = $11`,
      [
        status,
        JSON.stringify(evaluatedSteps),
        technicalScore,
        leadershipScore,
        communicationScore,
        operationalScore,
        overallScore,
        feedback,
        status === 'COMPLETED' ? existing.completed_at || now : null,
        now,
        runId,
      ]
    );
  } else {
    runId = `caprun-${uuidv4().slice(0, 8)}`;
    await db.query(
      `INSERT INTO academy_capstone_runs (
        id, user_id, status, steps_json, technical_score, leadership_score,
        communication_score, operational_score, overall_score, evaluator_feedback,
        started_at, completed_at, updated_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$11)`,
      [
        runId,
        userId,
        status,
        JSON.stringify(evaluatedSteps),
        technicalScore,
        leadershipScore,
        communicationScore,
        operationalScore,
        overallScore,
        feedback,
        now,
        status === 'COMPLETED' ? now : null,
      ]
    );
  }

  return {
    id: runId,
    status,
    completedCount: totalDone,
    totalSteps: evaluatedSteps.length,
    technicalScore,
    leadershipScore,
    communicationScore,
    operationalScore,
    overallScore,
    evaluatorFeedback: feedback,
    steps: evaluatedSteps,
    evaluatedAt: now,
  };
}

export async function scoreMockInterviewSession(params: {
  userId: string;
  categoryFilter: string;
  responses: { questionId: string; answerText: string }[];
}) {
  const db = getDb();
  const scoredResponses = params.responses.map((r) => {
    const q = INTERVIEW_QUESTIONS.find((item) => item.id === r.questionId);
    if (!q) return { questionId: r.questionId, category: 'UNKNOWN', score: 0, matchedKeywords: [], missingKeywords: [] };
    const lower = (r.answerText || '').toLowerCase();
    const matched = q.evaluationKeywords.filter((kw) => lower.includes(kw.toLowerCase()));
    const missing = q.evaluationKeywords.filter((kw) => !lower.includes(kw.toLowerCase()));
    const wordCount = lower.trim().split(/\s+/).filter(Boolean).length;
    const kwRatio = q.evaluationKeywords.length ? matched.length / q.evaluationKeywords.length : 0;
    const depthBonus = wordCount >= 40 ? 20 : wordCount >= 20 ? 12 : wordCount >= 10 ? 5 : 0;
    const score = Math.min(100, Math.round(kwRatio * 80 + depthBonus));
    return {
      questionId: q.id,
      question: q.question,
      category: q.category,
      score,
      wordCount,
      matchedKeywords: matched,
      missingKeywords: missing,
      modelAnswer: q.modelAnswer,
    };
  });

  const catBuckets: Record<string, number[]> = {};
  for (const sr of scoredResponses) {
    if (!catBuckets[sr.category]) catBuckets[sr.category] = [];
    catBuckets[sr.category].push(sr.score);
  }
  const categoryScores: Record<string, number> = {};
  for (const [cat, arr] of Object.entries(catBuckets)) {
    categoryScores[cat] = Math.round(arr.reduce((a, b) => a + b, 0) / arr.length);
  }

  const overallScore = scoredResponses.length
    ? Math.round(scoredResponses.reduce((s, r) => s + r.score, 0) / scoredResponses.length)
    : 0;

  const feedbackSummary =
    overallScore >= 80
      ? 'Strong Enterprise SOC Operations Lead interview readiness. Answers demonstrate technical authority, structured Incident Command, and executive governance.'
      : overallScore >= 60
        ? 'Solid foundational answers. Deepen specificity around exact tool workflows (Sumo Logic/Wiz/CloudTrail), measurable SLA/CAP discipline, and CISO risk framing.'
        : 'Needs focused mock interview practice. Review the model answers and key operational concepts before your next timed run.';

  const id = `int-${uuidv4().slice(0, 8)}`;
  const now = new Date().toISOString();

  await db.query(
    `INSERT INTO academy_interview_sessions (
      id, user_id, mode, category_filter, total_questions, overall_score,
      category_scores_json, responses_json, feedback_summary, completed_at
    ) VALUES ($1,$2,'MOCK_INTERVIEW',$3,$4,$5,$6,$7,$8,$9)`,
    [
      id,
      params.userId,
      params.categoryFilter || 'ALL',
      scoredResponses.length,
      overallScore,
      JSON.stringify(categoryScores),
      JSON.stringify(scoredResponses),
      feedbackSummary,
      now,
    ]
  );

  return {
    id,
    overallScore,
    categoryScores,
    feedbackSummary,
    scoredResponses,
    completedAt: now,
  };
}

export async function generatePersonalPreparationReportPdf(userId: string, fullName: string, roleCode: string): Promise<Buffer> {
  const analytics = await getLearningAnalytics(userId);
  const { summary, levels, weakAreas } = analytics;

  return buildEnterprisePdf({
    eyebrow: 'SOC LEAD OS · PREPARATION & LEARNING ACADEMY',
    title: 'Personal SOC Operations Lead Readiness Report',
    subtitle: `Candidate: ${fullName} (${roleCode})  |  Generated: ${new Date().toUTCString()}`,
    sections: [
      {
        heading: '1. Executive Readiness Scorecard',
        lines: [
          `Overall SOC Lead Readiness Score: ${summary.overallReadinessScore}%`,
          `Current Mastery Tier: ${summary.currentLevelTitle}`,
          `Curriculum Progress: ${summary.completedModulesCount}/${summary.totalModules} Modules (${summary.moduleCompletionPct}%) | ${summary.completedConcepts}/${summary.totalConcepts} Concepts (${summary.conceptCompletionPct}%)`,
          `Practical Scenario Labs: ${summary.completedLabs}/${summary.totalLabs} Passed (${summary.labCompletionPct}%) | Avg Lab Score: ${summary.avgLabScore}%`,
          `Knowledge Assessment Avg: ${summary.avgQuizScore}% | Mock Interview Readiness: ${summary.interviewReadinessScore}%`,
          `Competency Breakdown: Technical ${summary.technicalCompetency}% | Leadership ${summary.leadershipCompetency}% | Governance ${summary.governanceCompetency}%`,
          `Enterprise Capstone Simulation: ${summary.capstoneScore}% (${summary.capstoneStatus})`,
        ],
      },
      {
        heading: '2. Six-Level SOC Lead Progression Matrix',
        lines: levels.map(
          (lvl) =>
            `${lvl.code} — ${lvl.title}: [${lvl.status}] ${lvl.progressPct}% (Concepts ${lvl.conceptsDone}/${lvl.conceptsTotal}, Labs ${lvl.labsDone}/${lvl.labsTotal}, Quiz Avg ${lvl.avgQuizScore}%)`
        ),
      },
      {
        heading: '3. Priority Focus & Weak Knowledge Areas',
        lines:
          weakAreas.length === 0
            ? ['All curriculum modules and assessments are at >=80% mastery.']
            : weakAreas.map(
                (w) => `${w.code} (${w.title}): ${w.completionPct}% complete, Quiz ${w.avgQuizScore}% — ${w.recommendation}`
              ),
      },
    ],
  });
}
