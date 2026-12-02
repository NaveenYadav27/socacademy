import React, { useEffect, useState, useCallback } from 'react';
import { Cpu, Play, Pause, RotateCcw, Zap, Plug, RefreshCw } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { SimulatedTag } from '../components/Badges';

export const SimulationIntegrationsPage: React.FC = () => {
  const { can, refreshTopbar } = useAuth();
  const [sim, setSim] = useState<any>(null);
  const [adapters, setAdapters] = useState<any[]>([]);
  const [selectedScenario, setSelectedScenario] = useState('AWS_IAM_COMPROMISE');
  const [speed, setSpeed] = useState(1);
  const [lastGenerated, setLastGenerated] = useState<any>(null);
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    const [sRes, iRes] = await Promise.all([apiFetch('/simulation/state'), apiFetch('/integrations')]);
    setSim(sRes.simulation);
    setSelectedScenario(sRes.simulation.activeScenario);
    setSpeed(sRes.simulation.speedMultiplier);
    setAdapters(iRes.adapters || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const control = async (endpoint: string, body: Record<string, unknown> = {}, notice = '') => {
    const res = await apiFetch(`/simulation/${endpoint}`, { method: 'POST', body: JSON.stringify(body) });
    if (res.simulation) setSim(res.simulation);
    if (res.generated) setLastGenerated(res.generated);
    setMsg(notice);
    await refreshTopbar();
  };

  const verifyAdapter = async (id: string) => {
    const res = await apiFetch(`/integrations/${id}/verify`, { method: 'POST' });
    setMsg(`${res.adapter.name}: ${res.adapter.statusMessage}`);
    await load();
  };

  return (
    <div className="space-y-5">
      <div>
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-indigo-300">
          <Cpu className="w-4 h-4" />
          Event Simulation Engine & Enterprise Integration Readiness
          <SimulatedTag />
        </div>
        <h1 className="text-xl font-bold text-white mt-0.5">Interconnected Telemetry Generator & External API Adapter Status</h1>
      </div>

      {msg && <div className="p-2.5 rounded bg-cyan-500/15 border border-cyan-500/40 text-xs text-cyan-200">{msg}</div>}

      {/* Simulation Engine Controls */}
      {sim && (
        <div className="soc-panel-accent rounded-xl p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white">Interconnected SOC Event Simulation Engine</h2>
                <span className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold ${sim.isRunning ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-slate-800 text-slate-300 border border-slate-700'}`}>
                  {sim.isRunning ? 'RUNNING' : 'PAUSED'}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Every simulated event writes persistent correlated records across SIEM Alerts, CloudTrail/Wiz, Vulnerabilities, Jira Tickets, Incidents, Analyst Assignments, SLA Timers, and Shift Handovers.
              </p>
            </div>
            <div className="text-right font-mono text-xs">
              <div className="text-slate-400">Events Generated: <span className="text-cyan-300 font-bold">{sim.eventsGenerated}</span></div>
              <div className="text-[11px] text-slate-500">Speed: {sim.speedMultiplier}x · Scenario: {sim.activeScenario}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
            <div className="lg:col-span-5">
              <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Active Threat Scenario</label>
              <select
                value={selectedScenario}
                disabled={!can('simulation:control')}
                onChange={(e) => {
                  setSelectedScenario(e.target.value);
                  control('config', { scenario: e.target.value }, `Scenario switched to ${e.target.value}`);
                }}
                className="w-full px-3 py-2 text-xs rounded bg-slate-950 border border-slate-700 text-white"
              >
                {sim.availableScenarios.map((sc: any) => (
                  <option key={sc.id} value={sc.id}>{sc.name}</option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Simulation Speed</label>
              <select
                value={speed}
                disabled={!can('simulation:control')}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setSpeed(v);
                  control('config', { speed: v }, `Simulation speed updated to ${v}x`);
                }}
                className="w-full px-3 py-2 text-xs rounded bg-slate-950 border border-slate-700 text-white font-mono"
              >
                <option value={1}>1x (Normal)</option>
                <option value={2}>2x (Elevated)</option>
                <option value={5}>5x (High Tempo)</option>
                <option value={10}>10x (Stress Test)</option>
              </select>
            </div>

            <div className="lg:col-span-5 flex flex-wrap gap-2">
              {can('simulation:control') ? (
                <>
                  <button
                    onClick={() => control('start', { scenario: selectedScenario, speed }, 'Continuous simulation started')}
                    className="px-3 py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <Play className="w-3.5 h-3.5" /> Start
                  </button>
                  <button
                    onClick={() => control('pause', {}, 'Simulation paused')}
                    className="px-3 py-2 rounded bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <Pause className="w-3.5 h-3.5" /> Pause
                  </button>
                  <button
                    onClick={() => control('trigger', { scenario: selectedScenario }, `Injected interconnected ${selectedScenario} event chain`)}
                    className="px-3 py-2 rounded bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <Zap className="w-3.5 h-3.5" /> Trigger Single Event
                  </button>
                  <button
                    onClick={() => control('reset', {}, 'Simulation & database reset cleanly to initial enterprise baseline')}
                    className="px-3 py-2 rounded bg-slate-800 hover:bg-red-600/80 border border-slate-700 text-slate-200 text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Reset Baseline
                  </button>
                </>
              ) : (
                <div className="text-xs text-slate-400">Simulation controls require SOC Lead or Administrator permissions.</div>
              )}
            </div>
          </div>

          {lastGenerated && (
            <div className="p-3 rounded-lg bg-slate-950 border border-cyan-500/35 text-xs font-mono space-y-1">
              <div className="text-cyan-300 font-bold">Last Generated Interconnected Chain ({lastGenerated.scenario}):</div>
              <div className="text-slate-300">
                SIEM Alert: <span className="text-white">{lastGenerated.alertCode}</span>
                {lastGenerated.incidentCode && <> · Incident: <span className="text-red-400">{lastGenerated.incidentCode}</span></>}
                {lastGenerated.jiraKey && <> · Jira: <span className="text-blue-300">{lastGenerated.jiraKey}</span></>}
                {lastGenerated.cloudFindingCode && <> · Cloud: <span className="text-orange-300">{lastGenerated.cloudFindingCode}</span></>}
                {lastGenerated.vulnCode && <> · Vuln: <span className="text-purple-300">{lastGenerated.vulnCode}</span></>}
                {lastGenerated.assignedTo && <> · Assigned: <span className="text-emerald-300">{lastGenerated.assignedTo.name}</span></>}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Integration Readiness Adapters */}
      <div className="soc-panel rounded-xl p-5 space-y-4">
        <div>
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Plug className="w-4 h-4 text-cyan-400" />
            Enterprise Integration Adapters (8 Connectors — Strict Verification Policy)
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            No adapter claims a live integration until environment credentials, connectivity, and data retrieval are successfully validated.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          {adapters.map((ad) => (
            <div key={ad.id} className="p-3.5 rounded-lg bg-slate-900/80 border border-slate-800 flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-xs font-bold text-white">{ad.name}</span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/35">
                    {ad.mode}
                  </span>
                </div>
                <div className="text-[10px] font-mono text-slate-500 mb-2">{ad.category} · Connected: {ad.connected ? 'YES' : 'NO'}</div>
                <p className="text-[11px] text-slate-400 leading-relaxed">{ad.statusMessage}</p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {ad.capabilities.slice(0, 3).map((cap: string) => (
                    <span key={cap} className="text-[10px] px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-400">{cap}</span>
                  ))}
                </div>
              </div>

              {can('simulation:control') && (
                <button
                  onClick={() => verifyAdapter(ad.id)}
                  className="w-full py-1.5 px-2.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] text-cyan-300 inline-flex items-center justify-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" /> Check Credentials & Probe
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
