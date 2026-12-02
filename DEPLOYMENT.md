# SOC LEAD OS — Deployment & Operations Guide

## 1. Prerequisites

- **Node.js**: v22+ or v24+ (v24 includes native `node:sqlite` for zero-config persistent local mode)
- **PostgreSQL 15+ / Supabase** (optional for local dev; recommended for multi-instance production)
- **Docker & Docker Compose** (optional for containerized deployment)

## 2. Environment Configuration

Copy `.env.example` to `.env` in `soc-lead-os/`:

```bash
cp .env.example .env
```

Key settings:
- `PORT=4000`
- `JWT_SECRET=<strong-random-secret>`
- `DATABASE_URL=postgresql://user:pass@host:5432/soc_lead_os` (leave empty to automatically use persistent local SQLite at `./data/soc-lead-os.db`)
- Optional external integration keys (`SUMOLOGIC_*`, `WIZ_*`, `NETSKOPE_*`, `RAPID7_*`, `GITHUB_*`, `AWS_*`, `JIRA_*`). Leave empty to run cleanly in verified Simulation Mode.

## 3. Local Development Run

```bash
cd soc-lead-os
npm run install:all
npm run migrate
npm run seed
```

Start backend API (port `4000`) and Vite frontend dev server (port `5173`) in separate terminals:

```bash
npm run dev:server
npm run dev:client
```

Open `http://localhost:5173`.

## 4. Production Single-Server Run

Build both backend and frontend bundles (the Express server automatically serves `client/dist`):

```bash
cd soc-lead-os
npm run build
npm run start
```

Open `http://localhost:4000`.

## 5. Docker Compose + PostgreSQL Production Stack

```bash
cd soc-lead-os
docker compose up -d --build
```

This launches:
1. PostgreSQL 16 with `database/migrations/001_initial_schema.sql` and `002_views_and_indexes.sql` pre-applied.
2. `soc-lead-os` serving both `/api/*` and the compiled React SPA on port `4000`, automatically seeding idempotent baseline operational records on first boot.

## 6. Supabase Deployment Notes

1. Create a Supabase project and run `database/migrations/001_initial_schema.sql` followed by `database/migrations/002_views_and_indexes.sql` in the Supabase SQL Editor.
2. Copy the Supabase PostgreSQL connection string into `DATABASE_URL` in `.env`.
3. Run `npm run seed` once to populate the 7 RBAC roles, 11 SOC team accounts, configurable SLA policies, 9 runbooks, and baseline scenarios.
4. Start the Node server with `npm run build && npm run start`.

## 7. Default Seeded Accounts (Password: `SocLead@2026!`)

| Role | Name | Email |
|---|---|---|
| `SOC_LEAD` | Marcus Vance | `lead@socleados.io` |
| `IR_LEAD` | Elena Rostova | `irlead@socleados.io` |
| `L3_ENGINEER` | Arjun Mehta | `arjun.mehta@socleados.io` |
| `L2_ANALYST` | Rohan Kulkarni | `rohan.kulkarni@socleados.io` |
| `L1_ANALYST` | Sneha Patel | `sneha.patel@socleados.io` |
| `CLIENT_VIEWER` | Catherine Brooks | `ciso@meridianfintech.com` |
| `ADMINISTRATOR` | David Chen | `admin@socleados.io` |

## 8. Running Automated Workflow Verification

```bash
cd soc-lead-os
npm run test
```
