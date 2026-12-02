import React, { useEffect, useState, useCallback } from 'react';
import { Building2, Download, FileSpreadsheet, CheckCircle2, Plus } from 'lucide-react';
import { apiFetch, downloadReportFile } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { SeverityBadge, StatusBadge } from '../components/Badges';

const REPORT_TYPES = [
  { id: 'EXECUTIVE_SUMMARY', label: 'Executive SOC Posture Summary' },
  { id: 'WEEKLY_OPS', label: 'Weekly Operational Review (WBR)' },
  { id: 'MONTHLY_SERVICE', label: 'Monthly Service Review (MBR)' },
  { id: 'QBR', label: 'Quarterly Business Review (QBR)' },
  { id: 'INCIDENT_SUMMARY', label: 'Incident Command Summary' },
  { id: 'VULNERABILITY_SUMMARY', label: 'Vulnerability Remediation Summary' },
  { id: 'SLA_REPORT', label: 'SLA Compliance Report' },
];

export const ClientGovernancePage: React.FC = () => {
  const { can } = useAuth();
  const [data, setData] = useState<any>(null);
  const [reportType, setReportType] = useState('WEEKLY_OPS');
  const [newAction, setNewAction] = useState({ title: '', owner: 'Devon Brooks', priority: 'P1' });
  const [newRisk, setNewRisk] = useState({ title: '', owner: 'Catherine Brooks', severity: 'HIGH', mitigationPlan: '' });
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    const res = await apiFetch('/client/governance');
    setData(res);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleExport = async (format: 'PDF' | 'CSV') => {
    await downloadReportFile(reportType, format);
    setMsg(`Generated live ${format} report (${reportType}) from real operational records.`);
    await load();
  };

  const addAction = async () => {
    if (!newAction.title.trim()) return;
    await apiFetch('/client/actions', { method: 'POST', body: JSON.stringify(newAction) });
    setNewAction({ title: '', owner: 'Devon Brooks', priority: 'P1' });
    setMsg('Client governance action item created.');
    await load();
  };

  const addRisk = async () => {
    if (!newRisk.title.trim()) return;
    await apiFetch('/client/risks', { method: 'POST', body: JSON.stringify(newRisk) });
    setNewRisk({ title: '', owner: 'Catherine Brooks', severity: 'HIGH', mitigationPlan: '' });
    setMsg('Enterprise risk register entry added.');
    await load();
  };

  const approveReview = async (id: string) => {
    await apiFetch(`/client/reviews/${id}/approve`, { method: 'PATCH' });
    setMsg('Governance service review approved.');
    await load();
  };

  if (!data) return <div className="p-8 text-sm text-slate-400">Loading Client Governance & Reporting...</div>;

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-400">
            <Building2 className="w-4 h-4" />
            Module 09 · Client Governance & Service Reporting
          </div>
          <h1 className="text-xl font-bold text-white mt-0.5">{data.profile?.organization_name} — Executive Service Delivery</h1>
        </div>

        {/* Live PDF & CSV Export Controls */}
        {can('reports:export') && (
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded bg-slate-900 border border-slate-700 text-white"
            >
              {REPORT_TYPES.map((r) => (
                <option key={r.id} value={r.id}>{r.label}</option>
              ))}
            </select>
            <button
              onClick={() => handleExport('PDF')}
              className="px-3 py-1.5 rounded bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> Export Live PDF
            </button>
            <button
              onClick={() => handleExport('CSV')}
              className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> Export CSV
            </button>
          </div>
        )}
      </div>

      {msg && <div className="p-2.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-300">{msg}</div>}

      {/* Client Info & Live Posture */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 soc-panel rounded-xl p-4 space-y-2 text-xs">
          <div className="text-xs font-bold uppercase tracking-wider text-cyan-300 mb-2">Client Engagement Profile</div>
          <div className="flex justify-between"><span className="text-slate-400">Industry</span><span className="text-white">{data.profile?.industry}</span></div>
          <div className="flex justify-between"><span className="text-slate-400">Service Tier</span><span className="text-cyan-300">{data.profile?.tier}</span></div>
          <div className="flex justify-between"><span className="text-slate-400">SOC Coverage</span><span className="text-white">{data.profile?.soc_coverage}</span></div>
          <div className="flex justify-between"><span className="text-slate-400">Client CISO</span><span className="text-white">{data.profile?.ciso_name} ({data.profile?.ciso_email})</span></div>
          <div className="flex justify-between"><span className="text-slate-400">Cloud Footprint</span><span className="text-slate-300 text-right max-w-xs">{data.profile?.cloud_footprint}</span></div>
        </div>

        <div className="lg:col-span-7 soc-panel rounded-xl p-4">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-200 mb-2">Executive Stakeholder Directory</div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-[10px] uppercase text-slate-500 border-b border-slate-800">
                  <th className="pb-1.5 pr-2">Stakeholder</th>
                  <th className="pb-1.5 pr-2">Role</th>
                  <th className="pb-1.5 pr-2">Escalation Tier</th>
                  <th className="pb-1.5">Email</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {data.stakeholders.map((s: any) => (
                  <tr key={s.id}>
                    <td className="py-1.5 pr-2 font-medium text-white">{s.name}</td>
                    <td className="py-1.5 pr-2 text-slate-400">{s.role}</td>
                    <td className="py-1.5 pr-2"><StatusBadge status={s.escalation_tier} /></td>
                    <td className="py-1.5 font-mono text-[11px] text-cyan-300">{s.email}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* WBR / MBR / QBR Service Reviews */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {data.reviews.map((rev: any) => (
          <div key={rev.id} className="soc-panel rounded-xl p-4 flex flex-col justify-between space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/35">
                  {rev.review_type}
                </span>
                <StatusBadge status={rev.status} />
              </div>
              <h3 className="text-sm font-bold text-white">{rev.period_label}</h3>
              <p className="text-xs text-slate-400 mt-1">{rev.executive_summary}</p>
              <ul className="list-disc pl-4 mt-2 space-y-1 text-xs text-slate-300">
                {rev.highlights.map((h: string, i: number) => <li key={i}>{h}</li>)}
              </ul>
            </div>
            <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
              <span className="text-[11px] font-mono text-slate-500">Scheduled {rev.scheduled_date}</span>
              {can('client:manage') && rev.status !== 'APPROVED' && (
                <button
                  onClick={() => approveReview(rev.id)}
                  className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold inline-flex items-center gap-1"
                >
                  <CheckCircle2 className="w-3 h-3" /> Approve Review
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Risk Register & Client Action Items */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className="soc-panel rounded-xl p-4 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-orange-300">Enterprise Risk Register</h3>
          {can('client:manage') && (
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input value={newRisk.title} onChange={(e) => setNewRisk((r) => ({ ...r, title: e.target.value }))} placeholder="New risk title..." className="sm:col-span-6 px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white" />
              <select value={newRisk.severity} onChange={(e) => setNewRisk((r) => ({ ...r, severity: e.target.value }))} className="sm:col-span-3 px-2 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white">
                <option value="CRITICAL">CRITICAL</option>
                <option value="HIGH">HIGH</option>
                <option value="MEDIUM">MEDIUM</option>
              </select>
              <button onClick={addRisk} className="sm:col-span-3 py-1.5 rounded bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1">
                <Plus className="w-3.5 h-3.5" /> Add Risk
              </button>
            </div>
          )}
          <div className="space-y-2">
            {data.riskRegister.map((rk: any) => (
              <div key={rk.id} className="p-2.5 rounded-lg bg-slate-900/75 border border-slate-800 text-xs">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-mono text-cyan-300">{rk.risk_code}</span>
                  <div className="flex gap-1.5"><SeverityBadge severity={rk.severity} /><StatusBadge status={rk.status} /></div>
                </div>
                <div className="font-semibold text-white">{rk.title}</div>
                <div className="text-[11px] text-slate-400 mt-0.5">{rk.mitigation_plan} · Owner: {rk.owner}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="soc-panel rounded-xl p-4 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-300">Client Action Items & Approvals</h3>
          {can('client:manage') && (
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input value={newAction.title} onChange={(e) => setNewAction((a) => ({ ...a, title: e.target.value }))} placeholder="Add client action item..." className="sm:col-span-6 px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white" />
              <input value={newAction.owner} onChange={(e) => setNewAction((a) => ({ ...a, owner: e.target.value }))} placeholder="Owner" className="sm:col-span-3 px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white" />
              <button onClick={addAction} className="sm:col-span-3 py-1.5 rounded bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1">
                <Plus className="w-3.5 h-3.5" /> Add Action
              </button>
            </div>
          )}
          <div className="space-y-2">
            {data.actionItems.map((ca: any) => (
              <div key={ca.id} className="p-2.5 rounded-lg bg-slate-900/75 border border-slate-800 text-xs flex items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-white">{ca.title}</div>
                  <div className="text-[11px] text-slate-400">Owner: {ca.owner} · Due {ca.due_date}</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <SeverityBadge severity={ca.priority} />
                  <StatusBadge status={ca.status} />
                  {can('client:manage') && ca.status !== 'COMPLETED' && (
                    <button
                      onClick={async () => {
                        await apiFetch(`/client/actions/${ca.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'COMPLETED' }) });
                        await load();
                      }}
                      className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px]"
                    >
                      Done
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
