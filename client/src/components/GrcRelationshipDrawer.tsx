import React, { useEffect, useState } from 'react';
import { X, Network, ArrowDown, ShieldAlert, ShieldCheck, FileText, Layers, AlertTriangle, Building2, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../api/client';

interface Props {
  entityType: string;
  entityId: string;
  onClose: () => void;
}

export const GrcRelationshipDrawer: React.FC<Props> = ({ entityType, entityId, onClose }) => {
  const [anchor, setAnchor] = useState({ entityType, entityId });
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setAnchor({ entityType, entityId });
  }, [entityType, entityId]);

  useEffect(() => {
    setLoading(true);
    apiFetch(`/grc/graph?entityType=${encodeURIComponent(anchor.entityType)}&entityId=${encodeURIComponent(anchor.entityId)}`)
      .then((res) => setData(res))
      .finally(() => setLoading(false));
  }, [anchor]);

  const pivot = (t: string, id: string) => setAnchor({ entityType: t, entityId: id });
  const c = data?.chain;

  const Stage: React.FC<{
    step: number;
    label: string;
    color: string;
    items: Array<{ id: string; code?: string; title: string; meta?: string; clickType?: string }>;
  }> = ({ step, label, color, items }) => (
    <div className="relative">
      <div className={`rounded-lg border p-3 bg-slate-900/80 ${color}`}>
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-mono uppercase tracking-wider font-bold text-slate-300">
            Stage {step} · {label}
          </span>
          <span className="text-[10px] font-mono text-slate-400">{items.length} linked</span>
        </div>
        {items.length === 0 ? (
          <div className="text-[11px] text-slate-500 italic">No directly linked records in this layer.</div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {items.map((it) => (
              <button
                key={it.id}
                type="button"
                onClick={() => it.clickType && pivot(it.clickType, it.id)}
                className={`text-left px-2.5 py-1.5 rounded bg-slate-950/90 border border-slate-800 hover:border-cyan-500/60 transition-colors max-w-full ${
                  it.clickType ? 'cursor-pointer' : 'cursor-default'
                }`}
              >
                <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                  {it.code && <span className="font-mono text-[10px] text-cyan-400">{it.code}</span>}
                  <span className="truncate">{it.title}</span>
                </div>
                {it.meta && <div className="text-[10px] text-slate-400 mt-0.5 truncate">{it.meta}</div>}
              </button>
            ))}
          </div>
        )}
      </div>
      {step < 15 && (
        <div className="flex justify-center py-1 text-slate-600">
          <ArrowDown className="w-3.5 h-3.5" />
        </div>
      )}
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex justify-end">
      <div className="w-full max-w-3xl bg-[#090f1d] border-l border-cyan-500/30 h-full overflow-y-auto p-5 shadow-2xl">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800 sticky top-0 bg-[#090f1d] z-10">
          <div>
            <div className="flex items-center gap-2 text-cyan-400 text-xs font-mono uppercase tracking-wider">
              <Network className="w-4 h-4" />
              Interactive Enterprise GRC Relationship Graph
            </div>
            <h2 className="text-lg font-bold text-white mt-0.5">
              Anchor: {anchor.entityType} ({anchor.entityId})
            </h2>
            <p className="text-[11px] text-slate-400">
              Click any connected node below to pivot the 15-layer Meridian FinTech relational graph.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {loading || !c ? (
          <div className="py-12 text-center text-sm text-slate-400">Resolving interconnected enterprise graph...</div>
        ) : (
          <div className="mt-4 space-y-1">
            <Stage
              step={1}
              label="Business Objectives"
              color="border-cyan-500/30"
              items={(c.businessObjectives || []).map((o: any) => ({
                id: o.id, code: o.code, title: o.title, meta: `Sponsor: ${o.executive_sponsor} · KPI: ${o.target_kpi}`,
              }))}
            />
            <Stage
              step={2}
              label="Business Processes"
              color="border-blue-500/30"
              items={(c.businessProcesses || []).map((p: any) => ({
                id: p.id, code: p.code, title: p.name, meta: `Owner: ${p.process_owner} · Criticality: ${p.criticality} · RTO ${p.rto_hours}h / RPO ${p.rpo_hours}h`,
                clickType: 'BUSINESS_PROCESS',
              }))}
            />
            <Stage
              step={3}
              label="Enterprise Assets (Shared SOC CMDB)"
              color="border-indigo-500/30"
              items={(c.assets || []).map((a: any) => ({
                id: a.id, code: a.asset_type, title: a.name,
                meta: `Business Owner: ${a.context?.business_owner || a.owner_name} · Class: ${a.context?.data_classification || 'CONFIDENTIAL'} · Exposure: ${a.exposure}`,
                clickType: 'ASSET',
              }))}
            />
            <Stage
              step={4}
              label="Threats"
              color="border-orange-500/30"
              items={(c.threats || []).map((t: any) => ({
                id: t.id, code: t.code, title: t.name, meta: `MITRE: ${t.mitre_mapping || 'N/A'} · Category: ${t.category}`,
              }))}
            />
            <Stage
              step={5}
              label="SOC Vulnerabilities & Live Security Incidents"
              color="border-red-500/35"
              items={[
                ...(c.vulnerabilities || []).map((v: any) => ({
                  id: v.id, code: v.cve_id, title: `${v.affected_application} (CVSS ${v.cvss_score})`,
                  meta: `Scanner: ${v.source_scanner} · Status: ${v.status}`, clickType: 'VULNERABILITY',
                })),
                ...(c.incidents || []).map((i: any) => ({
                  id: i.id, code: i.incident_code, title: i.title,
                  meta: `SOC ${i.priority} / ${i.status} · Asset: ${i.affected_asset}`, clickType: 'INCIDENT',
                })),
              ]}
            />
            <Stage
              step={6}
              label="Enterprise Risks & Risk Owners"
              color="border-red-500/50"
              items={(c.risks || []).map((r: any) => ({
                id: r.id, code: r.risk_code, title: r.title,
                meta: `Owner: ${r.owner} · Inherent ${r.details?.inherent_score ?? '—'}/25 -> Residual ${r.details?.residual_score ?? '—'}/25 · Strategy: ${r.details?.treatment_strategy || 'MITIGATE'}`,
                clickType: 'RISK',
              }))}
            />
            <Stage
              step={7}
              label="Mitigating Controls & Effectiveness"
              color="border-emerald-500/35"
              items={(c.controls || []).map((ct: any) => ({
                id: ct.id, code: ct.control_code, title: ct.title,
                meta: `${ct.control_type} · ${ct.automation_level} · Lifecycle: ${ct.lifecycle_status} · Effectiveness: ${ct.effectiveness_result}`,
                clickType: 'CONTROL',
              }))}
            />
            <Stage
              step={8}
              label="Governing Policies"
              color="border-sky-500/30"
              items={(c.policies || []).map((p: any) => ({
                id: p.id, code: p.policy_code, title: `${p.title} (v${p.version})`,
                meta: `Owner: ${p.owner_name} · Status: ${p.status} · Review: ${p.next_review_date}`,
                clickType: 'POLICY',
              }))}
            />
            <Stage
              step={9}
              label="Compliance Requirements (Multi-Framework Cross-Map)"
              color="border-violet-500/35"
              items={(c.complianceRequirements || []).map((rq: any) => ({
                id: rq.id, code: `${rq.frameworkCode} ${rq.req_code}`, title: rq.title,
                meta: `${rq.frameworkName} · Domain: ${rq.domain}`,
                clickType: 'FRAMEWORK_REQ',
              }))}
            />
            <Stage
              step={10}
              label="Audit Evidence"
              color="border-teal-500/35"
              items={(c.evidence || []).map((e: any) => ({
                id: e.id, code: e.evidence_code, title: e.title,
                meta: `Type: ${e.evidence_type} · Status: ${e.status} · Valid Until: ${e.valid_until}`,
              }))}
            />
            <Stage
              step={11}
              label="Control Tests"
              color="border-cyan-500/35"
              items={(c.controlTests || []).map((t: any) => ({
                id: t.id, code: t.result, title: `Tester: ${t.tester_name} (Sample: ${t.sample_size}, Exceptions: ${t.exceptions_found})`,
                meta: t.test_notes,
              }))}
            />
            <Stage
              step={12}
              label="Audit Findings"
              color="border-amber-500/40"
              items={(c.auditFindings || []).map((f: any) => ({
                id: f.id, code: f.finding_code, title: f.title,
                meta: `Severity: ${f.severity} · Status: ${f.status} · Due: ${f.due_date}`,
                clickType: 'AUDIT_FINDING',
              }))}
            />
            <Stage
              step={13}
              label="Unified Remediation Issues & Jira"
              color="border-yellow-500/35"
              items={(c.remediations || []).map((i: any) => ({
                id: i.id, code: i.issue_code, title: i.title,
                meta: `Owner: ${i.owner_name} · Status: ${i.status} · Jira: ${i.jira_ticket_key || 'Not linked'} · Due: ${i.due_date}`,
              }))}
            />
            <Stage
              step={14}
              label="Third-Party Vendors"
              color="border-purple-500/35"
              items={(c.vendors || []).map((v: any) => ({
                id: v.id, code: v.vendor_code, title: v.name,
                meta: `Criticality: ${v.criticality} · Residual Risk: ${v.residual_risk_score}/25 · Status: ${v.approval_status}`,
                clickType: 'VENDOR',
              }))}
            />
            <Stage
              step={15}
              label="Management Reviews & Board Decisions"
              color="border-emerald-400/40"
              items={(c.managementReviews || []).map((d: any) => ({
                id: d.id, code: d.decision_code, title: d.title,
                meta: `Decided by: ${d.decided_by} · Status: ${d.status} · Date: ${d.decision_date}`,
              }))}
            />
          </div>
        )}
      </div>
    </div>
  );
};
