import type { Request, Response, NextFunction } from 'express';
import { verifyEntitlementsLive, type EntitlementVerificationResult } from '../services/oidcService.js';
import { recordAuditLog } from './audit.js';
import { ALL_ACADEMY_MODULES, getConceptById, getModuleById } from '../academy/curriculum/index.js';
import { PRACTICAL_LABS } from '../academy/labsData.js';

/**
 * Canonical CyberBodha central course identifiers mapped to SOC Academy tracks.
 * Matches `cyberbodha-auth` migrations 0002 & 0003 verbatim.
 */
export const SOC_COURSES = {
  SOC_ANALYST: 'soc-analyst-professional',
  SOC_L1: 'soc-l1-analyst',
  SOC_L2: 'soc-l2-analyst',
  SOC_L3: 'soc-l3-engineer',
  SOC_LEAD: 'soc-lead-program',
  SIEM_ENGINEERING: 'siem-engineering-operations',
  GRC: 'soc-grc-governance',
} as const;

export const ALL_SOC_TRACK_COURSES: string[] = [
  SOC_COURSES.SOC_ANALYST,
  SOC_COURSES.SOC_L1,
  SOC_COURSES.SOC_L2,
  SOC_COURSES.SOC_L3,
  SOC_COURSES.SOC_LEAD,
  SOC_COURSES.SIEM_ENGINEERING,
];

/**
 * Exact module-to-course entitlement matrix (Levels 1..6, Modules 00..13).
 * Ensures strict isolation:
 * - L1-only unlocks Level 1 (mod-00, mod-01) ONLY
 * - SIEM-only unlocks mod-02 (SIEM & Sumo Logic) ONLY
 * - L2-only unlocks Level 2 (mod-02, mod-06, mod-07, mod-12) ONLY
 * - L3-only unlocks Level 3 (mod-03, mod-04, mod-05) ONLY
 * - SOC Analyst Professional unlocks Levels 1..3 (mod-00..mod-07, mod-12)
 * - SOC Lead unlocks all 6 Levels (mod-00..mod-13 + Capstone)
 * - GRC-only unlocks /api/grc/* ONLY (zero SOC modules/tools/ops)
 */
const MODULE_ENTITLEMENT_MATRIX: Record<string, string[]> = {
  // Level 1 — SOC Fundamentals
  'mod-00': [SOC_COURSES.SOC_L1, SOC_COURSES.SOC_ANALYST, SOC_COURSES.SOC_LEAD],
  'mod-01': [SOC_COURSES.SOC_L1, SOC_COURSES.SOC_ANALYST, SOC_COURSES.SOC_LEAD],
  // Level 2 — Technical SOC Operations (mod-02 is SIEM-specific)
  'mod-02': [
    SOC_COURSES.SIEM_ENGINEERING,
    SOC_COURSES.SOC_L2,
    SOC_COURSES.SOC_ANALYST,
    SOC_COURSES.SOC_LEAD,
  ],
  'mod-06': [SOC_COURSES.SOC_L2, SOC_COURSES.SOC_ANALYST, SOC_COURSES.SOC_LEAD],
  'mod-07': [SOC_COURSES.SOC_L2, SOC_COURSES.SOC_ANALYST, SOC_COURSES.SOC_LEAD],
  'mod-12': [SOC_COURSES.SOC_L2, SOC_COURSES.SOC_ANALYST, SOC_COURSES.SOC_LEAD],
  // Level 3 — Incident & Cloud Security Leadership
  'mod-03': [SOC_COURSES.SOC_L3, SOC_COURSES.SOC_ANALYST, SOC_COURSES.SOC_LEAD],
  'mod-04': [SOC_COURSES.SOC_L3, SOC_COURSES.SOC_ANALYST, SOC_COURSES.SOC_LEAD],
  'mod-05': [SOC_COURSES.SOC_L3, SOC_COURSES.SOC_ANALYST, SOC_COURSES.SOC_LEAD],
  // Level 4 — Team & Service Delivery Management
  'mod-08': [SOC_COURSES.SOC_LEAD],
  'mod-09': [SOC_COURSES.SOC_LEAD],
  'mod-11': [SOC_COURSES.SOC_LEAD],
  // Level 5 — Client Governance & Executive Communication
  'mod-10': [SOC_COURSES.SOC_LEAD],
  // Level 6 — Enterprise SOC Lead Simulation / Capstone
  'mod-13': [SOC_COURSES.SOC_LEAD],
};

