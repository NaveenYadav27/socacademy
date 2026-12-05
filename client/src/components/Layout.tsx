import React, { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  ShieldAlert,
  LayoutDashboard,
  ClipboardCheck,
  Radio,
  CloudCog,
  Bug,
  Flame,
  Users,
  ArrowLeftRight,
  Timer,
  Building2,
  BookOpenCheck,
  ShieldCheck,
  BarChart3,
  Cpu,
  Bell,
  LogOut,
  Clock,
  Globe2,
  ChevronDown,
  GraduationCap,
  Compass,
  Wrench,
  FlaskConical,
  MessageSquareText,
  Award,
  Map,
  Terminal,
  Network,
  Code2,
  Ticket,
  Plug,
  Shield,
  RefreshCw,
  FileCheck2,
  FileArchive,
  Layers,
  Server,
  Activity,
  Lock,
  AlertTriangle,
  ClipboardList,
  BookOpen,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { EcosystemNavBar } from './EcosystemNavBar';

const NAV_GROUPS = [
  {
    label: 'Command & Shift',
    items: [
      { to: '/my-shift', label: 'MY SOC SHIFT', icon: ClipboardCheck, accent: true },
      { to: '/', label: '01 · Executive Command', icon: LayoutDashboard },
    ],
  },
  {
    label: 'Detection & Response',
    items: [
      { to: '/siem', label: '02 · SIEM Operations', icon: Radio },
      { to: '/cloud', label: '03 · Cloud Security (AWS/Wiz)', icon: CloudCog },
      { to: '/vulnerabilities', label: '04 · Vulnerability Mgmt', icon: Bug },
      { to: '/incidents', label: '05 · Incident Command', icon: Flame },
    ],
  },
  {
    label: '24x7 Operations & Delivery',
    items: [
      { to: '/team', label: '06 · Team Management', icon: Users },
      { to: '/handovers', label: '07 · Shift Handovers', icon: ArrowLeftRight },
      { to: '/sla', label: '08 · SLA & Service Delivery', icon: Timer },
      { to: '/client', label: '09 · Client Governance', icon: Building2 },
    ],
  },
  {
    label: 'Automation & Governance',
    items: [
      { to: '/runbooks', label: '10 · Runbook Center', icon: BookOpenCheck },
      { to: '/audit', label: '11 · Audit & RBAC', icon: ShieldCheck },
      { to: '/analytics', label: '12 · SOC Analytics', icon: BarChart3 },
      { to: '/simulation', label: 'Simulation & Adapters', icon: Cpu },
    ],
  },
  {
    label: 'SOC LEAD ACADEMY',
    items: [
      { to: '/academy', label: '01 · Learning Dashboard', icon: GraduationCap, accent: true },
      { to: '/academy/foundations', label: '02 · SOC Leadership Foundations', icon: Compass },
      { to: '/academy/siem', label: '03 · SIEM & Detection Eng', icon: Radio },
      { to: '/academy/incident-response', label: '04 · Incident Response & Threats', icon: Flame },
      { to: '/academy/cloud-security', label: '05 · AWS & Cloud Security', icon: CloudCog },
      { to: '/academy/vulnerability-mgmt', label: '06 · Vulnerability Management', icon: Bug },
      { to: '/academy/tools-mastery', label: '07 · Security Tools Mastery', icon: Wrench },
      { to: '/academy/team-leadership', label: '08 · SOC Team Leadership', icon: Users },
      { to: '/academy/sla-delivery', label: '09 · SLA & Service Delivery', icon: Timer },
      { to: '/academy/client-governance', label: '10 · Client Governance', icon: Building2 },
      { to: '/academy/shift-management', label: '11 · Shift Management', icon: ArrowLeftRight },
      { to: '/academy/labs', label: '12 · Practical Scenario Labs', icon: FlaskConical, accent: true },
      { to: '/academy/interview', label: '13 · Interview Preparation', icon: MessageSquareText },
      { to: '/academy/assessment', label: '14 · Leadership Assessment', icon: Award },
      { to: '/academy/certifications', label: '15 · Certification Roadmap', icon: Map },
    ],
  },
  {
    label: 'SOC TOOLING LABS',
    items: [
      { to: '/tools', label: 'Tooling Hub & 5 Scenarios', icon: Wrench, accent: true },
      { to: '/tools/sumo-logic', label: '01 · Sumo Logic SIEM Lab', icon: Radio },
      { to: '/tools/wiz', label: '02 · Wiz Cloud Security Lab', icon: CloudCog },
      { to: '/tools/netskope', label: '03 · Netskope SSE / CASB', icon: Shield },
      { to: '/tools/rapid7', label: '04 · Rapid7 InsightVM Lab', icon: Bug },
      { to: '/tools/github-security', label: '05 · GitHub Adv. Security', icon: Code2 },
      { to: '/tools/aws-security', label: '06 · AWS Security Console', icon: CloudCog },
      { to: '/tools/jira', label: '07 · Jira Service Mgmt', icon: Ticket },
      { to: '/tools/python', label: '08 · Python SOC Automation', icon: Terminal },
      { to: '/tools/linux', label: '09 · Linux Security Terminal', icon: Terminal },
      { to: '/tools/networking', label: '10 · Networking & Protocols', icon: Network },
      { to: '/tools/sast-dast', label: '11 · SAST & DAST Lab', icon: Code2 },
      { to: '/tools/integrations', label: '12 · Tool Integration Engine', icon: Plug },
    ],
  },
  {
    label: 'GRC COMMAND CENTER',
    items: [
      { to: '/grc', label: '01 · GRC Executive Dashboard', icon: ShieldCheck, accent: true },
      { to: '/grc/governance', label: '02 · Governance Management', icon: Building2 },
      { to: '/grc/risk', label: '03 · Risk Management', icon: AlertTriangle },
      { to: '/grc/compliance', label: '04 · Compliance Management', icon: FileCheck2 },
      { to: '/grc/policies', label: '05 · Policy Management', icon: BookOpen },
      { to: '/grc/controls', label: '06 · Control Management', icon: Shield },
      { to: '/grc/risk-register', label: '07 · Enterprise Risk Register', icon: ClipboardList },
      { to: '/grc/assets', label: '08 · Asset & Business Context', icon: Server },
      { to: '/grc/vendors', label: '09 · Vendor Risk Management', icon: Building2 },
      { to: '/grc/vendor-assessments', label: '10 · Third-Party Risk Assessment', icon: ClipboardCheck },
      { to: '/grc/audits', label: '11 · Audit Management', icon: ClipboardList },
      { to: '/grc/evidence', label: '12 · Evidence Management', icon: FileArchive },
      { to: '/grc/issues', label: '13 · Issues & Remediation', icon: Wrench },
      { to: '/grc/bcm', label: '14 · Business Continuity Mgmt', icon: Activity },
      { to: '/grc/awareness', label: '15 · Security Awareness', icon: Users },
      { to: '/grc/privacy', label: '16 · Privacy & Data Protection', icon: Lock },
      { to: '/grc/frameworks', label: '17 · GRC Framework Library', icon: Layers },
      { to: '/grc/reporting', label: '18 · Reporting & Analytics', icon: BarChart3 },
      { to: '/grc/academy', label: '19 · GRC Learning Academy', icon: GraduationCap, accent: true },
      { to: '/grc/simulators', label: '20 · GRC Simulation Center', icon: Cpu, accent: true },
    ],
  },
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, topbar, demoAccounts, switchPersona, logout, refreshTopbar } = useAuth();
  const [now, setNow] = useState(new Date());
  const [personaOpen, setPersonaOpen] = useState(false);
  const [globalRefreshing, setGlobalRefreshing] = useState(false);
  const [refreshNonce, setRefreshNonce] = useState(0);
  const location = useLocation();

  const handleGlobalRefresh = async () => {
    if (globalRefreshing) return;
    setGlobalRefreshing(true);
    try {
      await refreshTopbar();
      setRefreshNonce((n) => n + 1);
    } finally {
      setTimeout(() => setGlobalRefreshing(false), 350);
    }
  };

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const usTime = now.toLocaleTimeString('en-US', { timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  const istTime = now.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false });
  const dateLabel = now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });

  return (
    <div className="min-h-screen flex bg-[#070b14] text-slate-100">
      {/* Persistent Left Sidebar */}
      <aside className="w-64 shrink-0 bg-[#0a101d] border-r border-slate-800/80 flex flex-col sticky top-0 h-screen">
        <div className="px-4 py-4 border-b border-slate-800/80 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-cyan-500/15 border border-cyan-500/40 flex items-center justify-center text-cyan-400">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-bold tracking-wider text-white">SOC LEAD OS</div>
            <div className="text-[10px] font-mono uppercase tracking-widest text-cyan-400/90">Enterprise Command</div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <div className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                {group.label}
              </div>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.to === '/' || item.to === '/grc' || item.to === '/academy' || item.to === '/tools'}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 px-2.5 py-2 rounded-md text-xs font-medium transition-colors ${
                          isActive
                            ? item.accent
                              ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/50 shadow-sm'
                              : 'bg-blue-600/20 text-cyan-300 border border-cyan-500/35'
                            : item.accent
                              ? 'text-cyan-300/90 hover:bg-cyan-500/10 border border-cyan-500/20'
                              : 'text-slate-300 hover:bg-slate-800/70 hover:text-white border border-transparent'
                        }`
                      }
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-slate-800/80 bg-[#080d17]">
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-1">
            <span>SIMULATION MODE</span>
            <span className={`px-1.5 py-0.5 rounded text-[10px] ${topbar?.simulationRunning ? 'bg-emerald-500/20 text-emerald-300' : 'bg-indigo-500/20 text-indigo-300'}`}>
              {topbar?.simulationRunning ? 'LIVE TICK' : 'READY'}
            </span>
          </div>
          <div className="text-[10px] text-slate-500 truncate">
            {topbar?.simulationScenario || 'CONTINUOUS_MIXED'}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <EcosystemNavBar />
        {/* Enterprise Top Command Bar */}
        <header className="h-14 shrink-0 bg-[#0a111f]/95 backdrop-blur border-b border-slate-800/80 px-5 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-4 text-xs min-w-0">
            <div className="flex items-center gap-2 text-slate-300 font-mono whitespace-nowrap">
              <Clock className="w-3.5 h-3.5 text-cyan-400" />
              <span>{dateLabel}</span>
              <span className="text-slate-600">|</span>
              <span className="text-cyan-300">EST {usTime}</span>
              <span className="text-slate-600">|</span>
              <span className="text-indigo-300">IST {istTime}</span>
            </div>

            <div className="hidden xl:flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[11px] font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                {topbar?.usShiftStatus || 'US COMMAND ACTIVE'}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-blue-500/10 border border-blue-500/30 text-blue-300 text-[11px] font-medium">
                <Globe2 className="w-3 h-3" />
                India SOC: {topbar?.indiaActiveAnalysts ?? 0} Active ({topbar?.indiaTeamStatus || 'ONLINE'})
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <NavLink
              to="/incidents"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-red-500/15 border border-red-500/40 text-red-300 text-xs font-medium hover:bg-red-500/25 transition-colors"
            >
              <Flame className="w-3.5 h-3.5" />
              <span>{topbar?.activeIncidents ?? 0} Active Incidents</span>
              {(topbar?.p1Incidents ?? 0) > 0 && (
                <span className="ml-1 px-1.5 py-0.2 rounded bg-red-500 text-white text-[10px] font-bold">
                  {topbar?.p1Incidents} P1
                </span>
              )}
            </NavLink>

            <NavLink
              to="/sla"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border text-xs font-medium transition-colors ${
                (topbar?.slaBreaches ?? 0) > 0
                  ? 'bg-orange-500/15 border-orange-500/45 text-orange-300 hover:bg-orange-500/25'
                  : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              }`}
            >
              <Bell className="w-3.5 h-3.5" />
              <span>{topbar?.slaBreaches ?? 0} SLA Breaches</span>
            </NavLink>

            <button
              type="button"
              onClick={handleGlobalRefresh}
              disabled={globalRefreshing}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-medium transition-colors disabled:opacity-60"
              title="Refresh active view and live telemetry"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${globalRefreshing ? 'animate-spin text-cyan-400' : 'text-cyan-400'}`} />
              <span>{globalRefreshing ? 'Syncing...' : 'Refresh'}</span>
            </button>

            {/* User Profile + RBAC Persona Switcher */}
            <div className="relative">
              <button
                onClick={() => setPersonaOpen((v) => !v)}
                className="flex items-center gap-2 pl-2.5 pr-2 py-1 rounded-md bg-slate-800/80 border border-slate-700 hover:border-cyan-500/50 text-left transition-colors"
              >
                <div className="w-7 h-7 rounded bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-xs font-bold text-cyan-300">
                  {user?.fullName.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                </div>
                <div className="hidden sm:block leading-tight">
                  <div className="text-xs font-semibold text-white">{user?.fullName}</div>
                  <div className="text-[10px] font-mono text-cyan-400">{user?.roleCode}</div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {personaOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-lg bg-[#0d1526] border border-slate-700 shadow-2xl p-2 z-50">
                  {user?.authSource !== 'oidc' || user?.roleCode === 'ADMINISTRATOR' ? (
                    <>
                      <div className="px-2 py-1.5 border-b border-slate-800 mb-1">
                        <div className="text-[11px] font-semibold text-slate-300">Switch RBAC Role Persona</div>
                        <div className="text-[10px] text-slate-500">Test live permission enforcement &amp; audit trail</div>
                      </div>
                      <div className="max-h-64 overflow-y-auto space-y-0.5">
                        {demoAccounts.map((acc) => (
                          <button
                            key={acc.id}
                            onClick={async () => {
                              setPersonaOpen(false);
                              await switchPersona(acc.id);
                            }}
                            className={`w-full text-left px-2.5 py-1.5 rounded text-xs flex items-center justify-between hover:bg-slate-800 ${
                              acc.id === user?.id ? 'bg-cyan-500/15 text-cyan-300' : 'text-slate-300'
                            }`}
                          >
                            <div className="truncate pr-2">
                              <div className="font-medium truncate">{acc.full_name}</div>
                              <div className="text-[10px] text-slate-500 truncate">{acc.title}</div>
                            </div>
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 shrink-0">
                              {acc.role_code}
                            </span>
                          </button>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className="px-2 py-1.5 mb-1">
                      <div className="text-xs font-semibold text-white">{user?.fullName}</div>
                      <div className="text-[11px] text-slate-400 truncate">{user?.email}</div>
                      <div className="mt-1 text-[10px] font-mono text-cyan-400">
                        Verified via CyberBodha OIDC
                      </div>
                    </div>
                  )}
                  <div className="pt-1.5 mt-1.5 border-t border-slate-800">
                    <button
                      onClick={logout}
                      className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded text-xs text-red-400 hover:bg-red-500/10"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Persistent Enterprise GRC KPI Ribbon — Visible Across All Tabs */}
        <div className="bg-[#080f1d]/95 border-b border-slate-800/80 px-5 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 font-mono font-bold uppercase tracking-wider text-[10px]">
              <ShieldCheck className="w-3 h-3" />
              GRC KPIs
            </span>

            <NavLink
              to="/client"
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded border font-mono transition-colors hover:border-cyan-400/60 ${
                (topbar?.grcKpis?.complianceScorePct ?? 0) >= 80
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : (topbar?.grcKpis?.complianceScorePct ?? 0) >= 65
                    ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                    : 'bg-red-500/10 border-red-500/30 text-red-300'
              }`}
              title="Composite GRC Compliance Score (SOC 2, ISO 27001, NIST CSF, Cloud & SLA)"
            >
              <span className="text-slate-400">Compliance:</span>
              <span className="font-bold">{topbar?.grcKpis ? `${topbar.grcKpis.complianceScorePct}%` : '—'}</span>
            </NavLink>

            <NavLink
              to="/client"
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-slate-900/90 border border-slate-700/80 text-slate-200 font-mono hover:border-cyan-500/50 transition-colors"
              title="Open Risks tracked in Enterprise Risk Register"
            >
              <span className="text-slate-400">Open Risks:</span>
              <span className={`font-bold ${(topbar?.grcKpis?.criticalHighRisks ?? 0) > 0 ? 'text-orange-300' : 'text-emerald-300'}`}>
                {topbar?.grcKpis ? `${topbar.grcKpis.openRisks} (${topbar.grcKpis.criticalHighRisks} Crit/High)` : '—'}
              </span>
            </NavLink>

            <NavLink
              to="/cloud"
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-slate-900/90 border border-slate-700/80 text-slate-200 font-mono hover:border-cyan-500/50 transition-colors"
              title="Percentage of active cloud, vulnerability, and SLA controls passing"
            >
              <span className="text-slate-400">Controls:</span>
              <span className="font-bold text-cyan-300">
                {topbar?.grcKpis ? `${topbar.grcKpis.controlEffectivenessPct}%` : '—'}
              </span>
            </NavLink>

            <NavLink
              to="/audit"
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-slate-900/90 border border-slate-700/80 text-slate-200 font-mono hover:border-cyan-500/50 transition-colors"
              title="Audit Trail & Governance Evidence Readiness"
            >
              <span className="text-slate-400">Audit Ready:</span>
              <span className="font-bold text-emerald-300">
                {topbar?.grcKpis ? `${topbar.grcKpis.auditReadinessPct}%` : '—'}
              </span>
            </NavLink>

            <NavLink
              to="/sla"
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-slate-900/90 border border-slate-700/80 text-slate-200 font-mono hover:border-cyan-500/50 transition-colors"
              title="SLA & Policy Compliance Rate"
            >
              <span className="text-slate-400">SLA Policy:</span>
              <span className="font-bold text-blue-300">
                {topbar?.grcKpis ? `${topbar.grcKpis.slaCompliancePct}%` : '—'}
              </span>
            </NavLink>

            <NavLink
              to="/cloud"
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-slate-900/90 border border-slate-700/80 text-slate-200 font-mono hover:border-cyan-500/50 transition-colors"
              title="Approved Cloud Exceptions & Risk-Accepted Vulnerabilities"
            >
              <span className="text-slate-400">Exceptions:</span>
              <span className="font-bold text-amber-300">
                {topbar?.grcKpis ? topbar.grcKpis.policyExceptions : '—'}
              </span>
            </NavLink>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(topbar?.grcKpis?.frameworks || []).map((fw) => (
              <NavLink
                key={fw.code}
                to="/client"
                className={`px-2 py-0.5 rounded border font-mono text-[10px] transition-colors ${
                  fw.status === 'COMPLIANT'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : fw.status === 'AT_RISK'
                      ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                      : 'bg-red-500/10 border-red-500/30 text-red-300'
                }`}
                title={`${fw.name}: ${fw.scorePct}% (${fw.status})`}
              >
                {fw.code} {fw.scorePct}%
              </NavLink>
            ))}
          </div>
        </div>

        <main className="flex-1 p-5 soc-grid-bg overflow-x-hidden" key={`${location.pathname}-${refreshNonce}`}>
          {children}
        </main>
      </div>
    </div>
  );
};
