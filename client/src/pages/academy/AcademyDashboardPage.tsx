import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  GraduationCap,
  Lock,
  CheckCircle2,
  Unlock,
  ArrowRight,
  FlaskConical,
  MessageSquareText,
  Download,
  AlertTriangle,
} from 'lucide-react';
import { apiFetch, downloadAcademyPrepReport } from '../../api/client';
import { EChartBox } from '../../components/EChartBox';

export const AcademyDashboardPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    apiFetch('/academy/overview').then(setData);
  }, []);

  const exportReport = async () => {
    setDownloading(true);
    try {
      await downloadAcademyPrepReport();
    } finally {
      setDownloading(false);
    }
  };

  if (!data) return <div className="p-8 text-sm text-slate-400">Loading SOC LEAD ACADEMY Learning Dashboard...</div>;

  const { summary, levels, moduleStats, weakAreas } = data;

  const radarOption = {
    backgroundColor: 'transparent',
    tooltip: {},
    radar: {
      indicator: [
        { name: 'Technical Ops', max: 100 },
        { name: 'Leadership', max: 100 },
        { name: 'Governance', max: 100 },
        { name: 'Interview Prep', max: 100 },
        { name: 'Capstone Sim', max: 100 },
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
              summary.technicalCompetency,
              summary.leadershipCompetency,
              summary.governanceCompetency,
              summary.interviewReadinessScore,
              summary.capstoneScore,
            ],
            name: 'SOC Lead Competency',
            areaStyle: { color: 'rgba(6,182,212,0.28)' },
            lineStyle: { color: '#22d3ee' },
            itemStyle: { color: '#22d3ee' },
          },
        ],
      },
    ],
  };

  const moduleBarOption = {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis' },
    grid: { left: 42, right: 16, top: 18, bottom: 48 },
    xAxis: {
      type: 'category',
      data: moduleStats.map((m: any) => m.code.replace('MODULE ', 'M')),
      axisLabel: { color: '#94a3b8', fontSize: 10 },
      axisLine: { lineStyle: { color: '#334155' } },
    },
    yAxis: {
      type: 'value',
      max: 100,
      axisLabel: { color: '#94a3b8', formatter: '{value}%' },
      splitLine: { lineStyle: { color: '#1e293b' } },
    },
    series: [
      {
        name: 'Completion %',
        type: 'bar',
        barWidth: 18,
        data: moduleStats.map((m: any) => ({
          value: m.completionPct,
          itemStyle: { color: m.completed ? '#10b981' : m.completionPct > 0 ? '#06b6d4' : '#334155', borderRadius: [4, 4, 0, 0] },
        })),
      },
    ],
  };

  return (
    <div className="space-y-5">
      {/* Banner */}
      <div className="soc-panel-accent rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-400">
            <GraduationCap className="w-4 h-4" />
            SOC LEAD PREPARATION & LEARNING ACADEMY
          </div>
          <h1 className="text-2xl font-bold text-white mt-0.5">Enterprise SOC Operations Lead Readiness Command</h1>
          <p className="text-xs text-slate-400 mt-1">
            Learn the full 14-module SOC Lead curriculum, interact with live architecture diagrams, execute hands-on labs directly in SOC LEAD OS, pass scored mock interviews, and complete the 12-step Enterprise Capstone.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/academy/labs"
            className="px-3.5 py-2 rounded-md bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <FlaskConical className="w-4 h-4" /> Labs & Capstone
          </Link>
          <Link
            to="/academy/interview"
            className="px-3.5 py-2 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <MessageSquareText className="w-4 h-4" /> Mock Interview
          </Link>
          <button
            onClick={exportReport}
            disabled={downloading}
            className="px-3.5 py-2 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Download className="w-4 h-4" /> {downloading ? 'Generating...' : 'Personal Prep Report (PDF)'}
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-6 gap-3">
        <div className="soc-panel-accent rounded-lg p-3.5">
          <div className="text-[11px] text-cyan-300">Overall Readiness</div>
          <div className="text-2xl font-bold font-mono text-white mt-1">{summary.overallReadinessScore}%</div>
          <div className="text-[10px] text-slate-400 mt-0.5 truncate">{summary.currentLevelTitle}</div>
        </div>
        <div className="soc-panel rounded-lg p-3.5">
          <div className="text-[11px] text-slate-400">Concepts Mastered</div>
          <div className="text-2xl font-bold font-mono text-cyan-300 mt-1">{summary.completedConcepts}/{summary.totalConcepts}</div>
          <div className="text-[10px] text-slate-500 mt-0.5">{summary.conceptCompletionPct}% complete</div>
        </div>
        <div className="soc-panel rounded-lg p-3.5">
          <div className="text-[11px] text-slate-400">Practical Labs Passed</div>
          <div className="text-2xl font-bold font-mono text-emerald-400 mt-1">{summary.completedLabs}/{summary.totalLabs}</div>
          <div className="text-[10px] text-slate-500 mt-0.5">Avg score {summary.avgLabScore}%</div>
        </div>
        <div className="soc-panel rounded-lg p-3.5">
          <div className="text-[11px] text-slate-400">Quiz Assessment Avg</div>
          <div className="text-2xl font-bold font-mono text-white mt-1">{summary.avgQuizScore}%</div>
          <div className="text-[10px] text-slate-500 mt-0.5">Target &gt;= 80%</div>
        </div>
        <div className="soc-panel rounded-lg p-3.5">
          <div className="text-[11px] text-slate-400">Interview Readiness</div>
          <div className="text-2xl font-bold font-mono text-indigo-300 mt-1">{summary.interviewReadinessScore}%</div>
          <div className="text-[10px] text-slate-500 mt-0.5">{summary.interviewSessionsCount} mock runs</div>
        </div>
        <div className="soc-panel rounded-lg p-3.5">
          <div className="text-[11px] text-slate-400">Enterprise Capstone</div>
          <div className="text-2xl font-bold font-mono text-amber-300 mt-1">{summary.capstoneScore}%</div>
          <div className="text-[10px] text-slate-500 mt-0.5">{summary.capstoneStatus}</div>
        </div>
      </div>

      {/* 6-Level Progression Pathway */}
      <div className="soc-panel rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-white">6-Level SOC Lead Mastery Progression</h2>
            <p className="text-xs text-slate-400">Complete required concepts, quizzes, and live practical labs in each level to advance toward Enterprise SOC Lead certification.</p>
          </div>
          <Link to="/academy/assessment" className="text-xs text-cyan-400 hover:underline">Full Competency Assessment →</Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {levels.map((lvl: any) => (
            <div
              key={lvl.level}
              className={`p-3.5 rounded-lg border space-y-2 ${
                lvl.completed
                  ? 'bg-emerald-500/5 border-emerald-500/40'
                  : lvl.unlocked
                    ? 'bg-cyan-500/5 border-cyan-500/35'
                    : 'bg-slate-900/60 border-slate-800 opacity-75'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono font-bold text-cyan-300">{lvl.code}</span>
                <span className={`inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded border ${
                  lvl.completed
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                    : lvl.unlocked
                      ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40'
                      : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}>
                  {lvl.completed ? <CheckCircle2 className="w-3 h-3" /> : lvl.unlocked ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                  {lvl.status}
                </span>
              </div>
              <div className="text-xs font-bold text-white">{lvl.title}</div>
              <p className="text-[11px] text-slate-400 leading-relaxed">{lvl.description}</p>
              <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div className={`h-full ${lvl.completed ? 'bg-emerald-400' : 'bg-cyan-500'}`} style={{ width: `${lvl.progressPct}%` }} />
              </div>
              <div className="flex justify-between text-[10px] font-mono text-slate-400">
                <span>Concepts {lvl.conceptsDone}/{lvl.conceptsTotal}</span>
                <span>Labs {lvl.labsDone}/{lvl.labsTotal}</span>
                <span>Quiz {lvl.avgQuizScore}%</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Analytics Charts + Weak Areas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 soc-panel rounded-xl p-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200 mb-2">5-Pillar Competency Radar</h3>
          <EChartBox option={radarOption} height={240} />
        </div>
        <div className="lg:col-span-5 soc-panel rounded-xl p-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200 mb-2">Module Completion (M00 – M13)</h3>
          <EChartBox option={moduleBarOption} height={240} />
        </div>
        <div className="lg:col-span-3 soc-panel rounded-xl p-4 space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5" /> Priority Focus Areas
          </h3>
          {weakAreas.map((w: any) => (
            <Link
              key={w.moduleId}
              to={`/academy/${w.subsectionSlug}`}
              className="block p-2.5 rounded-lg bg-slate-900/75 border border-slate-800 hover:border-cyan-500/40 text-xs"
            >
              <div className="flex justify-between font-mono text-[10px] text-cyan-300">
                <span>{w.code}</span>
                <span>{w.completionPct}%</span>
              </div>
              <div className="font-semibold text-white mt-0.5">{w.title}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">{w.recommendation}</div>
            </Link>
          ))}
        </div>
      </div>

      {/* Complete 14-Module Interactive Directory */}
      <div className="soc-panel rounded-xl p-4">
        <h2 className="text-sm font-bold text-white mb-3">Complete 14-Module SOC Lead Curriculum Directory</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {data.modules.map((m: any) => {
            const st = moduleStats.find((s: any) => s.moduleId === m.id);
            return (
              <div key={m.id} className="p-3.5 rounded-lg bg-slate-900/75 border border-slate-800 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center justify-between text-[10px] font-mono mb-1">
                    <span className="text-cyan-400 font-bold">{m.code} · LEVEL {m.levelNumber}</span>
                    <span className={st?.completed ? 'text-emerald-400' : 'text-slate-400'}>{st?.completionPct ?? 0}%</span>
                  </div>
                  <h3 className="text-xs font-bold text-white">{m.title}</h3>
                  <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">{m.summary}</p>
                </div>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800">
                  <Link
                    to={`/academy/${m.subsectionSlug}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-300 hover:text-cyan-200"
                  >
                    Study Module <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <Link
                    to={m.linkedOpsRoute}
                    className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700"
                  >
                    Live Ops Tool
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
