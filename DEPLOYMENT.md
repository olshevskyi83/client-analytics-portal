# Ubuntu Server 24.04 deployment preparation

This runbook prepares a Docker Compose deployment. It does **not** connect to or deploy to a remote host. The owner must provide a domain, TLS certificate, firewall rules, backups, and production secrets.

## Production configuration

1. Install Docker Engine and the Docker Compose plugin on Ubuntu 24.04. Use a dedicated deploy user with access to the project directory.
2. Copy `.env.example` to `.env`. Fill all blank required values with unique random secrets and deployment settings. URL-encode the database password in `DATABASE_URL`; its host must be `db`. Set `APP_ORIGIN` to the external HTTPS origin, for example `https://portal.example.com`. Set `GIT_COMMIT` to the exact checkout commit (`git rev-parse HEAD`). Do not reuse the synthetic demo logins in production.
3. Keep `.env` readable only by the deploy user (`chmod 600 .env`). The file, logs, verification reports, and backups are ignored by Git.
4. Allow inbound HTTPS to the reverse proxy. The app binds to `127.0.0.1:${APP_PORT:-3000}` by default. PostgreSQL has no published port in the production Compose file.
5. Put a TLS reverse proxy such as Nginx in front of the app. Forward requests to `http://127.0.0.1:3000`, set `Host`, `X-Forwarded-Proto`, and `X-Forwarded-For`, and restrict request body size. Redirect HTTP to HTTPS. Application redirects use the configured `APP_ORIGIN`, not forwarded headers.

```bash
docker compose up -d --build
docker compose exec -T app node --import tsx scripts/migrate.ts
npm run verify:deployment
```

**Do not run `db:seed` on a production database.** The seed script resets demo tables. Back up PostgreSQL before upgrades; store backups outside the repository and test restoration separately.

## Demo configuration

Use `.env.demo.example` as the template for a separate local `.env`, with local-only secrets and `APP_ORIGIN=http://localhost:3000`. Add the demo override to publish PostgreSQL only on localhost:

```bash
docker compose -f docker-compose.yml -f docker-compose.demo.yml up -d --build
docker compose exec -T app node --import tsx scripts/migrate.ts
docker compose exec -T app node --import tsx scripts/seed.ts
```

The initial demo seed creates synthetic workspaces and the public demo accounts listed in the README. This override is for a developer machine, not a public server.

## Health, logs, and verification

- `GET /api/health` checks PostgreSQL and returns status, UTC timestamp, version, and deployed Git commit. Docker checks this endpoint; the database has its own `pg_isready` check. Both services restart unless stopped.
- `GET /api/diagnostics` requires an administrator session and downloads a small JSON report. It contains no customer metrics.
- JSON logs are written to `runtime/logs` on the host via a bind mount. Default retention is 180 days, with a 20 MiB file limit and 1 GiB total cap. The app prunes old files automatically. Docker's stdout log driver also rotates at 10 MiB × 5 files. Adjust `LOG_RETENTION_DAYS`, `LOG_MAX_FILE_BYTES`, and `LOG_MAX_TOTAL_BYTES` in `.env` for the host's capacity.
- `npm run verify:deployment` records actual container states, health, PostgreSQL, HTTP smoke tests, version, commit, and UTC deployment time in `runtime/verification/deployment-*.json`. It fails if the deployed commit differs from the checkout. Run it from the deployment directory after each deploy.
- `npm run verify:logs` checks that key events were written and that no demo secret or session cookie appears in the structured log entries.

To stop the stack without deleting PostgreSQL data: `docker compose down`. To start it again: `docker compose up -d`. Avoid `down -v` unless you intend to delete the database volume.

## Current production gaps

The MVP has process-local rate limits, one import API key, and no MFA or self-service password recovery. A multi-replica deployment needs a shared rate-limit store and per-source keys. Set up monitoring, tested database backups, and incident procedures before serving real client data.
