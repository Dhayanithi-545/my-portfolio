import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ArrowLeft,
  ArrowRight,
  Share2,
  Check,
  Pencil,
  X,
  Lock,
  Download,
  Copy,
  RotateCcw,
  Eye,
  FileEdit,
  Loader2,
} from 'lucide-react';
import { FONTS, getColors } from '../components/SharedUI';
import {
  getPostBySlug,
  getAdjacentPosts,
  slugifyHeading,
  formatPostDate,
} from '../utils/blogService';

// Zero-dependency, XSS-safe remark plugin turning ==text== into <mark>
function remarkHighlight() {
  const splitHighlights = (nodes) => {
    const out = [];
    for (const node of nodes) {
      if (node.type === 'text' && typeof node.value === 'string' && node.value.includes('==')) {
        const parts = node.value.split(/(==[^=\n]+==)/g);
        for (const part of parts) {
          if (!part) continue;
          if (part.startsWith('==') && part.endsWith('==') && part.length > 4) {
            out.push({
              type: 'highlight',
              data: { hName: 'mark' },
              children: [{ type: 'text', value: part.slice(2, -2) }],
            });
          } else {
            out.push({ type: 'text', value: part });
          }
        }
      } else if (Array.isArray(node.children)) {
        out.push({ ...node, children: splitHighlights(node.children) });
      } else {
        out.push(node);
      }
    }
    return out;
  };

  return (tree) => {
    if (Array.isArray(tree.children)) {
      tree.children = splitHighlights(tree.children);
    }
  };
}

function getNodeText(children) {
  return React.Children.toArray(children)
    .map((child) => {
      if (typeof child === 'string' || typeof child === 'number') return String(child);
      if (React.isValidElement(child) && child.props?.children) {
        return getNodeText(child.props.children);
      }
      return '';
    })
    .join('');
}

function draftStorageKey(slug) {
  return `blog-draft:${slug}`;
}

