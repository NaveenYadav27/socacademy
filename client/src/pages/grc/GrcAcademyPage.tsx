import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, CheckCircle2, BookOpen, Award, FlaskConical, ArrowRight, AlertTriangle } from 'lucide-react';
import { apiFetch } from '../../api/client';

export const GrcAcademyPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [view, setView] = useState<'curriculum' | 'module00' | 'certifications'>('curriculum');
  const [selectedModId, setSelectedModId] = useState('grc-m00');
  const [selectedConceptIdx, setSelectedConceptIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [labAnswers, setLabAnswers] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    const res = await apiFetch('/grc/academy');
    setData(res);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const saveProgress = async (itemType: string, moduleId: string, itemId: string, score: number, response: any = {}) => {
    await apiFetch('/grc/academy/progress', {
      method: 'POST',
      body: JSON.stringify({ itemType, moduleId, itemId, status: score >= 70 ? 'COMPLETED' : 'IN_PROGRESS', score, response }),
    });
    await load();
  };

  if (!data) return <div className="p-8 text-sm text-slate-400">Loading Foundation-First GRC Learning Academy...</div>;

  const { summary, modules, certificationBridge, progress } = data;
  const mod = modules.find((m: any) => m.id === selectedModId) || modules[0];
  const concept = mod.concepts[selectedConceptIdx] || mod.concepts[0];
  const module00 = modules[0];

  const isDone = (type: string, itemId: string) =>
    progress.some((p: any) => p.item_type === type && p.item_id === itemId && p.status === 'COMPLETED');

  const submitCheck = async (ck: any, modId: string) => {
    const chosen = answers[ck.id];
    if (chosen === undefined) return;
    const correct = chosen === ck.correctIndex;
    setFeedback({
      ...feedback,
      [ck.id]: correct ? `Correct! ${ck.explanation}` : `Review needed: ${ck.explanation}`,
    });
    await saveProgress('CHECK', modId, ck.id, correct ? 100 : 40, { chosen });
  };

  const submitModule00Lab = async (lab: any) => {
    const chosen = labAnswers[lab.id];
    if (!chosen) return;
    const correct = chosen === lab.expectedAnswer;
    setFeedback({
      ...feedback,
      [lab.id]: correct ? `Lab Passed! ${lab.explanation}` : `Not quite — ${lab.explanation}`,
    });
    await saveProgress('LAB', 'grc-m00', lab.id, correct ? 100 : 40, { chosen });
  };

  return (
    <div className="space-y-5">
      <div className="soc-panel-accent rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-400">
            <GraduationCap className="w-4 h-4" /> GRC 19 · Foundation-First GRC Learning Academy (12-Week Path)
          </div>
          <h1 className="text-2xl font-bold text-white mt-0.5">18 Modules · 72 Concepts (15-Section Format) · 54 Knowledge Checks</h1>
          <p className="text-xs text-slate-300 mt-1">
            SEE → UNDERSTAND → VISUALIZE → PRACTISE → TEST → VALIDATE → APPLY IN MERIDIAN FINTECH → DEMONSTRATE COMPETENCY
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setView('curriculum')} className={`px-3 py-1.5 rounded-md text-xs font-semibold border ${view === 'curriculum' ? 'bg-cyan-600 text-white border-cyan-500' : 'bg-slate-900 text-slate-300 border-slate-700'}`}>
            18-Module Curriculum
          </button>
          <button type="button" onClick={() => setView('module00')} className={`px-3 py-1.5 rounded-md text-xs font-semibold border ${view === 'module00' ? 'bg-cyan-600 text-white border-cyan-500' : 'bg-slate-900 text-slate-300 border-slate-700'}`}>
            Module 00: 2-Hr Beginner Lesson &amp; 7 Labs
          </button>
          <button type="button" onClick={() => setView('certifications')} className={`px-3 py-1.5 rounded-md text-xs font-semibold border ${view === 'certifications' ? 'bg-cyan-600 text-white border-cyan-500' : 'bg-slate-900 text-slate-300 border-slate-700'}`}>
            Certification Bridge (6 Pathways)
          </button>
        </div>
      </div>

      {/* Academy Progress Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-xs">
        <div className="soc-panel rounded-lg p-3"><div className="text-slate-400 text-[11px]">Modules</div><div className="text-xl font-bold font-mono text-white">{summary.totalModules}</div></div>
        <div className="soc-panel rounded-lg p-3"><div className="text-slate-400 text-[11px]">Core Concepts</div><div className="text-xl font-bold font-mono text-cyan-300">{summary.completedConcepts}/{summary.totalConcepts}</div></div>
        <div className="soc-panel rounded-lg p-3"><div className="text-slate-400 text-[11px]">Knowledge Checks</div><div className="text-xl font-bold font-mono text-emerald-300">{summary.completedChecks}/{summary.totalChecks}</div></div>
        <div className="soc-panel rounded-lg p-3"><div className="text-slate-400 text-[11px]">Simulators Passed</div><div className="text-xl font-bold font-mono text-amber-300">{summary.passedSimulators}/{summary.totalSimulators}</div></div>
        <div className="soc-panel rounded-lg p-3"><div className="text-slate-400 text-[11px]">GRC Readiness</div><div className="text-xl font-bold font-mono text-white">{summary.readinessPct}%</div></div>
      </div>

      {/* VIEW 1: 18-MODULE CURRICULUM */}
      {view === 'curriculum' && (
        <div className="grid grid-cols-1 xl:grid-cols-4 gap-4">
          {/* Module Selector Sidebar */}
          <div className="soc-panel rounded-xl p-3 space-y-1.5 max-h-[75vh] overflow-y-auto">
            {modules.map((m: any) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setSelectedModId(m.id);
                  setSelectedConceptIdx(0);
                }}
                className={`w-full text-left p-2.5 rounded-lg border transition-colors ${selectedModId === m.id ? 'bg-cyan-500/15 border-cyan-500/50 text-white' : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:bg-slate-800'}`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono text-cyan-400">
                  <span>{m.code} · {m.weekRange}</span>
                  <span>{m.durationMinutes}m</span>
                </div>
                <div className="text-xs font-bold mt-0.5">{m.title}</div>
                <div className="text-[10px] text-slate-500 mt-0.5">{m.phase}</div>
              </button>
            ))}
          </div>

          {/* Active Module & 15-Section Concept Studio */}
          <div className="xl:col-span-3 space-y-4">
            <div className="soc-panel rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] font-mono text-cyan-400">{mod.phase} · {mod.code} ({mod.weekRange})</div>
                  <h2 className="text-lg font-bold text-white">{mod.title}</h2>
                  <p className="text-xs text-slate-400">{mod.summary}</p>
                </div>
                <Link to={mod.linkedAppRoute} className="px-3 py-1.5 rounded bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white inline-flex items-center gap-1">
                  Open Live Workspace <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="flex flex-wrap gap-2">
                {mod.concepts.map((c: any, idx: number) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedConceptIdx(idx)}
                    className={`px-3 py-1.5 rounded-md text-xs border inline-flex items-center gap-1.5 ${
                      selectedConceptIdx === idx ? 'bg-blue-600/25 border-cyan-500 text-cyan-200 font-semibold' : 'bg-slate-900 border-slate-700 text-slate-300'
                    }`}
                  >
                    {isDone('CONCEPT', c.id) && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                    Concept {idx + 1}: {c.conceptTitle}
                  </button>
                ))}
              </div>
            </div>

            {/* 15-Section Concept Card */}
            {concept && (
              <div className="soc-panel rounded-xl p-5 space-y-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
                  <div>
                    <span className="font-mono text-[10px] text-cyan-400 uppercase">1. Concept Title</span>
                    <h3 className="text-base font-bold text-white">{concept.conceptTitle}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => saveProgress('CONCEPT', mod.id, concept.id, 100)}
                    className={`px-3 py-1.5 rounded text-xs font-semibold inline-flex items-center gap-1.5 ${
                      isDone('CONCEPT', concept.id) ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {isDone('CONCEPT', concept.id) ? 'Concept Completed' : 'Mark Concept Complete'}
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg bg-slate-900/90 border border-slate-800"><div className="text-[10px] font-mono text-cyan-400 uppercase">2. Learning Objective</div><p className="text-slate-200 mt-1">{concept.learningObjective}</p></div>
                  <div className="p-3 rounded-lg bg-slate-900/90 border border-slate-800"><div className="text-[10px] font-mono text-cyan-400 uppercase">3. Business Context</div><p className="text-slate-200 mt-1">{concept.businessContext}</p></div>
                  <div className="p-3 rounded-lg bg-slate-900/90 border border-slate-800"><div className="text-[10px] font-mono text-emerald-400 uppercase">4. Real-Life Enterprise Example</div><p className="text-slate-200 mt-1">{concept.realLifeExample}</p></div>
                  <div className="p-3 rounded-lg bg-slate-900/90 border border-slate-800"><div className="text-[10px] font-mono text-amber-400 uppercase">5. Daily-Life Analogy</div><p className="text-slate-200 mt-1">{concept.dailyLifeAnalogy}</p></div>
                </div>

                <div className="p-3 rounded-lg bg-slate-900/90 border border-cyan-500/30">
                  <div className="text-[10px] font-mono text-cyan-400 uppercase mb-2">6. Visual Workflow</div>
                  <div className="flex flex-wrap items-center gap-2">
                    {concept.visualWorkflow.map((w: string, i: number) => (
                      <React.Fragment key={i}>
                        <span className="px-2.5 py-1 rounded bg-slate-950 border border-cyan-500/40 text-cyan-200 font-mono text-[11px]">{w}</span>
                        {i < concept.visualWorkflow.length - 1 && <span className="text-slate-500">→</span>}
                      </React.Fragment>
                    ))}
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-slate-900/90 border border-slate-800 space-y-2">
                  <div><span className="text-[10px] font-mono text-cyan-400 uppercase">7. Detailed Explanation</span><p className="text-slate-200 mt-1 leading-relaxed">{concept.detailedExplanation}</p></div>
                  <div><span className="text-[10px] font-mono text-cyan-400 uppercase">8. Enterprise Application (Meridian FinTech)</span><p className="text-slate-300 mt-1">{concept.enterpriseApplication}</p></div>
                  <div><span className="text-[10px] font-mono text-cyan-400 uppercase">9. Practical Walkthrough</span><p className="text-slate-300 mt-1">{concept.practicalWalkthrough}</p></div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg bg-slate-900/90 border border-red-500/25">
                    <div className="text-[10px] font-mono text-red-400 uppercase">10. Common Mistakes</div>
                    <ul className="list-disc pl-4 mt-1 text-slate-300 space-y-1">{concept.commonMistakes.map((m: string, i: number) => <li key={i}>{m}</li>)}</ul>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-900/90 border border-slate-800 space-y-2">
                    <div><div className="text-[10px] font-mono text-cyan-400 uppercase">11. GRC Professional Responsibility</div><p className="text-slate-200 mt-1">{concept.grcProfessionalResponsibility}</p></div>
                    <div>
                      <div className="text-[10px] font-mono text-amber-400 uppercase">12. Interview Preparation</div>
                      {concept.interviewQuestions.map((iq: any, i: number) => (
                        <div key={i} className="mt-1"><strong className="text-white">Q: {iq.question}</strong><p className="text-slate-400 mt-0.5">A: {iq.modelAnswer}</p></div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg bg-slate-900/90 border border-cyan-500/30 space-y-2">
                    <div className="text-[10px] font-mono text-cyan-400 uppercase">13. Concept Knowledge Check</div>
                    <div className="font-semibold text-white">{concept.knowledgeCheck.question}</div>
                    <div className="space-y-1">
                      {concept.knowledgeCheck.options.map((opt: string, oi: number) => (
                        <label key={oi} className="flex items-center gap-2 p-1.5 rounded bg-slate-950/80 border border-slate-800 cursor-pointer">
                          <input type="radio" name={concept.knowledgeCheck.id} checked={answers[concept.knowledgeCheck.id] === oi} onChange={() => setAnswers({ ...answers, [concept.knowledgeCheck.id]: oi })} />
                          <span className="text-slate-200">{opt}</span>
                        </label>
                      ))}
                    </div>
                    <button type="button" onClick={() => submitCheck(concept.knowledgeCheck, mod.id)} className="px-3 py-1 rounded bg-cyan-600 hover:bg-cyan-500 text-white font-semibold">Check Answer</button>
                    {feedback[concept.knowledgeCheck.id] && <div className="text-[11px] text-emerald-300">{feedback[concept.knowledgeCheck.id]}</div>}
                  </div>

                  <div className="p-3 rounded-lg bg-slate-900/90 border border-slate-800 space-y-2">
                    <div>
                      <div className="text-[10px] font-mono text-emerald-400 uppercase">14. Practical Exercise</div>
                      <div className="font-semibold text-white mt-1">{concept.practicalExercise.title}</div>
                      <p className="text-slate-300 mt-0.5">{concept.practicalExercise.instructions}</p>
                      <Link to={concept.practicalExercise.route} className="inline-flex items-center gap-1 text-cyan-400 hover:underline mt-1">Launch Exercise Workspace <ArrowRight className="w-3 h-3" /></Link>
                    </div>
                    <div className="pt-2 border-t border-slate-800">
                      <div className="text-[10px] font-mono text-amber-400 uppercase">15. Key Takeaways</div>
                      <ul className="list-disc pl-4 mt-1 text-slate-300 space-y-0.5">{concept.keyTakeaways.map((kt: string, i: number) => <li key={i}>{kt}</li>)}</ul>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Module Knowledge Checks (3 per module => 54 total across 18 modules!) */}
            <div className="soc-panel rounded-xl p-4 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">{mod.code} Graded Knowledge Checks (3 Questions)</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {mod.checks.map((ck: any) => (
                  <div key={ck.id} className="p-3 rounded-lg bg-slate-900/90 border border-slate-800 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] text-cyan-400">{ck.id}</span>
                      {isDone('CHECK', ck.id) && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                    </div>
                    <div className="font-semibold text-white">{ck.question}</div>
                    <div className="space-y-1">
                      {ck.options.map((opt: string, oi: number) => (
                        <label key={oi} className="flex items-start gap-2 p-1.5 rounded bg-slate-950/70 border border-slate-800 cursor-pointer">
                          <input type="radio" name={ck.id} checked={answers[ck.id] === oi} onChange={() => setAnswers({ ...answers, [ck.id]: oi })} className="mt-0.5" />
                          <span className="text-slate-300">{opt}</span>
                        </label>
                      ))}
                    </div>
                    <button type="button" onClick={() => submitCheck(ck, mod.id)} className="w-full py-1.5 rounded bg-cyan-600 hover:bg-cyan-500 text-white font-semibold">Validate Answer</button>
                    {feedback[ck.id] && <div className="text-[11px] text-emerald-300">{feedback[ck.id]}</div>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: MODULE 00 — 2-HOUR BEGINNER LESSON & 7 LABS */}
      {view === 'module00' && module00 && (
        <div className="space-y-5">
          <div className="soc-panel rounded-xl p-5 space-y-3">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-cyan-400" /> Module 00: Welcome to GRC — 14 Foundational Beginner Topics (Meridian FinTech Online Banking Portal Case)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {(module00.beginnerTopics || []).map((t: any) => (
                <div key={t.number} className="p-3.5 rounded-lg bg-slate-900/90 border border-slate-800 text-xs space-y-1">
                  <div className="font-bold text-cyan-300">{t.number}. {t.topic}</div>
                  <p className="text-slate-200">{t.explanation}</p>
                  <p className="text-[11px] text-emerald-300/90"><strong>Meridian FinTech Portal Case:</strong> {t.meridianCase}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="soc-panel rounded-xl p-5 space-y-3">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <FlaskConical className="w-5 h-5 text-amber-400" /> Module 00 Hands-On Beginner Labs (All 7 Required Labs — Persisted Validation)
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {(module00.module00Labs || []).map((lab: any) => (
                <div key={lab.id} className="p-4 rounded-lg bg-slate-900/90 border border-slate-800 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-amber-300 font-bold">Lab {lab.number}: {lab.title}</span>
                    {isDone('LAB', lab.id) && <span className="text-emerald-400 font-mono text-[10px] font-bold">PASSED</span>}
                  </div>
                  <div className="text-slate-300">{lab.prompt}</div>
                  <div className="space-y-1">
                    {(lab.options || []).map((opt: string) => (
                      <label key={opt} className="flex items-start gap-2 p-1.5 rounded bg-slate-950/70 border border-slate-800 cursor-pointer">
                        <input type="radio" name={lab.id} checked={labAnswers[lab.id] === opt} onChange={() => setLabAnswers({ ...labAnswers, [lab.id]: opt })} className="mt-0.5" />
                        <span className="text-slate-200">{opt}</span>
                      </label>
                    ))}
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <button type="button" onClick={() => submitModule00Lab(lab)} className="px-3 py-1.5 rounded bg-cyan-600 hover:bg-cyan-500 text-white font-semibold">Validate Lab</button>
                    <Link to={lab.linkedRoute} className="text-cyan-400 hover:underline inline-flex items-center gap-1">Practice Live <ArrowRight className="w-3 h-3" /></Link>
                  </div>
                  {feedback[lab.id] && <div className="text-[11px] text-emerald-300">{feedback[lab.id]}</div>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 3: CERTIFICATION BRIDGE */}
      {view === 'certifications' && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/40 text-xs text-amber-200 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
            <div><strong>Important Certification Disclaimer:</strong> {certificationBridge.disclaimer}</div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {certificationBridge.pathways.map((cp: any) => (
              <div key={cp.id} className="soc-panel rounded-xl p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-cyan-400 font-bold">{cp.body}</span>
                  <Award className="w-4 h-4 text-amber-400" />
                </div>
                <h3 className="text-base font-bold text-white">{cp.name}</h3>
                <div className="text-slate-300"><strong>Target Roles:</strong> {cp.targetRole}</div>
                <div className="text-slate-300"><strong>Knowledge &amp; Syllabus Alignment:</strong> {cp.knowledgeCovered}</div>
                <div className="text-slate-400"><strong>Exam Prep Focus:</strong> {cp.examPrepFocus}</div>
                <div className="text-amber-200/90"><strong>Formal Eligibility:</strong> {cp.formalEligibility}</div>
                <div className="flex flex-wrap gap-1 pt-1">
                  {cp.mappedModules.map((mm: string) => <span key={mm} className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 font-mono text-[10px] text-cyan-300">{mm}</span>)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
