import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ArrowLeft, ArrowRight, Share2, Check, Pencil } from 'lucide-react';
import { FONTS, getColors } from '../components/SharedUI';
import {
  getPostBySlug,
  getAdjacentPosts,
  slugifyText,
  formatPostDate,
} from '../utils/blogService';
import { remarkHighlight, getNodeText } from '../utils/remarkHighlight';
import Snowfall from '../components/Snowfall';
import SnowControls from '../components/SnowControls';

const DEFAULT_SNOW_SETTINGS = {
  enabled: true,
  amount: 24,
  speed: 1,
  size: 1,
};

const BLOG_BODY = "'Inter', system-ui, -apple-system, sans-serif";
const BLOG_HEAD = "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif";
const CHRISTMAS_POST_SLUG = '2026-month-by-month';
const SNOW_STORAGE_KEY = 'blog-snow-settings';

function readSnowSettings() {
  try {
    const raw = localStorage.getItem(SNOW_STORAGE_KEY);
    if (!raw) return DEFAULT_SNOW_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : DEFAULT_SNOW_SETTINGS.enabled,
      amount: typeof parsed.amount === 'number' ? parsed.amount : DEFAULT_SNOW_SETTINGS.amount,
      speed: typeof parsed.speed === 'number' ? parsed.speed : DEFAULT_SNOW_SETTINGS.speed,
      size: typeof parsed.size === 'number' ? parsed.size : DEFAULT_SNOW_SETTINGS.size,
    };
  } catch {
    return DEFAULT_SNOW_SETTINGS;
  }
}

