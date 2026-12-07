# TASKS.md

## MVP Deliverables (Completed)
- [x] PostgreSQL schema (`db/001_init.sql`) and synthetic seed (`scripts/seed.ts`)
- [x] Email/password auth, signed session cookies, and server-enforced tenant isolation
- [x] Marketing dashboard (10 KPIs, previous-period deltas, trend & channel charts, funnel summary, filters)
- [x] Campaigns table, Reports center, White-label Settings, Admin Clients management
- [x] Filtered CSV export and Chromium-rendered branded PDF export
- [x] Authenticated `POST /api/import` upsert endpoint
- [x] Desktop & mobile Playwright E2E suite

## Audit & QA Fixes (Completed)
- [x] Fix `0.0.0.0:3000` redirect bug in `logout`, `settings`, `admin/clients`, and `admin/users` via `redirectUrl`
- [x] Fix mobile dashboard horizontal overflow (`min-w-0` on grid sections)
- [x] Validate calendar dates in `parseFilters` and integer counts in `/api/import`
- [x] Regenerate `public/screenshots/reports-desktop.png` to show the Reports page accurately
- [x] Add regression tests in `tests/portal.spec.ts`

## Stabilization & Deployment Preparation (Completed)
- [x] PDF campaign filter label and cost KPI delta color fixes
- [x] Trusted-origin redirects, constant-time API key comparison, and basic process-local endpoint limits
- [x] Structured JSON logs with UTC timestamps, request IDs, file rotation, and retention caps
- [x] Database health endpoint, Docker health checks, diagnostics export, and actual deployment verification records
- [x] Separate demo/production Compose configuration with private PostgreSQL, persistent logs, and env secrets
- [x] TypeScript, production build, Playwright, health, logging, and security regression verification

## Post-MVP Backlog (Deferred)
- [ ] Live Google Ads, Meta Ads, and LinkedIn Ads OAuth connectors & scheduled sync
- [ ] External analytics warehouse integration
- [ ] Per-source ETL API keys, shared rate limiting for multiple replicas, and long-term audit tooling
- [ ] MFA and self-service password recovery
- [ ] Select an open-source license only with owner approval
