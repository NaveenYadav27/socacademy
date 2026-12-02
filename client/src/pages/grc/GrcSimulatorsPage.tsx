import React, { useEffect, useState, useCallback } from 'react';
import { Cpu, Play, CheckCircle2, XCircle, Zap, ShieldAlert, Bug, Building2 } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export const GrcSimulatorsPage: React.FC = () => {
  const { can, refreshTopbar } = useAuth();
  const [data, setData] = useState<any>(null);
  const [selectedSimId, setSelectedSimId] = useState('sim-risk-assessment');
  const [inputs, setInputs] = useState<Record<string, any>>({});
  const [simResult, setSimResult] = useState<any>(null);
  const [socResult, setSocResult] = useState<any>(null);
  const [running, setRunning] = useState(false);

  const load = useCallback(async () => {
    const res = await apiFetch('/grc/simulators');
    setData(res);
    const first = res.simulators.find((s: any) => s.id === selectedSimId) || res.simulators[0];
    if (first && Object.keys(inputs).length === 0) {
      setInputs(first.defaultInputs || {});
    }
  }, [selectedSimId]);

  useEffect(() => {
    load();
  }, [load]);

  const selectSim = (sim: any) => {
    setSelectedSimId(sim.id);
    setInputs(sim.defaultInputs || {});
    setSimResult(null);
  };

  const executeSimulator = async () => {
    setRunning(true);
    try {
      const res = await apiFetch(`/grc/simulators/${selectedSimId}/run`, { method: 'POST', body: JSON.stringify(inputs) });
      setSimResult(res);
      await load();
    } finally {
      setRunning(false);
    }
  };

  const runSocIntegration = async (endpoint: string, payload: Record<string, unknown>) => {
    setRunning(true);
    try {
      const res = await apiFetch(`/grc/integrations/${endpoint}`, { method: 'POST', body: JSON.stringify(payload) });
      setSocResult(res);
      await refreshTopbar();
    } finally {
      setRunning(false);
    }
  };

  if (!data) return <div className="p-8 text-sm text-slate-400">Loading Interactive GRC Simulation Center...</div>;

  const activeSim = data.simulators.find((s: any) => s.id === selectedSimId) || data.simulators[0];

  return (
    <div className="space-y-5">
      <div className="soc-panel-accent rounded-xl p-5">
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-400">
          <Cpu className="w-4 h-4" /> GRC 20 · Interactive GRC Simulation Center &amp; Live SOC-to-GRC Workflows
        </div>
        <h1 className="text-2xl font-bold text-white mt-0.5">8 Functional GRC Simulators + 3 End-to-End Live SOC-to-GRC Operational Chains</h1>
      </div>

      {/* Live SOC-to-GRC Operational Integration Workflows */}
      <div className="soc-panel rounded-xl p-4 space-y-3 border-cyan-500/40">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-300">
          <Zap className="w-4 h-4 text-amber-400" /> Live End-to-End SOC-to-GRC Operational Integration Workflows (Mutates Shared Enterprise DB)
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 rounded-lg bg-slate-900/90 border border-red-500/30 space-y-2">
            <div className="flex items-center gap-1.5 font-bold text-red-300"><ShieldAlert className="w-4 h-4" /> Workflow 1: SOC Incident → GRC</div>
            <p className="text-slate-400">SOC AWS IAM Incident ({data.socEntities.incidents[0]?.incident_code || 'INC-2026-101'}) → Updates Risk RSK-001 → Flags Control CTL-001 → Attaches Evidence → Opens Jira Issue → Escalates to CISO.</p>
            {can('grc:manage') && (
              <button type="button" disabled={running} onClick={() => runSocIntegration('soc-incident', { incidentId: data.socEntities.incidents[0]?.id || 'inc-101' })} className="w-full py-1.5 rounded bg-red-600/80 hover:bg-red-500 text-white font-semibold">
                Run Live Incident → GRC Sync
              </button>
            )}
          </div>

          <div className="p-3.5 rounded-lg bg-slate-900/90 border border-orange-500/30 space-y-2">
            <div className="flex items-center gap-1.5 font-bold text-orange-300"><Bug className="w-4 h-4" /> Workflow 2: Rapid7 CVE → GRC</div>
            <p className="text-slate-400">Critical Vulnerability ({data.socEntities.vulnerabilities[0]?.cve_id || 'CVE-2025-21904'}) → Maps Asset → Evaluates CTL-007 → Recalculates Risk Score → Creates Engineering Treatment Issue.</p>
            {can('grc:manage') && (
              <button type="button" disabled={running} onClick={() => runSocIntegration('soc-vulnerability', { vulnerabilityId: data.socEntities.vulnerabilities[0]?.id || 'vln-1' })} className="w-full py-1.5 rounded bg-orange-600/80 hover:bg-orange-500 text-white font-semibold">
                Run Live Vulnerability → GRC Sync
              </button>
            )}
          </div>

          <div className="p-3.5 rounded-lg bg-slate-900/90 border border-purple-500/30 space-y-2">
            <div className="flex items-center gap-1.5 font-bold text-purple-300"><Building2 className="w-4 h-4" /> Workflow 3: Netskope SaaS → Vendor GRC</div>
            <p className="text-slate-400">Netskope DLP Event ({data.socEntities.netskopeEvents[0]?.event_code || 'NSK-8801'}) → Identifies Vendor → Opens Emergency Vendor Assessment → Flags DPA/Processes → Creates Issue.</p>
            {can('grc:manage') && (
              <button type="button" disabled={running} onClick={() => runSocIntegration('soc-vendor', { netskopeEventId: data.socEntities.netskopeEvents[0]?.id || 'ns-1' })} className="w-full py-1.5 rounded bg-purple-600/80 hover:bg-purple-500 text-white font-semibold">
                Run Live Vendor Incident → GRC Sync
              </button>
            )}
          </div>
        </div>

        {socResult && (
          <div className="p-3.5 rounded-lg bg-emerald-500/10 border border-emerald-500/40 text-xs space-y-1.5">
            <div className="font-mono font-bold text-emerald-300">LIVE WORKFLOW EXECUTED: {socResult.workflow}</div>
            {(socResult.steps || []).map((st: string, i: number) => (
              <div key={i} className="text-slate-200">{st}</div>
            ))}
          </div>
        )}
      </div>

      {/* 8 Interactive GRC Simulators */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="soc-panel rounded-xl p-3 space-y-1.5">
          <div className="text-xs font-bold uppercase tracking-wider text-cyan-300 px-2 pb-1">Select Interactive Simulator (8 Total)</div>
          {data.simulators.map((s: any) => {
            const passed = data.runs.some((r: any) => r.simulator_id === s.id && Number(r.passed) === 1);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => selectSim(s)}
                className={`w-full text-left p-2.5 rounded-lg border transition-colors ${selectedSimId === s.id ? 'bg-cyan-500/15 border-cyan-500/60 text-white' : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:bg-slate-800'}`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono">
                  <span className="text-cyan-400">SIM {s.number} · {s.category}</span>
                  {passed && <span className="text-emerald-400 font-bold">PASSED</span>}
                </div>
                <div className="text-xs font-bold mt-0.5">{s.title}</div>
              </button>
            );
          })}
        </div>

        <div className="xl:col-span-2 soc-panel rounded-xl p-5 space-y-4 text-xs">
          <div>
            <span className="font-mono text-[10px] text-cyan-400 uppercase">Simulator {activeSim.number} · {activeSim.category} ({activeSim.durationMinutes} min)</span>
            <h2 className="text-lg font-bold text-white">{activeSim.title}</h2>
            <p className="text-slate-300 mt-1">{activeSim.scenario}</p>
          </div>

          <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800">
            <div className="text-[10px] font-mono text-amber-300 uppercase mb-1">Guided Instructions</div>
            <ol className="list-decimal pl-4 text-slate-300 space-y-0.5">
              {activeSim.guidedInstructions.map((g: string, i: number) => <li key={i}>{g}</li>)}
            </ol>
          </div>

          {/* Dynamic Interactive Decision Controls per Simulator */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-slate-900/70 p-3.5 rounded-lg border border-slate-800">
            {Object.entries(inputs).map(([key, val]) => {
              if (typeof val === 'boolean') {
                return (
                  <label key={key} className="flex items-center gap-2 p-2 rounded bg-slate-950 border border-slate-800 cursor-pointer">
                    <input type="checkbox" checked={val} onChange={(e) => setInputs({ ...inputs, [key]: e.target.checked })} />
                    <span className="font-mono text-[11px] text-slate-200">{key}</span>
                  </label>
                );
              }
              if (typeof val === 'number') {
                return (
                  <label key={key} className="text-slate-400 font-mono text-[11px]">
                    {key}
                    <input type="number" value={val} onChange={(e) => setInputs({ ...inputs, [key]: Number(e.target.value) })} className="w-full mt-1 px-2.5 py-1.5 rounded bg-slate-950 border border-slate-700 text-white" />
                  </label>
                );
              }
              if (typeof val === 'string') {
                return (
                  <label key={key} className="text-slate-400 font-mono text-[11px]">
                    {key}
                    <input type="text" value={val} onChange={(e) => setInputs({ ...inputs, [key]: e.target.value })} className="w-full mt-1 px-2.5 py-1.5 rounded bg-slate-950 border border-slate-700 text-white" />
                  </label>
                );
              }
              return (
                <div key={key} className="md:col-span-2 text-[11px] font-mono text-slate-400">
                  {key}: <span className="text-cyan-300">{JSON.stringify(val)}</span>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            disabled={running}
            onClick={executeSimulator}
            className="w-full py-2.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-xs font-bold text-white inline-flex items-center justify-center gap-2"
          >
            <Play className="w-4 h-4" /> {running ? 'Validating Simulator...' : `Run & Validate ${activeSim.title}`}
          </button>

          {simResult && (
            <div className={`p-4 rounded-xl border space-y-2 ${simResult.passed ? 'bg-emerald-500/10 border-emerald-500/40' : 'bg-amber-500/10 border-amber-500/40'}`}>
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-white">{simResult.feedback}</span>
                <span className="font-mono text-base font-bold text-cyan-300">{simResult.score}%</span>
              </div>
              <div className="space-y-1.5">
                {(simResult.checks || []).map((ck: any, i: number) => (
                  <div key={i} className="flex items-start gap-2 text-xs">
                    {ck.ok ? <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" /> : <XCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />}
                    <div><strong className="text-white">{ck.label}</strong> — <span className="text-slate-300">{ck.note}</span></div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
