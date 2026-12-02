import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Wrench, Layers, CheckCircle2, ArrowRight, ExternalLink, Plug } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { SeverityBadge, SimulatedTag } from '../../components/Badges';

export const ToolingHubPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [activeScenarioId, setActiveScenarioId] = useState('cts-1');
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    const res = await apiFetch('/tools/hub');
    setData(res);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const markStepDone = async (scenarioId: string, stepNum: number) => {
    await apiFetch(`/tools/cross-scenarios/${scenarioId}/steps/${stepNum}`, {
      method: 'POST',
      body: JSON.stringify({ note: `Verified step ${stepNum} across integrated tooling workbench.` }),
    });
    setMsg(`Cross-Tool Scenario step ${stepNum} validated & persisted!`);
    await load();
  };

  if (!data) return <div className="p-8 text-sm text-slate-400">Loading Enterprise SOC Tooling Lab Environment...</div>;

  const activeScenario = data.scenarios.find((s: any) => s.id === activeScenarioId) || data.scenarios[0];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="soc-panel-accent rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-400">
            <Wrench className="w-4 h-4" />
            COMPLETE SOC TOOLING LAB ENVIRONMENT (14 MANDATORY TOOLS + 5 CROSS-TOOL SCENARIOS)
            <SimulatedTag />
          </div>
          <h1 className="text-2xl font-bold text-white mt-0.5">Interactive Vendor & Technical Foundation Workbenches</h1>
          <p className="text-xs text-slate-400 mt-1">
            Operate realistic browser-based simulations of Sumo Logic, Wiz, Netskope, Rapid7, GitHub Advanced Security, AWS Security Console, Jira, Python Sandbox, Linux Terminal, Networking, and SAST/DAST—all linked to live SOC LEAD OS records.
          </p>
        </div>

        <Link
          to="/tools/integrations"
          className="px-4 py-2 rounded-md bg-slate-800 hover:bg-slate-700 border border-cyan-500/40 text-cyan-300 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
        >
          <Plug className="w-4 h-4" /> Tool Integration Engine
        </Link>
      </div>

      {/* KPI Bar */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="soc-panel rounded-lg p-3.5"><div className="text-[11px] text-slate-400">Interactive Workbenches</div><div className="text-2xl font-bold font-mono text-white">{data.summary.totalTools} <span className="text-xs text-cyan-400">(14 Tools)</span></div></div>
        <div className="soc-panel rounded-lg p-3.5"><div className="text-[11px] text-cyan-300">Guided Tool Labs</div><div className="text-2xl font-bold font-mono text-cyan-300">{data.summary.completedLabs}/{data.summary.totalLabs}</div></div>
        <div className="soc-panel rounded-lg p-3.5"><div className="text-[11px] text-emerald-400">Tool Assessments Passed</div><div className="text-2xl font-bold font-mono text-emerald-400">{data.summary.passedAssessments}/{data.summary.totalTools}</div></div>
        <div className="soc-panel rounded-lg p-3.5"><div className="text-[11px] text-amber-300">Cross-Tool Scenarios</div><div className="text-2xl font-bold font-mono text-amber-300">{data.summary.completedScenarios}/{data.scenarios.length}</div></div>
        <div className="soc-panel rounded-lg p-3.5"><div className="text-[11px] text-indigo-300">Telemetry Mode</div><div className="text-lg font-bold font-mono text-indigo-300 mt-1">SIMULATED</div></div>
      </div>

      {msg && <div className="p-2.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-300">{msg}</div>}

      {/* Tool Workbenches Grid */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-white">Part 1 & Part 2 · Interactive Tooling Workbenches</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {data.tools.map((t: any) => (
            <Link
              key={t.toolId}
              to={t.route}
              className="soc-panel rounded-xl p-4 hover:border-cyan-500/50 transition-all flex flex-col justify-between space-y-3 group"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-[10px] font-mono uppercase text-cyan-400">{t.category.replace('_', ' ')}</span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-emerald-300">
                    Labs {t.labsCompleted}/{t.labsTotal}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-white group-hover:text-cyan-300">{t.name}</h3>
                <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">{t.tagline}</p>
              </div>
              <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-800">
                <span className="font-mono text-[10px] text-slate-400">
                  Assessment: {t.assessmentPassed ? `PASSED (${t.assessmentScore}%)` : 'Pending'}
                </span>
                <span className="text-cyan-400 font-semibold inline-flex items-center gap-1">
                  Launch Lab <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Part 4 — 5 End-to-End Cross-Tool Enterprise Scenarios */}
      <div className="soc-panel rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2 border-b border-slate-800 pb-3">
          <div>
            <div className="text-xs font-mono uppercase text-amber-300 flex items-center gap-1.5">
              <Layers className="w-4 h-4" /> Part 4 · 5 End-to-End Cross-Tool Enterprise Scenarios
            </div>
            <h2 className="text-base font-bold text-white mt-0.5">Orchestrate Investigations Across Multiple Security Tools Together</h2>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {data.scenarios.map((sc: any) => (
            <button
              key={sc.id}
              onClick={() => setActiveScenarioId(sc.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                activeScenario?.id === sc.id
                  ? 'bg-amber-500/20 text-amber-200 border-amber-500/50'
                  : 'bg-slate-900/75 text-slate-400 border-slate-800 hover:text-white'
              }`}
            >
              {sc.code}: {sc.title.split('(')[0].trim()} ({sc.progressPct}%)
            </button>
          ))}
        </div>

        {activeScenario && (
          <div className="space-y-3">
            <div className="p-3.5 rounded-lg bg-slate-900/80 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-amber-300">{activeScenario.code}</span>
                  <SeverityBadge severity={activeScenario.severity} />
                  <span className="font-mono text-xs text-emerald-400">{activeScenario.progressPct}% Complete</span>
                </div>
                <h3 className="text-sm font-bold text-white mt-1">{activeScenario.title}</h3>
                <p className="text-xs text-slate-400 mt-0.5">{activeScenario.summary}</p>
              </div>
              <div className="flex flex-wrap gap-1">
                {activeScenario.toolsInvolved.map((tool: string) => (
                  <span key={tool} className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/30">{tool}</span>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {activeScenario.steps.map((st: any) => {
                const done = activeScenario.completedSteps.includes(st.step);
                return (
                  <div
                    key={st.step}
                    className={`p-3 rounded-lg border flex items-start justify-between gap-2 text-xs ${
                      done ? 'bg-emerald-500/5 border-emerald-500/40' : 'bg-slate-950/70 border-slate-800'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300">STEP {st.step} · {st.tool}</span>
                        {done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                      </div>
                      <div className="font-semibold text-white">{st.action}</div>
                      <div className="text-[11px] text-slate-400">{st.detail}</div>
                    </div>
                    <div className="flex flex-col gap-1.5 shrink-0">
                      <Link to={st.route} className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-cyan-300 border border-slate-700 inline-flex items-center gap-1">
                        Open <ExternalLink className="w-2.5 h-2.5" />
                      </Link>
                      {!done && (
                        <button
                          onClick={() => markStepDone(activeScenario.id, st.step)}
                          className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-semibold"
                        >
                          Verify
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
