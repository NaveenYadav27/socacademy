import React from 'react';
import type { ComputedSla } from '../types';

export const SeverityBadge: React.FC<{ severity: string }> = ({ severity }) => {
  const s = (severity || '').toUpperCase();
  const styles: Record<string, string> = {
    CRITICAL: 'bg-red-500/15 text-red-400 border-red-500/40',
    P1: 'bg-red-500/15 text-red-400 border-red-500/40',
    HIGH: 'bg-orange-500/15 text-orange-400 border-orange-500/40',
    P2: 'bg-orange-500/15 text-orange-400 border-orange-500/40',
    MEDIUM: 'bg-yellow-500/15 text-yellow-300 border-yellow-500/40',
    P3: 'bg-yellow-500/15 text-yellow-300 border-yellow-500/40',
    LOW: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40',
    P4: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider rounded border ${styles[s] || 'bg-slate-700/40 text-slate-300 border-slate-600'}`}>
      {s}
    </span>
  );
};

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const s = (status || '').toUpperCase();
  let cls = 'bg-slate-800 text-slate-300 border-slate-600/60';
  if (['CLOSED', 'RESOLVED', 'VERIFIED', 'COMPLETED', 'ACCEPTED', 'MET', 'HEALTHY', 'AVAILABLE', 'APPROVED'].includes(s)) {
    cls = 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40';
  } else if (['ESCALATED', 'CONTAINMENT', 'BREACHED', 'DENIED', 'REJECTED', 'IN_INCIDENT'].includes(s)) {
    cls = 'bg-red-500/15 text-red-400 border-red-500/40';
  } else if (['INVESTIGATING', 'IN_PROGRESS', 'TRIAGING', 'IN_REMEDIATION', 'SUBMITTED', 'ACTIVE', 'ON_TRACK'].includes(s)) {
    cls = 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40';
  } else if (['NEW', 'OPEN', 'DETECTED', 'AWAITING_APPROVAL', 'AT_RISK', 'EXCEPTION_REQUESTED', 'BUSY', 'PENDING_APPROVAL'].includes(s)) {
    cls = 'bg-amber-500/15 text-amber-300 border-amber-500/40';
  }
  return (
    <span className={`inline-flex items-center px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide rounded border ${cls}`}>
      {s.replace(/_/g, ' ')}
    </span>
  );
};

export const SlaCountdownBadge: React.FC<{ sla?: ComputedSla }> = ({ sla }) => {
  if (!sla) return null;
  if (sla.status === 'MET') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-mono rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
        SLA MET
      </span>
    );
  }
  if (sla.breached) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-mono font-semibold rounded bg-red-500/20 text-red-300 border border-red-500/50">
        BREACHED ({Math.abs(Math.round(sla.remainingMinutes))}m)
      </span>
    );
  }
  if (sla.atRisk) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-mono font-semibold rounded bg-amber-500/20 text-amber-300 border border-amber-500/50">
        AT RISK ({Math.round(sla.remainingMinutes)}m)
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-mono rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/30">
      {Math.round(sla.remainingMinutes)}m left
    </span>
  );
};

export const SimulatedTag: React.FC<{ compact?: boolean }> = ({ compact }) => (
  <span
    title="Simulated operational telemetry record"
    className="inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono uppercase tracking-wider rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/35"
  >
    {compact ? 'SIM' : 'SIMULATED'}
  </span>
);
