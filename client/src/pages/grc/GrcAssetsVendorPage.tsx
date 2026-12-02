import React, { useEffect, useState, useCallback } from 'react';
import { Server, Building2, ClipboardCheck, Network, Plus, Zap } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { EChartBox } from '../../components/EChartBox';
import { GrcRelationshipDrawer } from '../../components/GrcRelationshipDrawer';

interface Props {
  mode: 'assets' | 'vendors' | 'assessments';
}

export const GrcAssetsVendorPage: React.FC<Props> = ({ mode }) => {
  const { can, refreshTopbar } = useAuth();
  const [assetData, setAssetData] = useState<any>(null);
  const [vendorData, setVendorData] = useState<any>(null);
  const [selectedVendor, setSelectedVendor] = useState<any>(null);
  const [graphAnchor, setGraphAnchor] = useState<{ type: string; id: string } | null>(null);
  const [msg, setMsg] = useState('');

  const [newVendor, setNewVendor] = useState({ name: '', serviceProvided: '', businessOwner: 'Catherine Brooks', criticality: 'HIGH', dataClassification: 'CONFIDENTIAL' });
  const [qState, setQState] = useState({
    inherentScore: 18,
    soc2Reviewed: true,
    isoReviewed: true,
    pentestReviewed: true,
    bcpReviewed: false,
    findingsSummary: '',
  });

  const load = useCallback(async () => {
    if (mode === 'assets') {
      setAssetData(await apiFetch('/grc/assets'));
    } else {
      const res = await apiFetch('/grc/vendors');
      setVendorData(res);
      if (!selectedVendor && res.vendors?.[0]) {
        setSelectedVendor(res.vendors[0]);
        setQState((prev) => ({ ...prev, inherentScore: Number(res.vendors[0].inherent_risk_score || 16) }));
      }
    }
  }, [mode, selectedVendor]);

  useEffect(() => {
    load();
  }, [load]);

  const addVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch('/grc/vendors', { method: 'POST', body: JSON.stringify(newVendor) });
    setNewVendor({ name: '', serviceProvided: '', businessOwner: 'Catherine Brooks', criticality: 'HIGH', dataClassification: 'CONFIDENTIAL' });
    setMsg(`Onboarded vendor ${res.vendorCode} into Third-Party Risk Register.`);
    load();
  };

  const submitVendorAssessment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVendor) return;
    const res = await apiFetch(`/grc/vendors/${selectedVendor.id}/assess`, { method: 'POST', body: JSON.stringify(qState) });
    setMsg(
      `Assessed ${selectedVendor.name}: Assurance ${res.assurancePct}% -> Residual Risk ${res.residual}/25 (${res.approvalStatus})${
        res.issueCode ? ` · Auto-opened Remediation Issue ${res.issueCode}` : ''
      }`
    );
    await load();
    await refreshTopbar();
  };

  const triggerNetskopeVendorSync = async (eventId: string) => {
    const res = await apiFetch('/grc/integrations/soc-vendor', { method: 'POST', body: JSON.stringify({ netskopeEventId: eventId }) });
    setMsg(`SOC Netskope-to-GRC Workflow Executed: ${res.vendor.name} escalated to ${res.vendor.approvalStatus} (Issue ${res.createdIssue.code}).`);
    await load();
    await refreshTopbar();
  };

  return (
    <div className="space-y-5">
      {msg && <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-300">{msg}</div>}

      {/* MODE 1: ASSET & BUSINESS CONTEXT (Shared SOC CMDB) */}
      {mode === 'assets' && assetData && (
        <>
          <div className="soc-panel-accent rounded-xl p-5">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-indigo-400">
              <Server className="w-4 h-4" /> GRC 08 · Asset &amp; Business Context (Shared SOC CMDB — Zero Duplication)
            </div>
            <h1 className="text-2xl font-bold text-white mt-0.5">Asset-to-Risk-to-Control Explorer &amp; CIA Business Classification</h1>
            <p className="text-xs text-slate-400 mt-1">
              Directly extends the existing SOC LEAD OS asset records with business ownership, CIA ratings, RTO/RPO, vendor dependencies, and regulatory scope.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {assetData.assets.map((a: any) => {
              const regs = JSON.parse(a.context?.regulatory_applicability_json || '[]');
              return (
                <div key={a.id} className="soc-panel rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-cyan-400">{a.asset_type}</span>
                      <span className="font-bold text-white">{a.name}</span>
                    </div>
                    <button type="button" onClick={() => setGraphAnchor({ type: 'ASSET', id: a.id })} className="px-2 py-0.5 rounded bg-slate-800 hover:bg-cyan-600 text-[10px] text-cyan-300 hover:text-white inline-flex items-center gap-1">
                      <Network className="w-3 h-3" /> Graph
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 text-[11px] text-slate-300">
                    <div><span className="text-slate-500">Business Owner:</span> {a.context?.business_owner || a.owner_name}</div>
                    <div><span className="text-slate-500">Technical Owner:</span> {a.context?.technical_owner || a.owner_name}</div>
                    <div><span className="text-slate-500">Process:</span> {a.businessProcess?.code || 'BP-01'} ({a.businessProcess?.name || 'Core'})</div>
                    <div><span className="text-slate-500">Data Class:</span> <strong className="text-amber-300">{a.context?.data_classification || 'CONFIDENTIAL'}</strong></div>
                    <div><span className="text-slate-500">CIA Rating:</span> C:{a.context?.confidentiality_rating ?? 4} / I:{a.context?.integrity_rating ?? 4} / A:{a.context?.availability_rating ?? 4}</div>
                    <div><span className="text-slate-500">Recovery:</span> RTO {a.context?.rto_hours ?? 4}h / RPO {a.context?.rpo_hours ?? 1}h</div>
                    <div><span className="text-slate-500">Geo:</span> {a.context?.geographic_location || a.region}</div>
                    <div><span className="text-slate-500">Vendor Dep:</span> {a.vendor?.name || 'Internal'}</div>
                  </div>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {regs.map((r: string) => <span key={r} className="px-1.5 py-0.5 rounded bg-indigo-500/15 border border-indigo-500/30 text-[10px] font-mono text-indigo-300">{r}</span>)}
                  </div>
                  <div className="pt-2 border-t border-slate-800 text-[11px] flex flex-wrap gap-2">
                    <span className="text-red-300"><strong>Risks ({a.linkedRisks.length}):</strong> {a.linkedRisks.map((r: any) => `${r.risk_code} (${r.residualScore})`).join(', ') || 'None'}</span>
                    <span className="text-emerald-300"><strong>Controls ({a.linkedControls.length}):</strong> {a.linkedControls.map((c: any) => c.control_code).join(', ') || 'None'}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* MODE 2: VENDOR RISK MANAGEMENT */}
      {mode === 'vendors' && vendorData && (
        <>
          <div className="soc-panel-accent rounded-xl p-5">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-purple-400">
              <Building2 className="w-4 h-4" /> GRC 09 · Third-Party &amp; Vendor Risk Management (TPRM)
            </div>
            <h1 className="text-2xl font-bold text-white mt-0.5">Vendor Portfolio, Subprocessor Exposure, Certifications &amp; Netskope Shadow IT Sync</h1>
          </div>

          {/* Vendor Risk Map ECharts */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <div className="soc-panel rounded-xl p-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-300 mb-2">Vendor Risk Map (Inherent vs. Residual Risk Score)</h2>
              <EChartBox
                height={240}
                option={{
                  backgroundColor: 'transparent',
                  tooltip: { trigger: 'item', formatter: (p: any) => `<b>${p.data[2]}</b><br/>Inherent: ${p.data[0]}/25<br/>Residual: ${p.data[1]}/25` },
                  grid: { left: 44, right: 20, top: 20, bottom: 38 },
                  xAxis: { name: 'Inherent Risk', nameLocation: 'middle', nameGap: 22, min: 0, max: 25, axisLabel: { color: '#94a3b8' }, splitLine: { lineStyle: { color: '#1e293b' } } },
                  yAxis: { name: 'Residual Risk', min: 0, max: 25, axisLabel: { color: '#94a3b8' }, splitLine: { lineStyle: { color: '#1e293b' } } },
                  series: [{
                    type: 'scatter',
                    symbolSize: 18,
                    data: vendorData.vendors.map((v: any) => ({
                      value: [Number(v.inherent_risk_score), Number(v.residual_risk_score), v.name],
                      itemStyle: { color: Number(v.residual_risk_score) >= 14 ? '#ef4444' : Number(v.residual_risk_score) >= 10 ? '#f59e0b' : '#10b981' },
                    })),
                  }],
                }}
              />
            </div>

            <div className="soc-panel rounded-xl p-4 space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                <Zap className="w-4 h-4" /> Live SOC Netskope SaaS/DLP → GRC Vendor Incident Integration
              </h2>
              <p className="text-xs text-slate-400">Trigger an emergency Vendor Risk Assessment &amp; Remediation directly from live Netskope SSE/CASB events:</p>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {(vendorData.netskopeEvents || []).slice(0, 4).map((ev: any) => (
                  <div key={ev.id} className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="font-mono text-amber-300 font-bold">{ev.event_code} · {ev.app_name}</div>
                      <div className="text-[11px] text-slate-400 truncate">{ev.user_email} · {ev.object_name}</div>
                    </div>
                    {can('grc:manage') && (
                      <button type="button" onClick={() => triggerNetskopeVendorSync(ev.id)} className="px-2.5 py-1 rounded bg-purple-600 hover:bg-purple-500 text-[11px] font-semibold text-white shrink-0">
                        Sync to TPRM
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {can('grc:manage') && (
            <form onSubmit={addVendor} className="soc-panel rounded-xl p-4 grid grid-cols-1 md:grid-cols-5 gap-2">
              <input value={newVendor.name} onChange={(e) => setNewVendor({ ...newVendor, name: e.target.value })} placeholder="New Vendor Name" required className="px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white" />
              <input value={newVendor.serviceProvided} onChange={(e) => setNewVendor({ ...newVendor, serviceProvided: e.target.value })} placeholder="Service Provided" required className="px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white md:col-span-2" />
              <select value={newVendor.criticality} onChange={(e) => setNewVendor({ ...newVendor, criticality: e.target.value })} className="px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white">
                <option value="CRITICAL">CRITICAL</option>
                <option value="HIGH">HIGH</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="LOW">LOW</option>
              </select>
              <button type="submit" className="px-3 py-1.5 rounded bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white inline-flex items-center justify-center gap-1">
                <Plus className="w-3.5 h-3.5" /> Add Vendor
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {vendorData.vendors.map((v: any) => {
              const certs = JSON.parse(v.certifications_json || '[]');
              const subs = JSON.parse(v.subprocessors_json || '[]');
              return (
                <div key={v.id} className="soc-panel rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-purple-300">{v.vendor_code}</span>
                      <span className="font-bold text-white">{v.name}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${
                        v.approval_status === 'APPROVED' ? 'bg-emerald-500/20 text-emerald-300' : v.approval_status === 'RESTRICTED' ? 'bg-red-500/20 text-red-300' : 'bg-amber-500/20 text-amber-300'
                      }`}>{v.approval_status}</span>
                      <button type="button" onClick={() => setGraphAnchor({ type: 'VENDOR', id: v.id })} className="px-2 py-0.5 rounded bg-slate-800 text-[10px] text-cyan-300">Graph</button>
                    </div>
                  </div>
                  <div className="text-xs text-slate-300">{v.service_provided}</div>
                  <div className="text-[11px] text-slate-400">
                    Criticality: <strong className="text-white">{v.criticality}</strong> · Data: {v.data_classification} · Inherent {v.inherent_risk_score} → Residual <strong className={Number(v.residual_risk_score) > 10 ? 'text-red-400' : 'text-emerald-300'}>{v.residual_risk_score}/25</strong>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Certs: {certs.join(', ') || 'None'} · Cert Expiry: <span className="font-mono text-amber-300">{v.cert_expiry_date}</span> · Subprocessors: {subs.join(', ')}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* MODE 3: THIRD-PARTY RISK ASSESSMENT QUESTIONNAIRE */}
      {mode === 'assessments' && vendorData && (
        <>
          <div className="soc-panel-accent rounded-xl p-5">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-purple-400">
              <ClipboardCheck className="w-4 h-4" /> GRC 10 · Third-Party Risk Assessment &amp; Due Diligence Questionnaire
            </div>
            <h1 className="text-2xl font-bold text-white mt-0.5">Weighted Security Questionnaire, SOC 2 / ISO / Pentest / BCP Review &amp; Residual Scoring</h1>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <form onSubmit={submitVendorAssessment} className="soc-panel rounded-xl p-4 space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-300">Execute Vendor Due Diligence Assessment</h2>
              <select
                value={selectedVendor?.id || ''}
                onChange={(e) => {
                  const found = vendorData.vendors.find((v: any) => v.id === e.target.value);
                  setSelectedVendor(found);
                  if (found) setQState((prev) => ({ ...prev, inherentScore: Number(found.inherent_risk_score || 16) }));
                }}
                className="w-full px-3 py-2 text-xs rounded bg-slate-950 border border-slate-700 text-white"
              >
                {vendorData.vendors.map((v: any) => <option key={v.id} value={v.id}>{v.vendor_code} — {v.name} ({v.criticality})</option>)}
              </select>

              <div>
                <label className="text-xs text-slate-400">Inherent Vendor Risk Score (1–25): <strong className="text-white">{qState.inherentScore}</strong></label>
                <input type="range" min={4} max={25} value={qState.inherentScore} onChange={(e) => setQState({ ...qState, inherentScore: Number(e.target.value) })} className="w-full mt-1" />
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                {[
                  ['soc2Reviewed', 'Valid SOC 2 Type II Reviewed (25%)'],
                  ['isoReviewed', 'Valid ISO 27001 Certificate (15%)'],
                  ['pentestReviewed', 'Annual Pentest Report Verified (20%)'],
                  ['bcpReviewed', 'Tested BCP/DR & Subprocessors (15%)'],
                ].map(([key, label]) => (
                  <label key={key} className="flex items-center gap-2 p-2.5 rounded bg-slate-900 border border-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={(qState as any)[key]}
                      onChange={(e) => setQState({ ...qState, [key]: e.target.checked })}
                    />
                    <span className="text-slate-200">{label}</span>
                  </label>
                ))}
              </div>

              <textarea
                value={qState.findingsSummary}
                onChange={(e) => setQState({ ...qState, findingsSummary: e.target.value })}
                rows={3}
                placeholder="Document SOC 2 CUECs, exceptions, contractual DPA gaps, or remediation actions..."
                className="w-full px-3 py-2 text-xs rounded bg-slate-950 border border-slate-700 text-white"
              />

              {can('grc:manage') && (
                <button type="submit" className="w-full py-2 rounded bg-purple-600 hover:bg-purple-500 text-xs font-semibold text-white">
                  Calculate Residual Risk &amp; Save Assessment
                </button>
              )}
            </form>

            <div className="soc-panel rounded-xl p-4 space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-300">Assessment History — {selectedVendor?.name}</h2>
              {(selectedVendor?.assessments || []).length === 0 ? (
                <div className="text-xs text-slate-500">No assessments recorded yet for this vendor. Run the questionnaire on the left.</div>
              ) : (
                selectedVendor.assessments.map((a: any) => (
                  <div key={a.id} className="p-3 rounded-lg bg-slate-900/90 border border-slate-800 space-y-1 text-xs">
                    <div className="flex justify-between font-mono text-[11px]">
                      <span className="text-cyan-300">Assessor: {a.assessor_name}</span>
                      <span className="text-amber-300">Inherent {a.inherent_score} → Residual {a.residual_score}/25</span>
                    </div>
                    <div className="text-slate-300">{a.findings_summary}</div>
                    <div className="text-[10px] text-slate-500 font-mono">
                      SOC2: {a.soc2_reviewed ? 'YES' : 'NO'} · ISO: {a.iso_reviewed ? 'YES' : 'NO'} · Pentest: {a.pentest_reviewed ? 'YES' : 'NO'} · BCP: {a.bcp_reviewed ? 'YES' : 'NO'} · {a.assessed_at.slice(0, 10)}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}

      {graphAnchor && (
        <GrcRelationshipDrawer entityType={graphAnchor.type} entityId={graphAnchor.id} onClose={() => setGraphAnchor(null)} />
      )}
    </div>
  );
};
