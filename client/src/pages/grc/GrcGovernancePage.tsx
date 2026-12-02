import React, { useEffect, useState, useCallback } from 'react';
import { Building2, Users, Calendar, CheckCircle2, Plus, Shield } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export const GrcGovernancePage: React.FC = () => {
  const { can } = useAuth();
  const [data, setData] = useState<any>(null);
  const [tab, setTab] = useState<'hierarchy' | 'committees' | 'raci' | 'decisions' | 'calendar'>('hierarchy');
  const [msg, setMsg] = useState('');

  // Quick add forms
  const [nodeForm, setNodeForm] = useState({ title: '', ownerName: '', lineOfDefense: 'LINE_1', decisionRights: '', responsibilities: '' });
  const [raciForm, setRaciForm] = useState({ activity: '', domain: 'Governance', responsible: '', accountable: '', consulted: '', informed: '' });
  const [decForm, setDecForm] = useState({ title: '', decisionType: 'STRATEGIC', rationale: '' });

  const load = useCallback(async () => {
    const res = await apiFetch('/grc/governance');
    setData(res);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const addNode = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/grc/governance/nodes', { method: 'POST', body: JSON.stringify(nodeForm) });
    setNodeForm({ title: '', ownerName: '', lineOfDefense: 'LINE_1', decisionRights: '', responsibilities: '' });
    setMsg('Added governance hierarchy node and recorded audit entry.');
    load();
  };

  const addRaci = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/grc/governance/raci', { method: 'POST', body: JSON.stringify(raciForm) });
    setRaciForm({ activity: '', domain: 'Governance', responsible: '', accountable: '', consulted: '', informed: '' });
    setMsg('Added RACI responsibility entry.');
    load();
  };

  const addDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/grc/governance/decisions', { method: 'POST', body: JSON.stringify(decForm) });
    setDecForm({ title: '', decisionType: 'STRATEGIC', rationale: '' });
    setMsg('Logged management decision.');
    load();
  };

  const approveDecision = async (id: string, status: string) => {
    await apiFetch(`/grc/governance/decisions/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
    setMsg(`Decision updated to ${status}.`);
    load();
  };

  if (!data) return <div className="p-8 text-sm text-slate-400">Loading Governance Management...</div>;

  const lineBadge = (line: string) => {
    if (line === 'BOARD') return 'bg-purple-500/20 text-purple-300 border-purple-500/40';
    if (line === 'EXECUTIVE') return 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40';
    if (line === 'LINE_3') return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
    if (line === 'LINE_2') return 'bg-blue-500/20 text-blue-300 border-blue-500/40';
    return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
  };

  return (
    <div className="space-y-5">
      <div className="soc-panel-accent rounded-xl p-5">
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-400">
          <Building2 className="w-4 h-4" />
          GRC 02 · Enterprise Governance Management &amp; Three Lines Model
        </div>
        <h1 className="text-2xl font-bold text-white mt-0.5">{data.organization?.name} — Governance Charter &amp; Accountability</h1>
        <p className="text-xs text-slate-300 mt-1">{data.organization?.charter_summary}</p>
        <div className="flex flex-wrap gap-2 mt-3">
          {([
            ['hierarchy', 'Org Hierarchy & Three Lines'],
            ['committees', 'Board & Committees'],
            ['raci', 'RACI Matrix'],
            ['decisions', 'Management Decisions'],
            ['calendar', 'Governance Calendar & Minutes'],
          ] as const).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                tab === k ? 'bg-cyan-600 text-white border-cyan-500' : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {msg && <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-300">{msg}</div>}

      {tab === 'hierarchy' && (
        <div className="space-y-4">
          <div className="soc-panel rounded-xl p-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-300 mb-3">
              Interactive Enterprise Governance Hierarchy (Who Decides · Who Owns Risks · Who Operates · Who Independently Audits)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {data.orgHierarchy.map((n: any) => (
                <div key={n.id} className="p-3.5 rounded-lg bg-slate-900/90 border border-slate-800">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-white">{n.title}</span>
                    <span className={`px-2 py-0.5 rounded border text-[10px] font-mono font-bold ${lineBadge(n.line_of_defense)}`}>
                      {n.line_of_defense}
                    </span>
                  </div>
                  <div className="text-xs text-cyan-300 mt-1 font-medium">Accountable Leader: {n.owner_name}</div>
                  <div className="text-[11px] text-slate-300 mt-2"><strong className="text-slate-400">Decision Rights:</strong> {n.decision_rights}</div>
                  <div className="text-[11px] text-slate-400 mt-1"><strong>Responsibilities:</strong> {n.responsibilities}</div>
                </div>
              ))}
            </div>
          </div>

          {can('grc:manage') && (
            <form onSubmit={addNode} className="soc-panel rounded-xl p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-3 text-xs font-bold uppercase tracking-wider text-cyan-300">Governance Structure Builder — Add Organizational Role</div>
              <input value={nodeForm.title} onChange={(e) => setNodeForm({ ...nodeForm, title: e.target.value })} placeholder="Role / Department Title" required className="px-3 py-2 text-xs rounded bg-slate-950 border border-slate-700 text-white" />
              <input value={nodeForm.ownerName} onChange={(e) => setNodeForm({ ...nodeForm, ownerName: e.target.value })} placeholder="Executive / Lead Owner" required className="px-3 py-2 text-xs rounded bg-slate-950 border border-slate-700 text-white" />
              <select value={nodeForm.lineOfDefense} onChange={(e) => setNodeForm({ ...nodeForm, lineOfDefense: e.target.value })} className="px-3 py-2 text-xs rounded bg-slate-950 border border-slate-700 text-white">
                <option value="BOARD">BOARD</option>
                <option value="EXECUTIVE">EXECUTIVE</option>
                <option value="LINE_1">LINE_1 (Operations / Engineering)</option>
                <option value="LINE_2">LINE_2 (GRC / Risk / Privacy)</option>
                <option value="LINE_3">LINE_3 (Independent Internal Audit)</option>
              </select>
              <input value={nodeForm.decisionRights} onChange={(e) => setNodeForm({ ...nodeForm, decisionRights: e.target.value })} placeholder="Delegated Decision Rights" className="px-3 py-2 text-xs rounded bg-slate-950 border border-slate-700 text-white md:col-span-2" />
              <button type="submit" className="px-3 py-2 rounded bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white inline-flex items-center justify-center gap-1">
                <Plus className="w-3.5 h-3.5" /> Add Governance Node
              </button>
            </form>
          )}
        </div>
      )}

      {tab === 'committees' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {data.committees.map((c: any) => {
            const members = JSON.parse(c.members_json || '[]');
            return (
              <div key={c.id} className="soc-panel rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-cyan-400">{c.cadence}</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">{c.status}</span>
                </div>
                <h3 className="text-sm font-bold text-white">{c.name}</h3>
                <div className="text-xs text-slate-300">Chair: <strong>{c.chair_name}</strong></div>
                <p className="text-xs text-slate-400">{c.charter}</p>
                <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-800">
                  <strong>Members:</strong> {members.join(', ')}
                </div>
                <div className="text-[11px] font-mono text-amber-300">Next Meeting: {c.next_meeting_date}</div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'raci' && (
        <div className="space-y-4">
          <div className="soc-panel rounded-xl p-4 overflow-x-auto">
            <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-300 mb-3">Enterprise GRC RACI Accountability Matrix</h2>
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-[10px] uppercase tracking-wider text-slate-500 border-b border-slate-800">
                  <th className="py-2 pr-3">Domain</th>
                  <th className="py-2 pr-3">Governance Activity</th>
                  <th className="py-2 pr-3 text-cyan-400">Responsible (R)</th>
                  <th className="py-2 pr-3 text-amber-300">Accountable (A)</th>
                  <th className="py-2 pr-3 text-indigo-300">Consulted (C)</th>
                  <th className="py-2 text-slate-400">Informed (I)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {data.raciMatrix.map((r: any) => (
                  <tr key={r.id}>
                    <td className="py-2.5 pr-3 font-mono text-[11px] text-slate-400">{r.domain}</td>
                    <td className="py-2.5 pr-3 font-medium text-white">{r.activity}</td>
                    <td className="py-2.5 pr-3 text-cyan-300">{r.responsible}</td>
                    <td className="py-2.5 pr-3 font-semibold text-amber-300">{r.accountable}</td>
                    <td className="py-2.5 pr-3 text-indigo-200">{r.consulted}</td>
                    <td className="py-2.5 text-slate-400">{r.informed}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {can('grc:manage') && (
            <form onSubmit={addRaci} className="soc-panel rounded-xl p-4 grid grid-cols-1 md:grid-cols-6 gap-2">
              <input value={raciForm.activity} onChange={(e) => setRaciForm({ ...raciForm, activity: e.target.value })} placeholder="Activity" required className="px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white md:col-span-2" />
              <input value={raciForm.responsible} onChange={(e) => setRaciForm({ ...raciForm, responsible: e.target.value })} placeholder="Responsible (R)" required className="px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white" />
              <input value={raciForm.accountable} onChange={(e) => setRaciForm({ ...raciForm, accountable: e.target.value })} placeholder="Accountable (A)" required className="px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white" />
              <input value={raciForm.consulted} onChange={(e) => setRaciForm({ ...raciForm, consulted: e.target.value })} placeholder="Consulted (C)" className="px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white" />
              <button type="submit" className="px-3 py-1.5 rounded bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white">Add RACI</button>
            </form>
          )}
        </div>
      )}

      {tab === 'decisions' && (
        <div className="space-y-4">
          <div className="space-y-2.5">
            {data.decisions.map((d: any) => (
              <div key={d.id} className="soc-panel rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-mono font-bold text-cyan-400">{d.decision_code}</span>
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-slate-300">{d.decision_type}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-mono ${d.status === 'APPROVED' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}`}>{d.status}</span>
                  </div>
                  <div className="text-sm font-bold text-white mt-1">{d.title}</div>
                  <p className="text-xs text-slate-400 mt-0.5">{d.rationale}</p>
                  <div className="text-[11px] text-slate-500 mt-1">Decided By: {d.decided_by} · Date: {d.decision_date} · Review Due: {d.review_due_date}</div>
                </div>
                {d.status === 'PENDING' && can('grc:approve') && (
                  <div className="flex gap-2 shrink-0">
                    <button type="button" onClick={() => approveDecision(d.id, 'APPROVED')} className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white">Approve</button>
                    <button type="button" onClick={() => approveDecision(d.id, 'REJECTED')} className="px-3 py-1.5 rounded bg-red-600/80 hover:bg-red-500 text-xs font-semibold text-white">Reject</button>
                  </div>
                )}
              </div>
            ))}
          </div>
          {can('grc:manage') && (
            <form onSubmit={addDecision} className="soc-panel rounded-xl p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
              <input value={decForm.title} onChange={(e) => setDecForm({ ...decForm, title: e.target.value })} placeholder="Management Decision Title" required className="px-3 py-2 text-xs rounded bg-slate-950 border border-slate-700 text-white md:col-span-2" />
              <select value={decForm.decisionType} onChange={(e) => setDecForm({ ...decForm, decisionType: e.target.value })} className="px-3 py-2 text-xs rounded bg-slate-950 border border-slate-700 text-white">
                <option value="STRATEGIC">STRATEGIC</option>
                <option value="RISK_ACCEPTANCE">RISK_ACCEPTANCE</option>
                <option value="POLICY_APPROVAL">POLICY_APPROVAL</option>
                <option value="EXCEPTION">EXCEPTION</option>
              </select>
              <button type="submit" className="px-3 py-2 rounded bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white">Log Decision</button>
              <input value={decForm.rationale} onChange={(e) => setDecForm({ ...decForm, rationale: e.target.value })} placeholder="Decision Rationale & Business Context" required className="px-3 py-2 text-xs rounded bg-slate-950 border border-slate-700 text-white md:col-span-4" />
            </form>
          )}
        </div>
      )}

      {tab === 'calendar' && (
        <div className="space-y-3">
          {data.meetings.map((m: any) => {
            const acts = JSON.parse(m.action_items_json || '[]');
            return (
              <div key={m.id} className="soc-panel rounded-xl p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-cyan-400" />
                    <h3 className="text-sm font-bold text-white">{m.meeting_title}</h3>
                  </div>
                  <span className={`px-2 py-0.5 rounded font-mono text-[10px] ${m.status === 'OVERDUE' ? 'bg-red-500/20 text-red-300' : m.status === 'COMPLETED' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-cyan-500/20 text-cyan-300'}`}>
                    {m.status} · {m.meeting_date}
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-2">{m.minutes_summary}</p>
                <div className="mt-3 space-y-1.5">
                  {acts.map((a: any, i: number) => (
                    <div key={i} className="text-[11px] bg-slate-950/70 border border-slate-800 rounded px-3 py-1.5 flex items-center justify-between">
                      <span className="text-slate-200">{a.action} <span className="text-slate-500">— {a.owner}</span></span>
                      <span className="font-mono text-amber-300">{a.status} (Due {a.due})</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
