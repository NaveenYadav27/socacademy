import React, { useEffect, useState, useCallback } from 'react';
import { Users, Award, AlertTriangle, MessageSquarePlus, ArrowRightLeft } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/Badges';

export const TeamManagementPage: React.FC = () => {
  const { can } = useAuth();
  const [data, setData] = useState<any>(null);
  const [selected, setSelected] = useState<any>(null);
  const [coaching, setCoaching] = useState({ category: 'QUALITY', rating: 4, feedback: '', actionPlan: '' });
  const [reassignTarget, setReassignTarget] = useState('');
  const [msg, setMsg] = useState('');

  const loadData = useCallback(async () => {
    const res = await apiFetch('/team');
    setData(res);
    if (selected) {
      const fresh = res.members.find((m: any) => m.id === selected.id);
      if (fresh) setSelected(fresh);
    } else if (res.members.length > 0) {
      setSelected(res.members[0]);
    }
  }, [selected]);

  useEffect(() => {
    loadData();
  }, []);

  const updateMember = async (id: string, payload: Record<string, unknown>, text: string) => {
    await apiFetch(`/team/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
    setMsg(text);
    await loadData();
  };

  const addCoaching = async () => {
    if (!selected || !coaching.feedback.trim()) return;
    await apiFetch(`/team/${selected.id}/coaching`, { method: 'POST', body: JSON.stringify(coaching) });
    setCoaching({ category: 'QUALITY', rating: 4, feedback: '', actionPlan: '' });
    setMsg(`Coaching feedback recorded for ${selected.fullName}.`);
    await loadData();
  };

  const reassignTicket = async (entityType: 'ALERT' | 'INCIDENT', entityId: string) => {
    if (!reassignTarget) return;
    await apiFetch('/team/reassign', { method: 'POST', body: JSON.stringify({ entityType, entityId, toUserId: reassignTarget }) });
    setMsg(`Ticket reassigned successfully; live workloads updated.`);
    await loadData();
  };

  if (!data) return <div className="p-8 text-sm text-slate-400">Loading 24×7 Global SOC Roster...</div>;

  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-400">
          <Users className="w-4 h-4" />
          Module 06 · 24×7 Team Management (US Lead + India SOC Pods)
        </div>
        <h1 className="text-xl font-bold text-white mt-0.5">Analyst Workload, Shift Allocation, Coaching & Onboarding</h1>
      </div>

      {msg && <div className="p-2.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-300">{msg}</div>}

      {/* Team Structure Counters */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
        <div className="soc-panel-accent rounded-lg p-3"><div className="text-[11px] text-cyan-300">SOC Ops Lead</div><div className="text-2xl font-bold font-mono text-white">{data.structure.socLeads}</div></div>
        <div className="soc-panel rounded-lg p-3"><div className="text-[11px] text-slate-400">L1 Analysts</div><div className="text-2xl font-bold font-mono text-white">{data.structure.l1Analysts}</div></div>
        <div className="soc-panel rounded-lg p-3"><div className="text-[11px] text-slate-400">L2 Analysts</div><div className="text-2xl font-bold font-mono text-white">{data.structure.l2Analysts}</div></div>
        <div className="soc-panel rounded-lg p-3"><div className="text-[11px] text-slate-400">L3 Engineers</div><div className="text-2xl font-bold font-mono text-white">{data.structure.l3Engineers}</div></div>
        <div className="soc-panel rounded-lg p-3"><div className="text-[11px] text-slate-400">IR Lead</div><div className="text-2xl font-bold font-mono text-white">{data.structure.irLeads}</div></div>
        <div className="soc-panel rounded-lg p-3"><div className="text-[11px] text-red-400">Overloaded</div><div className="text-2xl font-bold font-mono text-red-400">{data.structure.overloadedCount}</div></div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-7 soc-panel rounded-xl p-3 max-h-[70vh] overflow-y-auto space-y-2">
          {data.members.map((m: any) => (
            <button
              key={m.id}
              onClick={() => setSelected(m)}
              className={`w-full text-left p-3 rounded-lg border transition-colors ${
                selected?.id === m.id ? 'bg-cyan-500/10 border-cyan-500/50' : 'bg-slate-900/75 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-white">{m.fullName}</span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300">{m.tier}</span>
                  <span className="text-[10px] text-slate-400">{m.region} · {m.shiftName}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  {m.overloaded && <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-500/20 text-red-300 font-semibold flex items-center gap-1"><AlertTriangle className="w-3 h-3" /> OVERLOADED</span>}
                  <StatusBadge status={m.availability} />
                </div>
              </div>
              <div className="grid grid-cols-4 gap-2 text-[11px] font-mono text-slate-400 mt-1.5">
                <span>Assigned: <strong className="text-white">{m.assignedTicketsCount}/{m.maxCapacity}</strong></span>
                <span>SLA: <strong className="text-emerald-400">{m.slaScore}%</strong></span>
                <span>Quality: <strong className="text-cyan-300">{m.qualityScore}%</strong></span>
                <span>Training: <strong className="text-indigo-300">{m.trainingProgress}%</strong></span>
              </div>
            </button>
          ))}
        </div>

        <div className="xl:col-span-5 soc-panel rounded-xl p-4 max-h-[70vh] overflow-y-auto space-y-4">
          {selected && (
            <>
              <div className="border-b border-slate-800 pb-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-white">{selected.fullName}</h2>
                  <StatusBadge status={selected.onboardingStatus} />
                </div>
                <div className="text-xs text-slate-400">{selected.title} · {selected.teamName}</div>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {selected.skills.map((sk: string) => (
                    <span key={sk} className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-cyan-300 border border-slate-700">{sk}</span>
                  ))}
                </div>
              </div>

              {/* Shift, Availability & Onboarding Controls */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Availability State</label>
                  <select
                    value={selected.availability}
                    disabled={!can('team:manage')}
                    onChange={(e) => updateMember(selected.id, { availability: e.target.value }, `Updated ${selected.fullName} availability`)}
                    className="w-full px-2.5 py-1.5 rounded bg-slate-950 border border-slate-700 text-white"
                  >
                    <option value="AVAILABLE">AVAILABLE</option>
                    <option value="BUSY">BUSY</option>
                    <option value="IN_INCIDENT">IN INCIDENT</option>
                    <option value="OFF_SHIFT">OFF SHIFT</option>
                    <option value="ON_LEAVE">ON LEAVE</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Onboarding Status</label>
                  <select
                    value={selected.onboardingStatus}
                    disabled={!can('team:manage')}
                    onChange={(e) => updateMember(selected.id, { onboardingStatus: e.target.value }, `Updated ${selected.fullName} onboarding status`)}
                    className="w-full px-2.5 py-1.5 rounded bg-slate-950 border border-slate-700 text-white"
                  >
                    <option value="SHADOWING">SHADOWING</option>
                    <option value="IN_PROGRESS">IN PROGRESS</option>
                    <option value="COMPLETED">COMPLETED</option>
                  </select>
                </div>
              </div>

              {/* Active Assigned Tickets & Reassignment */}
              <div className="p-3 rounded-lg bg-slate-900/75 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-cyan-300 flex items-center gap-1.5">
                    <ArrowRightLeft className="w-3.5 h-3.5" /> Live Assigned Tickets ({selected.assignedTicketsCount})
                  </span>
                  {can('alerts:assign') && (
                    <select
                      value={reassignTarget}
                      onChange={(e) => setReassignTarget(e.target.value)}
                      className="px-2 py-1 text-[11px] rounded bg-slate-950 border border-slate-700 text-slate-200"
                    >
                      <option value="">Reassign to...</option>
                      {data.members.filter((m: any) => m.id !== selected.id).map((m: any) => (
                        <option key={m.id} value={m.id}>{m.fullName} ({m.tier})</option>
                      ))}
                    </select>
                  )}
                </div>
                {selected.activeIncidents.map((inc: any) => (
                  <div key={inc.id} className="p-2 rounded bg-slate-950 border border-red-500/25 flex items-center justify-between text-xs">
                    <div className="truncate pr-2">
                      <span className="font-mono text-red-300 mr-1.5">{inc.incident_code}</span>
                      <span className="text-slate-200">{inc.title}</span>
                    </div>
                    {can('alerts:assign') && reassignTarget && (
                      <button onClick={() => reassignTicket('INCIDENT', inc.id)} className="px-2 py-0.5 rounded bg-cyan-600 text-white text-[10px] shrink-0">Move</button>
                    )}
                  </div>
                ))}
                {selected.activeAlerts.map((a: any) => (
                  <div key={a.id} className="p-2 rounded bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
                    <div className="truncate pr-2">
                      <span className="font-mono text-cyan-300 mr-1.5">{a.alert_code}</span>
                      <span className="text-slate-200">{a.title}</span>
                    </div>
                    {can('alerts:assign') && reassignTarget && (
                      <button onClick={() => reassignTicket('ALERT', a.id)} className="px-2 py-0.5 rounded bg-cyan-600 text-white text-[10px] shrink-0">Move</button>
                    )}
                  </div>
                ))}
                {selected.assignedTicketsCount === 0 && <div className="text-xs text-slate-500">No active open tickets assigned.</div>}
              </div>

              {/* Coaching Feedback */}
              <div className="p-3 rounded-lg bg-slate-900/75 border border-slate-800 space-y-2">
                <div className="text-xs font-semibold text-emerald-300 flex items-center gap-1.5">
                  <MessageSquarePlus className="w-3.5 h-3.5" /> Performance & Coaching Feedback
                </div>
                {can('team:coach') && (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <select value={coaching.category} onChange={(e) => setCoaching((c) => ({ ...c, category: e.target.value }))} className="px-2 py-1 text-xs rounded bg-slate-950 border border-slate-700 text-white">
                        <option value="QUALITY">Investigation Quality</option>
                        <option value="SLA">SLA Adherence</option>
                        <option value="ESCALATION">Escalation Accuracy</option>
                        <option value="TECHNICAL">Technical Depth</option>
                        <option value="ONBOARDING">Onboarding</option>
                      </select>
                      <select value={coaching.rating} onChange={(e) => setCoaching((c) => ({ ...c, rating: Number(e.target.value) }))} className="px-2 py-1 text-xs rounded bg-slate-950 border border-slate-700 text-white">
                        <option value={5}>5 / 5 Exceeds</option>
                        <option value={4}>4 / 5 Strong</option>
                        <option value={3}>3 / 5 Meets</option>
                        <option value={2}>2 / 5 Needs Focus</option>
                      </select>
                    </div>
                    <textarea
                      value={coaching.feedback}
                      onChange={(e) => setCoaching((c) => ({ ...c, feedback: e.target.value }))}
                      rows={2}
                      placeholder="Document coaching observation and next growth action..."
                      className="w-full px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white"
                    />
                    <button
                      disabled={!coaching.feedback.trim()}
                      onClick={addCoaching}
                      className="w-full py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold disabled:opacity-40"
                    >
                      Record Coaching Note
                    </button>
                  </div>
                )}

                <div className="space-y-1.5 max-h-36 overflow-y-auto pt-1">
                  {(selected.coachingNotes || []).map((c: any) => (
                    <div key={c.id} className="p-2 rounded bg-slate-950 border border-slate-800 text-xs">
                      <div className="flex justify-between text-[10px] font-mono text-slate-400">
                        <span className="text-emerald-300 flex items-center gap-1"><Award className="w-3 h-3" /> {c.category} ({c.rating}/5)</span>
                        <span>by {c.author_name}</span>
                      </div>
                      <div className="text-slate-200 mt-0.5">{c.feedback}</div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