export function requiredCoursesForAcademyLevel(levelNumber: number): string[] {
  switch (levelNumber) {
    case 1:
      return [SOC_COURSES.SOC_L1, SOC_COURSES.SOC_ANALYST, SOC_COURSES.SOC_LEAD];
    case 2:
      return [SOC_COURSES.SOC_L2, SOC_COURSES.SOC_ANALYST, SOC_COURSES.SOC_LEAD];
    case 3:
      return [SOC_COURSES.SOC_L3, SOC_COURSES.SOC_ANALYST, SOC_COURSES.SOC_LEAD];
    case 4:
    case 5:
    case 6:
      return [SOC_COURSES.SOC_LEAD];
    default:
      // Unknown level fails closed
      return [];
  }
}

export function requiredCoursesForModuleId(moduleId: string): string[] {
  if (MODULE_ENTITLEMENT_MATRIX[moduleId]) {
    return [...MODULE_ENTITLEMENT_MATRIX[moduleId]!];
  }
  const mod = getModuleById(moduleId);
  if (!mod) {
    // Unknown module fails closed
    return [];
  }
  return requiredCoursesForAcademyLevel(mod.levelNumber);
}

/**
 * Computes required courses for a list of constituent module IDs using strict INTERSECTION
 * (never union). A course qualifies for full subsection access ONLY if it entitles EVERY
 * constituent module in that subsection. Empty or unknown lists fail closed (`[]`).
 */
export function computeSubsectionRequiredCourses(moduleIds: string[]): string[] {
  if (moduleIds.length === 0) return [];
  let intersection: string[] | null = null;
  for (const modId of moduleIds) {
    const reqs = requiredCoursesForModuleId(modId);
    if (reqs.length === 0) return [];
    if (intersection === null) {
      intersection = [...reqs];
    } else {
      const reqSet = new Set(reqs);
      intersection = intersection.filter((c) => reqSet.has(c));
    }
    if (intersection.length === 0) return [];
  }
  return intersection ?? [];
}

/**
 * Resolves subsection entitlement via strict intersection across all constituent modules.
 * Unknown subsection slugs fail closed (`[]`).
 */
export function requiredCoursesForSubsection(slug: string): string[] {
  const mods = ALL_ACADEMY_MODULES.filter((m) => m.subsectionSlug === slug);
  if (mods.length === 0) {
    return [];
  }
  return computeSubsectionRequiredCourses(mods.map((m) => m.id));
}

export function requiredCoursesForConceptId(conceptId: string): string[] {
  const concept = getConceptById(conceptId);
  if (!concept) return [];
  const parent = ALL_ACADEMY_MODULES.find((m) => m.concepts.some((c) => c.id === concept.id));
  if (!parent) return [];
  return requiredCoursesForModuleId(parent.id);
}

export function requiredCoursesForLabId(labId: string): string[] {
  const lab = PRACTICAL_LABS.find((l) => l.id === labId);
  if (!lab) return [];
  return requiredCoursesForModuleId(lab.moduleId);
}

export function requiredCoursesForTool(toolId: string): string[] {
  switch (toolId) {
    case 'sumo-logic':
      return [
        SOC_COURSES.SIEM_ENGINEERING,
        SOC_COURSES.SOC_L1,
        SOC_COURSES.SOC_L2,
        SOC_COURSES.SOC_ANALYST,
        SOC_COURSES.SOC_LEAD,
      ];
    case 'linux':
    case 'networking':
    case 'jira':
      return [SOC_COURSES.SOC_L1, SOC_COURSES.SOC_L2, SOC_COURSES.SOC_ANALYST, SOC_COURSES.SOC_LEAD];
    case 'netskope':
    case 'python':
      return [SOC_COURSES.SOC_L2, SOC_COURSES.SOC_ANALYST, SOC_COURSES.SOC_LEAD];
    case 'wiz':
    case 'aws-security':
    case 'rapid7':
    case 'github-security':
    case 'sast-dast':
      return [SOC_COURSES.SOC_L3, SOC_COURSES.SOC_ANALYST, SOC_COURSES.SOC_LEAD];
    case 'cross-scenarios':
    case 'integration-center':
      return [SOC_COURSES.SOC_L2, SOC_COURSES.SOC_L3, SOC_COURSES.SOC_ANALYST, SOC_COURSES.SOC_LEAD];
    default:
      // Unknown tool fails closed
      return [];
  }
}

