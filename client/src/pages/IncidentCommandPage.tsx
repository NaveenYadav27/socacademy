import React, { useEffect, useState, useCallback } from 'react';
import { Flame, ShieldCheck, ArrowUpRight, Mail, FilePlus2, CheckCircle2, ClipboardList } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { SeverityBadge, StatusBadge, SlaCountdownBadge, SimulatedTag } from '../components/Badges';

const STAGES = ['DETECTED', 'TRIAGED', 'INVESTIGATING', 'CONTAINMENT', 'ERADICATION', 'RECOVERY', 'POST_INCIDENT_REVIEW', 'CLOSED'];

export const IncidentCommandPage: React.FC = () => {
  const { can, refreshTopbar } = useAuth();
  const [incidents, setIncidents] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<any>(null);
  const [linkedAlerts, setLinkedAlerts] = useState<any[]>([]);
  const [tab, setTab] = useState<'overview' | 'response' | 'comms' | 'pir'>('overview');

  const [newEvidence, setNewEvidence] = useState({ type: 'Forensic Log', label: '' });
  const [newAction, setNewAction] = useState('');
  const [escTier, setEscTier] = useState('L3');
  const [escReason, setEscReason] = useState('');
  const [clientMsg, setClientMsg] = useState('');
  const [pirForm, setPirForm] = useState({ rootCause: '', lessonsLearned: '', followUpActions: '' });
  const [feedback, setFeedback] = useState('');
  const [err, setErr] = useState('');

  const loadList = useCallback(async () => {
    const res = await apiFetch('/incidents');
    setIncidents(res.incidents || []);
    if (!selectedId && res.incidents?.length > 0) setSelectedId(res.incidents[0].id);
  }, [selectedId]);

  const loadDetail = useCallback(async (id: string) => {
    const res = await apiFetch(`/incidents/${id}`);
    setDetail(res.incident);
    setLinkedAlerts(res.linkedAlerts || []);
    setPirForm({
      rootCause: res.incident.postIncidentReview?.rootCause || '',
      lessonsLearned: res.incident.postIncidentReview?.lessonsLearned || '',
      followUpActions: res.incident.postIncidentReview?.followUpActions || '',
    });
  }, []);

  useEffect(() => {
    loadList();
  }, [loadList]);

  useEffect(() => {
    if (selectedId) loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  const act = async (fn: () => Promise<void>, okText: string) => {
    setErr('');
    setFeedback('');
    try {
      await fn();
      setFeedback(okText);
      await loadList();
      if (selectedId) await loadDetail(selectedId);
      await refreshTopbar();
    } catch (e: any) {
      setErr(e.message || 'Operation failed');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-red-400">
            <Flame className="w-4 h-4" />
            Module 05 · Incident Command Center
            <SimulatedTag />
          </div>
          <h1 className="text-xl font-bold text-white mt-0.5">SOC Lead Incident Commander Workspace</h1>
        </div>
        <div className="text-[11px] font-mono px-3 py-1.5 rounded bg-indigo-500/15 border border-indigo-500/35 text-indigo-300">
          SAFETY GUARD: All destructive response actions remain simulated until explicitly authorized & integrated.
        </div>
      </div>

      {feedback && <div className="p-2.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-300">{feedback}</div>}
      {err && <div className="p-2.5 rounded bg-red-500/15 border border-red-500/40 text-xs text-red-300">{err}</div>}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Incident Roster */}
        <div className="xl:col-span-4 soc-panel rounded-xl p-3 max-h-[78vh] overflow-y-auto space-y-2">
          {incidents.map((inc) => (
            <button
              key={inc.id}
              onClick={() => setSelectedId(inc.id)}
              className={`w-full text-left p-3 rounded-lg border transition-all ${
                selectedId === inc.id ? 'bg-red-500/10 border-red-500/50' : 'bg-slate-900/75 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-1 mb-1">
                <span className="font-mono text-xs font-bold text-cyan-300">{inc.incident_code}</span>
                <div className="flex items-center gap-1">
                  <SeverityBadge severity={inc.priority} />
                  <StatusBadge status={inc.status} />
                </div>
              </div>
              <div className="text-xs font-semibold text-white line-clamp-2">{inc.title}</div>
              <div className="flex items-center justify-between mt-2 text-[10px] font-mono text-slate-400">
                <span>Tier: {inc.current_tier} · {inc.assigneeName}</span>
                <SlaCountdownBadge sla={inc.sla} />
              </div>
            </button>
          ))}
        </div>

        {/* Incident Commander Detail Workspace */}
        <div className="xl:col-span-8 soc-panel rounded-xl p-4 max-h-[78vh] overflow-y-auto space-y-4">
          {!detail ? (
            <div className="text-xs text-slate-400 p-6">Select an incident to open Incident Commander view.</div>
          ) : (
            <>
              {/* Header */}
              <div className="border-b border-slate-800 pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-cyan-300">{detail.incident_code}</span>
                    <SeverityBadge severity={detail.severity} />
                    <StatusBadge status={detail.status} />
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">Tier: {detail.current_tier}</span>
                    {detail.jira_ticket_key && <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-blue-500/15 text-blue-300 border border-blue-500/30">Jira {detail.jira_ticket_key}</span>}
                  </div>
                  <SlaCountdownBadge sla={detail.sla} />
                </div>
                <h2 className="text-base font-bold text-white">{detail.title}</h2>
                <p className="text-xs text-slate-400 mt-1">{detail.description}</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-3 text-xs">
                  <div className="p-2 rounded bg-slate-900/75 border border-slate-800">
                    <span className="text-[10px] text-slate-500 block">Affected Asset</span>
                    <span className="font-mono text-slate-200">{detail.affected_asset}</span>
                  </div>
                  <div className="p-2 rounded bg-slate-900/75 border border-slate-800">
                    <span className="text-[10px] text-slate-500 block">Assigned Analyst / Commander</span>
                    <span className="text-slate-200">{detail.assigneeName} / {detail.commanderName}</span>
                  </div>
                  <div className="p-2 rounded bg-slate-900/75 border border-slate-800">
                    <span className="text-[10px] text-slate-500 block">Business Impact</span>
                    <span className="text-amber-300 line-clamp-2">{detail.business_impact}</span>
                  </div>
                </div>
              </div>

              {/* 8-Stage Lifecycle Stepper */}
              <div className="space-y-1.5">
                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Incident Lifecycle Stage (Click to Advance)</div>
                <div className="flex flex-wrap gap-1.5">
                  {STAGES.map((st) => (
                    <button
                      key={st}
                      disabled={!can('incidents:manage') || detail.status === st}
                      onClick={() =>
                        act(
                          () =>
                            apiFetch(`/incidents/${detail.id}/status`, {
                              method: 'PATCH',
                              body: JSON.stringify({
                                status: st,
                                resolutionSummary: st === 'CLOSED' ? 'Incident contained, eradicated, recovered, and closed by Incident Commander.' : undefined,
                              }),
                            }),
                          `Incident ${detail.incident_code} transitioned to ${st}`
                        )
                      }
                      className={`px-2.5 py-1 rounded text-[11px] font-semibold border transition-colors ${
                        detail.status === st
                          ? 'bg-red-500/20 text-red-200 border-red-500/60'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700 disabled:opacity-40'
                      }`}
                    >
                      {st.replace(/_/g, ' ')}
                    </button>
                  ))}
                </div>
              </div>

              {/* Sub-navigation Tabs */}
              <div className="flex gap-2 border-b border-slate-800 pb-2">
                {[
                  { id: 'overview', label: 'Timeline, IOCs & Evidence' },
                  { id: 'response', label: `Response Approvals & Escalation (${detail.responseActions?.length || 0})` },
                  { id: 'comms', label: `Client Comms & Handoff (${detail.communicationHistory?.length || 0})` },
                  { id: 'pir', label: 'Post-Incident Review' },
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setTab(t.id as any)}
                    className={`px-3 py-1.5 rounded text-xs font-medium ${
                      tab === t.id ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {tab === 'overview' && (
                <div className="space-y-4">
                  {/* IOCs */}
                  <div className="p-3 rounded-lg bg-slate-900/75 border border-slate-800">
                    <div className="text-xs font-semibold text-amber-300 mb-2">Indicators of Compromise (IOCs)</div>
                    {(detail.iocs || []).length === 0 ? (
                      <div className="text-xs text-slate-500">No IOCs logged yet.</div>
                    ) : (
                      <div className="space-y-1.5">
                        {detail.iocs.map((ioc: any, i: number) => (
                          <div key={i} className="flex items-center justify-between text-xs p-2 rounded bg-slate-950 border border-slate-800 font-mono">
                            <div>
                              <span className="text-cyan-400 mr-2">[{ioc.type}]</span>
                              <span className="text-white">{ioc.value}</span>
                            </div>
                            <span className="text-[10px] text-slate-400">{ioc.context}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Evidence Collection */}
                  <div className="p-3 rounded-lg bg-slate-900/75 border border-slate-800 space-y-2">
                    <div className="text-xs font-semibold text-cyan-300 flex items-center gap-1.5">
                      <FilePlus2 className="w-3.5 h-3.5" /> Forensic Evidence Locker ({detail.evidence?.length || 0})
                    </div>
                    {can('incidents:manage') && (
                      <div className="flex gap-2">
                        <input
                          value={newEvidence.label}
                          onChange={(e) => setNewEvidence((v) => ({ ...v, label: e.target.value }))}
                          placeholder="Evidence filename / artifact (e.g. CloudTrail_Admin_Audit.json)..."
                          className="flex-1 px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white"
                        />
                        <button
                          disabled={!newEvidence.label.trim()}
                          onClick={() =>
                            act(async () => {
                              await apiFetch(`/incidents/${detail.id}/evidence`, { method: 'POST', body: JSON.stringify(newEvidence) });
                              setNewEvidence({ type: 'Forensic Log', label: '' });
                            }, 'Evidence artifact hashed & archived')
                          }
                          className="px-3 py-1.5 rounded bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold disabled:opacity-40"
                        >
                          Collect Evidence
                        </button>
                      </div>
                    )}
                    <div className="space-y-1.5">
                      {(detail.evidence || []).map((ev: any) => (
                        <div key={ev.id} className="flex items-center justify-between text-xs p-2 rounded bg-slate-950 border border-slate-800 font-mono">
                          <div>
                            <span className="text-white">{ev.label}</span>
                            <span className="text-slate-500 ml-2">({ev.type} · by {ev.collectedBy})</span>
                          </div>
                          <span className="text-[10px] text-emerald-400">{ev.hash}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Investigation Timeline */}
                  <div className="p-3 rounded-lg bg-slate-900/75 border border-slate-800">
                    <div className="text-xs font-semibold text-slate-200 mb-2">Investigation Timeline ({linkedAlerts.length} Linked SIEM Alerts)</div>
                    <div className="space-y-2">
                      {(detail.timeline || []).map((t: any, idx: number) => (
                        <div key={idx} className="pl-3 border-l-2 border-cyan-500/50 text-xs">
                          <div className="flex items-center gap-2 text-[10px] font-mono text-slate-400">
                            <span className="text-cyan-300">{t.phase}</span>
                            <span>· {t.actor}</span>
                            <span>· {new Date(t.ts).toLocaleString()}</span>
                          </div>
                          <div className="text-slate-200 mt-0.5">{t.detail}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {tab === 'response' && (
                <div className="space-y-4">
                  {/* Response Actions + SOC Lead Approval */}
                  <div className="p-3 rounded-lg bg-slate-900/75 border border-slate-800 space-y-2.5">
                    <div className="text-xs font-semibold text-cyan-300 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4" /> Containment & Response Actions (Simulated Execution)
                    </div>
                    {can('incidents:manage') && (
                      <div className="flex gap-2">
                        <input
                          value={newAction}
                          onChange={(e) => setNewAction(e.target.value)}
                          placeholder="Propose containment action (e.g. Isolate host via EDR, Revoke STS token)..."
                          className="flex-1 px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white"
                        />
                        <button
                          disabled={!newAction.trim()}
                          onClick={() =>
                            act(async () => {
                              await apiFetch(`/incidents/${detail.id}/response-actions`, { method: 'POST', body: JSON.stringify({ action: newAction }) });
                              setNewAction('');
                            }, 'Response action queued for SOC Lead approval')
                          }
                          className="px-3 py-1.5 rounded bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold disabled:opacity-40"
                        >
                          Request Action
                        </button>
                      </div>
                    )}
                    <div className="space-y-2">
                      {(detail.responseActions || []).map((a: any) => (
                        <div key={a.id} className="p-2.5 rounded bg-slate-950 border border-slate-800 flex items-center justify-between gap-3">
                          <div>
                            <div className="text-xs font-medium text-white">{a.action}</div>
                            <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                              Requested by {a.requestedBy} {a.approvedBy ? `· Approved by ${a.approvedBy}` : '· Awaiting SOC Lead Approval'}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <StatusBadge status={a.status} />
                            {a.status === 'PENDING_APPROVAL' && can('incidents:approve_response') && (
                              <button
                                onClick={() =>
                                  act(
                                    () => apiFetch(`/incidents/${detail.id}/response-actions/${a.id}/approve`, { method: 'POST' }),
                                    'Response action approved and executed (simulated)'
                                  )
                                }
                                className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold inline-flex items-center gap-1"
                              >
                                <CheckCircle2 className="w-3 h-3" /> Approve
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Tier Escalation */}
                  {can('incidents:escalate') && (
                    <div className="p-3 rounded-lg bg-red-500/5 border border-red-500/30 space-y-2">
                      <div className="text-xs font-semibold text-red-300 flex items-center gap-1.5">
                        <ArrowUpRight className="w-4 h-4" /> Escalate Tier (Generates Complete Handoff Package)
                      </div>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <select value={escTier} onChange={(e) => setEscTier(e.target.value)} className="px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white">
                          <option value="L2">L2 Analyst</option>
                          <option value="L3">L3 Engineer</option>
                          <option value="IR">IR Lead (Executive Command)</option>
                        </select>
                        <input
                          value={escReason}
                          onChange={(e) => setEscReason(e.target.value)}
                          placeholder="Reason for tier escalation..."
                          className="flex-1 px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white"
                        />
                        <button
                          onClick={() =>
                            act(async () => {
                              await apiFetch(`/incidents/${detail.id}/escalate`, { method: 'POST', body: JSON.stringify({ toTier: escTier, reason: escReason }) });
                              setEscReason('');
                            }, `Escalated ${detail.incident_code} to ${escTier} with handoff package`)
                          }
                          className="px-3 py-1.5 rounded bg-red-600 hover:bg-red-500 text-white text-xs font-semibold"
                        >
                          Escalate & Handoff
                        </button>
                      </div>

                      {(detail.escalationHistory || []).length > 0 && (
                        <div className="pt-2 space-y-1">
                          {detail.escalationHistory.map((e: any, i: number) => (
                            <div key={i} className="text-[11px] font-mono text-slate-300">
                              {e.fromTier} → <span className="text-red-300">{e.toTier}</span> by {e.by}: {e.reason}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {tab === 'comms' && (
                <div className="space-y-4">
                  <div className="p-3 rounded-lg bg-slate-900/75 border border-slate-800 space-y-2">
                    <div className="text-xs font-semibold text-cyan-300 flex items-center gap-1.5">
                      <Mail className="w-4 h-4" /> Client Executive Notification Log
                    </div>
                    {can('incidents:manage') && (
                      <div className="flex gap-2">
                        <input
                          value={clientMsg}
                          onChange={(e) => setClientMsg(e.target.value)}
                          placeholder="Log client advisory update sent to Meridian CISO / Stakeholders..."
                          className="flex-1 px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white"
                        />
                        <button
                          disabled={!clientMsg.trim()}
                          onClick={() =>
                            act(async () => {
                              await apiFetch(`/incidents/${detail.id}/notify-client`, { method: 'POST', body: JSON.stringify({ summary: clientMsg }) });
                              setClientMsg('');
                            }, 'Client notification logged')
                          }
                          className="px-3 py-1.5 rounded bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold disabled:opacity-40"
                        >
                          Send Advisory
                        </button>
                      </div>
                    )}
                    <div className="space-y-2">
                      {(detail.communicationHistory || []).map((c: any, idx: number) => (
                        <div key={idx} className="p-2.5 rounded bg-slate-950 border border-slate-800 text-xs">
                          <div className="flex justify-between text-[10px] font-mono text-slate-400">
                            <span className="text-cyan-300">{c.channel} → {c.recipient}</span>
                            <span>{new Date(c.ts).toLocaleString()}</span>
                          </div>
                          <div className="text-slate-200 mt-1">{c.summary}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Incident Handoff Package */}
                  <div className="p-3 rounded-lg bg-slate-900/75 border border-slate-800">
                    <div className="text-xs font-semibold text-indigo-300 flex items-center gap-1.5 mb-2">
                      <ClipboardList className="w-4 h-4" /> Incident Escalation Handoff Package
                    </div>
                    {detail.handoffPackage?.executiveBrief ? (
                      <div className="text-xs space-y-1.5 text-slate-300">
                        <div><span className="text-slate-500">Executive Brief:</span> {detail.handoffPackage.executiveBrief}</div>
                        {detail.handoffPackage.nextActions && (
                          <ul className="list-disc pl-5 text-slate-300">
                            {detail.handoffPackage.nextActions.map((na: string, i: number) => <li key={i}>{na}</li>)}
                          </ul>
                        )}
                      </div>
                    ) : (
                      <div className="text-xs text-slate-500">Escalate incident to generate a structured L2/L3/IR handoff package.</div>
                    )}
                  </div>
                </div>
              )}

              {tab === 'pir' && (
                <div className="p-3 rounded-lg bg-slate-900/75 border border-slate-800 space-y-3">
                  <div className="text-xs font-semibold text-emerald-300">Post-Incident Review (PIR)</div>
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">Root Cause Analysis</label>
                    <textarea
                      value={pirForm.rootCause}
                      onChange={(e) => setPirForm((p) => ({ ...p, rootCause: e.target.value }))}
                      rows={2}
                      className="w-full px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">Lessons Learned & Detection Improvements</label>
                    <textarea
                      value={pirForm.lessonsLearned}
                      onChange={(e) => setPirForm((p) => ({ ...p, lessonsLearned: e.target.value }))}
                      rows={2}
                      className="w-full px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white"
                    />
                  </div>
                  {can('incidents:manage') && (
                    <button
                      onClick={() =>
                        act(
                          () => apiFetch(`/incidents/${detail.id}/pir`, { method: 'POST', body: JSON.stringify(pirForm) }),
                          'Post-Incident Review saved and logged'
                        )
                      }
                      className="px-4 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                    >
                      Save Post-Incident Review
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
