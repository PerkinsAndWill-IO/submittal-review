// Apply schema.sql to the Postgres database.
// Usage (local):  node --env-file=.env.local scripts/migrate.js
// On Vercel:      the POSTGRES_URL env var is injected automatically.
import { sql } from '@vercel/postgres';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const ddl = readFileSync(join(here, '..', 'schema.sql'), 'utf8');

// @vercel/postgres' tagged template is for parameterized single statements; for a
// multi-statement DDL file we go through the underlying client.
const client = await sql.connect();
try {
  await client.query(ddl);
  console.log('Schema applied.');
} finally {
  client.release();
}
