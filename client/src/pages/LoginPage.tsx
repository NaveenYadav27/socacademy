import React, { useState } from 'react';
import { ShieldAlert, Lock, ArrowRight, UserCheck, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { EcosystemNavBar } from '../components/EcosystemNavBar';

export const LoginPage: React.FC = () => {
  const { login, demoAccounts, oidcConfig } = useAuth();
  const [email, setEmail] = useState('lead@socleados.io');
  const [password, setPassword] = useState('SocLead@2026!');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  const quickLogin = async (targetEmail: string) => {
    setEmail(targetEmail);
    setPassword('SocLead@2026!');
    setError('');
    setSubmitting(true);
    try {
      await login(targetEmail, 'SocLead@2026!');
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  const featuredRoles = ['SOC_LEAD', 'IR_LEAD', 'L3_ENGINEER', 'L2_ANALYST', 'L1_ANALYST', 'CLIENT_VIEWER', 'ADMINISTRATOR'];
  const quickAccounts = featuredRoles
    .map((rc) => demoAccounts.find((a) => a.role_code === rc))
    .filter(Boolean);

  return (
    <div className="min-h-screen bg-[#060a12] soc-grid-bg flex flex-col">
      <EcosystemNavBar />
      <div className="flex-1 flex items-center justify-center p-6">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 soc-panel-accent rounded-xl p-7 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-11 h-11 rounded-lg bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center text-cyan-400">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-wide text-white">SOC LEAD OS</h1>
                <p className="text-[11px] font-mono uppercase tracking-widest text-cyan-400">
                  CyberBodha SOC &amp; GRC Academy
                </p>
              </div>
            </div>

            {oidcConfig.oidcEnabled && (
              <div className="mb-6 p-4 rounded-lg bg-cyan-500/10 border border-cyan-400/35 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-cyan-200">
                  <ShieldCheck className="w-4 h-4 text-cyan-400" />
                  <span>CyberBodha Central Student Identity (OIDC · PKCE)</span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Sign in once with your CyberBodha account to access your authorized SOC Analyst,
                  SOC L1–L3, SOC Lead, or GRC Academy courses.
                </p>
                <a
                  href="/api/auth/oidc/login?returnTo=%2Facademy"
                  className="w-full py-2.5 px-4 rounded-md bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-sm font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <span>Sign in with CyberBodha ID</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            )}

            {oidcConfig.legacyAuthEnabled && (
              <>
                <h2 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
                  <Lock className="w-4 h-4 text-cyan-400" />
                  Operator Authentication
                </h2>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">Enterprise Email</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="w-full px-3 py-2 rounded-md bg-slate-900/90 border border-slate-700 text-sm text-white focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">Password</label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="w-full px-3 py-2 rounded-md bg-slate-900/90 border border-slate-700 text-sm text-white focus:outline-none focus:border-cyan-400"
                    />
                  </div>

                  {error && (
                    <div className="p-2.5 rounded bg-red-500/15 border border-red-500/40 text-xs text-red-300">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-2.5 px-4 rounded-md bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                  >
                    <span>{submitting ? 'Authenticating...' : 'Enter Command Center'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              </>
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-slate-800 text-[11px] text-slate-400 space-y-1">
            <div className="font-mono text-indigo-300">SIMULATION-FIRST OPERATIONAL PLATFORM</div>
            <p>Course entitlements verified server-side via <code>auth.cyberbodha.com</code> + immutable audit log.</p>
          </div>
        </div>

        <div className="lg:col-span-7 soc-panel rounded-xl p-7 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-cyan-400" />
                  Role-Based Access Quick Sign-In (7 Enterprise Roles)
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Launch directly into any SOC shift persona to verify operational workflows and RBAC boundaries.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {quickAccounts.map((acc: any) => (
                <button
                  key={acc.id}
                  onClick={() => quickLogin(acc.email)}
                  disabled={submitting}
                  className="text-left p-3 rounded-lg bg-slate-900/75 border border-slate-800 hover:border-cyan-500/50 hover:bg-slate-800/70 transition-all group"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-semibold text-white group-hover:text-cyan-300">{acc.full_name}</span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                      {acc.role_code}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">{acc.title}</div>
                  <div className="text-[10px] font-mono text-slate-500 mt-1">{acc.email} · {acc.region}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 p-3.5 rounded-lg bg-slate-900/60 border border-slate-800 text-xs text-slate-400 grid grid-cols-3 gap-3">
            <div>
              <div className="text-cyan-400 font-semibold">24x7 Global Ops</div>
              <div className="text-[11px] mt-0.5">US Lead Command + 3 India SOC Pods</div>
            </div>
            <div>
              <div className="text-cyan-400 font-semibold">Interconnected DB</div>
              <div className="text-[11px] mt-0.5">SIEM, AWS/Wiz, Vulns, Incidents & SLAs</div>
            </div>
            <div>
              <div className="text-cyan-400 font-semibold">Live Reporting</div>
              <div className="text-[11px] mt-0.5">PDF & CSV exports from live records</div>
            </div>
          </div>
        </div>
      </div>
      </div>
    </div>
  );
};
