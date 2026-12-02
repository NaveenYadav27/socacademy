import React, { useEffect, useState } from 'react';
import { Play, Save, Radio, ShieldAlert, Database, Plus } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { ToolWorkspaceShell } from '../../components/ToolWorkspaceShell';
import { SeverityBadge, StatusBadge } from '../../components/Badges';

export const SumoLogicLabPage: React.FC = () => {
  const [ws, setWs] = useState<any>(null);
  const [query, setQuery] = useState('_sourceCategory=*');
  const [timeRange, setTimeRange] = useState(1440);
  const [result, setResult] = useState<any>(null);
  const [subTab, setSubTab] = useState<'search' | 'insights' | 'collectors' | 'artifacts'>('search');
  const [selectedLog, setSelectedLog] = useState<any>(null);
  const [artName, setArtName] = useState('');
  const [artType, setArtType] = useState('SCHEDULED_SEARCH');
  const [banner, setBanner] = useState('');

  const loadWs = async () => {
    const res = await apiFetch('/tools/sumo/workspace');
    setWs(res);
    setResult(res.initialResult);
    if (res.initialResult?.events?.[0]) setSelectedLog(res.initialResult.events[0]);
  };

  useEffect(() => {
    loadWs();
  }, []);

  const runQuery = async (overrideQuery?: string) => {
    const q = overrideQuery !== undefined ? overrideQuery : query;
    if (overrideQuery !== undefined) setQuery(overrideQuery);
    const res = await apiFetch('/tools/sumo/query', {
      method: 'POST',
      body: JSON.stringify({ query: q, timeRangeMinutes: timeRange }),
    });
    setResult(res);
    if (res.events?.[0]) setSelectedLog(res.events[0]);
  };

  const saveArtifact = async () => {
    if (!artName.trim()) return;
    await apiFetch('/tools/sumo/artifacts', {
      method: 'POST',
      body: JSON.stringify({ artifactType: artType, name: artName, query, scheduleCron: '*/5 * * * *', severity: 'HIGH' }),
    });
    setArtName('');
    setBanner(`Saved ${artType} "${artName}" cleanly into Sumo Logic persistence.`);
    await loadWs();
  };

  const promoteToAlert = async (logId: string) => {
    const res = await apiFetch('/tools/sumo/promote', {
      method: 'POST',
      body: JSON.stringify({ logId, notes: 'Promoted from Sumo Logic SIEM Lab query investigation.' }),
    });
    setBanner(`Promoted raw event to live SOC LEAD OS SIEM Alert ${res.alertCode} (${res.severity})!`);
  };

  return (
    <ToolWorkspaceShell toolId="sumo-logic" opsLink={{ to: '/siem', label: 'Open Live SIEM Operations (Module 02)' }}>
      {!ws ? (
        <div className="p-6 text-xs text-slate-400">Initializing Sumo Logic SIEM Lab...</div>
      ) : (
        <div className="space-y-4">
          {banner && <div className="p-2.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-300">{banner}</div>}

          <div className="flex flex-wrap gap-2">
            {[
              { id: 'search', label: 'Log Search & Query Editor' },
              { id: 'insights', label: `Cloud SIEM Signals & Insights (${result?.insights?.length || 0})` },
              { id: 'collectors', label: `Collectors & Sources (${ws.collectors.length})` },
              { id: 'artifacts', label: `Monitors, Tuning Rules & Dashboards (${ws.artifacts.length})` },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setSubTab(t.id as any)}
                className={`px-3 py-1.5 rounded text-xs font-medium border ${
                  subTab === t.id ? 'bg-blue-600/25 text-cyan-200 border-cyan-500/50' : 'bg-slate-900 text-slate-400 border-slate-800'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {subTab === 'search' && (
            <div className="space-y-4">
              {/* Interactive Sumo Logic Query Bar */}
              <div className="soc-panel rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {ws.exampleQueries.map((ex: any) => (
                    <button
                      key={ex.label}
                      onClick={() => runQuery(ex.query)}
                      className="text-[10px] font-mono px-2 py-1 rounded bg-slate-800 hover:bg-cyan-500/20 text-cyan-300 border border-slate-700"
                    >
                      {ex.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-col lg:flex-row gap-2">
                  <textarea
                    rows={2}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-md bg-[#050912] border border-cyan-500/40 font-mono text-xs text-cyan-200 focus:outline-none focus:border-cyan-400"
                    placeholder="_sourceCategory=prod/aws/cloudtrail | where eventName=&quot;AttachUserPolicy&quot;"
                  />
                  <div className="flex lg:flex-col gap-2">
                    <select
                      value={timeRange}
                      onChange={(e) => setTimeRange(Number(e.target.value))}
                      className="px-2.5 py-1.5 text-xs font-mono rounded bg-slate-950 border border-slate-700 text-white"
                    >
                      <option value={60}>Last 60m</option>
                      <option value={240}>Last 4h</option>
                      <option value={1440}>Last 24h</option>
                      <option value={10080}>Last 7d</option>
                    </select>
                    <button
                      onClick={() => runQuery()}
                      className="px-4 py-1.5 rounded bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1"
                    >
                      <Play className="w-3.5 h-3.5" /> Run Query
                    </button>
                  </div>
                </div>

                {/* Save as Scheduled Search / Monitor / Tuning Rule / Dashboard */}
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800">
                  <select value={artType} onChange={(e) => setArtType(e.target.value)} className="px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white">
                    <option value="SCHEDULED_SEARCH">Scheduled Search</option>
                    <option value="MONITOR">Alert Monitor</option>
                    <option value="TUNING_RULE">False-Positive Tuning Rule</option>
                    <option value="DASHBOARD">SOC Dashboard Panel</option>
                  </select>
                  <input
                    value={artName}
                    onChange={(e) => setArtName(e.target.value)}
                    placeholder="Name this scheduled search, monitor, tuning rule, or dashboard..."
                    className="flex-1 min-w-[220px] px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white"
                  />
                  <button
                    onClick={saveArtifact}
                    disabled={!artName.trim()}
                    className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <Save className="w-3.5 h-3.5" /> Save Artifact
                  </button>
                </div>
              </div>

              {/* Aggregation Results (if `count by` used) */}
              {result?.aggregation && (
                <div className="soc-panel rounded-xl p-4">
                  <div className="text-xs font-bold text-cyan-300 mb-2">
                    Aggregation Output (`count by {result.aggregation.groupBy.join(', ')}`)
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs font-mono">
                      <thead>
                        <tr className="text-left text-[10px] uppercase text-slate-500 border-b border-slate-800">
                          {result.aggregation.groupBy.map((g: string) => <th key={g} className="pb-1.5 pr-3">{g}</th>)}
                          <th className="pb-1.5">_count</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {result.aggregation.rows.map((r: any, i: number) => (
                          <tr key={i}>
                            {result.aggregation.groupBy.map((g: string) => <td key={g} className="py-1.5 pr-3 text-slate-200">{r[g]}</td>)}
                            <td className="py-1.5 text-cyan-300 font-bold">{r._count}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Raw Events + Field Extraction Inspector */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
                <div className="xl:col-span-7 soc-panel rounded-xl p-3 max-h-[54vh] overflow-y-auto space-y-1.5">
                  <div className="flex items-center justify-between px-1 pb-2 text-xs">
                    <span className="font-bold text-slate-200">Matched Raw Events ({result?.totalMatched || 0})</span>
                    <span className="font-mono text-[10px] text-slate-400">Extracted Fields: {result?.extractedFields?.length || 0}</span>
                  </div>
                  {(result?.events || []).map((ev: any) => (
                    <button
                      key={ev.id}
                      onClick={() => setSelectedLog(ev)}
                      className={`w-full text-left p-2.5 rounded-lg border text-xs transition-colors ${
                        selectedLog?.id === ev.id ? 'bg-cyan-500/10 border-cyan-500/50' : 'bg-slate-900/75 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <div className="flex items-center gap-1.5">
                          <SeverityBadge severity={ev.severity} />
                          <span className="font-mono text-[11px] text-cyan-300">{ev._sourceCategory}</span>
                          <span className="font-mono text-[10px] text-indigo-300">{ev.mitre}</span>
                        </div>
                        <span className="font-mono text-[10px] text-slate-500">{new Date(ev.timestamp).toLocaleTimeString()}</span>
                      </div>
                      <div className="text-slate-100 font-medium">{ev.message}</div>
                      <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                        user={ev.user} · src={ev.source_ip} · host={ev.host} · status={ev.status}
                      </div>
                    </button>
                  ))}
                </div>

                <div className="xl:col-span-5 soc-panel rounded-xl p-4 space-y-3">
                  {selectedLog ? (
                    <>
                      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                        <span className="text-xs font-bold text-cyan-300">Parsed & Normalized Event Inspector</span>
                        <button
                          onClick={() => promoteToAlert(selectedLog.id)}
                          className="px-2.5 py-1 rounded bg-red-600 hover:bg-red-500 text-white text-[11px] font-semibold inline-flex items-center gap-1"
                        >
                          <Plus className="w-3 h-3" /> Generate Live SIEM Alert
                        </button>
                      </div>
                      <pre className="p-3 rounded-lg bg-[#050912] border border-slate-800 text-[11px] font-mono text-cyan-200 overflow-x-auto max-h-80">
                        {JSON.stringify(selectedLog, null, 2)}
                      </pre>
                    </>
                  ) : null}
                </div>
              </div>
            </div>
          )}

          {subTab === 'insights' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {(result?.insights || []).map((ins: any) => (
                <div key={ins.id} className="soc-panel rounded-xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-cyan-300">{ins.id}</span>
                    <SeverityBadge severity={ins.severity} />
                  </div>
                  <div className="text-sm font-bold text-white flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-red-400" /> Entity: {ins.entity}
                  </div>
                  <div className="text-[11px] font-mono text-amber-300">
                    Risk Score: {ins.riskScore}/100 · Correlated Signals: {ins.signalsCount}
                  </div>
                  <p className="text-xs text-slate-300">{ins.summary}</p>
                  <div className="flex flex-wrap gap-1">
                    {ins.tactics.map((t: string) => (
                      <span key={t} className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-indigo-300">{t}</span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {subTab === 'collectors' && (
            <div className="soc-panel rounded-xl p-4 overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-left text-[10px] uppercase text-slate-500 border-b border-slate-800">
                    <th className="pb-2 pr-3">Collector</th>
                    <th className="pb-2 pr-3">Type</th>
                    <th className="pb-2 pr-3">Source</th>
                    <th className="pb-2 pr-3">_sourceCategory</th>
                    <th className="pb-2 pr-3">Throughput</th>
                    <th className="pb-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {ws.collectors.map((c: any) => (
                    <tr key={c.id}>
                      <td className="py-2 pr-3 font-semibold text-white flex items-center gap-1.5"><Radio className="w-3.5 h-3.5 text-cyan-400" /> {c.name}</td>
                      <td className="py-2 pr-3 text-slate-300">{c.type}</td>
                      <td className="py-2 pr-3 text-slate-400">{c.sourceType}</td>
                      <td className="py-2 pr-3 font-mono text-cyan-300">{c.sourceCategory}</td>
                      <td className="py-2 pr-3 font-mono text-slate-300">{c.eventsPerMin} ev/m</td>
                      <td className="py-2"><StatusBadge status={c.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {subTab === 'artifacts' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {ws.artifacts.map((a: any) => (
                <div key={a.id} className="soc-panel rounded-xl p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/35 flex items-center gap-1">
                      <Database className="w-3 h-3" /> {a.artifact_type}
                    </span>
                    <SeverityBadge severity={a.severity} />
                  </div>
                  <div className="font-bold text-white">{a.name}</div>
                  <pre className="p-2 rounded bg-slate-950 border border-slate-800 font-mono text-[11px] text-cyan-200 overflow-x-auto">{a.query}</pre>
                  <div className="flex justify-between text-[10px] font-mono text-slate-500">
                    <span>Created by {a.created_by}</span>
                    <button onClick={() => { setSubTab('search'); runQuery(a.query); }} className="text-cyan-400 hover:underline">Run in Editor →</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </ToolWorkspaceShell>
  );
};
