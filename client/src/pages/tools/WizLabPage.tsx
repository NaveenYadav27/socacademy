import React, { useEffect, useState } from 'react';
import { ArrowRight, ShieldAlert, CloudCog } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { ToolWorkspaceShell } from '../../components/ToolWorkspaceShell';
import { SeverityBadge, StatusBadge } from '../../components/Badges';

export const WizLabPage: React.FC = () => {
  const [ws, setWs] = useState<any>(null);
  const [tab, setTab] = useState<'graph' | 'findings' | 'inventory'>('graph');
  const [catFilter, setCatFilter] = useState('ALL');
  const [msg, setMsg] = useState('');

  const load = async () => setWs(await apiFetch('/tools/wiz/workspace'));
  useEffect(() => {
    load();
  }, []);

  const markInRemediation = async (findingId: string, code: string) => {
    await apiFetch(`/cloud/findings/${findingId}`, { method: 'PATCH', body: JSON.stringify({ status: 'IN_REMEDIATION' }) });
    setMsg(`Updated ${code} to IN_REMEDIATION (synced with Cloud Security Module 03 & Audit Log).`);
    await load();
  };

  const filtered = (ws?.findings || []).filter((f: any) => catFilter === 'ALL' || f.category === catFilter);

  return (
    <ToolWorkspaceShell toolId="wiz" opsLink={{ to: '/cloud', label: 'Open Cloud Security (Module 03)' }}>
      {!ws ? (
        <div className="p-6 text-xs text-slate-400">Loading Wiz CSPM Security Graph...</div>
      ) : (
        <div className="space-y-4">
          {msg && <div className="p-2.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-300">{msg}</div>}

          {/* Posture KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
            <div className="soc-panel-accent rounded-lg p-3"><div className="text-[10px] text-cyan-300">Wiz Posture Score</div><div className="text-2xl font-bold font-mono text-white">{ws.postureScore}/100</div></div>
            <div className="soc-panel rounded-lg p-3"><div className="text-[10px] text-slate-400">Cloud Assets</div><div className="text-2xl font-bold font-mono text-white">{ws.assets.length}</div></div>
            <div className="soc-panel rounded-lg p-3"><div className="text-[10px] text-red-400">Critical Findings</div><div className="text-2xl font-bold font-mono text-red-400">{ws.counts.critical}</div></div>
            <div className="soc-panel rounded-lg p-3"><div className="text-[10px] text-orange-400">Public Exposure</div><div className="text-2xl font-bold font-mono text-orange-400">{ws.counts.publicExposure}</div></div>
            <div className="soc-panel rounded-lg p-3"><div className="text-[10px] text-amber-300">Identity Risks</div><div className="text-2xl font-bold font-mono text-amber-300">{ws.counts.identityRisks}</div></div>
            <div className="soc-panel rounded-lg p-3"><div className="text-[10px] text-indigo-300">Toxic Attack Paths</div><div className="text-2xl font-bold font-mono text-indigo-300">{ws.attackPaths.length}</div></div>
          </div>

          <div className="flex gap-2">
            {[
              { id: 'graph', label: 'Security Graph & Toxic Attack Paths' },
              { id: 'findings', label: `Wiz CSPM Findings (${ws.findings.length})` },
              { id: 'inventory', label: `Cloud Asset & Account Inventory (${ws.assets.length})` },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id as any)}
                className={`px-3 py-1.5 rounded text-xs font-medium border ${tab === t.id ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/50' : 'bg-slate-900 text-slate-400 border-slate-800'}`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === 'graph' && (
            <div className="space-y-4">
              {ws.attackPaths.map((ap: any) => (
                <div key={ap.id} className="soc-panel rounded-xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-bold text-white flex items-center gap-2">
                      <ShieldAlert className="w-4 h-4 text-red-400" /> {ap.title}
                    </div>
                    <div className="flex items-center gap-2">
                      <SeverityBadge severity={ap.severity} />
                      <span className="font-mono text-xs text-red-400 font-bold">Risk {ap.riskScore}/100</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {ap.nodes.map((n: any, idx: number) => (
                      <React.Fragment key={n.step}>
                        <div className="flex-1 min-w-[180px] p-3 rounded-lg bg-slate-950 border border-red-500/35">
                          <div className="text-[10px] font-mono text-orange-400">HOP {n.step} · {n.type}</div>
                          <div className="text-xs font-bold text-white mt-0.5">{n.label}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">{n.detail}</div>
                        </div>
                        {idx < ap.nodes.length - 1 && <ArrowRight className="w-4 h-4 text-red-400 shrink-0 hidden md:block" />}
                      </React.Fragment>
                    ))}
                  </div>
                  <div className="p-2.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200">
                    <strong>Chain-Breaking Remediation:</strong> {ap.breakingControl}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'findings' && (
            <div className="space-y-3">
              <div className="flex gap-2">
                <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="px-2.5 py-1.5 text-xs rounded bg-slate-900 border border-slate-700 text-white">
                  <option value="ALL">All Categories</option>
                  <option value="PUBLIC_EXPOSURE">Public Exposure</option>
                  <option value="EXCESSIVE_PERMISSIONS">Excessive Permissions</option>
                  <option value="INTERNET_EXPOSURE">Internet Exposure</option>
                  <option value="VULNERABLE_WORKLOAD">Vulnerable Workload</option>
                  <option value="IDENTITY_RISK">Identity Risk</option>
                  <option value="MISCONFIGURATION">Misconfiguration</option>
                </select>
              </div>
              <div className="space-y-2">
                {filtered.map((f: any) => (
                  <div key={f.id} className="soc-panel rounded-lg p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-cyan-300">{f.finding_code}</span>
                        <SeverityBadge severity={f.severity} />
                        <StatusBadge status={f.status} />
                        <span className="font-mono text-orange-400">Risk {f.risk_score}</span>
                      </div>
                      <div className="font-semibold text-white">{f.title}</div>
                      <div className="text-slate-400">{f.recommended_remediation}</div>
                      <div className="text-[10px] font-mono text-slate-500">Resource: {f.resource_name} · Owner: {f.asset_owner} · Account: {f.account_id}</div>
                    </div>
                    <button
                      onClick={() => markInRemediation(f.id, f.finding_code)}
                      className="px-3 py-1.5 rounded bg-cyan-600 hover:bg-cyan-500 text-white font-semibold shrink-0"
                    >
                      Trigger Remediation Tracking
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'inventory' && (
            <div className="soc-panel rounded-xl p-4 overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-left text-[10px] uppercase text-slate-500 border-b border-slate-800">
                    <th className="pb-2 pr-3">Asset</th>
                    <th className="pb-2 pr-3">Type</th>
                    <th className="pb-2 pr-3">Account</th>
                    <th className="pb-2 pr-3">Exposure</th>
                    <th className="pb-2 pr-3">Criticality</th>
                    <th className="pb-2">Owner</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {ws.assets.map((a: any) => (
                    <tr key={a.id}>
                      <td className="py-2 pr-3 font-mono text-cyan-300 flex items-center gap-1.5"><CloudCog className="w-3.5 h-3.5" /> {a.name}</td>
                      <td className="py-2 pr-3 text-slate-300">{a.asset_type}</td>
                      <td className="py-2 pr-3 font-mono text-slate-400">{a.cloud_account}</td>
                      <td className="py-2 pr-3"><StatusBadge status={a.exposure} /></td>
                      <td className="py-2 pr-3"><SeverityBadge severity={a.criticality} /></td>
                      <td className="py-2 text-white">{a.owner_name}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </ToolWorkspaceShell>
  );
};
