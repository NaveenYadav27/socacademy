import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { recordAuditLog } from '../middleware/audit.js';
import {
  ALL_SOC_TRACK_COURSES,
  isModuleAuthorizedForCourses,
  requireCourseEntitlement,
  requiredCoursesForConceptId,
  requiredCoursesForLabId,
  requiredCoursesForModuleId,
  requiredCoursesForSubsection,
  SOC_COURSES,
} from '../middleware/entitlements.js';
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

function getAuthorizedScope(req: import('express').Request): { activeCourses: string[]; isStaff: boolean } {
  const check = req.entitlementCheck;
  const isStaff =
    req.user?.authSource !== 'oidc' ||
    Boolean(check?.bypass_role) ||
    Boolean(req.user?.oidcRoles?.some((r) => r === 'admin' || r === 'instructor'));
  return {
    activeCourses: check?.active_courses || [],
    isStaff,
  };
}

function filterProgressMapsForModules(
  modules: typeof ALL_ACADEMY_MODULES,
  analytics: Awaited<ReturnType<typeof getLearningAnalytics>>
) {
  const allowedConceptIds = new Set(modules.flatMap((m) => m.concepts.map((c) => c.id)));
  const allowedModuleIds = new Set(modules.map((m) => m.id));
  const allowedLabIds = new Set(
    PRACTICAL_LABS.filter((l) => allowedModuleIds.has(l.moduleId)).map((l) => l.id)
  );

  const conceptProgressMap: typeof analytics.conceptProgressMap = {};
  for (const [cid, val] of Object.entries(analytics.conceptProgressMap)) {
    if (allowedConceptIds.has(cid)) {
      conceptProgressMap[cid] = val;
    }
  }

  const labSubmissionsMap: typeof analytics.labSubmissionsMap = {};
  for (const [lid, val] of Object.entries(analytics.labSubmissionsMap)) {
    if (allowedLabIds.has(lid)) {
      labSubmissionsMap[lid] = val;
    }
  }

  return { conceptProgressMap, labSubmissionsMap };
}

