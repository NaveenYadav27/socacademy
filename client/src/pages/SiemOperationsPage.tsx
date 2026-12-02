import React, { useEffect, useState, useCallback } from 'react';
import { Radio, Search, ArrowUpRight, ShieldAlert, Send, FileCode2, Link2 } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { SeverityBadge, StatusBadge, SlaCountdownBadge, SimulatedTag } from '../components/Badges';

const ALERT_WORKFLOW = ['NEW', 'ACKNOWLEDGED', 'TRIAGING', 'INVESTIGATING', 'ESCALATED', 'RESOLVED', 'CLOSED'];

export const SiemOperationsPage: React.FC = () => {
  const { can, refreshTopbar } = useAuth();
  const [alerts, setAlerts] = useState<any[]>([]);
  const [analysts, setAnalysts] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<any>(null);
  const [correlated, setCorrelated] = useState<any[]>([]);
  const [filters, setFilters] = useState({ severity: 'ALL', status: 'ALL', search: '' });
  const [noteText, setNoteText] = useState('');
  const [sevEdit, setSevEdit] = useState({ severity: 'HIGH', justification: '' });
  const [closeEvidence, setCloseEvidence] = useState('');
  const [escTier, setEscTier] = useState('L2');
  const [escReason, setEscReason] = useState('');
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadList = useCallback(async () => {
    const params = new URLSearchParams();
    if (filters.severity !== 'ALL') params.set('severity', filters.severity);
    if (filters.status !== 'ALL') params.set('status', filters.status);
    if (filters.search) params.set('search', filters.search);
    const [aRes, tRes] = await Promise.all([
      apiFetch(`/alerts?${params.toString()}`),
      apiFetch('/team'),
    ]);
    setAlerts(aRes.alerts || []);
    setAnalysts(tRes.members || []);
    if (!selectedId && aRes.alerts?.length > 0) {
      setSelectedId(aRes.alerts[0].id);
    }
  }, [filters, selectedId]);

  const loadDetail = useCallback(async (id: string) => {
    const res = await apiFetch(`/alerts/${id}`);
    setDetail(res.alert);
    setCorrelated(res.correlatedEvents || []);
    setSevEdit({ severity: res.alert.severity, justification: '' });
  }, []);

  useEffect(() => {
    loadList();
  }, [loadList]);

  useEffect(() => {
    if (selectedId) loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  const runAction = async (fn: () => Promise<void>, successMessage: string) => {
    setErrorMsg('');
    setFeedback('');
    try {
      await fn();
      setFeedback(successMessage);
      await loadList();
      if (selectedId) await loadDetail(selectedId);
      await refreshTopbar();
    } catch (err: any) {
      setErrorMsg(err.message || 'Action failed');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-400">
            <Radio className="w-4 h-4" />
            Module 02 · Sumo Logic SIEM Operations
            <SimulatedTag />
          </div>
          <h1 className="text-xl font-bold text-white mt-0.5">Live Alert Triage, Correlation & Escalation</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            <input
              value={filters.search}
              onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
              placeholder="Search code, rule, host, user..."
              className="pl-8 pr-3 py-1.5 text-xs rounded-md bg-slate-900 border border-slate-700 text-white w-56 focus:outline-none focus:border-cyan-400"
            />
          </div>
          <select
            value={filters.severity}
            onChange={(e) => setFilters((f) => ({ ...f, severity: e.target.value }))}
            className="px-2.5 py-1.5 text-xs rounded-md bg-slate-900 border border-slate-700 text-slate-200"
          >
            <option value="ALL">All Severities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
          <select
            value={filters.status}
            onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
            className="px-2.5 py-1.5 text-xs rounded-md bg-slate-900 border border-slate-700 text-slate-200"
          >
            <option value="ALL">All Statuses</option>
            {ALERT_WORKFLOW.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      {feedback && <div className="p-2.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-300">{feedback}</div>}
      {errorMsg && <div className="p-2.5 rounded bg-red-500/15 border border-red-500/40 text-xs text-red-300">{errorMsg}</div>}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Alert Stream List */}
        <div className="xl:col-span-6 soc-panel rounded-xl p-3 max-h-[78vh] overflow-y-auto space-y-2">
          {alerts.map((a) => (
            <button
              key={a.id}
              onClick={() => setSelectedId(a.id)}
              className={`w-full text-left p-3 rounded-lg border transition-all ${
                selectedId === a.id
                  ? 'bg-cyan-500/10 border-cyan-500/50'
                  : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-cyan-300">{a.alert_code}</span>
                  <SeverityBadge severity={a.severity} />
                  <StatusBadge status={a.status} />
                  {a.isFalsePositive && <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-700 text-slate-300">FP</span>}
                </div>
                <SlaCountdownBadge sla={a.sla} />
              </div>
              <div className="text-xs font-semibold text-white mb-1">{a.title}</div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400 font-mono">
                <span>Rule: {a.detection_rule}</span>
                <span>Host: {a.hostname}</span>
                <span>MITRE: {a.mitre_technique}</span>
                <span>Owner: {a.assigneeName || 'UNASSIGNED'}</span>
              </div>
            </button>
          ))}
        </div>

        {/* Alert Inspection & Command Drawer */}
        <div className="xl:col-span-6 soc-panel rounded-xl p-4 max-h-[78vh] overflow-y-auto">
          {!detail ? (
            <div className="text-xs text-slate-400 p-6">Select an alert from the SIEM stream to inspect and triage.</div>
          ) : (
            <div className="space-y-4">
              <div className="border-b border-slate-800 pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-cyan-300">{detail.alert_code}</span>
                    <SeverityBadge severity={detail.severity} />
                    <StatusBadge status={detail.status} />
                    <SimulatedTag compact />
                  </div>
                  <SlaCountdownBadge sla={detail.sla} />
                </div>
                <h2 className="text-base font-bold text-white">{detail.title}</h2>
                <p className="text-xs text-slate-400 mt-1">{detail.description}</p>
              </div>

              {/* Telemetry Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                <div className="p-2.5 rounded bg-slate-900/75 border border-slate-800">
                  <div className="text-[10px] text-slate-500">Detection Rule</div>
                  <div className="font-mono text-slate-200 mt-0.5">{detail.detection_rule}</div>
                </div>
                <div className="p-2.5 rounded bg-slate-900/75 border border-slate-800">
                  <div className="text-[10px] text-slate-500">Source → Dest IP</div>
                  <div className="font-mono text-slate-200 mt-0.5">{detail.source_ip} → {detail.destination_ip}</div>
                </div>
                <div className="p-2.5 rounded bg-slate-900/75 border border-slate-800">
                  <div className="text-[10px] text-slate-500">User Identity</div>
                  <div className="font-mono text-slate-200 mt-0.5 truncate">{detail.user_identity}</div>
                </div>
                <div className="p-2.5 rounded bg-slate-900/75 border border-slate-800">
                  <div className="text-[10px] text-slate-500">Hostname</div>
                  <div className="font-mono text-slate-200 mt-0.5 truncate">{detail.hostname}</div>
                </div>
                <div className="p-2.5 rounded bg-slate-900/75 border border-slate-800">
                  <div className="text-[10px] text-slate-500">MITRE ATT&CK</div>
                  <div className="font-mono text-cyan-300 mt-0.5">{detail.mitre_tactic} ({detail.mitre_technique})</div>
                </div>
                <div className="p-2.5 rounded bg-slate-900/75 border border-slate-800">
                  <div className="text-[10px] text-slate-500">Event Timestamp</div>
                  <div className="font-mono text-slate-200 mt-0.5">{new Date(detail.event_timestamp).toLocaleString()}</div>
                </div>
              </div>

              {/* Workflow Progression & Assignment Controls */}
              <div className="p-3 rounded-lg bg-slate-900/75 border border-slate-800 space-y-3">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">Alert Workflow & Analyst Ownership</div>

                <div className="flex flex-wrap gap-1.5">
                  {ALERT_WORKFLOW.filter((s) => s !== 'CLOSED').map((st) => (
                    <button
                      key={st}
                      disabled={!can('alerts:triage') || detail.status === st}
                      onClick={() =>
                        runAction(
                          () => apiFetch(`/alerts/${detail.id}/status`, { method: 'PATCH', body: JSON.stringify({ status: st }) }),
                          `Alert status updated to ${st}`
                        )
                      }
                      className={`px-2 py-1 rounded text-[11px] font-medium border transition-colors ${
                        detail.status === st
                          ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/50'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700 disabled:opacity-40'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">Assign SOC Analyst (Updates Live Workload)</label>
                    <select
                      value={detail.assigned_to || ''}
                      disabled={!can('alerts:assign')}
                      onChange={(e) =>
                        runAction(
                          () => apiFetch(`/alerts/${detail.id}/assign`, { method: 'PATCH', body: JSON.stringify({ assignedTo: e.target.value || null }) }),
                          'Analyst assignment updated & workload recalculated'
                        )
                      }
                      className="w-full px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white disabled:opacity-50"
                    >
                      <option value="">-- Unassigned --</option>
                      {analysts.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.fullName} ({u.tier} · {u.assignedTicketsCount}/{u.maxCapacity})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-end gap-2">
                    <button
                      disabled={!can('alerts:triage')}
                      onClick={() =>
                        runAction(
                          () =>
                            apiFetch(`/alerts/${detail.id}/status`, {
                              method: 'PATCH',
                              body: JSON.stringify({
                                status: 'CLOSED',
                                isFalsePositive: true,
                                isSuppressed: true,
                                resolutionEvidence: 'Classified as False Positive and suppressed by SOC operator.',
                              }),
                            }),
                          'Alert classified as False Positive & suppressed'
                        )
                      }
                      className="w-full py-1.5 px-2.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs text-slate-200 disabled:opacity-40"
                    >
                      Mark False Positive / Suppress
                    </button>
                  </div>
                </div>
              </div>

              {/* Escalate to L2/L3/IR (Creates Incident & Jira Ticket) */}
              {can('alerts:escalate') && (
                <div className="p-3 rounded-lg bg-red-500/5 border border-red-500/25 space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-red-300 flex items-center gap-1.5">
                    <ArrowUpRight className="w-3.5 h-3.5" />
                    Escalate to L2 / L3 / IR (Auto-Creates Linked Incident)
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <select
                      value={escTier}
                      onChange={(e) => setEscTier(e.target.value)}
                      className="px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white"
                    >
                      <option value="L2">Escalate to L2</option>
                      <option value="L3">Escalate to L3</option>
                      <option value="IR">Escalate to IR Lead</option>
                    </select>
                    <input
                      value={escReason}
                      onChange={(e) => setEscReason(e.target.value)}
                      placeholder="Escalation justification / findings..."
                      className="flex-1 px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white"
                    />
                    <button
                      onClick={() =>
                        runAction(async () => {
                          await apiFetch(`/alerts/${detail.id}/escalate`, {
                            method: 'POST',
                            body: JSON.stringify({ targetTier: escTier, reason: escReason, createIncident: true }),
                          });
                          setEscReason('');
                        }, `Escalated to ${escTier} and synced with Incident Command Center`)
                      }
                      className="px-3 py-1.5 rounded bg-red-600 hover:bg-red-500 text-white text-xs font-semibold whitespace-nowrap"
                    >
                      Escalate Now
                    </button>
                  </div>
                </div>
              )}

              {/* Change Severity with Documented Justification */}
              {can('alerts:severity') && (
                <div className="p-3 rounded-lg bg-slate-900/75 border border-slate-800 space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    Override Severity (Requires Justification & Audit Log)
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <select
                      value={sevEdit.severity}
                      onChange={(e) => setSevEdit((s) => ({ ...s, severity: e.target.value }))}
                      className="px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white"
                    >
                      <option value="CRITICAL">CRITICAL (P1)</option>
                      <option value="HIGH">HIGH (P2)</option>
                      <option value="MEDIUM">MEDIUM (P3)</option>
                      <option value="LOW">LOW (P4)</option>
                    </select>
                    <input
                      value={sevEdit.justification}
                      onChange={(e) => setSevEdit((s) => ({ ...s, justification: e.target.value }))}
                      placeholder="Documented justification for severity change..."
                      className="flex-1 px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white"
                    />
                    <button
                      onClick={() =>
                        runAction(
                          () => apiFetch(`/alerts/${detail.id}/severity`, { method: 'PATCH', body: JSON.stringify(sevEdit) }),
                          'Alert severity updated and logged to immutable audit trail'
                        )
                      }
                      className="px-3 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold"
                    >
                      Apply
                    </button>
                  </div>
                </div>
              )}

              {/* Close with Resolution Evidence */}
              {can('alerts:close') && detail.status !== 'CLOSED' && (
                <div className="p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/25 space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">Close Alert with Resolution Evidence</div>
                  <div className="flex gap-2">
                    <input
                      value={closeEvidence}
                      onChange={(e) => setCloseEvidence(e.target.value)}
                      placeholder="Enter validation evidence, ticket reference, or containment confirmation..."
                      className="flex-1 px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white"
                    />
                    <button
                      onClick={() =>
                        runAction(async () => {
                          await apiFetch(`/alerts/${detail.id}/status`, {
                            method: 'PATCH',
                            body: JSON.stringify({ status: 'CLOSED', resolutionEvidence: closeEvidence }),
                          });
                          setCloseEvidence('');
                        }, 'Alert closed with resolution evidence')
                      }
                      className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                    >
                      Close Alert
                    </button>
                  </div>
                </div>
              )}

              {/* Correlated Events & Raw Event JSON */}
              {correlated.length > 0 && (
                <div className="p-3 rounded-lg bg-slate-900/75 border border-slate-800">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5 mb-2">
                    <Link2 className="w-3.5 h-3.5" />
                    Correlated SIEM Events ({correlated.length})
                  </div>
                  {correlated.map((c) => (
                    <div key={c.id} className="text-xs flex items-center justify-between py-1 border-t border-slate-800/70">
                      <span className="font-mono text-cyan-300">{c.alert_code}</span>
                      <span className="text-slate-300 truncate px-2 flex-1">{c.title}</span>
                      <StatusBadge status={c.status} />
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                  <div className="text-[10px] font-mono uppercase text-cyan-400 mb-1.5 flex items-center gap-1">
                    <FileCode2 className="w-3.5 h-3.5" /> Raw Sumo Logic Event JSON
                  </div>
                  <pre className="text-[10px] font-mono text-slate-300 overflow-x-auto max-h-36">
                    {JSON.stringify(detail.rawEvent, null, 2)}
                  </pre>
                </div>
                <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                  <div className="text-[10px] font-mono uppercase text-indigo-400 mb-1.5">Threat Intel & Enrichment</div>
                  <pre className="text-[10px] font-mono text-slate-300 overflow-x-auto max-h-36">
                    {JSON.stringify(detail.enrichment, null, 2)}
                  </pre>
                </div>
              </div>

              {/* Investigation Notes */}
              <div className="p-3 rounded-lg bg-slate-900/75 border border-slate-800 space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">Investigation Notes</div>
                <div className="flex gap-2">
                  <input
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    disabled={!can('alerts:triage')}
                    placeholder="Add triage or enrichment note..."
                    className="flex-1 px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white"
                  />
                  <button
                    disabled={!can('alerts:triage') || !noteText.trim()}
                    onClick={() =>
                      runAction(async () => {
                        await apiFetch(`/alerts/${detail.id}/notes`, { method: 'POST', body: JSON.stringify({ text: noteText }) });
                        setNoteText('');
                      }, 'Investigation note logged')
                    }
                    className="px-3 py-1.5 rounded bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40"
                  >
                    <Send className="w-3 h-3" /> Add
                  </button>
                </div>
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {(detail.notes || []).map((n: any, idx: number) => (
                    <div key={idx} className="p-2 rounded bg-slate-950/70 border border-slate-800/80 text-xs">
                      <div className="flex justify-between text-[10px] text-slate-500 font-mono mb-0.5">
                        <span className="text-cyan-300">{n.author}</span>
                        <span>{new Date(n.ts).toLocaleString()}</span>
                      </div>
                      <div className="text-slate-200">{n.text}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
