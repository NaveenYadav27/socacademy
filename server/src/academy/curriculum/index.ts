import { PART1_MODULES } from './part1FoundationsAndSiem.js';
import { PART2_MODULES } from './part2IncidentCloudVuln.js';
import { PART3_MODULES } from './part3ToolsLeadershipSla.js';
import { PART4_MODULES, LEVEL_DEFINITIONS } from './part4GovernanceShiftPythonCapstone.js';
import type { AcademyConcept, AcademyModule } from '../types.js';

export const ALL_ACADEMY_MODULES: AcademyModule[] = [
  ...PART1_MODULES,
  ...PART2_MODULES,
  ...PART3_MODULES,
  ...PART4_MODULES,
];

export const ALL_ACADEMY_CONCEPTS: AcademyConcept[] = ALL_ACADEMY_MODULES.flatMap((m) => m.concepts);

export { LEVEL_DEFINITIONS };

export function getModuleById(id: string): AcademyModule | undefined {
  return ALL_ACADEMY_MODULES.find((m) => m.id === id);
}

export function getConceptById(id: string): AcademyConcept | undefined {
  return ALL_ACADEMY_CONCEPTS.find((c) => c.id === id);
}

export function getModulesBySubsection(slug: string): AcademyModule[] {
  return ALL_ACADEMY_MODULES.filter((m) => m.subsectionSlug === slug);
}
