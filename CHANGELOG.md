# CHANGELOG.md

## [Unreleased] - 2026-12-07 (Stabilization & Deployment Preparation)
### Fixed
- Included the selected campaign name in executive PDF scope and corrected cost KPI delta colors.
- Removed request Host and forwarded Host from redirect destinations; configured `APP_ORIGIN` is authoritative.
- Changed ETL API key checking to constant-time digest comparison and added bounded login/import rate limits.

### Added
- UTC JSON request and lifecycle logs with request IDs, bounded persistent storage, 180-day default retention, and rotation.
- Database health endpoint, Docker health checks, admin diagnostic JSON export, and a timestamped deployment verification script.
- Separate demo and production Compose configuration, private production PostgreSQL, configurable app port, and Ubuntu deployment runbook.
- Security regression tests and log verification script.

### Changed
- Removed the unsupported ISC license metadata; package remains private pending owner license decision.

## [Unreleased] - 2026-12-07 (Technical Audit & QA)
### Fixed
- Fixed `POST /api/auth/logout`, `POST /api/settings`, `POST /api/admin/clients`, and `POST /api/admin/users` redirecting to `http://0.0.0.0:3000/...` when the server is bound to `0.0.0.0` (added `redirectUrl` helper in `src/lib/security.ts`).
- Fixed horizontal overflow on mobile (`390x844`) dashboard by adding `min-w-0` to grid `<section>` containers in `src/app/dashboard/page.tsx`.
- Added calendar date validation in `parseFilters` (`src/lib/analytics.ts`) to prevent PostgreSQL 500 errors on invalid dates (e.g. `2026-02-31`).
- Added integer validation (`Number.isInteger`) for `impressions`, `clicks`, and `conversions` in `POST /api/import`.
- Fixed `scripts/screenshots.mjs` to wait for page headings before capturing and regenerated `public/screenshots/reports-desktop.png`.

### Added
- Added regression tests in `tests/portal.spec.ts` for logout host preservation, mobile viewport overflow, invalid date handling, and `/api/import` auth.
- Added `AGENTS.md`, `PROJECT_SPEC.md`, `TASKS.md`, and `CHANGELOG.md`.

## [1.0.0] - 2026-12-07
- Initial multi-tenant client analytics portal MVP, PostgreSQL schema, synthetic seed, CSV/PDF exports, Docker Compose setup, and Playwright test suite.
