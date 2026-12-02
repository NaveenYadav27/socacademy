import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Terminal,
  AlertTriangle,
  Brain,
  HelpCircle,
  ClipboardCheck,
  Sparkles,
  FlaskConical,
} from 'lucide-react';
import { apiFetch } from '../../api/client';
import { VisualDiagramEngine } from '../../components/VisualDiagramEngine';

interface Props {
  subsection: string;
  heading: string;
  subheading: string;
}

export const AcademyModuleStudioPage: React.FC<Props> = ({ subsection, heading, subheading }) => {
  const [data, setData] = useState<any>(null);
  const [activeModuleId, setActiveModuleId] = useState<string>('');
  const [activeConceptId, setActiveConceptId] = useState<string>('');
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizResult, setQuizResult] = useState<any>(null);
  const [exerciseNotes, setExerciseNotes] = useState('');
  const [exerciseDone, setExerciseDone] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const load = useCallback(async () => {
    const res = await apiFetch(`/academy/subsection/${subsection}`);
    setData(res);
    const firstMod = res.modules?.[0];
    if (firstMod) {
      setActiveModuleId((prev) => (res.modules.some((m: any) => m.id === prev) ? prev : firstMod.id));
    }
  }, [subsection]);

  useEffect(() => {
    setData(null);
    setActiveModuleId('');
    setActiveConceptId('');
    setQuizResult(null);
    setStatusMsg('');
    load();
  }, [subsection, load]);

  const activeModule = data?.modules?.find((m: any) => m.id === activeModuleId) || data?.modules?.[0];

  useEffect(() => {
    if (!activeModule) return;
    if (!activeModule.concepts.some((c: any) => c.id === activeConceptId)) {
      const firstC = activeModule.concepts[0];
      if (firstC) setActiveConceptId(firstC.id);
    }
  }, [activeModule, activeConceptId]);

  const activeConcept = activeModule?.concepts?.find((c: any) => c.id === activeConceptId) || activeModule?.concepts?.[0];

  useEffect(() => {
    if (!activeConcept || !data) return;
    const saved = data.conceptProgressMap?.[activeConcept.id];
    setQuizAnswers(saved ? JSON.parse(saved.quiz_answers_json || '{}') : {});
    setExerciseDone(Boolean(saved?.exercise_completed));
    setExerciseNotes(saved?.exercise_notes || '');
    setQuizResult(null);
    setStatusMsg('');
  }, [activeConcept?.id, data]);

  const submitProgress = async (markExerciseDone?: boolean) => {
    if (!activeConcept) return;
    const nextEx = markExerciseDone !== undefined ? markExerciseDone : exerciseDone;
    const res = await apiFetch(`/academy/concepts/${activeConcept.id}/progress`, {
      method: 'POST',
      body: JSON.stringify({
        answers: quizAnswers,
        exerciseCompleted: nextEx,
        exerciseNotes,
      }),
    });
    setQuizResult(res);
    setExerciseDone(res.exerciseCompleted);
    setStatusMsg(
      res.status === 'COMPLETED'
        ? `Concept COMPLETED! Quiz Score: ${res.quizScore}% + Practical Exercise verified.`
        : `Progress saved! Quiz Score: ${res.quizScore}% (${res.passedQuiz ? 'Quiz Passed — mark Practical Exercise done to complete concept' : 'Score >=70% on Quiz + complete Practical Exercise to finish concept'}).`
    );
    await load();
  };

  if (!data || !activeModule || !activeConcept) {
    return <div className="p-8 text-sm text-slate-400">Loading {heading} curriculum studio...</div>;
  }

  const savedProg = data.conceptProgressMap?.[activeConcept.id];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="soc-panel-accent rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-400">
            <BookOpen className="w-4 h-4" />
            SOC LEAD ACADEMY · {activeModule.code} · {activeModule.levelName}
          </div>
          <h1 className="text-2xl font-bold text-white mt-0.5">{heading}</h1>
          <p className="text-xs text-slate-400 mt-1">{subheading}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={activeModule.linkedOpsRoute}
            className="px-3.5 py-2 rounded-md bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5" /> {activeModule.linkedOpsLabel}
          </Link>
          <Link
            to="/academy/labs"
            className="px-3 py-2 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <FlaskConical className="w-3.5 h-3.5" /> Module Practical Labs ({data.labs.length})
          </Link>
        </div>
      </div>

      {/* Module & Concept Selector Tabs (when a subsection spans multiple modules/concepts) */}
      <div className="flex flex-wrap items-center gap-2">
        {data.modules.map((m: any) => (
          <button
            key={m.id}
            onClick={() => setActiveModuleId(m.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
              activeModule.id === m.id
                ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/50'
                : 'bg-slate-900/75 text-slate-400 border-slate-800 hover:text-white'
            }`}
          >
            {m.code}: {m.title}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-3">
        {activeModule.concepts.map((c: any, idx: number) => {
          const prog = data.conceptProgressMap?.[c.id];
          const isDone = prog?.status === 'COMPLETED';
          return (
            <button
              key={c.id}
              onClick={() => setActiveConceptId(c.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 border ${
                activeConcept.id === c.id
                  ? 'bg-blue-600/25 text-white border-cyan-400/60'
                  : 'bg-slate-900/70 text-slate-300 border-slate-800 hover:border-slate-700'
              }`}
            >
              {isDone && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
              <span>Concept {idx + 1}: {c.title}</span>
            </button>
          );
        })}
      </div>

      {statusMsg && (
        <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-200">
          {statusMsg}
        </div>
      )}

      {/* ====================================================================
          COMPLETE 15-SECTION STRUCTURED LEARNING EXPERIENCE
          ==================================================================== */}
      <div className="space-y-4">
        {/* 1. Concept Title & 2. Learning Objective */}
        <div className="soc-panel rounded-xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-cyan-400">
              1 · Concept Title & 2 · Learning Objective
            </span>
            <span className={`text-[11px] font-mono px-2.5 py-0.5 rounded border ${
              savedProg?.status === 'COMPLETED'
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
            }`}>
              {savedProg?.status === 'COMPLETED' ? `COMPLETED (Quiz ${savedProg.quiz_score}%)` : 'IN PROGRESS'}
            </span>
          </div>
          <h2 className="text-xl font-bold text-white">{activeConcept.title}</h2>
          <div className="p-3 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-xs text-cyan-100 leading-relaxed">
            <strong className="text-cyan-300">Learning Objective:</strong> {activeConcept.learningObjective}
          </div>
        </div>

        {/* 3. Why It Matters, 4. Real-World Enterprise Example, 5. Daily-Life Analogy */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="soc-panel rounded-xl p-4 space-y-1.5">
            <div className="text-[11px] font-mono uppercase text-cyan-400">3 · Why This Matters to an SOC Lead</div>
            <p className="text-xs text-slate-200 leading-relaxed">{activeConcept.whyItMattersToSocLead}</p>
          </div>
          <div className="soc-panel rounded-xl p-4 space-y-1.5">
            <div className="text-[11px] font-mono uppercase text-emerald-400">4 · Real-World Enterprise Example</div>
            <p className="text-xs text-slate-200 leading-relaxed">{activeConcept.realWorldExample}</p>
          </div>
          <div className="soc-panel rounded-xl p-4 space-y-1.5">
            <div className="text-[11px] font-mono uppercase text-indigo-300">5 · Daily-Life Analogy</div>
            <p className="text-xs text-slate-200 leading-relaxed">{activeConcept.dailyLifeAnalogy}</p>
          </div>
        </div>

        {/* 6. Interactive Architecture or Workflow Visualization */}
        <div>
          <div className="text-[11px] font-mono uppercase text-cyan-400 mb-1.5">6 · Architecture & Workflow Visualization</div>
          <VisualDiagramEngine diagramType={activeConcept.diagramType} caption={activeConcept.diagramCaption} />
        </div>

        {/* 7. Technical Explanation & 8. Tool-Specific Demonstration */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <div className="xl:col-span-7 soc-panel rounded-xl p-5 space-y-2">
            <div className="text-[11px] font-mono uppercase text-cyan-400">7 · Deep Technical Explanation</div>
            <div className="text-xs text-slate-200 leading-relaxed whitespace-pre-line">
              {activeConcept.technicalExplanation}
            </div>
          </div>

          <div className="xl:col-span-5 soc-panel rounded-xl p-5 space-y-3">
            <div className="text-[11px] font-mono uppercase text-indigo-300 flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5" /> 8 · Tool-Specific Demonstration ({activeConcept.toolDemonstration.toolName})
            </div>
            <div className="text-xs text-slate-300">{activeConcept.toolDemonstration.scenario}</div>
            <pre className="p-3 rounded-lg bg-[#050912] border border-slate-800 text-[11px] font-mono text-cyan-300 overflow-x-auto whitespace-pre-wrap">
              {activeConcept.toolDemonstration.commandOrQuery}
            </pre>
            <div className="p-2.5 rounded bg-slate-900/80 border border-slate-800 text-xs text-slate-300">
              <strong className="text-emerald-400">Interpretation:</strong> {activeConcept.toolDemonstration.outputInterpretation}
            </div>
          </div>
        </div>

        {/* 9. Practical Walkthrough, 10. Common Mistakes, 11. SOC Lead Decision Perspective */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="soc-panel rounded-xl p-4 space-y-2">
            <div className="text-[11px] font-mono uppercase text-cyan-400">9 · Practical Walkthrough</div>
            <ol className="list-decimal pl-4 space-y-1.5 text-xs text-slate-200">
              {activeConcept.practicalWalkthrough.map((step: string, i: number) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </div>
          <div className="soc-panel rounded-xl p-4 space-y-2 border-red-500/25">
            <div className="text-[11px] font-mono uppercase text-red-400 flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5" /> 10 · Common Operational Mistakes
            </div>
            <ul className="list-disc pl-4 space-y-1.5 text-xs text-red-100/90">
              {activeConcept.commonMistakes.map((m: string, i: number) => (
                <li key={i}>{m}</li>
              ))}
            </ul>
          </div>
          <div className="soc-panel-accent rounded-xl p-4 space-y-2">
            <div className="text-[11px] font-mono uppercase text-emerald-400 flex items-center gap-1">
              <Brain className="w-3.5 h-3.5" /> 11 · SOC Lead Decision-Making Perspective
            </div>
            <p className="text-xs text-slate-100 leading-relaxed">{activeConcept.socLeadDecisionPerspective}</p>
          </div>
        </div>

        {/* 12. Interview Questions */}
        <div className="soc-panel rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-[11px] font-mono uppercase text-indigo-300 flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5" /> 12 · Concept Interview Preparation
            </div>
            <Link to="/academy/interview" className="text-xs text-cyan-400 hover:underline">Open Full Mock Interview Engine →</Link>
          </div>
          {activeConcept.interviewQuestions.map((iq: any, i: number) => (
            <div key={i} className="p-3.5 rounded-lg bg-slate-900/75 border border-slate-800 space-y-2 text-xs">
              <div className="font-bold text-white">Q: {iq.question}</div>
              <div className="text-amber-300/90"><strong>What the interviewer is testing:</strong> {iq.whatIsTested}</div>
              <div className="text-slate-200 leading-relaxed"><strong className="text-emerald-400">Model Answer:</strong> {iq.modelAnswer}</div>
            </div>
          ))}
        </div>

        {/* 13. Knowledge Assessment & 14. Practical Exercise */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <div className="xl:col-span-7 soc-panel rounded-xl p-5 space-y-4">
            <div className="text-[11px] font-mono uppercase text-cyan-400 flex items-center gap-1.5">
              <ClipboardCheck className="w-3.5 h-3.5" /> 13 · Knowledge Assessment (Persisted Score)
            </div>

            {activeConcept.assessmentQuestions.map((q: any, qIdx: number) => {
              const qRes = quizResult?.questionResults?.find((r: any) => r.questionId === q.id);
              return (
                <div key={q.id} className="p-3.5 rounded-lg bg-slate-900/80 border border-slate-800 space-y-2">
                  <div className="text-xs font-semibold text-white">{qIdx + 1}. {q.question}</div>
                  <div className="space-y-1.5">
                    {q.options.map((opt: string, optIdx: number) => (
                      <label
                        key={optIdx}
                        className={`flex items-start gap-2 p-2 rounded border text-xs cursor-pointer transition-colors ${
                          quizAnswers[q.id] === optIdx
                            ? 'bg-cyan-500/15 border-cyan-500/50 text-white'
                            : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <input
                          type="radio"
                          name={q.id}
                          checked={quizAnswers[q.id] === optIdx}
                          onChange={() => setQuizAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                          className="mt-0.5"
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                  {qRes && (
                    <div className={`p-2 rounded text-xs ${qRes.isCorrect ? 'bg-emerald-500/15 text-emerald-300' : 'bg-red-500/15 text-red-300'}`}>
                      {qRes.isCorrect ? 'Correct: ' : 'Review: '} {qRes.explanation}
                    </div>
                  )}
                </div>
              );
            })}

            <button
              onClick={() => submitProgress()}
              className="px-4 py-2 rounded-md bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold"
            >
              Submit Assessment & Save Score
            </button>
          </div>

          <div className="xl:col-span-5 soc-panel-accent rounded-xl p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="text-[11px] font-mono uppercase text-emerald-400">14 · Practical Exercise (Linked to Live SOC LEAD OS)</div>
              <h3 className="text-sm font-bold text-white">{activeConcept.practicalExercise.title}</h3>
              <p className="text-xs text-slate-300 leading-relaxed">{activeConcept.practicalExercise.instructions}</p>
              <div className="p-2.5 rounded bg-slate-950 border border-slate-800 text-[11px] font-mono text-cyan-300">
                Target Record: {activeConcept.practicalExercise.linkedRecordHint}
              </div>

              <Link
                to={activeConcept.practicalExercise.linkedRoute}
                className="w-full py-2 px-3 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Launch {activeConcept.practicalExercise.linkedModuleName}
              </Link>

              <div>
                <label className="block text-[10px] font-mono text-slate-400 mb-1">
                  Document Your Operational Findings / Deliverable ({activeConcept.practicalExercise.expectedDeliverable})
                </label>
                <textarea
                  rows={3}
                  value={exerciseNotes}
                  onChange={(e) => setExerciseNotes(e.target.value)}
                  placeholder="Record what you observed, assigned, escalated, or verified in the live SOC module..."
                  className="w-full px-2.5 py-2 text-xs rounded bg-slate-950 border border-slate-700 text-white"
                />
              </div>
            </div>

            <button
              onClick={() => submitProgress(true)}
              className="w-full py-2.5 px-4 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" /> Mark Practical Exercise Completed & Sync Progress
            </button>
          </div>
        </div>

        {/* 15. Key Takeaways */}
        <div className="soc-panel rounded-xl p-4 space-y-2">
          <div className="text-[11px] font-mono uppercase text-cyan-400 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> 15 · Key SOC Lead Takeaways
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {activeConcept.keyTakeaways.map((kt: string, i: number) => (
              <div key={i} className="p-3 rounded-lg bg-slate-900/75 border border-slate-800 text-xs text-slate-200 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{kt}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