export default function BlogPost({ dark }) {
  const { slug } = useParams();
  const c = getColors(dark);
  const post = getPostBySlug(slug);
  const { prev, next } = useMemo(() => getAdjacentPosts(slug), [slug]);

  const [progress, setProgress] = useState(0);
  const [copiedLink, setCopiedLink] = useState(false);
  const [snowSettings, setSnowSettings] = useState(readSnowSettings);

  const updateSnowSettings = (patch) => {
    setSnowSettings((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(SNOW_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const resetSnowSettings = () => {
    setSnowSettings(DEFAULT_SNOW_SETTINGS);
    try {
      localStorage.removeItem(SNOW_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    const prevTitle = document.title;
    if (post?.title) document.title = `${post.title} | Dhayanithi Anandan`;
    return () => {
      document.title = prevTitle;
    };
  }, [post?.title]);

  useEffect(() => {
    const onScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(
        docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0
      );
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: post?.title, url });
        return;
      } catch {
        // fallback to copy
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // ignore
    }
  };

  if (!post) {
    return (
      <main
        className="port-main blog-page"
        style={{
          position: 'relative',
          zIndex: 10,
          maxWidth: '640px',
          margin: '0 auto',
          padding: '80px 32px 128px',
          textAlign: 'center',
        }}
      >
        <h1
          style={{
            fontFamily: BLOG_HEAD,
            fontSize: '1.9rem',
            fontWeight: 800,
            color: c.heading,
            marginBottom: '12px',
          }}
        >
          Post not found
        </h1>
        <p style={{ fontFamily: BLOG_BODY, fontSize: '15px', color: c.body2, marginBottom: '24px' }}>
          This link does not match any published post.
        </p>
        <Link
          to="/blogs"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            fontFamily: BLOG_BODY,
            fontSize: '13.5px',
            color: c.link,
            textDecoration: 'underline',
            textUnderlineOffset: '3px',
          }}
        >
          <ArrowLeft size={14} />
          Back to Blogs
        </Link>
      </main>
    );
  }

  const mdComponents = {
    h2: ({ children }) => <h2 id={slugifyText(getNodeText(children))}>{children}</h2>,
    h3: ({ children }) => <h3 id={slugifyText(getNodeText(children))}>{children}</h3>,
    a: ({ href = '', children }) =>
      /^https?:\/\//.test(href) ? (
        <a href={href} target="_blank" rel="noopener noreferrer">
          {children}
        </a>
      ) : (
        <Link to={href}>{children}</Link>
      ),
    hr: () => (
      <div className="blog-divider" role="separator" aria-hidden="true">
        <span>•</span>
        <span>•</span>
        <span>•</span>
      </div>
    ),
    table: ({ children }) => (
      <div className="blog-table-wrap">
        <table>{children}</table>
      </div>
    ),
  };

  const isChristmasPost = post.slug === CHRISTMAS_POST_SLUG;

  return (
    <>
      {isChristmasPost && (
        <Snowfall
          dark={dark}
          enabled={snowSettings.enabled}
          amount={snowSettings.amount}
          speed={snowSettings.speed}
          size={snowSettings.size}
        />
      )}

      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          height: '2.5px',
          width: `${progress}%`,
          background: dark ? '#4ade80' : '#1c1917',
          zIndex: 60,
          transition: 'width 80ms linear',
        }}
      />

      <main
        className="port-main blog-page"
        style={{
          position: 'relative',
          zIndex: 10,
          maxWidth: '660px',
          margin: '0 auto',
          padding: '44px 32px 132px',
        }}
      >
        {/* Minimal top bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            marginBottom: '44px',
          }}
        >
          <Link
            to="/blogs"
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
            All Posts
          </Link>

          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button
              type="button"
              onClick={handleShare}
              aria-label="Share link"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                background: 'transparent',
                border: 'none',
                color: copiedLink ? c.accent : c.muted,
                fontFamily: dark ? FONTS.mono : BLOG_BODY,
                fontSize: '12px',
                cursor: 'pointer',
                padding: '4px 0',
              }}
            >
              {copiedLink ? <Check size={13} /> : <Share2 size={13} />}
              {copiedLink ? 'Copied' : 'Share'}
            </button>

            <Link
              to={`/blogs/write/${post.slug}`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                color: c.muted,
                fontFamily: dark ? FONTS.mono : BLOG_BODY,
                fontSize: '12px',
                textDecoration: 'none',
                padding: '4px 0',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = c.accent)}
              onMouseLeave={(e) => (e.currentTarget.style.color = c.muted)}
            >
              <Pencil size={12} />
              Edit
            </Link>

            {isChristmasPost && (
              <SnowControls
                dark={dark}
                settings={snowSettings}
                onChange={updateSnowSettings}
                onReset={resetSnowSettings}
              />
            )}
          </div>
        </div>

        <article>
          {(post.isLocal || post.isLocalOverride) && (
            <p
              style={{
                fontFamily: FONTS.mono,
                fontSize: '11.5px',
                color: dark ? '#4ade80' : '#78716c',
                marginBottom: '14px',
              }}
            >
              {post.isLocal
                ? 'Local draft (saved only in this browser until published).'
                : 'Showing your local edits (saved only in this browser until published).'}
            </p>
          )}

          <header style={{ marginBottom: '40px' }}>
            <h1
              style={{
                fontFamily: BLOG_HEAD,
                fontSize: 'clamp(1.85rem, 4.6vw, 2.4rem)',
                fontWeight: 800,
                lineHeight: 1.16,
                letterSpacing: '-0.025em',
                color: c.heading,
                margin: '0 0 12px',
              }}
            >
              {post.title}
            </h1>

            {post.subtitle && (
              <p
                style={{
                  fontFamily: BLOG_BODY,
                  fontSize: 'clamp(1rem, 2.2vw, 1.1rem)',
                  lineHeight: 1.58,
                  color: c.body2,
                  margin: '0 0 24px',
                }}
              >
                {post.subtitle}
              </p>
            )}

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                paddingBottom: '22px',
                borderBottom: `1px solid ${c.border}`,
              }}
            >
              <img
                src={post.author.avatar}
                alt={post.author.name}
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '50%',
                  objectFit: 'cover',
                  objectPosition: 'top',
                  border: dark ? '1px solid #14532d' : '1.5px solid #1c1917',
                  filter: dark ? 'none' : 'grayscale(100%)',
                }}
              />
              <div style={{ lineHeight: 1.3 }}>
                <Link
                  to="/"
                  style={{
                    fontFamily: BLOG_HEAD,
                    fontWeight: 600,
                    fontSize: '14px',
                    color: c.heading2,
                    textDecoration: 'none',
                    display: 'block',
                  }}
                >
                  {post.author.name}
                </Link>
                <span
                  style={{
                    fontFamily: dark ? FONTS.mono : BLOG_BODY,
                    fontSize: '12px',
                    color: c.muted,
                  }}
                >
                  {formatPostDate(post.date)} · {post.readTime.label}
                </span>
              </div>
            </div>
          </header>

          <div className="blog-prose">
            <ReactMarkdown
              remarkPlugins={[remarkGfm, remarkHighlight]}
              components={mdComponents}
            >
              {post.content}
            </ReactMarkdown>
          </div>

          <footer
            style={{
              marginTop: '56px',
              paddingTop: '24px',
              borderTop: `1px solid ${c.border}`,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
              fontFamily: dark ? FONTS.mono : BLOG_BODY,
              fontSize: '13px',
              color: c.muted,
            }}
          >
            <span>Written by {post.author.name}</span>
            <Link
              to="/blogs"
              style={{
                color: c.link,
                textDecoration: 'underline',
                textUnderlineOffset: '3px',
              }}
            >
              Back to Blogs
            </Link>
          </footer>

          {(prev || next) && (
            <nav
              aria-label="Adjacent blog posts"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: '20px',
                flexWrap: 'wrap',
                marginTop: '28px',
              }}
            >
              {prev ? (
                <Link
                  to={`/blogs/${prev.slug}`}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontFamily: BLOG_BODY,
                    fontSize: '14px',
                    color: c.heading2,
                    textDecoration: 'none',
                  }}
                >
                  <ArrowLeft size={14} />
                  {prev.title}
                </Link>
              ) : (
                <span />
              )}
              {next && (
                <Link
                  to={`/blogs/${next.slug}`}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontFamily: BLOG_BODY,
                    fontSize: '14px',
                    color: c.heading2,
                    textDecoration: 'none',
                  }}
                >
                  {next.title}
                  <ArrowRight size={14} />
                </Link>
              )}
            </nav>
          )}
        </article>
      </main>
    </>
  );
}
