import React, { useEffect, useState, useCallback } from 'react';
import { CloudCog, ShieldAlert, CheckCircle2, XCircle } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { SeverityBadge, StatusBadge, SimulatedTag } from '../components/Badges';

export const CloudSecurityPage: React.FC = () => {
  const { can } = useAuth();
  const [data, setData] = useState<any>(null);
  const [analysts, setAnalysts] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [filterCat, setFilterCat] = useState('ALL');
  const [filterSev, setFilterSev] = useState('ALL');
  const [editOwner, setEditOwner] = useState('');
  const [editSev, setEditSev] = useState('HIGH');
  const [editStatus, setEditStatus] = useState('OPEN');
  const [editAnalyst, setEditAnalyst] = useState('');
  const [excNote, setExcNote] = useState('');
  const [msg, setMsg] = useState('');

  const loadData = useCallback(async () => {
    const params = new URLSearchParams();
    if (filterCat !== 'ALL') params.set('category', filterCat);
    if (filterSev !== 'ALL') params.set('severity', filterSev);
    const [cRes, tRes] = await Promise.all([apiFetch(`/cloud/findings?${params.toString()}`), apiFetch('/team')]);
    setData(cRes);
    setAnalysts(tRes.members || []);
    if (selected) {
      const updated = (cRes.findings || []).find((f: any) => f.id === selected.id);
      if (updated) syncForm(updated);
    } else if (cRes.findings?.length > 0) {
      syncForm(cRes.findings[0]);
    }
  }, [filterCat, filterSev, selected]);

  const syncForm = (finding: any) => {
    setSelected(finding);
    setEditOwner(finding.asset_owner || '');
    setEditSev(finding.severity || 'HIGH');
    setEditStatus(finding.status || 'OPEN');
    setEditAnalyst(finding.assigned_to || '');
    setExcNote(finding.exception_reason || '');
  };

  useEffect(() => {
    loadData();
  }, [filterCat, filterSev]);

  const saveFinding = async () => {
    if (!selected) return;
    await apiFetch(`/cloud/findings/${selected.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        assetOwner: editOwner,
        severity: editSev,
        status: editStatus,
        assignedTo: editAnalyst || null,
        exceptionReason: excNote,
      }),
    });
    setMsg(`Updated ${selected.finding_code} and recorded audit entry.`);
    await loadData();
  };

  const decideException = async (approve: boolean) => {
    if (!selected) return;
    await apiFetch(`/cloud/findings/${selected.id}/exception-decision`, {
      method: 'POST',
      body: JSON.stringify({ approve, note: excNote || (approve ? 'Approved with compensating controls' : 'Rejected — remediate within SLA') }),
    });
    setMsg(approve ? `Exception approved for ${selected.finding_code}.` : `Exception rejected for ${selected.finding_code}.`);
    await loadData();
  };

  if (!data) return <div className="p-8 text-sm text-slate-400">Loading AWS & Wiz Cloud Security posture...</div>;

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-400">
            <CloudCog className="w-4 h-4" />
            Module 03 · Cloud Security Command Center (AWS & Wiz CSPM)
            <SimulatedTag />
          </div>
          <h1 className="text-xl font-bold text-white mt-0.5">AWS IAM, CloudTrail, S3/EC2 & Wiz Risk Prioritization</h1>
        </div>
        <div className="flex gap-2">
          <select value={filterSev} onChange={(e) => setFilterSev(e.target.value)} className="px-2.5 py-1.5 text-xs rounded bg-slate-900 border border-slate-700 text-white">
            <option value="ALL">All Severities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
          </select>
          <select value={filterCat} onChange={(e) => setFilterCat(e.target.value)} className="px-2.5 py-1.5 text-xs rounded bg-slate-900 border border-slate-700 text-white">
            <option value="ALL">All Wiz Categories</option>
            <option value="PUBLIC_EXPOSURE">Public Exposure</option>
            <option value="EXCESSIVE_PERMISSIONS">Excessive Permissions</option>
            <option value="MISCONFIGURATION">Misconfiguration</option>
            <option value="VULNERABLE_WORKLOAD">Vulnerable Workload</option>
            <option value="IDENTITY_RISK">Identity Risk</option>
            <option value="INTERNET_EXPOSURE">Internet Exposure</option>
          </select>
        </div>
      </div>

      {msg && <div className="p-2.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-300">{msg}</div>}

      {/* Posture KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
        <div className="soc-panel-accent rounded-lg p-3.5">
          <div className="text-[11px] text-cyan-300">Cloud Posture Score</div>
          <div className="text-2xl font-bold font-mono text-white mt-1">{data.postureScore}/100</div>
        </div>
        <div className="soc-panel rounded-lg p-3.5">
          <div className="text-[11px] text-slate-400">Open Findings</div>
          <div className="text-2xl font-bold font-mono text-white mt-1">{data.summary.open}</div>
        </div>
        <div className="soc-panel rounded-lg p-3.5">
          <div className="text-[11px] text-red-400">Critical Risks</div>
          <div className="text-2xl font-bold font-mono text-red-400 mt-1">{data.summary.critical}</div>
        </div>
        <div className="soc-panel rounded-lg p-3.5">
          <div className="text-[11px] text-orange-400">Public / Internet Exposed</div>
          <div className="text-2xl font-bold font-mono text-orange-400 mt-1">{data.summary.publiclyExposed}</div>
        </div>
        <div className="soc-panel rounded-lg p-3.5">
          <div className="text-[11px] text-amber-300">IAM / Identity Risks</div>
          <div className="text-2xl font-bold font-mono text-amber-300 mt-1">{data.summary.identityRisks}</div>
        </div>
        <div className="soc-panel rounded-lg p-3.5">
          <div className="text-[11px] text-cyan-300">Exceptions Pending</div>
          <div className="text-2xl font-bold font-mono text-cyan-300 mt-1">{data.summary.exceptionsPending}</div>
        </div>
      </div>

      {/* AWS Component Coverage Strip */}
      <div className="soc-panel rounded-xl p-3.5">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">AWS Monitored Surface Telemetry</div>
        <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2">
          {data.awsComponentSummary.map((c: any) => (
            <div key={c.resourceType} className="p-2 rounded bg-slate-900/80 border border-slate-800 text-center">
              <div className="text-[10px] font-mono text-slate-400 truncate">{c.resourceType.replace(/_/g, ' ')}</div>
              <div className={`text-sm font-bold font-mono mt-0.5 ${c.open > 0 ? 'text-orange-400' : 'text-emerald-400'}`}>
                {c.open} open
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Findings Table + Review Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-7 soc-panel rounded-xl p-3 max-h-[65vh] overflow-y-auto space-y-2">
          {data.findings.map((f: any) => (
            <button
              key={f.id}
              onClick={() => syncForm(f)}
              className={`w-full text-left p-3 rounded-lg border transition-colors ${
                selected?.id === f.id ? 'bg-cyan-500/10 border-cyan-500/50' : 'bg-slate-900/75 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-cyan-300 font-semibold">{f.finding_code}</span>
                  <SeverityBadge severity={f.severity} />
                  <StatusBadge status={f.status} />
                </div>
                <span className="text-xs font-mono font-bold text-orange-400">Risk {f.risk_score}/100</span>
              </div>
              <div className="text-xs font-semibold text-white mb-1">{f.title}</div>
              <div className="flex flex-wrap gap-x-3 text-[11px] font-mono text-slate-400">
                <span>{f.source_tool}</span>
                <span>Resource: {f.resource_name}</span>
                <span>Owner: {f.asset_owner}</span>
                <span>Due: {f.remediation_deadline.slice(0, 10)}</span>
              </div>
            </button>
          ))}
        </div>

        <div className="xl:col-span-5 soc-panel rounded-xl p-4 space-y-4">
          {selected ? (
            <>
              <div className="border-b border-slate-800 pb-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-mono text-sm font-bold text-cyan-300">{selected.finding_code}</span>
                  <span className="text-xs font-mono text-slate-400">AWS Acct {selected.account_id} ({selected.region})</span>
                </div>
                <h2 className="text-sm font-bold text-white">{selected.title}</h2>
                <p className="text-xs text-slate-400 mt-1">{selected.description}</p>
              </div>

              <div className="p-3 rounded-lg bg-cyan-500/5 border border-cyan-500/25 text-xs">
                <div className="font-semibold text-cyan-300 mb-1 flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5" /> Recommended Cloud Remediation
                </div>
                <p className="text-slate-200 leading-relaxed">{selected.recommended_remediation}</p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Asset Owner (Engineering)</label>
                  <input
                    value={editOwner}
                    disabled={!can('cloud:assign')}
                    onChange={(e) => setEditOwner(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">SOC Analyst Reviewer</label>
                  <select
                    value={editAnalyst}
                    disabled={!can('cloud:assign')}
                    onChange={(e) => setEditAnalyst(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded bg-slate-950 border border-slate-700 text-white"
                  >
                    <option value="">-- Unassigned --</option>
                    {analysts.map((a) => (
                      <option key={a.id} value={a.id}>{a.fullName} ({a.tier})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Risk Priority</label>
                  <select
                    value={editSev}
                    disabled={!can('cloud:assign')}
                    onChange={(e) => setEditSev(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded bg-slate-950 border border-slate-700 text-white"
                  >
                    <option value="CRITICAL">CRITICAL</option>
                    <option value="HIGH">HIGH</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="LOW">LOW</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Remediation Status</label>
                  <select
                    value={editStatus}
                    disabled={!can('cloud:assign')}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded bg-slate-950 border border-slate-700 text-white"
                  >
                    <option value="OPEN">OPEN</option>
                    <option value="ASSIGNED">ASSIGNED</option>
                    <option value="IN_REMEDIATION">IN REMEDIATION</option>
                    <option value="EXCEPTION_REQUESTED">EXCEPTION REQUESTED</option>
                    <option value="RESOLVED">RESOLVED</option>
                  </select>
                </div>
              </div>

              {can('cloud:assign') && (
                <button
                  onClick={saveFinding}
                  className="w-full py-2 rounded-md bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold"
                >
                  Save Priority & Owner Assignment
                </button>
              )}

              {/* Exception Approval Workflow */}
              <div className="p-3 rounded-lg bg-slate-900/80 border border-slate-800 space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">Exception Approval Workflow</div>
                <textarea
                  value={excNote}
                  onChange={(e) => setExcNote(e.target.value)}
                  rows={2}
                  placeholder="Document compensating controls or exception justification..."
                  className="w-full px-2.5 py-1.5 text-xs rounded bg-slate-950 border border-slate-700 text-white"
                />
                {can('cloud:approve_exception') && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => decideException(true)}
                      className="flex-1 py-1.5 rounded bg-emerald-600/80 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approve 14-Day Exception
                    </button>
                    <button
                      onClick={() => decideException(false)}
                      className="flex-1 py-1.5 rounded bg-red-600/80 hover:bg-red-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Reject Exception
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="text-xs text-slate-500">Select a cloud security finding to inspect.</div>
          )}
        </div>
      </div>
    </div>
  );
};
