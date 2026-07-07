// Issues a short-lived Vercel Blob client-upload token so the browser uploads
// submittal PDFs (and any large JSON) DIRECTLY to Blob, bypassing the ~4.5MB
// serverless request-body limit. Only authenticated users may request a token.
import { handleUpload } from '@vercel/blob/client';
import { getSession } from '../_lib/auth.js';

export default async function handler(req, res) {
  const user = await getSession(req);
  if (!user) { res.status(401).json({ error: 'Not authenticated' }); return; }
  try {
    const jsonResponse = await handleUpload({
      request: req,
      body: req.body,
      onBeforeGenerateToken: async () => ({
        allowedContentTypes: ['application/pdf', 'application/json'],
        maximumSizeInBytes: 50 * 1024 * 1024,
        addRandomSuffix: true,
      }),
      onUploadCompleted: async () => { /* no-op */ },
    });
    res.status(200).json(jsonResponse);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
}
