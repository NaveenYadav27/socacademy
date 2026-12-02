import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Layout } from './components/Layout';
import { LoginPage } from './pages/LoginPage';
import { MySocShiftPage } from './pages/MySocShiftPage';
import { ExecutiveDashboardPage } from './pages/ExecutiveDashboardPage';
import { SiemOperationsPage } from './pages/SiemOperationsPage';
import { CloudSecurityPage } from './pages/CloudSecurityPage';
import { VulnerabilityPage } from './pages/VulnerabilityPage';
import { IncidentCommandPage } from './pages/IncidentCommandPage';
import { TeamManagementPage } from './pages/TeamManagementPage';
import { ShiftHandoverPage } from './pages/ShiftHandoverPage';
import { SlaDeliveryPage } from './pages/SlaDeliveryPage';
import { ClientGovernancePage } from './pages/ClientGovernancePage';
import { RunbooksPage } from './pages/RunbooksPage';
import { AuditRbacPage } from './pages/AuditRbacPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { SimulationIntegrationsPage } from './pages/SimulationIntegrationsPage';

// SOC LEAD ACADEMY Pages (15 Subsections)
import { AcademyDashboardPage } from './pages/academy/AcademyDashboardPage';
import { AcademyModuleStudioPage } from './pages/academy/AcademyModuleStudioPage';
import { AcademyLabsPage } from './pages/academy/AcademyLabsPage';
import { AcademyInterviewPage } from './pages/academy/AcademyInterviewPage';
import { AcademyAssessmentPage } from './pages/academy/AcademyAssessmentPage';
import { AcademyCertificationsPage } from './pages/academy/AcademyCertificationsPage';

// COMPLETE SOC TOOLING LAB ENVIRONMENT
import { ToolingHubPage } from './pages/tools/ToolingHubPage';
import { SumoLogicLabPage } from './pages/tools/SumoLogicLabPage';
import { WizLabPage } from './pages/tools/WizLabPage';
import { NetskopeLabPage } from './pages/tools/NetskopeLabPage';
import { Rapid7LabPage } from './pages/tools/Rapid7LabPage';
import { AppSecLabPage } from './pages/tools/AppSecLabPage';
import { AwsSecurityLabPage } from './pages/tools/AwsSecurityLabPage';
import { JiraLabPage } from './pages/tools/JiraLabPage';
import { PythonLabPage } from './pages/tools/PythonLabPage';
import { LinuxLabPage } from './pages/tools/LinuxLabPage';
import { NetworkingLabPage } from './pages/tools/NetworkingLabPage';
import { ToolIntegrationCenterPage } from './pages/tools/ToolIntegrationCenterPage';

// ENTERPRISE GRC COMMAND CENTER & GRC LEARNING ACADEMY (20 Subsections)
import { GrcExecutiveDashboardPage } from './pages/grc/GrcExecutiveDashboardPage';
import { GrcGovernancePage } from './pages/grc/GrcGovernancePage';
import { GrcRiskWorkspacePage } from './pages/grc/GrcRiskWorkspacePage';
import { GrcCompliancePolicyControlPage } from './pages/grc/GrcCompliancePolicyControlPage';
import { GrcAssetsVendorPage } from './pages/grc/GrcAssetsVendorPage';
import { GrcAuditEvidenceIssuesPage } from './pages/grc/GrcAuditEvidenceIssuesPage';
import { GrcBcmPrivacyAwarenessReportingPage } from './pages/grc/GrcBcmPrivacyAwarenessReportingPage';
import { GrcAcademyPage } from './pages/grc/GrcAcademyPage';
import { GrcSimulatorsPage } from './pages/grc/GrcSimulatorsPage';

