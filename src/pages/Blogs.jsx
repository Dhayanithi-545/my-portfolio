import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Search, PenLine } from 'lucide-react';
import { FONTS, getColors } from '../components/SharedUI';
import { getAllPosts, formatPostDate } from '../utils/blogService';

const BLOG_BODY = "'Inter', system-ui, -apple-system, sans-serif";
const BLOG_HEAD = "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif";

export default function Blogs({ dark }) {
  const c = getColors(dark);
  const allPosts = useMemo(() => getAllPosts(), []);
  const [query, setQuery] = useState('');

  // Keep the page calm: only reveal search once there are enough posts to need it.
  const showSearch = allPosts.length > 2;

  const filteredPosts = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allPosts;
    return allPosts.filter(
      (post) =>
        post.title.toLowerCase().includes(q) ||
        post.subtitle.toLowerCase().includes(q) ||
        post.excerpt.toLowerCase().includes(q) ||
        post.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [allPosts, query]);

  return (
    <main
      className="port-main blog-page"
      style={{
        position: 'relative',
        zIndex: 10,
        maxWidth: '660px',
        margin: '0 auto',
        padding: '52px 32px 128px',
      }}
    >
      {/* Simple back link */}
      <div style={{ marginBottom: '40px' }}>
        <Link
          to="/"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            fontFamily: dark ? FONTS.mono : BLOG_BODY,
            fontSize: '12.5px',
            color: c.muted,
            textDecoration: 'none',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.color = c.accent)}
          onMouseLeave={(e) => (e.currentTarget.style.color = c.muted)}
        >
          <ArrowLeft size={14} />
          Portfolio
        </Link>
      </div>

      {/* Minimal Masthead */}
      <header
        style={{
          marginBottom: '44px',
          paddingBottom: '24px',
          borderBottom: dark ? '1px solid #27272a' : '2px solid #1c1917',
        }}
      >
        {dark && (
          <p
            style={{
              fontFamily: FONTS.mono,
              fontSize: '11px',
              color: '#4ade80',
              letterSpacing: '0.2em',
              marginBottom: '12px',
            }}
          >
            {'// writing'}
          </p>
        )}
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            gap: '16px',
            flexWrap: 'wrap',
            marginBottom: '10px',
          }}
        >
          <h1
            style={{
              fontFamily: BLOG_HEAD,
              fontSize: 'clamp(2rem, 6vw, 2.75rem)',
              fontWeight: 800,
              color: c.heading,
              lineHeight: 1.08,
              letterSpacing: '-0.025em',
              margin: 0,
            }}
          >
            Blogs
          </h1>
          <Link
            to="/blogs/write"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '6px 12px',
              borderRadius: '6px',
              border: `1px solid ${c.border}`,
              fontFamily: dark ? FONTS.mono : BLOG_BODY,
              fontSize: '12.5px',
              fontWeight: 500,
              color: c.heading2,
              textDecoration: 'none',
            }}
          >
            <PenLine size={13} />
            Write
          </Link>
        </div>
        <p
          style={{
            fontFamily: BLOG_BODY,
            fontSize: '15px',
            lineHeight: 1.6,
            color: c.body2,
            margin: 0,
          }}
        >
          Personal notes, stories, and things I learn along the way.
        </p>
      </header>

      {/* Search (shown automatically once you have 3+ posts) */}
      {showSearch && (
        <div style={{ position: 'relative', marginBottom: '36px' }}>
          <Search
            size={14}
            style={{
              position: 'absolute',
              left: 0,
              top: '50%',
              transform: 'translateY(-50%)',
              color: c.muted,
              pointerEvents: 'none',
            }}
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search posts"
            aria-label="Search blog posts"
            style={{
              width: '100%',
              padding: '8px 0 8px 24px',
              background: 'transparent',
              border: 'none',
              borderBottom: `1px solid ${c.border}`,
              fontFamily: dark ? FONTS.mono : BLOG_BODY,
              fontSize: '14px',
              color: c.heading2,
              outline: 'none',
            }}
          />
        </div>
      )}

      {/* Calm Medium-style story list */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: '36px' }}>
        {filteredPosts.map((post) => (
          <article
            key={post.slug}
            style={{
              paddingBottom: '34px',
              borderBottom: `1px solid ${c.border}`,
            }}
          >
            <Link
              to={`/blogs/${post.slug}`}
              style={{ display: 'block', textDecoration: 'none' }}
            >
              <p
                style={{
                  fontFamily: dark ? FONTS.mono : BLOG_BODY,
                  fontSize: '12.5px',
                  color: c.muted,
                  margin: '0 0 8px',
                }}
              >
                {formatPostDate(post.date)} · {post.readTime.label}
                {(post.isLocal || post.isLocalOverride) && (
                  <span style={{ color: dark ? '#4ade80' : '#78716c', marginLeft: '8px' }}>
                    {post.isLocal ? 'Draft' : 'Edited locally'}
                  </span>
                )}
              </p>

              <h2
                style={{
                  fontFamily: BLOG_HEAD,
                  fontSize: 'clamp(1.3rem, 3.4vw, 1.6rem)',
                  fontWeight: 700,
                  lineHeight: 1.28,
                  letterSpacing: '-0.015em',
                  color: c.heading,
                  margin: '0 0 10px',
                  transition: 'color 150ms ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.color = dark ? '#4ade80' : '#44403c')}
                onMouseLeave={(e) => (e.currentTarget.style.color = c.heading)}
              >
                {post.title}
              </h2>

              <p
                style={{
                  fontFamily: BLOG_BODY,
                  fontSize: '15px',
                  lineHeight: 1.68,
                  color: c.body2,
                  margin: 0,
                }}
              >
                {post.excerpt}
              </p>
            </Link>
          </article>
        ))}

        {filteredPosts.length === 0 && (
          <p
            style={{
              fontFamily: BLOG_BODY,
              color: c.muted,
              textAlign: 'center',
              padding: '32px 0',
            }}
          >
            No matching posts found.
          </p>
        )}
      </section>
    </main>
  );
}
