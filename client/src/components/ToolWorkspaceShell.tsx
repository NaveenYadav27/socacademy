import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Terminal,
  FlaskConical,
  BookOpen,
  ClipboardCheck,
  CheckCircle2,
  ExternalLink,
  HelpCircle,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { SimulatedTag } from './Badges';

interface ToolWorkspaceShellProps {
  toolId: string;
  opsLink?: { to: string; label: string };
  children: React.ReactNode;
}

export const ToolWorkspaceShell: React.FC<ToolWorkspaceShellProps> = ({ toolId, opsLink, children }) => {
  const [meta, setMeta] = useState<any>(null);
  const [tab, setTab] = useState<'workbench' | 'labs' | 'guide' | 'assessment'>('workbench');
  const [labNotes, setLabNotes] = useState<Record<string, string>>({});
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizResult, setQuizResult] = useState<any>(null);
  const [msg, setMsg] = useState('');

  const loadMeta = useCallback(async () => {
    const res = await apiFetch(`/tools/catalog/${toolId}`);
    setMeta(res);
    if (res.assessment?.answers) setQuizAnswers(res.assessment.answers);
  }, [toolId]);

  useEffect(() => {
    setTab('workbench');
    setQuizResult(null);
    setMsg('');
    loadMeta();
  }, [toolId, loadMeta]);

  const validateLab = async (labId: string) => {
    const res = await apiFetch(`/tools/${toolId}/labs/${labId}/complete`, {
      method: 'POST',
      body: JSON.stringify({
        evidenceNotes: labNotes[labId] || 'Completed inside interactive browser tool workbench.',
        actionPerformed: `Validated ${labId}`,
      }),
    });
    setMsg(`Lab PASSED (${res.score}%): ${res.expectedOutcome}`);
    await loadMeta();
  };

  const submitAssessment = async () => {
    const res = await apiFetch(`/tools/${toolId}/assessment`, {
      method: 'POST',
      body: JSON.stringify({ answers: quizAnswers }),
    });
    setQuizResult(res);
    setMsg(`Tool Assessment Saved: ${res.score}% (${res.passed ? 'PASSED' : 'REVIEW NEEDED'})`);
    await loadMeta();
  };

  const tool = meta?.tool;
  const doneLabsCount = tool
    ? tool.labs.filter((l: any) => meta.labProgressMap?.[l.id]?.status === 'PASSED').length
    : 0;

  return (
    <div className="space-y-4">
      {/* Unified Tool Header */}
      <div className="soc-panel-accent rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-400">
            <Terminal className="w-4 h-4" />
            <span>SOC TOOLING LAB ENVIRONMENT</span>
            <SimulatedTag />
            {tool && (
              <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-emerald-300">
                Labs {doneLabsCount}/{tool.labs.length} · Quiz {meta?.assessment?.score ?? 0}%
              </span>
            )}
          </div>
          <h1 className="text-xl font-bold text-white mt-0.5">{tool?.name || 'Loading Tool Lab...'}</h1>
          <p className="text-xs text-slate-400 mt-0.5">{tool?.tagline}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {opsLink && (
            <Link
              to={opsLink.to}
              className="px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold inline-flex items-center gap-1"
            >
              <ExternalLink className="w-3.5 h-3.5" /> {opsLink.label}
            </Link>
          )}
          <Link
            to="/tools"
            className="px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200"
          >
            All Tools & Scenarios
          </Link>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-2">
        {[
          { id: 'workbench', label: 'Interactive Tool Workbench', icon: Terminal },
          { id: 'labs', label: `Guided Practical Labs (${doneLabsCount}/${tool?.labs?.length || 0})`, icon: FlaskConical },
          { id: 'guide', label: 'Architecture, Use Cases & SOC Lead Interview Guide', icon: BookOpen },
          { id: 'assessment', label: `Practical Assessment (${meta?.assessment?.passed ? 'PASSED' : 'Quiz'})`, icon: ClipboardCheck },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id as any)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors ${
                tab === t.id
                  ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/50'
                  : 'bg-slate-900/75 text-slate-400 border-slate-800 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {msg && (
        <div className="p-2.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-200">
          {msg}
        </div>
      )}

      {tab === 'workbench' && <div>{children}</div>}

      {tab === 'labs' && tool && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {tool.labs.map((lab: any, idx: number) => {
            const done = meta.labProgressMap?.[lab.id]?.status === 'PASSED';
            return (
              <div
                key={lab.id}
                className={`rounded-xl p-4 border space-y-3 ${
                  done ? 'bg-emerald-500/5 border-emerald-500/40' : 'soc-panel'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono font-bold text-cyan-300">LAB {idx + 1} · {lab.title}</span>
                  {done ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                      <CheckCircle2 className="w-3 h-3" /> PASSED (100%)
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono text-slate-500">PENDING</span>
                  )}
                </div>
                <p className="text-xs text-slate-300">{lab.scenario}</p>
                <ol className="list-decimal pl-4 space-y-1 text-xs text-slate-200">
                  {lab.instructions.map((s: string, i: number) => <li key={i}>{s}</li>)}
                </ol>
                {lab.sampleAction && (
                  <pre className="p-2 rounded bg-slate-950 border border-slate-800 text-[11px] font-mono text-cyan-300 overflow-x-auto">
                    {lab.sampleAction}
                  </pre>
                )}
                <div className="text-[11px] text-emerald-300/90">
                  <strong>Expected Outcome:</strong> {lab.expectedOutcome}
                </div>
                <input
                  value={labNotes[lab.id] || ''}
                  onChange={(e) => setLabNotes((prev) => ({ ...prev, [lab.id]: e.target.value }))}
                  placeholder={`Document investigation findings (${lab.validationHint})...`}
                  className="w-full px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white"
                />
                <div className="flex gap-2">
                  <button
                    onClick={() => setTab('workbench')}
                    className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 border border-slate-700"
                  >
                    Open Workbench
                  </button>
                  <button
                    onClick={() => validateLab(lab.id)}
                    className="flex-1 py-1.5 px-3 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                  >
                    Validate & Save Lab Result
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'guide' && tool && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="soc-panel rounded-xl p-4 space-y-2 text-xs">
              <div className="text-[11px] font-mono uppercase text-cyan-400">Beginner Concepts & Architecture</div>
              <p className="text-slate-200 leading-relaxed">{tool.beginnerConcepts}</p>
              <div className="p-2.5 rounded bg-slate-950 border border-slate-800 font-mono text-[11px] text-indigo-300 mt-2">
                {tool.architecture}
              </div>
            </div>
            <div className="soc-panel rounded-xl p-4 space-y-2 text-xs">
              <div className="text-[11px] font-mono uppercase text-emerald-400">Key Tool Components</div>
              <div className="space-y-1.5">
                {tool.components.map((c: any, i: number) => (
                  <div key={i} className="p-2 rounded bg-slate-900/75 border border-slate-800">
                    <span className="font-bold text-white">{c.name}:</span> <span className="text-slate-300">{c.role}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
            <div className="soc-panel rounded-xl p-4 space-y-2">
              <div className="text-[11px] font-mono uppercase text-cyan-400">Real Enterprise Use Cases</div>
              <ul className="list-disc pl-4 space-y-1 text-slate-200">
                {tool.enterpriseUseCases.map((u: string, i: number) => <li key={i}>{u}</li>)}
              </ul>
            </div>
            <div className="soc-panel rounded-xl p-4 space-y-2">
              <div className="text-[11px] font-mono uppercase text-indigo-300">Guided Demonstration</div>
              <ol className="list-decimal pl-4 space-y-1 text-slate-200">
                {tool.guidedDemoSteps.map((s: string, i: number) => <li key={i}>{s}</li>)}
              </ol>
            </div>
            <div className="soc-panel-accent rounded-xl p-4 space-y-2">
              <div className="text-[11px] font-mono uppercase text-emerald-400">SOC Lead Responsibilities</div>
              <ul className="list-disc pl-4 space-y-1 text-slate-100">
                {tool.socLeadResponsibilities.map((r: string, i: number) => <li key={i}>{r}</li>)}
              </ul>
            </div>
          </div>

          <div className="soc-panel rounded-xl p-4 space-y-3 text-xs">
            <div className="text-[11px] font-mono uppercase text-amber-300 flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5" /> Tool-Specific SOC Lead Interview Questions
            </div>
            {tool.interviewQuestions.map((iq: any, i: number) => (
              <div key={i} className="p-3 rounded-lg bg-slate-900/75 border border-slate-800 space-y-1">
                <div className="font-bold text-white">Q: {iq.q}</div>
                <div className="text-slate-300 leading-relaxed"><strong className="text-emerald-400">Model Answer:</strong> {iq.a}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'assessment' && tool && (
        <div className="soc-panel rounded-xl p-5 space-y-4">
          <div className="text-xs font-mono uppercase text-cyan-400">Persisted Practical Tool Assessment ({tool.name})</div>
          {tool.assessment.map((q: any, idx: number) => {
            const qr = quizResult?.results?.find((r: any) => r.questionId === q.id);
            return (
              <div key={q.id} className="p-3.5 rounded-lg bg-slate-900/80 border border-slate-800 space-y-2">
                <div className="text-xs font-bold text-white">{idx + 1}. {q.question}</div>
                <div className="space-y-1.5">
                  {q.options.map((opt: string, oIdx: number) => (
                    <label
                      key={oIdx}
                      className={`flex items-start gap-2 p-2 rounded border text-xs cursor-pointer ${
                        quizAnswers[q.id] === oIdx
                          ? 'bg-cyan-500/15 border-cyan-500/50 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-300'
                      }`}
                    >
                      <input
                        type="radio"
                        name={q.id}
                        checked={quizAnswers[q.id] === oIdx}
                        onChange={() => setQuizAnswers((prev) => ({ ...prev, [q.id]: oIdx }))}
                        className="mt-0.5"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
                {qr && (
                  <div className={`p-2 rounded text-xs ${qr.isCorrect ? 'bg-emerald-500/15 text-emerald-300' : 'bg-red-500/15 text-red-300'}`}>
                    {qr.isCorrect ? 'Correct: ' : 'Explanation: '} {qr.explanation}
                  </div>
                )}
              </div>
            );
          })}
          <button
            onClick={submitAssessment}
            className="px-4 py-2 rounded-md bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold"
          >
            Submit Tool Assessment
          </button>
        </div>
      )}
    </div>
  );
};
