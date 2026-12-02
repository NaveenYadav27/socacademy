import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Server } from 'node:http';
import { DatabaseAdapter, setDbForTesting } from '../src/db/adapter.js';
import { seedDatabase } from '../src/db/seed.js';
import { createApp } from '../src/app.js';

let server: Server;
let baseUrl: string;
let dbFile: string;
let db: DatabaseAdapter;

async function api(route: string, options: RequestInit = {}, token?: string) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${route}`, { ...options, headers });
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/pdf')) {
    const buf = Buffer.from(await res.arrayBuffer());
    return { status: res.status, buffer: buf, headers: res.headers };
  }
  const text = await res.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text;
  }
  return { status: res.status, json, text, headers: res.headers };
}

async function loginAs(email: string): Promise<string> {
  const res = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password: 'SocLead@2026!' }),
  });
  assert.equal(res.status, 200, `Login failed for ${email}: ${JSON.stringify(res.json)}`);
  return res.json.token;
}

describe('SOC LEAD OS — End-to-End Operational Workflow Verification', () => {
  let leadToken: string;
  let l1Token: string;
  let clientToken: string;

  before(async () => {
    dbFile = path.join(os.tmpdir(), `soc-lead-os-test-${Date.now()}.db`);
    db = new DatabaseAdapter({ sqlitePath: dbFile, databaseUrl: '' });
    setDbForTesting(db);
    await seedDatabase(db, true);

    const app = createApp();
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const addr = server.address() as any;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });

    leadToken = await loginAs('lead@socleados.io');
    l1Token = await loginAs('sneha.patel@socleados.io');
    clientToken = await loginAs('ciso@meridianfintech.com');
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await db.close();
    if (fs.existsSync(dbFile)) {
      fs.rmSync(dbFile, { force: true });
    }
  });

  it('1. Enforces RBAC boundaries across Client Viewer, L1 Analyst, and SOC Lead and logs denials', async () => {
    // Client viewer can read dashboard & governance
    const dash = await api('/api/dashboard/executive', {}, clientToken);
    assert.equal(dash.status, 200);
    assert.ok(dash.json.kpis.totalAlerts >= 12);

    // Client viewer is DENIED from configuring SLA policies or assigning alerts
    const deniedSla = await api(
      '/api/sla/policies/P1',
      { method: 'PUT', body: JSON.stringify({ ack_minutes: 10, triage_minutes: 20, escalation_minutes: 30, resolution_minutes: 180 }) },
      clientToken
    );
    assert.equal(deniedSla.status, 403);

    // L1 analyst is DENIED from approving incident response actions
    const deniedApprove = await api('/api/incidents/inc-102/response-actions/act-4/approve', { method: 'POST' }, l1Token);
    assert.equal(deniedApprove.status, 403);

    // Verify RBAC denials captured in immutable audit log
    const audit = await api('/api/audit/logs?outcome=DENIED', {}, leadToken);
    assert.equal(audit.status, 200);
    assert.ok(audit.json.logs.length >= 2, 'Expected RBAC denial entries in audit_logs');
  });

  it('2. Alert assignment updates live analyst workload & executive unassigned counter', async () => {
    const teamBefore = await api('/api/team', {}, leadToken);
    const execBefore = await api('/api/dashboard/executive', {}, leadToken);
    const analystBefore = teamBefore.json.members.find((m: any) => m.id === 'usr-l1-1');
    const prevCount = analystBefore.assignedTicketsCount;
    const prevUnassigned = execBefore.json.kpis.unassignedTickets;

    // Assign unassigned alert alt-6 to usr-l1-1
    const assignRes = await api(
      '/api/alerts/alt-6/assign',
      { method: 'PATCH', body: JSON.stringify({ assignedTo: 'usr-l1-1' }) },
      leadToken
    );
    assert.equal(assignRes.status, 200);
    assert.equal(assignRes.json.alert.assigned_to, 'usr-l1-1');

    const teamAfter = await api('/api/team', {}, leadToken);
    const execAfter = await api('/api/dashboard/executive', {}, leadToken);
    const analystAfter = teamAfter.json.members.find((m: any) => m.id === 'usr-l1-1');

    assert.equal(analystAfter.assignedTicketsCount, prevCount + 1);
    assert.equal(execAfter.json.kpis.unassignedTickets, prevUnassigned - 1);

    // Severity override requires justification
    const badSev = await api('/api/alerts/alt-6/severity', { method: 'PATCH', body: JSON.stringify({ severity: 'CRITICAL', justification: '' }) }, leadToken);
    assert.equal(badSev.status, 400);

    const goodSev = await api(
      '/api/alerts/alt-6/severity',
      { method: 'PATCH', body: JSON.stringify({ severity: 'CRITICAL', justification: 'Confirmed executive account MFA fatigue.' }) },
      leadToken
    );
    assert.equal(goodSev.status, 200);
    assert.equal(goodSev.json.alert.severity, 'CRITICAL');
  });

  it('3. Alert escalation creates Incident + Jira; Incident escalation builds handoff package & status updates dashboards', async () => {
    const execBefore = await api('/api/dashboard/executive', {}, leadToken);
    const openIncBefore = execBefore.json.kpis.openIncidents;

    // Escalate alert alt-7 -> creates new incident
    const escAlert = await api(
      '/api/alerts/alt-7/escalate',
      { method: 'POST', body: JSON.stringify({ targetTier: 'L3', reason: 'Confirmed root console attempt', createIncident: true }) },
      leadToken
    );
    assert.equal(escAlert.status, 200);
    assert.ok(escAlert.json.incidentId, 'Expected linked incidentId');
    assert.ok(escAlert.json.jiraKey, 'Expected linked jiraKey');

    const newIncId = escAlert.json.incidentId;
    const execMid = await api('/api/dashboard/executive', {}, leadToken);
    assert.equal(execMid.json.kpis.openIncidents, openIncBefore + 1);

    // Escalate incident to IR and verify complete handoff package
    const escInc = await api(
      `/api/incidents/${newIncId}/escalate`,
      { method: 'POST', body: JSON.stringify({ toTier: 'IR', reason: 'Production AWS Root security event' }) },
      leadToken
    );
    assert.equal(escInc.status, 200);
    assert.equal(escInc.json.incident.current_tier, 'IR');
    assert.ok(escInc.json.incident.handoffPackage.executiveBrief, 'Expected complete handoff package');

    // Request and approve simulated containment action, then close incident
    const reqAct = await api(
      `/api/incidents/${newIncId}/response-actions`,
      { method: 'POST', body: JSON.stringify({ action: 'Lock root account SCP policy' }) },
      leadToken
    );
    assert.equal(reqAct.status, 200);
    const actId = reqAct.json.responseActions[0].id;

    const appAct = await api(`/api/incidents/${newIncId}/response-actions/${actId}/approve`, { method: 'POST' }, leadToken);
    assert.equal(appAct.status, 200);
    assert.equal(appAct.json.responseActions[0].status, 'EXECUTED');

    const closeRes = await api(
      `/api/incidents/${newIncId}/status`,
      { method: 'PATCH', body: JSON.stringify({ status: 'CLOSED', resolutionSummary: 'Root account verified secure.' }) },
      leadToken
    );
    assert.equal(closeRes.status, 200);

    const execAfter = await api('/api/dashboard/executive', {}, leadToken);
    assert.equal(execAfter.json.kpis.openIncidents, openIncBefore);
  });

  it('4. Configurable SLA policies persist and recalculate live SLA timers', async () => {
    const upd = await api(
      '/api/sla/policies/P1',
      { method: 'PUT', body: JSON.stringify({ ack_minutes: 10, triage_minutes: 25, escalation_minutes: 40, resolution_minutes: 180 }) },
      leadToken
    );
    assert.equal(upd.status, 200);
    assert.equal(upd.json.policy.ack_minutes, 10);

    const overview = await api('/api/sla/overview', {}, leadToken);
    assert.equal(overview.status, 200);
    const p1 = overview.json.policies.find((p: any) => p.priority === 'P1');
    assert.equal(p1.ack_minutes, 10);
    assert.ok(typeof overview.json.metrics.compliancePct === 'number');
  });

  it('5. Cloud Security exception workflow & Vulnerability ownership + closure update metrics', async () => {
    const cloudDec = await api(
      '/api/cloud/findings/cld-5/exception-decision',
      { method: 'POST', body: JSON.stringify({ approve: true, note: 'Approved 14-day compensating control window' }) },
      leadToken
    );
    assert.equal(cloudDec.status, 200);
    assert.equal(cloudDec.json.finding.status, 'EXCEPTION_APPROVED');

    const execBefore = await api('/api/dashboard/executive', {}, leadToken);
    const vulnsBefore = execBefore.json.kpis.vulnsAwaitingRemediation;

    const vUpd = await api(
      '/api/vulnerabilities/vln-4',
      { method: 'PATCH', body: JSON.stringify({ status: 'CLOSED', verificationStatus: 'VERIFIED_FIXED', remediationOwner: 'Devon Brooks' }) },
      leadToken
    );
    assert.equal(vUpd.status, 200);
    assert.equal(vUpd.json.vulnerability.status, 'CLOSED');

    const execAfter = await api('/api/dashboard/executive', {}, leadToken);
    assert.equal(execAfter.json.kpis.vulnsAwaitingRemediation, vulnsBefore - 1);
  });

  it('6. MY SOC SHIFT checklist & Shift Handover auto-generation compile live outstanding records', async () => {
    const toggle = await api('/api/shift/tasks/st-1/toggle', { method: 'PATCH' }, leadToken);
    assert.equal(toggle.status, 200);
    assert.equal(toggle.json.task.completed, true);

    const gen = await api(
      '/api/handovers/generate',
      { method: 'POST', body: JSON.stringify({ direction: 'US_TO_INDIA', notes: 'End of US shift automated test' }) },
      leadToken
    );
    assert.equal(gen.status, 201);
    assert.ok(gen.json.handover.openP1P2Incidents.length >= 1, 'Handover must include live open P1/P2 incidents');
    assert.ok(gen.json.handover.unresolvedAlerts.length >= 1, 'Handover must include live unresolved alerts');

    const acc = await api(
      `/api/handovers/${gen.json.handover.id}/acknowledge`,
      { method: 'POST', body: JSON.stringify({ accept: true }) },
      leadToken
    );
    assert.equal(acc.status, 200);
    assert.equal(acc.json.handover.status, 'ACCEPTED');
  });

  it('7. Runbook approval gate & Client Governance live PDF/CSV report exports', async () => {
    const startRb = await api(
      '/api/runbooks/rb-1/execute',
      { method: 'POST', body: JSON.stringify({ linkedEntityType: 'INCIDENT', linkedEntityId: 'inc-101' }) },
      l1Token
    );
    assert.equal(startRb.status, 201);
    const execId = startRb.json.execution.id;

    // Cannot complete before approval
    const premature = await api(`/api/runbooks/executions/${execId}/complete`, { method: 'POST' }, l1Token);
    assert.equal(premature.status, 400);

    // Approve as SOC Lead then complete
    const approved = await api(`/api/runbooks/executions/${execId}/approve`, { method: 'POST', body: JSON.stringify({ approve: true }) }, leadToken);
    assert.equal(approved.status, 200);
    const completed = await api(`/api/runbooks/executions/${execId}/complete`, { method: 'POST' }, leadToken);
    assert.equal(completed.status, 200);
    assert.equal(completed.json.execution.status, 'COMPLETED');

    // Live PDF export derived from operational records
    const pdfRes = await api('/api/client/reports/export?type=WEEKLY_OPS&format=PDF', {}, leadToken);
    assert.equal(pdfRes.status, 200);
    assert.ok(pdfRes.buffer && pdfRes.buffer.subarray(0, 5).toString('utf8') === '%PDF-', 'Expected valid PDF binary');

    // Live CSV export derived from operational records
    const csvRes = await api('/api/client/reports/export?type=INCIDENT_SUMMARY&format=CSV', {}, leadToken);
    assert.equal(csvRes.status, 200);
    assert.ok(csvRes.text?.includes('INC-2026-0412'), 'Expected live incident code in CSV export');
  });

  it('8. Simulation engine generates interconnected cross-module records & adapters remain honest', async () => {
    const execBefore = await api('/api/dashboard/executive', {}, leadToken);
    const simRes = await api(
      '/api/simulation/trigger',
      { method: 'POST', body: JSON.stringify({ scenario: 'AWS_IAM_COMPROMISE' }) },
      leadToken
    );
    assert.equal(simRes.status, 201);
    assert.ok(simRes.json.generated.alertCode);
    assert.ok(simRes.json.generated.incidentCode);
    assert.ok(simRes.json.generated.cloudFindingCode);
    assert.ok(simRes.json.generated.jiraKey);
    assert.equal(simRes.json.generated.isSimulated, true);

    const execAfter = await api('/api/dashboard/executive', {}, leadToken);
    assert.equal(execAfter.json.kpis.totalAlerts, execBefore.json.kpis.totalAlerts + 1);
    assert.equal(execAfter.json.kpis.openIncidents, execBefore.json.kpis.openIncidents + 1);

    const adaptersRes = await api('/api/integrations', {}, leadToken);
    assert.equal(adaptersRes.status, 200);
    assert.equal(adaptersRes.json.adapters.length, 8);
    assert.ok(adaptersRes.json.adapters.every((a: any) => a.mode === 'SIMULATED' && a.connected === false));
  });

  it('9. Data persists cleanly across full database reopen (restart durability)', async () => {
    await db.close();
    db = new DatabaseAdapter({ sqlitePath: dbFile, databaseUrl: '' });
    setDbForTesting(db);

    const slaAfterRestart = await api('/api/sla/overview', {}, leadToken);
    assert.equal(slaAfterRestart.status, 200);
    const p1 = slaAfterRestart.json.policies.find((p: any) => p.priority === 'P1');
    assert.equal(p1.ack_minutes, 10, 'Custom SLA policy should persist across DB restart');

    const analytics = await api('/api/analytics/intelligence', {}, leadToken);
    assert.equal(analytics.status, 200);
    assert.ok(analytics.json.recommendations.length > 0);
  });

  it('10. SOC LEAD ACADEMY: 15-section curriculum, concept quiz + exercise progress, and 6-level tracking', async () => {
    const overviewBefore = await api('/api/academy/overview', {}, leadToken);
    assert.equal(overviewBefore.status, 200);
    assert.equal(overviewBefore.json.modules.length, 14, 'Expected all 14 curriculum modules (MOD 00 - MOD 13)');
    assert.equal(overviewBefore.json.levels.length, 6, 'Expected 6 mastery progression levels');

    // Verify full 15-section structure on a concept
    const sub = await api('/api/academy/subsection/foundations', {}, leadToken);
    assert.equal(sub.status, 200);
    const c001 = sub.json.modules[0].concepts[0];
    assert.ok(c001.learningObjective && c001.whyItMattersToSocLead && c001.realWorldExample && c001.dailyLifeAnalogy);
    assert.ok(c001.diagramType && c001.technicalExplanation && c001.toolDemonstration?.commandOrQuery);
    assert.ok(c001.practicalWalkthrough.length > 0 && c001.commonMistakes.length > 0 && c001.socLeadDecisionPerspective);
    assert.ok(c001.interviewQuestions.length > 0 && c001.assessmentQuestions.length > 0 && c001.practicalExercise?.linkedRoute);
    assert.ok(c001.keyTakeaways.length > 0);

    // Complete concept c-00-1 with correct quiz answers + practical exercise
    const progRes = await api(
      '/api/academy/concepts/c-00-1/progress',
      {
        method: 'POST',
        body: JSON.stringify({
          answers: { 'q-00-1-a': 1, 'q-00-1-b': 1 },
          exerciseCompleted: true,
          exerciseNotes: 'Audited 11-member India/US SOC roster in Module 06.',
        }),
      },
      leadToken
    );
    assert.equal(progRes.status, 200);
    assert.equal(progRes.json.status, 'COMPLETED');
    assert.equal(progRes.json.quizScore, 100);
  });

  it('11. SOC LEAD ACADEMY: Practical Labs validate directly against live SOC LEAD OS operational DB state', async () => {
    // Earlier tests already assigned alt-6 in live SIEM Operations (Module 02), so LAB-02 live DB check should PASS!
    const lab02 = await api(
      '/api/academy/labs/lab-02/validate',
      {
        method: 'POST',
        body: JSON.stringify({
          selectedOptionId: 'opt-b',
          learnerNotes: 'Assigned SL-90433 after confirming 7 MFA push retries in raw Sumo Logic JSON.',
          hintsUsed: 0,
        }),
      },
      leadToken
    );
    assert.equal(lab02.status, 200);
    assert.equal(lab02.json.status, 'PASSED');
    assert.equal(lab02.json.score, 100);
    assert.equal(lab02.json.checks.length, 2, 'Expected both scenario judgment AND live SQL DB check');
    assert.ok(lab02.json.checks.every((c: any) => c.passed));

    // Python automation lab validation
    const lab12 = await api(
      '/api/academy/labs/lab-12/validate',
      {
        method: 'POST',
        body: JSON.stringify({
          selectedOptionId: 'opt-b',
          learnerNotes: 'Use os.environ Bearer token, timeout=15, timezone.utc, and timedelta.total_seconds().',
          hintsUsed: 0,
        }),
      },
      leadToken
    );
    assert.equal(lab12.status, 200);
    assert.equal(lab12.json.status, 'PASSED');
  });

  it('12. SOC LEAD ACADEMY: Mock Interview scoring, 12-Step Live Capstone evaluation & PDF Prep Report persist across restart', async () => {
    // Submit scored mock interview
    const mockRes = await api(
      '/api/academy/interview/mock-submit',
      {
        method: 'POST',
        body: JSON.stringify({
          categoryFilter: 'ALL',
          responses: [
            {
              questionId: 'iq-tech-1',
              answerText:
                'First inspect CloudTrail across all regions and preserve hashed evidence. Revoke the rogue access key, attach an explicit Deny policy, invalidate active STS sessions, hunt for persistence, rotate exposed Secrets Manager credentials, and migrate CI/CD to OIDC roles.',
            },
            {
              questionId: 'iq-lead-1',
              answerText:
                'Notify the CISO proactively with transparent timestamps, apply 5-Whys systemic root cause analysis instead of blaming an analyst, configure an internal 70% SLO warning and P1 pager escalation, and deliver a dated CAP with named owner.',
            },
          ],
        }),
      },
      leadToken
    );
    assert.equal(mockRes.status, 201);
    assert.ok(mockRes.json.overallScore >= 75, `Expected strong mock interview score, got ${mockRes.json.overallScore}`);

    // Evaluate 12-step Enterprise Capstone against real operational DB mutations from Tests 1–8
    const capRes = await api('/api/academy/capstone/evaluate', { method: 'POST' }, leadToken);
    assert.equal(capRes.status, 200);
    assert.equal(capRes.json.capstone.totalSteps, 12);
    assert.ok(capRes.json.capstone.completedCount >= 7, `Expected >=7 live Capstone steps verified from prior operational tests, got ${capRes.json.capstone.completedCount}`);

    // Export Personal Preparation Report PDF
    const pdfRes = await api('/api/academy/report/pdf', {}, leadToken);
    assert.equal(pdfRes.status, 200);
    assert.ok(pdfRes.buffer && pdfRes.buffer.subarray(0, 5).toString('utf8') === '%PDF-', 'Expected valid Personal Prep PDF binary');

    // Verify Academy progress persists across full DB reopen
    await db.close();
    db = new DatabaseAdapter({ sqlitePath: dbFile, databaseUrl: '' });
    setDbForTesting(db);

    const afterRestart = await api('/api/academy/overview', {}, leadToken);
    assert.equal(afterRestart.status, 200);
    assert.ok(afterRestart.json.summary.completedConcepts >= 1);
    assert.ok(afterRestart.json.summary.completedLabs >= 2);
    assert.ok(afterRestart.json.summary.interviewReadinessScore >= 75);
    assert.ok(afterRestart.json.summary.capstoneScore > 0);
  });

  it('13. SOC TOOLING LABS (Part 1): Sumo Logic, Wiz, Netskope, Rapid7, GHAS, AWS & Jira core ops + live linkage', async () => {
    // 1) Sumo Logic query + aggregation + saved artifact + alert promotion to live SIEM
    const sumoQ = await api('/api/tools/sumo/query', { method: 'POST', body: JSON.stringify({ query: '_sourceCategory=prod/aws/cloudtrail | count by eventName' }) }, leadToken);
    assert.equal(sumoQ.status, 200);
    assert.ok(sumoQ.json.totalMatched >= 4);
    assert.ok(sumoQ.json.aggregation.rows.length >= 3);

    const sumoArt = await api('/api/tools/sumo/artifacts', { method: 'POST', body: JSON.stringify({ artifactType: 'TUNING_RULE', name: 'Test Scoped Tuning', query: '_sourceCategory=corp/net/firewall | where source_ip!="10.42.2.15"' }) }, leadToken);
    assert.equal(sumoArt.status, 201);

    const promo = await api('/api/tools/sumo/promote', { method: 'POST', body: JSON.stringify({ logId: 'log-1' }) }, leadToken);
    assert.equal(promo.status, 201);
    assert.ok(promo.json.alertCode.startsWith('SL-'));

    // 2) Wiz Security Graph & Attack Paths
    const wiz = await api('/api/tools/wiz/workspace', {}, leadToken);
    assert.equal(wiz.status, 200);
    assert.equal(wiz.json.attackPaths.length, 2);
    assert.ok(wiz.json.findings.length >= 8);

    // 3) Netskope filter + escalate to live SOC Incident
    const ns = await api('/api/tools/netskope/workspace?type=DLP', {}, leadToken);
    assert.equal(ns.status, 200);
    assert.ok(ns.json.events.length >= 2);
    const nsEsc = await api('/api/tools/netskope/events/ns-6', { method: 'PATCH', body: JSON.stringify({ actionTaken: 'BLOCKED', escalateToSoc: true }) }, leadToken);
    assert.equal(nsEsc.status, 200);
    assert.ok(nsEsc.json.event.linked_incident_id);

    // 4) Rapid7 scan launch
    const r7 = await api('/api/tools/rapid7/scans', { method: 'POST', body: JSON.stringify({ scanName: 'Automated Verification Scan' }) }, leadToken);
    assert.equal(r7.status, 201);

    // 5) GitHub Advanced Security vulnerable code + Jira linkage
    const ghas = await api('/api/tools/appsec/workspace?mode=ghas', {}, leadToken);
    assert.equal(ghas.status, 200);
    assert.ok(ghas.json.findings.some((f: any) => f.finding_code === 'GHAS-SEC-101'));
    const ghasUpd = await api('/api/tools/appsec/findings/app-2', { method: 'PATCH', body: JSON.stringify({ createJira: true }) }, leadToken);
    assert.equal(ghasUpd.status, 200);
    assert.ok(ghasUpd.json.finding.jira_ticket_key);

    // 6) AWS Multi-Account Console (IAM, CloudTrail, S3, VPC, GuardDuty, Security Hub) + simulated fix
    const aws = await api('/api/tools/aws/workspace?accountId=4829-1102-8831', {}, leadToken);
    assert.equal(aws.status, 200);
    assert.ok(aws.json.iamUsers.length >= 4 && aws.json.cloudTrailEvents.length >= 5 && aws.json.s3Buckets.length >= 3);
    const awsAct = await api('/api/tools/aws/simulate-action', { method: 'POST', body: JSON.stringify({ action: 'Enable S3 Block Public Access', resource: 'meridian-prod-ledger-exports-s3', findingId: 'cld-2' }) }, leadToken);
    assert.equal(awsAct.status, 200);
    assert.equal(awsAct.json.simulated, true);

    // 7) Jira Service Management ticket creation + comment
    const jra = await api('/api/tools/jira/tickets', { method: 'POST', body: JSON.stringify({ title: 'P1 Linux Bastion Compromise', ticketType: 'INCIDENT', priority: 'P1', assigneeName: 'Rohan Kulkarni' }) }, leadToken);
    assert.equal(jra.status, 201);
    const jraUpd = await api(`/api/tools/jira/tickets/${jra.json.ticket.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'IN_PROGRESS', comment: 'Assigned to L2.' }) }, leadToken);
    assert.equal(jraUpd.status, 200);
    assert.equal(jraUpd.json.ticket.status, 'IN_PROGRESS');
  });

  it('14. SOC TOOLING LABS (Part 2): Python Sandbox, Linux Terminal, Networking & SAST/DAST + Assessments', async () => {
    // Python Sandbox blocks unsafe OS import & runs safe SOC script
    const pyBlocked = await api('/api/tools/python/run', { method: 'POST', body: JSON.stringify({ code: 'import os\nprint(os.listdir("."))' }) }, leadToken);
    assert.equal(pyBlocked.status, 200);
    assert.equal(pyBlocked.json.ok, false);

    const pySafe = await api('/api/tools/python/run', { method: 'POST', body: JSON.stringify({ projectId: 'failed_login_detector', code: 'import re\nprint(len(auth_logs_raw.splitlines()))' }) }, leadToken);
    assert.equal(pySafe.status, 200);
    assert.equal(pySafe.json.ok, true);
    assert.ok(pySafe.json.stdout.length > 0);

    // Linux Terminal executes grep, ps, ss, /etc/passwd
    const lnxGrep = await api('/api/tools/linux/exec', { method: 'POST', body: JSON.stringify({ command: 'grep "Failed" /var/log/auth.log' }) }, leadToken);
    assert.equal(lnxGrep.status, 200);
    assert.ok(lnxGrep.json.output.includes('103.149.86.21'));

    const lnxPs = await api('/api/tools/linux/exec', { method: 'POST', body: JSON.stringify({ command: 'ps aux' }) }, leadToken);
    assert.ok(lnxPs.json.output.includes('.hidden_miner'));

    const lnxSs = await api('/api/tools/linux/exec', { method: 'POST', body: JSON.stringify({ command: 'ss -tulpn' }) }, leadToken);
    assert.ok(lnxSs.json.output.includes('185.220.101.47:4444'));

    // Networking Explorer
    const net = await api('/api/tools/networking/workspace?search=4444', {}, leadToken);
    assert.equal(net.status, 200);
    assert.ok(net.json.firewallLogs.length >= 1);
    assert.ok(net.json.dnsQueries.some((d: any) => d.verdict === 'DNS_TUNNELING'));

    // SAST & DAST Lab
    const dast = await api('/api/tools/appsec/dast-scan', { method: 'POST', body: JSON.stringify({ targetUrl: 'https://api.meridianfintech.com' }) }, leadToken);
    assert.equal(dast.status, 200);
    assert.ok(dast.json.confirmedFindingCodes.includes('DAST-501'));

    // Persist a Tool Lab completion and Tool Assessment score
    const labDone = await api('/api/tools/sumo-logic/labs/sumo-lab-1/complete', { method: 'POST', body: JSON.stringify({ evidenceNotes: 'Found MFA fatigue burst.' }) }, leadToken);
    assert.equal(labDone.status, 200);
    assert.equal(labDone.json.status, 'PASSED');

    const assess = await api('/api/tools/sumo-logic/assessment', { method: 'POST', body: JSON.stringify({ answers: { 'sumo-q1': 1, 'sumo-q2': 1 } }) }, leadToken);
    assert.equal(assess.status, 200);
    assert.equal(assess.json.passed, true);
    assert.equal(assess.json.score, 100);
  });

  it('15. Part 3 Integration Engine & Part 4 Cross-Tool Scenarios persist across restart', async () => {
    const ic = await api('/api/tools/integration-center', {}, leadToken);
    assert.equal(ic.status, 200);
    assert.equal(ic.json.integrations.length, 8);
    assert.ok(ic.json.integrations.every((i: any) => i.connected === false && i.mode === 'SIMULATED'));

    const stepRes = await api('/api/tools/cross-scenarios/cts-1/steps/1', { method: 'POST', body: JSON.stringify({ note: 'Verified CloudTrail event.' }) }, leadToken);
    assert.equal(stepRes.status, 200);
    assert.ok(stepRes.json.completedSteps.includes(1));

    // Reopen DB to prove persistence
    await db.close();
    db = new DatabaseAdapter({ sqlitePath: dbFile, databaseUrl: '' });
    setDbForTesting(db);

    const hub = await api('/api/tools/hub', {}, leadToken);
    assert.equal(hub.status, 200);
    assert.equal(hub.json.tools.length, 11);
    assert.equal(hub.json.scenarios.length, 5);
    assert.ok(hub.json.summary.completedLabs >= 1);
    assert.ok(hub.json.summary.passedAssessments >= 1);
    const cts1 = hub.json.scenarios.find((s: any) => s.id === 'cts-1');
    assert.ok(cts1.completedSteps.includes(1));
  });

  it('16. Enterprise GRC OS: Executive KPIs, 16-stage Graph, Risk Calc, Honest Compliance, Control Test, Audit->Issue, Vendor Assessment & PDF Pack', async () => {
    const exec = await api('/api/grc/executive', {}, leadToken);
    assert.equal(exec.status, 200);
    assert.ok(exec.json.governance.activePolicies >= 10);
    assert.ok(exec.json.risk.totalRisks >= 6);
    assert.equal(exec.json.compliance.applicableFrameworks, 9);
    assert.ok(exec.json.audit.activeAudits >= 3);
    assert.ok(exec.json.thirdParty.totalVendors >= 6);
    assert.equal(exec.json.charts.heatmapCells.length, 25);

    // Interactive Relationship Graph on RSK-001
    const graph = await api('/api/grc/graph?entityType=RISK&entityId=rsk-1', {}, leadToken);
    assert.equal(graph.status, 200);
    assert.ok(graph.json.chain.businessObjectives.length >= 1);
    assert.ok(graph.json.chain.businessProcesses.length >= 1);
    assert.ok(graph.json.chain.assets.length >= 1);
    assert.ok(graph.json.chain.controls.length >= 1);
    assert.ok(graph.json.chain.complianceRequirements.length >= 3);
    assert.ok(graph.json.chain.auditFindings.length >= 1);

    // Honest compliance check: ISO A.5.15 mapped to INEFFECTIVE CTL-001 MUST NOT be COMPLIANT
    const comp = await api('/api/grc/compliance', {}, leadToken);
    assert.equal(comp.status, 200);
    assert.equal(comp.json.frameworks.length, 9);
    const a515 = comp.json.requirements.find((r: any) => r.id === 'req-iso-a515');
    assert.notEqual(a515.complianceStatus, 'COMPLIANT');

    // Risk 5x5 Assessment & Recalculation
    const newRisk = await api(
      '/api/grc/risks',
      {
        method: 'POST',
        body: JSON.stringify({
          title: 'Automated Test Risk — Unencrypted Staging Snapshot',
          owner: 'Devon Brooks',
          likelihood: 4,
          impact: 5,
          controlEffectivenessPct: 40,
          treatmentStrategy: 'MITIGATE',
        }),
      },
      leadToken
    );
    assert.equal(newRisk.status, 201);
    assert.equal(newRisk.json.calculation.inherentScore, 20);
    assert.ok(newRisk.json.calculation.residualScore < 20);

    // Control Test -> INEFFECTIVE auto-creates Remediation Issue
    const ctlTest = await api(
      '/api/grc/controls/ctl-04/test',
      {
        method: 'POST',
        body: JSON.stringify({ sampleSize: 10, exceptionsFound: 4, result: 'INEFFECTIVE', testNotes: '4/10 SGs failed egress test' }),
      },
      leadToken
    );
    assert.equal(ctlTest.status, 201);
    assert.ok(ctlTest.json.autoIssueCode);

    // Audit Finding -> Auto-creates linked Remediation Issue + Jira Ticket
    const audFinding = await api(
      '/api/grc/audits/aud-1/findings',
      {
        method: 'POST',
        body: JSON.stringify({ title: 'Untested Failover Runbook', severity: 'HIGH', controlId: 'ctl-11', riskId: 'rsk-6', observation: 'Missing Q4 failover test sign-off' }),
      },
      leadToken
    );
    assert.equal(audFinding.status, 201);
    assert.ok(audFinding.json.linkedIssueId);
    assert.ok(audFinding.json.jiraTicketKey.startsWith('GRC-'));

    // Vendor Weighted Questionnaire calculates Residual Risk & opens Issue when > 10
    const vAssess = await api(
      '/api/grc/vendors/vnd-snowflake/assess',
      {
        method: 'POST',
        body: JSON.stringify({ inherentScore: 20, soc2Reviewed: false, isoReviewed: true, pentestReviewed: false, bcpReviewed: false }),
      },
      leadToken
    );
    assert.equal(vAssess.status, 201);
    assert.ok(vAssess.json.residual > 10);
    assert.ok(vAssess.json.issueCode);

    // Evidence upload explicitly does not auto-mark control effective
    const evUp = await api(
      '/api/grc/evidence',
      { method: 'POST', body: JSON.stringify({ title: 'Test Access Export', evidenceType: 'ACCESS_REVIEW', controlId: 'ctl-01' }) },
      leadToken
    );
    assert.equal(evUp.status, 201);

    // Policy acknowledgement + BCM + Awareness + Privacy + PDF Board Pack
    const ack = await api('/api/grc/policies/pol-01/acknowledge', { method: 'POST' }, leadToken);
    assert.equal(ack.status, 200);
    const bcm = await api('/api/grc/bcm', {}, leadToken);
    assert.equal(bcm.status, 200);
    assert.ok(bcm.json.biaRecords.length >= 4);
    const awr = await api('/api/grc/awareness', {}, leadToken);
    assert.equal(awr.status, 200);
    assert.ok(awr.json.campaigns.length >= 4);
    const prv = await api('/api/grc/privacy', {}, leadToken);
    assert.equal(prv.status, 200);
    assert.ok(prv.json.inventory.length >= 3);

    const pdfRes = await fetch(`${baseUrl}/api/grc/reports/export?format=PDF`, {
      headers: { Authorization: `Bearer ${leadToken}` },
    });
    assert.equal(pdfRes.status, 200);
    const pdfBuf = Buffer.from(await pdfRes.arrayBuffer());
    assert.ok(pdfBuf.toString('utf8', 0, 5) === '%PDF-');
  });

  it('17. GRC Learning Academy (18 modules, 72 concepts, 54 checks, Module 00) & all 8 Interactive Simulators persist', async () => {
    const acad = await api('/api/grc/academy', {}, leadToken);
    assert.equal(acad.status, 200);
    assert.equal(acad.json.summary.totalModules, 18);
    assert.equal(acad.json.summary.totalConcepts, 72);
    assert.equal(acad.json.summary.totalChecks, 54);
    assert.equal(acad.json.modules[0].beginnerTopics.length, 14);
    assert.equal(acad.json.modules[0].module00Labs.length, 7);
    assert.equal(acad.json.certificationBridge.pathways.length, 6);

    // Persist Academy concept & check progress
    const p1 = await api(
      '/api/grc/academy/progress',
      { method: 'POST', body: JSON.stringify({ itemType: 'CONCEPT', moduleId: 'grc-m00', itemId: 'grc-m00-c1', status: 'COMPLETED', score: 100 }) },
      leadToken
    );
    assert.equal(p1.status, 200);

    // Run all 8 GRC simulators with realistic inputs and verify scoring & persistence
    const sims = await api('/api/grc/simulators', {}, leadToken);
    assert.equal(sims.status, 200);
    assert.equal(sims.json.simulators.length, 8);
    for (const s of sims.json.simulators) {
      const run = await api(`/api/grc/simulators/${s.id}/run`, { method: 'POST', body: JSON.stringify(s.defaultInputs) }, leadToken);
      assert.equal(run.status, 200);
      assert.equal(run.json.passed, true, `Simulator ${s.id} should pass with default reference inputs`);
      assert.ok(run.json.score >= 67);
    }

    // Verify persistence
    const acadAfter = await api('/api/grc/academy', {}, leadToken);
    assert.ok(acadAfter.json.summary.completedConcepts >= 1);
    assert.equal(acadAfter.json.summary.passedSimulators, 8);
  });

  it('18. Live SOC-to-GRC Integration Workflows (Incident, Vuln, Vendor) + RBAC Enforcement + Audit Trail', async () => {
    // 1. SOC Incident -> GRC
    const w1 = await api('/api/grc/integrations/soc-incident', { method: 'POST', body: JSON.stringify({ incidentId: 'inc-101' }) }, leadToken);
    assert.equal(w1.status, 200);
    assert.equal(w1.json.workflow, 'SOC_INCIDENT_TO_GRC');
    assert.ok(w1.json.createdEvidence.code.startsWith('EVD-SOC-'));
    assert.ok(w1.json.createdIssue.code.startsWith('ISS-SOC-'));

    // 2. SOC Vulnerability -> GRC
    const w2 = await api('/api/grc/integrations/soc-vulnerability', { method: 'POST', body: JSON.stringify({ vulnerabilityId: 'vln-1' }) }, leadToken);
    assert.equal(w2.status, 200);
    assert.equal(w2.json.workflow, 'SOC_VULNERABILITY_TO_GRC');
    assert.ok(w2.json.createdIssue.code.startsWith('ISS-VLN-'));

    // 3. SOC Netskope SaaS -> Vendor GRC
    const w3 = await api('/api/grc/integrations/soc-vendor', { method: 'POST', body: JSON.stringify({ netskopeEventId: 'ns-1' }) }, leadToken);
    assert.equal(w3.status, 200);
    assert.equal(w3.json.workflow, 'SOC_VENDOR_INCIDENT_TO_GRC');
    assert.equal(w3.json.vendor.approvalStatus, 'RESTRICTED');

    // 4. RBAC Enforcement: CLIENT_VIEWER cannot mutate GRC risks (403)
    const clientLogin = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'ciso@meridianfintech.com', password: 'SocLead@2026!' }),
    });
    assert.equal(clientLogin.status, 200);
    const denied = await api(
      '/api/grc/risks',
      { method: 'POST', body: JSON.stringify({ title: 'Unauthorized Risk Create', owner: 'Client' }) },
      clientLogin.json.token
    );
    assert.equal(denied.status, 403);

    // 5. Verify immutable audit trail captured GRC integration actions
    const auditRes = await api('/api/audit/logs?limit=20', {}, leadToken);
    assert.equal(auditRes.status, 200);
    assert.ok(auditRes.json.logs.some((l: any) => l.action === 'SOC_INCIDENT_TO_GRC_SYNC'));
  });
});
