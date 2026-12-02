import React, { useEffect, useState } from 'react';
import { ShieldAlert, KeyRound, Lock, Server, Search } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { ToolWorkspaceShell } from '../../components/ToolWorkspaceShell';
import { SeverityBadge, StatusBadge } from '../../components/Badges';

export const AwsSecurityLabPage: React.FC = () => {
  const [ws, setWs] = useState<any>(null);
  const [accountId, setAccountId] = useState('4829-1102-8831');
  const [svcTab, setSvcTab] = useState<'iam' | 'cloudtrail' | 's3kms' | 'vpc' | 'detect'>('iam');
  const [ctSearch, setCtSearch] = useState('');
  const [selectedPolicy, setSelectedPolicy] = useState<any>(null);
  const [msg, setMsg] = useState('');

  const load = async (acct = accountId) => {
    const res = await apiFetch(`/tools/aws/workspace?accountId=${acct}`);
    setWs(res);
    if (!selectedPolicy && res.iamPolicies?.[0]) setSelectedPolicy(res.iamPolicies[0]);
  };

  useEffect(() => {
    load(accountId);
  }, [accountId]);

  const simulateAwsFix = async (action: string, resource: string, findingId?: string) => {
    const res = await apiFetch('/tools/aws/simulate-action', {
      method: 'POST',
      body: JSON.stringify({ action, resource, findingId }),
    });
    setMsg(`Executed ${res.action} on ${res.resource} — safely simulated & logged in Audit Trail.`);
    await load(accountId);
  };

  const filteredCt = (ws?.cloudTrailEvents || []).filter(
    (e: any) => !ctSearch || JSON.stringify(e).toLowerCase().includes(ctSearch.toLowerCase())
  );

  return (
    <ToolWorkspaceShell toolId="aws-security" opsLink={{ to: '/cloud', label: 'Open Cloud Security (Module 03)' }}>
      {!ws ? (
        <div className="p-6 text-xs text-slate-400">Loading Simulated AWS Multi-Account Console...</div>
      ) : (
        <div className="space-y-4">
          {msg && <div className="p-2.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-300">{msg}</div>}

          {/* Account Switcher & Safety Notice */}
          <div className="soc-panel rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-mono text-slate-400">AWS Account:</span>
              <select
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                className="px-2.5 py-1.5 rounded bg-slate-950 border border-cyan-500/40 text-cyan-200 font-mono text-xs"
              >
                {ws.accounts.map((a: any) => (
                  <option key={a.id} value={a.id}>{a.id} · {a.name} ({a.env})</option>
                ))}
              </select>
            </div>
            <div className="text-[11px] font-mono text-indigo-300">{ws.safetyNotice}</div>
          </div>

          {/* 5 AWS Service Suites covering all 18 required AWS services */}
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'iam', label: 'IAM (Users · Groups · Roles · Policies · Keys · MFA)' },
              { id: 'cloudtrail', label: `CloudTrail Event Explorer (${ws.cloudTrailEvents.length})` },
              { id: 's3kms', label: 'S3 Permissions & KMS Keys' },
              { id: 'vpc', label: 'VPC · Security Groups · NACLs · EC2' },
              { id: 'detect', label: 'GuardDuty · Config · CloudWatch · Security Hub' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setSvcTab(t.id as any)}
                className={`px-3 py-1.5 rounded text-xs font-medium border ${svcTab === t.id ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/50' : 'bg-slate-900 text-slate-400 border-slate-800'}`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {svcTab === 'iam' && (
            <div className="space-y-4">
              <div className="soc-panel rounded-xl p-4 space-y-2.5">
                <h3 className="text-xs font-bold uppercase text-cyan-300 flex items-center gap-1.5"><KeyRound className="w-3.5 h-3.5" /> IAM Users, MFA & Access Keys</h3>
                {ws.iamUsers.map((u: any) => (
                  <div key={u.userName} className="p-3 rounded-lg bg-slate-900/75 border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-2 text-xs">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-white">{u.userName}</span>
                        <SeverityBadge severity={u.riskLevel} />
                        <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${u.mfaEnabled ? 'bg-emerald-500/15 text-emerald-300' : 'bg-red-500/20 text-red-300'}`}>
                          MFA: {u.mfaEnabled ? 'ENABLED' : 'DISABLED'}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-400">
                        Policies: {u.attachedPolicies.join(', ')} · Keys: {u.accessKeys.map((k: any) => `${k.keyId} (${k.ageDays}d, ${k.risk})`).join(' | ') || 'None'}
                      </div>
                    </div>
                    {u.riskLevel === 'CRITICAL' && (
                      <button
                        onClick={() => simulateAwsFix('Revoke Access Keys & Attach DenyAll Quarantine Policy', u.userName, 'cld-1')}
                        className="px-3 py-1.5 rounded bg-red-600 hover:bg-red-500 text-white font-semibold shrink-0"
                      >
                        Quarantine IAM Identity (Simulated)
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
                <div className="xl:col-span-6 soc-panel rounded-xl p-4 space-y-2 text-xs">
                  <h3 className="text-xs font-bold uppercase text-indigo-300">IAM Roles & Groups</h3>
                  {ws.iamRoles.map((r: any) => (
                    <div key={r.roleName} className="p-2.5 rounded bg-slate-900/75 border border-slate-800">
                      <div className="flex justify-between"><span className="font-mono font-bold text-cyan-300">{r.roleName}</span><SeverityBadge severity={r.risk} /></div>
                      <div className="text-[11px] text-slate-400">Trust: {r.trustedPrincipal} · ExternalId: {r.externalIdEnforced ? 'YES' : 'MISSING'}</div>
                    </div>
                  ))}
                  {ws.iamGroups.map((g: any) => (
                    <div key={g.groupName} className="p-2.5 rounded bg-slate-900/75 border border-slate-800">
                      <div className="flex justify-between"><span className="font-mono text-white">Group: {g.groupName} ({g.memberCount} members)</span><SeverityBadge severity={g.risk} /></div>
                      <div className="text-[11px] text-slate-400">Policies: {g.policies.join(', ')}</div>
                    </div>
                  ))}
                </div>

                <div className="xl:col-span-6 soc-panel rounded-xl p-4 space-y-2 text-xs">
                  <h3 className="text-xs font-bold uppercase text-amber-300">IAM JSON Policy Explorer</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {ws.iamPolicies.map((p: any) => (
                      <button key={p.name} onClick={() => setSelectedPolicy(p)} className={`px-2.5 py-1 rounded text-[11px] font-mono border ${selectedPolicy?.name === p.name ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/50' : 'bg-slate-950 text-slate-400 border-slate-800'}`}>
                        {p.name}
                      </button>
                    ))}
                  </div>
                  {selectedPolicy && (
                    <pre className="p-3 rounded bg-[#050912] border border-slate-800 font-mono text-[11px] text-amber-200 overflow-x-auto">
                      {JSON.stringify(selectedPolicy.document, null, 2)}
                    </pre>
                  )}
                </div>
              </div>
            </div>
          )}

          {svcTab === 'cloudtrail' && (
            <div className="soc-panel rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase text-cyan-300">AWS CloudTrail Event History</h3>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                  <input value={ctSearch} onChange={(e) => setCtSearch(e.target.value)} placeholder="Filter eventName, IP, user..." className="pl-8 pr-3 py-1 text-xs rounded bg-slate-950 border border-slate-700 text-white" />
                </div>
              </div>
              <div className="space-y-2 text-xs">
                {filteredCt.map((e: any) => (
                  <div key={e.eventId} className="p-3 rounded-lg bg-slate-900/75 border border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-cyan-300">{e.eventName}</span>
                        <SeverityBadge severity={e.risk} />
                        <span className="font-mono text-slate-400">user={e.user} · src={e.sourceIp}</span>
                      </div>
                      <div className="text-slate-200 mt-1">{e.detail}</div>
                    </div>
                    <span className="font-mono text-[10px] text-slate-500">{new Date(e.time).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {svcTab === 's3kms' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
              <div className="soc-panel rounded-xl p-4 space-y-2.5">
                <h3 className="text-xs font-bold uppercase text-orange-300 flex items-center gap-1.5"><Lock className="w-3.5 h-3.5" /> S3 Bucket Permissions Explorer</h3>
                {ws.s3Buckets.map((b: any) => (
                  <div key={b.name} className="p-3 rounded bg-slate-900/75 border border-slate-800 space-y-1.5">
                    <div className="flex justify-between"><span className="font-mono font-bold text-white">{b.name}</span><SeverityBadge severity={b.risk} /></div>
                    <div className="text-slate-300">{b.policySummary}</div>
                    <div className="font-mono text-[10px] text-slate-400">Public Access Block: {b.publicAccessBlock ? 'ON' : 'DISABLED'} · KMS CMK: {b.kmsEncrypted ? 'YES' : 'NO'}</div>
                    {!b.publicAccessBlock && (
                      <button
                        onClick={() => simulateAwsFix('Enable S3 Block Public Access & Strip Principal "*" Policy', b.name, 'cld-2')}
                        className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
                      >
                        Enforce Block Public Access (Simulated)
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <div className="soc-panel rounded-xl p-4 space-y-2.5">
                <h3 className="text-xs font-bold uppercase text-cyan-300">AWS KMS Customer Managed Keys</h3>
                {ws.kmsKeys.map((k: any) => (
                  <div key={k.keyId} className="p-3 rounded bg-slate-900/75 border border-slate-800 space-y-1">
                    <div className="font-mono font-bold text-cyan-300">{k.alias}</div>
                    <div className="text-slate-400 font-mono text-[11px]">{k.keyId} · Usage: {k.usage}</div>
                    <div className={`text-[11px] font-mono ${k.rotationEnabled ? 'text-emerald-400' : 'text-amber-300'}`}>
                      Annual Rotation: {k.rotationEnabled ? 'ENABLED' : 'DISABLED (Recommend Enable)'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {svcTab === 'vpc' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
              <div className="soc-panel rounded-xl p-4 space-y-2.5">
                <h3 className="text-xs font-bold uppercase text-cyan-300">VPC Security Groups & Network ACLs</h3>
                {ws.vpcAndNetwork.securityGroups.map((sg: any) => (
                  <div key={sg.sgId} className="p-3 rounded bg-slate-900/75 border border-slate-800 space-y-1.5">
                    <div className="flex justify-between"><span className="font-mono font-bold text-white">{sg.sgId} ({sg.name})</span><SeverityBadge severity={sg.risk} /></div>
                    {sg.inbound.map((r: any, i: number) => (
                      <div key={i} className="font-mono text-[11px] text-slate-300">INBOUND {r.proto}/{r.port} ← {r.source} <span className="text-red-400">{r.risk}</span></div>
                    ))}
                    {sg.risk === 'HIGH' && (
                      <button
                        onClick={() => simulateAwsFix('Remove 0.0.0.0/0 TCP/22 Inbound Rule', sg.sgId, 'cld-3')}
                        className="px-3 py-1 rounded bg-cyan-600 hover:bg-cyan-500 text-white font-semibold"
                      >
                        Revoke Open SSH Rule (Simulated)
                      </button>
                    )}
                  </div>
                ))}
                {ws.vpcAndNetwork.nacls.map((n: any) => (
                  <div key={n.naclId} className="p-2.5 rounded bg-slate-950 border border-slate-800 font-mono text-[11px] text-slate-300">
                    NACL {n.naclId} ({n.subnet}): {n.rules.join(' | ')}
                  </div>
                ))}
              </div>
              <div className="soc-panel rounded-xl p-4 space-y-2.5">
                <h3 className="text-xs font-bold uppercase text-indigo-300 flex items-center gap-1.5"><Server className="w-3.5 h-3.5" /> EC2 Instances & IMDS Hardening</h3>
                {ws.vpcAndNetwork.ec2Instances.map((ec: any) => (
                  <div key={ec.instanceId} className="p-3 rounded bg-slate-900/75 border border-slate-800 space-y-1">
                    <div className="font-mono font-bold text-white">{ec.name} ({ec.instanceId})</div>
                    <div className="font-mono text-[11px] text-slate-400">Private: {ec.privateIp} · Public: {ec.publicIp || 'None'} · Role: {ec.role}</div>
                    <div className={`font-mono text-[11px] ${ec.imdsVersion.includes('IMDSv1') ? 'text-red-400 font-bold' : 'text-emerald-400'}`}>Metadata: {ec.imdsVersion}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {svcTab === 'detect' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
              <div className="soc-panel rounded-xl p-4 space-y-2">
                <h3 className="text-xs font-bold uppercase text-red-400 flex items-center gap-1.5"><ShieldAlert className="w-3.5 h-3.5" /> Amazon GuardDuty Findings</h3>
                {ws.securityServices.guardDutyFindings.map((g: any) => (
                  <div key={g.id} className="p-2.5 rounded bg-slate-900/75 border border-red-500/30 space-y-1">
                    <div className="flex justify-between"><span className="font-mono text-red-300 font-bold">{g.type}</span><SeverityBadge severity={g.severity} /></div>
                    <div className="text-slate-400 font-mono text-[10px]">Resource: {g.resource} · IP: {g.ip}</div>
                  </div>
                ))}
              </div>
              <div className="soc-panel rounded-xl p-4 space-y-2">
                <h3 className="text-xs font-bold uppercase text-amber-300">AWS Config & CloudWatch Alarms</h3>
                {ws.securityServices.awsConfigRules.map((c: any) => (
                  <div key={c.rule} className="p-2 rounded bg-slate-900/75 border border-slate-800 flex justify-between items-center">
                    <span className="font-mono text-slate-200">{c.rule}</span>
                    <StatusBadge status={c.compliance === 'COMPLIANT' ? 'HEALTHY' : 'BREACHED'} />
                  </div>
                ))}
                {ws.securityServices.cloudWatchAlarms.map((cw: any) => (
                  <div key={cw.name} className="p-2 rounded bg-red-500/10 border border-red-500/30 font-mono text-[11px] text-red-300">
                    ALARM: {cw.name} ({cw.metric})
                  </div>
                ))}
              </div>
              <div className="soc-panel-accent rounded-xl p-4 space-y-2">
                <h3 className="text-xs font-bold uppercase text-cyan-300">AWS Security Hub Compliance</h3>
                <div className="text-3xl font-bold font-mono text-white">{ws.securityServices.securityHub.overallScore}%</div>
                <div className="text-slate-300">CIS AWS Foundations: <strong className="text-cyan-300">{ws.securityServices.securityHub.cisAwsFoundationsPct}%</strong></div>
                <div className="text-slate-300">AWS Foundational Best Practices: <strong className="text-amber-300">{ws.securityServices.securityHub.awsFsbpPct}%</strong></div>
                <div className="text-red-400 font-mono">Critical Failed Controls: {ws.securityServices.securityHub.criticalFailedControls}</div>
              </div>
            </div>
          )}
        </div>
      )}
    </ToolWorkspaceShell>
  );
};
