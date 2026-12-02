import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  AlertTriangle,
  FileCheck2,
  ClipboardList,
  Building2,
  RefreshCw,
  Network,
  ArrowRight,
  Download,
} from 'lucide-react';
import { apiFetch, getStoredToken } from '../../api/client';
import { EChartBox } from '../../components/EChartBox';
import { GrcRelationshipDrawer } from '../../components/GrcRelationshipDrawer';

export const GrcExecutiveDashboardPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [graphAnchor, setGraphAnchor] = useState<{ type: string; id: string } | null>(null);

  const load = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    try {
      const res = await apiFetch('/grc/executive');
      setData(res);
    } finally {
      setLoading(false);
      if (manual) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load(false);
  }, [load]);

  const exportPack = async (format: 'PDF' | 'CSV') => {
    const token = getStoredToken();
    const res = await fetch(`/api/grc/reports/export?format=${format}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meridian-grc-board-pack.${format.toLowerCase()}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  if (loading || !data) {
    return <div className="p-8 text-sm text-slate-400">Loading Enterprise GRC Command Center...</div>;
  }

  const { governance, risk, compliance, audit, thirdParty, charts, executiveActions, topRisks, organization } = data;

  // 1. 5x5 Enterprise Risk Heatmap
  const heatmapData = (charts.heatmapCells || []).map((c: any) => [c.impact - 1, c.likelihood - 1, c.count]);
  const heatmapOption = {
    backgroundColor: 'transparent',
    tooltip: {
      position: 'top',
      formatter: (p: any) => {
        const cell = charts.heatmapCells.find((c: any) => c.impact - 1 === p.value[0] && c.likelihood - 1 === p.value[1]);
        const score = (p.value[0] + 1) * (p.value[1] + 1);
        return `Likelihood ${p.value[1] + 1} × Impact ${p.value[0] + 1} = <b>${score}</b><br/>Residual Risks: <b>${p.value[2]}</b>${cell?.riskCodes?.length ? `<br/>${cell.riskCodes.join(', ')}` : ''}`;
      },
    },
    grid: { left: 72, right: 20, top: 18, bottom: 42 },
    xAxis: { type: 'category', data: ['1 Negligible', '2 Minor', '3 Moderate', '4 Major', '5 Critical'], axisLabel: { color: '#94a3b8', fontSize: 10 }, splitArea: { show: true } },
    yAxis: { type: 'category', data: ['1 Rare', '2 Unlikely', '3 Possible', '4 Likely', '5 Almost Certain'], axisLabel: { color: '#94a3b8', fontSize: 10 }, splitArea: { show: true } },
    visualMap: {
      min: 0,
      max: 3,
      show: false,
      inRange: { color: ['#0f172a', '#0284c7', '#f59e0b', '#ef4444'] },
    },
    series: [{
      name: 'Residual Risks',
      type: 'heatmap',
      data: heatmapData,
      label: { show: true, color: '#fff', fontWeight: 'bold', formatter: (p: any) => (p.value[2] > 0 ? p.value[2] : '') },
      itemStyle: { borderColor: '#1e293b', borderWidth: 1.5 },
    }],
  };

  // 2. Risk Trend Graph
  const riskTrendOption = {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis' },
    legend: { data: ['Inherent Exposure', 'Residual Exposure', 'Risk Appetite'], textStyle: { color: '#94a3b8', fontSize: 11 }, top: 0 },
    grid: { left: 38, right: 16, top: 32, bottom: 26 },
    xAxis: { type: 'category', data: charts.riskTrend.map((x: any) => x.period), axisLabel: { color: '#94a3b8', fontSize: 11 } },
    yAxis: { type: 'value', max: 25, axisLabel: { color: '#94a3b8', fontSize: 11 }, splitLine: { lineStyle: { color: '#1e293b' } } },
    series: [
      { name: 'Inherent Exposure', type: 'line', smooth: true, data: charts.riskTrend.map((x: any) => x.inherent), itemStyle: { color: '#ef4444' } },
      { name: 'Residual Exposure', type: 'line', smooth: true, data: charts.riskTrend.map((x: any) => x.residual), itemStyle: { color: '#22d3ee' }, areaStyle: { color: 'rgba(34,211,238,0.14)' } },
      { name: 'Risk Appetite', type: 'line', lineStyle: { type: 'dashed' }, data: charts.riskTrend.map((x: any) => x.appetite), itemStyle: { color: '#10b981' } },
    ],
  };

  // 3. Compliance Coverage by Framework
  const complianceOption = {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis' },
    grid: { left: 82, right: 18, top: 12, bottom: 24 },
    xAxis: { type: 'value', max: 100, axisLabel: { color: '#94a3b8', fontSize: 10, formatter: '{value}%' }, splitLine: { lineStyle: { color: '#1e293b' } } },
    yAxis: { type: 'category', data: charts.complianceByFramework.map((f: any) => f.code), axisLabel: { color: '#cbd5e1', fontSize: 10 } },
    series: [{
      type: 'bar',
      data: charts.complianceByFramework.map((f: any) => ({
        value: f.coveragePct,
        itemStyle: { color: f.coveragePct >= 75 ? '#10b981' : f.coveragePct >= 50 ? '#f59e0b' : '#ef4444', borderRadius: [0, 4, 4, 0] },
      })),
      barWidth: 13,
      label: { show: true, position: 'right', color: '#e2e8f0', fontSize: 10, formatter: '{c}%' },
    }],
  };

  // 4. Control Effectiveness Donut
  const controlOption = {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'item' },
    legend: { bottom: 0, textStyle: { color: '#94a3b8', fontSize: 11 } },
    series: [{
      type: 'pie',
      radius: ['48%', '72%'],
      center: ['50%', '44%'],
      data: charts.controlEffectiveness,
      color: ['#10b981', '#f59e0b', '#ef4444'],
      label: { color: '#e2e8f0', fontSize: 11 },
    }],
  };

  // 5. Audit Findings Trend
  const auditTrendOption = {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis' },
    legend: { data: ['Open Findings', 'Closed Findings', 'Critical'], textStyle: { color: '#94a3b8', fontSize: 11 }, top: 0 },
    grid: { left: 32, right: 16, top: 32, bottom: 24 },
    xAxis: { type: 'category', data: charts.auditFindingsTrend.map((a: any) => a.quarter), axisLabel: { color: '#94a3b8', fontSize: 11 } },
    yAxis: { type: 'value', axisLabel: { color: '#94a3b8', fontSize: 11 }, splitLine: { lineStyle: { color: '#1e293b' } } },
    series: [
      { name: 'Open Findings', type: 'bar', data: charts.auditFindingsTrend.map((a: any) => a.open), itemStyle: { color: '#f59e0b' } },
      { name: 'Closed Findings', type: 'bar', data: charts.auditFindingsTrend.map((a: any) => a.closed), itemStyle: { color: '#10b981' } },
      { name: 'Critical', type: 'line', data: charts.auditFindingsTrend.map((a: any) => a.critical), itemStyle: { color: '#ef4444' } },
    ],
  };

  // 6. GRC Maturity Radar
  const radarOption = {
    backgroundColor: 'transparent',
    tooltip: {},
    radar: {
      indicator: charts.maturityRadar.map((m: any) => ({ name: m.domain, max: 5 })),
      axisName: { color: '#94a3b8', fontSize: 10 },
      splitArea: { areaStyle: { color: ['rgba(15,23,42,0.5)', 'rgba(30,41,59,0.4)'] } },
      splitLine: { lineStyle: { color: '#334155' } },
    },
    series: [{
      type: 'radar',
      data: [{ value: charts.maturityRadar.map((m: any) => m.score), name: 'Meridian FinTech Maturity (1–5)' }],
      areaStyle: { color: 'rgba(34,211,238,0.2)' },
      lineStyle: { color: '#22d3ee', width: 2 },
      itemStyle: { color: '#22d3ee' },
    }],
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="soc-panel-accent rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-400">
            <ShieldCheck className="w-4 h-4" />
            GRC Command Center · {organization?.name || 'Meridian FinTech'}
          </div>
          <h1 className="text-2xl font-bold text-white mt-0.5">Enterprise Governance, Risk &amp; Compliance Executive Dashboard</h1>
          <p className="text-xs text-slate-400 mt-1">
            All metrics dynamically derived from interconnected Objectives, Processes, SOC Assets, Risks, Controls, 9 Frameworks, Evidence, Audits &amp; Vendors.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setGraphAnchor({ type: 'RISK', id: topRisks[0]?.id || 'rsk-1' })}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white"
          >
            <Network className="w-3.5 h-3.5" />
            Explore 16-Stage GRC Graph
          </button>
          <button
            type="button"
            onClick={() => exportPack('PDF')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
          >
            <Download className="w-3.5 h-3.5 text-cyan-400" />
            Board PDF
          </button>
          <button
            type="button"
            onClick={() => exportPack('CSV')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            CSV
          </button>
          <button
            type="button"
            onClick={() => load(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-cyan-400' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* 5 Executive Pillar Metric Strips */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
        <Link to="/grc/governance" className="soc-panel rounded-xl p-4 hover:border-cyan-500/40 transition-colors">
          <div className="flex items-center justify-between text-xs font-bold text-cyan-300 uppercase tracking-wider mb-2">
            <span>Governance</span>
            <Building2 className="w-4 h-4" />
          </div>
          <div className="space-y-1 text-xs">
            <div className="flex justify-between"><span className="text-slate-400">Active Policies</span><span className="font-mono font-bold text-white">{governance.activePolicies}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Pending Approvals</span><span className="font-mono font-bold text-amber-300">{governance.pendingPolicyApprovals}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Overdue Reviews</span><span className="font-mono font-bold text-red-400">{governance.overdueGovernanceReviews}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Decisions Logged</span><span className="font-mono text-emerald-300">{governance.managementDecisions}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Outstanding Actions</span><span className="font-mono text-orange-300">{governance.outstandingActions}</span></div>
          </div>
        </Link>

        <Link to="/grc/risk-register" className="soc-panel rounded-xl p-4 hover:border-red-500/40 transition-colors">
          <div className="flex items-center justify-between text-xs font-bold text-red-300 uppercase tracking-wider mb-2">
            <span>Enterprise Risk</span>
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div className="space-y-1 text-xs">
            <div className="flex justify-between"><span className="text-slate-400">Total Risks (C/H/M/L)</span><span className="font-mono font-bold text-white">{risk.totalRisks} ({risk.criticalRisks}/{risk.highRisks}/{risk.mediumRisks}/{risk.lowRisks})</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Inherent → Residual</span><span className="font-mono font-bold text-cyan-300">{risk.inherentExposure} → {risk.residualExposure}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Outside Appetite (&gt;{risk.appetiteThreshold})</span><span className="font-mono font-bold text-red-400">{risk.risksOutsideAppetite}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Accepted Risks</span><span className="font-mono text-slate-300">{risk.acceptedRisks}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Overdue Treatments</span><span className="font-mono text-orange-300">{risk.overdueTreatments}</span></div>
          </div>
        </Link>

        <Link to="/grc/compliance" className="soc-panel rounded-xl p-4 hover:border-emerald-500/40 transition-colors">
          <div className="flex items-center justify-between text-xs font-bold text-emerald-300 uppercase tracking-wider mb-2">
            <span>Compliance</span>
            <FileCheck2 className="w-4 h-4" />
          </div>
          <div className="space-y-1 text-xs">
            <div className="flex justify-between"><span className="text-slate-400">Applicable Frameworks</span><span className="font-mono font-bold text-white">{compliance.applicableFrameworks}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Verified Coverage</span><span className="font-mono font-bold text-emerald-300">{compliance.complianceCoveragePct}%</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Controls (Eff/Part/Ineff)</span><span className="font-mono text-slate-200">{compliance.compliantControls}/{compliance.partiallyCompliantControls}/{compliance.nonCompliantControls}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Missing / Expired Evidence</span><span className="font-mono text-amber-300">{compliance.missingEvidence}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Active Assessments</span><span className="font-mono text-cyan-300">{compliance.upcomingAssessments}</span></div>
          </div>
        </Link>

        <Link to="/grc/audits" className="soc-panel rounded-xl p-4 hover:border-amber-500/40 transition-colors">
          <div className="flex items-center justify-between text-xs font-bold text-amber-300 uppercase tracking-wider mb-2">
            <span>Audit Assurance</span>
            <ClipboardList className="w-4 h-4" />
          </div>
          <div className="space-y-1 text-xs">
            <div className="flex justify-between"><span className="text-slate-400">Active Audits</span><span className="font-mono font-bold text-white">{audit.activeAudits}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Open Findings</span><span className="font-mono font-bold text-amber-300">{audit.openAuditFindings}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Critical Findings</span><span className="font-mono font-bold text-red-400">{audit.criticalAuditFindings}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Overdue Remediation</span><span className="font-mono text-orange-300">{audit.overdueRemediation}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Audit Completion</span><span className="font-mono text-emerald-300">{audit.auditCompletionPct}%</span></div>
          </div>
        </Link>

        <Link to="/grc/vendors" className="soc-panel rounded-xl p-4 hover:border-purple-500/40 transition-colors">
          <div className="flex items-center justify-between text-xs font-bold text-purple-300 uppercase tracking-wider mb-2">
            <span>Third-Party Risk</span>
            <Building2 className="w-4 h-4" />
          </div>
          <div className="space-y-1 text-xs">
            <div className="flex justify-between"><span className="text-slate-400">Total Vendors</span><span className="font-mono font-bold text-white">{thirdParty.totalVendors}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Critical / High-Risk</span><span className="font-mono font-bold text-red-400">{thirdParty.criticalVendors} / {thirdParty.highRiskVendors}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Pending Assessments</span><span className="font-mono text-amber-300">{thirdParty.pendingAssessments}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Expiring Certs (&lt;30d)</span><span className="font-mono text-orange-300">{thirdParty.expiringCertifications}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Overdue Reviews</span><span className="font-mono text-red-400">{thirdParty.overdueVendorReviews}</span></div>
          </div>
        </Link>
      </div>

      {/* Primary Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="soc-panel rounded-xl p-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-300 mb-2">5×5 Enterprise Risk Heatmap (Residual)</h2>
          <EChartBox option={heatmapOption} height={240} />
        </div>
        <div className="soc-panel rounded-xl p-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-300 mb-2">Risk Exposure Trend (Inherent vs. Residual vs. Appetite)</h2>
          <EChartBox option={riskTrendOption} height={240} />
        </div>
        <div className="soc-panel rounded-xl p-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-300 mb-2">Compliance Coverage Across 9 Frameworks</h2>
          <EChartBox option={complianceOption} height={240} />
        </div>
      </div>

      {/* Secondary Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="soc-panel rounded-xl p-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-300 mb-2">Control Effectiveness Breakdown</h2>
          <EChartBox option={controlOption} height={225} />
        </div>
        <div className="soc-panel rounded-xl p-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-300 mb-2">Audit Findings Trend &amp; Remediation Progress</h2>
          <EChartBox option={auditTrendOption} height={225} />
        </div>
        <div className="soc-panel rounded-xl p-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-300 mb-2">GRC Program Maturity Radar (CMMI 1–5)</h2>
          <EChartBox option={radarOption} height={225} />
        </div>
      </div>

      {/* Interactive Risk-to-Graph Table & Executive Action List */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className="soc-panel rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-300">
              Interconnected Enterprise Risks (Click Any Risk to Open 16-Stage Graph)
            </h2>
            <Link to="/grc/risk-register" className="text-xs text-cyan-400 hover:underline inline-flex items-center gap-1">
              Full Register <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="space-y-2">
            {topRisks.map((r: any) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setGraphAnchor({ type: 'RISK', id: r.id })}
                className="w-full text-left p-3 rounded-lg bg-slate-900/80 border border-slate-800 hover:border-cyan-500/50 transition-colors flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-mono font-bold text-cyan-400">{r.risk_code}</span>
                    <span className="font-semibold text-white truncate">{r.title}</span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Owner: {r.owner} · Inherent {r.inherentScore} → Residual {r.residualScore} (Eff {r.controlEffectivenessPct}%)
                  </div>
                </div>
                <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold shrink-0 ${
                  r.outsideAppetite ? 'bg-red-500/20 text-red-300 border border-red-500/40' : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
                }`}>
                  {r.outsideAppetite ? `OUTSIDE APPETITE (${r.residualScore})` : `IN APPETITE (${r.residualScore})`}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="soc-panel rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-amber-300">Executive Action List</h2>
            <Link to="/grc/issues" className="text-xs text-cyan-400 hover:underline inline-flex items-center gap-1">
              All Issues <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="space-y-2">
            {executiveActions.map((act: any) => (
              <Link
                key={act.id}
                to={act.route}
                className="block p-3 rounded-lg bg-slate-900/80 border border-slate-800 hover:border-amber-500/40 transition-colors"
              >
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="font-mono text-amber-300 font-bold">{act.code} · {act.type}</span>
                  <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${act.severity === 'CRITICAL' ? 'bg-red-500/20 text-red-300' : 'bg-orange-500/20 text-orange-300'}`}>
                    {act.severity}
                  </span>
                </div>
                <div className="text-xs font-semibold text-white mt-1">{act.title}</div>
                <div className="text-[11px] text-slate-400 mt-0.5">Owner: {act.owner} · Due: {act.dueDate} · Status: {act.status}</div>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {graphAnchor && (
        <GrcRelationshipDrawer
          entityType={graphAnchor.type}
          entityId={graphAnchor.id}
          onClose={() => setGraphAnchor(null)}
        />
      )}
    </div>
  );
};
