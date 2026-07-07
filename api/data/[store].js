// Project-scoped CRUD for the four data stores. Every record is scoped to the
// caller's project_id; users only ever see/modify their own project's data.
//
//   GET    /api/data/{store}          -> array of records (newest first)
//   POST   /api/data/{store}          -> create (no id) or update (with id); returns { id }
//   DELETE /api/data/{store}?id=...    -> delete one
//
// The returned records merge the server id + blobUrl back onto the stored JSON so
// the SPA's existing shapes (r.id, r.blobUrl, r.findings, …) are preserved.
import { sql } from '@vercel/postgres';
import { requireAuth } from '../_lib/auth.js';

const STORES = { specs: 1, reviews: 1, extractions: 1, checklists: 1 };

export default requireAuth(async (req, res) => {
  const store = req.query.store;
  if (!STORES[store]) { res.status(404).json({ error: 'Unknown store' }); return; }

  const pid = req.user.project_id;
  if (!pid) { res.status(400).json({ error: 'No project assigned — ask an admin to add you to a project.' }); return; }

  if (req.method === 'GET') {
    const { rows } = await sql.query(
      `SELECT id, data, blob_url, created_at FROM ${store} WHERE project_id = $1 ORDER BY created_at DESC`,
      [pid]
    );
    res.status(200).json(rows.map((r) => ({ ...r.data, id: r.id, blobUrl: r.blob_url })));
    return;
  }

  if (req.method === 'POST') {
    const body = req.body || {};
    const id = body.id || null;
    const blobUrl = body.blobUrl ?? null;
    // Strip server-managed fields out of the stored JSON.
    const { id: _i, blobUrl: _b, created_at: _c, ...data } = body;
    if (id) {
      const { rows } = await sql.query(
        `UPDATE ${store} SET data = $1, blob_url = $2 WHERE id = $3 AND project_id = $4 RETURNING id`,
        [data, blobUrl, id, pid]
      );
      if (!rows[0]) { res.status(404).json({ error: 'Not found' }); return; }
      res.status(200).json({ id: rows[0].id });
    } else {
      const { rows } = await sql.query(
        `INSERT INTO ${store} (project_id, created_by, data, blob_url) VALUES ($1, $2, $3, $4) RETURNING id`,
        [pid, req.user.id, data, blobUrl]
      );
      res.status(200).json({ id: rows[0].id });
    }
    return;
  }

  if (req.method === 'DELETE') {
    const id = req.query.id;
    if (!id) { res.status(400).json({ error: 'id required' }); return; }
    await sql.query(`DELETE FROM ${store} WHERE id = $1 AND project_id = $2`, [id, pid]);
    res.status(200).json({ ok: true });
    return;
  }

  res.status(405).end();
});
