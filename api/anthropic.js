// Server-side proxy to Anthropic. The API key lives ONLY here (env var).
// Forwards the request body verbatim and returns Anthropic's response verbatim
// (status + JSON) so the SPA's existing success/error handling keeps working.
import { requireAuth } from './_lib/auth.js';

export default requireAuth(async (req, res) => {
  if (req.method !== 'POST') { res.status(405).end(); return; }
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) { res.status(500).json({ error: 'Server is missing ANTHROPIC_API_KEY' }); return; }
  try {
    const upstream = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': key,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify(req.body),
    });
    const text = await upstream.text();
    res.status(upstream.status);
    res.setHeader('content-type', 'application/json');
    res.send(text);
  } catch (e) {
    res.status(502).json({ error: { message: 'Upstream error: ' + e.message } });
  }
});
