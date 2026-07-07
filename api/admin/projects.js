import { sql } from '@vercel/postgres';
import { requireAdmin } from '../_lib/auth.js';

export default requireAdmin(async (req, res) => {
  if (req.method === 'GET') {
    const { rows } = await sql`
      SELECT p.id, p.name, p.created_at,
             (SELECT count(*) FROM users u WHERE u.project_id = p.id) AS user_count
      FROM projects p ORDER BY p.created_at DESC`;
    res.status(200).json(rows);
    return;
  }
  if (req.method === 'POST') {
    const { name } = req.body || {};
    if (!name || !String(name).trim()) { res.status(400).json({ error: 'Project name required' }); return; }
    const { rows } = await sql`
      INSERT INTO projects (name, created_by) VALUES (${String(name).trim()}, ${req.user.id})
      RETURNING id, name, created_at`;
    res.status(200).json(rows[0]);
    return;
  }
  res.status(405).end();
});
