import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Download, CheckCircle2, Lock, Unlock, AlertTriangle } from 'lucide-react';
import { apiFetch, downloadAcademyPrepReport } from '../../api/client';
import { EChartBox } from '../../components/EChartBox';

export const AcademyAssessmentPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    apiFetch('/academy/overview').then(setData);
  }, []);

  const exportPdf = async () => {
    setExporting(true);
    try {
      await downloadAcademyPrepReport();
    } finally {
      setExporting(false);
    }
  };

  if (!data) return <div className="p-8 text-sm text-slate-400">Computing SOC Leadership Competency Assessment...</div>;

  const { summary, levels, moduleStats, weakAreas, recentInterviewSessions } = data;

  const competencyBarOption = {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis' },
    grid: { left: 110, right: 24, top: 16, bottom: 24 },
    xAxis: { type: 'value', max: 100, axisLabel: { color: '#94a3b8', formatter: '{value}%' }, splitLine: { lineStyle: { color: '#1e293b' } } },
    yAxis: {
      type: 'category',
      data: ['Technical Competency', 'Leadership Competency', 'Governance Competency', 'Interview Readiness', 'Capstone Performance'],
      axisLabel: { color: '#e2e8f0', fontSize: 11 },
      axisLine: { lineStyle: { color: '#334155' } },
    },
    series: [
      {
        type: 'bar',
        barWidth: 20,
        data: [
          { value: summary.technicalCompetency, itemStyle: { color: '#06b6d4' } },
          { value: summary.leadershipCompetency, itemStyle: { color: '#6366f1' } },
          { value: summary.governanceCompetency, itemStyle: { color: '#10b981' } },
          { value: summary.interviewReadinessScore, itemStyle: { color: '#3b82f6' } },
          { value: summary.capstoneScore, itemStyle: { color: '#f59e0b' } },
        ],
      },
    ],
  };

  return (
    <div className="space-y-5">
      <div className="soc-panel-accent rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-400">
            <Award className="w-4 h-4" />
            SOC LEAD ACADEMY · Leadership Competency Assessment & Personal Preparation Report
          </div>
          <h1 className="text-2xl font-bold text-white mt-0.5">Enterprise Readiness Analytics & Mastery Audit</h1>
          <p className="text-xs text-slate-400 mt-1">
            Evaluates Technical, Leadership, Governance, Interview, and Capstone performance directly from persisted Academy assessments and live SOC LEAD OS operations.
          </p>
        </div>

        <button
          onClick={exportPdf}
          disabled={exporting}
          className="px-4 py-2.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
        >
          <Download className="w-4 h-4" /> {exporting ? 'Exporting PDF...' : 'Download Personal Preparation Report (PDF)'}
        </button>
      </div>

      {/* Competency Chart + Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 soc-panel rounded-xl p-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 mb-2">5-Dimension SOC Operations Lead Competency Profile</h2>
          <EChartBox option={competencyBarOption} height={240} />
        </div>

        <div className="lg:col-span-5 soc-panel rounded-xl p-4 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4" /> Weak Knowledge Areas & Study Plan
          </h2>
          {weakAreas.map((w: any) => (
            <div key={w.moduleId} className="p-2.5 rounded-lg bg-slate-900/75 border border-slate-800 text-xs">
              <div className="flex items-center justify-between font-mono text-[10px]">
                <span className="text-cyan-300">{w.code} · {w.title}</span>
                <span className="text-amber-300">{w.completionPct}%</span>
              </div>
              <div className="text-slate-400 mt-1">{w.recommendation}</div>
            </div>
          ))}
        </div>
      </div>

      {/* 6-Level Progression Audit Table */}
      <div className="soc-panel rounded-xl p-4">
        <h2 className="text-sm font-bold text-white mb-3">6-Level Progression Gating Status</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-[10px] uppercase text-slate-500 border-b border-slate-800">
                <th className="pb-2 pr-3">Level</th>
                <th className="pb-2 pr-3">Status</th>
                <th className="pb-2 pr-3">Concepts</th>
                <th className="pb-2 pr-3">Practical Labs</th>
                <th className="pb-2 pr-3">Avg Quiz</th>
                <th className="pb-2">Progress</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {levels.map((l: any) => (
                <tr key={l.level}>
                  <td className="py-2.5 pr-3">
                    <span className="font-mono text-cyan-300 font-bold mr-2">{l.code}</span>
                    <span className="text-white font-medium">{l.title}</span>
                  </td>
                  <td className="py-2.5 pr-3">
                    <span className={`inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded border ${
                      l.completed ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40' : l.unlocked ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40' : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}>
                      {l.completed ? <CheckCircle2 className="w-3 h-3" /> : l.unlocked ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                      {l.status}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3 font-mono text-slate-300">{l.conceptsDone}/{l.conceptsTotal}</td>
                  <td className="py-2.5 pr-3 font-mono text-slate-300">{l.labsDone}/{l.labsTotal}</td>
                  <td className="py-2.5 pr-3 font-mono text-emerald-400">{l.avgQuizScore}%</td>
                  <td className="py-2.5 w-36">
                    <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                      <div className="h-full bg-cyan-500" style={{ width: `${l.progressPct}%` }} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Per-Module Breakdown & Recent Mock Interviews */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 soc-panel rounded-xl p-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200 mb-3">Module-by-Module Performance Ledger</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-[10px] uppercase text-slate-500 border-b border-slate-800">
                  <th className="pb-2 pr-2">Module</th>
                  <th className="pb-2 pr-2">Domain</th>
                  <th className="pb-2 pr-2">Concepts</th>
                  <th className="pb-2 pr-2">Labs</th>
                  <th className="pb-2 pr-2">Quiz</th>
                  <th className="pb-2">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {moduleStats.map((m: any) => (
                  <tr key={m.moduleId}>
                    <td className="py-2 pr-2"><span className="font-mono text-cyan-300 mr-1.5">{m.code}</span><span className="text-white">{m.title}</span></td>
                    <td className="py-2 pr-2 font-mono text-[10px] text-slate-400">{m.competencyDomain}</td>
                    <td className="py-2 pr-2 font-mono text-slate-300">{m.conceptsCompleted}/{m.conceptsTotal}</td>
                    <td className="py-2 pr-2 font-mono text-slate-300">{m.labsCompleted}/{m.labsTotal}</td>
                    <td className="py-2 pr-2 font-mono text-emerald-400">{m.avgQuizScore}%</td>
                    <td className="py-2"><Link to={`/academy/${m.subsectionSlug}`} className="text-cyan-400 hover:underline">Open</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="xl:col-span-4 soc-panel rounded-xl p-4 space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-300">Recent Mock Interview Runs</h3>
          {recentInterviewSessions.length === 0 ? (
            <div className="text-xs text-slate-500">
              No mock interviews completed yet. <Link to="/academy/interview" className="text-cyan-400 hover:underline">Start one now →</Link>
            </div>
          ) : (
            recentInterviewSessions.map((s: any) => (
              <div key={s.id} className="p-2.5 rounded-lg bg-slate-900/75 border border-slate-800 text-xs">
                <div className="flex justify-between font-mono text-[10px]">
                  <span className="text-cyan-300">{new Date(s.completed_at).toLocaleString()}</span>
                  <span className="text-emerald-400 font-bold">{s.overall_score}%</span>
                </div>
                <div className="text-slate-300 mt-1">{s.feedback_summary}</div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
