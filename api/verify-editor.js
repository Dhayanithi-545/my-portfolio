import crypto from 'node:crypto';

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const expected = process.env.BLOG_EDITOR_CODE;
  if (!expected) {
    return res.status(500).json({ error: 'Editor code is not configured on the server.' });
  }

  const { code } = req.body || {};
  if (!code || typeof code !== 'string') {
    return res.status(400).json({ error: 'Code is required.' });
  }

  if (!safeEqual(code.trim(), expected.trim())) {
    return res.status(401).json({ error: 'Incorrect editor code.' });
  }

  return res.status(200).json({
    ok: true,
    canPublishLive: Boolean(process.env.GITHUB_TOKEN),
  });
}
