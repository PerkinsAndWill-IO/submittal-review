import { getSession } from '../_lib/auth.js';
import { sql } from '@vercel/postgres';

export default async function handler(req, res) {
  const user = await getSession(req);
  if (!user) { res.status(200).json({ user: null }); return; }
  let projectName = null;
  if (user.project_id) {
    const { rows } = await sql`SELECT name FROM projects WHERE id = ${user.project_id}`;
    projectName = rows[0]?.name || null;
  }
  res.status(200).json({
    user: { id: user.id, email: user.email, role: user.role, projectId: user.project_id, projectName },
  });
}
