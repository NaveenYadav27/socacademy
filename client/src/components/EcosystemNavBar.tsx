import React from 'react';
import { ArrowUpRight, GraduationCap, LogIn, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function envUrl(key: string, fallback: string): string {
  const val = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.[key];
  return val && val.trim().length > 0 ? val.trim().replace(/\/+$/, '') : fallback;
}

export const ECOSYSTEM_URLS = {
  home: envUrl('VITE_CYBERBODHA_HOME_URL', 'https://cyberbodha.com'),
  socAcademy: envUrl('VITE_SOC_ACADEMY_URL', 'https://socacademy.cyberbodha.com'),
  ethicalAcademy: envUrl('VITE_ETHICAL_ACADEMY_URL', 'https://ethicalacademy.cyberbodha.com'),
};

export const EcosystemNavBar: React.FC = () => {
  const { user, oidcConfig, logout } = useAuth();
  const loginHref = oidcConfig.oidcEnabled ? '/api/auth/oidc/login?returnTo=%2Facademy' : '/';

  return (
    <nav
      aria-label="CyberBodha ecosystem navigation"
      className="w-full bg-[#050914] border-b border-slate-800/90 px-4 py-1.5 text-[11px] flex flex-wrap items-center justify-between gap-3 z-40"
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <a
          href={ECOSYSTEM_URLS.home}
          className="font-bold text-white hover:text-cyan-300 transition-colors"
        >
          CyberBodha Home
        </a>
        <a
          href={ECOSYSTEM_URLS.socAcademy}
          aria-current="page"
          className="inline-flex items-center gap-1 font-semibold text-cyan-300"
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>SOC Academy</span>
        </a>
        <a
          href={ECOSYSTEM_URLS.ethicalAcademy}
          className="inline-flex items-center gap-0.5 text-slate-300 hover:text-white transition-colors"
        >
          <span>Ethical Academy</span>
          <ArrowUpRight className="w-3 h-3 opacity-70" />
        </a>
        <a
          href={`${ECOSYSTEM_URLS.home}/courses`}
          className="text-slate-300 hover:text-white transition-colors"
        >
          Courses
        </a>
      </div>

      <div className="flex items-center gap-3">
        <a
          href={`${ECOSYSTEM_URLS.home}/student`}
          className="inline-flex items-center gap-1 font-semibold text-slate-200 hover:text-cyan-300 transition-colors"
        >
          <GraduationCap className="w-3.5 h-3.5 text-cyan-400" />
          <span>My Learning</span>
        </a>

        {user ? (
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1 font-semibold text-slate-300 hover:text-red-300 transition-colors cursor-pointer"
          >
            <LogOut className="w-3 h-3" />
            <span>Logout</span>
          </button>
        ) : (
          <a
            href={loginHref}
            className="inline-flex items-center gap-1 font-semibold text-cyan-300 hover:text-cyan-200 transition-colors"
          >
            <LogIn className="w-3 h-3" />
            <span>Login</span>
          </a>
        )}
      </div>
    </nav>
  );
};
