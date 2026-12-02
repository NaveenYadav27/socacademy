import React, { useEffect, useState } from 'react';
import { Play, CheckCircle2, Ticket } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { ToolWorkspaceShell } from '../../components/ToolWorkspaceShell';
import { SeverityBadge, StatusBadge } from '../../components/Badges';

export const Rapid7LabPage: React.FC = () => {
  const [ws, setWs] = useState<any>(null);
  const [scanName, setScanName] = useState('Emergency CVE-2025-21904 Prod Verification');
  const [scope, setScope] = useState('10.42.0.0/16, 198.51.100.44');
  const [sevFilter, setSevFilter] = useState('ALL');
  const [msg, setMsg] = useState('');

  const load = async () => setWs(await apiFetch('/tools/rapid7/workspace'));
  useEffect(() => {
    load();
  }, []);

  const launchScan = async () => {
    await apiFetch('/tools/rapid7/scans', {
      method: 'POST',
      body: JSON.stringify({ scanName, targetScope: scope, scanTemplate: 'Full Audit + Exploit Verification' }),
    });
    setMsg(`Rapid7 InsightVM Scan "${scanName}" completed across 8 enterprise assets.`);
    await load();
  };

  const verifyFix = async (vulnId: string, cve: string) => {
    await apiFetch(`/vulnerabilities/${vulnId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'VERIFIED', verificationStatus: 'VERIFIED_FIXED' }),
    });
    setMsg(`Rapid7 Verification Rescan confirmed ${cve} is fixed (synced with Vulnerability Management Module 04).`);
    await load();
  };

  const openJira = async (v: any) => {
    const res = await apiFetch('/tools/jira/tickets', {
      method: 'POST',
      body: JSON.stringify({
        title: `Remediate ${v.cve_id} (${v.affected_application})`,
        ticketType: 'VULNERABILITY',
        priority: v.priority,
        assigneeName: v.remediation_owner,
        linkedEntityId: v.id,
      }),
    });
    setMsg(`Created linked Jira Remediation Ticket ${res.ticket.ticket_key} for ${v.remediation_owner}.`);
    await load();
  };

  const filteredVulns = (ws?.vulnerabilities || []).filter((v: any) => sevFilter === 'ALL' || v.severity === sevFilter);

  return (
    <ToolWorkspaceShell toolId="rapid7" opsLink={{ to: '/vulnerabilities', label: 'Open Vulnerability Mgmt (Module 04)' }}>
      {!ws ? (
        <div className="p-6 text-xs text-slate-400">Loading Rapid7 InsightVM Engine...</div>
      ) : (
        <div className="space-y-4">
          {msg && <div className="p-2.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-300">{msg}</div>}

          <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
            <div className="soc-panel rounded-lg p-3"><div className="text-[10px] text-slate-400">Discovered Assets</div><div className="text-2xl font-bold font-mono text-white">{ws.summary.discoveredAssets}</div></div>
            <div className="soc-panel rounded-lg p-3"><div className="text-[10px] text-red-400">Critical CVEs</div><div className="text-2xl font-bold font-mono text-red-400">{ws.summary.criticalCount}</div></div>
            <div className="soc-panel rounded-lg p-3"><div className="text-[10px] text-amber-300">Overdue Aging</div><div className="text-2xl font-bold font-mono text-amber-300">{ws.summary.overdueCount}</div></div>
            <div className="soc-panel rounded-lg p-3"><div className="text-[10px] text-cyan-300">Avg Real Risk</div><div className="text-2xl font-bold font-mono text-cyan-300">{ws.summary.avgRealRisk}</div></div>
            <div className="soc-panel rounded-lg p-3"><div className="text-[10px] text-emerald-400">Scans Logged</div><div className="text-2xl font-bold font-mono text-emerald-400">{ws.summary.scansCompleted}</div></div>
            <div className="soc-panel rounded-lg p-3"><div className="text-[10px] text-slate-400">Total Findings</div><div className="text-2xl font-bold font-mono text-white">{ws.summary.totalVulns}</div></div>
          </div>

          {/* Launch Simulated Vulnerability Scan */}
          <div className="soc-panel-accent rounded-xl p-4 grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
            <div className="lg:col-span-5">
              <label className="block text-[10px] font-mono uppercase text-cyan-300 mb-1">Scan Name</label>
              <input value={scanName} onChange={(e) => setScanName(e.target.value)} className="w-full px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white" />
            </div>
            <div className="lg:col-span-4">
              <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Target CIDR / Assets</label>
              <input value={scope} onChange={(e) => setScope(e.target.value)} className="w-full px-2.5 py-1.5 text-xs font-mono rounded bg-slate-950 border border-slate-700 text-white" />
            </div>
            <div className="lg:col-span-3">
              <button onClick={launchScan} className="w-full py-2 px-3 rounded bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5">
                <Play className="w-3.5 h-3.5" /> Launch Simulated Scan
              </button>
            </div>
          </div>

          {/* Vulnerabilities Table */}
          <div className="soc-panel rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">Prioritized CVE Backlog (Rapid7 Real Risk + Aging)</h3>
              <select value={sevFilter} onChange={(e) => setSevFilter(e.target.value)} className="px-2 py-1 text-xs rounded bg-slate-950 border border-slate-700 text-white">
                <option value="ALL">All Severities</option>
                <option value="CRITICAL">CRITICAL</option>
                <option value="HIGH">HIGH</option>
                <option value="MEDIUM">MEDIUM</option>
              </select>
            </div>
            <div className="space-y-2">
              {filteredVulns.map((v: any) => (
                <div key={v.id} className="p-3 rounded-lg bg-slate-900/75 border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-cyan-300">{v.cve_id}</span>
                      <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-slate-800 text-white">CVSS {v.cvss_score}</span>
                      <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-orange-500/15 text-orange-300">Risk {v.realRiskScore}/1000</span>
                      <SeverityBadge severity={v.severity} />
                      <StatusBadge status={v.status} />
                      {v.overdue && <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-red-500/20 text-red-300 font-bold">OVERDUE</span>}
                    </div>
                    <div className="font-semibold text-white">{v.vulnerability_type} — {v.affected_application}</div>
                    <div className="text-[11px] font-mono text-slate-400">Owner: {v.remediation_owner} · Aging: {v.daysOpen}d · Exploit: {v.exploitability}</div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button onClick={() => openJira(v)} className="px-2.5 py-1.5 rounded bg-blue-600 hover:bg-blue-500 text-white font-semibold inline-flex items-center gap-1">
                      <Ticket className="w-3.5 h-3.5" /> Create Jira
                    </button>
                    {v.status !== 'VERIFIED' && v.status !== 'CLOSED' && (
                      <button onClick={() => verifyFix(v.id, v.cve_id)} className="px-2.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Verify Fix (Rescan)
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Scan History */}
          <div className="soc-panel rounded-xl p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">Rapid7 Enterprise Scan History</h3>
            <div className="space-y-1.5 text-xs">
              {ws.scans.map((s: any) => (
                <div key={s.id} className="p-2.5 rounded bg-slate-900/75 border border-slate-800 flex flex-wrap items-center justify-between gap-2 font-mono">
                  <span className="text-white font-sans font-semibold">{s.scan_name}</span>
                  <span className="text-slate-400">{s.target_scope}</span>
                  <span className="text-red-400">{s.critical_found} Crit / {s.high_found} High</span>
                  <span className="text-slate-500">{new Date(s.started_at).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </ToolWorkspaceShell>
  );
};
