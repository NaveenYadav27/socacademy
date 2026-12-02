import React, { useEffect, useState, useCallback } from 'react';
import { ClipboardList, FileArchive, Wrench, Network, Plus, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { GrcRelationshipDrawer } from '../../components/GrcRelationshipDrawer';

interface Props {
  mode: 'audits' | 'evidence' | 'issues';
}

const AUDIT_STAGES = [
  'AUDIT_PLAN', 'SCOPE_DEFINITION', 'RISK_ASSESSMENT', 'CONTROL_TESTING', 'EVIDENCE_REVIEW',
  'FINDINGS', 'MANAGEMENT_RESPONSE', 'REMEDIATION', 'VALIDATION', 'CLOSED',
];

export const GrcAuditEvidenceIssuesPage: React.FC<Props> = ({ mode }) => {
  const { can, refreshTopbar } = useAuth();
  const [audData, setAudData] = useState<any>(null);
  const [evdData, setEvdData] = useState<any>(null);
  const [issData, setIssData] = useState<any>(null);
  const [selectedAudit, setSelectedAudit] = useState<any>(null);
  const [graphAnchor, setGraphAnchor] = useState<{ type: string; id: string } | null>(null);
  const [msg, setMsg] = useState('');

  // Forms
  const [findingForm, setFindingForm] = useState({ title: '', severity: 'HIGH', controlId: 'ctl-01', riskId: 'rsk-1', observation: '', ownerName: 'Devon Brooks' });
  const [evdForm, setEvdForm] = useState({ title: '', evidenceType: 'ACCESS_REVIEW', controlId: 'ctl-01', requirementId: 'req-iso-a515', artifactRef: '' });
  const [issForm, setIssForm] = useState({ title: '', sourceType: 'COMPLIANCE_GAP', severity: 'HIGH', ownerName: 'Devon Brooks', correctiveAction: '', createJira: true });

  const load = useCallback(async () => {
    if (mode === 'audits') {
      const res = await apiFetch('/grc/audits');
      setAudData(res);
      if (!selectedAudit && res.audits?.[0]) setSelectedAudit(res.audits[0]);
      else if (selectedAudit) {
        const refreshed = res.audits.find((a: any) => a.id === selectedAudit.id);
        if (refreshed) setSelectedAudit(refreshed);
      }
    } else if (mode === 'evidence') {
      setEvdData(await apiFetch('/grc/evidence'));
    } else {
      setIssData(await apiFetch('/grc/issues'));
    }
  }, [mode, selectedAudit]);

  useEffect(() => {
    load();
  }, [load]);

  const advanceAuditStage = async (auditId: string, stage: string, idx: number) => {
    const pct = Math.min(100, Math.round(((idx + 1) / AUDIT_STAGES.length) * 100));
    await apiFetch(`/grc/audits/${auditId}/stage`, { method: 'PATCH', body: JSON.stringify({ lifecycleStage: stage, completionPct: pct }) });
    setMsg(`Audit moved to ${stage} (${pct}%).`);
    load();
  };

  const createFinding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAudit) return;
    const res = await apiFetch(`/grc/audits/${selectedAudit.id}/findings`, { method: 'POST', body: JSON.stringify(findingForm) });
    setFindingForm({ title: '', severity: 'HIGH', controlId: 'ctl-01', riskId: 'rsk-1', observation: '', ownerName: 'Devon Brooks' });
    setMsg(`Issued Audit Finding ${res.findingCode} -> Auto-created Remediation Issue ${res.issueCode} & Jira ${res.jiraTicketKey}.`);
    await load();
    await refreshTopbar();
  };

  const uploadEvidence = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch('/grc/evidence', { method: 'POST', body: JSON.stringify(evdForm) });
    setEvdForm({ title: '', evidenceType: 'ACCESS_REVIEW', controlId: 'ctl-01', requirementId: 'req-iso-a515', artifactRef: '' });
    setMsg(`${res.evidenceCode} uploaded. ${res.note}`);
    load();
  };

  const reviewEvidence = async (id: string, status: string) => {
    await apiFetch(`/grc/evidence/${id}/review`, { method: 'PATCH', body: JSON.stringify({ status, reviewNote: `Independent reviewer marked evidence ${status}.` }) });
    setMsg(`Evidence marked ${status}. Remember to run Control Testing in Control Management to update effectiveness.`);
    load();
  };

  const createIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch('/grc/issues', { method: 'POST', body: JSON.stringify(issForm) });
    setIssForm({ title: '', sourceType: 'COMPLIANCE_GAP', severity: 'HIGH', ownerName: 'Devon Brooks', correctiveAction: '', createJira: true });
    setMsg(`Created Remediation Issue ${res.issueCode}${res.jiraTicketKey ? ` (Jira ${res.jiraTicketKey})` : ''}.`);
    await load();
    await refreshTopbar();
  };

  const updateIssueStatus = async (id: string, status: string) => {
    await apiFetch(`/grc/issues/${id}`, { method: 'PATCH', body: JSON.stringify({ status, validationNotes: `Updated to ${status}` }) });
    setMsg(`Issue updated to ${status}.`);
    await load();
    await refreshTopbar();
  };

  const decideException = async (id: string, status: string) => {
    await apiFetch(`/grc/exceptions/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
    setMsg(`Policy exception ${status}.`);
    load();
  };

  return (
    <div className="space-y-5">
      {msg && <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-300">{msg}</div>}

      {/* MODE 1: AUDIT MANAGEMENT */}
      {mode === 'audits' && audData && (
        <>
          <div className="soc-panel-accent rounded-xl p-5">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-amber-400">
              <ClipboardList className="w-4 h-4" /> GRC 11 · Internal &amp; External Audit Management (Line 3 Assurance)
            </div>
            <h1 className="text-2xl font-bold text-white mt-0.5">10-Stage Risk-Based Audit Lifecycle, Findings &amp; Auto-Spawned Remediation</h1>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {audData.audits.map((a: any) => (
              <button
                key={a.id}
                type="button"
                onClick={() => setSelectedAudit(a)}
                className={`text-left soc-panel rounded-xl p-4 ${selectedAudit?.id === a.id ? 'border-amber-500/70 bg-amber-500/5' : ''}`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-bold text-amber-300">{a.audit_code}</span>
                  <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">{a.audit_type}</span>
                </div>
                <div className="text-sm font-bold text-white mt-1">{a.title}</div>
                <div className="text-[11px] text-slate-400 mt-1">Lead: {a.lead_auditor} · Stage: <strong className="text-cyan-300">{a.lifecycle_stage}</strong></div>
                <div className="mt-2 h-1.5 rounded-full bg-slate-800 overflow-hidden"><div className="h-full bg-amber-400" style={{ width: `${a.completion_pct}%` }} /></div>
                <div className="text-[10px] font-mono text-slate-400 mt-1">{a.completion_pct}% Complete · Findings: {a.findings.length}</div>
              </button>
            ))}
          </div>

          {selectedAudit && (
            <div className="soc-panel rounded-xl p-4 space-y-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-cyan-300 mb-2">Interactive 10-Stage Audit Lifecycle</div>
                <div className="flex flex-wrap gap-1.5">
                  {AUDIT_STAGES.map((st, idx) => (
                    <button
                      key={st}
                      type="button"
                      disabled={!can('grc:audit')}
                      onClick={() => advanceAuditStage(selectedAudit.id, st, idx)}
                      className={`px-2 py-1 rounded text-[10px] font-mono border ${
                        selectedAudit.lifecycle_stage === st ? 'bg-amber-600 text-white border-amber-500 font-bold' : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-white'
                      }`}
                    >
                      {idx + 1}. {st.replace(/_/g, ' ')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-slate-300 bg-slate-950/60 p-3 rounded-lg border border-slate-800">
                <div><strong className="text-slate-400">Scope:</strong> {selectedAudit.scope}</div>
                <div><strong className="text-slate-400">Criteria:</strong> {selectedAudit.criteria}</div>
                <div><strong className="text-slate-400">Objectives:</strong> {selectedAudit.objectives}</div>
                <div><strong className="text-slate-400">Sampling:</strong> {selectedAudit.sampling_method}</div>
              </div>

              {/* Findings */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">Audit Findings ({selectedAudit.findings.length})</h3>
                {selectedAudit.findings.map((f: any) => (
                  <div key={f.id} className="p-3 rounded-lg bg-slate-900/90 border border-slate-800 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-amber-300">{f.finding_code}</span>
                        <span className="font-bold text-white">{f.title}</span>
                        <span className={`px-1.5 py-0.5 rounded font-mono text-[10px] ${f.severity === 'CRITICAL' ? 'bg-red-500/20 text-red-300' : 'bg-orange-500/20 text-orange-300'}`}>{f.severity}</span>
                      </div>
                      <button type="button" onClick={() => setGraphAnchor({ type: 'AUDIT_FINDING', id: f.id })} className="px-2 py-0.5 rounded bg-slate-800 text-[10px] text-cyan-300 inline-flex items-center gap-1">
                        <Network className="w-3 h-3" /> Graph
                      </button>
                    </div>
                    <p className="text-xs text-slate-300">{f.observation}</p>
                    {f.management_response && <p className="text-[11px] text-emerald-300"><strong>Management Response:</strong> {f.management_response}</p>}
                    <div className="text-[10px] font-mono text-slate-400">Status: {f.status} · Due: {f.due_date} · Linked Issue: {f.linked_issue_id || 'N/A'}</div>
                  </div>
                ))}
              </div>

              {can('grc:audit') && (
                <form onSubmit={createFinding} className="pt-3 border-t border-slate-800 grid grid-cols-1 md:grid-cols-4 gap-2">
                  <div className="md:col-span-4 text-xs font-bold text-amber-300 uppercase">Issue New Audit Finding (Auto-Creates Remediation Issue + Jira Ticket)</div>
                  <input value={findingForm.title} onChange={(e) => setFindingForm({ ...findingForm, title: e.target.value })} placeholder="Finding Title" required className="px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white md:col-span-2" />
                  <select value={findingForm.severity} onChange={(e) => setFindingForm({ ...findingForm, severity: e.target.value })} className="px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white">
                    <option value="CRITICAL">CRITICAL</option>
                    <option value="HIGH">HIGH</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="LOW">LOW</option>
                  </select>
                  <select value={findingForm.controlId} onChange={(e) => setFindingForm({ ...findingForm, controlId: e.target.value })} className="px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white">
                    {audData.controls.map((c: any) => <option key={c.id} value={c.id}>{c.control_code} — {c.title}</option>)}
                  </select>
                  <input value={findingForm.observation} onChange={(e) => setFindingForm({ ...findingForm, observation: e.target.value })} placeholder="Audit Observation (Condition, Criteria, Cause, Effect)" required className="px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white md:col-span-3" />
                  <button type="submit" className="px-3 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-xs font-semibold text-white">Issue Finding</button>
                </form>
              )}
            </div>
          )}
        </>
      )}

      {/* MODE 2: EVIDENCE MANAGEMENT */}
      {mode === 'evidence' && evdData && (
        <>
          <div className="soc-panel-accent rounded-xl p-5">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-teal-400">
              <FileArchive className="w-4 h-4" /> GRC 12 · Evidence Repository (All 11 Evidence Types)
            </div>
            <h1 className="text-2xl font-bold text-white mt-0.5">Evidence Collection, Verification Review &amp; Validity Tracking</h1>
            <p className="text-xs text-amber-300 mt-1 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" /> Collecting or verifying evidence does NOT automatically mark a control effective—independent Control Testing is always required.
            </p>
          </div>

          {can('grc:manage') && (
            <form onSubmit={uploadEvidence} className="soc-panel rounded-xl p-4 grid grid-cols-1 md:grid-cols-5 gap-2">
              <input value={evdForm.title} onChange={(e) => setEvdForm({ ...evdForm, title: e.target.value })} placeholder="Evidence Title" required className="px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white md:col-span-2" />
              <select value={evdForm.evidenceType} onChange={(e) => setEvdForm({ ...evdForm, evidenceType: e.target.value })} className="px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white">
                {['POLICY', 'SCREENSHOT', 'SYSTEM_CONFIG', 'ACCESS_REVIEW', 'CLOUD_LOG', 'VULN_REPORT', 'AUDIT_REPORT', 'APPROVAL_RECORD', 'TRAINING_RECORD', 'INCIDENT_REPORT', 'VENDOR_CERT'].map((t) => <option key={t}>{t}</option>)}
              </select>
              <select value={evdForm.controlId} onChange={(e) => setEvdForm({ ...evdForm, controlId: e.target.value })} className="px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white">
                {evdData.controls.map((c: any) => <option key={c.id} value={c.id}>{c.control_code} — {c.title}</option>)}
              </select>
              <button type="submit" className="px-3 py-1.5 rounded bg-teal-600 hover:bg-teal-500 text-xs font-semibold text-white inline-flex items-center justify-center gap-1">
                <Plus className="w-3.5 h-3.5" /> Upload Evidence
              </button>
            </form>
          )}

          <div className="soc-panel rounded-xl p-4 overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-[10px] uppercase text-slate-500 border-b border-slate-800">
                  <th className="py-2 pr-3">Code &amp; Artifact</th>
                  <th className="py-2 pr-3">Type</th>
                  <th className="py-2 pr-3">Control</th>
                  <th className="py-2 pr-3">Collected / Valid Until</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {evdData.evidence.map((e: any) => (
                  <tr key={e.id}>
                    <td className="py-2.5 pr-3">
                      <span className="font-mono font-bold text-teal-400">{e.evidence_code}</span>
                      <div className="text-white font-medium">{e.title}</div>
                      <div className="text-[10px] font-mono text-slate-500">{e.artifact_ref}</div>
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-[10px] text-slate-300">{e.evidence_type}</td>
                    <td className="py-2.5 pr-3 font-mono text-[11px] text-cyan-300">{e.control_id || '—'}</td>
                    <td className="py-2.5 pr-3 font-mono text-[11px] text-slate-400">{e.collection_date} → {e.valid_until}</td>
                    <td className="py-2.5 pr-3">
                      <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${
                        e.status === 'VERIFIED' ? 'bg-emerald-500/20 text-emerald-300' : e.status === 'REJECTED' || e.status === 'EXPIRED' ? 'bg-red-500/20 text-red-300' : 'bg-amber-500/20 text-amber-300'
                      }`}>{e.status}</span>
                    </td>
                    <td className="py-2.5">
                      {can('grc:manage') && (
                        <div className="flex gap-1">
                          <button type="button" onClick={() => reviewEvidence(e.id, 'VERIFIED')} className="px-2 py-1 rounded bg-emerald-600/80 hover:bg-emerald-500 text-[10px] text-white inline-flex items-center gap-0.5"><CheckCircle2 className="w-3 h-3" /> Verify</button>
                          <button type="button" onClick={() => reviewEvidence(e.id, 'REJECTED')} className="px-2 py-1 rounded bg-red-600/80 hover:bg-red-500 text-[10px] text-white inline-flex items-center gap-0.5"><XCircle className="w-3 h-3" /> Reject</button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* MODE 3: UNIFIED ISSUES, REMEDIATION & EXCEPTIONS */}
      {mode === 'issues' && issData && (
        <>
          <div className="soc-panel-accent rounded-xl p-5">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-yellow-400">
              <Wrench className="w-4 h-4" /> GRC 13 · Unified Issues, Remediation &amp; Policy Exceptions Engine
            </div>
            <h1 className="text-2xl font-bold text-white mt-0.5">Aggregated Remediation Across Audits, Compliance, Risks, CVEs, SOC Incidents &amp; Vendors</h1>
          </div>

          {can('grc:manage') && (
            <form onSubmit={createIssue} className="soc-panel rounded-xl p-4 grid grid-cols-1 md:grid-cols-5 gap-2">
              <input value={issForm.title} onChange={(e) => setIssForm({ ...issForm, title: e.target.value })} placeholder="Issue Title" required className="px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white md:col-span-2" />
              <select value={issForm.sourceType} onChange={(e) => setIssForm({ ...issForm, sourceType: e.target.value })} className="px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white">
                {['AUDIT_FINDING', 'COMPLIANCE_GAP', 'RISK_TREATMENT', 'VULNERABILITY', 'SOC_INCIDENT', 'VENDOR_ASSESSMENT', 'POLICY_EXCEPTION', 'CONTROL_FAILURE'].map((s) => <option key={s}>{s}</option>)}
              </select>
              <select value={issForm.severity} onChange={(e) => setIssForm({ ...issForm, severity: e.target.value })} className="px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white">
                <option value="CRITICAL">CRITICAL</option>
                <option value="HIGH">HIGH</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="LOW">LOW</option>
              </select>
              <button type="submit" className="px-3 py-1.5 rounded bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white">Create Issue + Jira</button>
              <input value={issForm.correctiveAction} onChange={(e) => setIssForm({ ...issForm, correctiveAction: e.target.value })} placeholder="Required Corrective Action Plan" required className="px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white md:col-span-5" />
            </form>
          )}

          <div className="space-y-2.5">
            {issData.issues.map((i: any) => (
              <div key={i.id} className="soc-panel rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-bold text-cyan-400">{i.issue_code}</span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-800 font-mono text-[10px] text-slate-300">{i.source_type}</span>
                    <span className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-bold ${i.severity === 'CRITICAL' ? 'bg-red-500/20 text-red-300' : 'bg-orange-500/20 text-orange-300'}`}>{i.severity}</span>
                    <span className={`px-1.5 py-0.5 rounded font-mono text-[10px] ${i.status === 'CLOSED' ? 'bg-emerald-500/20 text-emerald-300' : i.status === 'OVERDUE' ? 'bg-red-500/20 text-red-300' : 'bg-amber-500/20 text-amber-300'}`}>{i.status}</span>
                    {i.jira_ticket_key && <span className="font-mono text-[10px] text-blue-300">Jira: {i.jira_ticket_key}</span>}
                  </div>
                  <div className="text-sm font-bold text-white">{i.title}</div>
                  <div className="text-xs text-slate-400"><strong>Root Cause:</strong> {i.root_cause}</div>
                  <div className="text-xs text-slate-300"><strong>Corrective Action:</strong> {i.corrective_action}</div>
                  <div className="text-[11px] text-slate-500">Owner: {i.owner_name} · Due: {i.due_date}{i.closure_approved_by ? ` · Closure Approved by ${i.closure_approved_by}` : ''}</div>
                </div>
                {can('grc:manage') && i.status !== 'CLOSED' && (
                  <div className="flex flex-wrap gap-1.5 shrink-0">
                    <button type="button" onClick={() => updateIssueStatus(i.id, 'IN_PROGRESS')} className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200">In Progress</button>
                    <button type="button" onClick={() => updateIssueStatus(i.id, 'VALIDATION_PENDING')} className="px-2.5 py-1 rounded bg-amber-600/80 hover:bg-amber-500 text-[11px] text-white">Submit Validation</button>
                    <button type="button" onClick={() => updateIssueStatus(i.id, 'CLOSED')} className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-[11px] font-semibold text-white">Approve &amp; Close</button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Policy Exceptions Register */}
          <div className="soc-panel rounded-xl p-4 space-y-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-amber-300">Time-Bound Policy Exceptions ({issData.exceptions.length})</h2>
            {issData.exceptions.map((ex: any) => (
              <div key={ex.id} className="p-3 rounded-lg bg-slate-900/90 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-mono font-bold text-amber-300">{ex.exception_code}</span> · <strong className="text-white">{ex.title}</strong>
                  <div className="text-slate-400 mt-0.5">Compensating Controls: {ex.compensating_controls}</div>
                  <div className="text-[11px] text-slate-500">Requestor: {ex.requestor} · Expires: {ex.expiry_date} · Status: <strong>{ex.status}</strong></div>
                </div>
                {ex.status === 'PENDING' && can('grc:approve') && (
                  <div className="flex gap-1.5 shrink-0">
                    <button type="button" onClick={() => decideException(ex.id, 'APPROVED')} className="px-2.5 py-1 rounded bg-emerald-600 text-white text-[11px]">Approve</button>
                    <button type="button" onClick={() => decideException(ex.id, 'REJECTED')} className="px-2.5 py-1 rounded bg-red-600 text-white text-[11px]">Reject</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}

      {graphAnchor && (
        <GrcRelationshipDrawer entityType={graphAnchor.type} entityId={graphAnchor.id} onClose={() => setGraphAnchor(null)} />
      )}
    </div>
  );
};
