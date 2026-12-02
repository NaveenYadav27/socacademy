import React, { useEffect, useState, useCallback } from 'react';
import { Network, ArrowRight, Search } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { ToolWorkspaceShell } from '../../components/ToolWorkspaceShell';
import { SeverityBadge, StatusBadge } from '../../components/Badges';

export const NetworkingLabPage: React.FC = () => {
  const [ws, setWs] = useState<any>(null);
  const [tab, setTab] = useState<'topology' | 'firewall' | 'dns' | 'tcp'>('topology');
  const [selectedNode, setSelectedNode] = useState<any>(null);
  const [actionFilter, setActionFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    const res = await apiFetch(`/tools/networking/workspace?action=${actionFilter}&search=${encodeURIComponent(search)}`);
    setWs(res);
    if (!selectedNode && res.topologyNodes?.[0]) setSelectedNode(res.topologyNodes[0]);
  }, [actionFilter, search, selectedNode]);

  useEffect(() => {
    load();
  }, [actionFilter, search]);

  return (
    <ToolWorkspaceShell toolId="networking" opsLink={{ to: '/siem', label: 'Correlate Network Flows in SIEM' }}>
      {!ws ? (
        <div className="p-6 text-xs text-slate-400">Loading Networking & Security Protocol Lab...</div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'topology', label: 'Network Topology, Packet Flow & OSI Stack' },
              { id: 'firewall', label: `Firewall Log Explorer (${ws.firewallLogs.length})` },
              { id: 'dns', label: `DNS Query & Tunneling Explorer (${ws.dnsQueries.length})` },
              { id: 'tcp', label: `TCP Connection & TLS Visualizer (${ws.tcpConnections.length})` },
            ].map((t) => (
              <button key={t.id} onClick={() => setTab(t.id as any)} className={`px-3 py-1.5 rounded text-xs font-medium border ${tab === t.id ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/50' : 'bg-slate-900 text-slate-400 border-slate-800'}`}>
                {t.label}
              </button>
            ))}
          </div>

          {tab === 'topology' && (
            <div className="space-y-4">
              <div className="soc-panel rounded-xl p-4 space-y-3">
                <div className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                  <Network className="w-4 h-4" /> Interactive Enterprise Packet Traversal Topology (Click Any Hop)
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {ws.topologyNodes.map((n: any, idx: number) => (
                    <React.Fragment key={n.id}>
                      <button
                        onClick={() => setSelectedNode(n)}
                        className={`flex-1 min-w-[165px] text-left p-3 rounded-lg border text-xs transition-all ${
                          n.status === 'MALICIOUS' || n.status === 'COMPROMISED'
                            ? 'bg-red-500/10 border-red-500/45'
                            : 'bg-slate-900/80 border-slate-700'
                        } ${selectedNode?.id === n.id ? 'ring-2 ring-cyan-400' : ''}`}
                      >
                        <div className="flex justify-between items-center mb-1">
                          <span className="font-mono text-[10px] text-cyan-300">{n.layer}</span>
                          <StatusBadge status={n.status} />
                        </div>
                        <div className="font-bold text-white">{n.label}</div>
                        <div className="font-mono text-[10px] text-slate-400 mt-0.5">{n.ip} · {n.subnet}</div>
                      </button>
                      {idx < ws.topologyNodes.length - 1 && <ArrowRight className="w-4 h-4 text-cyan-400 shrink-0 hidden md:block" />}
                    </React.Fragment>
                  ))}
                </div>
                {selectedNode && (
                  <div className="p-3 rounded-lg bg-slate-950 border border-cyan-500/35 text-xs text-slate-200">
                    <strong className="text-cyan-300">{selectedNode.label} ({selectedNode.ip}):</strong> {selectedNode.detail}
                  </div>
                )}
              </div>

              {/* OSI Model Reference */}
              <div className="soc-panel rounded-xl p-4">
                <div className="text-xs font-bold uppercase text-slate-200 mb-2">OSI Model & SOC Forensic Protocol Reference</div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                  {ws.osiReference.map((o: any) => (
                    <div key={o.layer} className="p-3 rounded bg-slate-900/75 border border-slate-800 space-y-1">
                      <div className="font-mono font-bold text-cyan-300">{o.layer}</div>
                      <div className="text-white font-medium">{o.protocols}</div>
                      <div className="text-[11px] text-slate-400">SOC Artifacts: {o.socArtifacts}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'firewall' && (
            <div className="soc-panel rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap gap-2">
                {['ALL', 'ALLOW', 'DENY'].map((a) => (
                  <button key={a} onClick={() => setActionFilter(a)} className={`px-3 py-1 rounded text-xs border ${actionFilter === a ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/50' : 'bg-slate-950 text-slate-400 border-slate-800'}`}>{a}</button>
                ))}
                <div className="relative ml-auto">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                  <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter IP, port (4444, 445)..." className="pl-8 pr-3 py-1 text-xs rounded bg-slate-950 border border-slate-700 text-white" />
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs font-mono">
                  <thead>
                    <tr className="text-left text-[10px] uppercase text-slate-500 border-b border-slate-800">
                      <th className="pb-2 pr-3">Time</th>
                      <th className="pb-2 pr-3">Source → Dest IP:Port</th>
                      <th className="pb-2 pr-3">Action</th>
                      <th className="pb-2 pr-3">Bytes</th>
                      <th className="pb-2 pr-3">Rule</th>
                      <th className="pb-2">Verdict</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {ws.firewallLogs.map((f: any) => (
                      <tr key={f.id}>
                        <td className="py-2 pr-3 text-slate-400">{f.time}</td>
                        <td className="py-2 pr-3 text-cyan-200">{f.srcIp} → {f.dstIp}:{f.dstPort}/{f.proto}</td>
                        <td className="py-2 pr-3"><StatusBadge status={f.action === 'DENY' ? 'DENIED' : 'ACTIVE'} /></td>
                        <td className="py-2 pr-3 text-slate-300">{f.bytesOut.toLocaleString()}</td>
                        <td className="py-2 pr-3 text-slate-400">{f.rule}</td>
                        <td className="py-2 text-amber-300 font-bold">{f.verdict}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'dns' && (
            <div className="soc-panel rounded-xl p-4 overflow-x-auto">
              <table className="w-full text-xs font-mono">
                <thead>
                  <tr className="text-left text-[10px] uppercase text-slate-500 border-b border-slate-800">
                    <th className="pb-2 pr-3">Time</th>
                    <th className="pb-2 pr-3">Client</th>
                    <th className="pb-2 pr-3">Type</th>
                    <th className="pb-2 pr-3">DNS Query</th>
                    <th className="pb-2 pr-3">Entropy</th>
                    <th className="pb-2">Verdict</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {ws.dnsQueries.map((d: any) => (
                    <tr key={d.id}>
                      <td className="py-2 pr-3 text-slate-400">{d.time}</td>
                      <td className="py-2 pr-3 text-slate-300">{d.clientIp}</td>
                      <td className="py-2 pr-3 text-indigo-300">{d.qtype}</td>
                      <td className="py-2 pr-3 text-cyan-200 break-all">{d.query}</td>
                      <td className={`py-2 pr-3 font-bold ${d.entropy >= 4.2 ? 'text-red-400' : 'text-slate-300'}`}>{d.entropy}</td>
                      <td className="py-2 text-amber-300 font-bold">{d.verdict}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'tcp' && (
            <div className="space-y-2.5">
              {ws.tcpConnections.map((c: any) => (
                <div key={c.id} className="soc-panel rounded-xl p-3.5 text-xs flex flex-col lg:flex-row lg:items-center justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 font-mono">
                      <span className="text-cyan-300 font-bold">{c.src} → {c.dst}</span>
                      <SeverityBadge severity={c.risk} />
                      <StatusBadge status={c.state} />
                    </div>
                    <div className="text-slate-200 font-mono text-[11px]">{c.handshake}</div>
                  </div>
                  <div className="font-mono text-[11px] text-slate-400">TLS: <span className="text-amber-300">{c.tls}</span> · Duration: {c.durationSec}s</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </ToolWorkspaceShell>
  );
};
