import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
const dir = join(process.cwd(), 'runtime', 'logs');
const files = readdirSync(dir).filter(name => /^app-.*\.jsonl$/.test(name));
if (!files.length) throw new Error('No structured log files found');
const entries = files.flatMap(file => readFileSync(join(dir, file), 'utf8').trim().split('\n').filter(Boolean).map(line => JSON.parse(line)));
const required = ['api.request', 'database.health_check', 'authentication.success', 'export.csv_completed', 'export.pdf_completed'];
for (const event of required) if (!entries.some(entry => entry.event === event)) throw new Error(`Missing log event: ${event}`);
for (const entry of entries) {
  if (!Number.isFinite(Date.parse(entry.timestamp)) || !entry.timestamp.endsWith('Z') || !entry.severity || !entry.version) throw new Error('Malformed log entry');
  const raw = JSON.stringify(entry);
  if (/portal_session|DemoPass123!|local-demo-import-key|local-demo-secret/.test(raw)) throw new Error('Sensitive value found in logs');
}
console.log(JSON.stringify({ result: 'passed', files: files.length, entries: entries.length, checked_events: required }));
