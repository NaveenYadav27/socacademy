import React, { useEffect, useState, useCallback } from 'react';
import { BookOpenCheck, Play, CheckCircle2, XCircle } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { SeverityBadge, StatusBadge } from '../components/Badges';

export const RunbooksPage: React.FC = () => {
  const { can, refreshTopbar } = useAuth();
  const [data, setData] = useState<any>(null);
  const [selected, setSelected] = useState<any>(null);
  const [targetId, setTargetId] = useState('inc-101');
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    const res = await apiFetch('/runbooks');
    setData(res);
    if (!selected && res.runbooks?.length > 0) setSelected(res.runbooks[0]);
  }, [selected]);

  useEffect(() => {
    load();
  }, []);

  const executeRunbook = async () => {
    if (!selected) return;
    await apiFetch(`/runbooks/${selected.id}/execute`, {
      method: 'POST',
      body: JSON.stringify({ linkedEntityType: 'INCIDENT', linkedEntityId: targetId }),
    });
    setMsg(`Runbook ${selected.code} initiated against ${targetId}.`);
    await load();
    await refreshTopbar();
  };

  const approveExec = async (execId: string, approve: boolean) => {
    await apiFetch(`/runbooks/executions/${execId}/approve`, {
      method: 'POST',
      body: JSON.stringify({ approve }),
    });
    setMsg(approve ? 'Runbook execution approved by SOC Lead.' : 'Runbook execution rejected.');
    await load();
    await refreshTopbar();
  };

  const completeExec = async (execId: string) => {
    await apiFetch(`/runbooks/executions/${execId}/complete`, { method: 'POST' });
    setMsg('Runbook execution marked COMPLETED with closure audit.');
    await load();
    await refreshTopbar();
  };

  if (!data) return <div className="p-8 text-sm text-slate-400">Loading Runbook Automation Library...</div>;

  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-400">
          <BookOpenCheck className="w-4 h-4" />
          Module 10 · Runbook Automation Center (9 Enterprise Playbooks)
        </div>
        <h1 className="text-xl font-bold text-white mt-0.5">Standard Operating Procedures, Execution Tracking & Approval Gates</h1>
      </div>

      {msg && <div className="p-2.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-300">{msg}</div>}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Runbook Catalog */}
        <div className="xl:col-span-4 soc-panel rounded-xl p-3 space-y-2 max-h-[75vh] overflow-y-auto">
          {data.runbooks.map((rb: any) => (
            <button
              key={rb.id}
              onClick={() => setSelected(rb)}
              className={`w-full text-left p-3 rounded-lg border transition-colors ${
                selected?.id === rb.id ? 'bg-cyan-500/10 border-cyan-500/50' : 'bg-slate-900/75 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-mono text-xs font-bold text-cyan-300">{rb.code}</span>
                <SeverityBadge severity={rb.severity} />
              </div>
              <div className="text-xs font-semibold text-white">{rb.title}</div>
              <div className="text-[10px] font-mono text-slate-400 mt-1 flex justify-between">
                <span>{rb.category}</span>
                <span>{rb.requiresApproval ? 'Approval Gate' : 'Standard Exec'} · {rb.successRate}%</span>
              </div>
            </button>
          ))}
        </div>

        {/* 10-Section Runbook Blueprint + Executions */}
        <div className="xl:col-span-8 space-y-4">
          {selected && (
            <div className="soc-panel rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-cyan-300">{selected.code}</span>
                    <SeverityBadge severity={selected.severity} />
                    {selected.requiresApproval && (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/35">
                        SOC LEAD APPROVAL REQUIRED
                      </span>
                    )}
                  </div>
                  <h2 className="text-base font-bold text-white mt-1">{selected.title}</h2>
                </div>
                {can('runbooks:execute') && (
                  <div className="flex items-center gap-2">
                    <input
                      value={targetId}
                      onChange={(e) => setTargetId(e.target.value)}
                      className="w-28 px-2 py-1.5 text-xs font-mono rounded bg-slate-950 border border-slate-700 text-white"
                      placeholder="inc-101"
                    />
                    <button
                      onClick={executeRunbook}
                      className="px-3 py-1.5 rounded bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Play className="w-3.5 h-3.5" /> Execute Playbook
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="p-2.5 rounded bg-slate-900/75 border border-slate-800 md:col-span-2">
                  <div className="text-[10px] font-mono uppercase text-cyan-400">1. Trigger & 2. Severity</div>
                  <div className="text-slate-200 mt-0.5">{selected.triggerCondition}</div>
                </div>
                <div className="p-2.5 rounded bg-slate-900/75 border border-slate-800">
                  <div className="text-[10px] font-mono uppercase text-cyan-400 mb-1">3. Initial Validation</div>
                  <ul className="list-disc pl-4 space-y-0.5 text-slate-300">{selected.initialValidation.map((x: string, i: number) => <li key={i}>{x}</li>)}</ul>
                </div>
                <div className="p-2.5 rounded bg-slate-900/75 border border-slate-800">
                  <div className="text-[10px] font-mono uppercase text-cyan-400 mb-1">4. Evidence Collection</div>
                  <ul className="list-disc pl-4 space-y-0.5 text-slate-300">{selected.evidenceCollection.map((x: string, i: number) => <li key={i}>{x}</li>)}</ul>
                </div>
                <div className="p-2.5 rounded bg-slate-900/75 border border-slate-800">
                  <div className="text-[10px] font-mono uppercase text-cyan-400 mb-1">5. Investigation Procedure</div>
                  <ul className="list-disc pl-4 space-y-0.5 text-slate-300">{selected.investigationProcedure.map((x: string, i: number) => <li key={i}>{x}</li>)}</ul>
                </div>
                <div className="p-2.5 rounded bg-slate-900/75 border border-slate-800">
                  <div className="text-[10px] font-mono uppercase text-cyan-400 mb-1">6. Decision Criteria</div>
                  <ul className="list-disc pl-4 space-y-0.5 text-slate-300">{selected.decisionCriteria.map((x: string, i: number) => <li key={i}>{x}</li>)}</ul>
                </div>
                <div className="p-2.5 rounded bg-slate-900/75 border border-slate-800">
                  <div className="text-[10px] font-mono uppercase text-emerald-400 mb-1">7. Approved Response Actions (Simulated)</div>
                  <ul className="list-disc pl-4 space-y-0.5 text-slate-300">{selected.approvedResponseActions.map((x: string, i: number) => <li key={i}>{x}</li>)}</ul>
                </div>
                <div className="p-2.5 rounded bg-slate-900/75 border border-slate-800">
                  <div className="text-[10px] font-mono uppercase text-red-400 mb-1">8. Escalation Criteria</div>
                  <ul className="list-disc pl-4 space-y-0.5 text-slate-300">{selected.escalationCriteria.map((x: string, i: number) => <li key={i}>{x}</li>)}</ul>
                </div>
                <div className="p-2.5 rounded bg-slate-950 border border-slate-800 md:col-span-2">
                  <div className="text-[10px] font-mono uppercase text-indigo-400 mb-1">9. Communication Template</div>
                  <pre className="text-[11px] font-mono text-slate-300 whitespace-pre-wrap">{selected.communicationTemplate}</pre>
                </div>
                <div className="p-2.5 rounded bg-slate-900/75 border border-slate-800 md:col-span-2">
                  <div className="text-[10px] font-mono uppercase text-emerald-400 mb-1">10. Closure Requirements</div>
                  <ul className="list-disc pl-4 space-y-0.5 text-slate-300">{selected.closureRequirements.map((x: string, i: number) => <li key={i}>{x}</li>)}</ul>
                </div>
              </div>
            </div>
          )}

          {/* Active & Historical Executions */}
          <div className="soc-panel rounded-xl p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200 mb-3">Live Runbook Execution & Approval Queue</h3>
            <div className="space-y-2">
              {data.executions.map((ex: any) => (
                <div key={ex.id} className="p-3 rounded-lg bg-slate-900/75 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-cyan-300">{ex.id}</span>
                      <span className="font-semibold text-white">{ex.runbook_title}</span>
                      <StatusBadge status={ex.status} />
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Target: <span className="font-mono">{ex.linked_entity_id}</span> · Executor: {ex.executedByName} {ex.approvedByName ? `· Approved by ${ex.approvedByName}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {ex.status === 'AWAITING_APPROVAL' && can('runbooks:approve') && (
                      <>
                        <button onClick={() => approveExec(ex.id, true)} className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Approve
                        </button>
                        <button onClick={() => approveExec(ex.id, false)} className="px-2.5 py-1 rounded bg-red-600 hover:bg-red-500 text-white font-semibold inline-flex items-center gap-1">
                          <XCircle className="w-3 h-3" /> Reject
                        </button>
                      </>
                    )}
                    {(ex.status === 'APPROVED' || ex.status === 'IN_PROGRESS') && can('runbooks:execute') && (
                      <button onClick={() => completeExec(ex.id)} className="px-2.5 py-1 rounded bg-cyan-600 hover:bg-cyan-500 text-white font-semibold">
                        Complete
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
