# Signalboard — MarTech client analytics portal

A reusable, multi-tenant marketing performance portal for agencies and consulting teams. This is a working portfolio MVP. All included marketing records and demo identities are **synthetic**; they do not represent real clients.

## Features implemented

- Email/password login with bcrypt hashes, signed HTTP-only session cookies, administrator and client roles, and server-side tenant checks.
- Three independent client workspaces with 120 days of seeded daily metrics, nine campaigns per workspace, and Google Ads, Meta Ads, and LinkedIn Ads channel types.
- Dashboard with calculated spend, revenue, impressions, clicks, conversions, ROAS, CPA, CTR, CPC, and click-to-conversion rate. Date, channel, and campaign filters apply to charts, comparisons, tables, and exports.
- Previous-period comparisons, revenue/spend trend, channel comparison, campaign table, and funnel summary.
- Executive PDF reports generated in Chromium with calculated figures and an SVG performance chart; CSV export of filtered daily records.
- Administrator workspace creation and switching; client-specific branding name, color, and logo URL settings.
- Responsive desktop and mobile layouts, loading and error screens, and empty results messaging.
- Authenticated import API for future ETL jobs and connectors. **Direct advertising-platform integrations are planned, not implemented.**

## Architecture

```mermaid
flowchart LR
  Browser[Browser] --> Next[Next.js pages and API routes]
  Next --> Auth[Signed session and server authorization]
  Auth --> PG[(PostgreSQL)]
  ETL[Future ETL or API connector] --> Import[Authenticated import endpoint]
  Import --> PG
  Next --> PDF[Playwright Chromium PDF]
```

The app uses Next.js 16, React 19, TypeScript, Tailwind CSS 3, Recharts, PostgreSQL 16, Docker Compose, and Playwright. Daily source records live in `daily_metrics`; ratios are derived at request time from sums, so aggregation stays mathematically correct.

## Quick start (local synthetic demo)

Requires Docker Desktop with the Compose plugin. Copy `.env.demo.example` to `.env`, fill every blank required value with a local secret, URL-encode the database password in `DATABASE_URL`, and set `GIT_COMMIT` to `git rev-parse HEAD`.

```bash
cp .env.demo.example .env
# Fill the blank required values in .env before continuing.
docker compose -f docker-compose.yml -f docker-compose.demo.yml up -d --build
docker compose exec -T app node --import tsx scripts/migrate.ts
docker compose exec -T app node --import tsx scripts/seed.ts
```

Visit **http://localhost:3000**. The seed resets demo tables, so do not rerun it after adding data. To stop the demo without deleting its database volume, run `docker compose -f docker-compose.yml -f docker-compose.demo.yml down`.

For local Next.js development, install Node.js 22+ and run `npm ci`. Set `.env.local` to the same local secrets but use `localhost` as the database host in `DATABASE_URL`, then run `npm run dev`. The Docker demo override publishes PostgreSQL only to `127.0.0.1` for this workflow.

For Ubuntu Server 24.04 and production setup, see [DEPLOYMENT.md](DEPLOYMENT.md). The base Compose file keeps PostgreSQL private and binds the app to localhost for a reverse proxy.

## Demo credentials

| Role | Email | Password |
| --- | --- | --- |
| Administrator | `admin@demo.local` | `DemoPass123!` |
| Client, Northstar | `northstar@demo.local` | `DemoPass123!` |
| Client, Aperture | `aperture@demo.local` | `DemoPass123!` |
| Client, Summit | `summit@demo.local` | `DemoPass123!` |

These are public demo credentials created only by the synthetic seed script. Change or remove them before any client deployment.

## API

| Endpoint | Access | Purpose |
| --- | --- | --- |
| `POST /api/auth/login` | Public | JSON `{ "email": "...", "password": "..." }`; sets session cookie. |
| `POST /api/auth/logout` | Signed in | Clears session. |
| `GET /api/export/csv` | Signed in | CSV daily records. Optional `from`, `to`, `channel`, `campaign`, and admin-only `tenant` query parameters. |
| `GET /api/export/pdf` | Signed in | Branded executive PDF; same filters. |
| `POST /api/admin/clients` | Admin | Form fields `name`, `slug`, `email`, `password`; creates workspace and client login. |
| `POST /api/admin/users` | Admin | Form fields `user_id`, `password`; resets a client password. |
| `POST /api/settings` | Signed in | Form fields `name`, `primary_color`, `logo_url`; admin may send `tenant`. |
| `POST /api/import` | API key | Upserts a campaign's daily metrics for an existing tenant. |
| `GET /api/health` | Public | Database health, version, Git commit, UTC timestamp. |
| `GET /api/diagnostics` | Administrator | Download deployment diagnostics JSON. |

Import requests need `x-api-key: <IMPORT_API_KEY>` and JSON such as:

```json
{
  "tenantSlug": "northstar",
  "campaign": "Spring Search",
  "channel": "Google Ads",
  "date": "2026-12-01",
  "spend": 125.5,
  "revenue": 620,
  "impressions": 9000,
  "clicks": 280,
  "conversions": 6
}
```

`channel` must be one of `Google Ads`, `Meta Ads`, or `LinkedIn Ads`. Values must be non-negative numbers. Repeating the same tenant/campaign/date replaces the day's metrics. An unknown tenant returns 404. Import authentication is separate from browser sessions, so ETL jobs can use a dedicated secret. Source platform ingestion, scheduling, token refresh, and attribution reconciliation are outside this MVP.

## Screenshots of the running app

![Desktop dashboard](public/screenshots/dashboard-desktop.png)

![Desktop campaigns](public/screenshots/campaigns-desktop.png)

![Desktop reports](public/screenshots/reports-desktop.png)

![Mobile dashboard](public/screenshots/dashboard-mobile.png)

Screenshots are captured from the local seeded application with `node scripts/screenshots.mjs`.

## Tests

```bash
npm test
```

Playwright covers desktop and mobile login, authorization and tenant isolation, KPI and filter checks, CSV and PDF export, navigation, admin workspace selection, redirect safety, and endpoint rate limits. Run the app and seed the database before testing. The suite can start the dev server if port 3000 is free.

## Deployment verification and logs

The application writes bounded JSON logs to `runtime/logs` (180-day default retention, 1 GiB cap). `npm run verify:logs` checks actual log records. `npm run verify:deployment` saves an actual timestamped JSON report to `runtime/verification`. Both directories are ignored by Git. See [DEPLOYMENT.md](DEPLOYMENT.md) for the production configuration and reverse proxy notes.

## Current limitations

- The data is synthetic and uses a simple daily campaign grain. There is no live Google, Meta, or LinkedIn connection yet.
- The import endpoint uses a single application API key and a process-local rate limit. Production connectors should use per-source keys, rotation, and a shared rate-limit store when scaling to multiple app replicas.
- Login has password hashing, signed cookies, and a process-local rate limit, but no MFA or self-service password reset. Configure HTTPS at the reverse proxy before deployment.
- Workspace creation is implemented; user invitation and account recovery workflows are planned.
- Revenue is attributed to the campaign totals supplied by the importer; there is no cross-platform attribution model.
