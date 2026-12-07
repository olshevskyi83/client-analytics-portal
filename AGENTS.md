<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project Guidelines (`client-analytics-portal` / Signalboard)
- **Stack**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 3, Recharts, PostgreSQL 16 (`pg`), `jose` (HS256 JWT), `bcryptjs`, Playwright (E2E + PDF).
- **Commands**: `docker compose -f docker-compose.yml -f docker-compose.demo.yml up -d --build`, `npm run typecheck`, `npm test`, `npm run verify:logs`, `npm run verify:deployment`, `node scripts/screenshots.mjs`. See `DEPLOYMENT.md` for first-time migration and seed commands.
- **Tenant isolation**: Always resolve the active workspace via `tenantFor(user, requested)` in `src/lib/auth.ts`. Never trust client-supplied `tenant` parameters for `client` role users.
- **KPI math**: Store raw daily counts/amounts in `daily_metrics`; compute ratios (`ROAS`, `CPA`, `CTR`, `CPC`, `clickToConversion`) from summed totals in `src/lib/analytics.ts`.
- **CSRF & redirects**: Cookie-authenticated POST routes must check `sameOrigin(req)` and use `redirectUrl(req, path)` from `src/lib/security.ts`, which uses configured `APP_ORIGIN` and never request Host headers.
- **Secrets & demo data**: Never commit `.env`, `.env.local`, or real client data. Seed data is synthetic.
