import React, { useEffect, useState, useCallback } from 'react';
import { FileCheck2, BookOpen, Shield, Layers, Network, Plus, CheckCircle2, Play } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { GrcRelationshipDrawer } from '../../components/GrcRelationshipDrawer';

interface Props {
  mode: 'compliance' | 'policies' | 'controls' | 'frameworks';
}

export const GrcCompliancePolicyControlPage: React.FC<Props> = ({ mode }) => {
  const { can, refreshTopbar } = useAuth();
  const [compData, setCompData] = useState<any>(null);
  const [polData, setPolData] = useState<any>(null);
  const [ctlData, setCtlData] = useState<any>(null);
  const [fwLib, setFwLib] = useState<any>(null);
  const [selectedFwCode, setSelectedFwCode] = useState('ISO27001');
  const [selectedCtl, setSelectedCtl] = useState<any>(null);
  const [graphAnchor, setGraphAnchor] = useState<{ type: string; id: string } | null>(null);
  const [msg, setMsg] = useState('');

  // Forms
  const [mapForm, setMapForm] = useState({ controlId: 'ctl-01', targetId: 'req-iso-a515', rationale: '' });
  const [polForm, setPolForm] = useState({ title: '', category: 'Information Security Policy', summary: '' });
  const [ctlForm, setCtlForm] = useState({ title: '', category: 'Access Control', controlType: 'PREVENTIVE', automationLevel: 'AUTOMATED', ownerName: 'Devon Brooks' });
  const [testForm, setTestForm] = useState({ sampleSize: 10, exceptionsFound: 0, result: 'EFFECTIVE', testNotes: '' });

  const load = useCallback(async () => {
    if (mode === 'compliance') {
      setCompData(await apiFetch('/grc/compliance'));
    } else if (mode === 'policies') {
      setPolData(await apiFetch('/grc/policies'));
    } else if (mode === 'controls') {
      const res = await apiFetch('/grc/controls');
      setCtlData(res);
      if (!selectedCtl && res.controls?.[0]) setSelectedCtl(res.controls[0]);
    } else {
      setFwLib(await apiFetch('/grc/frameworks/library'));
    }
  }, [mode, selectedCtl]);

  useEffect(() => {
    load();
  }, [load]);

  const addMapping = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/grc/compliance/mappings', {
      method: 'POST',
      body: JSON.stringify({ controlId: mapForm.controlId, targetType: 'FRAMEWORK_REQ', targetId: mapForm.targetId, rationale: mapForm.rationale }),
    });
    setMsg('Control cross-mapping created. Compliance remains dependent on verified evidence and passing control testing.');
    load();
  };

  const toggleApplicability = async (reqId: string, current: string) => {
    const next = current === 'APPLICABLE' ? 'NOT_APPLICABLE' : 'APPLICABLE';
    await apiFetch(`/grc/compliance/requirements/${reqId}`, { method: 'PATCH', body: JSON.stringify({ applicability: next }) });
    setMsg(`Requirement applicability updated to ${next}.`);
    load();
  };

  const createPolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch('/grc/policies', { method: 'POST', body: JSON.stringify(polForm) });
    setPolForm({ title: '', category: 'Information Security Policy', summary: '' });
    setMsg(`Created policy ${res.policyCode} (DRAFT).`);
    load();
  };

  const transitionPolicy = async (id: string, status: string, bumpVersion = false) => {
    await apiFetch(`/grc/policies/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status, bumpVersion }) });
    setMsg(`Policy updated to ${status}.`);
    await load();
    await refreshTopbar();
  };

  const ackPolicy = async (id: string) => {
    await apiFetch(`/grc/policies/${id}/acknowledge`, { method: 'POST' });
    setMsg('Recorded your employee policy acknowledgement.');
    load();
  };

  const createControl = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch('/grc/controls', { method: 'POST', body: JSON.stringify(ctlForm) });
    setCtlForm({ title: '', category: 'Access Control', controlType: 'PREVENTIVE', automationLevel: 'AUTOMATED', ownerName: 'Devon Brooks' });
    setMsg(`Created control ${res.controlCode} (DESIGNED).`);
    load();
  };

  const runControlTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCtl) return;
    const res = await apiFetch(`/grc/controls/${selectedCtl.id}/test`, { method: 'POST', body: JSON.stringify(testForm) });
    setMsg(
      `Control ${selectedCtl.control_code} tested: ${res.result} (Lifecycle -> ${res.lifecycleStatus})${
        res.autoIssueCode ? ` · Auto-created Remediation Issue ${res.autoIssueCode}` : ''
      }`
    );
    await load();
    await refreshTopbar();
  };

  const updateControlLifecycle = async (id: string, lifecycleStatus: string) => {
    await apiFetch(`/grc/controls/${id}/lifecycle`, { method: 'PATCH', body: JSON.stringify({ lifecycleStatus }) });
    setMsg(`Control lifecycle moved to ${lifecycleStatus}.`);
    load();
  };

  return (
    <div className="space-y-5">
      {msg && <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-300">{msg}</div>}

      {/* MODE 1: COMPLIANCE MANAGEMENT */}
      {mode === 'compliance' && compData && (
        <>
          <div className="soc-panel-accent rounded-xl p-5">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-emerald-400">
              <FileCheck2 className="w-4 h-4" /> GRC 04 · Compliance Management &amp; Multi-Framework Cross-Mapping
            </div>
            <h1 className="text-2xl font-bold text-white mt-0.5">9 Enterprise Frameworks — Evidence &amp; Test-Backed Compliance</h1>
            <p className="text-xs text-slate-300 mt-1">
              Mapped controls are <strong>never</strong> automatically marked compliant. Compliance requires Applicability + Implemented Control + Valid Verified Evidence + Passing Control Test.
            </p>
          </div>

          {/* 9 Frameworks Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {compData.frameworks.map((fw: any) => (
              <button
                key={fw.id}
                type="button"
                onClick={() => setSelectedFwCode(fw.code)}
                className={`text-left soc-panel rounded-xl p-4 transition-colors ${selectedFwCode === fw.code ? 'border-cyan-500/70 bg-cyan-500/5' : 'hover:border-slate-700'}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-cyan-400">{fw.code} ({fw.version})</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">{fw.obligation_type.replace('_', ' ')}</span>
                </div>
                <div className="text-sm font-bold text-white mt-1">{fw.name}</div>
                <div className="mt-2 flex items-center justify-between text-xs font-mono">
                  <span className="text-emerald-300">{fw.compliantCount} Compliant</span>
                  <span className="text-amber-300">{fw.partiallyCompliantCount} Partial</span>
                  <span className="text-red-400">{fw.nonCompliantCount} Non-Comp</span>
                </div>
                <div className="mt-2 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div className="h-full bg-cyan-400" style={{ width: `${fw.coveragePct}%` }} />
                </div>
                <div className="text-[11px] font-mono text-slate-400 mt-1">Verified Coverage: <strong className="text-white">{fw.coveragePct}%</strong></div>
              </button>
            ))}
          </div>

          {/* Selected Framework Requirements */}
          {(() => {
            const fw = compData.frameworks.find((f: any) => f.code === selectedFwCode) || compData.frameworks[0];
            return (
              <div className="soc-panel rounded-xl p-4 space-y-3">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-white">{fw.name} — Requirements &amp; Gap Assessment</h2>
                    <p className="text-[11px] text-amber-300/90 mt-0.5">{fw.disclaimer}</p>
                  </div>
                </div>
                <div className="space-y-2">
                  {fw.requirements.map((rq: any) => (
                    <div key={rq.id} className="p-3 rounded-lg bg-slate-900/90 border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono font-bold text-cyan-400">{rq.req_code}</span>
                          <span className="font-bold text-white">{rq.title}</span>
                          <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${
                            rq.complianceStatus === 'COMPLIANT' ? 'bg-emerald-500/20 text-emerald-300' :
                            rq.complianceStatus === 'PARTIALLY_COMPLIANT' ? 'bg-amber-500/20 text-amber-300' :
                            rq.complianceStatus === 'NOT_APPLICABLE' ? 'bg-slate-700 text-slate-300' : 'bg-red-500/20 text-red-300'
                          }`}>{rq.complianceStatus}</span>
                        </div>
                        <p className="text-xs text-slate-300">{rq.requirement_text}</p>
                        <div className="text-[11px] text-slate-400">
                          <strong>Mapped Controls:</strong> {rq.mappedControls.map((c: any) => `${c.controlCode} [${c.effectivenessResult}]`).join(', ') || 'None'} ·
                          <strong> Verified Evidence:</strong> {rq.verifiedEvidenceCount} · <strong>Passed Tests:</strong> {rq.passedTestsCount}
                        </div>
                        <div className="text-[11px] text-amber-300/90">{rq.gapReason}</div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button type="button" onClick={() => setGraphAnchor({ type: 'FRAMEWORK_REQ', id: rq.id })} className="px-2.5 py-1 rounded bg-slate-800 hover:bg-cyan-600 text-[11px] text-cyan-300 hover:text-white inline-flex items-center gap-1">
                          <Network className="w-3 h-3" /> Graph
                        </button>
                        {can('grc:manage') && (
                          <button type="button" onClick={() => toggleApplicability(rq.id, rq.applicability)} className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-300 border border-slate-700">
                            {rq.applicability === 'APPLICABLE' ? 'Mark N/A' : 'Mark Applicable'}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          {can('grc:manage') && (
            <form onSubmit={addMapping} className="soc-panel rounded-xl p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className="md:col-span-4 text-xs font-bold uppercase tracking-wider text-cyan-300">Cross-Map Control to Compliance Requirement ("Test Once, Support Many")</div>
              <select value={mapForm.controlId} onChange={(e) => setMapForm({ ...mapForm, controlId: e.target.value })} className="px-3 py-2 text-xs rounded bg-slate-950 border border-slate-700 text-white">
                {compData.controls.map((c: any) => <option key={c.id} value={c.id}>{c.control_code} — {c.title}</option>)}
              </select>
              <select value={mapForm.targetId} onChange={(e) => setMapForm({ ...mapForm, targetId: e.target.value })} className="px-3 py-2 text-xs rounded bg-slate-950 border border-slate-700 text-white">
                {compData.requirements.map((r: any) => <option key={r.id} value={r.id}>{r.req_code} — {r.title}</option>)}
              </select>
              <input value={mapForm.rationale} onChange={(e) => setMapForm({ ...mapForm, rationale: e.target.value })} placeholder="Mapping rationale" className="px-3 py-2 text-xs rounded bg-slate-950 border border-slate-700 text-white" />
              <button type="submit" className="px-3 py-2 rounded bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white">Add Cross-Mapping</button>
            </form>
          )}
        </>
      )}

      {/* MODE 2: POLICY MANAGEMENT */}
      {mode === 'policies' && polData && (
        <>
          <div className="soc-panel-accent rounded-xl p-5">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-sky-400">
              <BookOpen className="w-4 h-4" /> GRC 05 · Enterprise Policy Management (All 14 Policy Categories)
            </div>
            <h1 className="text-2xl font-bold text-white mt-0.5">Policy Lifecycle, Approvals, Versioning &amp; Employee Acknowledgements</h1>
          </div>

          {can('grc:manage') && (
            <form onSubmit={createPolicy} className="soc-panel rounded-xl p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
              <input value={polForm.title} onChange={(e) => setPolForm({ ...polForm, title: e.target.value })} placeholder="New Policy Title" required className="px-3 py-2 text-xs rounded bg-slate-950 border border-slate-700 text-white" />
              <select value={polForm.category} onChange={(e) => setPolForm({ ...polForm, category: e.target.value })} className="px-3 py-2 text-xs rounded bg-slate-950 border border-slate-700 text-white">
                {['Information Security Policy', 'Access Control Policy', 'Password Policy', 'Acceptable Use Policy', 'Data Classification Policy', 'Incident Response Policy', 'Vulnerability Management Policy', 'Change Management Policy', 'Backup Policy', 'Business Continuity Policy', 'Third-Party Risk Policy', 'Cloud Security Policy', 'Encryption Policy', 'Data Retention Policy'].map((c) => <option key={c}>{c}</option>)}
              </select>
              <input value={polForm.summary} onChange={(e) => setPolForm({ ...polForm, summary: e.target.value })} placeholder="Policy Objective Summary" className="px-3 py-2 text-xs rounded bg-slate-950 border border-slate-700 text-white" />
              <button type="submit" className="px-3 py-2 rounded bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white inline-flex items-center justify-center gap-1">
                <Plus className="w-3.5 h-3.5" /> Create Policy Draft
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {polData.policies.map((p: any) => (
              <div key={p.id} className="soc-panel rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-mono font-bold text-cyan-400">{p.policy_code}</span>
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">v{p.version}</span>
                    <span className={`font-mono text-[10px] px-1.5 py-0.5 rounded font-bold ${
                      p.status === 'PUBLISHED' ? 'bg-emerald-500/20 text-emerald-300' : p.status === 'EXPIRED' ? 'bg-red-500/20 text-red-300' : 'bg-amber-500/20 text-amber-300'
                    }`}>{p.status}</span>
                  </div>
                  <button type="button" onClick={() => setGraphAnchor({ type: 'POLICY', id: p.id })} className="px-2 py-0.5 rounded bg-slate-800 hover:bg-cyan-600 text-[10px] text-cyan-300 hover:text-white inline-flex items-center gap-1">
                    <Network className="w-3 h-3" /> Graph
                  </button>
                </div>
                <div className="text-sm font-bold text-white">{p.title}</div>
                <div className="text-xs text-slate-400">{p.summary}</div>
                <div className="text-[11px] text-slate-400">
                  Category: <strong className="text-slate-200">{p.category}</strong> · Owner: {p.owner_name} · Approver: {p.approver_name} · Review: <span className="font-mono">{p.next_review_date}</span>
                </div>
                <div className="text-[11px] text-slate-400">
                  Linked Controls: {(p.linkedControls || []).map((c: any) => c.control_code).join(', ') || 'None'} · Acknowledgements: <strong className="text-cyan-300">{p.acknowledgementCount}/{p.totalEmployees}</strong>
                </div>
                <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800">
                  <button type="button" onClick={() => ackPolicy(p.id)} disabled={p.userAcknowledged} className="px-2.5 py-1 rounded bg-slate-800 hover:bg-emerald-600 text-[11px] text-emerald-300 hover:text-white disabled:opacity-50 inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> {p.userAcknowledged ? 'Acknowledged' : 'Acknowledge Policy'}
                  </button>
                  {can('grc:approve') && p.status !== 'PUBLISHED' && (
                    <button type="button" onClick={() => transitionPolicy(p.id, 'PUBLISHED', true)} className="px-2.5 py-1 rounded bg-cyan-600 hover:bg-cyan-500 text-[11px] font-semibold text-white">
                      Approve &amp; Publish (Bump Version)
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* MODE 3: CONTROL MANAGEMENT */}
      {mode === 'controls' && ctlData && (
        <>
          <div className="soc-panel-accent rounded-xl p-5">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-400">
              <Shield className="w-4 h-4" /> GRC 06 · Enterprise Control Library &amp; Testing Workbench (All 15 Categories)
            </div>
            <h1 className="text-2xl font-bold text-white mt-0.5">Control Lifecycle, Effectiveness Testing &amp; Automated Failure Remediation</h1>
            <div className="flex flex-wrap gap-1.5 mt-3 text-[10px] font-mono">
              {['DESIGNED', 'APPROVED', 'IMPLEMENTED', 'OPERATING', 'TESTED', 'EFFECTIVE / INEFFECTIVE', 'REMEDIATION'].map((st) => (
                <span key={st} className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-cyan-300">{st}</span>
              ))}
            </div>
          </div>

          {can('grc:manage') && (
            <form onSubmit={createControl} className="soc-panel rounded-xl p-4 grid grid-cols-1 md:grid-cols-5 gap-2">
              <input value={ctlForm.title} onChange={(e) => setCtlForm({ ...ctlForm, title: e.target.value })} placeholder="New Control Title" required className="px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white md:col-span-2" />
              <select value={ctlForm.category} onChange={(e) => setCtlForm({ ...ctlForm, category: e.target.value })} className="px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white">
                {['Access Control', 'Identity Management', 'Asset Management', 'Network Security', 'Encryption', 'Logging and Monitoring', 'Vulnerability Management', 'Change Management', 'Incident Response', 'Backup and Recovery', 'Business Continuity', 'Vendor Management', 'Data Protection', 'Security Awareness', 'Physical Security'].map((c) => <option key={c}>{c}</option>)}
              </select>
              <select value={ctlForm.controlType} onChange={(e) => setCtlForm({ ...ctlForm, controlType: e.target.value })} className="px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white">
                <option value="PREVENTIVE">PREVENTIVE</option>
                <option value="DETECTIVE">DETECTIVE</option>
                <option value="CORRECTIVE">CORRECTIVE</option>
              </select>
              <button type="submit" className="px-3 py-1.5 rounded bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white">Add Control</button>
            </form>
          )}

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
            <div className="xl:col-span-2 soc-panel rounded-xl p-4 space-y-2 max-h-[65vh] overflow-y-auto">
              {ctlData.controls.map((c: any) => (
                <div
                  key={c.id}
                  onClick={() => setSelectedCtl(c)}
                  className={`p-3 rounded-lg border cursor-pointer transition-colors ${selectedCtl?.id === c.id ? 'bg-cyan-500/10 border-cyan-500/60' : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-cyan-400">{c.control_code}</span>
                      <span className="font-bold text-white">{c.title}</span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${
                        c.effectiveness_result === 'EFFECTIVE' ? 'bg-emerald-500/20 text-emerald-300' :
                        c.effectiveness_result === 'PARTIALLY_EFFECTIVE' ? 'bg-amber-500/20 text-amber-300' : 'bg-red-500/20 text-red-300'
                      }`}>{c.effectiveness_result}</span>
                      <button type="button" onClick={(e) => { e.stopPropagation(); setGraphAnchor({ type: 'CONTROL', id: c.id }); }} className="px-2 py-0.5 rounded bg-slate-800 text-[10px] text-cyan-300">Graph</button>
                    </div>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">
                    {c.category} · {c.control_type} · {c.automation_level} · Lifecycle: <strong className="text-slate-200">{c.lifecycle_status}</strong> · Owner: {c.owner_name} · Mappings: {c.mappings?.length || 0}
                  </div>
                </div>
              ))}
            </div>

            {selectedCtl && (
              <div className="soc-panel rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-cyan-400">{selectedCtl.control_code}</span>
                  <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">{selectedCtl.frequency}</span>
                </div>
                <h3 className="text-sm font-bold text-white">{selectedCtl.title}</h3>
                <p className="text-xs text-slate-300">{selectedCtl.description}</p>
                <div className="text-[11px] text-slate-400 space-y-1">
                  <div><strong>Evidence Required:</strong> {selectedCtl.evidence_requirements}</div>
                  <div><strong>Testing Methodology:</strong> {selectedCtl.testing_methodology}</div>
                </div>

                {can('grc:manage') && (
                  <>
                    <div className="flex flex-wrap gap-1 pt-2 border-t border-slate-800">
                      {['DESIGNED', 'APPROVED', 'IMPLEMENTED', 'OPERATING', 'REMEDIATION'].map((st) => (
                        <button key={st} type="button" onClick={() => updateControlLifecycle(selectedCtl.id, st)} className={`px-2 py-0.5 rounded text-[10px] font-mono border ${selectedCtl.lifecycle_status === st ? 'bg-cyan-600 text-white border-cyan-500' : 'bg-slate-900 text-slate-400 border-slate-700'}`}>
                          {st}
                        </button>
                      ))}
                    </div>

                    <form onSubmit={runControlTest} className="pt-3 border-t border-slate-800 space-y-2">
                      <div className="text-[11px] font-mono font-bold text-cyan-300 uppercase">Execute Control Effectiveness Test</div>
                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <label className="text-slate-400">Sample Size<input type="number" min={1} value={testForm.sampleSize} onChange={(e) => setTestForm({ ...testForm, sampleSize: Number(e.target.value) })} className="w-full mt-1 px-2 py-1 rounded bg-slate-950 border border-slate-700 text-white" /></label>
                        <label className="text-slate-400">Exceptions Found<input type="number" min={0} value={testForm.exceptionsFound} onChange={(e) => setTestForm({ ...testForm, exceptionsFound: Number(e.target.value) })} className="w-full mt-1 px-2 py-1 rounded bg-slate-950 border border-slate-700 text-white" /></label>
                      </div>
                      <select value={testForm.result} onChange={(e) => setTestForm({ ...testForm, result: e.target.value })} className="w-full px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white">
                        <option value="EFFECTIVE">EFFECTIVE (Operating as designed)</option>
                        <option value="PARTIALLY_EFFECTIVE">PARTIALLY_EFFECTIVE (Minor gaps)</option>
                        <option value="INEFFECTIVE">INEFFECTIVE (Auto-opens Remediation Issue)</option>
                      </select>
                      <input value={testForm.testNotes} onChange={(e) => setTestForm({ ...testForm, testNotes: e.target.value })} placeholder="Testing observations & sample results" className="w-full px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white" />
                      <button type="submit" className="w-full py-2 rounded bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5">
                        <Play className="w-3.5 h-3.5" /> Record Control Test Result
                      </button>
                    </form>
                  </>
                )}

                <div className="pt-2 border-t border-slate-800 space-y-1.5">
                  <div className="text-[10px] font-mono uppercase text-slate-400">Recent Control Tests ({selectedCtl.tests?.length || 0})</div>
                  {(selectedCtl.tests || []).slice(0, 3).map((t: any) => (
                    <div key={t.id} className="text-[11px] bg-slate-950/70 border border-slate-800 rounded p-2">
                      <div className="flex justify-between font-mono text-[10px]"><span className="text-cyan-300">{t.result}</span><span className="text-slate-500">Sample {t.sample_size} · Exc {t.exceptions_found}</span></div>
                      <div className="text-slate-300 mt-0.5">{t.test_notes}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* MODE 4: FRAMEWORK LIBRARY & CROSSWALK */}
      {mode === 'frameworks' && fwLib && (
        <>
          <div className="soc-panel-accent rounded-xl p-5">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-violet-400">
              <Layers className="w-4 h-4" /> GRC 17 · GRC Framework Learning Library &amp; Multi-Framework Crosswalk
            </div>
            <h1 className="text-2xl font-bold text-white mt-0.5">9 Enterprise Frameworks — Structure, Evidence, Assessment &amp; Interview Guide</h1>
            <p className="text-[11px] text-amber-300 mt-1">{fwLib.disclaimer}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            {fwLib.guides.map((g: any) => (
              <button
                key={g.code}
                type="button"
                onClick={() => setSelectedFwCode(g.code)}
                className={`px-3 py-1.5 rounded-md text-xs font-mono border ${selectedFwCode === g.code ? 'bg-violet-600 text-white border-violet-500' : 'bg-slate-900 text-slate-300 border-slate-700'}`}
              >
                {g.code}
              </button>
            ))}
          </div>

          {(() => {
            const g = fwLib.guides.find((x: any) => x.code === selectedFwCode) || fwLib.guides[0];
            return (
              <div className="soc-panel rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold text-white">{g.name}</h2>
                    <span className="text-xs font-mono text-cyan-400">{g.obligationType}</span>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-3 rounded-lg bg-slate-900/80 border border-slate-800 space-y-1.5">
                    <div className="font-bold text-cyan-300 uppercase text-[10px]">Purpose &amp; Applicability</div>
                    <p className="text-slate-300">{g.purpose}</p>
                    <p className="text-slate-400">{g.applicability}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-900/80 border border-slate-800 space-y-1.5">
                    <div className="font-bold text-cyan-300 uppercase text-[10px]">Architecture &amp; Assessment Methodology</div>
                    <p className="text-slate-300">{g.structure}</p>
                    <p className="text-slate-400"><strong>Assessment:</strong> {g.assessmentMethodology}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-900/80 border border-slate-800 space-y-1">
                    <div className="font-bold text-emerald-300 uppercase text-[10px]">Control Examples &amp; Implementation Steps</div>
                    <ul className="list-disc pl-4 text-slate-300 space-y-0.5">
                      {g.controlExamples.map((c: string, i: number) => <li key={i}>{c}</li>)}
                    </ul>
                    <div className="pt-1 text-slate-400"><strong>Implementation:</strong> {g.implementationSteps.join(' → ')}</div>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-900/80 border border-slate-800 space-y-1">
                    <div className="font-bold text-amber-300 uppercase text-[10px]">Evidence, Meridian Scenario &amp; Interview Prep</div>
                    <div className="text-slate-300"><strong>Evidence:</strong> {g.evidenceExamples.join(' · ')}</div>
                    <div className="text-cyan-200"><strong>Meridian FinTech Scenario:</strong> {g.practicalScenario}</div>
                    <div className="text-slate-400"><strong>Interview Questions:</strong> {g.interviewQuestions.join(' | ')}</div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Multi-Framework Crosswalk Explorer */}
          <div className="soc-panel rounded-xl p-4 overflow-x-auto">
            <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-300 mb-3">Live Compliance Framework Crosswalk Matrix (One Control → Multiple Standards)</h2>
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-[10px] uppercase text-slate-500 border-b border-slate-800">
                  <th className="py-2 pr-3">Control</th>
                  <th className="py-2 pr-3">Effectiveness</th>
                  <th className="py-2">Cross-Mapped Framework Requirements &amp; Live Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {fwLib.crosswalk.map((cw: any) => (
                  <tr key={cw.controlId}>
                    <td className="py-2.5 pr-3">
                      <span className="font-mono font-bold text-cyan-400">{cw.controlCode}</span>
                      <div className="text-white font-medium">{cw.title}</div>
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-[11px] text-slate-300">{cw.effectivenessResult}</td>
                    <td className="py-2.5 flex flex-wrap gap-1.5">
                      {cw.mappedRequirements.map((mr: any) => (
                        <span key={mr.requirementId} className={`px-2 py-0.5 rounded font-mono text-[10px] border ${
                          mr.complianceStatus === 'COMPLIANT' ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300' :
                          mr.complianceStatus === 'PARTIALLY_COMPLIANT' ? 'bg-amber-500/15 border-amber-500/35 text-amber-300' :
                          'bg-red-500/15 border-red-500/35 text-red-300'
                        }`}>
                          {mr.frameworkCode} {mr.reqCode} ({mr.complianceStatus})
                        </span>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {graphAnchor && (
        <GrcRelationshipDrawer entityType={graphAnchor.type} entityId={graphAnchor.id} onClose={() => setGraphAnchor(null)} />
      )}
    </div>
  );
};
