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

## Post-MVP Backlog (Deferred)
- [ ] Live Google Ads, Meta Ads, and LinkedIn Ads OAuth connectors & scheduled sync
- [ ] External analytics warehouse integration
- [ ] Per-source ETL API keys, rate limiting, and audit logs
- [ ] MFA, login rate limiting, and self-service password recovery
- [ ] Add `LICENSE` file if publishing publicly
