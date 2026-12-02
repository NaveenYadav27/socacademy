import React, { useEffect, useState, useCallback } from 'react';
import { ShieldCheck, RefreshCw } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/Badges';

export const AuditRbacPage: React.FC = () => {
  const { user, can, refreshTopbar } = useAuth();
  const [logs, setLogs] = useState<any[]>([]);
  const [rbac, setRbac] = useState<any>(null);
  const [entityFilter, setEntityFilter] = useState('ALL');
  const [outcomeFilter, setOutcomeFilter] = useState('ALL');
  const [refreshing, setRefreshing] = useState(false);
  const [lastSynced, setLastSynced] = useState('');
  const [msg, setMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const load = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    setErrorMsg('');
    try {
      const params = new URLSearchParams({ limit: '150' });
      if (entityFilter !== 'ALL') params.set('entityType', entityFilter);
      if (outcomeFilter !== 'ALL') params.set('outcome', outcomeFilter);
      const [lRes, rRes] = await Promise.all([apiFetch(`/audit/logs?${params.toString()}`), apiFetch('/audit/rbac')]);
      setLogs(lRes.logs || []);
      setRbac(rRes);
      setLastSynced(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      if (isManual) await refreshTopbar();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to refresh audit logs.');
    } finally {
      if (isManual) setRefreshing(false);
    }
  }, [entityFilter, outcomeFilter, refreshTopbar]);

  useEffect(() => {
    load(false);
  }, [load]);

  const changeUserRole = async (userId: string, roleCode: string) => {
    await apiFetch(`/audit/users/${userId}/role`, { method: 'PATCH', body: JSON.stringify({ roleCode }) });
    setMsg(`Updated user RBAC role to ${roleCode} and logged audit entry.`);
    await load();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-400">
            <ShieldCheck className="w-4 h-4" />
            Module 11 · Audit Trail & Role-Based Access Control (RBAC)
          </div>
          <h1 className="text-xl font-bold text-white mt-0.5">Immutable Security Audit Log & 7-Role Governance Matrix</h1>
        </div>

        <div className="flex items-center gap-2">
          <select value={entityFilter} onChange={(e) => setEntityFilter(e.target.value)} className="px-2.5 py-1.5 text-xs rounded bg-slate-900 border border-slate-700 text-white">
            <option value="ALL">All Entities</option>
            <option value="AUTH">Auth / Login</option>
            <option value="ALERT">SIEM Alert</option>
            <option value="INCIDENT">Incident</option>
            <option value="CLOUD_FINDING">Cloud Finding</option>
            <option value="VULNERABILITY">Vulnerability</option>
            <option value="SHIFT_HANDOVER">Shift Handover</option>
            <option value="SLA_POLICY">SLA Policy</option>
            <option value="CLIENT_REPORT">Client Report</option>
            <option value="ACCESS_CONTROL">Access Control / RBAC</option>
          </select>
          <select value={outcomeFilter} onChange={(e) => setOutcomeFilter(e.target.value)} className="px-2.5 py-1.5 text-xs rounded bg-slate-900 border border-slate-700 text-white">
            <option value="ALL">All Outcomes</option>
            <option value="SUCCESS">SUCCESS</option>
            <option value="DENIED">DENIED</option>
            <option value="FAILED">FAILED</option>
          </select>
          <button
            type="button"
            onClick={() => load(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 disabled:opacity-60"
            title={lastSynced ? `Last synced at ${lastSynced}` : 'Refresh audit logs'}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-cyan-400' : ''}`} />
            <span>{refreshing ? 'Syncing...' : lastSynced || 'Refresh'}</span>
          </button>
        </div>
      </div>

      {errorMsg && <div className="p-2.5 rounded bg-red-500/15 border border-red-500/40 text-xs text-red-300">{errorMsg}</div>}
      {msg && <div className="p-2.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-300">{msg}</div>}

      {/* Immutable Audit Log Table */}
      <div className="soc-panel rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-300">Immutable Operational Audit Trail ({logs.length} entries)</h2>
          <span className="text-[11px] font-mono text-slate-400">Active Role: {user?.roleCode}</span>
        </div>
        <div className="overflow-x-auto max-h-[42vh] overflow-y-auto">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-[#0d1526]">
              <tr className="text-left text-[10px] uppercase tracking-wider text-slate-500 border-b border-slate-800">
                <th className="py-2 pr-3">Timestamp</th>
                <th className="py-2 pr-3">User & Role</th>
                <th className="py-2 pr-3">Action</th>
                <th className="py-2 pr-3">Record ID</th>
                <th className="py-2 pr-3">Previous → New Value</th>
                <th className="py-2">Outcome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {logs.map((l) => (
                <tr key={l.id} className="hover:bg-slate-800/40">
                  <td className="py-2 pr-3 font-mono text-[11px] text-slate-400 whitespace-nowrap">{new Date(l.created_at).toLocaleString()}</td>
                  <td className="py-2 pr-3 whitespace-nowrap">
                    <span className="text-white font-medium">{l.user_name}</span>
                    <span className="ml-1.5 text-[10px] font-mono text-cyan-400">{l.user_role}</span>
                  </td>
                  <td className="py-2 pr-3 font-mono text-slate-200 whitespace-nowrap">{l.action}</td>
                  <td className="py-2 pr-3 font-mono text-cyan-300 whitespace-nowrap">{l.record_id}</td>
                  <td className="py-2 pr-3 font-mono text-[10px] text-slate-400 max-w-md truncate">
                    {l.previous_value ? `${l.previous_value} → ` : ''}{l.new_value || '-'}
                  </td>
                  <td className="py-2"><StatusBadge status={l.outcome} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 7 Enterprise Roles Matrix */}
      {rbac && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <div className="xl:col-span-7 soc-panel rounded-xl p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200 mb-3">RBAC Role Definitions & Enforced Permissions</h3>
            <div className="space-y-2">
              {rbac.roles.map((r: any) => (
                <div key={r.code} className="p-3 rounded-lg bg-slate-900/75 border border-slate-800">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-white">{r.name}</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">{r.code}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mb-2">{r.description}</p>
                  <div className="flex flex-wrap gap-1">
                    {r.permissions.map((p: string) => (
                      <span key={p} className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-950 border border-slate-700 text-slate-300">{p}</span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="xl:col-span-5 soc-panel rounded-xl p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200 mb-3">Platform Users & Role Assignment</h3>
            <div className="space-y-2 max-h-[54vh] overflow-y-auto">
              {rbac.users.map((u: any) => (
                <div key={u.id} className="p-2.5 rounded-lg bg-slate-900/75 border border-slate-800 flex items-center justify-between gap-2 text-xs">
                  <div className="truncate">
                    <div className="font-semibold text-white truncate">{u.full_name}</div>
                    <div className="text-[10px] font-mono text-slate-500 truncate">{u.email}</div>
                  </div>
                  <select
                    value={u.role_code}
                    disabled={!can('*')}
                    onChange={(e) => changeUserRole(u.id, e.target.value)}
                    className="px-2 py-1 text-[11px] font-mono rounded bg-slate-950 border border-slate-700 text-cyan-300 disabled:opacity-60"
                  >
                    {rbac.roles.map((r: any) => (
                      <option key={r.code} value={r.code}>{r.code}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
