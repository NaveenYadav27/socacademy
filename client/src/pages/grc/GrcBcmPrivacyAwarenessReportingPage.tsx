import React, { useEffect, useState, useCallback } from 'react';
import { Activity, Users, Lock, BarChart3, Download, Calculator, Plus } from 'lucide-react';
import { apiFetch, getStoredToken } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { EChartBox } from '../../components/EChartBox';

interface Props {
  mode: 'bcm' | 'awareness' | 'privacy' | 'reporting';
}

export const GrcBcmPrivacyAwarenessReportingPage: React.FC<Props> = ({ mode }) => {
  const { can } = useAuth();
  const [bcmData, setBcmData] = useState<any>(null);
  const [awrData, setAwrData] = useState<any>(null);
  const [prvData, setPrvData] = useState<any>(null);
  const [repData, setRepData] = useState<any>(null);
  const [msg, setMsg] = useState('');

  // Interactive BIA / RTO-RPO Calculator
  const [biaCalc, setBiaCalc] = useState({ processName: 'Core Payment Settlement', hourlyLoss: 185000, outageHours: 4, rtoHours: 2, rpoHours: 0.5 });
  const [bcForm, setBcForm] = useState({ title: '', testType: 'TABLETOP', processId: 'proc-portal', targetRtoHours: 2, achievedRtoHours: 1.7, scenario: '' });
  const [ropaForm, setRopaForm] = useState({ activityName: '', lawfulBasis: 'CONTRACT', dataSubjects: 'Customers', containsSensitivePii: true, retentionPeriod: '7 years' });
  const [breachForm, setBreachForm] = useState({ title: '', affectedRecordsEst: 0, dataTypes: 'Customer PII', regulatorNotificationRequired: false, dpoNotes: '' });

  const load = useCallback(async () => {
    if (mode === 'bcm') setBcmData(await apiFetch('/grc/bcm'));
    else if (mode === 'awareness') setAwrData(await apiFetch('/grc/awareness'));
    else if (mode === 'privacy') setPrvData(await apiFetch('/grc/privacy'));
    else setRepData(await apiFetch('/grc/executive'));
  }, [mode]);

  useEffect(() => {
    load();
  }, [load]);

  const logBcTest = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch('/grc/bcm/tests', { method: 'POST', body: JSON.stringify(bcForm) });
    setBcForm({ title: '', testType: 'TABLETOP', processId: 'proc-portal', targetRtoHours: 2, achievedRtoHours: 1.7, scenario: '' });
    setMsg(`Logged BC/DR test ${res.testCode} — Outcome: ${res.outcome}.`);
    load();
  };

  const addRopa = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch('/grc/privacy/inventory', { method: 'POST', body: JSON.stringify(ropaForm) });
    setRopaForm({ activityName: '', lawfulBasis: 'CONTRACT', dataSubjects: 'Customers', containsSensitivePii: true, retentionPeriod: '7 years' });
    setMsg(`Added Privacy ROPA record ${res.recordCode}.`);
    load();
  };

  const logBreach = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch('/grc/privacy/breaches', { method: 'POST', body: JSON.stringify(breachForm) });
    setBreachForm({ title: '', affectedRecordsEst: 0, dataTypes: 'Customer PII', regulatorNotificationRequired: false, dpoNotes: '' });
    setMsg(`Logged Data Breach Assessment ${res.breachCode} with 72-hour GDPR timer.`);
    load();
  };

  const exportReport = async (format: 'PDF' | 'CSV') => {
    const token = getStoredToken();
    const res = await fetch(`/api/grc/reports/export?format=${format}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meridian-grc-executive-report.${format.toLowerCase()}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {msg && <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-300">{msg}</div>}

      {/* MODE 1: BUSINESS CONTINUITY MANAGEMENT */}
      {mode === 'bcm' && bcmData && (
        <>
          <div className="soc-panel-accent rounded-xl p-5">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-400">
              <Activity className="w-4 h-4" /> GRC 14 · Business Continuity Management (BCM / DR)
            </div>
            <h1 className="text-2xl font-bold text-white mt-0.5">Business Impact Analysis (BIA), RTO/RPO Calculator, Dependency Map &amp; DR Tests</h1>
          </div>

          {/* Interactive BIA & RTO/RPO Simulator */}
          <div className="soc-panel rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                <Calculator className="w-4 h-4" /> Interactive BIA &amp; RTO/RPO Downtime Financial Simulator
              </h2>
              <div className="text-xs font-mono text-amber-300">
                Estimated Outage Loss: <strong>${(biaCalc.hourlyLoss * biaCalc.outageHours).toLocaleString()}</strong> ·{' '}
                {biaCalc.outageHours > biaCalc.rtoHours ? <span className="text-red-400 font-bold">RTO BREACHED (+{(biaCalc.outageHours - biaCalc.rtoHours).toFixed(1)}h)</span> : <span className="text-emerald-300 font-bold">WITHIN RTO</span>}
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
              <label className="text-slate-400">Hourly Loss ($)<input type="number" value={biaCalc.hourlyLoss} onChange={(e) => setBiaCalc({ ...biaCalc, hourlyLoss: Number(e.target.value) })} className="w-full mt-1 px-2.5 py-1.5 rounded bg-slate-950 border border-slate-700 text-white" /></label>
              <label className="text-slate-400">Simulated Outage (Hours)<input type="number" step={0.5} value={biaCalc.outageHours} onChange={(e) => setBiaCalc({ ...biaCalc, outageHours: Number(e.target.value) })} className="w-full mt-1 px-2.5 py-1.5 rounded bg-slate-950 border border-slate-700 text-white" /></label>
              <label className="text-slate-400">Target RTO (Hours)<input type="number" step={0.5} value={biaCalc.rtoHours} onChange={(e) => setBiaCalc({ ...biaCalc, rtoHours: Number(e.target.value) })} className="w-full mt-1 px-2.5 py-1.5 rounded bg-slate-950 border border-slate-700 text-white" /></label>
              <label className="text-slate-400">Target RPO (Hours)<input type="number" step={0.25} value={biaCalc.rpoHours} onChange={(e) => setBiaCalc({ ...biaCalc, rpoHours: Number(e.target.value) })} className="w-full mt-1 px-2.5 py-1.5 rounded bg-slate-950 border border-slate-700 text-white" /></label>
            </div>
            <div className="text-[11px] text-slate-300 bg-slate-950/70 p-2.5 rounded border border-slate-800">
              Recommended Architecture Tier: <strong className="text-cyan-300">{biaCalc.rtoHours <= 2 && biaCalc.rpoHours <= 1 ? 'Tier-1 Active-Active / Synchronous Multi-AZ + WORM Immutable Vault Lock' : biaCalc.rtoHours <= 8 ? 'Tier-2 Warm Standby + Hourly Snapshots' : 'Tier-3 Cold Backup / IaC Rebuild'}</strong>
            </div>
          </div>

          {/* Business Process Dependency Map & BIA Records */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {bcmData.processes.map((p: any) => {
              const bia = bcmData.biaRecords.find((b: any) => b.process_id === p.id);
              const deps = JSON.parse(p.dependencies_json || '[]');
              return (
                <div key={p.id} className="soc-panel rounded-xl p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-cyan-400">{p.code} · {p.criticality}</span>
                    <span className="font-mono text-amber-300">RTO {p.rto_hours}h · RPO {p.rpo_hours}h</span>
                  </div>
                  <div className="text-sm font-bold text-white">{p.name}</div>
                  {bia && (
                    <div className="text-[11px] text-slate-300 space-y-0.5">
                      <div>Financial Impact: <strong className="text-red-300">${Number(bia.financial_impact_per_hour).toLocaleString()}/hr</strong> · MTPD: {bia.mtpd_hours}h</div>
                      <div>Recovery Strategy: {bia.recovery_strategy}</div>
                      <div>Backup Cadence: {bia.backup_frequency}</div>
                    </div>
                  )}
                  <div className="flex flex-wrap gap-1 pt-1">
                    {deps.map((d: string) => <span key={d} className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-[10px] text-slate-300">{d}</span>)}
                  </div>
                </div>
              );
            })}
          </div>

          {/* BC Test Register */}
          <div className="soc-panel rounded-xl p-4 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-300">Business Continuity &amp; Disaster Recovery Test Register</h2>
            <div className="space-y-2">
              {bcmData.bcTests.map((t: any) => (
                <div key={t.id} className="p-3 rounded-lg bg-slate-900/90 border border-slate-800 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-cyan-400">{t.test_code} · {t.test_type}</span>
                    <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${t.outcome === 'PASSED' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}`}>
                      {t.outcome} (Target {t.target_rto_hours}h / Achieved {t.achieved_rto_hours}h)
                    </span>
                  </div>
                  <div className="font-bold text-white mt-1">{t.title}</div>
                  <div className="text-slate-400 mt-0.5">{t.lessons_learned}</div>
                </div>
              ))}
            </div>
            {can('grc:manage') && (
              <form onSubmit={logBcTest} className="grid grid-cols-1 md:grid-cols-5 gap-2 pt-3 border-t border-slate-800">
                <input value={bcForm.title} onChange={(e) => setBcForm({ ...bcForm, title: e.target.value })} placeholder="Exercise Title" required className="px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white md:col-span-2" />
                <select value={bcForm.testType} onChange={(e) => setBcForm({ ...bcForm, testType: e.target.value })} className="px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white">
                  <option value="TABLETOP">TABLETOP</option>
                  <option value="FAILOVER">FAILOVER</option>
                  <option value="BACKUP_RESTORE">BACKUP_RESTORE</option>
                  <option value="CRISIS_SIMULATION">CRISIS_SIMULATION</option>
                </select>
                <input type="number" step={0.1} value={bcForm.achievedRtoHours} onChange={(e) => setBcForm({ ...bcForm, achievedRtoHours: Number(e.target.value) })} placeholder="Achieved RTO (h)" className="px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white" />
                <button type="submit" className="px-3 py-1.5 rounded bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white">Log DR Test</button>
              </form>
            )}
          </div>
        </>
      )}

      {/* MODE 2: SECURITY AWARENESS & TRAINING */}
      {mode === 'awareness' && awrData && (
        <>
          <div className="soc-panel-accent rounded-xl p-5">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-emerald-400">
              <Users className="w-4 h-4" /> GRC 15 · Security Awareness, Phishing Readiness &amp; Policy Culture
            </div>
            <h1 className="text-2xl font-bold text-white mt-0.5">Workforce Security Training Campaigns &amp; SOC/GRC Role Readiness</h1>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {awrData.campaigns.map((c: any) => {
              const pct = Math.round((c.completed_count / Math.max(1, c.total_assigned)) * 100);
              return (
                <div key={c.id} className="soc-panel rounded-xl p-4 space-y-2 text-xs">
                  <div className="flex justify-between font-mono text-[11px]">
                    <span className="text-cyan-400 font-bold">{c.campaign_code} · {c.topic}</span>
                    <span className="text-emerald-300">{c.status}</span>
                  </div>
                  <div className="text-sm font-bold text-white">{c.title}</div>
                  <div className="text-slate-400">Audience: {c.target_audience} · Due: {c.due_date}</div>
                  <div className="h-2 rounded-full bg-slate-800 overflow-hidden"><div className="h-full bg-emerald-400" style={{ width: `${pct}%` }} /></div>
                  <div className="flex justify-between font-mono text-[11px]">
                    <span className="text-white">{c.completed_count}/{c.total_assigned} Completed ({pct}%)</span>
                    {c.phish_click_rate_pct > 0 && <span className="text-amber-300">Phish Click Rate: {c.phish_click_rate_pct}%</span>}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="soc-panel rounded-xl p-4 overflow-x-auto">
            <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-300 mb-3">
              Workforce Training &amp; Onboarding Compliance (Shared Enterprise Directory · {awrData.totalPolicyAcks} Policy Acknowledgements)
            </h2>
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-[10px] uppercase text-slate-500 border-b border-slate-800">
                  <th className="py-2 pr-3">Employee</th>
                  <th className="py-2 pr-3">Role / Region</th>
                  <th className="py-2 pr-3">Onboarding</th>
                  <th className="py-2">Training Completion</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {awrData.workforce.map((u: any) => (
                  <tr key={u.id}>
                    <td className="py-2 pr-3"><div className="font-medium text-white">{u.full_name}</div><div className="text-[10px] text-slate-500">{u.title}</div></td>
                    <td className="py-2 pr-3 font-mono text-[11px] text-slate-300">{u.role_code} · {u.region}</td>
                    <td className="py-2 pr-3 font-mono text-[11px] text-cyan-300">{u.onboarding_status}</td>
                    <td className="py-2 font-mono font-bold text-emerald-300">{u.training_progress}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* MODE 3: PRIVACY & DATA PROTECTION */}
      {mode === 'privacy' && prvData && (
        <>
          <div className="soc-panel-accent rounded-xl p-5">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-indigo-400">
              <Lock className="w-4 h-4" /> GRC 16 · Privacy &amp; Data Protection (GDPR ROPA, Data Flows, DPIA &amp; 72h Breach Register)
            </div>
            <h1 className="text-2xl font-bold text-white mt-0.5">Personal Data Inventory, Cross-Border Flows &amp; Incident-Linked Breach Governance</h1>
          </div>

          <div className="space-y-3">
            {prvData.inventory.map((r: any) => {
              const cats = JSON.parse(r.data_categories_json || '[]');
              return (
                <div key={r.id} className="soc-panel rounded-xl p-4 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-indigo-300">{r.record_code}</span>
                      <span className="text-sm font-bold text-white">{r.activity_name}</span>
                      {r.contains_sensitive_pii === 1 && <span className="px-2 py-0.5 rounded bg-red-500/20 text-red-300 font-mono text-[10px]">SENSITIVE PII</span>}
                    </div>
                    <span className="px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 font-mono text-[10px]">DPIA: {r.dpia_status}</span>
                  </div>
                  <div className="text-slate-300"><strong>Data Flow:</strong> {r.data_flow_summary}</div>
                  <div className="text-[11px] text-slate-400">
                    Lawful Basis: <strong className="text-white">{r.lawful_basis}</strong> · Subjects: {r.data_subjects} · Cross-Border: {r.cross_border_transfers} · Retention: {r.retention_period}
                  </div>
                  <div className="flex flex-wrap gap-1">{cats.map((c: string) => <span key={c} className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-[10px] text-slate-300">{c}</span>)}</div>
                </div>
              );
            })}
          </div>

          {can('grc:manage') && (
            <form onSubmit={addRopa} className="soc-panel rounded-xl p-4 grid grid-cols-1 md:grid-cols-4 gap-2">
              <div className="md:col-span-4 text-xs font-bold uppercase text-indigo-300">Add Processing Activity (ROPA)</div>
              <input value={ropaForm.activityName} onChange={(e) => setRopaForm({ ...ropaForm, activityName: e.target.value })} placeholder="Processing Activity Name" required className="px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white md:col-span-2" />
              <select value={ropaForm.lawfulBasis} onChange={(e) => setRopaForm({ ...ropaForm, lawfulBasis: e.target.value })} className="px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white">
                <option value="CONTRACT">CONTRACT</option>
                <option value="LEGAL_OBLIGATION">LEGAL_OBLIGATION</option>
                <option value="CONSENT">CONSENT</option>
                <option value="LEGITIMATE_INTEREST">LEGITIMATE_INTEREST</option>
              </select>
              <button type="submit" className="px-3 py-1.5 rounded bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white inline-flex items-center justify-center gap-1"><Plus className="w-3.5 h-3.5" /> Add ROPA</button>
            </form>
          )}

          {/* 72-Hour Data Breach Register */}
          <div className="soc-panel rounded-xl p-4 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-red-300">GDPR Art. 33 Data Breach Register (Linked to SOC Incidents)</h2>
            {prvData.breaches.map((b: any) => (
              <div key={b.id} className="p-3 rounded-lg bg-slate-900/90 border border-red-500/30 text-xs space-y-1">
                <div className="flex justify-between font-mono text-[11px]">
                  <span className="text-red-300 font-bold">{b.breach_code} · {b.status}</span>
                  <span className="text-amber-300">72h Deadline: {String(b.notification_deadline_72h || '').slice(0, 16)}</span>
                </div>
                <div className="font-bold text-white">{b.title}</div>
                <div className="text-slate-300">{b.dpo_notes}</div>
                <div className="text-[11px] text-slate-400">Est. Affected Records: {b.affected_records_est} · Regulator Filing Required: <strong>{b.regulator_notification_required ? 'YES (72h)' : 'NO (Contained/Zero Disclosure)'}</strong></div>
              </div>
            ))}
            {can('grc:manage') && (
              <form onSubmit={logBreach} className="grid grid-cols-1 md:grid-cols-4 gap-2 pt-2 border-t border-slate-800">
                <input value={breachForm.title} onChange={(e) => setBreachForm({ ...breachForm, title: e.target.value })} placeholder="Breach Assessment Title" required className="px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white md:col-span-2" />
                <input value={breachForm.dpoNotes} onChange={(e) => setBreachForm({ ...breachForm, dpoNotes: e.target.value })} placeholder="DPO Assessment Notes" className="px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white" />
                <button type="submit" className="px-3 py-1.5 rounded bg-red-600/80 hover:bg-red-500 text-xs font-semibold text-white">Log Breach Assessment</button>
              </form>
            )}
          </div>
        </>
      )}

      {/* MODE 4: REPORTING & ANALYTICS */}
      {mode === 'reporting' && repData && (
        <>
          <div className="soc-panel-accent rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-400">
                <BarChart3 className="w-4 h-4" /> GRC 18 · Executive GRC Reporting, KRIs &amp; Maturity Analytics
              </div>
              <h1 className="text-2xl font-bold text-white mt-0.5">Board GRC Packs (PDF/CSV), Live KRIs &amp; CMMI Maturity Radar</h1>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => exportReport('PDF')} className="px-3.5 py-2 rounded-md bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white inline-flex items-center gap-1.5">
                <Download className="w-3.5 h-3.5" /> Export Board GRC Pack (PDF)
              </button>
              <button type="button" onClick={() => exportReport('CSV')} className="px-3.5 py-2 rounded-md bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700 inline-flex items-center gap-1.5">
                <Download className="w-3.5 h-3.5 text-emerald-400" /> Export Metrics CSV
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <div className="soc-panel rounded-xl p-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-300 mb-2">GRC Program Maturity Radar (CMMI 1–5)</h2>
              <EChartBox
                height={260}
                option={{
                  backgroundColor: 'transparent',
                  tooltip: {},
                  radar: {
                    indicator: repData.charts.maturityRadar.map((m: any) => ({ name: m.domain, max: 5 })),
                    axisName: { color: '#cbd5e1', fontSize: 11 },
                    splitLine: { lineStyle: { color: '#334155' } },
                  },
                  series: [{
                    type: 'radar',
                    data: [{ value: repData.charts.maturityRadar.map((m: any) => m.score), name: 'Current Maturity' }],
                    areaStyle: { color: 'rgba(34,211,238,0.22)' },
                    lineStyle: { color: '#22d3ee', width: 2 },
                  }],
                }}
              />
            </div>

            <div className="soc-panel rounded-xl p-4 space-y-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-300">Live Key Risk Indicators (KRIs) &amp; Thresholds</h2>
              {repData.kris.map((k: any) => {
                const isRed = k.unit === '%' && k.kri_code === 'KRI-004' ? k.current_value < k.red_threshold : k.current_value >= k.red_threshold;
                const isAmber = !isRed && (k.unit === '%' && k.kri_code === 'KRI-004' ? k.current_value < k.green_threshold : k.current_value >= k.amber_threshold);
                return (
                  <div key={k.id} className="p-3 rounded-lg bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-mono text-[10px] text-slate-400">{k.kri_code} · Trend: {k.trend}</div>
                      <div className="font-semibold text-white">{k.name}</div>
                      <div className="text-[10px] text-slate-500 font-mono">Green: {k.green_threshold} · Amber: {k.amber_threshold} · Red: {k.red_threshold}</div>
                    </div>
                    <span className={`px-2.5 py-1 rounded font-mono font-bold text-xs shrink-0 ${isRed ? 'bg-red-500/20 text-red-300 border border-red-500/40' : isAmber ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'}`}>
                      {k.current_value} {k.unit}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
