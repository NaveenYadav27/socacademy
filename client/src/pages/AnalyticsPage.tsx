import React, { useEffect, useState } from 'react';
import { BarChart3, Lightbulb } from 'lucide-react';
import { apiFetch } from '../api/client';
import { EChartBox } from '../components/EChartBox';
import { SeverityBadge } from '../components/Badges';

export const AnalyticsPage: React.FC = () => {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    apiFetch('/analytics/intelligence').then(setData);
  }, []);

  if (!data) return <div className="p-8 text-sm text-slate-400">Computing SOC Analytics & Operational Intelligence...</div>;

  const detectionOption = {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis' },
    legend: { data: ['True Positives', 'False Positives'], textStyle: { color: '#94a3b8', fontSize: 11 }, top: 0 },
    grid: { left: 36, right: 16, top: 32, bottom: 48 },
    xAxis: { type: 'category', data: data.detectionByTactic.map((d: any) => d.tactic), axisLabel: { color: '#94a3b8', fontSize: 10, rotate: 18 }, axisLine: { lineStyle: { color: '#334155' } } },
    yAxis: { type: 'value', minInterval: 1, axisLabel: { color: '#94a3b8' }, splitLine: { lineStyle: { color: '#1e293b' } } },
    series: [
      { name: 'True Positives', type: 'bar', stack: 'det', data: data.detectionByTactic.map((d: any) => d.truePositive), itemStyle: { color: '#06b6d4' } },
      { name: 'False Positives', type: 'bar', stack: 'det', data: data.detectionByTactic.map((d: any) => d.falsePositive), itemStyle: { color: '#64748b' } },
    ],
  };

  const cloudRiskOption = {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis' },
    grid: { left: 42, right: 16, top: 20, bottom: 48 },
    xAxis: { type: 'category', data: data.cloudRiskTrends.map((c: any) => c.category.replace(/_/g, ' ')), axisLabel: { color: '#94a3b8', fontSize: 9.5, rotate: 15 }, axisLine: { lineStyle: { color: '#334155' } } },
    yAxis: { type: 'value', max: 100, axisLabel: { color: '#94a3b8' }, splitLine: { lineStyle: { color: '#1e293b' } } },
    series: [{ name: 'Avg Risk Score', type: 'bar', barWidth: 24, data: data.cloudRiskTrends.map((c: any) => c.avgRiskScore), itemStyle: { color: '#f97316', borderRadius: [4, 4, 0, 0] } }],
  };

  const vulnOption = {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis' },
    grid: { left: 32, right: 14, top: 20, bottom: 38 },
    xAxis: { type: 'category', data: data.vulnerabilityRemediation.map((v: any) => v.status.replace(/_/g, ' ')), axisLabel: { color: '#94a3b8', fontSize: 10 }, axisLine: { lineStyle: { color: '#334155' } } },
    yAxis: { type: 'value', minInterval: 1, axisLabel: { color: '#94a3b8' }, splitLine: { lineStyle: { color: '#1e293b' } } },
    series: [{ type: 'bar', barWidth: 22, data: data.vulnerabilityRemediation.map((v: any) => v.count), itemStyle: { color: '#8b5cf6', borderRadius: [4, 4, 0, 0] } }],
  };

  const recurrenceOption = {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'item' },
    legend: { bottom: 0, textStyle: { color: '#94a3b8', fontSize: 10 } },
    series: [
      {
        type: 'pie',
        radius: ['42%', '68%'],
        center: ['50%', '43%'],
        label: { show: false },
        data: data.incidentRecurrence.map((r: any) => ({ name: r.scenario.replace(/_/g, ' '), value: r.count })),
      },
    ],
  };

  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-400">
          <BarChart3 className="w-4 h-4" />
          Module 12 · SOC Analytics & Performance Intelligence
        </div>
        <h1 className="text-xl font-bold text-white mt-0.5">Detection Effectiveness, Escalation Quality & Data-Driven Recommendations</h1>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-8 gap-3">
        <div className="soc-panel rounded-lg p-3"><div className="text-[10px] text-slate-400">Detection Precision</div><div className="text-xl font-bold font-mono text-emerald-400 mt-1">{data.summary.detectionPrecisionPct}%</div></div>
        <div className="soc-panel rounded-lg p-3"><div className="text-[10px] text-slate-400">False Positive Rate</div><div className="text-xl font-bold font-mono text-amber-300 mt-1">{data.summary.falsePositiveRatePct}%</div></div>
        <div className="soc-panel rounded-lg p-3"><div className="text-[10px] text-slate-400">Escalation Quality</div><div className="text-xl font-bold font-mono text-cyan-300 mt-1">{data.summary.escalationQualityPct}%</div></div>
        <div className="soc-panel rounded-lg p-3"><div className="text-[10px] text-slate-400">MTTA</div><div className="text-xl font-bold font-mono text-white mt-1">{data.summary.mttaMinutes}m</div></div>
        <div className="soc-panel rounded-lg p-3"><div className="text-[10px] text-slate-400">MTTR</div><div className="text-xl font-bold font-mono text-white mt-1">{data.summary.mttrMinutes}m</div></div>
        <div className="soc-panel rounded-lg p-3"><div className="text-[10px] text-slate-400">SLA Compliance</div><div className="text-xl font-bold font-mono text-emerald-400 mt-1">{data.summary.slaCompliancePct}%</div></div>
        <div className="soc-panel rounded-lg p-3"><div className="text-[10px] text-slate-400">Cloud Posture</div><div className="text-xl font-bold font-mono text-orange-300 mt-1">{data.summary.cloudPostureScore}/100</div></div>
        <div className="soc-panel rounded-lg p-3"><div className="text-[10px] text-slate-400">Runbook Runs</div><div className="text-xl font-bold font-mono text-indigo-300 mt-1">{data.summary.totalRunbookExecutions}</div></div>
      </div>

      {/* Data-Driven Improvement Recommendations */}
      <div className="soc-panel-accent rounded-xl p-4 space-y-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
          <Lightbulb className="w-4 h-4" /> Data-Driven Operational Improvement Recommendations (Generated From Live DB State)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {data.recommendations.map((rec: any, i: number) => (
            <div key={i} className="p-3 rounded-lg bg-slate-900/80 border border-slate-800 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white">{rec.area}</span>
                <SeverityBadge severity={rec.priority} />
              </div>
              <div className="text-xs text-amber-300/90">{rec.finding}</div>
              <div className="text-xs text-slate-300">→ {rec.recommendation}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="soc-panel rounded-xl p-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200 mb-2">Detection Effectiveness by MITRE ATT&CK Tactic</h3>
          <EChartBox option={detectionOption} height={240} />
        </div>
        <div className="soc-panel rounded-xl p-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200 mb-2">Cloud Risk Severity by Wiz Category</h3>
          <EChartBox option={cloudRiskOption} height={240} />
        </div>
        <div className="soc-panel rounded-xl p-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200 mb-2">Vulnerability Remediation Funnel</h3>
          <EChartBox option={vulnOption} height={230} />
        </div>
        <div className="soc-panel rounded-xl p-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200 mb-2">Incident Recurrence by Threat Scenario</h3>
          <EChartBox option={recurrenceOption} height={230} />
        </div>
      </div>

      {/* Runbook Effectiveness Table */}
      <div className="soc-panel rounded-xl p-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200 mb-3">Runbook Effectiveness & Automation Velocity</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-[10px] uppercase text-slate-500 border-b border-slate-800">
                <th className="pb-2 pr-3">Code</th>
                <th className="pb-2 pr-3">Runbook</th>
                <th className="pb-2 pr-3">Category</th>
                <th className="pb-2 pr-3">Avg Exec Time</th>
                <th className="pb-2 pr-3">Success Rate</th>
                <th className="pb-2">Tracked Runs</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {data.runbookEffectiveness.map((rb: any) => (
                <tr key={rb.code}>
                  <td className="py-2 pr-3 font-mono text-cyan-300">{rb.code}</td>
                  <td className="py-2 pr-3 text-white font-medium">{rb.title}</td>
                  <td className="py-2 pr-3 text-slate-400">{rb.category}</td>
                  <td className="py-2 pr-3 font-mono text-slate-300">{rb.avgExecutionMinutes} min</td>
                  <td className="py-2 pr-3 font-mono text-emerald-400">{rb.successRate}%</td>
                  <td className="py-2 font-mono text-cyan-300">{rb.executionsCount} ({rb.completedOrApproved} approved/done)</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
