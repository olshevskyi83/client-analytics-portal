import type { Instrumentation } from 'next';
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const { log } = await import('./lib/logger');
  const { pool } = await import('./lib/db');
  log('info', 'application.startup', { pid: process.pid });
  try { await pool.query('SELECT 1'); log('info', 'database.connectivity', { status: 'healthy' }); }
  catch { log('error', 'database.connectivity', { status: 'unhealthy' }); }
  for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.once(signal, () => log('info', 'application.shutdown', { signal, pid: process.pid }));
  }
}
export const onRequestError: Instrumentation.onRequestError = async (error) => {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const { log } = await import('./lib/logger');
  log('error', 'application.error', { error_type: error instanceof Error ? error.name : 'Unknown' });
};
