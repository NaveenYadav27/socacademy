# SOC LEAD OS — Enterprise Security Operations Command Center, Learning Academy & Tooling Labs

Production Portal: **https://socacademy.cyberbodha.com**

Full-stack Enterprise Security Operations Leadership & Command Platform combining:
- **Executive SOC Command Center** with live Reset to Baseline, real-time telemetry, and persistent **GRC KPIs** across all tabs (`SOC 2 Type II`, `ISO/IEC 27001`, `NIST CSF 2.0`, `CIS AWS v3`).
- **MY SOC SHIFT** operational command workspace and **12 interconnected SOC modules** (SIEM Operations, Cloud Security AWS/Wiz, Vulnerability Management, Incident Command, 24×7 US/India Team Management, Shift Handovers, SLA & Service Delivery, Client Governance, Runbook Center, Audit & 7-Role RBAC, SOC Analytics, Simulation Engine).
- **SOC LEAD ACADEMY** (15 subsections, 14 curriculum modules, 12 interactive diagrams, 12 live-DB-validated practical labs, 12-step Enterprise Capstone, Interview Prep & Mock Mode, Certification Roadmap, and PDF Preparation Reports).
- **Complete SOC Tooling Lab Environment** covering **14 mandatory tools** (Sumo Logic, Wiz, Netskope, Rapid7 InsightVM, GitHub Advanced Security, AWS IAM, AWS CloudTrail, AWS Cloud Security Services, Jira Service Management, Sandboxed Python SOC Automation, Linux Security Operations Terminal, Networking & Security Protocols, SAST, DAST), **5 End-to-End Cross-Tool Enterprise Scenarios**, and the **Unified Tool Integration Engine**.

---

## Architecture & Deployment

- **Cloud Serverless (24×7 Production)**: Cloudflare Workers (`nodejs_compat` + `httpServerHandler`) + Cloudflare D1 (`socacademy-db`) + Workers Static Assets (`wrangler.jsonc`).
- **Local / Self-Hosted**: Node.js 22+ (`node:sqlite` or PostgreSQL 15+) + React 19 + Vite + Tailwind CSS v4 + ECharts + Docker Compose.

### Quick Start (Local Development)

```bash
# Install dependencies
npm --prefix server install
npm --prefix client install

# Migrate & seed local SQLite database
npm --prefix server run migrate
npm --prefix server run seed

# Build & run
npm --prefix client run build
npm --prefix server run build
npm --prefix server run start
```

### Deploy to Cloudflare Workers + D1

```powershell
powershell -ExecutionPolicy Bypass -File "deploy\cloudflare\deploy-workers.ps1"
```

### Default Demo Credentials
- **SOC Operations Lead**: `lead@socleados.io` / `SocLead@2026!`
- **Administrator**: `admin@socleados.io` / `SocLead@2026!`
- **Incident Response Lead**: `irlead@socleados.io` / `SocLead@2026!`

See [ARCHITECTURE.md](./ARCHITECTURE.md), [DEPLOYMENT.md](./DEPLOYMENT.md), and [TOOL_COMPLETION_MATRIX.md](./TOOL_COMPLETION_MATRIX.md) for full documentation.
