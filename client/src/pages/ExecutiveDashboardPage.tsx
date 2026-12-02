import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldAlert,
  Activity,
  Flame,
  Clock,
  CheckCircle2,
  AlertOctagon,
  Bug,
  Users,
  RefreshCw,
  RotateCcw,
  Play,
  Pause,
  Zap,
  ShieldCheck,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { EChartBox } from '../components/EChartBox';
import { SeverityBadge, StatusBadge, SimulatedTag } from '../components/Badges';

export const ExecutiveDashboardPage: React.FC = () => {
  const { can, refreshTopbar } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [lastSynced, setLastSynced] = useState<string>('');
  const [noticeMsg, setNoticeMsg] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [triggering, setTriggering] = useState(false);

  const loadData = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    setErrorMsg('');
    try {
      const res = await apiFetch('/dashboard/executive');
      setData(res);
      setLastSynced(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      if (isManual) {
        await refreshTopbar();
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to refresh Executive SOC telemetry.');
    } finally {
      setLoading(false);
      if (isManual) setRefreshing(false);
    }
  }, [refreshTopbar]);

  useEffect(() => {
    loadData(false);
    const id = setInterval(() => loadData(false), 15000);
    return () => clearInterval(id);
  }, [loadData]);

  const toggleSimulation = async () => {
    if (!data?.simulation) return;
    const ep = data.simulation.isRunning ? '/simulation/pause' : '/simulation/start';
    await apiFetch(ep, { method: 'POST', body: JSON.stringify({}) });
    await loadData();
    await refreshTopbar();
  };

  const triggerEvent = async () => {
    setTriggering(true);
    setErrorMsg('');
    setNoticeMsg('');
    try {
      await apiFetch('/simulation/trigger', { method: 'POST', body: JSON.stringify({ scenario: 'AWS_IAM_COMPROMISE' }) });
      await loadData(false);
      await refreshTopbar();
      setNoticeMsg('Injected simulated AWS IAM Compromise scenario into live operational queues.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to inject simulated scenario.');
    } finally {
      setTriggering(false);
    }
  };

  const resetCommandCenter = async () => {
    const confirmed = window.confirm(
      'Reset Executive SOC Command Center to the clean enterprise baseline?\n\nThis restores all simulated alerts, incidents, cloud findings, vulnerabilities, SLAs, handovers, and GRC KPIs while preserving your login session and Academy/Tooling Lab progress.'
    );
    if (!confirmed) return;

    setResetting(true);
    setErrorMsg('');
    setNoticeMsg('');
    try {
      await apiFetch('/simulation/reset', { method: 'POST', body: JSON.stringify({}) });
      await loadData(false);
      await refreshTopbar();
      setNoticeMsg('Executive Command Center reset to clean enterprise baseline. All operational queues, SLAs, and GRC KPIs restored.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to reset Command Center.');
    } finally {
      setResetting(false);
    }
  };

  if (loading || !data) {
    return <div className="p-8 text-sm text-slate-400">Calculating Executive SOC Command Center telemetry...</div>;
  }

  const { kpis, grcKpis, charts, realtimeFeed, analystLeaderboard, teamWorkload, operationalHealth, simulation } = data;

  const alertTrendOption = {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis' },
    legend: { data: ['Total Alerts', 'Critical/High', 'False Positives'], textStyle: { color: '#94a3b8', fontSize: 11 }, top: 0 },
    grid: { left: 36, right: 16, top: 34, bottom: 26 },
    xAxis: { type: 'category', data: charts.alertTrend.map((b: any) => b.label), axisLabel: { color: '#94a3b8', fontSize: 11 }, axisLine: { lineStyle: { color: '#334155' } } },
    yAxis: { type: 'value', axisLabel: { color: '#94a3b8', fontSize: 11 }, splitLine: { lineStyle: { color: '#1e293b' } } },
    series: [
      { name: 'Total Alerts', type: 'line', smooth: true, data: charts.alertTrend.map((b: any) => b.total), itemStyle: { color: '#06b6d4' }, areaStyle: { color: 'rgba(6,182,212,0.15)' } },
      { name: 'Critical/High', type: 'line', smooth: true, data: charts.alertTrend.map((b: any) => b.criticalHigh), itemStyle: { color: '#ef4444' } },
      { name: 'False Positives', type: 'bar', barWidth: 10, data: charts.alertTrend.map((b: any) => b.falsePositive), itemStyle: { color: '#64748b' } },
    ],
  };

  const severityOption = {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'item' },
    legend: { bottom: 0, textStyle: { color: '#94a3b8', fontSize: 11 } },
    series: [
      {
        name: 'Severity Distribution',
        type: 'pie',
        radius: ['48%', '72%'],
        center: ['50%', '44%'],
        label: { show: false },
        data: charts.severityDistribution.map((s: any) => ({
          name: s.severity,
          value: s.alerts + s.incidents,
          itemStyle: {
            color: s.severity === 'CRITICAL' ? '#ef4444' : s.severity === 'HIGH' ? '#f97316' : s.severity === 'MEDIUM' ? '#eab308' : '#10b981',
          },
        })),
      },
    ],
  };

  const lifecycleOption = {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis' },
    grid: { left: 32, right: 14, top: 18, bottom: 52 },
    xAxis: {
      type: 'category',
      data: charts.incidentLifecycle.map((i: any) => i.stage.replace(/_/g, '\n')),
      axisLabel: { color: '#94a3b8', fontSize: 9.5, interval: 0 },
      axisLine: { lineStyle: { color: '#334155' } },
    },
    yAxis: { type: 'value', minInterval: 1, axisLabel: { color: '#94a3b8', fontSize: 11 }, splitLine: { lineStyle: { color: '#1e293b' } } },
    series: [{ type: 'bar', barWidth: 20, data: charts.incidentLifecycle.map((i: any) => i.count), itemStyle: { color: '#3b82f6', borderRadius: [4, 4, 0, 0] } }],
  };

  const slaChartOption = {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis' },
    grid: { left: 38, right: 16, top: 20, bottom: 26 },
    xAxis: { type: 'category', data: charts.slaByPriority.map((s: any) => s.priority), axisLabel: { color: '#94a3b8' }, axisLine: { lineStyle: { color: '#334155' } } },
    yAxis: { type: 'value', max: 100, axisLabel: { color: '#94a3b8', formatter: '{value}%' }, splitLine: { lineStyle: { color: '#1e293b' } } },
    series: [
      {
        name: 'SLA Compliance %',
        type: 'bar',
        barWidth: 26,
        data: charts.slaByPriority.map((s: any) => ({
          value: s.compliance,
          itemStyle: { color: s.compliance >= 90 ? '#10b981' : s.compliance >= 75 ? '#f59e0b' : '#ef4444', borderRadius: [4, 4, 0, 0] },
        })),
      },
    ],
  };

  const postureOption = {
    backgroundColor: 'transparent',
    tooltip: {},
    radar: {
      indicator: [
        { name: 'Cloud Posture', max: 100 },
        { name: 'Vuln Hygiene', max: 100 },
        { name: 'SLA Health', max: 100 },
        { name: 'Detection Precision', max: 100 },
      ],
      axisName: { color: '#94a3b8', fontSize: 10 },
      splitArea: { areaStyle: { color: ['rgba(15,23,42,0.5)', 'rgba(30,41,59,0.4)'] } },
      splitLine: { lineStyle: { color: '#334155' } },
    },
    series: [
      {
        type: 'radar',
        data: [
          {
            value: [
              charts.securityPosture.cloudPostureScore,
              charts.securityPosture.vulnHygieneScore,
              charts.securityPosture.slaHealthScore,
              charts.securityPosture.detectionPrecisionScore,
            ],
            name: 'Enterprise Posture',
            areaStyle: { color: 'rgba(6, 182, 212, 0.28)' },
            lineStyle: { color: '#22d3ee' },
            itemStyle: { color: '#22d3ee' },
          },
        ],
      },
    ],
  };

  const riskColor = kpis.currentSecurityRiskScore >= 75 ? 'text-red-400' : kpis.currentSecurityRiskScore >= 50 ? 'text-orange-400' : 'text-emerald-400';

  return (
    <div className="space-y-5">
      {/* Command Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-400">
            <ShieldAlert className="w-4 h-4" />
            Module 01 · Executive SOC Command Center
            <SimulatedTag />
          </div>
          <h1 className="text-2xl font-bold text-white mt-0.5">24×7 Security Operations Overview</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {can('simulation:control') && (
            <>
              <button
                onClick={toggleSimulation}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors ${
                  simulation?.isRunning
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25'
                    : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25'
                }`}
              >
                {simulation?.isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {simulation?.isRunning ? 'Pause Simulation' : 'Start Live Simulation'}
              </button>
              <button
                onClick={triggerEvent}
                disabled={triggering}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white transition-colors disabled:opacity-50"
              >
                <Zap className="w-3.5 h-3.5" />
                {triggering ? 'Generating...' : 'Inject AWS IAM Scenario'}
              </button>
              <button
                type="button"
                onClick={resetCommandCenter}
                disabled={resetting}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40 transition-colors disabled:opacity-50"
                title="Reset all operational queues, SLAs, incidents, and GRC KPIs back to clean baseline"
              >
                <RotateCcw className={`w-3.5 h-3.5 ${resetting ? 'animate-spin' : ''}`} />
                {resetting ? 'Resetting...' : 'Reset Command Center'}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => loadData(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 disabled:opacity-60 transition-colors"
            title={lastSynced ? `Last synced at ${lastSynced}` : 'Refresh live SOC telemetry'}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-cyan-400' : ''}`} />
            {refreshing ? 'Refreshing...' : lastSynced ? `Refresh (${lastSynced})` : 'Refresh'}
          </button>
        </div>
      </div>

      {noticeMsg && (
        <div className="px-4 py-2.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-300 flex items-center justify-between gap-2">
          <span>{noticeMsg}</span>
          <button type="button" onClick={() => setNoticeMsg('')} className="text-emerald-400 hover:text-emerald-200 font-mono text-[10px]">
            DISMISS
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="px-4 py-2.5 rounded-lg bg-red-500/15 border border-red-500/40 text-xs text-red-300">
          {errorMsg}
        </div>
      )}

      {/* Executive GRC — Governance, Risk & Compliance KPI Panel */}
      {grcKpis && (
        <div className="soc-panel rounded-xl p-4 border-cyan-500/30">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                GRC — Governance, Risk &amp; Compliance Live Scorecard
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-400">
              <span>Audit Events: <strong className="text-slate-200">{grcKpis.auditEventsLogged}</strong></span>
              <span>|</span>
              <span>Open Governance Actions: <strong className="text-amber-300">{grcKpis.governanceActionsOpen}</strong></span>
              <span>|</span>
              <span>Active Exceptions: <strong className="text-amber-300">{grcKpis.policyExceptions}</strong></span>
            </div>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {grcKpis.frameworks.map((fw: any) => (
              <Link
                key={fw.code}
                to="/client"
                className="rounded-lg bg-slate-900/80 border border-slate-800 hover:border-cyan-500/40 p-3 transition-colors"
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-slate-200">{fw.name}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded font-mono text-[9px] font-bold ${
                      fw.status === 'COMPLIANT'
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
                        : fw.status === 'AT_RISK'
                          ? 'bg-amber-500/15 text-amber-300 border border-amber-500/35'
                          : 'bg-red-500/15 text-red-300 border border-red-500/35'
                    }`}
                  >
                    {fw.status}
                  </span>
                </div>
                <div className="mt-2 flex items-end justify-between">
                  <span className="text-xl font-bold font-mono text-white">{fw.scorePct}%</span>
                  <span className="text-[10px] text-slate-500 font-mono">{fw.code}</span>
                </div>
                <div className="mt-2 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      fw.status === 'COMPLIANT' ? 'bg-emerald-400' : fw.status === 'AT_RISK' ? 'bg-amber-400' : 'bg-red-400'
                    }`}
                    style={{ width: `${Math.min(100, fw.scorePct)}%` }}
                  />
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* KPI Strip — 14 Required Live Operational Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3">
        <div className="soc-panel rounded-lg p-3.5">
          <div className="text-[11px] text-slate-400">Total Alerts</div>
          <div className="text-2xl font-bold font-mono text-white mt-1">{kpis.totalAlerts}</div>
          <div className="text-[10px] text-slate-500 mt-0.5">{kpis.openAlerts} currently open</div>
        </div>
        <div className="soc-panel rounded-lg p-3.5 border-red-500/30">
          <div className="text-[11px] text-red-400">Critical / High Alerts</div>
          <div className="text-2xl font-bold font-mono text-red-400 mt-1">
            {kpis.criticalAlerts} <span className="text-lg text-orange-400">/ {kpis.highAlerts}</span>
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">Open priority queue</div>
        </div>
        <div className="soc-panel rounded-lg p-3.5">
          <div className="text-[11px] text-slate-400 flex items-center justify-between">
            <span>Open Incidents</span>
            <Flame className="w-3.5 h-3.5 text-red-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-white mt-1">{kpis.openIncidents}</div>
          <div className="text-[10px] text-red-400 mt-0.5">{kpis.p1Incidents} active P1 critical</div>
        </div>
        <div className="soc-panel rounded-lg p-3.5">
          <div className="text-[11px] text-slate-400">Investigations / Unassigned</div>
          <div className="text-2xl font-bold font-mono text-cyan-300 mt-1">
            {kpis.activeInvestigations} <span className="text-lg text-amber-300">/ {kpis.unassignedTickets}</span>
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">Live DB ticket ownership</div>
        </div>
        <div className="soc-panel rounded-lg p-3.5">
          <div className="text-[11px] text-slate-400 flex items-center justify-between">
            <span>SLA Compliance</span>
            <Clock className="w-3.5 h-3.5 text-cyan-400" />
          </div>
          <div className={`text-2xl font-bold font-mono mt-1 ${kpis.slaCompliancePct >= 90 ? 'text-emerald-400' : 'text-orange-400'}`}>
            {kpis.slaCompliancePct}%
          </div>
          <div className="text-[10px] text-red-400 mt-0.5">{kpis.slaBreaches} breached · {kpis.slaAtRisk} at risk</div>
        </div>
        <div className="soc-panel rounded-lg p-3.5">
          <div className="text-[11px] text-slate-400">MTTA / MTTR</div>
          <div className="text-xl font-bold font-mono text-white mt-1">
            {kpis.mttaMinutes}m <span className="text-slate-500">/</span> {kpis.mttrMinutes}m
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">Calculated from timestamps</div>
        </div>
        <div className="soc-panel-accent rounded-lg p-3.5">
          <div className="text-[11px] text-cyan-300 flex items-center justify-between">
            <span>Security Risk Score</span>
            <AlertOctagon className="w-3.5 h-3.5 text-orange-400" />
          </div>
          <div className={`text-2xl font-bold font-mono mt-1 ${riskColor}`}>{kpis.currentSecurityRiskScore}/100</div>
          <div className="text-[10px] text-slate-400 mt-0.5">
            {kpis.vulnsAwaitingRemediation} vulns · {kpis.availableAnalysts}/{kpis.totalAnalysts} analysts
          </div>
        </div>
      </div>

      {/* Operational Health Indicators Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="soc-panel rounded-lg px-4 py-3 flex items-center justify-between">
          <div>
            <div className="text-[11px] text-slate-400">Sumo Logic SIEM Pipeline</div>
            <div className="text-xs font-semibold text-emerald-400 mt-0.5">
              {operationalHealth.siemIngestion.status} · {operationalHealth.siemIngestion.latencyMs}ms ({operationalHealth.siemIngestion.mode})
            </div>
          </div>
          <Activity className="w-5 h-5 text-emerald-400" />
        </div>
        <div className="soc-panel rounded-lg px-4 py-3 flex items-center justify-between">
          <div>
            <div className="text-[11px] text-slate-400">AWS CloudTrail & Wiz Posture</div>
            <div className="text-xs font-semibold text-orange-300 mt-0.5">
              Score {kpis.cloudPostureScore}/100 · {operationalHealth.cloudTrailWiz.openCritical} Critical Open
            </div>
          </div>
          <ShieldAlert className="w-5 h-5 text-orange-400" />
        </div>
        <div className="soc-panel rounded-lg px-4 py-3 flex items-center justify-between">
          <div>
            <div className="text-[11px] text-slate-400">Vulnerability Remediation SLA</div>
            <div className="text-xs font-semibold text-amber-300 mt-0.5">
              {kpis.vulnsAwaitingRemediation} Awaiting Fix · {kpis.overdueVulns} Overdue
            </div>
          </div>
          <Bug className="w-5 h-5 text-amber-400" />
        </div>
        <div className="soc-panel rounded-lg px-4 py-3 flex items-center justify-between">
          <div>
            <div className="text-[11px] text-slate-400">24×7 India + US Coverage</div>
            <div className="text-xs font-semibold text-cyan-300 mt-0.5">
              {operationalHealth.indiaShiftCoverage.status} ({operationalHealth.indiaShiftCoverage.activeCount} India Active)
            </div>
          </div>
          <Users className="w-5 h-5 text-cyan-400" />
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 soc-panel rounded-xl p-4">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">Alert Volume & Threat Trend (24h)</h2>
            <span className="text-[10px] font-mono text-slate-500">Live DB Timestamps</span>
          </div>
          <EChartBox option={alertTrendOption} height={230} />
        </div>
        <div className="lg:col-span-3 soc-panel rounded-xl p-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 mb-2">Severity Distribution</h2>
          <EChartBox option={severityOption} height={230} />
        </div>
        <div className="lg:col-span-3 soc-panel rounded-xl p-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 mb-2">Security Posture Overview</h2>
          <EChartBox option={postureOption} height={230} />
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 soc-panel rounded-xl p-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 mb-2">Incident Lifecycle Distribution</h2>
          <EChartBox option={lifecycleOption} height={220} />
        </div>
        <div className="lg:col-span-5 soc-panel rounded-xl p-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 mb-2">SLA Compliance by Priority Tier</h2>
          <EChartBox option={slaChartOption} height={220} />
        </div>
      </div>

      {/* Bottom Row: Real-time Alert Feed + Team Workload + Leaderboard */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-7 soc-panel rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-300">Real-Time SIEM Alert Activity Feed</h2>
            <Link to="/siem" className="text-xs text-cyan-400 hover:underline">Open SIEM Operations →</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-[10px] uppercase tracking-wider text-slate-500 border-b border-slate-800">
                  <th className="pb-2 pr-3">Code</th>
                  <th className="pb-2 pr-3">Alert</th>
                  <th className="pb-2 pr-3">Sev</th>
                  <th className="pb-2 pr-3">Status</th>
                  <th className="pb-2">SLA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {realtimeFeed.slice(0, 8).map((item: any) => (
                  <tr key={item.id} className="hover:bg-slate-800/40">
                    <td className="py-2 pr-3 font-mono text-cyan-300 whitespace-nowrap">{item.alertCode}</td>
                    <td className="py-2 pr-3">
                      <div className="text-slate-100 font-medium line-clamp-1">{item.title}</div>
                      <div className="text-[10px] text-slate-500 font-mono">{item.hostname} · {item.mitreTechnique}</div>
                    </td>
                    <td className="py-2 pr-3"><SeverityBadge severity={item.severity} /></td>
                    <td className="py-2 pr-3"><StatusBadge status={item.status} /></td>
                    <td className="py-2 font-mono text-[11px]">
                      <span className={item.slaStatus === 'BREACHED' ? 'text-red-400' : item.slaStatus === 'AT_RISK' ? 'text-amber-300' : 'text-emerald-400'}>
                        {item.slaStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="xl:col-span-5 soc-panel rounded-xl p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">Analyst Performance & Workload Distribution</h2>
              <Link to="/team" className="text-xs text-cyan-400 hover:underline">Manage Team →</Link>
            </div>
            <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
              {analystLeaderboard.map((a: any) => (
                <div key={a.id} className="p-2.5 rounded-lg bg-slate-900/75 border border-slate-800">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-white">{a.fullName}</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-800 text-cyan-300">{a.tier}</span>
                      <span className="text-[10px] text-slate-500">{a.region}</span>
                    </div>
                    <div className="flex items-center gap-2 font-mono text-[11px]">
                      <span className="text-emerald-400">SLA {a.slaScore}%</span>
                      <StatusBadge status={a.availability} />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${a.overloaded ? 'bg-red-500' : a.utilizationPct >= 70 ? 'bg-amber-400' : 'bg-cyan-500'}`}
                        style={{ width: `${Math.min(100, a.utilizationPct)}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-mono text-slate-400 w-24 text-right">
                      {a.totalAssigned}/{a.maxCapacity} tickets
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-3 pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
            <span className="flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Metrics computed live from SQL records</span>
            <span>{teamWorkload.filter((t: any) => t.overloaded).length} overloaded</span>
          </div>
        </div>
      </div>
    </div>
  );
};
