// ── Blog data layer ───────────────────────────────────────────────────────────
// Reads Markdown posts from src/content/blogs/*.md at build time via Vite,
// and merges any local browser drafts/posts saved via /blogs/write.

import authorPhoto from '../assets/dhayanithi.png';

const rawModules = import.meta.glob('../content/blogs/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const LOCAL_POSTS_KEY = 'blog-local-posts-v1';

export const DEFAULT_AUTHOR = {
  name: 'Dhayanithi Anandan',
  username: 'dhayanithi',
  role: 'AI Engineer · Freelance Developer',
  location: 'Chennai, India',
  avatar: authorPhoto,
  bio: 'Building AI-powered systems, RAG architectures, agents, and full-stack web apps that ship to production and stay there.',
};

// Minimal, zero-dependency YAML frontmatter parser
function parseFrontmatter(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) {
    return { data: {}, content: raw.trim() };
  }

  const [, block, content] = match;
  const data = {};
  const lines = block.split(/\r?\n/);
  let currentKey = null;

  for (const line of lines) {
    if (!line.trim() || line.trim().startsWith('#')) continue;

    const listItem = line.match(/^\s*-\s+(.*)$/);
    if (listItem && currentKey) {
      if (!Array.isArray(data[currentKey])) data[currentKey] = [];
      data[currentKey].push(stripQuotes(listItem[1].trim()));
      continue;
    }

    const kv = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!kv) continue;

    const [, key, rawVal] = kv;
    const val = rawVal.trim();
    currentKey = key;

    if (val === '') {
      data[key] = [];
    } else if (val.startsWith('[') && val.endsWith(']')) {
      data[key] = val
        .slice(1, -1)
        .split(',')
        .map((s) => stripQuotes(s.trim()))
        .filter(Boolean);
    } else if (val === 'true') {
      data[key] = true;
    } else if (val === 'false') {
      data[key] = false;
    } else {
      data[key] = stripQuotes(val);
    }
  }

  return { data, content: content.trim() };
}

function stripQuotes(str) {
  if (
    (str.startsWith('"') && str.endsWith('"')) ||
    (str.startsWith("'") && str.endsWith("'"))
  ) {
    return str.slice(1, -1);
  }
  return str;
}

function slugFromPath(path) {
  const filename = path.split('/').pop() || '';
  return filename.replace(/\.md$/, '');
}

export function slugifyText(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/==/g, '')
    .replace(/[`*_~[\]()]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function slugifyHeading(text) {
  return slugifyText(text);
}

export function estimateReadTime(content) {
  const plain = String(content || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[#>*_~=|`-]/g, ' ');
  const words = plain.split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.round(words / 210));
  return { words, minutes, label: `${minutes} min read` };
}

