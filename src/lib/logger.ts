import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readdirSync, renameSync, statSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import type { NextRequest, NextResponse } from 'next/server';
import packageJson from '../../package.json';

export const appVersion = packageJson.version;
export const gitCommit = process.env.GIT_COMMIT || 'unknown';
const context = new AsyncLocalStorage<{ requestId: string }>();
const dir = process.env.LOG_DIR || join(process.cwd(), 'runtime', 'logs');
const retentionDays = positiveInt(process.env.LOG_RETENTION_DAYS, 180);
const maxTotalBytes = positiveInt(process.env.LOG_MAX_TOTAL_BYTES, 1024 * 1024 * 1024);
const maxFileBytes = positiveInt(process.env.LOG_MAX_FILE_BYTES, 20 * 1024 * 1024);
let lastPrune = 0;
function positiveInt(value: string | undefined, fallback: number) { const n = Number(value); return Number.isSafeInteger(n) && n > 0 ? n : fallback; }
type Detail = Record<string, string | number | boolean | null>;

function prune(now: number) {
  if (now - lastPrune < 60_000) return;
  lastPrune = now;
  const files = readdirSync(dir).filter(name => /^app-.*\.jsonl$/.test(name)).map(name => {
    const path = join(dir, name), stat = statSync(path);
    return { path, mtime: stat.mtimeMs, size: stat.size };
  }).sort((a, b) => a.mtime - b.mtime);
  let total = files.reduce((sum, file) => sum + file.size, 0);
  for (const file of files) {
    if (now - file.mtime > retentionDays * 86400_000 || total > maxTotalBytes) {
      unlinkSync(file.path); total -= file.size;
    }
  }
}

export function log(severity: 'info' | 'warn' | 'error', event: string, detail: Detail = {}) {
  const line = JSON.stringify({ timestamp: new Date().toISOString(), severity, event,
    version: appVersion, git_commit: gitCommit, request_id: context.getStore()?.requestId ?? null,
    ...detail });
  console.log(line);
  try {
    mkdirSync(dir, { recursive: true });
    const now = Date.now(), file = join(dir, `app-${new Date(now).toISOString().slice(0, 10)}.jsonl`);
    if (existsSync(file) && statSync(file).size >= maxFileBytes) {
      renameSync(file, join(dir, `app-${new Date(now).toISOString().slice(0, 10)}-${now}-${randomUUID()}.jsonl`));
    }
    appendFileSync(file, line + '\n', { mode: 0o600 });
    prune(now);
  } catch {
    console.error(JSON.stringify({ timestamp: new Date().toISOString(), severity: 'error', event: 'log.storage_failed', version: appVersion }));
  }
}

export function withApiLogging(handler: (req: NextRequest) => Promise<NextResponse>) {
  return async (req: NextRequest): Promise<NextResponse> => {
    const requestId = randomUUID(), start = performance.now();
    return context.run({ requestId }, async () => {
      let status = 500;
      try {
        const response = await handler(req);
        status = response.status;
        response.headers.set('x-request-id', requestId);
        return response;
      } catch (error) {
        log('error', 'application.error', { error_type: error instanceof Error ? error.name : 'Unknown' });
        throw error;
      } finally {
        log(status >= 500 ? 'error' : status >= 400 ? 'warn' : 'info', 'api.request', {
          method: req.method, route: req.nextUrl.pathname, status,
          duration_ms: Math.round(performance.now() - start)
        });
      }
    });
  };
}
