// Perkins&Will Mantle SSO helper (ports first-pw-app, but keeps the client secret server-side).
//
//   GET  /api/sso            → public config for the browser { mantleUrl, clientId, redirectUri, configured }
//   POST /api/sso  { code }  → exchanges the auth code for an access_token using MANTLE_CLIENT_SECRET
//
// The browser does the /oauth/authorize redirect (client_id is public) and calls Mantle's
// GraphQL getUser with the bearer token directly; only the token exchange (which needs the
// secret) runs here, so the secret never reaches the browser or the repo.
//
// Vercel env vars required:
//   MANTLE_API_URL       e.g. https://mantle.pwdevs.net
//   MANTLE_CLIENT_ID
//   MANTLE_CLIENT_SECRET
//   MANTLE_REDIRECT_URI  must exactly match a redirect URI registered on the Mantle app
export default async function handler(req, res) {
  // Accept either spelling: MANTLE_* (correct) or MANTEL_* (common typo).
  const env = (a, b) => process.env[a] || process.env[b];
  const mantleUrl = env('MANTLE_API_URL', 'MANTEL_API_URL');
  const clientId = env('MANTLE_CLIENT_ID', 'MANTEL_CLIENT_ID');
  const redirectUri = env('MANTLE_REDIRECT_URI', 'MANTEL_REDIRECT_URI');
  const clientSecret = env('MANTLE_CLIENT_SECRET', 'MANTEL_CLIENT_SECRET');

  if (req.method === 'GET') {
    res.status(200).json({
      mantleUrl: mantleUrl || null,
      clientId: clientId || null,
      redirectUri: redirectUri || null,
      configured: !!(mantleUrl && clientId && redirectUri && clientSecret),
    });
    return;
  }

  if (req.method === 'POST') {
    const { code } = req.body || {};
    if (!code) { res.status(400).json({ error: 'Missing authorization code' }); return; }
    if (!(mantleUrl && clientId && clientSecret && redirectUri)) {
      res.status(500).json({ error: 'SSO is not configured on the server (set MANTLE_* env vars).' });
      return;
    }
    try {
      const r = await fetch(mantleUrl.replace(/\/$/, '') + '/oauth/token', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          grantType: 'authorization_code',
          code,
          clientId,
          clientSecret,
          redirectUri,
        }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok || !data.access_token) {
        res.status(r.ok ? 502 : r.status).json({ error: data.error || 'Token exchange failed' });
        return;
      }
      res.status(200).json({ access_token: data.access_token });
    } catch (e) {
      res.status(502).json({ error: 'Mantle token endpoint unreachable: ' + e.message });
    }
    return;
  }

  res.status(405).end();
}
