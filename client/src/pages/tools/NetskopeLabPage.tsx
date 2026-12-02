import React, { useEffect, useState, useCallback } from 'react';
import { ShieldOff, ArrowUpRight, Search } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { ToolWorkspaceShell } from '../../components/ToolWorkspaceShell';
import { SeverityBadge, StatusBadge } from '../../components/Badges';

export const NetskopeLabPage: React.FC = () => {
  const [ws, setWs] = useState<any>(null);
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    const res = await apiFetch(`/tools/netskope/workspace?type=${typeFilter}&search=${encodeURIComponent(search)}`);
    setWs(res);
  }, [typeFilter, search]);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (id: string, payload: any, text: string) => {
    await apiFetch(`/tools/netskope/events/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
    setMsg(text);
    await load();
  };

  return (
    <ToolWorkspaceShell toolId="netskope" opsLink={{ to: '/incidents', label: 'Open Incident Command (Module 05)' }}>
      {!ws ? (
        <div className="p-6 text-xs text-slate-400">Loading Netskope SSE / CASB / DLP Console...</div>
      ) : (
        <div className="space-y-4">
          {msg && <div className="p-2.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-300">{msg}</div>}

          <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
            <div className="soc-panel rounded-lg p-3"><div className="text-[10px] text-slate-400">Total SSE Events</div><div className="text-2xl font-bold font-mono text-white">{ws.summary.totalEvents}</div></div>
            <div className="soc-panel rounded-lg p-3"><div className="text-[10px] text-red-400">DLP Violations</div><div className="text-2xl font-bold font-mono text-red-400">{ws.summary.dlpViolations}</div></div>
            <div className="soc-panel rounded-lg p-3"><div className="text-[10px] text-orange-400">CASB Uploads</div><div className="text-2xl font-bold font-mono text-orange-400">{ws.summary.casbEvents}</div></div>
            <div className="soc-panel rounded-lg p-3"><div className="text-[10px] text-amber-300">SWG Malware</div><div className="text-2xl font-bold font-mono text-amber-300">{ws.summary.swgThreats}</div></div>
            <div className="soc-panel rounded-lg p-3"><div className="text-[10px] text-indigo-300">Shadow IT</div><div className="text-2xl font-bold font-mono text-indigo-300">{ws.summary.shadowItDetected}</div></div>
            <div className="soc-panel rounded-lg p-3"><div className="text-[10px] text-emerald-400">Blocked Actions</div><div className="text-2xl font-bold font-mono text-emerald-400">{ws.summary.blockedCount}</div></div>
          </div>

          <div className="flex flex-wrap gap-2">
            {['ALL', 'DLP', 'CASB', 'SWG', 'SHADOW_IT'].map((t) => (
              <button key={t} onClick={() => setTypeFilter(t)} className={`px-3 py-1.5 rounded text-xs font-medium border ${typeFilter === t ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/50' : 'bg-slate-900 text-slate-400 border-slate-800'}`}>
                {t.replace('_', ' ')}
              </button>
            ))}
            <div className="relative ml-auto">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter user, app, file..." className="pl-8 pr-3 py-1.5 text-xs rounded bg-slate-900 border border-slate-700 text-white" />
            </div>
          </div>

          <div className="space-y-2">
            {ws.events.map((ev: any) => (
              <div key={ev.id} className="soc-panel rounded-xl p-3.5 flex flex-col xl:flex-row xl:items-center justify-between gap-3 text-xs">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-cyan-300">{ev.event_code}</span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-indigo-300">{ev.event_type}</span>
                    <SeverityBadge severity={ev.severity} />
                    <StatusBadge status={ev.action_taken} />
                    <StatusBadge status={ev.investigation_status} />
                    <span className="text-[10px] font-mono text-amber-300">App CCI: {ev.app_cci}/100</span>
                  </div>
                  <div className="text-white font-semibold">
                    {ev.activity}: <span className="font-mono text-cyan-200">{ev.object_name}</span> ({ev.file_size_mb} MB) → {ev.app_name}
                  </div>
                  <div className="text-[11px] font-mono text-slate-400">
                    User: {ev.user_email} · Device: {ev.device_name} · Policy: {ev.dlp_policy}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    onClick={() => act(ev.id, { actionTaken: 'BLOCKED', investigationStatus: 'INVESTIGATING' }, `Applied BLOCKED policy action on ${ev.event_code}.`)}
                    className="px-2.5 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-white font-semibold inline-flex items-center gap-1"
                  >
                    <ShieldOff className="w-3.5 h-3.5" /> Block App/Upload
                  </button>
                  <button
                    onClick={() => act(ev.id, { actionTaken: 'BLOCKED', escalateToSoc: true }, `Escalated ${ev.event_code} directly into SOC LEAD OS Incident Command & Jira!`)}
                    className="px-2.5 py-1.5 rounded bg-red-600 hover:bg-red-500 text-white font-semibold inline-flex items-center gap-1"
                  >
                    <ArrowUpRight className="w-3.5 h-3.5" /> Escalate to SOC Incident
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Shadow IT SaaS Risk Discovery */}
          <div className="soc-panel rounded-xl p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-300 mb-2">Shadow IT Cloud App Discovery (Cloud Confidence Index)</h3>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5 text-xs">
              {ws.shadowItApps.map((app: any) => (
                <div key={app.app} className="p-2.5 rounded bg-slate-900/80 border border-slate-800 space-y-1">
                  <div className="font-bold text-white truncate">{app.app}</div>
                  <div className="text-[10px] text-slate-400">{app.category}</div>
                  <div className="flex justify-between font-mono text-[11px]">
                    <span className={app.cci < 50 ? 'text-red-400' : 'text-amber-300'}>CCI {app.cci}</span>
                    <span className="text-slate-300">{app.uploadMb} MB</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </ToolWorkspaceShell>
  );
};
