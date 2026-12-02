import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Send, BarChart2 } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { ToolWorkspaceShell } from '../../components/ToolWorkspaceShell';
import { SeverityBadge, StatusBadge } from '../../components/Badges';

export const JiraLabPage: React.FC = () => {
  const [ws, setWs] = useState<any>(null);
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [selected, setSelected] = useState<any>(null);
  const [newForm, setNewForm] = useState({ title: '', ticketType: 'INCIDENT', priority: 'P1', assigneeName: 'Rohan Kulkarni' });
  const [comment, setComment] = useState('');
  const [attachment, setAttachment] = useState('');
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    const res = await apiFetch(`/tools/jira/workspace?type=${typeFilter}`);
    setWs(res);
    if (selected) {
      const fresh = res.tickets.find((t: any) => t.id === selected.id);
      setSelected(fresh || res.tickets[0] || null);
    } else if (res.tickets?.length > 0) {
      setSelected(res.tickets[0]);
    }
  }, [typeFilter, selected]);

  useEffect(() => {
    load();
  }, [typeFilter]);

  const createTicket = async () => {
    if (!newForm.title.trim()) return;
    const res = await apiFetch('/tools/jira/tickets', { method: 'POST', body: JSON.stringify(newForm) });
    setNewForm({ title: '', ticketType: 'INCIDENT', priority: 'P1', assigneeName: 'Rohan Kulkarni' });
    setMsg(`Created Jira Security Issue ${res.ticket.ticket_key} cleanly in shared DB.`);
    await load();
  };

  const updateSelected = async (payload: any, text: string) => {
    if (!selected) return;
    await apiFetch(`/tools/jira/tickets/${selected.id}`, { method: 'PATCH', body: JSON.stringify(payload) });
    setComment('');
    setAttachment('');
    setMsg(text);
    await load();
  };

  return (
    <ToolWorkspaceShell toolId="jira" opsLink={{ to: '/incidents', label: 'Open Incident Command (Module 05)' }}>
      {!ws ? (
        <div className="p-6 text-xs text-slate-400">Loading Jira Security Service Management Lab...</div>
      ) : (
        <div className="space-y-4">
          {msg && <div className="p-2.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-300">{msg}</div>}

          {/* Weekly Security Ticket Report Summary */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <div className="soc-panel-accent rounded-lg p-3"><div className="text-[10px] text-cyan-300 flex items-center gap-1"><BarChart2 className="w-3 h-3" /> Total Issues</div><div className="text-2xl font-bold font-mono text-white">{ws.weeklyReport.totalTickets}</div></div>
            <div className="soc-panel rounded-lg p-3"><div className="text-[10px] text-red-400">Open P1 Tickets</div><div className="text-2xl font-bold font-mono text-red-400">{ws.weeklyReport.p1Open}</div></div>
            <div className="soc-panel rounded-lg p-3"><div className="text-[10px] text-amber-300">Waiting Engineering</div><div className="text-2xl font-bold font-mono text-amber-300">{ws.weeklyReport.waitingEngineering}</div></div>
            <div className="soc-panel rounded-lg p-3"><div className="text-[10px] text-slate-400">Open Queue</div><div className="text-2xl font-bold font-mono text-white">{ws.weeklyReport.openTickets}</div></div>
            <div className="soc-panel rounded-lg p-3"><div className="text-[10px] text-emerald-400">Closed / Resolved</div><div className="text-2xl font-bold font-mono text-emerald-400">{ws.weeklyReport.closedThisWeek}</div></div>
          </div>

          {/* Create Issue Form */}
          <div className="soc-panel rounded-xl p-4 grid grid-cols-1 lg:grid-cols-12 gap-2 items-end">
            <div className="lg:col-span-4">
              <label className="block text-[10px] font-mono text-slate-400 mb-1">Issue Summary</label>
              <input value={newForm.title} onChange={(e) => setNewForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g. P1 Compromised Linux Bastion Investigation..." className="w-full px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white" />
            </div>
            <div className="lg:col-span-2">
              <label className="block text-[10px] font-mono text-slate-400 mb-1">Issue Type</label>
              <select value={newForm.ticketType} onChange={(e) => setNewForm((f) => ({ ...f, ticketType: e.target.value }))} className="w-full px-2 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white">
                <option value="INCIDENT">INCIDENT (SOC-*)</option>
                <option value="VULNERABILITY">VULNERABILITY (SEC-*)</option>
                <option value="CLOUD_REMEDIATION">CLOUD REMEDIATION</option>
                <option value="CHANGE_REQUEST">CHANGE REQUEST</option>
              </select>
            </div>
            <div className="lg:col-span-2">
              <label className="block text-[10px] font-mono text-slate-400 mb-1">Priority</label>
              <select value={newForm.priority} onChange={(e) => setNewForm((f) => ({ ...f, priority: e.target.value }))} className="w-full px-2 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white">
                <option value="P1">P1 Critical</option>
                <option value="P2">P2 High</option>
                <option value="P3">P3 Medium</option>
                <option value="P4">P4 Low</option>
              </select>
            </div>
            <div className="lg:col-span-2">
              <label className="block text-[10px] font-mono text-slate-400 mb-1">Assignee</label>
              <input value={newForm.assigneeName} onChange={(e) => setNewForm((f) => ({ ...f, assigneeName: e.target.value }))} className="w-full px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white" />
            </div>
            <div className="lg:col-span-2">
              <button onClick={createTicket} disabled={!newForm.title.trim()} className="w-full py-1.5 px-3 rounded bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 text-white text-xs font-bold inline-flex items-center justify-center gap-1">
                <Plus className="w-3.5 h-3.5" /> Create Issue
              </button>
            </div>
          </div>

          <div className="flex gap-2">
            {['ALL', 'INCIDENT', 'VULNERABILITY', 'CLOUD_REMEDIATION', 'CHANGE_REQUEST'].map((tp) => (
              <button key={tp} onClick={() => setTypeFilter(tp)} className={`px-3 py-1 rounded text-xs border ${typeFilter === tp ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/50' : 'bg-slate-900 text-slate-400 border-slate-800'}`}>
                {tp.replace('_', ' ')}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            <div className="xl:col-span-6 soc-panel rounded-xl p-3 space-y-2 max-h-[55vh] overflow-y-auto">
              {ws.tickets.map((t: any) => (
                <button key={t.id} onClick={() => setSelected(t)} className={`w-full text-left p-3 rounded-lg border text-xs ${selected?.id === t.id ? 'bg-cyan-500/10 border-cyan-500/50' : 'bg-slate-900/75 border-slate-800'}`}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono font-bold text-cyan-300">{t.ticket_key}</span>
                    <div className="flex gap-1.5"><SeverityBadge severity={t.priority} /><StatusBadge status={t.status} /></div>
                  </div>
                  <div className="font-semibold text-white">{t.title}</div>
                  <div className="text-[10px] font-mono text-slate-400 mt-1">{t.ticket_type} · Assignee: {t.assignee_name} · Reporter: {t.reporter_name}</div>
                </button>
              ))}
            </div>

            <div className="xl:col-span-6 soc-panel rounded-xl p-4 space-y-3">
              {selected && (
                <>
                  <div className="border-b border-slate-800 pb-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-sm font-bold text-cyan-300">{selected.ticket_key}</span>
                      <div className="flex gap-1.5"><SeverityBadge severity={selected.priority} /><StatusBadge status={selected.status} /></div>
                    </div>
                    <h3 className="text-sm font-bold text-white mt-1">{selected.title}</h3>
                    <div className="text-[11px] text-slate-400 mt-0.5">Assignee: {selected.assignee_name} · Updated {new Date(selected.updated_at).toLocaleString()}</div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {['OPEN', 'IN_PROGRESS', 'WAITING_ENGINEERING', 'RESOLVED', 'CLOSED'].map((st) => (
                      <button
                        key={st}
                        onClick={() => updateSelected({ status: st }, `Transitioned ${selected.ticket_key} -> ${st}`)}
                        className={`px-2.5 py-1 rounded text-[11px] font-medium border ${selected.status === st ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/50' : 'bg-slate-800 text-slate-300 border-slate-700'}`}
                      >
                        {st.replace('_', ' ')}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-2 pt-1">
                    <div className="text-xs font-semibold text-slate-300">Add Comment & Evidence Attachment</div>
                    <input value={attachment} onChange={(e) => setAttachment(e.target.value)} placeholder="Optional attachment filename (e.g. Verification_Rescan.pdf)" className="w-full px-2.5 py-1.5 text-xs font-mono rounded bg-slate-950 border border-slate-700 text-white" />
                    <div className="flex gap-2">
                      <input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Log investigation update, escalation note, or closure proof..." className="flex-1 px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white" />
                      <button
                        disabled={!comment.trim()}
                        onClick={() => updateSelected({ comment, attachmentName: attachment || undefined }, `Added comment to ${selected.ticket_key}`)}
                        className="px-3 py-1.5 rounded bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <Send className="w-3 h-3" /> Post
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5 max-h-44 overflow-y-auto">
                    {(selected.comments || []).map((c: any) => (
                      <div key={c.id} className="p-2.5 rounded bg-slate-950 border border-slate-800 text-xs">
                        <div className="flex justify-between text-[10px] font-mono text-slate-500">
                          <span className="text-cyan-300">{c.author_name}</span>
                          <span>{new Date(c.created_at).toLocaleString()}</span>
                        </div>
                        <div className="text-slate-200 mt-0.5">{c.body}</div>
                        {c.attachment_name && <div className="text-[10px] font-mono text-indigo-300 mt-1">Attachment: {c.attachment_name}</div>}
                      </div>
                    ))}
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
