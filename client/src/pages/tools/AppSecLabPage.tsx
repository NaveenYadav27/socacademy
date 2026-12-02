import React, { useEffect, useState } from 'react';
import { Code2, Play, Ticket, CheckCircle2, ShieldAlert } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { ToolWorkspaceShell } from '../../components/ToolWorkspaceShell';
import { SeverityBadge, StatusBadge } from '../../components/Badges';

export const AppSecLabPage: React.FC<{ mode: 'ghas' | 'sast-dast' }> = ({ mode }) => {
  const [ws, setWs] = useState<any>(null);
  const [selected, setSelected] = useState<any>(null);
  const [sourceFilter, setSourceFilter] = useState('ALL');
  const [dastUrl, setDastUrl] = useState('https://api.meridianfintech.com');
  const [dastScanRes, setDastScanRes] = useState<any>(null);
  const [msg, setMsg] = useState('');

  const load = async () => {
    const res = await apiFetch(`/tools/appsec/workspace?mode=${mode}`);
    setWs(res);
    if (selected) {
      const fresh = res.findings.find((f: any) => f.id === selected.id);
      setSelected(fresh || res.findings[0] || null);
    } else if (res.findings?.length > 0) {
      setSelected(res.findings[0]);
    }
  };

  useEffect(() => {
    setSelected(null);
    setSourceFilter('ALL');
    setMsg('');
    load();
  }, [mode]);

  const updateFinding = async (id: string, body: any, text: string) => {
    await apiFetch(`/tools/appsec/findings/${id}`, { method: 'PATCH', body: JSON.stringify(body) });
    setMsg(text);
    await load();
  };

  const runDast = async () => {
    const res = await apiFetch('/tools/appsec/dast-scan', { method: 'POST', body: JSON.stringify({ targetUrl: dastUrl }) });
    setDastScanRes(res);
    setMsg(`Simulated DAST OWASP Top 10 scan completed against ${res.targetUrl} — confirmed DAST-501 (SSRF) & DAST-502 (HSTS/TLS 1.1).`);
  };

  const list = (ws?.findings || []).filter((f: any) => sourceFilter === 'ALL' || f.tool_source === sourceFilter);

  return (
    <ToolWorkspaceShell
      toolId={mode === 'ghas' ? 'github-security' : 'sast-dast'}
      opsLink={{ to: '/vulnerabilities', label: 'Open Vulnerability Mgmt (Module 04)' }}
    >
      {!ws ? (
        <div className="p-6 text-xs text-slate-400">Loading Application Security Lab...</div>
      ) : (
        <div className="space-y-4">
          {msg && <div className="p-2.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-300">{msg}</div>}

          {mode === 'sast-dast' && (
            <div className="soc-panel-accent rounded-xl p-4 flex flex-col md:flex-row md:items-end gap-3">
              <div className="flex-1">
                <label className="block text-[10px] font-mono uppercase text-cyan-300 mb-1">Simulated DAST Target Web/API Endpoint (Safe Sandbox)</label>
                <input value={dastUrl} onChange={(e) => setDastUrl(e.target.value)} className="w-full px-3 py-1.5 text-xs font-mono rounded bg-slate-950 border border-slate-700 text-white" />
              </div>
              <button onClick={runDast} className="px-4 py-2 rounded bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold inline-flex items-center gap-1.5">
                <Play className="w-3.5 h-3.5" /> Run Simulated DAST OWASP Scan
              </button>
            </div>
          )}

          {dastScanRes && (
            <div className="p-3 rounded-lg bg-slate-900/80 border border-cyan-500/35 text-xs">
              <div className="font-mono text-cyan-300 font-bold mb-1">DAST Probe Checks Completed ({dastScanRes.targetUrl}):</div>
              <div className="flex flex-wrap gap-1.5">
                {dastScanRes.checksRun.map((c: string) => (
                  <span key={c} className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300">{c}</span>
                ))}
              </div>
            </div>
          )}

          {/* Repository Inventory (GHAS) */}
          {mode === 'ghas' && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              {ws.repositories.map((r: any) => (
                <div key={r.name} className="soc-panel rounded-lg p-3 text-xs space-y-1">
                  <div className="font-mono font-bold text-cyan-300 truncate">{r.name}</div>
                  <div className="text-[10px] text-slate-400">Owner: {r.owner} · Branch: {r.branch}</div>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {r.secretScanning && <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300">Secrets</span>}
                    {r.codeql && <span className="text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300">CodeQL</span>}
                    {r.dependabot && <span className="text-[9px] px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-300">Dependabot</span>}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {(mode === 'ghas'
              ? ['ALL', 'GHAS_SECRET', 'GHAS_CODE', 'GHAS_DEPENDABOT']
              : ['ALL', 'SAST', 'DAST', 'GHAS_CODE', 'GHAS_SECRET']
            ).map((sf) => (
              <button key={sf} onClick={() => setSourceFilter(sf)} className={`px-3 py-1.5 rounded text-xs font-medium border ${sourceFilter === sf ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/50' : 'bg-slate-900 text-slate-400 border-slate-800'}`}>
                {sf.replace('_', ' ')}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            <div className="xl:col-span-5 soc-panel rounded-xl p-3 space-y-2 max-h-[60vh] overflow-y-auto">
              {list.map((f: any) => (
                <button
                  key={f.id}
                  onClick={() => setSelected(f)}
                  className={`w-full text-left p-3 rounded-lg border text-xs ${selected?.id === f.id ? 'bg-cyan-500/10 border-cyan-500/50' : 'bg-slate-900/75 border-slate-800'}`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="font-mono font-bold text-cyan-300">{f.finding_code}</span>
                    <div className="flex gap-1"><SeverityBadge severity={f.severity} /><StatusBadge status={f.status} /></div>
                  </div>
                  <div className="font-semibold text-white">{f.title}</div>
                  <div className="text-[10px] font-mono text-slate-400 mt-1">{f.tool_source} · {f.cwe_id} · {f.repository}</div>
                </button>
              ))}
            </div>

            <div className="xl:col-span-7 soc-panel rounded-xl p-4 space-y-3">
              {selected && (
                <>
                  <div className="border-b border-slate-800 pb-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-sm font-bold text-cyan-300">{selected.finding_code} · {selected.cwe_id}</span>
                      <div className="flex gap-1.5">
                        {selected.pr_number && <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300">PR #{selected.pr_number}</span>}
                        {selected.jira_ticket_key && <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-500/15 text-blue-300">Jira {selected.jira_ticket_key}</span>}
                        <StatusBadge status={selected.status} />
                      </div>
                    </div>
                    <h3 className="text-sm font-bold text-white mt-1">{selected.title}</h3>
                    <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                      {selected.owasp_category} · Owner: {selected.developer_owner} · {selected.file_path}:{selected.line_number}
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-[#050912] border border-red-500/35">
                    <div className="text-[10px] font-mono uppercase text-red-400 mb-1.5 flex items-center gap-1">
                      <Code2 className="w-3.5 h-3.5" /> Vulnerable Code / HTTP Capture (Safe Static Inspection)
                    </div>
                    <pre className="text-[11px] font-mono text-amber-200 overflow-x-auto whitespace-pre-wrap">{selected.vulnerable_snippet}</pre>
                  </div>

                  <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-100">
                    <strong className="text-emerald-300 flex items-center gap-1 mb-0.5"><ShieldAlert className="w-3.5 h-3.5" /> Secure Remediation Guidance</strong>
                    {selected.remediation_guidance}
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      onClick={() => updateFinding(selected.id, { status: 'VALIDATED', validationNotes: 'Confirmed exploitable true positive by SOC review.' }, `Validated ${selected.finding_code} as True Positive.`)}
                      className="px-3 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold"
                    >
                      Validate True Positive
                    </button>
                    <button
                      onClick={() => updateFinding(selected.id, { createJira: true }, `Created linked Jira remediation ticket for ${selected.developer_owner}.`)}
                      className="px-3 py-1.5 rounded bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Ticket className="w-3.5 h-3.5" /> Assign Jira to Developer
                    </button>
                    <button
                      onClick={() => updateFinding(selected.id, { status: 'VERIFIED_CLOSED', validationNotes: 'Remediation verified clean via rescan.' }, `Verified & closed ${selected.finding_code} with audit evidence.`)}
                      className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Verify & Close
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </ToolWorkspaceShell>
  );
};