export function extractHeadings(content) {
  const headings = [];
  const lines = String(content || '').split(/\r?\n/);
  let inCodeBlock = false;

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      inCodeBlock = !inCodeBlock;
      continue;
    }
    if (inCodeBlock) continue;

    const match = line.match(/^(##)\s+(.+?)\s*$/);
    if (match) {
      const text = match[2]
        .replace(/==/g, '')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/[`*_]/g, '')
        .trim();
      headings.push({ level: 2, text, id: slugifyHeading(text) });
    }
  }

  return headings;
}

export function serializeMarkdown(post) {
  const title = (post.title || 'Untitled').trim();
  const subtitle = (post.subtitle || '').trim();
  const excerpt = (post.excerpt || subtitle || title).trim();
  const date = (post.date || new Date().toISOString().slice(0, 10)).trim();
  const category = (post.category || 'Personal').trim();
  const tags = Array.isArray(post.tags)
    ? post.tags.map((t) => String(t).trim()).filter(Boolean)
    : [];
  const body = String(post.content || '').trim();

  return [
    '---',
    `title: ${JSON.stringify(title)}`,
    `subtitle: ${JSON.stringify(subtitle)}`,
    `excerpt: ${JSON.stringify(excerpt)}`,
    `date: ${JSON.stringify(date)}`,
    `category: ${JSON.stringify(category)}`,
    `tags: ${JSON.stringify(tags)}`,
    `featured: ${post.featured ? 'true' : 'false'}`,
    `published: ${post.published !== false ? 'true' : 'false'}`,
    '---',
    '',
    body,
    '',
  ].join('\n');
}

function hydratePost(slug, data, content, extra = {}) {
  return {
    slug,
    title: data.title || slug,
    subtitle: data.subtitle || '',
    excerpt: data.excerpt || data.subtitle || '',
    date: data.date || new Date().toISOString().slice(0, 10),
    updated: data.updated || null,
    category: data.category || 'Personal',
    tags: Array.isArray(data.tags) ? data.tags : [],
    coverImage: data.coverImage || null,
    coverCaption: data.coverCaption || null,
    featured: Boolean(data.featured),
    published: data.published !== false,
    author: {
      ...DEFAULT_AUTHOR,
      ...(data.authorName ? { name: data.authorName } : {}),
      ...(data.authorUsername ? { username: data.authorUsername } : {}),
    },
    readTime: estimateReadTime(content),
    content,
    isLocal: false,
    isLocalOverride: false,
    ...extra,
  };
}

function loadRepoPosts() {
  return Object.entries(rawModules).map(([path, raw]) => {
    const { data, content } = parseFrontmatter(raw);
    const slug = data.slug || slugFromPath(path);
    return hydratePost(slug, data, content);
  });
}

const REPO_POSTS = loadRepoPosts();

// ── Local Draft Storage (per-browser drafts created/edited in /blogs/write) ───
export function getLocalPostsMap() {
  try {
    const raw = localStorage.getItem(LOCAL_POSTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeLocalPostsMap(map) {
  try {
    localStorage.setItem(LOCAL_POSTS_KEY, JSON.stringify(map));
    return true;
  } catch {
    return false;
  }
}

export function saveLocalPost(post) {
  const slug = slugifyText(post.slug || post.title);
  if (!slug) return null;
  const map = getLocalPostsMap();
  const entry = {
    slug,
    title: String(post.title || '').trim() || 'Untitled',
    subtitle: String(post.subtitle || '').trim(),
    excerpt: String(post.excerpt || post.subtitle || '').trim(),
    date: post.date || new Date().toISOString().slice(0, 10),
    category: String(post.category || 'Personal').trim(),
    tags: Array.isArray(post.tags) ? post.tags : [],
    featured: Boolean(post.featured),
    published: post.published !== false,
    content: String(post.content || ''),
    updatedAt: new Date().toISOString(),
  };
  map[slug] = entry;
  writeLocalPostsMap(map);
  return entry;
}

export function deleteLocalPost(slug) {
  const map = getLocalPostsMap();
  if (!(slug in map)) return false;
  delete map[slug];
  writeLocalPostsMap(map);
  return true;
}

export function getRepoPostBySlug(slug) {
  return REPO_POSTS.find((p) => p.slug === slug) || null;
}

export function getAllPosts({ includeDrafts = false } = {}) {
  const localMap = getLocalPostsMap();
  const bySlug = new Map();

  for (const post of REPO_POSTS) {
    bySlug.set(post.slug, post);
  }

  for (const [slug, local] of Object.entries(localMap)) {
    const existsInRepo = bySlug.has(slug);
    bySlug.set(
      slug,
      hydratePost(slug, local, local.content || '', {
        isLocal: !existsInRepo,
        isLocalOverride: existsInRepo,
        updatedAt: local.updatedAt || null,
      })
    );
  }

  const posts = Array.from(bySlug.values()).sort(
    (a, b) => new Date(b.date) - new Date(a.date)
  );
  return includeDrafts ? posts : posts.filter((post) => post.published);
}

export function getPostBySlug(slug) {
  return getAllPosts({ includeDrafts: true }).find((post) => post.slug === slug) || null;
}

export function getAllTags() {
  const counts = new Map();
  for (const post of getAllPosts()) {
    for (const tag of post.tags) {
      counts.set(tag, (counts.get(tag) || 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([tag, count]) => ({ tag, count }));
}

export function getAdjacentPosts(slug) {
  const posts = getAllPosts();
  const idx = posts.findIndex((p) => p.slug === slug);
  if (idx === -1) return { prev: null, next: null };
  return {
    prev: idx < posts.length - 1 ? posts[idx + 1] : null,
    next: idx > 0 ? posts[idx - 1] : null,
  };
}

export function formatPostDate(dateStr) {
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}
