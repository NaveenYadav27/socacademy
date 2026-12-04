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
 * Determine which central course entitlements unlock a given SOC Academy level (1..6).
 * Higher-tier or comprehensive tracks unlock prerequisite levels cleanly while preserving
 * strict isolation between tiers (e.g. L1-only cannot access L3 or SOC Lead modules).
 */
export function requiredCoursesForAcademyLevel(levelNumber: number): string[] {
  switch (levelNumber) {
    case 1:
      return [SOC_COURSES.SOC_L1, SOC_COURSES.SOC_ANALYST, SOC_COURSES.SOC_LEAD];
    case 2:
      return [
        SOC_COURSES.SOC_L2,
        SOC_COURSES.SIEM_ENGINEERING,
        SOC_COURSES.SOC_ANALYST,
        SOC_COURSES.SOC_LEAD,
      ];
    case 3:
      return [SOC_COURSES.SOC_L3, SOC_COURSES.SOC_ANALYST, SOC_COURSES.SOC_LEAD];
    case 4:
    case 5:
    case 6:
    default:
      return [SOC_COURSES.SOC_LEAD];
  }
}

export function requiredCoursesForSubsection(slug: string): string[] {
  const mods = ALL_ACADEMY_MODULES.filter((m) => m.subsectionSlug === slug);
  if (mods.length === 0) {
    if (slug === 'labs' || slug === 'capstone') return ALL_SOC_TRACK_COURSES;
    return ALL_SOC_TRACK_COURSES;
  }
  const union = new Set<string>();
  for (const mod of mods) {
    for (const c of requiredCoursesForAcademyLevel(mod.levelNumber)) {
      union.add(c);
    }
  }
  return Array.from(union);
}

export function requiredCoursesForModuleId(moduleId: string): string[] {
  const mod = getModuleById(moduleId);
  if (!mod) return ALL_SOC_TRACK_COURSES;
  return requiredCoursesForAcademyLevel(mod.levelNumber);
}

export function requiredCoursesForConceptId(conceptId: string): string[] {
  const concept = getConceptById(conceptId);
  if (!concept) return ALL_SOC_TRACK_COURSES;
  const parent = ALL_ACADEMY_MODULES.find((m) => m.concepts.some((c) => c.id === concept.id));
  if (!parent) return ALL_SOC_TRACK_COURSES;
  return requiredCoursesForAcademyLevel(parent.levelNumber);
}

export function requiredCoursesForLabId(labId: string): string[] {
  const lab = PRACTICAL_LABS.find((l) => l.id === labId);
  if (!lab) return ALL_SOC_TRACK_COURSES;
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
    case 'wiz':
    case 'aws-security':
    case 'rapid7':
    case 'netskope':
    case 'github-security':
    case 'sast-dast':
    case 'python':
    default:
      return [SOC_COURSES.SOC_L2, SOC_COURSES.SOC_L3, SOC_COURSES.SOC_ANALYST, SOC_COURSES.SOC_LEAD];
  }
}

export function isModuleAuthorizedForCourses(moduleId: string, activeCourses: string[], isStaff: boolean): boolean {
  if (isStaff) return true;
  const required = requiredCoursesForModuleId(moduleId);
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
