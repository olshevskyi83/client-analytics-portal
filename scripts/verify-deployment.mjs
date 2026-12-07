import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const timestamp = new Date().toISOString();
const origin = process.env.APP_ORIGIN || 'http://localhost:3000';
const command = (file, args) => execFileSync(file, args, { encoding: 'utf8', timeout: 15_000 }).trim();
const result = { deployment_timestamp_utc: timestamp, application: 'client-analytics-portal',
  expected_git_commit: null, application_version: null, deployed_git_commit: null,
  containers: [], health_check: null, database_connectivity: null, http_smoke_tests: [],
  overall_status: 'failed' };
try { result.expected_git_commit = command('git', ['rev-parse', 'HEAD']); }
catch { result.expected_git_commit = 'unknown'; }
try {
  const lines = command('docker', ['compose', 'ps', '--format', 'json']).split('\n').filter(Boolean);
  result.containers = lines.map(line => { const c = JSON.parse(line); return {
    service: c.Service, state: c.State, health: c.Health || null, name: c.Name
  }; });
} catch { result.containers = []; }
try {
  const response = await fetch(new URL('/api/health', origin), { signal: AbortSignal.timeout(10_000) });
  const body = await response.json();
  result.health_check = { http_status: response.status, status: body.status, database: body.database,
    timestamp: body.timestamp };
  result.application_version = body.version;
  result.deployed_git_commit = body.git_commit;
} catch { result.health_check = { status: 'unreachable' }; }
try {
  const output = command('docker', ['compose', 'exec', '-T', 'db', 'sh', '-c', 'pg_isready -U "$POSTGRES_USER" -d "$POSTGRES_DB"']);
  result.database_connectivity = { status: output.includes('accepting connections') ? 'healthy' : 'unhealthy' };
} catch { result.database_connectivity = { status: 'unhealthy' }; }
for (const [path, expected, marker] of [['/login', 200, null], ['/dashboard', 200, 'NEXT_REDIRECT;replace;/login'], ['/api/export/csv', 401, null]]) {
  try {
    const response = await fetch(new URL(path, origin), { redirect: 'manual', signal: AbortSignal.timeout(10_000) });
    const body = marker ? await response.text() : '';
    result.http_smoke_tests.push({ path, expected_status: expected, actual_status: response.status,
      redirect_marker_found: marker ? body.includes(marker) : null,
      passed: response.status === expected && (!marker || body.includes(marker)) });
  } catch { result.http_smoke_tests.push({ path, expected_status: expected, actual_status: null, passed: false }); }
}
const services = ['app', 'db'];
const containersHealthy = services.every(service => result.containers.some(c => c.service === service && c.state === 'running' && c.health === 'healthy'));
result.overall_status = containersHealthy && result.health_check?.status === 'healthy' &&
  result.database_connectivity?.status === 'healthy' && result.http_smoke_tests.every(x => x.passed) &&
  result.expected_git_commit === result.deployed_git_commit ? 'passed' : 'failed';
const outputDir = join(process.cwd(), 'runtime', 'verification');
mkdirSync(outputDir, { recursive: true });
const output = join(outputDir, `deployment-${timestamp.replace(/[:.]/g, '-')}.json`);
writeFileSync(output, JSON.stringify(result, null, 2) + '\n', { mode: 0o600 });
console.log(JSON.stringify({ output, overall_status: result.overall_status, application_version: result.application_version,
  deployed_git_commit: result.deployed_git_commit }));
if (result.overall_status !== 'passed') process.exitCode = 1;
