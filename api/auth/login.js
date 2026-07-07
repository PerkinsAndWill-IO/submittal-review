import { sql } from '../_lib/db.js';
import { verifyPassword, signSession, sessionCookie, isSecure } from '../_lib/auth.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') { res.status(405).end(); return; }
  try {
    const { email, password } = req.body || {};
    if (!email || !password) { res.status(400).json({ error: 'Email and password required' }); return; }
    const { rows } = await sql`SELECT id, password_hash FROM users WHERE email = ${String(email).toLowerCase()}`;
    const u = rows[0];
    if (!u || !verifyPassword(password, u.password_hash)) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }
    const token = await signSession(u.id);
    res.setHeader('Set-Cookie', sessionCookie(token, isSecure(req)));
    res.status(200).json({ ok: true });
  } catch (e) {
    // Surface the real cause during setup (DB unreachable, missing table, bad DATABASE_URL, …).
    res.status(500).json({ error: 'Server error: ' + e.message });
  }
}
