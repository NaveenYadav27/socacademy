import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  FlaskConical,
  Trophy,
  ExternalLink,
  CheckCircle2,
  XCircle,
  Lightbulb,
  Play,
  RefreshCw,
} from 'lucide-react';
import { apiFetch } from '../../api/client';
import { StatusBadge } from '../../components/Badges';

export const AcademyLabsPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [mode, setMode] = useState<'labs' | 'capstone'>('labs');
  const [selectedLabId, setSelectedLabId] = useState<string>('lab-00');
  const [selectedOption, setSelectedOption] = useState<string>('');
  const [learnerNotes, setLearnerNotes] = useState<string>('');
  const [revealedHints, setRevealedHints] = useState<number>(0);
  const [validationResult, setValidationResult] = useState<any>(null);
  const [capstoneResult, setCapstoneResult] = useState<any>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await apiFetch('/academy/labs');
    setData(res);
    if (res.latestCapstone) setCapstoneResult(res.latestCapstone);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const selectedLab = data?.labs?.find((l: any) => l.id === selectedLabId) || data?.labs?.[0];

  useEffect(() => {
    if (!selectedLab || !data) return;
    const prev = data.submissions?.[selectedLab.id];
    const savedResp = prev ? JSON.parse(prev.learner_response_json || '{}') : {};
    setSelectedOption(savedResp.selectedOptionId || '');
    setLearnerNotes(savedResp.learnerNotes || '');
    setRevealedHints(0);
    setValidationResult(null);
  }, [selectedLab?.id]);

  const runLabValidation = async () => {
    if (!selectedLab) return;
    setBusy(true);
    try {
      const res = await apiFetch(`/academy/labs/${selectedLab.id}/validate`, {
        method: 'POST',
        body: JSON.stringify({
          selectedOptionId: selectedOption,
          learnerNotes,
          hintsUsed: revealedHints,
        }),
      });
      setValidationResult(res);
      await load();
    } finally {
      setBusy(false);
    }
  };

  const evaluateCapstone = async () => {
    setBusy(true);
    try {
      const res = await apiFetch('/academy/capstone/evaluate', { method: 'POST' });
      setCapstoneResult(res.capstone);
      await load();
    } finally {
      setBusy(false);
    }
  };

  if (!data || !selectedLab) return <div className="p-8 text-sm text-slate-400">Loading Practical Scenario Labs & Capstone Engine...</div>;

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-400">
            <FlaskConical className="w-4 h-4" />
            SOC LEAD ACADEMY · Practical Scenario Labs & Module 13 Enterprise Capstone
          </div>
          <h1 className="text-xl font-bold text-white mt-0.5">Live Cross-Module Hands-On Labs & 12-Step Shift Simulation</h1>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setMode('labs')}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold border inline-flex items-center gap-1.5 ${
              mode === 'labs' ? 'bg-cyan-600 text-white border-cyan-500' : 'bg-slate-900 text-slate-300 border-slate-700'
            }`}
          >
            <FlaskConical className="w-3.5 h-3.5" /> 12 Module Practical Labs
          </button>
          <button
            onClick={() => setMode('capstone')}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold border inline-flex items-center gap-1.5 ${
              mode === 'capstone' ? 'bg-amber-600 text-white border-amber-500' : 'bg-slate-900 text-amber-300 border-amber-500/40'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" /> Module 13 · Enterprise Capstone (12 Steps)
          </button>
        </div>
      </div>

      {mode === 'labs' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          {/* Lab List */}
          <div className="xl:col-span-4 soc-panel rounded-xl p-3 max-h-[78vh] overflow-y-auto space-y-2">
            {data.labs.map((lab: any) => {
              const sub = data.submissions?.[lab.id];
              return (
                <button
                  key={lab.id}
                  onClick={() => setSelectedLabId(lab.id)}
                  className={`w-full text-left p-3 rounded-lg border transition-colors ${
                    selectedLab.id === lab.id
                      ? 'bg-cyan-500/15 border-cyan-500/50'
                      : 'bg-slate-900/75 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-mono text-xs font-bold text-cyan-300">{lab.code}</span>
                    {sub ? (
                      <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${
                        sub.status === 'PASSED'
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                          : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                      }`}>
                        {sub.status} ({sub.score}%)
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono text-slate-500">{lab.difficulty}</span>
                    )}
                  </div>
                  <div className="text-xs font-semibold text-white leading-snug">{lab.title}</div>
                  <div className="text-[10px] font-mono text-slate-400 mt-1">~{lab.estimatedMinutes} min · {lab.linkedOpsLabel}</div>
                </button>
              );
            })}
          </div>

          {/* Active Practical Lab Workspace */}
          <div className="xl:col-span-8 soc-panel rounded-xl p-5 max-h-[78vh] overflow-y-auto space-y-4">
            <div className="border-b border-slate-800 pb-3 flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-bold text-cyan-300">{selectedLab.code}</span>
                  <StatusBadge status={selectedLab.difficulty} />
                  {data.submissions?.[selectedLab.id] && <StatusBadge status={data.submissions[selectedLab.id].status} />}
                </div>
                <h2 className="text-base font-bold text-white mt-1">{selectedLab.title}</h2>
              </div>
              <Link
                to={selectedLab.linkedOpsRoute}
                className="px-3.5 py-2 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" /> {selectedLab.linkedOpsLabel}
              </Link>
            </div>

            {/* Scenario, Environment, Initial State */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-slate-900/75 border border-slate-800">
                <div className="text-[10px] font-mono uppercase text-cyan-400 mb-1">Business Scenario</div>
                <p className="text-slate-200 leading-relaxed">{selectedLab.businessScenario}</p>
              </div>
              <div className="p-3 rounded-lg bg-slate-900/75 border border-slate-800">
                <div className="text-[10px] font-mono uppercase text-indigo-300 mb-1">Environment Description</div>
                <p className="text-slate-200 leading-relaxed">{selectedLab.environmentDescription}</p>
              </div>
              <div className="p-3 rounded-lg bg-slate-900/75 border border-slate-800">
                <div className="text-[10px] font-mono uppercase text-amber-300 mb-1">Initial State</div>
                <p className="text-slate-200 leading-relaxed">{selectedLab.initialState}</p>
              </div>
            </div>

            {/* Objectives & Step-by-Step Instructions */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-slate-900/75 border border-slate-800">
                <div className="text-[10px] font-mono uppercase text-emerald-400 mb-1.5">Task Objectives</div>
                <ul className="list-disc pl-4 space-y-1 text-slate-200">
                  {selectedLab.taskObjectives.map((obj: string, i: number) => <li key={i}>{obj}</li>)}
                </ul>
              </div>
              <div className="p-3 rounded-lg bg-slate-900/75 border border-slate-800">
                <div className="text-[10px] font-mono uppercase text-cyan-400 mb-1.5">Execution Instructions</div>
                <ol className="list-decimal pl-4 space-y-1 text-slate-200">
                  {selectedLab.instructions.map((ins: string, i: number) => <li key={i}>{ins}</li>)}
                </ol>
              </div>
            </div>

            {selectedLab.simulationConfig.codeOrQueryTemplate && (
              <div className="p-3 rounded-lg bg-[#050912] border border-slate-800">
                <div className="text-[10px] font-mono uppercase text-indigo-400 mb-1">Interactive Reference Query / Automation Script</div>
                <pre className="text-[11px] font-mono text-cyan-300 overflow-x-auto whitespace-pre-wrap">
                  {selectedLab.simulationConfig.codeOrQueryTemplate}
                </pre>
              </div>
            )}

            {/* Interactive Decision & Operational Verification */}
            <div className="p-4 rounded-lg bg-slate-900/80 border border-cyan-500/35 space-y-3">
              <div className="text-xs font-bold text-cyan-300">Interactive SOC Lead Simulation Decision</div>
              <p className="text-xs text-white leading-relaxed whitespace-pre-line">{selectedLab.simulationConfig.interactivePrompt}</p>
              <div className="space-y-2">
                {selectedLab.simulationConfig.decisionOptions.map((opt: any) => (
                  <label
                    key={opt.id}
                    className={`flex items-start gap-2.5 p-2.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                      selectedOption === opt.id
                        ? 'bg-cyan-500/15 border-cyan-500/60 text-white'
                        : 'bg-slate-950/80 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <input
                      type="radio"
                      name={selectedLab.id}
                      checked={selectedOption === opt.id}
                      onChange={() => setSelectedOption(opt.id)}
                      className="mt-0.5"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-400 mb-1">
                  Operational Notes / Remediation Evidence (Expected Outcome: {selectedLab.expectedOutcome})
                </label>
                <textarea
                  rows={2}
                  value={learnerNotes}
                  onChange={(e) => setLearnerNotes(e.target.value)}
                  placeholder="Document your operational actions, query findings, or script hygiene notes..."
                  className="w-full px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setRevealedHints((h) => Math.min(selectedLab.hints.length, h + 1))}
                  disabled={revealedHints >= selectedLab.hints.length}
                  className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-amber-300 inline-flex items-center gap-1 disabled:opacity-40"
                >
                  <Lightbulb className="w-3.5 h-3.5" /> Reveal Hint ({revealedHints}/{selectedLab.hints.length})
                </button>

                <button
                  onClick={runLabValidation}
                  disabled={busy || !selectedOption}
                  className="px-4 py-2 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5" /> {busy ? 'Validating Live DB...' : 'Validate Lab Against Live SOC State'}
                </button>
              </div>

              {revealedHints > 0 && (
                <div className="p-2.5 rounded bg-amber-500/10 border border-amber-500/30 space-y-1 text-xs text-amber-200">
                  {selectedLab.hints.slice(0, revealedHints).map((h: string, i: number) => (
                    <div key={i}><strong>Hint {i + 1}:</strong> {h}</div>
                  ))}
                </div>
              )}
            </div>

            {/* Validation Results & Detailed Explanation */}
            {validationResult && (
              <div className={`p-4 rounded-xl border space-y-3 ${
                validationResult.status === 'PASSED'
                  ? 'bg-emerald-500/10 border-emerald-500/40'
                  : 'bg-amber-500/10 border-amber-500/40'
              }`}>
                <div className="flex items-center justify-between">
                  <div className="text-sm font-bold text-white">
                    Lab Validation Result: {validationResult.status} — Score {validationResult.score}%
                  </div>
                </div>
                <div className="space-y-2">
                  {validationResult.checks.map((ck: any, idx: number) => (
                    <div key={idx} className="p-2.5 rounded bg-slate-950/80 border border-slate-800 flex items-start gap-2 text-xs">
                      {ck.passed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <div className="font-semibold text-white">{ck.name}</div>
                        <div className="text-slate-300 mt-0.5">{ck.detail}</div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="p-3 rounded bg-slate-950/70 border border-slate-800 text-xs text-slate-200">
                  <strong className="text-cyan-300">Detailed Explanation:</strong> {validationResult.detailedExplanation}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* MODULE 13 — ENTERPRISE SOC LEADERSHIP CAPSTONE */
        <div className="space-y-4">
          <div className="soc-panel-accent rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-mono uppercase text-amber-300 flex items-center gap-1.5">
                <Trophy className="w-4 h-4" /> Module 13 · Level 6 Enterprise SOC Leadership Capstone
              </div>
              <h2 className="text-xl font-bold text-white mt-0.5">Full-Shift Live Enterprise SOC Command Evaluation</h2>
              <p className="text-xs text-slate-300 mt-1">
                Execute all 12 real operational SOC Lead duties across SOC LEAD OS—handovers, SIEM triage, P1 containment approvals, analyst coordination, AWS/Wiz posture, CVEs, SLAs, and client PDF reporting—then run live database verification.
              </p>
            </div>
            <button
              onClick={evaluateCapstone}
              disabled={busy}
              className="px-4 py-2.5 rounded-md bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
            >
              <RefreshCw className={`w-4 h-4 ${busy ? 'animate-spin' : ''}`} />
              {busy ? 'Evaluating Live SQL State...' : 'Evaluate Live Capstone Progress'}
            </button>
          </div>

          {/* 4-Pillar Capstone Scorecard */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <div className="soc-panel-accent rounded-lg p-3.5">
              <div className="text-[11px] text-amber-300">Capstone Overall</div>
              <div className="text-2xl font-bold font-mono text-white mt-1">{capstoneResult?.overallScore ?? capstoneResult?.overall_score ?? 0}%</div>
              <div className="text-[10px] text-slate-400">{capstoneResult?.status || 'NOT EVALUATED'}</div>
            </div>
            <div className="soc-panel rounded-lg p-3.5">
              <div className="text-[11px] text-cyan-300">Technical Decisions</div>
              <div className="text-2xl font-bold font-mono text-cyan-300 mt-1">{capstoneResult?.technicalScore ?? capstoneResult?.technical_score ?? 0}%</div>
            </div>
            <div className="soc-panel rounded-lg p-3.5">
              <div className="text-[11px] text-indigo-300">Team Leadership</div>
              <div className="text-2xl font-bold font-mono text-indigo-300 mt-1">{capstoneResult?.leadershipScore ?? capstoneResult?.leadership_score ?? 0}%</div>
            </div>
            <div className="soc-panel rounded-lg p-3.5">
              <div className="text-[11px] text-emerald-300">Client Communication</div>
              <div className="text-2xl font-bold font-mono text-emerald-400 mt-1">{capstoneResult?.communicationScore ?? capstoneResult?.communication_score ?? 0}%</div>
            </div>
            <div className="soc-panel rounded-lg p-3.5">
              <div className="text-[11px] text-orange-300">Operational & SLA</div>
              <div className="text-2xl font-bold font-mono text-orange-300 mt-1">{capstoneResult?.operationalScore ?? capstoneResult?.operational_score ?? 0}%</div>
            </div>
          </div>

          {(capstoneResult?.evaluatorFeedback || capstoneResult?.evaluator_feedback) && (
            <div className="p-3.5 rounded-lg bg-cyan-500/10 border border-cyan-500/35 text-xs text-cyan-100">
              <strong className="text-cyan-300">Evaluator Assessment:</strong> {capstoneResult.evaluatorFeedback || capstoneResult.evaluator_feedback}
            </div>
          )}

          {/* 12 Verifiable Capstone Checkpoints */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {(capstoneResult?.steps || data.capstoneSteps).map((step: any) => (
              <div
                key={step.id}
                className={`p-3.5 rounded-xl border flex items-start justify-between gap-3 ${
                  step.completed ? 'bg-emerald-500/5 border-emerald-500/40' : 'soc-panel'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {step.completed ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <span className="w-5 h-5 rounded-full border border-slate-600 text-[10px] font-mono flex items-center justify-center text-slate-400 shrink-0 mt-0.5">
                      {step.order}
                    </span>
                  )}
                  <div className="text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white">{step.title}</span>
                      <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-slate-800 text-cyan-300">{step.pillar}</span>
                    </div>
                    <p className="text-slate-400 mt-0.5">{step.description}</p>
                    <div className="text-[10px] font-mono text-slate-500 mt-1">{step.howVerified}</div>
                  </div>
                </div>
                <Link
                  to={step.linkedRoute}
                  className="shrink-0 px-2.5 py-1.5 rounded bg-slate-800 hover:bg-cyan-500/20 text-[11px] text-cyan-300 border border-slate-700 inline-flex items-center gap-1"
                >
                  Execute <ExternalLink className="w-3 h-3" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
