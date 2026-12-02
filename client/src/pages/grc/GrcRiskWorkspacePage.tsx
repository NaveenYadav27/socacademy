import React, { useEffect, useState, useCallback } from 'react';
import { AlertTriangle, Network, Plus, Calculator, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { GrcRelationshipDrawer } from '../../components/GrcRelationshipDrawer';

interface Props {
  mode: 'engine' | 'register';
}

export const GrcRiskWorkspacePage: React.FC<Props> = ({ mode }) => {
  const { can, refreshTopbar } = useAuth();
  const [data, setData] = useState<any>(null);
  const [selectedRisk, setSelectedRisk] = useState<any>(null);
  const [graphRiskId, setGraphRiskId] = useState<string | null>(null);
  const [filter, setFilter] = useState('ALL');
  const [msg, setMsg] = useState('');

  // Interactive 5x5 Assessment Engine Form
  const [form, setForm] = useState({
    title: '',
    businessProcessId: 'proc-portal',
    category: 'Identity & Access',
    owner: 'Devon Brooks',
    cause: 'Excessive IAM permissions on production cloud role',
    riskEvent: 'Compromised administrator account accesses customer database',
    businessConsequence: 'Confidentiality breach, GDPR regulatory exposure, and financial loss',
    likelihood: 4,
    impact: 5,
    controlEffectivenessPct: 45,
    treatmentStrategy: 'MITIGATE',
    treatmentPlan: 'Enforce least-privilege IAM, GitHub OIDC, MFA, and quarterly access reviews.',
    assetIds: ['ast-aws-iam', 'ast-app-portal'],
    threatIds: ['thr-1'],
    controlIds: ['ctl-01', 'ctl-02'],
  });

  // Live reassessment state for selected risk
  const [reLik, setReLik] = useState(4);
  const [reImp, setReImp] = useState(4);
  const [reEff, setReEff] = useState(50);
  const [reStrat, setReStrat] = useState('MITIGATE');

  const load = useCallback(async () => {
    const res = await apiFetch('/grc/risks');
    setData(res);
    if (!selectedRisk && res.risks?.[0]) {
      const r = res.risks[0];
      setSelectedRisk(r);
      setReLik(Number(r.details?.likelihood_score || 4));
      setReImp(Number(r.details?.impact_score || 4));
      setReEff(Number(r.details?.control_effectiveness_pct || 45));
      setReStrat(r.details?.treatment_strategy || 'MITIGATE');
    }
  }, [selectedRisk]);

  useEffect(() => {
    load();
  }, [load]);

  const previewInherent = form.likelihood * form.impact;
  const previewResidual = Math.max(1, Math.round(previewInherent * (1 - (form.controlEffectivenessPct / 100) * 0.72)));

  const createRisk = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch('/grc/risks', { method: 'POST', body: JSON.stringify(form) });
    setMsg(`Created Enterprise Risk ${res.riskCode} (Inherent ${res.calculation.inherentScore} -> Residual ${res.calculation.residualScore}).`);
    setForm({ ...form, title: '' });
    await load();
    await refreshTopbar();
  };

  const reassessRisk = async () => {
    if (!selectedRisk) return;
    const res = await apiFetch(`/grc/risks/${selectedRisk.id}/assess`, {
      method: 'POST',
      body: JSON.stringify({ likelihood: reLik, impact: reImp, controlEffectivenessPct: reEff, treatmentStrategy: reStrat }),
    });
    setMsg(`Reassessed ${selectedRisk.risk_code}: Inherent ${res.calculation.inherentScore} -> Residual ${res.calculation.residualScore} (${res.calculation.residualBand}).`);
    await load();
    await refreshTopbar();
  };

  const approveRisk = async (riskId: string) => {
    await apiFetch(`/grc/risks/${riskId}/approve`, { method: 'PATCH', body: JSON.stringify({ approvalStatus: 'APPROVED' }) });
    setMsg('Management approval recorded for risk record.');
    await load();
  };

  if (!data) return <div className="p-8 text-sm text-slate-400">Loading Enterprise Risk Management...</div>;

  const risks = data.risks.filter((r: any) =>
    filter === 'ALL' ? true : filter === 'OUTSIDE_APPETITE' ? r.outsideAppetite : r.severity === filter
  );

  return (
    <div className="space-y-5">
      <div className="soc-panel-accent rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-red-400">
            <AlertTriangle className="w-4 h-4" />
            {mode === 'engine' ? 'GRC 03 · Enterprise Risk Assessment Engine (5×5 Matrix)' : 'GRC 07 · Interconnected Enterprise Risk Register'}
          </div>
          <h1 className="text-2xl font-bold text-white mt-0.5">
            {mode === 'engine' ? 'Interactive Risk Scoring, Inherent vs. Residual & Treatment Engine' : 'Enterprise Risk Register — Click Any Risk for 16-Stage Graph'}
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Risk Appetite: &le; {data.organization?.risk_appetite_max ?? 10} · Risk Tolerance: &le; {data.organization?.risk_tolerance_max ?? 14} · Risk Capacity: &le; {data.organization?.risk_capacity_max ?? 20}.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {['ALL', 'OUTSIDE_APPETITE', 'CRITICAL', 'HIGH', 'MEDIUM'].map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-2.5 py-1 rounded text-[11px] font-mono border ${filter === f ? 'bg-cyan-600 text-white border-cyan-500' : 'bg-slate-900 text-slate-300 border-slate-700'}`}
            >
              {f.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Risk Lifecycle Strip */}
      <div className="soc-panel rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
        {['1. Identify (Asset+Threat+Vuln)', '2. Analyze (5×5 L×I)', '3. Evaluate vs. Appetite', '4. Treat (Mitigate/Accept/Transfer/Avoid)', '5. Monitor KRIs & SOC Signals', '6. Report to Board'].map((step, i) => (
          <span key={i} className="px-2.5 py-1 rounded bg-slate-900 border border-slate-700 text-cyan-300">{step}</span>
        ))}
      </div>

      {msg && <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-300">{msg}</div>}

      {mode === 'engine' && can('grc:manage') && (
        <form onSubmit={createRisk} className="soc-panel rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
              <Calculator className="w-4 h-4" /> Build New Structured Risk Assessment (Before &amp; After Controls)
            </h2>
            <div className="flex items-center gap-3 text-xs font-mono">
              <span className="text-red-300">Inherent: <strong>{previewInherent}/25</strong></span>
              <span className="text-slate-500">→</span>
              <span className={previewResidual > 10 ? 'text-amber-300' : 'text-emerald-300'}>
                Residual: <strong>{previewResidual}/25</strong> ({previewResidual > 10 ? 'OUTSIDE APPETITE' : 'WITHIN APPETITE'})
              </span>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Risk Title (e.g., Unauthorized access to customer portal DB)" required className="px-3 py-2 text-xs rounded bg-slate-950 border border-slate-700 text-white md:col-span-2" />
            <input value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })} placeholder="Accountable Risk Owner" required className="px-3 py-2 text-xs rounded bg-slate-950 border border-slate-700 text-white" />
            <select value={form.businessProcessId} onChange={(e) => setForm({ ...form, businessProcessId: e.target.value })} className="px-3 py-2 text-xs rounded bg-slate-950 border border-slate-700 text-white">
              {data.processes.map((p: any) => <option key={p.id} value={p.id}>{p.code} — {p.name}</option>)}
            </select>
            <input value={form.cause} onChange={(e) => setForm({ ...form, cause: e.target.value })} placeholder="Risk Cause (Vulnerability/Gap)" className="px-3 py-2 text-xs rounded bg-slate-950 border border-slate-700 text-white" />
            <input value={form.riskEvent} onChange={(e) => setForm({ ...form, riskEvent: e.target.value })} placeholder="Risk Event (Threat Action)" className="px-3 py-2 text-xs rounded bg-slate-950 border border-slate-700 text-white" />
            <input value={form.businessConsequence} onChange={(e) => setForm({ ...form, businessConsequence: e.target.value })} placeholder="Business Consequence" className="px-3 py-2 text-xs rounded bg-slate-950 border border-slate-700 text-white md:col-span-2" />
            <select value={form.treatmentStrategy} onChange={(e) => setForm({ ...form, treatmentStrategy: e.target.value })} className="px-3 py-2 text-xs rounded bg-slate-950 border border-slate-700 text-white">
              <option value="MITIGATE">Treatment: MITIGATE</option>
              <option value="ACCEPT">Treatment: ACCEPT</option>
              <option value="TRANSFER">Treatment: TRANSFER</option>
              <option value="AVOID">Treatment: AVOID</option>
            </select>
            <div>
              <label className="text-[10px] text-slate-400">Likelihood (1–5): {form.likelihood}</label>
              <input type="range" min={1} max={5} value={form.likelihood} onChange={(e) => setForm({ ...form, likelihood: Number(e.target.value) })} className="w-full" />
            </div>
            <div>
              <label className="text-[10px] text-slate-400">Impact (1–5): {form.impact}</label>
              <input type="range" min={1} max={5} value={form.impact} onChange={(e) => setForm({ ...form, impact: Number(e.target.value) })} className="w-full" />
            </div>
            <div>
              <label className="text-[10px] text-slate-400">Existing Control Effectiveness: {form.controlEffectivenessPct}%</label>
              <input type="range" min={0} max={90} step={5} value={form.controlEffectivenessPct} onChange={(e) => setForm({ ...form, controlEffectivenessPct: Number(e.target.value) })} className="w-full" />
            </div>
          </div>
          <div className="flex justify-end">
            <button type="submit" className="px-4 py-2 rounded bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white inline-flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5" /> Save Risk into Enterprise Register
            </button>
          </div>
        </form>
      )}

      {/* Enterprise Risk Register Table + Detail Reassessment Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2 soc-panel rounded-xl p-4 overflow-x-auto">
          <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-300 mb-3">Live Enterprise Risk Register ({risks.length} risks)</h2>
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-[10px] uppercase tracking-wider text-slate-500 border-b border-slate-800">
                <th className="py-2 pr-2">Code &amp; Risk</th>
                <th className="py-2 pr-2">Process</th>
                <th className="py-2 pr-2">Inherent</th>
                <th className="py-2 pr-2">Residual</th>
                <th className="py-2 pr-2">Owner &amp; Treatment</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {risks.map((r: any) => (
                <tr
                  key={r.id}
                  onClick={() => {
                    setSelectedRisk(r);
                    setReLik(Number(r.details?.likelihood_score || 4));
                    setReImp(Number(r.details?.impact_score || 4));
                    setReEff(Number(r.details?.control_effectiveness_pct || 45));
                    setReStrat(r.details?.treatment_strategy || 'MITIGATE');
                  }}
                  className={`cursor-pointer hover:bg-slate-800/40 ${selectedRisk?.id === r.id ? 'bg-cyan-500/10' : ''}`}
                >
                  <td className="py-2.5 pr-2">
                    <div className="font-mono text-cyan-400 font-bold">{r.risk_code}</div>
                    <div className="text-white font-medium">{r.title}</div>
                  </td>
                  <td className="py-2.5 pr-2 text-slate-400">{r.businessProcess?.code || 'BP-01'}</td>
                  <td className="py-2.5 pr-2 font-mono text-red-300 font-bold">{r.details?.inherent_score ?? 12}/25</td>
                  <td className="py-2.5 pr-2">
                    <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${r.outsideAppetite ? 'bg-red-500/20 text-red-300' : 'bg-emerald-500/15 text-emerald-300'}`}>
                      {r.details?.residual_score ?? 8}/25
                    </span>
                  </td>
                  <td className="py-2.5 pr-2">
                    <div className="text-slate-200">{r.owner}</div>
                    <div className="text-[10px] font-mono text-slate-400">{r.details?.treatment_strategy || 'MITIGATE'} · {r.status}</div>
                  </td>
                  <td className="py-2.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setGraphRiskId(r.id);
                      }}
                      className="px-2 py-1 rounded bg-slate-800 hover:bg-cyan-600 text-[10px] font-mono text-cyan-300 hover:text-white inline-flex items-center gap-1"
                    >
                      <Network className="w-3 h-3" /> Graph
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Selected Risk Inspector & Live Reassessment */}
        {selectedRisk && (
          <div className="soc-panel rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-cyan-400">{selectedRisk.risk_code}</span>
              <button
                type="button"
                onClick={() => setGraphRiskId(selectedRisk.id)}
                className="px-2.5 py-1 rounded bg-cyan-600 hover:bg-cyan-500 text-[11px] font-semibold text-white inline-flex items-center gap-1"
              >
                <Network className="w-3.5 h-3.5" /> Open Full Graph
              </button>
            </div>
            <h3 className="text-sm font-bold text-white">{selectedRisk.title}</h3>
            <div className="text-xs text-slate-300 space-y-1.5">
              <div><strong className="text-slate-400">Cause:</strong> {selectedRisk.details?.risk_cause}</div>
              <div><strong className="text-slate-400">Event:</strong> {selectedRisk.details?.risk_event}</div>
              <div><strong className="text-slate-400">Business Consequence:</strong> {selectedRisk.details?.business_consequence}</div>
              <div><strong className="text-slate-400">Treatment Plan:</strong> {selectedRisk.mitigation_plan}</div>
              <div><strong className="text-slate-400">Linked Controls ({selectedRisk.linkedControls?.length || 0}):</strong> {(selectedRisk.linkedControls || []).map((c: any) => `${c.control_code} (${c.effectiveness_result})`).join(', ') || 'None'}</div>
            </div>

            {can('grc:manage') && (
              <div className="pt-3 border-t border-slate-800 space-y-2">
                <div className="text-[11px] font-mono uppercase text-cyan-300 font-bold">Live Risk Re-Assessment</div>
                <div className="grid grid-cols-3 gap-2 text-[11px]">
                  <label className="text-slate-400">L (1-5)<input type="number" min={1} max={5} value={reLik} onChange={(e) => setReLik(Number(e.target.value))} className="w-full mt-1 px-2 py-1 rounded bg-slate-950 border border-slate-700 text-white" /></label>
                  <label className="text-slate-400">I (1-5)<input type="number" min={1} max={5} value={reImp} onChange={(e) => setReImp(Number(e.target.value))} className="w-full mt-1 px-2 py-1 rounded bg-slate-950 border border-slate-700 text-white" /></label>
                  <label className="text-slate-400">Ctrl Eff %<input type="number" min={0} max={90} value={reEff} onChange={(e) => setReEff(Number(e.target.value))} className="w-full mt-1 px-2 py-1 rounded bg-slate-950 border border-slate-700 text-white" /></label>
                </div>
                <select value={reStrat} onChange={(e) => setReStrat(e.target.value)} className="w-full px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white">
                  <option value="MITIGATE">MITIGATE</option>
                  <option value="ACCEPT">ACCEPT</option>
                  <option value="TRANSFER">TRANSFER</option>
                  <option value="AVOID">AVOID</option>
                </select>
                <div className="flex gap-2">
                  <button type="button" onClick={reassessRisk} className="flex-1 py-1.5 rounded bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white">Recalculate &amp; Save</button>
                  {can('grc:approve') && (
                    <button type="button" onClick={() => approveRisk(selectedRisk.id)} className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {graphRiskId && (
        <GrcRelationshipDrawer entityType="RISK" entityId={graphRiskId} onClose={() => setGraphRiskId(null)} />
      )}
    </div>
  );
};
