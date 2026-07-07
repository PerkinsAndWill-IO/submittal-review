// Apply schema.sql to the Postgres database (AWS RDS / Aurora, or any Postgres).
// Usage (local):  node --env-file=.env.local scripts/migrate.js
// Needs DATABASE_URL (or POSTGRES_URL) in the environment.
import { sql, pool } from '../api/_lib/db.js';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const ddl = readFileSync(join(here, '..', 'schema.sql'), 'utf8');

const client = await sql.connect();
try {
  await client.query(ddl); // pg runs the whole multi-statement DDL in one simple query
  console.log('Schema applied.');
} finally {
  client.release();
  await pool.end();
}
