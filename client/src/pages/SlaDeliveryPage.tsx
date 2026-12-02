import React, { useEffect, useState, useCallback } from 'react';
import { Timer, Save, AlertOctagon } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { EChartBox } from '../components/EChartBox';
import { SeverityBadge, StatusBadge, SlaCountdownBadge } from '../components/Badges';

export const SlaDeliveryPage: React.FC = () => {
  const { can, refreshTopbar } = useAuth();
  const [data, setData] = useState<any>(null);
  const [edits, setEdits] = useState<Record<string, any>>({});
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    const res = await apiFetch('/sla/overview');
    setData(res);
    const map: Record<string, any> = {};
    for (const p of res.policies) {
      map[p.priority] = {
        ack_minutes: p.ack_minutes,
        triage_minutes: p.triage_minutes,
        escalation_minutes: p.escalation_minutes,
        resolution_minutes: p.resolution_minutes,
      };
    }
    setEdits(map);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const savePolicy = async (priority: string) => {
    setErr('');
    setMsg('');
    try {
      await apiFetch(`/sla/policies/${priority}`, {
        method: 'PUT',
        body: JSON.stringify(edits[priority]),
      });
      setMsg(`SLA Policy for ${priority} updated and recalculated across all live tickets.`);
      await load();
      await refreshTopbar();
    } catch (e: any) {
      setErr(e.message || 'Failed to update SLA policy');
    }
  };

  if (!data) return <div className="p-8 text-sm text-slate-400">Loading SLA & Service Delivery Engine...</div>;

  const agingOption = {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis' },
    grid: { left: 32, right: 16, top: 18, bottom: 28 },
    xAxis: { type: 'category', data: data.agingBuckets.map((b: any) => b.bucket), axisLabel: { color: '#94a3b8' }, axisLine: { lineStyle: { color: '#334155' } } },
    yAxis: { type: 'value', minInterval: 1, axisLabel: { color: '#94a3b8' }, splitLine: { lineStyle: { color: '#1e293b' } } },
    series: [{ type: 'bar', barWidth: 26, data: data.agingBuckets.map((b: any) => b.count), itemStyle: { color: '#06b6d4', borderRadius: [4, 4, 0, 0] } }],
  };

  const complianceOption = {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis' },
    grid: { left: 38, right: 16, top: 18, bottom: 28 },
    xAxis: { type: 'category', data: data.complianceByPriority.map((c: any) => c.priority), axisLabel: { color: '#94a3b8' }, axisLine: { lineStyle: { color: '#334155' } } },
    yAxis: { type: 'value', max: 100, axisLabel: { color: '#94a3b8', formatter: '{value}%' }, splitLine: { lineStyle: { color: '#1e293b' } } },
    series: [
      {
        type: 'bar',
        barWidth: 26,
        data: data.complianceByPriority.map((c: any) => ({
          value: c.compliancePct,
          itemStyle: { color: c.compliancePct >= 90 ? '#10b981' : c.compliancePct >= 75 ? '#f59e0b' : '#ef4444', borderRadius: [4, 4, 0, 0] },
        })),
      },
    ],
  };

  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-400">
          <Timer className="w-4 h-4" />
          Module 08 · SLA & Service Delivery Engine
        </div>
        <h1 className="text-xl font-bold text-white mt-0.5">Configurable Client SLA Policies, Countdowns & Backlog Aging</h1>
      </div>

      {msg && <div className="p-2.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-300">{msg}</div>}
      {err && <div className="p-2.5 rounded bg-red-500/15 border border-red-500/40 text-xs text-red-300">{err}</div>}

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
        <div className="soc-panel-accent rounded-lg p-3.5"><div className="text-[11px] text-cyan-300">SLA Compliance</div><div className="text-2xl font-bold font-mono text-white mt-1">{data.metrics.compliancePct}%</div></div>
        <div className="soc-panel rounded-lg p-3.5"><div className="text-[11px] text-red-400">Breached Tickets</div><div className="text-2xl font-bold font-mono text-red-400 mt-1">{data.metrics.breachedCount}</div></div>
        <div className="soc-panel rounded-lg p-3.5"><div className="text-[11px] text-amber-300">At Risk (&gt;70%)</div><div className="text-2xl font-bold font-mono text-amber-300 mt-1">{data.metrics.atRiskCount}</div></div>
        <div className="soc-panel rounded-lg p-3.5"><div className="text-[11px] text-slate-400">Avg Ack (MTTA)</div><div className="text-2xl font-bold font-mono text-white mt-1">{data.metrics.avgAckMinutes}m</div></div>
        <div className="soc-panel rounded-lg p-3.5"><div className="text-[11px] text-slate-400">MTTD</div><div className="text-2xl font-bold font-mono text-cyan-300 mt-1">{data.metrics.mttdMinutes}m</div></div>
        <div className="soc-panel rounded-lg p-3.5"><div className="text-[11px] text-slate-400">MTTR</div><div className="text-2xl font-bold font-mono text-emerald-400 mt-1">{data.metrics.mttrMinutes}m</div></div>
      </div>

      {/* Configurable SLA Policy Matrix */}
      <div className="soc-panel rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-sm font-bold text-white">Configurable Priority SLA Targets (Minutes)</h2>
            <p className="text-xs text-slate-400">Administrators and SOC Leads can tune client-specific contractual SLAs dynamically without code changes.</p>
          </div>
          {!can('sla:configure') && <span className="text-[11px] font-mono text-slate-500">Read-only for your role</span>}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-[10px] uppercase tracking-wider text-slate-400 border-b border-slate-800">
                <th className="pb-2 pr-3">Priority</th>
                <th className="pb-2 pr-3">Acknowledgement (min)</th>
                <th className="pb-2 pr-3">Triage (min)</th>
                <th className="pb-2 pr-3">Escalation (min)</th>
                <th className="pb-2 pr-3">Resolution Target (min)</th>
                <th className="pb-2">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {data.policies.map((p: any) => (
                <tr key={p.priority}>
                  <td className="py-2.5 pr-3"><SeverityBadge severity={p.priority} /> <span className="ml-1.5 text-slate-300">{p.label}</span></td>
                  {(['ack_minutes', 'triage_minutes', 'escalation_minutes', 'resolution_minutes'] as const).map((field) => (
                    <td key={field} className="py-2.5 pr-3">
                      <input
                        type="number"
                        min={1}
                        disabled={!can('sla:configure')}
                        value={edits[p.priority]?.[field] ?? p[field]}
                        onChange={(e) =>
                          setEdits((prev) => ({
                            ...prev,
                            [p.priority]: { ...prev[p.priority], [field]: Number(e.target.value) },
                          }))
                        }
                        className="w-24 px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-white disabled:opacity-50"
                      />
                    </td>
                  ))}
                  <td className="py-2.5">
                    {can('sla:configure') && (
                      <button
                        onClick={() => savePolicy(p.priority)}
                        className="px-2.5 py-1 rounded bg-cyan-600 hover:bg-cyan-500 text-white font-semibold inline-flex items-center gap-1"
                      >
                        <Save className="w-3 h-3" /> Save
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="soc-panel rounded-xl p-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200 mb-2">Open Ticket Aging Distribution</h3>
          <EChartBox option={agingOption} height={210} />
        </div>
        <div className="soc-panel rounded-xl p-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200 mb-2">SLA Compliance by Priority</h3>
          <EChartBox option={complianceOption} height={210} />
        </div>
      </div>

      {/* Live SLA Countdown Queue */}
      <div className="soc-panel rounded-xl p-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-orange-300 mb-3 flex items-center gap-1.5">
          <AlertOctagon className="w-4 h-4" /> Live Open Queue SLA Countdowns (Ordered by Urgency)
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-[10px] uppercase tracking-wider text-slate-500 border-b border-slate-800">
                <th className="pb-2 pr-3">Ticket</th>
                <th className="pb-2 pr-3">Type</th>
                <th className="pb-2 pr-3">Title</th>
                <th className="pb-2 pr-3">Priority</th>
                <th className="pb-2 pr-3">Owner</th>
                <th className="pb-2 pr-3">Stage</th>
                <th className="pb-2">SLA Countdown</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {data.trackedTickets.map((t: any) => (
                <tr key={`${t.entityType}-${t.id}`} className="hover:bg-slate-800/40">
                  <td className="py-2 pr-3 font-mono text-cyan-300">{t.code}</td>
                  <td className="py-2 pr-3 font-mono text-[10px] text-slate-400">{t.entityType}</td>
                  <td className="py-2 pr-3 text-slate-200 max-w-md truncate">{t.title}</td>
                  <td className="py-2 pr-3"><SeverityBadge severity={t.priority} /></td>
                  <td className="py-2 pr-3 text-slate-300">{t.owner}</td>
                  <td className="py-2 pr-3"><StatusBadge status={t.status} /></td>
                  <td className="py-2"><SlaCountdownBadge sla={t.sla} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
