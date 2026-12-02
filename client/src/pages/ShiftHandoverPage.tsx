import React, { useEffect, useState, useCallback } from 'react';
import { ArrowLeftRight, Sparkles, CheckCircle2, AlertTriangle } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { StatusBadge, SeverityBadge } from '../components/Badges';

export const ShiftHandoverPage: React.FC = () => {
  const { can, refreshTopbar } = useAuth();
  const [handovers, setHandovers] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [direction, setDirection] = useState<'US_TO_INDIA' | 'INDIA_TO_US'>('US_TO_INDIA');
  const [notes, setNotes] = useState('');
  const [blockerText, setBlockerText] = useState('');
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    const res = await apiFetch('/handovers');
    setHandovers(res.handovers || []);
    if (selected) {
      const fresh = res.handovers.find((h: any) => h.id === selected.id);
      if (fresh) setSelected(fresh);
    } else if (res.handovers?.length > 0) {
      setSelected(res.handovers[0]);
    }
  }, [selected]);

  useEffect(() => {
    load();
  }, []);

  const generateHandover = async () => {
    const res = await apiFetch('/handovers/generate', {
      method: 'POST',
      body: JSON.stringify({
        direction,
        notes,
        customBlockers: blockerText.trim() ? [blockerText.trim()] : [],
      }),
    });
    setNotes('');
    setBlockerText('');
    setSelected(res.handover);
    setMsg(`Auto-generated ${res.handover.handover_code} from live unresolved incidents, alerts, SLAs & vulnerabilities.`);
    await load();
    await refreshTopbar();
  };

  const acknowledge = async (accept: boolean) => {
    if (!selected) return;
    const res = await apiFetch(`/handovers/${selected.id}/acknowledge`, {
      method: 'POST',
      body: JSON.stringify({ accept, notes: accept ? 'Formal shift acceptance signed off.' : 'Shift handover acknowledged.' }),
    });
    setSelected(res.handover);
    setMsg(accept ? `Handover ${selected.handover_code} formally ACCEPTED.` : `Handover ${selected.handover_code} ACKNOWLEDGED.`);
    await load();
    await refreshTopbar();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-400">
            <ArrowLeftRight className="w-4 h-4" />
            Module 07 · 24×7 Shift Handover Management (India ↔ US)
          </div>
          <h1 className="text-xl font-bold text-white mt-0.5">Automated Shift Transition, Blockers & Formal Sign-Off</h1>
        </div>
      </div>

      {msg && <div className="p-2.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-300">{msg}</div>}

      {/* Auto-Generate Handover Bar */}
      {can('handovers:manage') && (
        <div className="soc-panel-accent rounded-xl p-4 grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-3">
            <label className="block text-[10px] text-cyan-300 uppercase font-mono mb-1">Transition Direction</label>
            <select
              value={direction}
              onChange={(e) => setDirection(e.target.value as any)}
              className="w-full px-2.5 py-2 text-xs rounded bg-slate-950 border border-slate-700 text-white"
            >
              <option value="US_TO_INDIA">US Business Hours → India SOC Pod</option>
              <option value="INDIA_TO_US">India SOC Pod → US Operations Lead</option>
            </select>
          </div>
          <div className="lg:col-span-3">
            <label className="block text-[10px] text-slate-400 uppercase font-mono mb-1">Additional Blocker (Optional)</label>
            <input
              value={blockerText}
              onChange={(e) => setBlockerText(e.target.value)}
              placeholder="e.g. Awaiting AWS engineering change window..."
              className="w-full px-2.5 py-2 text-xs rounded bg-slate-950 border border-slate-700 text-white"
            />
          </div>
          <div className="lg:col-span-3">
            <label className="block text-[10px] text-slate-400 uppercase font-mono mb-1">Shift Lead Notes</label>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Key context for incoming lead..."
              className="w-full px-2.5 py-2 text-xs rounded bg-slate-950 border border-slate-700 text-white"
            />
          </div>
          <div className="lg:col-span-3">
            <button
              onClick={generateHandover}
              className="w-full py-2 px-3 rounded-md bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" /> Auto-Generate From Live Records
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Handover Audit History */}
        <div className="xl:col-span-4 soc-panel rounded-xl p-3 max-h-[70vh] overflow-y-auto space-y-2">
          {handovers.map((h) => (
            <button
              key={h.id}
              onClick={() => setSelected(h)}
              className={`w-full text-left p-3 rounded-lg border transition-colors ${
                selected?.id === h.id ? 'bg-cyan-500/10 border-cyan-500/50' : 'bg-slate-900/75 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-mono text-xs font-bold text-cyan-300">{h.handover_code}</span>
                <StatusBadge status={h.status} />
              </div>
              <div className="text-[11px] font-semibold text-white">{h.direction.replace(/_/g, ' → ')}</div>
              <div className="text-[10px] text-slate-400 mt-1">
                {h.outgoingLeadName} → {h.incomingLeadName}
              </div>
              <div className="text-[10px] font-mono text-slate-500 mt-1">
                {new Date(h.created_at).toLocaleString()} · {h.openP1P2Incidents.length} P1/P2 Inc · {h.unresolvedAlerts.length} Alerts
              </div>
            </button>
          ))}
        </div>

        {/* Selected Handover Briefing */}
        <div className="xl:col-span-8 soc-panel rounded-xl p-5 max-h-[70vh] overflow-y-auto space-y-4">
          {selected && (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-base font-bold text-cyan-300">{selected.handover_code}</span>
                    <StatusBadge status={selected.status} />
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    Outgoing: <strong className="text-white">{selected.outgoingLeadName}</strong> → Incoming: <strong className="text-white">{selected.incomingLeadName}</strong>
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                    Shift Window: {new Date(selected.shift_start).toLocaleString()} — {new Date(selected.shift_end).toLocaleString()}
                  </div>
                </div>
                {can('handovers:manage') && selected.status !== 'ACCEPTED' && (
                  <div className="flex gap-2">
                    <button onClick={() => acknowledge(false)} className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs text-slate-200">
                      Acknowledge
                    </button>
                    <button onClick={() => acknowledge(true)} className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Accept Ownership
                    </button>
                  </div>
                )}
              </div>

              <div className="p-3 rounded-lg bg-slate-900/80 border border-slate-800 text-xs text-slate-200 leading-relaxed">
                {selected.summary_text}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-slate-900/75 border border-slate-800">
                  <div className="text-xs font-semibold text-red-400 mb-2">Open P1/P2 Incidents ({selected.openP1P2Incidents.length})</div>
                  {selected.openP1P2Incidents.length === 0 ? <div className="text-xs text-slate-500">None open.</div> : (
                    <div className="space-y-1.5">
                      {selected.openP1P2Incidents.map((i: any, idx: number) => (
                        <div key={idx} className="text-xs p-2 rounded bg-slate-950 border border-slate-800 flex items-center justify-between gap-2">
                          <div className="truncate"><span className="font-mono text-cyan-300 mr-1.5">{i.code}</span>{i.title}</div>
                          <SeverityBadge severity={i.priority} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="p-3 rounded-lg bg-slate-900/75 border border-slate-800">
                  <div className="text-xs font-semibold text-amber-300 mb-2">Unresolved Alerts & SLA Risks ({selected.unresolvedAlerts.length})</div>
                  {selected.unresolvedAlerts.length === 0 ? <div className="text-xs text-slate-500">Zero unresolved alerts.</div> : (
                    <div className="space-y-1.5 max-h-36 overflow-y-auto">
                      {selected.unresolvedAlerts.map((a: any, idx: number) => (
                        <div key={idx} className="text-xs p-2 rounded bg-slate-950 border border-slate-800 flex items-center justify-between gap-2">
                          <div className="truncate"><span className="font-mono text-cyan-300 mr-1.5">{a.code}</span>{a.title}</div>
                          <span className="text-[10px] font-mono text-slate-400 shrink-0">{a.owner}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="p-3 rounded-lg bg-slate-900/75 border border-slate-800">
                  <div className="text-xs font-semibold text-orange-300 mb-2">Vulnerability & Client Follow-Ups</div>
                  <div className="space-y-1.5 text-xs">
                    {selected.vulnFollowups.map((v: any, idx: number) => (
                      <div key={idx} className="p-2 rounded bg-slate-950 border border-slate-800">
                        <span className="font-mono text-orange-300">{v.cve || v.code}</span> · Owner: {v.owner} ({v.status})
                      </div>
                    ))}
                    {selected.pendingClientResponses.map((c: any, idx: number) => (
                      <div key={`c-${idx}`} className="p-2 rounded bg-slate-950 border border-cyan-500/20">
                        <span className="text-cyan-300">{c.stakeholder}</span>: {c.topic}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-slate-900/75 border border-slate-800">
                  <div className="text-xs font-semibold text-red-300 mb-2 flex items-center gap-1.5"><AlertTriangle className="w-3.5 h-3.5" /> Blockers & Next Actions</div>
                  <ul className="list-disc pl-4 text-xs text-red-200/90 space-y-1 mb-2">
                    {selected.blockers.map((b: string, i: number) => <li key={i}>{b}</li>)}
                  </ul>
                  <div className="space-y-1">
                    {selected.nextActions.map((na: any, i: number) => (
                      <div key={i} className="text-xs text-slate-300">→ {na.action} <span className="text-cyan-400 font-mono">({na.owner})</span></div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Handover Checklist & Audit Timestamps */}
              <div className="p-3 rounded-lg bg-slate-900/75 border border-slate-800">
                <div className="text-xs font-semibold text-slate-200 mb-2">Handover Verification Checklist</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {selected.checklist.map((item: any, idx: number) => (
                    <div key={idx} className="text-xs flex items-center gap-2 text-slate-300">
                      <CheckCircle2 className={`w-3.5 h-3.5 ${item.checked ? 'text-emerald-400' : 'text-slate-600'}`} />
                      <span>{item.item}</span>
                    </div>
                  ))}
                </div>
                {selected.accepted_at && (
                  <div className="mt-3 pt-2 border-t border-slate-800 text-[11px] font-mono text-emerald-400">
                    Accepted by {selected.acceptedByName} at {new Date(selected.accepted_at).toLocaleString()}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