function readLocalDraft(slug) {
  try {
    const raw = localStorage.getItem(draftStorageKey(slug));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function estimateMinutes(content) {
  const words = content
    .replace(/[#>*_~=|`-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
  return `${Math.max(1, Math.round(words / 210))} min read`;
}

function buildMarkdownFile(post, title, subtitle, content) {
  const tags = JSON.stringify(post.tags || []);
  return [
    '---',
    `title: ${JSON.stringify(title)}`,
    `subtitle: ${JSON.stringify(subtitle)}`,
    `excerpt: ${JSON.stringify(post.excerpt || subtitle)}`,
    `date: ${JSON.stringify(post.date)}`,
    `category: ${JSON.stringify(post.category || 'Journal')}`,
    `tags: ${tags}`,
    `featured: ${post.featured ? 'true' : 'false'}`,
    `published: ${post.published ? 'true' : 'false'}`,
    '---',
    '',
    content.trim(),
    '',
  ].join('\n');
}

const BLOG_BODY = "'Inter', system-ui, -apple-system, sans-serif";
const BLOG_HEAD = "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif";

export default function BlogPost({ dark }) {
  const { slug } = useParams();
  const c = getColors(dark);
  const basePost = getPostBySlug(slug);
  const { prev, next } = useMemo(() => getAdjacentPosts(slug), [slug]);

  const [draft, setDraft] = useState(() => (slug ? readLocalDraft(slug) : null));
  const [progress, setProgress] = useState(0);
  const [copiedLink, setCopiedLink] = useState(false);

  // Editor state
  const [unlocked, setUnlocked] = useState(() => {
    try {
      return sessionStorage.getItem('blog-editor-unlocked') === '1';
    } catch {
      return false;
    }
  });
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [passcode, setPasscode] = useState('');
  const [authStatus, setAuthStatus] = useState('idle'); // idle | loading | error
  const [authError, setAuthError] = useState('');

  const [isEditing, setIsEditing] = useState(false);
  const [editorTab, setEditorTab] = useState('write'); // write | preview
  const [editTitle, setEditTitle] = useState('');
  const [editSubtitle, setEditSubtitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [copiedMd, setCopiedMd] = useState(false);

  // Reload local draft if slug changes
  useEffect(() => {
    setDraft(slug ? readLocalDraft(slug) : null);
    setIsEditing(false);
  }, [slug]);

  const title = draft?.title ?? basePost?.title ?? '';
  const subtitle = draft?.subtitle ?? basePost?.subtitle ?? '';
  const content = draft?.content ?? basePost?.content ?? '';
  const readTimeLabel = useMemo(() => estimateMinutes(content), [content]);

  useEffect(() => {
    const prevTitle = document.title;
    if (title) document.title = `${title} | Dhayanithi Anandan`;
    return () => {
      document.title = prevTitle;
    };
  }, [title]);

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

  const openEditor = () => {
    setEditTitle(title);
    setEditSubtitle(subtitle);
    setEditContent(content);
    setEditorTab('write');
    setIsEditing(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEditClick = () => {
    if (unlocked) {
      openEditor();
    } else {
      setPasscode('');
      setAuthError('');
      setAuthStatus('idle');
      setShowAuthModal(true);
    }
  };

  const handleUnlockSubmit = async (e) => {
    e.preventDefault();
    if (!passcode.trim()) {
      setAuthError('Enter your editor code.');
      return;
    }
    setAuthStatus('loading');
    setAuthError('');
    try {
      const res = await fetch('/api/verify-editor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: passcode.trim() }),
      });
      if (res.ok) {
        try {
          sessionStorage.setItem('blog-editor-unlocked', '1');
        } catch {
          // ignore
        }
        setUnlocked(true);
        setShowAuthModal(false);
        setPasscode('');
        setAuthStatus('idle');
        openEditor();
      } else {
        const data = await res.json().catch(() => ({}));
        setAuthStatus('error');
        setAuthError(data.error || 'Incorrect code.');
      }
    } catch {
      setAuthStatus('error');
      setAuthError('Could not verify code right now.');
    }
  };

  const handleSaveDraft = () => {
    const nextDraft = {
      title: editTitle.trim() || basePost.title,
      subtitle: editSubtitle,
      content: editContent,
      updatedAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(draftStorageKey(slug), JSON.stringify(nextDraft));
    } catch {
      // ignore storage failure
    }
    setDraft(nextDraft);
    setIsEditing(false);
  };

  const handleResetDraft = () => {
    try {
      localStorage.removeItem(draftStorageKey(slug));
    } catch {
      // ignore
    }
    setDraft(null);
    setEditTitle(basePost.title);
    setEditSubtitle(basePost.subtitle);
    setEditContent(basePost.content);
  };

  const handleCopyMarkdown = async () => {
    const md = buildMarkdownFile(basePost, editTitle, editSubtitle, editContent);
    try {
      await navigator.clipboard.writeText(md);
      setCopiedMd(true);
      setTimeout(() => setCopiedMd(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleDownloadMarkdown = () => {
    const md = buildMarkdownFile(basePost, editTitle, editSubtitle, editContent);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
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

  if (!basePost) {
    return (
      <main
        className="port-main"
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
            fontFamily: FONTS.disp,
            fontSize: '2rem',
            fontWeight: 900,
            color: c.heading,
            marginBottom: '12px',
          }}
        >
          Post not found
        </h1>
        <p style={{ fontFamily: FONTS.ser, fontSize: '15px', color: c.body2, marginBottom: '24px' }}>
          This link doesn’t match any published post.
        </p>
        <Link
          to="/blogs"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            fontFamily: dark ? FONTS.mono : FONTS.ser,
            fontSize: '13px',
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
    h2: ({ children }) => <h2 id={slugifyHeading(getNodeText(children))}>{children}</h2>,
    h3: ({ children }) => <h3 id={slugifyHeading(getNodeText(children))}>{children}</h3>,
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

  return (
    <>
      {/* Subtle reading progress bar */}
      {!isEditing && (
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
      )}

      {/* Passcode Modal */}
      {showAuthModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="editor-auth-title"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 80,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            background: 'rgba(0,0,0,0.55)',
            backdropFilter: 'blur(4px)',
          }}
          onClick={() => setShowAuthModal(false)}
        >
          <form
            onSubmit={handleUnlockSubmit}
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '360px',
              padding: '28px',
              borderRadius: dark ? '8px' : '2px',
              background: dark ? '#111113' : '#fdf8f0',
              border: dark ? '1px solid #27272a' : '2px solid #1c1917',
              boxShadow: dark
                ? '0 20px 50px rgba(0,0,0,0.6)'
                : '6px 6px 0px rgba(28,25,23,0.9)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '16px',
              }}
            >
              <h2
                id="editor-auth-title"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  fontFamily: FONTS.disp,
                  fontSize: '18px',
                  fontWeight: 900,
                  color: c.heading,
                  margin: 0,
                }}
              >
                <Lock size={15} />
                Editor Access
              </h2>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setShowAuthModal(false)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: c.muted,
                  cursor: 'pointer',
                  padding: '4px',
                }}
              >
                <X size={16} />
              </button>
            </div>

            <p
              style={{
                fontFamily: FONTS.ser,
                fontSize: '13.5px',
                lineHeight: 1.55,
                color: c.body2,
                marginBottom: '16px',
              }}
            >
              Enter your code to unlock in-page editing.
            </p>

            <input
              type="password"
              autoFocus
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Editor code"
              style={{
                width: '100%',
                padding: '10px 12px',
                borderRadius: '3px',
                border: `1.5px solid ${authError ? '#ef4444' : c.borderStrong}`,
                background: 'transparent',
                color: c.heading,
                fontFamily: FONTS.mono,
                fontSize: '14px',
                marginBottom: authError ? '8px' : '16px',
                outline: 'none',
              }}
            />

            {authError && (
              <p
                style={{
                  fontFamily: FONTS.ser,
                  fontSize: '12px',
                  color: '#ef4444',
                  marginBottom: '14px',
                }}
              >
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authStatus === 'loading'}
              style={{
                width: '100%',
                padding: '10px 16px',
                border: 'none',
                borderRadius: '2px',
                background: dark ? '#4ade80' : '#1c1917',
                color: dark ? '#052e16' : '#fdf8f0',
                fontFamily: dark ? FONTS.mono : FONTS.disp,
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '0.16em',
                textTransform: 'uppercase',
                cursor: authStatus === 'loading' ? 'not-allowed' : 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
              }}
            >
              {authStatus === 'loading' && (
                <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} />
              )}
              Unlock
            </button>
          </form>
        </div>
      )}

      <main
        className="port-main blog-page"
        style={{
          position: 'relative',
          zIndex: 10,
          maxWidth: isEditing ? '820px' : '660px',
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
              fontFamily: dark ? FONTS.mono : FONTS.ser,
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
            {!isEditing && (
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
                  fontFamily: dark ? FONTS.mono : FONTS.ser,
                  fontSize: '12px',
                  cursor: 'pointer',
                  padding: '4px 0',
                }}
              >
                {copiedLink ? <Check size={13} /> : <Share2 size={13} />}
                {copiedLink ? 'Copied' : 'Share'}
              </button>
            )}

            <button
              type="button"
              onClick={isEditing ? () => setIsEditing(false) : handleEditClick}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                background: 'transparent',
                border: 'none',
                color: isEditing ? c.accent : c.muted,
                fontFamily: dark ? FONTS.mono : FONTS.ser,
                fontSize: '12px',
                cursor: 'pointer',
                padding: '4px 0',
              }}
            >
              {isEditing ? <X size={13} /> : <Pencil size={12} />}
              {isEditing ? 'Close' : 'Edit'}
            </button>
          </div>
        </div>

        {isEditing ? (
          /* ── Inline Markdown Editor ────────────────────────────────────── */
          <section>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                marginBottom: '20px',
                paddingBottom: '12px',
                borderBottom: `1px solid ${c.border}`,
              }}
            >
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => setEditorTab('write')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '6px 12px',
                    borderRadius: '3px',
                    border: `1px solid ${editorTab === 'write' ? c.accent : c.border}`,
                    background: editorTab === 'write' ? (dark ? 'rgba(74,222,128,0.14)' : 'rgba(28,25,23,0.08)') : 'transparent',
                    color: editorTab === 'write' ? c.accent : c.muted,
                    fontFamily: FONTS.mono,
                    fontSize: '11px',
                    cursor: 'pointer',
                  }}
                >
                  <FileEdit size={12} />
                  Write
                </button>
                <button
                  type="button"
                  onClick={() => setEditorTab('preview')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '6px 12px',
                    borderRadius: '3px',
                    border: `1px solid ${editorTab === 'preview' ? c.accent : c.border}`,
                    background: editorTab === 'preview' ? (dark ? 'rgba(74,222,128,0.14)' : 'rgba(28,25,23,0.08)') : 'transparent',
                    color: editorTab === 'preview' ? c.accent : c.muted,
                    fontFamily: FONTS.mono,
                    fontSize: '11px',
                    cursor: 'pointer',
                  }}
                >
                  <Eye size={12} />
                  Preview
                </button>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                <button
                  type="button"
                  onClick={handleCopyMarkdown}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '6px 10px',
                    borderRadius: '3px',
                    border: `1px solid ${c.border}`,
                    background: 'transparent',
                    color: c.body2,
                    fontFamily: FONTS.mono,
                    fontSize: '11px',
                    cursor: 'pointer',
                  }}
                >
                  {copiedMd ? <Check size={12} /> : <Copy size={12} />}
                  {copiedMd ? 'Copied' : 'Copy .md'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadMarkdown}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '6px 10px',
                    borderRadius: '3px',
                    border: `1px solid ${c.border}`,
                    background: 'transparent',
                    color: c.body2,
                    fontFamily: FONTS.mono,
                    fontSize: '11px',
                    cursor: 'pointer',
                  }}
                >
                  <Download size={12} />
                  Download .md
                </button>
                {draft && (
                  <button
                    type="button"
                    onClick={handleResetDraft}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '6px 10px',
                      borderRadius: '3px',
                      border: `1px solid ${c.border}`,
                      background: 'transparent',
                      color: '#ef4444',
                      fontFamily: FONTS.mono,
                      fontSize: '11px',
                      cursor: 'pointer',
                    }}
                  >
                    <RotateCcw size={12} />
                    Reset
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSaveDraft}
                  style={{
                    padding: '6px 14px',
                    borderRadius: '3px',
                    border: 'none',
                    background: dark ? '#4ade80' : '#1c1917',
                    color: dark ? '#052e16' : '#fdf8f0',
                    fontFamily: FONTS.mono,
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Save Draft
                </button>
              </div>
            </div>

            {editorTab === 'write' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  placeholder="Headline"
                  style={{
                    width: '100%',
                    background: 'transparent',
                    border: 'none',
                    borderBottom: `1px solid ${c.border}`,
                    padding: '8px 0',
                    fontFamily: FONTS.disp,
                    fontSize: '1.8rem',
                    fontWeight: 900,
                    color: c.heading,
                    outline: 'none',
                  }}
                />
                <input
                  type="text"
                  value={editSubtitle}
                  onChange={(e) => setEditSubtitle(e.target.value)}
                  placeholder="Subtitle"
                  style={{
                    width: '100%',
                    background: 'transparent',
                    border: 'none',
                    borderBottom: `1px solid ${c.border}`,
                    padding: '6px 0',
                    fontFamily: FONTS.ser,
                    fontStyle: 'italic',
                    fontSize: '1rem',
                    color: c.body2,
                    outline: 'none',
                  }}
                />
                <p
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: '11px',
                    color: c.muted,
                    margin: 0,
                  }}
                >
                  Markdown supported · use <code>==highlight==</code> for highlights ·{' '}
                  <code>[text](url)</code> for links · <code>&gt; quote</code> for pull-quotes.
                  Saved drafts stay in this browser until you download/commit the <code>.md</code> file.
                </p>
                <textarea
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  rows={24}
                  style={{
                    width: '100%',
                    padding: '16px',
                    borderRadius: '4px',
                    border: `1px solid ${c.border}`,
                    background: c.surface,
                    color: c.body,
                    fontFamily: FONTS.mono,
                    fontSize: '13.5px',
                    lineHeight: 1.7,
                    resize: 'vertical',
                    outline: 'none',
                  }}
                />
              </div>
            ) : (
              <div style={{ maxWidth: '660px', margin: '0 auto' }}>
                <h1
                  style={{
                    fontFamily: BLOG_HEAD,
                    fontSize: 'clamp(1.8rem, 4.5vw, 2.3rem)',
                    fontWeight: 800,
                    letterSpacing: '-0.025em',
                    lineHeight: 1.18,
                    color: c.heading,
                    margin: '0 0 10px',
                  }}
                >
                  {editTitle}
                </h1>
                {editSubtitle && (
                  <p
                    style={{
                      fontFamily: BLOG_BODY,
                      fontSize: '1.05rem',
                      lineHeight: 1.55,
                      color: c.body2,
                      marginBottom: '28px',
                    }}
                  >
                    {editSubtitle}
                  </p>
                )}
                <div className="blog-prose">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm, remarkHighlight]}
                    components={mdComponents}
                  >
                    {editContent}
                  </ReactMarkdown>
                </div>
              </div>
            )}
          </section>
        ) : (
          /* ── Calm Medium-style Reader ──────────────────────────────────── */
          <article>
            {draft && (
              <div
                style={{
                  marginBottom: '24px',
                  padding: '8px 12px',
                  borderRadius: '3px',
                  border: `1px solid ${c.border}`,
                  fontFamily: FONTS.mono,
                  fontSize: '11px',
                  color: c.muted,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '12px',
                }}
              >
                <span>Showing your local draft edits (visible only in this browser).</span>
                <button
                  type="button"
                  onClick={handleResetDraft}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: c.accent,
                    fontFamily: FONTS.mono,
                    fontSize: '11px',
                    cursor: 'pointer',
                    textDecoration: 'underline',
                  }}
                >
                  Revert
                </button>
              </div>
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
                {title}
              </h1>

              {subtitle && (
                <p
                  style={{
                    fontFamily: BLOG_BODY,
                    fontSize: 'clamp(1rem, 2.2vw, 1.1rem)',
                    lineHeight: 1.58,
                    color: c.body2,
                    margin: '0 0 24px',
                  }}
                >
                  {subtitle}
                </p>
              )}

              {/* Simple Medium-style byline */}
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
                  src={basePost.author.avatar}
                  alt={basePost.author.name}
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
                    {basePost.author.name}
                  </Link>
                  <span
                    style={{
                      fontFamily: dark ? FONTS.mono : BLOG_BODY,
                      fontSize: '12px',
                      color: c.muted,
                    }}
                  >
                    {formatPostDate(basePost.date)} · {readTimeLabel}
                  </span>
                </div>
              </div>
            </header>

            <div className="blog-prose">
              <ReactMarkdown
                remarkPlugins={[remarkGfm, remarkHighlight]}
                components={mdComponents}
              >
                {content}
              </ReactMarkdown>
            </div>

            {/* Quiet footer sign-off */}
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
                fontFamily: dark ? FONTS.mono : FONTS.ser,
                fontSize: '13px',
                color: c.muted,
              }}
            >
              <span>Written by {basePost.author.name}</span>
              <Link
                to="/blogs"
                style={{
                  color: c.link,
                  textDecoration: 'underline',
                  textUnderlineOffset: '3px',
                }}
              >
                ← Back to Blogs
              </Link>
            </footer>

            {/* Previous / Next (only appears once there are multiple posts) */}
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
                      fontFamily: FONTS.ser,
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
                      fontFamily: FONTS.ser,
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
        )}
      </main>
    </>
  );
}
