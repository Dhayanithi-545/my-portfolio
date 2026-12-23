import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ArrowLeft,
  Bold,
  Italic,
  Highlighter,
  Heading2,
  Heading3,
  Link2,
  List,
  Quote,
  Minus,
  Code,
  Eye,
  FileEdit,
  Columns2,
  Lock,
  LogOut,
  Plus,
  Trash2,
  Copy,
  Download,
  Check,
  Loader2,
  Send,
  SlidersHorizontal,
  BookOpen,
  RotateCcw,
  ExternalLink,
  X,
} from 'lucide-react';
import { FONTS, getColors } from '../components/SharedUI';
import {
  getAllPosts,
  getPostBySlug,
  getRepoPostBySlug,
  saveLocalPost,
  deleteLocalPost,
  serializeMarkdown,
  slugifyText,
  estimateReadTime,
} from '../utils/blogService';
import { remarkHighlight, getNodeText } from '../utils/remarkHighlight';

const BLOG_BODY = "'Inter', system-ui, -apple-system, sans-serif";
const BLOG_HEAD = "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif";

const SESSION_CODE_KEY = 'blog-editor-code';
const SESSION_LIVE_KEY = 'blog-editor-can-publish';

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function normalizeUrl(raw) {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^(https?:\/\/|mailto:|\/|#)/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export default function BlogWriter({ dark }) {
  const { slug: routeSlug } = useParams();
  const navigate = useNavigate();
  const c = getColors(dark);
  const textareaRef = useRef(null);

  // Auth state (verified by /api/verify-editor; never hardcoded in client)
  const [editorCode, setEditorCode] = useState(() => {
    try {
      return sessionStorage.getItem(SESSION_CODE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [canPublishLive, setCanPublishLive] = useState(() => {
    try {
      return sessionStorage.getItem(SESSION_LIVE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  // Post state
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);
  const [category, setCategory] = useState('Personal');
  const [tagsInput, setTagsInput] = useState('');
  const [date, setDate] = useState(todayIso());
  const [content, setContent] = useState('');

  // UI state
  const [mode, setMode] = useState('write'); // write | split | preview
  const [showMeta, setShowMeta] = useState(false);
  const [showPostsList, setShowPostsList] = useState(false);
  const [saveNotice, setSaveNotice] = useState('');
  const [publishState, setPublishState] = useState({ status: 'idle', message: '', commitUrl: null });
  const [copiedMd, setCopiedMd] = useState(false);
  const [postsRefreshKey, setPostsRefreshKey] = useState(0);

  // Inline hyperlink bar state
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkText, setLinkText] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const linkSelectionRef = useRef({ start: 0, end: 0 });
  const linkUrlInputRef = useRef(null);

  const isUnlocked = Boolean(editorCode);

  const allPosts = useMemo(
    () => getAllPosts({ includeDrafts: true }),
    [postsRefreshKey] // eslint-disable-line react-hooks/exhaustive-deps
  );

  const existingRepoPost = routeSlug ? getRepoPostBySlug(routeSlug) : null;
  const activeSlug = slugifyText(slug || title);
  const readTime = useMemo(() => estimateReadTime(content), [content]);

  // Load post when routeSlug changes
  useEffect(() => {
    setPublishState({ status: 'idle', message: '', commitUrl: null });
    setLinkOpen(false);

    if (!routeSlug) {
      setTitle('');
      setSubtitle('');
      setSlug('');
      setSlugEdited(false);
      setCategory('Personal');
      setTagsInput('');
      setDate(todayIso());
      setContent('');
      setSaveNotice('');
      return;
    }

    const post = getPostBySlug(routeSlug);
    if (post) {
      setTitle(post.title);
      setSubtitle(post.subtitle || '');
      setSlug(post.slug);
      setSlugEdited(true);
      setCategory(post.category || 'Personal');
      setTagsInput((post.tags || []).join(', '));
      setDate(post.date || todayIso());
      setContent(post.content || '');
      setSaveNotice(post.isLocal || post.isLocalOverride ? 'Loaded local draft' : '');
    } else {
      setSlug(routeSlug);
      setSlugEdited(true);
    }
  }, [routeSlug]);

  // Auto-generate slug from title for brand-new posts
  useEffect(() => {
    if (!slugEdited && !routeSlug) {
      setSlug(slugifyText(title));
    }
  }, [title, slugEdited, routeSlug]);

  // Page title
  useEffect(() => {
    const prev = document.title;
    document.title = title ? `Writing: ${title} | Dhayanithi` : 'Write a Post | Dhayanithi';
    return () => {
      document.title = prev;
    };
  }, [title]);

  const parsedTags = useMemo(
    () =>
      tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    [tagsInput]
  );

  const currentPostPayload = useCallback(
    () => ({
      slug: activeSlug || 'untitled-draft',
      title: title.trim() || 'Untitled',
      subtitle: subtitle.trim(),
      excerpt: subtitle.trim(),
      date: date || todayIso(),
      category: category.trim() || 'Personal',
      tags: parsedTags,
      published: true,
      content,
    }),
    [activeSlug, title, subtitle, date, category, parsedTags, content]
  );

  // Save draft to localStorage so it immediately appears on /blogs
  const handleSaveLocal = useCallback(
    (quiet = false) => {
      if (!activeSlug && !title.trim() && !content.trim()) return null;
      const saved = saveLocalPost(currentPostPayload());
      if (saved) {
        setPostsRefreshKey((k) => k + 1);
        if (!quiet) {
          setSaveNotice('Saved locally');
          setTimeout(() => setSaveNotice(''), 2500);
        } else {
          setSaveNotice('Draft saved');
        }
        if (!routeSlug && saved.slug && saved.slug !== 'untitled-draft') {
          navigate(`/blogs/write/${saved.slug}`, { replace: true });
        }
      }
      return saved;
    },
    [activeSlug, title, content, currentPostPayload, routeSlug, navigate]
  );

  // Gentle auto-save after typing stops
  useEffect(() => {
    if (!isUnlocked) return;
    if (!title.trim() && !content.trim()) return;
    if (!activeSlug) return;
    // Only auto-save if user already has a routeSlug or has written substantial text
    if (!routeSlug && content.trim().length < 20) return;

    const timer = setTimeout(() => {
      handleSaveLocal(true);
    }, 1200);
    return () => clearTimeout(timer);
  }, [title, subtitle, content, category, tagsInput, date, isUnlocked]); // eslint-disable-line react-hooks/exhaustive-deps

  // Unlock handler
  const handleUnlock = async (e) => {
    e.preventDefault();
    const trimmed = passcodeInput.trim();
    if (!trimmed) {
      setAuthError('Enter your editor code.');
      return;
    }
    setAuthLoading(true);
    setAuthError('');
    try {
      const res = await fetch('/api/verify-editor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        const live = Boolean(data.canPublishLive);
        setEditorCode(trimmed);
        setCanPublishLive(live);
        setPasscodeInput('');
        try {
          sessionStorage.setItem(SESSION_CODE_KEY, trimmed);
          sessionStorage.setItem(SESSION_LIVE_KEY, live ? '1' : '0');
        } catch {
          // ignore
        }
      } else {
        setAuthError(data.error || 'Incorrect code.');
      }
    } catch {
      setAuthError('Could not verify code right now.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLock = () => {
    setEditorCode('');
    setCanPublishLive(false);
    try {
      sessionStorage.removeItem(SESSION_CODE_KEY);
      sessionStorage.removeItem(SESSION_LIVE_KEY);
    } catch {
      // ignore
    }
  };

  // Textarea formatting helpers
  const replaceRange = (start, end, replacement, selectStart, selectEnd) => {
    const next = content.slice(0, start) + replacement + content.slice(end);
    setContent(next);
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      const s = selectStart ?? start + replacement.length;
      const e = selectEnd ?? s;
      el.setSelectionRange(s, e);
    });
  };

  const wrapSelection = (before, after = before, placeholder = 'text') => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = content.slice(start, end);
    const inner = selected || placeholder;
    const replacement = `${before}${inner}${after}`;
    replaceRange(start, end, replacement, start + before.length, start + before.length + inner.length);
  };

  const prefixLine = (prefix) => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const lineStart = content.lastIndexOf('\n', start - 1) + 1;
    const already = content.slice(lineStart, lineStart + prefix.length) === prefix;
    if (already) {
      replaceRange(lineStart, lineStart + prefix.length, '', Math.max(lineStart, start - prefix.length));
    } else {
      replaceRange(lineStart, lineStart, prefix, start + prefix.length);
    }
  };

  const insertBlock = (snippet) => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const prefix = start > 0 && content[start - 1] !== '\n' ? '\n\n' : '';
    const replacement = `${prefix}${snippet}\n\n`;
    replaceRange(start, end, replacement, start + replacement.length);
  };

  const openLinkBar = () => {
    const el = textareaRef.current;
    const start = el ? el.selectionStart : content.length;
    const end = el ? el.selectionEnd : content.length;
    linkSelectionRef.current = { start, end };
    setLinkText(content.slice(start, end));
    setLinkUrl('');
    setLinkOpen(true);
    requestAnimationFrame(() => linkUrlInputRef.current?.focus());
  };

  const applyLink = (e) => {
    e?.preventDefault();
    const url = normalizeUrl(linkUrl);
    if (!url) return;
    const label = linkText.trim() || url.replace(/^https?:\/\//, '');
    const md = `[${label}](${url})`;
    const { start, end } = linkSelectionRef.current;
    setLinkOpen(false);
    setLinkText('');
    setLinkUrl('');
    replaceRange(start, end, md, start + md.length);
  };

  const handleKeyDown = (e) => {
    if (e.metaKey || e.ctrlKey) {
      const k = e.key.toLowerCase();
      if (k === 'b') {
        e.preventDefault();
        wrapSelection('**', '**', 'bold text');
      } else if (k === 'i') {
        e.preventDefault();
        wrapSelection('*', '*', 'italic text');
      } else if (k === 'k') {
        e.preventDefault();
        openLinkBar();
      } else if (k === 'h') {
        e.preventDefault();
        wrapSelection('==', '==', 'highlighted text');
      } else if (k === 's') {
        e.preventDefault();
        handleSaveLocal(false);
      }
    }
  };

  // Publish live to GitHub (auto-deploys on Vercel)
  const handlePublishLive = async () => {
    if (!title.trim()) {
      setPublishState({ status: 'error', message: 'Add a title before publishing.', commitUrl: null });
      return;
    }
    if (!content.trim()) {
      setPublishState({ status: 'error', message: 'Write something before publishing.', commitUrl: null });
      return;
    }
    if (!activeSlug) {
      setPublishState({ status: 'error', message: 'Add a valid URL slug in Details.', commitUrl: null });
      return;
    }

    // Save locally first so work is never lost
    saveLocalPost(currentPostPayload());
    setPostsRefreshKey((k) => k + 1);
    setPublishState({ status: 'loading', message: 'Publishing live...', commitUrl: null });

    const markdown = serializeMarkdown(currentPostPayload());
    try {
      const res = await fetch('/api/publish-blog', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: editorCode,
          slug: activeSlug,
          title: title.trim(),
          markdown,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        deleteLocalPost(activeSlug);
        setPostsRefreshKey((k) => k + 1);
        setPublishState({
          status: 'success',
          message: data.updated
            ? 'Updated on GitHub. Your site will refresh in about a minute.'
            : 'Published to GitHub. Your site will go live in about a minute.',
          commitUrl: data.commitUrl || null,
        });
      } else {
        setPublishState({
          status: 'error',
          message: data.error || 'Could not publish live. Your draft is saved locally.',
          commitUrl: null,
        });
      }
    } catch {
      setPublishState({
        status: 'error',
        message: 'Network error while publishing. Your draft is saved locally.',
        commitUrl: null,
      });
    }
  };

  const handleCopyMarkdown = async () => {
    const md = serializeMarkdown(currentPostPayload());
    try {
      await navigator.clipboard.writeText(md);
      setCopiedMd(true);
      setTimeout(() => setCopiedMd(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleDownloadMarkdown = () => {
    const md = serializeMarkdown(currentPostPayload());
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeSlug || 'draft'}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteOrRevert = () => {
    if (!routeSlug) return;
    deleteLocalPost(routeSlug);
    setPostsRefreshKey((k) => k + 1);
    if (existingRepoPost) {
      setTitle(existingRepoPost.title);
      setSubtitle(existingRepoPost.subtitle || '');
      setCategory(existingRepoPost.category || 'Personal');
      setTagsInput((existingRepoPost.tags || []).join(', '));
      setDate(existingRepoPost.date || todayIso());
      setContent(existingRepoPost.content || '');
      setSaveNotice('Reverted to published version');
    } else {
      navigate('/blogs/write', { replace: true });
    }
  };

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

  const toolBtnStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '32px',
    height: '32px',
    borderRadius: '5px',
    border: 'none',
    background: 'transparent',
    color: c.body2,
    cursor: 'pointer',
    transition: 'background 140ms ease, color 140ms ease',
  };

  const subtleBtn = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    padding: '6px 10px',
    borderRadius: '5px',
    border: `1px solid ${c.border}`,
    background: 'transparent',
    color: c.body2,
    fontFamily: BLOG_BODY,
    fontSize: '12px',
    fontWeight: 500,
    cursor: 'pointer',
  };

  // ── Locked Gate ─────────────────────────────────────────────────────────────
  if (!isUnlocked) {
    return (
      <main
        className="port-main blog-page"
        style={{
          position: 'relative',
          zIndex: 10,
          maxWidth: '420px',
          margin: '0 auto',
          padding: '88px 28px 128px',
        }}
      >
        <Link
          to="/blogs"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            fontFamily: BLOG_BODY,
            fontSize: '13px',
            color: c.muted,
            textDecoration: 'none',
            marginBottom: '36px',
          }}
        >
          <ArrowLeft size={14} />
          Back to Blogs
        </Link>

        <form
          onSubmit={handleUnlock}
          style={{
            padding: '32px',
            borderRadius: '8px',
            background: c.surface,
            border: `1px solid ${c.border}`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
            <Lock size={16} color={c.accent} />
            <h1
              style={{
                fontFamily: BLOG_HEAD,
                fontSize: '1.35rem',
                fontWeight: 700,
                color: c.heading,
                margin: 0,
              }}
            >
              Writer Access
            </h1>
          </div>

          <p
            style={{
              fontFamily: BLOG_BODY,
              fontSize: '14px',
              lineHeight: 1.6,
              color: c.body2,
              margin: '0 0 20px',
            }}
          >
            Enter your editor code to write new posts or edit existing ones.
          </p>

          <input
            type="password"
            autoFocus
            value={passcodeInput}
            onChange={(e) => setPasscodeInput(e.target.value)}
            placeholder="Editor code"
            aria-label="Editor code"
            style={{
              width: '100%',
              padding: '10px 12px',
              borderRadius: '6px',
              border: `1.5px solid ${authError ? '#ef4444' : c.borderStrong}`,
              background: 'transparent',
              color: c.heading,
              fontFamily: FONTS.mono,
              fontSize: '14px',
              marginBottom: authError ? '8px' : '18px',
              outline: 'none',
            }}
          />

          {authError && (
            <p style={{ fontSize: '12.5px', color: '#ef4444', margin: '0 0 14px' }}>
              {authError}
            </p>
          )}

          <button
            type="submit"
            disabled={authLoading}
            style={{
              width: '100%',
              padding: '11px 16px',
              border: 'none',
              borderRadius: '6px',
              background: dark ? '#4ade80' : '#1c1917',
              color: dark ? '#052e16' : '#fdf8f0',
              fontFamily: BLOG_HEAD,
              fontSize: '13.5px',
              fontWeight: 700,
              cursor: authLoading ? 'not-allowed' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '7px',
            }}
          >
            {authLoading && (
              <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />
            )}
            Open Writer
          </button>
        </form>
      </main>
    );
  }

  // ── Unlocked Writer ─────────────────────────────────────────────────────────
  const isSplit = mode === 'split';
  const showEditor = mode === 'write' || mode === 'split';
  const showPreview = mode === 'preview' || mode === 'split';

  return (
    <main
      className="port-main blog-page"
      style={{
        position: 'relative',
        zIndex: 10,
        maxWidth: isSplit ? '1180px' : '740px',
        margin: '0 auto',
        padding: '28px 24px 132px',
        transition: 'max-width 200ms ease',
      }}
    >
      {/* Top Bar */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap',
          paddingBottom: '16px',
          marginBottom: '20px',
          borderBottom: `1px solid ${c.border}`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <Link
            to="/blogs"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              fontSize: '13px',
              color: c.muted,
              textDecoration: 'none',
            }}
          >
            <ArrowLeft size={14} />
            Blogs
          </Link>

          <button
            type="button"
            onClick={() => setShowPostsList((v) => !v)}
            style={{
              ...subtleBtn,
              borderColor: showPostsList ? c.accent : c.border,
              color: showPostsList ? c.accent : c.body2,
            }}
          >
            <BookOpen size={13} />
            Posts ({allPosts.length})
          </button>

          {saveNotice && (
            <span style={{ fontSize: '12px', color: c.muted }}>{saveNotice}</span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {/* View mode pills */}
          <div
            style={{
              display: 'inline-flex',
              border: `1px solid ${c.border}`,
              borderRadius: '6px',
              overflow: 'hidden',
            }}
          >
            {[
              { id: 'write', label: 'Write', Icon: FileEdit },
              { id: 'split', label: 'Split', Icon: Columns2 },
              { id: 'preview', label: 'Preview', Icon: Eye },
            ].map((item) => {
              const active = mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMode(item.id)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '6px 10px',
                    border: 'none',
                    background: active
                      ? dark
                        ? 'rgba(74,222,128,0.16)'
                        : '#1c1917'
                      : 'transparent',
                    color: active ? (dark ? '#4ade80' : '#fdf8f0') : c.muted,
                    fontSize: '12px',
                    fontWeight: 500,
                    cursor: 'pointer',
                  }}
                >
                  <item.Icon size={12} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => handleSaveLocal(false)}
            style={subtleBtn}
            title="Save draft in this browser (Ctrl/Cmd + S)"
          >
            Save Draft
          </button>

          {canPublishLive ? (
            <button
              type="button"
              onClick={handlePublishLive}
              disabled={publishState.status === 'loading'}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 14px',
                borderRadius: '5px',
                border: 'none',
                background: dark ? '#4ade80' : '#1c1917',
                color: dark ? '#052e16' : '#fdf8f0',
                fontSize: '12.5px',
                fontWeight: 600,
                cursor: publishState.status === 'loading' ? 'not-allowed' : 'pointer',
              }}
            >
              {publishState.status === 'loading' ? (
                <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} />
              ) : (
                <Send size={12} />
              )}
              Publish
            </button>
          ) : (
            <button
              type="button"
              onClick={handleDownloadMarkdown}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 14px',
                borderRadius: '5px',
                border: 'none',
                background: dark ? '#4ade80' : '#1c1917',
                color: dark ? '#052e16' : '#fdf8f0',
                fontSize: '12.5px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
              title="Download .md file to commit and publish"
            >
              <Download size={12} />
              Download .md
            </button>
          )}

          <button
            type="button"
            onClick={handleLock}
            aria-label="Lock writer"
            title="Lock writer"
            style={{ ...subtleBtn, padding: '6px 8px' }}
          >
            <LogOut size={13} />
          </button>
        </div>
      </header>

      {/* Publish feedback banner */}
      {publishState.status !== 'idle' && (
        <div
          style={{
            marginBottom: '18px',
            padding: '10px 14px',
            borderRadius: '6px',
            fontSize: '13px',
            border: `1px solid ${
              publishState.status === 'error'
                ? '#ef4444'
                : publishState.status === 'success'
                  ? dark
                    ? '#166534'
                    : '#86efac'
                  : c.border
            }`,
            background:
              publishState.status === 'error'
                ? 'rgba(239,68,68,0.1)'
                : publishState.status === 'success'
                  ? dark
                    ? 'rgba(6,78,59,0.28)'
                    : '#f0fdf4'
                  : c.surface,
            color:
              publishState.status === 'error'
                ? '#ef4444'
                : publishState.status === 'success'
                  ? dark
                    ? '#4ade80'
                    : '#166534'
                  : c.body,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >
          <span>{publishState.message}</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {publishState.commitUrl && (
              <a
                href={publishState.commitUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  color: 'inherit',
                  fontWeight: 600,
                }}
              >
                View commit
                <ExternalLink size={12} />
              </a>
            )}
            <button
              type="button"
              onClick={() => setPublishState({ status: 'idle', message: '', commitUrl: null })}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'inherit',
                cursor: 'pointer',
                padding: '2px',
              }}
              aria-label="Dismiss message"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Posts & Drafts drawer */}
      {showPostsList && (
        <section
          style={{
            marginBottom: '22px',
            padding: '16px',
            borderRadius: '8px',
            background: c.surface,
            border: `1px solid ${c.border}`,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '12px',
            }}
          >
            <h2
              style={{
                fontFamily: BLOG_HEAD,
                fontSize: '13px',
                fontWeight: 700,
                color: c.heading,
                margin: 0,
              }}
            >
              Your Posts &amp; Drafts
            </h2>
            <button
              type="button"
              onClick={() => {
                setShowPostsList(false);
                navigate('/blogs/write');
              }}
              style={{
                ...subtleBtn,
                padding: '4px 10px',
                color: c.accent,
                borderColor: c.accent,
              }}
            >
              <Plus size={12} />
              New post
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {allPosts.map((p) => {
              const isCurrent = p.slug === routeSlug;
              return (
                <div
                  key={p.slug}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    padding: '8px 10px',
                    borderRadius: '5px',
                    background: isCurrent
                      ? dark
                        ? 'rgba(74,222,128,0.1)'
                        : 'rgba(28,25,23,0.06)'
                      : 'transparent',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setShowPostsList(false);
                      navigate(`/blogs/write/${p.slug}`);
                    }}
                    style={{
                      flex: 1,
                      textAlign: 'left',
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      padding: 0,
                      color: c.heading2,
                      fontFamily: BLOG_BODY,
                      fontSize: '13.5px',
                      fontWeight: isCurrent ? 600 : 500,
                    }}
                  >
                    {p.title}{' '}
                    {(p.isLocal || p.isLocalOverride) && (
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 600,
                          color: dark ? '#4ade80' : '#78716c',
                          marginLeft: '6px',
                        }}
                      >
                        {p.isLocal ? '(local draft)' : '(local edits)'}
                      </span>
                    )}
                  </button>

                  {(p.isLocal || p.isLocalOverride) && (
                    <button
                      type="button"
                      onClick={() => {
                        deleteLocalPost(p.slug);
                        setPostsRefreshKey((k) => k + 1);
                        if (p.slug === routeSlug && p.isLocal) {
                          navigate('/blogs/write', { replace: true });
                        }
                      }}
                      title={p.isLocal ? 'Delete draft' : 'Discard local edits'}
                      aria-label={p.isLocal ? 'Delete draft' : 'Discard local edits'}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#ef4444',
                        cursor: 'pointer',
                        padding: '4px',
                      }}
                    >
                      {p.isLocal ? <Trash2 size={13} /> : <RotateCcw size={13} />}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Main Editor + Optional Split Preview */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: isSplit ? 'minmax(0, 1fr) minmax(0, 1fr)' : 'minmax(0, 1fr)',
          gap: isSplit ? '32px' : '0',
          alignItems: 'start',
        }}
        className={isSplit ? 'writer-split-grid' : undefined}
      >
        {showEditor && (
          <div>
            {/* Clean Title & Subtitle */}
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title"
              aria-label="Post title"
              style={{
                width: '100%',
                background: 'transparent',
                border: 'none',
                padding: '6px 0',
                fontFamily: BLOG_HEAD,
                fontSize: 'clamp(1.75rem, 4vw, 2.3rem)',
                fontWeight: 800,
                letterSpacing: '-0.025em',
                lineHeight: 1.18,
                color: c.heading,
                outline: 'none',
              }}
            />
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="Write a short subtitle (optional)"
              aria-label="Post subtitle"
              style={{
                width: '100%',
                background: 'transparent',
                border: 'none',
                padding: '4px 0 14px',
                fontFamily: BLOG_BODY,
                fontSize: '1.05rem',
                lineHeight: 1.5,
                color: c.body2,
                outline: 'none',
              }}
            />

            {/* Formatting Toolbar */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                flexWrap: 'wrap',
                padding: '6px 8px',
                marginBottom: linkOpen ? '8px' : '14px',
                borderRadius: '7px',
                border: `1px solid ${c.border}`,
                background: c.surface,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '2px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  title="Bold (Ctrl+B)"
                  aria-label="Bold"
                  style={toolBtnStyle}
                  onClick={() => wrapSelection('**', '**', 'bold text')}
                >
                  <Bold size={15} />
                </button>
                <button
                  type="button"
                  title="Italic (Ctrl+I)"
                  aria-label="Italic"
                  style={toolBtnStyle}
                  onClick={() => wrapSelection('*', '*', 'italic text')}
                >
                  <Italic size={15} />
                </button>
                <button
                  type="button"
                  title="Highlight (Ctrl+H)"
                  aria-label="Highlight"
                  style={{
                    ...toolBtnStyle,
                    color: dark ? '#4ade80' : '#a16207',
                  }}
                  onClick={() => wrapSelection('==', '==', 'highlighted text')}
                >
                  <Highlighter size={15} />
                </button>
                <button
                  type="button"
                  title="Add link (Ctrl+K)"
                  aria-label="Add link"
                  style={toolBtnStyle}
                  onClick={openLinkBar}
                >
                  <Link2 size={15} />
                </button>

                <span
                  style={{
                    width: '1px',
                    height: '18px',
                    background: c.border,
                    margin: '0 4px',
                  }}
                />

                <button
                  type="button"
                  title="Section heading"
                  aria-label="Heading 2"
                  style={toolBtnStyle}
                  onClick={() => prefixLine('## ')}
                >
                  <Heading2 size={15} />
                </button>
                <button
                  type="button"
                  title="Subheading"
                  aria-label="Heading 3"
                  style={toolBtnStyle}
                  onClick={() => prefixLine('### ')}
                >
                  <Heading3 size={15} />
                </button>
                <button
                  type="button"
                  title="Quote"
                  aria-label="Quote"
                  style={toolBtnStyle}
                  onClick={() => prefixLine('> ')}
                >
                  <Quote size={14} />
                </button>
                <button
                  type="button"
                  title="Bullet list"
                  aria-label="Bullet list"
                  style={toolBtnStyle}
                  onClick={() => prefixLine('- ')}
                >
                  <List size={15} />
                </button>
                <button
                  type="button"
                  title="Section divider"
                  aria-label="Divider"
                  style={toolBtnStyle}
                  onClick={() => insertBlock('---')}
                >
                  <Minus size={15} />
                </button>
                <button
                  type="button"
                  title="Inline code"
                  aria-label="Inline code"
                  style={toolBtnStyle}
                  onClick={() => wrapSelection('`', '`', 'code')}
                >
                  <Code size={15} />
                </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <button
                  type="button"
                  onClick={() => setShowMeta((v) => !v)}
                  style={{
                    ...subtleBtn,
                    padding: '4px 9px',
                    fontSize: '11.5px',
                    borderColor: showMeta ? c.accent : 'transparent',
                    color: showMeta ? c.accent : c.muted,
                  }}
                >
                  <SlidersHorizontal size={12} />
                  Details
                </button>
                <button
                  type="button"
                  onClick={handleCopyMarkdown}
                  title="Copy Markdown"
                  style={{
                    ...subtleBtn,
                    padding: '4px 8px',
                    fontSize: '11.5px',
                    borderColor: 'transparent',
                    color: copiedMd ? c.accent : c.muted,
                  }}
                >
                  {copiedMd ? <Check size={12} /> : <Copy size={12} />}
                  {copiedMd ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>

            {/* Inline Hyperlink Inserter */}
            {linkOpen && (
              <form
                onSubmit={applyLink}
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '8px',
                  alignItems: 'center',
                  padding: '10px 12px',
                  marginBottom: '14px',
                  borderRadius: '7px',
                  border: `1px solid ${c.accent}`,
                  background: c.surface,
                }}
              >
                <input
                  type="text"
                  value={linkText}
                  onChange={(e) => setLinkText(e.target.value)}
                  placeholder="Link text (e.g. BeeBot AI)"
                  style={{
                    flex: '1 1 160px',
                    padding: '6px 9px',
                    borderRadius: '4px',
                    border: `1px solid ${c.border}`,
                    background: 'transparent',
                    color: c.heading,
                    fontSize: '13px',
                    outline: 'none',
                  }}
                />
                <input
                  ref={linkUrlInputRef}
                  type="text"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  placeholder="Paste URL (https://...)"
                  style={{
                    flex: '1.4 1 200px',
                    padding: '6px 9px',
                    borderRadius: '4px',
                    border: `1px solid ${c.border}`,
                    background: 'transparent',
                    color: c.heading,
                    fontSize: '13px',
                    outline: 'none',
                  }}
                />
                <button
                  type="submit"
                  style={{
                    padding: '6px 12px',
                    borderRadius: '4px',
                    border: 'none',
                    background: dark ? '#4ade80' : '#1c1917',
                    color: dark ? '#052e16' : '#fdf8f0',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Insert Link
                </button>
                <button
                  type="button"
                  onClick={() => setLinkOpen(false)}
                  aria-label="Cancel link"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: c.muted,
                    cursor: 'pointer',
                    padding: '4px',
                  }}
                >
                  <X size={14} />
                </button>
              </form>
            )}

            {/* Collapsible Details (slug, date, category, tags) */}
            {showMeta && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                  gap: '12px',
                  padding: '14px',
                  marginBottom: '16px',
                  borderRadius: '7px',
                  border: `1px solid ${c.border}`,
                  background: c.surface,
                }}
              >
                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ fontSize: '11px', color: c.muted, fontWeight: 600 }}>URL Slug</span>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => {
                      setSlugEdited(true);
                      setSlug(slugifyText(e.target.value));
                    }}
                    placeholder="my-first-post"
                    style={{
                      padding: '6px 8px',
                      borderRadius: '4px',
                      border: `1px solid ${c.border}`,
                      background: 'transparent',
                      color: c.heading,
                      fontFamily: FONTS.mono,
                      fontSize: '12px',
                      outline: 'none',
                    }}
                  />
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ fontSize: '11px', color: c.muted, fontWeight: 600 }}>Date</span>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    style={{
                      padding: '6px 8px',
                      borderRadius: '4px',
                      border: `1px solid ${c.border}`,
                      background: 'transparent',
                      color: c.heading,
                      fontSize: '12.5px',
                      outline: 'none',
                    }}
                  />
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ fontSize: '11px', color: c.muted, fontWeight: 600 }}>Category</span>
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Personal, Movies, Tech"
                    style={{
                      padding: '6px 8px',
                      borderRadius: '4px',
                      border: `1px solid ${c.border}`,
                      background: 'transparent',
                      color: c.heading,
                      fontSize: '12.5px',
                      outline: 'none',
                    }}
                  />
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ fontSize: '11px', color: c.muted, fontWeight: 600 }}>
                    Tags (comma separated)
                  </span>
                  <input
                    type="text"
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                    placeholder="2026, movies, ideas"
                    style={{
                      padding: '6px 8px',
                      borderRadius: '4px',
                      border: `1px solid ${c.border}`,
                      background: 'transparent',
                      color: c.heading,
                      fontSize: '12.5px',
                      outline: 'none',
                    }}
                  />
                </label>
              </div>
            )}

            {/* Writing Canvas */}
            <textarea
              ref={textareaRef}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Write whatever is on your mind. Select text and use the toolbar to bold, highlight, or add links."
              aria-label="Blog post body"
              rows={20}
              style={{
                width: '100%',
                minHeight: '420px',
                padding: '4px 0',
                background: 'transparent',
                border: 'none',
                color: c.body,
                fontFamily: BLOG_BODY,
                fontSize: '16px',
                lineHeight: 1.8,
                resize: 'vertical',
                outline: 'none',
              }}
            />

            {/* Bottom status line */}
            <div
              style={{
                marginTop: '14px',
                paddingTop: '12px',
                borderTop: `1px solid ${c.border}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                flexWrap: 'wrap',
                fontSize: '12px',
                color: c.muted,
              }}
            >
              <span>
                {readTime.words} words · {readTime.label}
                {activeSlug ? ` · /blogs/${activeSlug}` : ''}
              </span>

              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                {routeSlug && (
                  <Link
                    to={`/blogs/${routeSlug}`}
                    style={{ color: c.link, textDecoration: 'underline', textUnderlineOffset: '3px' }}
                  >
                    Open post
                  </Link>
                )}
                {routeSlug && existingRepoPost && (
                  <button
                    type="button"
                    onClick={handleDeleteOrRevert}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#ef4444',
                      fontSize: '12px',
                      cursor: 'pointer',
                    }}
                  >
                    Revert edits
                  </button>
                )}
              </div>
            </div>

            {!canPublishLive && (
              <p style={{ fontSize: '12px', color: c.muted, marginTop: '10px', lineHeight: 1.55 }}>
                Drafts save inside this browser right away so you can preview them on /blogs. To
                publish straight to the live site from here, add <code>GITHUB_TOKEN</code> in
                Vercel Environment Variables.
              </p>
            )}
          </div>
        )}

        {/* Live Preview */}
        {showPreview && (
          <article
            style={{
              maxWidth: '660px',
              margin: isSplit ? '0' : '0 auto',
              paddingLeft: isSplit ? '24px' : '0',
              borderLeft: isSplit ? `1px solid ${c.border}` : 'none',
            }}
          >
            <h1
              style={{
                fontFamily: BLOG_HEAD,
                fontSize: 'clamp(1.75rem, 4vw, 2.3rem)',
                fontWeight: 800,
                letterSpacing: '-0.025em',
                lineHeight: 1.18,
                color: c.heading,
                margin: '0 0 10px',
              }}
            >
              {title || 'Untitled post'}
            </h1>
            {subtitle && (
              <p
                style={{
                  fontFamily: BLOG_BODY,
                  fontSize: '1.05rem',
                  lineHeight: 1.58,
                  color: c.body2,
                  margin: '0 0 28px',
                }}
              >
                {subtitle}
              </p>
            )}
            <div className="blog-prose">
              {content.trim() ? (
                <ReactMarkdown
                  remarkPlugins={[remarkGfm, remarkHighlight]}
                  components={mdComponents}
                >
                  {content}
                </ReactMarkdown>
              ) : (
                <p style={{ color: c.muted }}>Nothing written yet. Start typing to see preview.</p>
              )}
            </div>
          </article>
        )}
      </div>
    </main>
  );
}