// 1. Learning Dashboard & Analytics Overview (filtered to student's authorized courses)
academyRouter.get(
  '/overview',
  requireCourseEntitlement(ALL_SOC_TRACK_COURSES, 'SOC_ACADEMY_OVERVIEW'),
  async (req, res) => {
    const analytics = await getLearningAnalytics(req.user!.id);
    const { activeCourses, isStaff } = getAuthorizedScope(req);
    const visibleModules = ALL_ACADEMY_MODULES.filter((m) =>
      isModuleAuthorizedForCourses(m.id, activeCourses, isStaff)
    );
    const canCapstone = isStaff || activeCourses.includes(SOC_COURSES.SOC_LEAD);
    const { conceptProgressMap, labSubmissionsMap } = filterProgressMapsForModules(
      visibleModules,
      analytics
    );
    res.json({
      ...analytics,
      conceptProgressMap,
      labSubmissionsMap,
      latestCapstone: canCapstone ? analytics.latestCapstone : null,
      authorizedCourses: activeCourses,
      modules: visibleModules.map((m) => ({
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
  }
);

// 2. Modules by Sidebar Subsection (enforces intersection-based subsection entitlement + per-module filtering)
academyRouter.get(
  '/subsection/:slug',
  requireCourseEntitlement((req) => requiredCoursesForSubsection(String(req.params.slug)), 'SOC_ACADEMY_SUBSECTION'),
  async (req, res) => {
    const slug = String(req.params.slug);
    const { activeCourses, isStaff } = getAuthorizedScope(req);
    const allSubsectionModules = getModulesBySubsection(slug);
    const modules = allSubsectionModules.filter((m) =>
      isModuleAuthorizedForCourses(m.id, activeCourses, isStaff)
    );
    if (!isStaff && (allSubsectionModules.length === 0 || modules.length !== allSubsectionModules.length)) {
      res.status(403).json({
        error: 'Course access denied (subsection_scope_mismatch)',
        code: 'ENTITLEMENT_DENIED',
        reason: 'subsection_scope_mismatch',
      });
      return;
    }
    const analytics = await getLearningAnalytics(req.user!.id);
    const labs = PRACTICAL_LABS.filter((l) => modules.some((m) => m.id === l.moduleId));
    const { conceptProgressMap, labSubmissionsMap } = filterProgressMapsForModules(modules, analytics);

    res.json({
      subsection: slug,
      modules,
      labs,
      conceptProgressMap,
      labSubmissionsMap,
    });
  }
);

// 3. Single Module or Concept Detail (enforces exact module-level entitlement + scoped progress)
academyRouter.get(
  '/modules/:moduleId',
  requireCourseEntitlement((req) => requiredCoursesForModuleId(String(req.params.moduleId)), 'SOC_ACADEMY_MODULE'),
  async (req, res) => {
    const mod = getModuleById(String(req.params.moduleId));
    if (!mod) {
      res.status(404).json({ error: 'Academy module not found' });
      return;
    }
    const analytics = await getLearningAnalytics(req.user!.id);
    const { conceptProgressMap, labSubmissionsMap } = filterProgressMapsForModules([mod], analytics);
    res.json({
      module: mod,
      labs: PRACTICAL_LABS.filter((l) => l.moduleId === mod.id),
      conceptProgressMap,
      labSubmissionsMap,
    });
  }
);

academyRouter.get(
  '/concepts/:conceptId',
  requireCourseEntitlement((req) => requiredCoursesForConceptId(String(req.params.conceptId)), 'SOC_ACADEMY_CONCEPT'),
  async (req, res) => {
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
  }
);

// 4. Submit Concept Quiz & Practical Exercise Completion
academyRouter.post(
  '/concepts/:conceptId/progress',
  requireCourseEntitlement((req) => requiredCoursesForConceptId(String(req.params.conceptId)), 'SOC_ACADEMY_PROGRESS'),
  async (req, res) => {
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
  }
);

// 5. Practical Labs List & Live Cross-Module Validation
academyRouter.get(
  '/labs',
  requireCourseEntitlement(ALL_SOC_TRACK_COURSES, 'SOC_ACADEMY_LABS'),
  async (req, res) => {
    const analytics = await getLearningAnalytics(req.user!.id);
    const { activeCourses, isStaff } = getAuthorizedScope(req);
    const visibleModules = ALL_ACADEMY_MODULES.filter((m) =>
      isModuleAuthorizedForCourses(m.id, activeCourses, isStaff)
    );
    const authorizedLabs = PRACTICAL_LABS.filter((lab) =>
      isModuleAuthorizedForCourses(lab.moduleId, activeCourses, isStaff)
    );
    const { labSubmissionsMap } = filterProgressMapsForModules(visibleModules, analytics);
    const canCapstone = isStaff || activeCourses.includes(SOC_COURSES.SOC_LEAD);
    res.json({
      labs: authorizedLabs,
      submissions: labSubmissionsMap,
      capstoneSteps: canCapstone ? CAPSTONE_STEPS : [],
      latestCapstone: canCapstone ? analytics.latestCapstone : null,
    });
  }
);

academyRouter.post(
  '/labs/:labId/validate',
  requireCourseEntitlement((req) => requiredCoursesForLabId(String(req.params.labId)), 'SOC_ACADEMY_LAB_VALIDATE'),
  async (req, res) => {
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
  }
);

// 6. Module 13 SOC Leadership Capstone Live Evaluator (requires SOC Lead entitlement)
academyRouter.post(
  '/capstone/evaluate',
  requireCourseEntitlement([SOC_COURSES.SOC_LEAD], 'SOC_LEAD_CAPSTONE'),
  async (req, res) => {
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
  }
);

// 7. Interview Preparation Bank & Scored Mock Interview
academyRouter.get(
  '/interview',
  requireCourseEntitlement(ALL_SOC_TRACK_COURSES, 'SOC_ACADEMY_INTERVIEW'),
  async (req, res) => {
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
  }
);

academyRouter.post(
  '/interview/mock-submit',
  requireCourseEntitlement(ALL_SOC_TRACK_COURSES, 'SOC_ACADEMY_INTERVIEW_SUBMIT'),
  async (req, res) => {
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
  }
);

// 8. Certification Roadmap
academyRouter.get(
  '/certifications',
  requireCourseEntitlement(ALL_SOC_TRACK_COURSES, 'SOC_ACADEMY_CERTIFICATIONS'),
  async (req, res) => {
    const analytics = await getLearningAnalytics(req.user!.id);
    res.json({
      roadmap: CERTIFICATION_ROADMAP,
      readinessSummary: analytics.summary,
    });
  }
);

// 9. Personal SOC Lead Preparation Report PDF Export (strictly scoped to req.user!.id)
academyRouter.get(
  '/report/pdf',
  requireCourseEntitlement(ALL_SOC_TRACK_COURSES, 'SOC_ACADEMY_REPORT_PDF'),
  async (req, res) => {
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
  }
);
