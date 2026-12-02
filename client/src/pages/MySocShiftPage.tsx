import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardCheck,
  CheckCircle2,
  Circle,
  ArrowRight,
  Flame,
  AlertTriangle,
  ArrowLeftRight,
  ShieldCheck,
  Users,
  RefreshCw,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { SeverityBadge, StatusBadge } from '../components/Badges';

const PHASE_META = [
  { key: 'START_OF_SHIFT', title: 'Phase 1 · Start of Shift (US Morning Takeover)', subtitle: 'Review India handover, P1/P2 queue, SLA risks, and analyst roster.' },
  { key: 'DURING_SHIFT', title: 'Phase 2 · During Shift (Active Command & Escalation)', subtitle: 'Monitor SIEM & AWS/Wiz, approve containment actions, drive remediation & client comms.' },
  { key: 'END_OF_SHIFT', title: 'Phase 3 · End of Shift (US-to-India Transition)', subtitle: 'Verify ownership, compile handover report, log blockers, and obtain India sign-off.' },
];

export const MySocShiftPage: React.FC = () => {
  const { can, refreshTopbar } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastSynced, setLastSynced] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [busyMsg, setBusyMsg] = useState('');

  const loadWorkspace = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    setErrorMsg('');
    try {
      const res = await apiFetch('/shift/workspace');
      setData(res);
      setLastSynced(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      if (isManual) await refreshTopbar();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to refresh MY SOC SHIFT telemetry.');
    } finally {
      setLoading(false);
      if (isManual) setRefreshing(false);
    }
  }, [refreshTopbar]);

  useEffect(() => {
    loadWorkspace(false);
  }, [loadWorkspace]);

  const toggleTask = async (taskId: string) => {
    if (!can('shift:manage')) return;
    await apiFetch(`/shift/tasks/${taskId}/toggle`, { method: 'PATCH' });
    await loadWorkspace();
  };

  const quickAcceptHandover = async (handoverId: string) => {
    setBusyMsg('Accepting India-to-US handover...');
    try {
      await apiFetch(`/handovers/${handoverId}/acknowledge`, {
        method: 'POST',
        body: JSON.stringify({ accept: true, notes: 'Accepted directly from MY SOC SHIFT workspace.' }),
      });
      await loadWorkspace();
      await refreshTopbar();
    } finally {
      setBusyMsg('');
    }
  };

  const quickGenerateEndOfShiftHandover = async () => {
    setBusyMsg('Compiling live US-to-India handover from outstanding records...');
    try {
      await apiFetch('/handovers/generate', {
        method: 'POST',
        body: JSON.stringify({
          direction: 'US_TO_INDIA',
          notes: 'End-of-shift US command handover compiled from MY SOC SHIFT.',
        }),
      });
      await loadWorkspace();
      await refreshTopbar();
    } finally {
      setBusyMsg('');
    }
  };

  if (loading || !data) {
    return <div className="text-slate-400 text-sm p-8">Loading MY SOC SHIFT Command Workspace...</div>;
  }

  const { progress, phases, liveContext } = data;
  const handover = liveContext.latestIncomingHandover;

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="soc-panel-accent rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-cyan-400 text-xs font-mono uppercase tracking-wider mb-1">
            <ClipboardCheck className="w-4 h-4" />
            SOC Lead Daily Operational Playbook
          </div>
          <h1 className="text-2xl font-bold text-white">MY SOC SHIFT — Command Workspace</h1>
          <p className="text-xs text-slate-400 mt-1">
            Structured Start-of-Shift, Active Command, and End-of-Shift execution synced directly to live incidents, alerts, SLAs, and India handovers.
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="min-w-[220px]">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-slate-400 font-medium">Shift Completion</span>
              <span className="font-mono font-bold text-cyan-300">
                {progress.completedTasks}/{progress.totalTasks} ({progress.percent}%)
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden border border-slate-700">
              <div
                className="h-full bg-gradient-to-r from-cyan-500 to-emerald-400 transition-all duration-300"
                style={{ width: `${progress.percent}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => loadWorkspace(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 disabled:opacity-60 transition-colors"
            title={lastSynced ? `Last synced at ${lastSynced}` : 'Refresh live shift telemetry'}
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-cyan-400' : ''}`} />
            <span>{refreshing ? 'Syncing...' : lastSynced ? lastSynced : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="px-4 py-2.5 rounded-lg bg-red-500/15 border border-red-500/40 text-xs text-red-300">
          {errorMsg}
        </div>
      )}

      {busyMsg && (
        <div className="px-4 py-2.5 rounded-lg bg-cyan-500/15 border border-cyan-500/40 text-xs text-cyan-200 font-mono">
          {busyMsg}
        </div>
      )}

      {/* Live Operational Attention Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <Link to="/incidents" className="soc-panel rounded-lg p-3.5 hover:border-red-500/50 transition-colors">
          <div className="text-[11px] text-slate-400 flex items-center justify-between">
            <span>Open P1/P2 Incidents</span>
            <Flame className="w-3.5 h-3.5 text-red-400" />
          </div>
          <div className="text-2xl font-bold text-red-400 mt-1 font-mono">{liveContext.openP1P2Incidents.length}</div>
        </Link>
        <Link to="/siem" className="soc-panel rounded-lg p-3.5 hover:border-amber-500/50 transition-colors">
          <div className="text-[11px] text-slate-400 flex items-center justify-between">
            <span>Unassigned Alerts</span>
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-amber-300 mt-1 font-mono">{liveContext.unassignedAlerts.length}</div>
        </Link>
        <Link to="/sla" className="soc-panel rounded-lg p-3.5 hover:border-orange-500/50 transition-colors">
          <div className="text-[11px] text-slate-400">SLA Breaches / At Risk</div>
          <div className="text-2xl font-bold text-orange-400 mt-1 font-mono">
            {liveContext.kpis.slaBreaches} <span className="text-sm text-amber-300">/ {liveContext.kpis.slaAtRisk}</span>
          </div>
        </Link>
        <Link to="/runbooks" className="soc-panel rounded-lg p-3.5 hover:border-cyan-500/50 transition-colors">
          <div className="text-[11px] text-slate-400 flex items-center justify-between">
            <span>Pending Approvals</span>
            <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold text-cyan-300 mt-1 font-mono">{liveContext.kpis.pendingApprovals}</div>
        </Link>
        <Link to="/team" className="soc-panel rounded-lg p-3.5 hover:border-emerald-500/50 transition-colors">
          <div className="text-[11px] text-slate-400 flex items-center justify-between">
            <span>Active Analysts</span>
            <Users className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-400 mt-1 font-mono">
            {liveContext.availableAnalysts.length}/{liveContext.kpis.totalAnalysts}
          </div>
        </Link>
      </div>

      {/* Main Two-Column Command Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: 3-Phase Interactive Checklist */}
        <div className="xl:col-span-8 space-y-4">
          {PHASE_META.map((phase) => {
            const list = phases[phase.key] || [];
            const doneCount = list.filter((t: any) => t.completed).length;
            return (
              <div key={phase.key} className="soc-panel rounded-xl p-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3">
                  <div>
                    <h2 className="text-sm font-bold text-white">{phase.title}</h2>
                    <p className="text-xs text-slate-400">{phase.subtitle}</p>
                  </div>
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-cyan-300">
                    {doneCount}/{list.length} Done
                  </span>
                </div>

                <div className="space-y-2">
                  {list.map((task: any) => (
                    <div
                      key={task.id}
                      className={`p-3 rounded-lg border flex items-start justify-between gap-3 transition-colors ${
                        task.completed
                          ? 'bg-emerald-500/5 border-emerald-500/25'
                          : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <button
                        onClick={() => toggleTask(task.id)}
                        disabled={!can('shift:manage')}
                        className="flex items-start gap-3 text-left flex-1 disabled:cursor-not-allowed"
                      >
                        {task.completed ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="w-5 h-5 text-slate-500 hover:text-cyan-400 shrink-0 mt-0.5" />
                        )}
                        <div>
                          <div className={`text-xs font-semibold ${task.completed ? 'line-through text-slate-400' : 'text-white'}`}>
                            {task.title}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">{task.description}</div>
                          {task.completed && task.completed_by && (
                            <div className="text-[10px] font-mono text-emerald-400/80 mt-1">
                              Completed by {task.completed_by} · {new Date(task.completed_at).toLocaleTimeString()}
                            </div>
                          )}
                        </div>
                      </button>

                      <Link
                        to={task.linked_module}
                        className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-cyan-500/20 text-[11px] text-cyan-300 border border-slate-700 hover:border-cyan-500/40"
                      >
                        <span>Open</span>
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Right: Live Operational Context Cards */}
        <div className="xl:col-span-4 space-y-4">
          {/* Incoming India Handover Card */}
          <div className="soc-panel rounded-xl p-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                <ArrowLeftRight className="w-4 h-4" />
                Incoming Shift Handover
              </h3>
              {handover && <StatusBadge status={handover.status} />}
            </div>
            {handover ? (
              <div className="space-y-3 text-xs">
                <div className="font-mono text-slate-300">{handover.handover_code}</div>
                <p className="text-slate-400 leading-relaxed">{handover.summary_text}</p>
                <div className="text-[11px] text-slate-400">
                  Outgoing: <span className="text-white">{handover.outgoing_name}</span> → Incoming: <span className="text-white">{handover.incoming_name}</span>
                </div>
                <div className="flex gap-2">
                  {handover.status !== 'ACCEPTED' && can('handovers:manage') && (
                    <button
                      onClick={() => quickAcceptHandover(handover.id)}
                      className="flex-1 py-1.5 px-3 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs"
                    >
                      Accept Shift Handover
                    </button>
                  )}
                  <Link
                    to="/handovers"
                    className="py-1.5 px-3 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs"
                  >
                    Full Brief
                  </Link>
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-500">No handovers logged yet.</div>
            )}
          </div>

          {/* Open P1/P2 Incidents Queue */}
          <div className="soc-panel rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-red-400">Active P1 / P2 Incidents</h3>
              <Link to="/incidents" className="text-[11px] text-cyan-400 hover:underline">Command Center →</Link>
            </div>
            <div className="space-y-2">
              {liveContext.openP1P2Incidents.map((inc: any) => (
                <Link
                  key={inc.id}
                  to="/incidents"
                  className="block p-2.5 rounded-lg bg-slate-900/75 border border-slate-800 hover:border-red-500/40"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-mono text-[11px] text-cyan-300">{inc.incident_code}</span>
                    <div className="flex items-center gap-1.5">
                      <SeverityBadge severity={inc.priority} />
                      <StatusBadge status={inc.status} />
                    </div>
                  </div>
                  <div className="text-xs text-white font-medium line-clamp-1">{inc.title}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{inc.affected_asset}</div>
                </Link>
              ))}
            </div>
          </div>

          {/* Unassigned Alerts Requiring Immediate Triage */}
          <div className="soc-panel rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">Unassigned SIEM Alerts</h3>
              <Link to="/siem" className="text-[11px] text-cyan-400 hover:underline">Assign in SIEM →</Link>
            </div>
            {liveContext.unassignedAlerts.length === 0 ? (
              <div className="text-xs text-emerald-400">All open alerts currently have assigned owners.</div>
            ) : (
              <div className="space-y-2">
                {liveContext.unassignedAlerts.map((a: any) => (
                  <div key={a.id} className="p-2.5 rounded-lg bg-slate-900/75 border border-amber-500/25">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono text-[11px] text-slate-300">{a.alert_code}</span>
                      <SeverityBadge severity={a.severity} />
                    </div>
                    <div className="text-xs text-white">{a.title}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* End of Shift Action Trigger */}
          {can('handovers:manage') && (
            <div className="soc-panel-accent rounded-xl p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-300 mb-1.5">End-of-Shift Automation</h3>
              <p className="text-[11px] text-slate-400 mb-3">
                Automatically compile all open P1/P2 incidents, unresolved alerts, SLA risks, overdue vulnerabilities, and client dependencies into a US-to-India handover record.
              </p>
              <button
                onClick={quickGenerateEndOfShiftHandover}
                className="w-full py-2 px-3 rounded-md bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold transition-colors"
              >
                Generate Live US → India Handover Now
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
