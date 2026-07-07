// Setup diagnostic — visit /api/health to see what's configured. No secrets are returned
// (only booleans + the DB error message). Safe to remove once login works.
import { sql } from './_lib/db.js';

export default async function handler(req, res) {
  const out = {
    hasDatabaseUrl: !!(process.env.DATABASE_URL || process.env.POSTGRES_URL),
    hasSessionSecret: !!process.env.SESSION_SECRET,
    hasServerAnthropicKey: !!process.env.ANTHROPIC_API_KEY,
    db: 'unknown',
    usersTable: false,
    userCount: null,
    adminCount: null,
    error: null,
  };
  try {
    await sql`SELECT 1`;
    out.db = 'connected';
    try {
      const { rows } = await sql`SELECT count(*)::int AS n FROM users`;
      out.usersTable = true;
      out.userCount = rows[0].n;
      const a = await sql`SELECT count(*)::int AS n FROM users WHERE role = 'admin'`;
      out.adminCount = a.rows[0].n;
    } catch (e) {
      out.error = 'Connected, but the "users" table query failed — did you run schema.sql? [' + e.message + ']';
    }
  } catch (e) {
    out.db = 'FAILED';
    out.error = 'Cannot connect to the database — check DATABASE_URL and that RDS is reachable from Vercel. [' + e.message + ']';
  }
  res.status(200).json(out);
}
