import React, { useEffect, useState } from 'react';
import { Plug, RefreshCw, ShieldAlert } from 'lucide-react';
import { apiFetch } from '../../api/client';

export const ToolIntegrationCenterPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [msg, setMsg] = useState('');

  const load = async () => setData(await apiFetch('/tools/integration-center'));
  useEffect(() => {
    load();
  }, []);

  const probe = async (id: string) => {
    const res = await apiFetch(`/tools/integration-center/${id}/test`, { method: 'POST' });
    setMsg(`${res.adapter.name}: ${res.adapter.statusMessage}`);
    await load();
  };

  if (!data) return <div className="p-8 text-sm text-slate-400">Loading Unified Tool Integration Engine...</div>;

  return (
    <div className="space-y-4">
      <div className="soc-panel-accent rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-400">
            <Plug className="w-4 h-4" />
            Part 3 · Unified Tool Integration Engine
          </div>
          <h1 className="text-xl font-bold text-white mt-0.5">Enterprise Security Tool Connector Telemetry & Authentication Audit</h1>
        </div>
        <div className="text-[11px] font-mono px-3 py-2 rounded bg-amber-500/10 border border-amber-500/35 text-amber-200 max-w-xl">
          <ShieldAlert className="w-3.5 h-3.5 inline mr-1.5" />
          {data.policyNotice}
        </div>
      </div>

      {msg && <div className="p-2.5 rounded bg-cyan-500/15 border border-cyan-500/40 text-xs text-cyan-200">{msg}</div>}

      <div className="soc-panel rounded-xl p-4 overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-left text-[10px] uppercase tracking-wider text-slate-500 border-b border-slate-800">
              <th className="pb-2 pr-3">Tool Name & Purpose</th>
              <th className="pb-2 pr-3">Integration Status</th>
              <th className="pb-2 pr-3">Authentication</th>
              <th className="pb-2 pr-3">Last Sync</th>
              <th className="pb-2 pr-3">Events</th>
              <th className="pb-2 pr-3">Errors</th>
              <th className="pb-2 pr-3">Data Source & Mode</th>
              <th className="pb-2">Probe</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {data.integrations.map((item: any) => (
              <tr key={item.id} className="hover:bg-slate-800/35">
                <td className="py-3 pr-3">
                  <div className="font-bold text-white">{item.toolName}</div>
                  <div className="text-[11px] text-slate-400">{item.purpose}</div>
                </td>
                <td className="py-3 pr-3 font-mono whitespace-nowrap">
                  <span className={`px-2 py-0.5 rounded text-[10px] border ${
                    item.connected
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                      : 'bg-indigo-500/15 text-indigo-300 border-indigo-500/35'
                  }`}>
                    {item.integrationStatus}
                  </span>
                </td>
                <td className="py-3 pr-3 font-mono text-[11px] text-amber-300 whitespace-nowrap">{item.authenticationStatus}</td>
                <td className="py-3 pr-3 font-mono text-[10px] text-slate-400 whitespace-nowrap">{new Date(item.lastSynchronization).toLocaleTimeString()}</td>
                <td className="py-3 pr-3 font-mono text-cyan-300 font-bold">{item.eventsReceived}</td>
                <td className="py-3 pr-3 font-mono text-slate-300">{item.errors}</td>
                <td className="py-3 pr-3">
                  <div className="text-[11px] text-slate-300">{item.dataSource}</div>
                  <div className="text-[10px] font-mono text-indigo-300">Mode: {item.mode}</div>
                </td>
                <td className="py-3">
                  <button
                    onClick={() => probe(item.id)}
                    className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] text-cyan-300 inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    <RefreshCw className="w-3 h-3" /> Test Auth
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