const AppRoutes: React.FC = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#070b14] flex items-center justify-center text-cyan-300 font-mono text-sm">
        Initializing SOC LEAD OS Command Interface...
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return (
    <Layout>
      <Routes>
        {/* Operational Command Center Routes (Preserved Intact) */}
        <Route path="/" element={<ExecutiveDashboardPage />} />
        <Route path="/my-shift" element={<MySocShiftPage />} />
        <Route path="/siem" element={<SiemOperationsPage />} />
        <Route path="/cloud" element={<CloudSecurityPage />} />
        <Route path="/vulnerabilities" element={<VulnerabilityPage />} />
        <Route path="/incidents" element={<IncidentCommandPage />} />
        <Route path="/team" element={<TeamManagementPage />} />
        <Route path="/handovers" element={<ShiftHandoverPage />} />
        <Route path="/sla" element={<SlaDeliveryPage />} />
        <Route path="/client" element={<ClientGovernancePage />} />
        <Route path="/runbooks" element={<RunbooksPage />} />
        <Route path="/audit" element={<AuditRbacPage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
        <Route path="/simulation" element={<SimulationIntegrationsPage />} />

        {/* SOC LEAD ACADEMY — All 15 Subsections */}
        <Route path="/academy" element={<AcademyDashboardPage />} />
        <Route
          path="/academy/foundations"
          element={
            <AcademyModuleStudioPage
              subsection="foundations"
              heading="SOC Leadership Foundations"
              subheading="Modules 00 & 01 · Role boundaries, 24×7 US/India operating models, alert/incident lifecycle, and MITRE ATT&CK."
            />
          }
        />
        <Route
          path="/academy/siem"
          element={
            <AcademyModuleStudioPage
              subsection="siem"
              heading="SIEM & Detection Engineering (Sumo Logic)"
              subheading="Module 02 · SIEM architecture, Collectors, Sources, Search Operators, Cloud SIEM Signals/Insights, and false-positive tuning."
            />
          }
        />
        <Route
          path="/academy/incident-response"
          element={
            <AcademyModuleStudioPage
              subsection="incident-response"
              heading="Incident Response & Threat Management"
              subheading="Module 03 · NIST IR lifecycle, evidence preservation, Incident Command, and 7 core enterprise threat scenarios."
            />
          }
        />
        <Route
          path="/academy/cloud-security"
          element={
            <AcademyModuleStudioPage
              subsection="cloud-security"
              heading="AWS & Cloud Security (AWS IAM + Wiz CSPM)"
              subheading="Module 04 · AWS Shared Responsibility, IAM/CloudTrail/VPC/S3/KMS/GuardDuty, Wiz attack paths, and exception governance."
            />
          }
        />
        <Route
          path="/academy/vulnerability-mgmt"
          element={
            <AcademyModuleStudioPage
              subsection="vulnerability-mgmt"
              heading="Vulnerability Management"
              subheading="Module 05 · CVE/CVSS/CWE/EPSS risk-based prioritization across Rapid7, SAST, DAST, and GitHub Advanced Security."
            />
          }
        />
        <Route
          path="/academy/tools-mastery"
          element={
            <AcademyModuleStudioPage
              subsection="tools-mastery"
              heading="Security Tools Mastery (Netskope · Jira · Python Automation)"
              subheading="Modules 06, 07 & 12 · Netskope SASE/CASB/DLP, Jira Security Ops workflows, and Python REST/SLA/Reporting automation."
            />
          }
        />
        <Route
          path="/academy/team-leadership"
          element={
            <AcademyModuleStudioPage
              subsection="team-leadership"
              heading="SOC Team Leadership"
              subheading="Module 08 · Leading 24×7 India & US pods, analyst capacity, coaching, onboarding, QA, and crisis delegation."
            />
          }
        />
        <Route
          path="/academy/sla-delivery"
          element={
            <AcademyModuleStudioPage
              subsection="sla-delivery"
              heading="SLA & Service Delivery Management"
              subheading="Module 09 · SLA vs SLO vs KPI, MTTD/MTTA/MTTR math, backlog aging, and executive missed-SLA Corrective Action Plans."
            />
          }
        />
        <Route
          path="/academy/client-governance"
          element={
            <AcademyModuleStudioPage
              subsection="client-governance"
              heading="Client Governance & Executive Communication"
              subheading="Module 10 · WBR/MBR/QBR leadership, enterprise Risk Registers, audit evidence, vendor risk, and CISO reporting."
            />
          }
        />
        <Route
          path="/academy/shift-management"
          element={
            <AcademyModuleStudioPage
              subsection="shift-management"
              heading="Shift Management & Follow-the-Sun Operations"
              subheading="Module 11 · Zero-drop India↔US handover protocols, overlap huddles, blocker continuity, and formal acceptance sign-off."
            />
          }
        />
        <Route path="/academy/labs" element={<AcademyLabsPage />} />
        <Route path="/academy/interview" element={<AcademyInterviewPage />} />
        <Route path="/academy/assessment" element={<AcademyAssessmentPage />} />
        <Route path="/academy/certifications" element={<AcademyCertificationsPage />} />

        {/* COMPLETE SOC TOOLING LAB ENVIRONMENT — 14 Mandatory Tools + 5 Cross-Tool Scenarios */}
        <Route path="/tools" element={<ToolingHubPage />} />
        <Route path="/tools/sumo-logic" element={<SumoLogicLabPage />} />
        <Route path="/tools/wiz" element={<WizLabPage />} />
        <Route path="/tools/netskope" element={<NetskopeLabPage />} />
        <Route path="/tools/rapid7" element={<Rapid7LabPage />} />
        <Route path="/tools/github-security" element={<AppSecLabPage mode="ghas" />} />
        <Route path="/tools/aws-security" element={<AwsSecurityLabPage />} />
        <Route path="/tools/jira" element={<JiraLabPage />} />
        <Route path="/tools/python" element={<PythonLabPage />} />
        <Route path="/tools/linux" element={<LinuxLabPage />} />
        <Route path="/tools/networking" element={<NetworkingLabPage />} />
        <Route path="/tools/sast-dast" element={<AppSecLabPage mode="sast-dast" />} />
        <Route path="/tools/integrations" element={<ToolIntegrationCenterPage />} />

        {/* GRC COMMAND CENTER — All 20 Operational & Learning Subsections */}
        <Route path="/grc" element={<GrcExecutiveDashboardPage />} />
        <Route path="/grc/governance" element={<GrcGovernancePage />} />
        <Route path="/grc/risk" element={<GrcRiskWorkspacePage mode="engine" />} />
        <Route path="/grc/compliance" element={<GrcCompliancePolicyControlPage mode="compliance" />} />
        <Route path="/grc/policies" element={<GrcCompliancePolicyControlPage mode="policies" />} />
        <Route path="/grc/controls" element={<GrcCompliancePolicyControlPage mode="controls" />} />
        <Route path="/grc/risk-register" element={<GrcRiskWorkspacePage mode="register" />} />
        <Route path="/grc/assets" element={<GrcAssetsVendorPage mode="assets" />} />
        <Route path="/grc/vendors" element={<GrcAssetsVendorPage mode="vendors" />} />
        <Route path="/grc/vendor-assessments" element={<GrcAssetsVendorPage mode="assessments" />} />
        <Route path="/grc/audits" element={<GrcAuditEvidenceIssuesPage mode="audits" />} />
        <Route path="/grc/evidence" element={<GrcAuditEvidenceIssuesPage mode="evidence" />} />
        <Route path="/grc/issues" element={<GrcAuditEvidenceIssuesPage mode="issues" />} />
        <Route path="/grc/bcm" element={<GrcBcmPrivacyAwarenessReportingPage mode="bcm" />} />
        <Route path="/grc/awareness" element={<GrcBcmPrivacyAwarenessReportingPage mode="awareness" />} />
        <Route path="/grc/privacy" element={<GrcBcmPrivacyAwarenessReportingPage mode="privacy" />} />
        <Route path="/grc/frameworks" element={<GrcCompliancePolicyControlPage mode="frameworks" />} />
        <Route path="/grc/reporting" element={<GrcBcmPrivacyAwarenessReportingPage mode="reporting" />} />
        <Route path="/grc/academy" element={<GrcAcademyPage />} />
        <Route path="/grc/simulators" element={<GrcSimulatorsPage />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
};

export const App: React.FC = () => (
  <BrowserRouter>
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  </BrowserRouter>
);

export default App;
