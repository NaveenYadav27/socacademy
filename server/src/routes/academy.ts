import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { recordAuditLog } from '../middleware/audit.js';
import {
  ALL_ACADEMY_MODULES,
  getConceptById,
  getModuleById,
  getModulesBySubsection,
} from '../academy/curriculum/index.js';
import { CAPSTONE_STEPS, PRACTICAL_LABS } from '../academy/labsData.js';
import { INTERVIEW_QUESTIONS } from '../academy/interviewData.js';
import { CERTIFICATION_ROADMAP } from '../academy/certificationRoadmap.js';
import {
  evaluateCapstoneLive,
  generatePersonalPreparationReportPdf,
  getLearningAnalytics,
  scoreMockInterviewSession,
  submitConceptAssessment,
  validatePracticalLab,
} from '../services/academyService.js';

export const academyRouter = Router();
academyRouter.use(authenticate);

// 1. Learning Dashboard & Analytics Overview
academyRouter.get('/overview', async (req, res) => {
  const analytics = await getLearningAnalytics(req.user!.id);
  res.json({
    ...analytics,
    modules: ALL_ACADEMY_MODULES.map((m) => ({
      id: m.id,
      code: m.code,
      subsectionSlug: m.subsectionSlug,
      title: m.title,
      levelNumber: m.levelNumber,
      levelName: m.levelName,
      competencyDomain: m.competencyDomain,
      estimatedMinutes: m.estimatedMinutes,
      summary: m.summary,
      linkedOpsRoute: m.linkedOpsRoute,
      linkedOpsLabel: m.linkedOpsLabel,
      conceptCount: m.concepts.length,
    })),
  });
});

// 2. Modules by Sidebar Subsection (e.g., foundations, siem, incident-response, cloud-security, etc.)
academyRouter.get('/subsection/:slug', async (req, res) => {
  const slug = String(req.params.slug);
  const modules = getModulesBySubsection(slug);
  const analytics = await getLearningAnalytics(req.user!.id);
  const labs = PRACTICAL_LABS.filter((l) => modules.some((m) => m.id === l.moduleId));

  res.json({
    subsection: slug,
    modules,
    labs,
    conceptProgressMap: analytics.conceptProgressMap,
    labSubmissionsMap: analytics.labSubmissionsMap,
  });
});

// 3. Single Module or Concept Detail
academyRouter.get('/modules/:moduleId', async (req, res) => {
  const mod = getModuleById(String(req.params.moduleId));
  if (!mod) {
    res.status(404).json({ error: 'Academy module not found' });
    return;
  }
  const analytics = await getLearningAnalytics(req.user!.id);
  res.json({
    module: mod,
    labs: PRACTICAL_LABS.filter((l) => l.moduleId === mod.id),
    conceptProgressMap: analytics.conceptProgressMap,
    labSubmissionsMap: analytics.labSubmissionsMap,
  });
});

academyRouter.get('/concepts/:conceptId', async (req, res) => {
  const concept = getConceptById(String(req.params.conceptId));
  if (!concept) {
    res.status(404).json({ error: 'Concept not found' });
    return;
  }
  const analytics = await getLearningAnalytics(req.user!.id);
  res.json({
    concept,
    progress: analytics.conceptProgressMap[concept.id] || null,
  });
});

// 4. Submit Concept Quiz & Practical Exercise Completion
academyRouter.post('/concepts/:conceptId/progress', async (req, res) => {
  try {
    const { answers, exerciseCompleted, exerciseNotes } = req.body || {};
    const result = await submitConceptAssessment({
      userId: req.user!.id,
      conceptId: String(req.params.conceptId),
      answers,
      exerciseCompleted,
      exerciseNotes,
    });
    await recordAuditLog({
      user: req.user,
      action: 'ACADEMY_CONCEPT_PROGRESS',
      entityType: 'ACADEMY_CONCEPT',
      recordId: result.conceptId,
      newValue: { status: result.status, quizScore: result.quizScore, exerciseCompleted: result.exerciseCompleted },
      ipAddress: req.ip,
    });
    res.json(result);
  } catch (err: any) {
    res.status(404).json({ error: err.message });
  }
});

