import { readFileSync } from 'node:fs';
import { Pool } from 'pg';
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
try { await pool.query(readFileSync('db/001_init.sql','utf8')); console.log('Migration 001 applied'); }
finally { await pool.end(); }