export function isModuleAuthorizedForCourses(moduleId: string, activeCourses: string[], isStaff: boolean): boolean {
  if (isStaff) return true;
  const required = requiredCoursesForModuleId(moduleId);
  if (required.length === 0) return false;
  return required.some((c) => activeCourses.includes(c));
}

export function isToolAuthorizedForCourses(toolId: string, activeCourses: string[], isStaff: boolean): boolean {
  if (isStaff) return true;
  const required = requiredCoursesForTool(toolId);
  if (required.length === 0) return false;
  return required.some((c) => activeCourses.includes(c));
}

async function checkAndAttachEntitlement(
  req: Request,
  res: Response,
  requiredCourses: string[],
  resourceLabel: string
): Promise<EntitlementVerificationResult | null> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return null;
  }

  // Legacy local SOC Lead OS accounts preserve full existing operational/demo workflows
  if (req.user.authSource !== 'oidc') {
    const legacyResult: EntitlementVerificationResult = {
      authorized: true,
      reason: 'legacy_operator',
      active_courses: [...ALL_SOC_TRACK_COURSES, SOC_COURSES.GRC],
    };
    req.entitlementCheck = legacyResult;
    return legacyResult;
  }

  // Fail closed for unmapped/unknown resources (never grant broad fallback access)
  if (!Array.isArray(requiredCourses) || requiredCourses.length === 0) {
    await recordAuditLog({
      user: req.user,
      action: `ENTITLEMENT_DENIED:${resourceLabel}`,
      entityType: 'COURSE_ENTITLEMENT',
      recordId: req.originalUrl,
      previousValue: 'unmapped_resource',
      newValue: 'reason=unmapped_resource_denied; required=none',
      outcome: 'DENIED',
      ipAddress: req.ip,
    });
    res.status(403).json({
      error: 'Course access denied (unmapped_resource_denied)',
      code: 'ENTITLEMENT_DENIED',
      reason: 'unmapped_resource_denied',
      requiredCourses: [],
      activeCourses: [],
      expiresAt: null,
      revokedAt: null,
      revokedReason: null,
    });
    return null;
  }

  const subject = req.user.oidcSubject || req.user.id;
  const result = await verifyEntitlementsLive({
    subject,
    courseSlugs: requiredCourses,
    allowAdminBypass: true,
    allowInstructorBypass: true,
  });

  req.entitlementCheck = result;

  if (!result.authorized) {
    await recordAuditLog({
      user: req.user,
      action: `ENTITLEMENT_DENIED:${resourceLabel}`,
      entityType: 'COURSE_ENTITLEMENT',
      recordId: req.originalUrl,
      previousValue: result.active_courses.join(',') || 'none',
      newValue: `reason=${result.reason}; required=${requiredCourses.join(',')}`,
      outcome: 'DENIED',
      ipAddress: req.ip,
    });
    res.status(403).json({
      error: `Course access denied (${result.reason})`,
      code: 'ENTITLEMENT_DENIED',
      reason: result.reason,
      requiredCourses,
      activeCourses: result.active_courses,
      expiresAt: result.expires_at ?? null,
      revokedAt: result.revoked_at ?? null,
      revokedReason: result.revoked_reason ?? null,
    });
    return null;
  }

  return result;
}

/**
 * Express middleware enforcing server-side course entitlement verification against auth.cyberbodha.com.
 */
export function requireCourseEntitlement(
  requiredCoursesOrResolver: string[] | ((req: Request) => string[]),
  resourceLabel = 'COURSE_RESOURCE'
) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const requiredCourses =
        typeof requiredCoursesOrResolver === 'function'
          ? requiredCoursesOrResolver(req)
          : requiredCoursesOrResolver;

      const ok = await checkAndAttachEntitlement(req, res, requiredCourses, resourceLabel);
      if (!ok) return;
      next();
    } catch (err) {
      next(err);
    }
  };
}
