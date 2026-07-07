// Postgres access via node-postgres (pg). Works with AWS RDS / Aurora Postgres
// (and any Postgres, incl. a local one for dev). Exposes a `sql` that supports BOTH:
//   sql`SELECT ... ${a}`      → tagged template, parameterized ($1, $2, …)
//   sql.query(text, params)   → plain parameterized query
// so the existing call sites are unchanged from the @vercel/postgres version.
import pg from 'pg';

const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;
// RDS/Aurora require TLS. Default on (accept the AWS-managed cert chain).
// Set PGSSL=disable for a local Postgres that has no TLS.
const ssl = process.env.PGSSL === 'disable' ? false : { rejectUnauthorized: false };

// Reuse one pool across warm serverless invocations; keep it small (serverless + RDS can
// exhaust connections — use RDS Proxy if you scale up).
const g = globalThis;
export const pool = g.__pgPool || (g.__pgPool = new pg.Pool({
  connectionString,
  ssl,
  max: Number(process.env.PG_POOL_MAX || 3),
}));

export function sql(strings, ...values) {
  let text = '';
  for (let i = 0; i < strings.length; i++) {
    text += strings[i];
    if (i < values.length) text += '$' + (i + 1);
  }
  return pool.query(text, values);
}
sql.query = (text, params) => pool.query(text, params);
sql.connect = () => pool.connect();
