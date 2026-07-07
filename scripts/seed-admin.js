// Seed the first admin user from env.
// Usage (local):  node --env-file=.env.local scripts/seed-admin.js
// Requires: ADMIN_EMAIL, ADMIN_PASSWORD (and DATABASE_URL / POSTGRES_URL).
import { sql, pool } from '../api/_lib/db.js';
import { hashPassword } from '../api/_lib/auth.js';

const email = (process.env.ADMIN_EMAIL || '').toLowerCase();
const password = process.env.ADMIN_PASSWORD || '';
if (!email || !password) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD before running.');
  process.exit(1);
}

const { rows } = await sql`SELECT id FROM users WHERE email = ${email}`;
if (rows[0]) {
  console.log(`Admin already exists: ${email}`);
} else {
  await sql`INSERT INTO users (email, password_hash, role) VALUES (${email}, ${hashPassword(password)}, 'admin')`;
  console.log(`Admin created: ${email}`);
}
await pool.end();
