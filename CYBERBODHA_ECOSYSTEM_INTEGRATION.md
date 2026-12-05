# SOC Academy — CyberBodha Ecosystem OIDC & Entitlement Integration

This document describes the CyberBodha shared identity (`auth.cyberbodha.com`) integration for `socacademy.cyberbodha.com` (`cyberbodha-soc-academy`). Existing SOC LEAD OS, 14 Tooling Labs, Enterprise GRC Command Center, GRC Academy, and D1 database (`socacademy-db`) remain completely intact and independently deployed on Cloudflare Pages.

## 1. Architecture Overview

```mermaid
sequenceDiagram
    participant B as Browser
    participant SOC as socacademy.cyberbodha.com (Pages _worker.js)
    participant AUTH as auth.cyberbodha.com (OIDC + Entitlements)

    B->>SOC: GET /api/auth/oidc/login
    SOC->>B: Host-only HttpOnly tx cookie + 302 to auth.cyberbodha.com/oauth/authorize (PKCE S256)
    B->>AUTH: Authenticate (or reuse auth.cyberbodha.com SSO session)
    AUTH->>B: 302 /api/auth/oidc/callback?code=...&state=...
    B->>SOC: GET /api/auth/oidc/callback
    SOC->>AUTH: POST /oauth/token (code + code_verifier + client_secret)
    AUTH->>SOC: ES256 Access Token + ID Token + Refresh Token
    SOC->>SOC: Verify ES256 JWKS, iss, aud, exp, nonce + seal host-only HttpOnly session cookie
    B->>SOC: GET /api/academy/modules/mod-03 (or /api/grc/academy)
    SOC->>AUTH: POST /api/v1/entitlements/verify (X-Service-Key)
    AUTH->>SOC: { authorized: true|false, reason: active|not_enrolled|expired|revoked }
    SOC->>B: 200 Course Data OR 403 ENTITLEMENT_DENIED (+ immutable audit log)
```

## 2. Canonical Course Entitlement Mapping

| Central `cyberbodha-auth` Course Slug | Unlocked SOC Academy Scope |
| :--- | :--- |
| `soc-l1-analyst` | Level 1 Foundations (`mod-00`, `mod-01`), Sumo Logic/Linux/Networking/Jira labs, SOC Ops |
| `soc-l2-analyst` | Level 2 Technical Operations (`mod-02`, `mod-06`, `mod-07`, `mod-12`), Tooling Labs, SOC Ops |
| `soc-l3-engineer` | Level 3 IR/Cloud/Vuln (`mod-03`, `mod-04`, `mod-05`), Cloud/AppSec Tooling Labs, SOC Ops |
| `soc-analyst-professional` | Levels 1–3 SOC Analyst track, Tooling Labs, SOC Ops |
| `siem-engineering-operations` | Level 2 SIEM & Detection Engineering (`mod-02`, Sumo Logic labs), SOC Ops |
| `soc-lead-program` | Full 6-Level SOC Lead Academy (`mod-00`–`mod-13`), 12-Step Capstone, Tooling Labs, SOC Ops |
| `soc-grc-governance` | **Strictly isolated:** Enterprise GRC Command Center, 18-Module GRC Academy, 8 GRC Simulators, GRC PDF Reports (`/api/grc/*`) |

## 3. Environment Variables (Preview & Production)

> **Deployment Safety:** Never modify production Cloudflare Pages variables, secrets, DNS, or custom domains without explicit approval. Configure on a preview branch deployment first.

| Variable | Scope | Type | Purpose |
| :--- | :--- | :--- | :--- |
| `AUTH_ISSUER_URL` | Pages Runtime | Plain Var | `https://auth.cyberbodha.com` (or preview Worker URL) |
| `AUTH_CLIENT_ID` | Pages Runtime | Plain Var | `socacademy` |
| `AUTH_CLIENT_SECRET` | Pages Secret | Secret | Confidential OIDC client secret registered in `cyberbodha-auth` |
| `AUTH_SESSION_SECRET` | Pages Secret | Secret | 32+ byte random secret for AES-256-GCM host-only cookie sealing |
| `AUTH_SERVICE_KEY` | Pages Secret | Secret | Service key matching `SERVICE_API_KEYS` (`socacademy:<key>`) in `cyberbodha-auth` |
| `LEGACY_DEMO_AUTH_ENABLED` | Pages Runtime | Plain Var | `true` for dual-mode rollout; set `false` when ready to require CyberBodha OIDC exclusively |
| `VITE_CYBERBODHA_HOME_URL` | Build Var (Optional) | Public | Override `https://cyberbodha.com` in preview environments |
| `VITE_ETHICAL_ACADEMY_URL` | Build Var (Optional) | Public | Override `https://ethicalacademy.cyberbodha.com` in preview environments |

## 4. Independent Preview Deployment & Rollback

```bash
# Build frontend, backend, and Cloudflare Pages _worker.js bundle
npm run build
node scripts/build-pages.mjs

# Deploy to an isolated Cloudflare Pages preview branch (never production main without approval)
npx wrangler pages deploy pages-dist --project-name=cyberbodha-soc-academy --branch=feat-ecosystem-oidc
```

**Rollback:** In Cloudflare Dashboard → Pages → `cyberbodha-soc-academy` → Deployments, roll back to the previous verified production deployment, or redeploy the prior `main` commit independently of `cyberbodha.com` and `ethicalacademy.cyberbodha.com`.
