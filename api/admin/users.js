import { sql } from '@vercel/postgres';
import { requireAdmin, hashPassword } from '../_lib/auth.js';

function tempPassword() {
  return Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6).toUpperCase();
}

export default requireAdmin(async (req, res) => {
  if (req.method === 'GET') {
    const { rows } = await sql`
      SELECT u.id, u.email, u.role, u.project_id, p.name AS project_name, u.created_at
      FROM users u LEFT JOIN projects p ON p.id = u.project_id
      ORDER BY u.created_at DESC`;
    res.status(200).json(rows);
    return;
  }
  if (req.method === 'POST') {
    const { email, role, projectId, password } = req.body || {};
    if (!email || !String(email).trim()) { res.status(400).json({ error: 'Email required' }); return; }
    const r = role === 'admin' ? 'admin' : 'user';
    const pid = r === 'admin' ? (projectId || null) : projectId;
    if (r === 'user' && !pid) { res.status(400).json({ error: 'A user must be assigned to a project' }); return; }
    const pw = (password && String(password)) || tempPassword();
    try {
      const { rows } = await sql`
        INSERT INTO users (email, password_hash, role, project_id)
        VALUES (${String(email).toLowerCase().trim()}, ${hashPassword(pw)}, ${r}, ${pid})
        RETURNING id, email, role, project_id`;
      res.status(200).json({ ...rows[0], tempPassword: pw });
    } catch (e) {
      if (/duplicate|unique/i.test(e.message)) { res.status(409).json({ error: 'A user with that email already exists' }); return; }
      throw e;
    }
    return;
  }
  res.status(405).end();
});
