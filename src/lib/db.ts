import { Pool } from 'pg';
const globalForPg = globalThis as unknown as { pgPool?: Pool };
export const pool = globalForPg.pgPool ?? new Pool({ connectionString: process.env.DATABASE_URL });
if (process.env.NODE_ENV !== 'production') globalForPg.pgPool = pool;
export async function query<T extends Record<string, unknown> = Record<string, unknown>>(sql:string, params:unknown[]=[]):Promise<T[]> { const result=await pool.query(sql,params); return result.rows as T[]; }
