import crypto from 'node:crypto';

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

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

  const expectedCode = process.env.BLOG_EDITOR_CODE;
  if (!expectedCode) {
    return res.status(500).json({ error: 'BLOG_EDITOR_CODE is not configured on the server.' });
  }

  const { code, slug, markdown, title } = req.body || {};
  if (!code || typeof code !== 'string' || !safeEqual(code.trim(), expectedCode.trim())) {
    return res.status(401).json({ error: 'Incorrect editor code.' });
  }

  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    return res.status(501).json({
      configured: false,
      error: 'Live publishing is not connected yet. Add GITHUB_TOKEN in Vercel Environment Variables to publish directly from this page.',
    });
  }

  const cleanSlug = String(slug || '').trim().toLowerCase();
  if (!SLUG_RE.test(cleanSlug) || cleanSlug.length > 100) {
    return res.status(400).json({ error: 'Invalid post slug. Use lowercase letters, numbers, and hyphens only.' });
  }

  if (typeof markdown !== 'string' || !markdown.trim()) {
    return res.status(400).json({ error: 'Post content cannot be empty.' });
  }
  if (markdown.length > 200_000) {
    return res.status(413).json({ error: 'Post is too large.' });
  }

  const repo = process.env.GITHUB_REPO || 'Dhayanithi-545/my-portfolio';
  const branch = process.env.GITHUB_BRANCH || 'master';
  const filePath = `src/content/blogs/${cleanSlug}.md`;
  const apiUrl = `https://api.github.com/repos/${repo}/contents/${filePath}`;

  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'dhayanithi-portfolio-blog-writer',
    'Content-Type': 'application/json',
  };

  try {
    // Check if the file already exists so we pass its SHA when updating
    let existingSha = undefined;
    const getRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch)}`, { headers });
    if (getRes.ok) {
      const existing = await getRes.json();
      existingSha = existing.sha;
    } else if (getRes.status !== 404) {
      const errBody = await getRes.text();
      console.error('[publish-blog] GitHub GET error:', getRes.status, errBody);
      return res.status(502).json({ error: 'Could not check repository file on GitHub.' });
    }

    const commitMessage = existingSha
      ? `Update blog post: ${String(title || cleanSlug).slice(0, 60)}`
      : `Publish blog post: ${String(title || cleanSlug).slice(0, 60)}`;

    const putRes = await fetch(apiUrl, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        message: commitMessage,
        content: Buffer.from(markdown, 'utf8').toString('base64'),
        branch,
        ...(existingSha ? { sha: existingSha } : {}),
      }),
    });

    if (!putRes.ok) {
      const errBody = await putRes.text();
      console.error('[publish-blog] GitHub PUT error:', putRes.status, errBody);
      return res.status(502).json({ error: 'GitHub rejected the publish commit. Check GITHUB_TOKEN permissions.' });
    }

    const result = await putRes.json();
    return res.status(200).json({
      ok: true,
      updated: Boolean(existingSha),
      commitUrl: result?.commit?.html_url || null,
      path: filePath,
    });
  } catch (err) {
    console.error('[publish-blog] Unexpected error:', err);
    return res.status(500).json({ error: 'Failed to publish post.' });
  }
}
