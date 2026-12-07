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

## Quick start

Requires Node.js 22+, npm, Docker Desktop, and a free local port 3000 and 5432.

```bash
cp .env.example .env.local
cp .env.example .env
# Replace SESSION_SECRET and IMPORT_API_KEY in both files with long random values.
npm ci
docker compose up -d db
npm run db:migrate
npm run db:seed
npx playwright install chromium
npm run dev
```

Visit **http://localhost:3000**. `.env.local` is used by Next.js and the migration/seed scripts. `.env` supplies secrets for the optional full Docker Compose app. Both are ignored by Git. Seeding resets the demo tables, so do not run it against adapted client data.

For a production build locally, use `npm run build && npm run start`. To stop, press Ctrl+C in the app terminal and run `docker compose down`. The named PostgreSQL volume persists until deliberately removed.

### Full Docker Compose

After creating `.env` with strong secrets:

```bash
docker compose --profile full up -d --build
docker compose --profile full exec app sh -c 'DATABASE_URL=postgres://portal:portal_local@db:5432/portal node --import tsx scripts/migrate.ts'
docker compose --profile full exec app sh -c 'DATABASE_URL=postgres://portal:portal_local@db:5432/portal node --import tsx scripts/seed.ts'
docker compose --profile full down
```

The initial container build downloads Playwright Chromium and its Linux dependencies. The Compose app uses the same database volume as the local setup. Avoid seeding again if you have added data.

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

Playwright covers desktop and mobile login, authorization and tenant isolation, KPI and filter checks, CSV and PDF export, navigation, and admin workspace selection. Run the app and seed the database before testing. The suite can start the dev server if port 3000 is free.

## Current limitations

- The data is synthetic and uses a simple daily campaign grain. There is no live Google, Meta, or LinkedIn connection yet.
- The import endpoint uses a single application API key. Production connectors should use per-source keys, rotation, rate limits, and audit logs.
- Login has password hashing and signed cookies but no MFA, password reset, or rate limiting. Add these and HTTPS before deployment.
- Workspace creation is implemented; user invitation and account recovery workflows are planned.
- Revenue is attributed to the campaign totals supplied by the importer; there is no cross-platform attribution model.
