// ── Blog data layer ───────────────────────────────────────────────────────────
// Reads Markdown posts from src/content/blogs/*.md at build time via Vite.
// Keeping this isolated behind simple functions means swapping to Supabase or
// a custom REST API later only requires updating this file.

import authorPhoto from '../assets/dhayanithi.png';

const rawModules = import.meta.glob('../content/blogs/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const DEFAULT_AUTHOR = {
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

    // Multi-line YAML array item: "  - value"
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

export function slugifyHeading(text) {
  return String(text)
    .toLowerCase()
    .replace(/==/g, '')
    .replace(/[`*_~[\]()]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

function estimateReadTime(content) {
  const plain = content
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
  const lines = content.split(/\r?\n/);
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
      headings.push({
        level: 2,
        text,
        id: slugifyHeading(text),
      });
    }
  }

  return headings;
}

function loadAllPostsRaw() {
  const posts = Object.entries(rawModules).map(([path, raw]) => {
    const { data, content } = parseFrontmatter(raw);
    const slug = data.slug || slugFromPath(path);
    const readTime = estimateReadTime(content);

    return {
      slug,
      title: data.title || slug,
      subtitle: data.subtitle || '',
      excerpt: data.excerpt || data.subtitle || '',
      date: data.date || '2026-01-01',
      updated: data.updated || null,
      category: data.category || 'Journal',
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
      readTime,
      content,
    };
  });

  return posts.sort((a, b) => new Date(b.date) - new Date(a.date));
}

const ALL_POSTS = loadAllPostsRaw();

export function getAllPosts({ includeDrafts = false } = {}) {
  return includeDrafts
    ? ALL_POSTS
    : ALL_POSTS.filter((post) => post.published);
}

export function getPostBySlug(slug) {
  return ALL_POSTS.find((post) => post.slug === slug) || null;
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
