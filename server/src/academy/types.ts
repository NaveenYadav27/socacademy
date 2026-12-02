export type DiagramType =
  | 'SOC_ORG_HIERARCHY'
  | 'SOC_SHIFT_LIFECYCLE'
  | 'SIEM_DATA_FLOW'
  | 'IR_LIFECYCLE'
  | 'AWS_IAM_RELATIONS'
  | 'CLOUD_ATTACK_PATH'
  | 'VULN_LIFECYCLE'
  | 'NETSKOPE_SASE_FLOW'
  | 'ESCALATION_FLOWCHART'
  | 'SHIFT_HANDOVER_FLOW'
  | 'SLA_CALCULATION_FLOW'
  | 'PYTHON_SOC_PIPELINE';

export interface ConceptQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ConceptInterviewQA {
  question: string;
  whatIsTested: string;
  modelAnswer: string;
}

/**
 * Strictly enforces the 15-section teaching methodology required for every Academy concept.
 */
export interface AcademyConcept {
  id: string;
  moduleId: string;
  // 1. Concept title
  title: string;
  // 2. Learning objective
  learningObjective: string;
  // 3. Why this concept matters to an SOC Lead
  whyItMattersToSocLead: string;
  // 4. Real-world enterprise example
  realWorldExample: string;
  // 5. Daily-life analogy
  dailyLifeAnalogy: string;
  // 6. Architecture or workflow visualization
  diagramType: DiagramType;
  diagramCaption: string;
  // 7. Technical explanation
  technicalExplanation: string;
  // 8. Tool-specific demonstration
  toolDemonstration: {
    toolName: string;
    scenario: string;
    commandOrQuery: string;
    outputInterpretation: string;
  };
  // 9. Practical walkthrough
  practicalWalkthrough: string[];
  // 10. Common operational mistakes
  commonMistakes: string[];
  // 11. SOC Lead decision-making perspective
  socLeadDecisionPerspective: string;
  // 12. Interview questions
  interviewQuestions: ConceptInterviewQA[];
  // 13. Knowledge assessment
  assessmentQuestions: ConceptQuizQuestion[];
  // 14. Practical exercise (linked directly to SOC LEAD OS operational module)
  practicalExercise: {
    title: string;
    instructions: string;
    linkedRoute: string;
    linkedModuleName: string;
    linkedRecordHint: string;
    expectedDeliverable: string;
  };
  // 15. Key takeaways
  keyTakeaways: string[];
}

export interface AcademyModule {
  id: string;
  code: string; // MODULE 00 .. MODULE 13
  subsectionSlug: string; // maps to sidebar subsections
  title: string;
  levelNumber: number; // 1..6
  levelName: string;
  competencyDomain: 'TECHNICAL' | 'LEADERSHIP' | 'GOVERNANCE';
  estimatedMinutes: number;
  summary: string;
  linkedOpsRoute: string;
  linkedOpsLabel: string;
  socLeadExerciseSummary: string;
  concepts: AcademyConcept[];
}

export interface PracticalLab {
  id: string;
  code: string;
  moduleId: string;
  title: string;
  difficulty: 'FOUNDATION' | 'OPERATIONAL' | 'LEAD_COMMAND';
  estimatedMinutes: number;
  // Required 11 fields
  businessScenario: string;
  environmentDescription: string;
  initialState: string;
  taskObjectives: string[];
  instructions: string[];
  linkedOpsRoute: string;
  linkedOpsLabel: string;
  linkedEntityHint: string;
  simulationConfig: {
    triggerScenario?: string;
    interactivePrompt: string;
    decisionOptions: { id: string; label: string; isCorrect: boolean; rationale: string }[];
    codeOrQueryTemplate?: string;
  };
  expectedOutcome: string;
  validationType:
    | 'ORG_HIERARCHY_DECISION'
    | 'ALERT_TRIAGE_LIVE'
    | 'INCIDENT_COMMAND_LIVE'
    | 'CLOUD_IAM_LIVE'
    | 'VULN_TRIAGE_LIVE'
    | 'NETSKOPE_DLP_DECISION'
    | 'JIRA_TICKET_DECISION'
    | 'TEAM_WORKLOAD_LIVE'
    | 'SLA_POLICY_LIVE'
    | 'CLIENT_REPORT_LIVE'
    | 'HANDOVER_LIVE'
    | 'PYTHON_AUTOMATION_LAB';
  hints: string[];
  detailedExplanation: string;
}

export interface InterviewQuestion {
  id: string;
  category:
    | 'TECHNICAL'
    | 'SCENARIO_BASED'
    | 'MANAGEMENT'
    | 'CLIENT_FACING'
    | 'LEADERSHIP'
    | 'INCIDENT_COMMAND'
    | 'TOOL_SPECIFIC';
  difficulty: 'SENIOR' | 'LEAD' | 'PRINCIPAL';
  question: string;
  whatInterviewerTests: string;
  modelAnswer: string;
  realWorldExample: string;
  followUpQuestions: string[];
  commonIncorrectAnswers: string[];
  practicalDemoRoute?: string;
  practicalDemoLabel?: string;
  evaluationKeywords: string[];
}

export interface LevelDefinition {
  level: number;
  code: string;
  title: string;
  description: string;
  moduleIds: string[];
  requiredLabCount: number;
  minAvgQuizScore: number;
}
