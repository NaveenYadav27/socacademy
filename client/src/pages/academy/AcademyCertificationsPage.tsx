import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Map, CheckCircle2, ArrowRight } from 'lucide-react';
import { apiFetch } from '../../api/client';

export const AcademyCertificationsPage: React.FC = () => {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    apiFetch('/academy/certifications').then(setData);
  }, []);

  if (!data) return <div className="p-8 text-sm text-slate-400">Loading Enterprise SOC Lead Certification Roadmap...</div>;

  return (
    <div className="space-y-5">
      <div className="soc-panel-accent rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-400">
            <Map className="w-4 h-4" />
            SOC LEAD ACADEMY · Enterprise Certification & Career Roadmap
          </div>
          <h1 className="text-2xl font-bold text-white mt-0.5">Structured 9-Month SOC Operations Lead Certification Pathway</h1>
          <p className="text-xs text-slate-400 mt-1">
            Maps industry-recognized technical, cloud, DFIR, and security leadership certifications directly onto your SOC LEAD ACADEMY modules and hands-on labs.
          </p>
        </div>
        <div className="text-right font-mono text-xs">
          <div className="text-slate-400">Current Academy Readiness</div>
          <div className="text-2xl font-bold text-cyan-300">{data.readinessSummary.overallReadinessScore}%</div>
        </div>
      </div>

      <div className="space-y-4">
        {data.roadmap.map((track: any) => (
          <div key={track.id} className="soc-panel rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div>
                <div className="text-[11px] font-mono uppercase text-cyan-400">{track.stageName}</div>
                <h2 className="text-base font-bold text-white mt-0.5">{track.name}</h2>
                <div className="text-xs text-slate-400">{track.vendor} · Target Window: {track.targetTimeline}</div>
              </div>
              <span className="px-3 py-1 rounded-md bg-cyan-500/15 border border-cyan-500/40 text-xs font-mono font-bold text-cyan-300">
                {track.code}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
              <div className="space-y-1.5">
                <div className="text-[10px] font-mono uppercase text-slate-400">Why This Matters for an SOC Lead</div>
                <p className="text-slate-200 leading-relaxed">{track.whyItMattersForSocLead}</p>
                <div className="pt-1 flex flex-wrap gap-1">
                  {track.alignedAcademyModules.map((m: string) => (
                    <span key={m} className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300 border border-slate-700">{m}</span>
                  ))}
                </div>
              </div>

              <div className="p-3 rounded-lg bg-slate-900/75 border border-slate-800 space-y-1">
                <div className="text-[10px] font-mono uppercase text-indigo-300 mb-1">Core Exam & Operational Domains</div>
                <ul className="list-disc pl-4 space-y-1 text-slate-300">
                  {track.keyDomains.map((d: string, i: number) => <li key={i}>{d}</li>)}
                </ul>
              </div>

              <div className="p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/25 flex flex-col justify-between space-y-2">
                <div>
                  <div className="text-[10px] font-mono uppercase text-emerald-400 mb-1">Practical Readiness Milestones</div>
                  <div className="space-y-1.5">
                    {track.practicalReadinessChecks.map((ck: string, i: number) => (
                      <div key={i} className="flex items-start gap-1.5 text-slate-200">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{ck}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <Link to="/academy/labs" className="text-xs font-semibold text-cyan-300 hover:underline inline-flex items-center gap-1">
                  Practice Aligned Labs <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