// 5. Practical Labs List & Live Cross-Module Validation
academyRouter.get('/labs', async (req, res) => {
  const analytics = await getLearningAnalytics(req.user!.id);
  res.json({
    labs: PRACTICAL_LABS,
    submissions: analytics.labSubmissionsMap,
    capstoneSteps: CAPSTONE_STEPS,
    latestCapstone: analytics.latestCapstone,
  });
});

academyRouter.post('/labs/:labId/validate', async (req, res) => {
  try {
    const { selectedOptionId, learnerNotes, hintsUsed } = req.body || {};
    const result = await validatePracticalLab({
      userId: req.user!.id,
      labId: String(req.params.labId),
      selectedOptionId,
      learnerNotes,
      hintsUsed,
    });
    await recordAuditLog({
      user: req.user,
      action: 'ACADEMY_LAB_VALIDATED',
      entityType: 'ACADEMY_LAB',
      recordId: result.labId,
      newValue: { status: result.status, score: result.score },
      ipAddress: req.ip,
    });
    res.json(result);
  } catch (err: any) {
    res.status(404).json({ error: err.message });
  }
});

// 6. Module 13 SOC Leadership Capstone Live Evaluator
academyRouter.post('/capstone/evaluate', async (req, res) => {
  const result = await evaluateCapstoneLive(req.user!.id);
  await recordAuditLog({
    user: req.user,
    action: 'ACADEMY_CAPSTONE_EVALUATED',
    entityType: 'ACADEMY_CAPSTONE',
    recordId: result.id,
    newValue: { status: result.status, overallScore: result.overallScore },
    ipAddress: req.ip,
  });
  res.json({ capstone: result });
});

// 7. Interview Preparation Bank & Scored Mock Interview
academyRouter.get('/interview', async (req, res) => {
  const category = String(req.query.category || 'ALL').toUpperCase();
  const questions =
    category === 'ALL'
      ? INTERVIEW_QUESTIONS
      : INTERVIEW_QUESTIONS.filter((q) => q.category === category);
  const analytics = await getLearningAnalytics(req.user!.id);
  res.json({
    questions,
    categories: ['TECHNICAL', 'SCENARIO_BASED', 'MANAGEMENT', 'CLIENT_FACING', 'LEADERSHIP', 'INCIDENT_COMMAND', 'TOOL_SPECIFIC'],
    recentSessions: analytics.recentInterviewSessions,
    interviewReadinessScore: analytics.summary.interviewReadinessScore,
  });
});

academyRouter.post('/interview/mock-submit', async (req, res) => {
  const { categoryFilter = 'ALL', responses = [] } = req.body || {};
  if (!Array.isArray(responses) || responses.length === 0) {
    res.status(400).json({ error: 'At least one interview response is required' });
    return;
  }
  const result = await scoreMockInterviewSession({
    userId: req.user!.id,
    categoryFilter,
    responses,
  });
  await recordAuditLog({
    user: req.user,
    action: 'ACADEMY_MOCK_INTERVIEW_COMPLETED',
    entityType: 'ACADEMY_INTERVIEW',
    recordId: result.id,
    newValue: { overallScore: result.overallScore, count: responses.length },
    ipAddress: req.ip,
  });
  res.status(201).json(result);
});

// 8. Certification Roadmap
academyRouter.get('/certifications', async (req, res) => {
  const analytics = await getLearningAnalytics(req.user!.id);
  res.json({
    roadmap: CERTIFICATION_ROADMAP,
    readinessSummary: analytics.summary,
  });
});

// 9. Personal SOC Lead Preparation Report PDF Export
academyRouter.get('/report/pdf', async (req, res) => {
  const buf = await generatePersonalPreparationReportPdf(
    req.user!.id,
    req.user!.fullName,
    req.user!.roleCode
  );
  const stamp = new Date().toISOString().slice(0, 10);
  await recordAuditLog({
    user: req.user,
    action: 'ACADEMY_PREP_REPORT_EXPORTED',
    entityType: 'ACADEMY_REPORT',
    recordId: req.user!.id,
    newValue: `soc-lead-prep-report-${stamp}.pdf`,
    ipAddress: req.ip,
  });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="soc-lead-prep-report-${stamp}.pdf"`);
  res.send(buf);
});
