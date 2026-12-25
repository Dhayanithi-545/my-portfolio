import React, { useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Sun,
  Moon,
  LucideGithub,
  LucideLinkedin,
  Mail,
  Home,
  BookOpen,
} from 'lucide-react';
import newsBg from '../assets/news.svg';
import binaryBg from '../assets/binary-black.svg';

// ── Shared Typography & Colour Tokens ─────────────────────────────────────────
export const FONTS = {
  disp: "'Playfair Display', Georgia, serif",
  ser: "'Lora', Georgia, serif",
  mono: "'JetBrains Mono', 'Courier New', monospace",
};

export function getColors(dark) {
  return {
    heading: dark ? '#f4f4f5' : '#0c0a09',
    heading2: dark ? '#e4e4e7' : '#1c1917',
    body: dark ? '#d4d4d8' : '#292524',
    body2: dark ? '#a1a1aa' : '#44403c',
    muted: dark ? '#71717a' : '#78716c',
    accent: dark ? '#4ade80' : '#1c1917',
    link: dark ? '#4ade80' : '#1c1917',
    border: dark ? '#27272a' : '#d6d3d1',
    borderStrong: dark ? '#3f3f46' : '#1c1917',
    surface: dark ? 'rgba(24,24,27,0.68)' : 'rgba(255,255,255,0.62)',
  };
}

export const SOCIALS = [
  {
    label: 'GitHub',
    tooltip: 'Repositories',
    Icon: LucideGithub,
    href: 'https://github.com/Dhayanithi-545',
    isMailto: false,
  },
  {
    label: 'LinkedIn',
    tooltip: 'Profile',
    Icon: LucideLinkedin,
    href: 'https://www.linkedin.com/in/dhayanithi-anandan-69199a322/',
    isMailto: false,
  },
  {
    label: 'Email',
    tooltip: 'Send a mail',
    Icon: Mail,
    href: 'mailto:dhayanithianandan@gmail.com',
    isMailto: true,
  },
];

// ── Background Layers ─────────────────────────────────────────────────────────
export const BackgroundLayers = ({ dark }) => (
  <>
    {/* Light: newsprint texture (adjust light-mode opacity here: 0 = hidden, 1 = full) */}
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: -1,
        backgroundImage: `url(${newsBg})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        opacity: dark ? 0 : 0.38,
        transition: 'opacity 350ms ease',
        pointerEvents: 'none',
      }}
    />
    {/* Light: warm amber wash */}
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: -1,
        background: 'rgba(253,248,240,0.84)',
        opacity: dark ? 0 : 1,
        transition: 'opacity 350ms ease',
        pointerEvents: 'none',
      }}
    />
    {/* Dark: solid base */}
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: -1,
        background: '#09090b',
        opacity: dark ? 1 : 0,
        transition: 'opacity 350ms ease',
        pointerEvents: 'none',
      }}
    />
    {/* Dark: binary texture */}
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: -1,
        backgroundImage: `url(${binaryBg})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        opacity: dark ? 1 : 0,
        transition: 'opacity 350ms ease',
        pointerEvents: 'none',
      }}
    />
    {/* Dark: scrim for readability */}
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: -1,
        background: 'rgba(9,9,11,0.78)',
        opacity: dark ? 1 : 0,
        transition: 'opacity 350ms ease',
        pointerEvents: 'none',
      }}
    />
  </>
);

// ── Tag ───────────────────────────────────────────────────────────────────────
export const Tag = ({ dark, children, active = false, onClick }) => {
  const Component = onClick ? 'button' : 'span';
  return (
    <Component
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      style={{
        fontFamily: dark ? "'Inter', system-ui, -apple-system, sans-serif" : FONTS.ser,
        fontSize: '11px',
        fontWeight: dark ? 500 : 600,
        letterSpacing: '0.04em',
        padding: '3px 10px',
        borderRadius: '3px',
        border: active
          ? dark
            ? '1px solid #4ade80'
            : '1px solid #1c1917'
          : dark
            ? '1px solid rgba(52,211,153,0.22)'
            : '1px solid #9ca3af',
        background: active
          ? dark
            ? 'rgba(74,222,128,0.18)'
            : '#1c1917'
          : dark
            ? 'rgba(6,78,59,0.16)'
            : 'rgba(255,255,255,0.72)',
        color: active
          ? dark
            ? '#4ade80'
            : '#fdf8f0'
          : dark
            ? '#6ee7b7'
            : '#1c1917',
        display: 'inline-block',
        cursor: onClick ? 'pointer' : 'default',
        transition: 'background 180ms ease, color 180ms ease, border-color 180ms ease',
      }}
    >
      {children}
    </Component>
  );
};

// ── Rule ──────────────────────────────────────────────────────────────────────
export const Rule = ({ dark, spacing = 52 }) => (
  <div style={{ margin: `${spacing}px 0` }}>
    {dark ? (
      <div style={{ borderTop: '1px solid #27272a' }} />
    ) : (
      <>
        <div style={{ borderTop: '3px solid #1c1917', marginBottom: '2px' }} />
        <div style={{ borderTop: '1px solid #44403c' }} />
      </>
    )}
  </div>
);

// ── Section Label ─────────────────────────────────────────────────────────────
export const SectionLabel = ({ dark, children, marginBottom = '36px' }) => (
  <div style={{ marginBottom }}>
    {dark ? (
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <span style={{ fontFamily: FONTS.mono, color: '#4ade80', fontSize: '13px' }}>
          {'>'}
        </span>
        <h2
          style={{
            fontFamily: "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif",
            fontSize: '10.5px',
            letterSpacing: '0.22em',
            textTransform: 'uppercase',
            color: '#a1a1aa',
            margin: 0,
            fontWeight: 600,
          }}
        >
          {children}
        </h2>
        <div style={{ flex: 1, borderTop: '1px solid #27272a' }} />
      </div>
    ) : (
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <div style={{ flex: 1, borderTop: '2px solid #44403c' }} />
        <h2
          style={{
            fontFamily: FONTS.disp,
            fontSize: '10px',
            letterSpacing: '0.38em',
            textTransform: 'uppercase',
            color: '#1c1917',
            margin: 0,
            fontWeight: 900,
          }}
        >
          {children}
        </h2>
        <div style={{ flex: 1, borderTop: '2px solid #44403c' }} />
      </div>
    )}
  </div>
);

// ── Dock Tooltip Item ─────────────────────────────────────────────────────────
const DockItem = ({ children }) => {
  const ref = useRef(null);
  const showTip = () => {
    const tt = ref.current?.querySelector('.dock-tt');
    if (tt) tt.style.opacity = '1';
  };
  const hideTip = () => {
    const tt = ref.current?.querySelector('.dock-tt');
    if (tt) tt.style.opacity = '0';
  };
  return (
    <div
      ref={ref}
      style={{ position: 'relative', flexShrink: 0 }}
      onMouseEnter={showTip}
      onMouseLeave={hideTip}
    >
      {children}
    </div>
  );
};

const TooltipLabel = ({ children }) => (
  <span
    style={{
      position: 'absolute',
      bottom: 'calc(100% + 10px)',
      left: '50%',
      transform: 'translateX(-50%)',
      pointerEvents: 'none',
      background: 'rgba(15,15,15,0.85)',
      color: '#fff',
      fontFamily: FONTS.mono,
      fontSize: '10px',
      fontWeight: 500,
      letterSpacing: '0.04em',
      padding: '4px 9px',
      borderRadius: '6px',
      whiteSpace: 'nowrap',
      backdropFilter: 'blur(6px)',
      opacity: 0,
      transition: 'opacity 120ms ease',
    }}
    className="dock-tt"
  >
    {children}
  </span>
);

// ── Floating Dock ─────────────────────────────────────────────────────────────
export const FloatingDock = ({ dark, onToggle, visible }) => {
  const { pathname } = useLocation();
  const isHome = pathname === '/';
  const isBlogs = pathname.startsWith('/blogs');

  const iconBg = dark ? 'rgba(39,39,42,0.82)' : 'rgba(231,229,228,0.82)';
  const iconHover = dark ? 'rgba(63,63,70,0.9)' : 'rgba(209,207,205,0.9)';
  const iconClr = dark ? '#a1a1aa' : '#57534e';
  const iconClrH = dark ? '#4ade80' : '#0c0a09';
  const activeBg = dark ? 'rgba(6,78,59,0.55)' : '#1c1917';
  const activeClr = dark ? '#4ade80' : '#fdf8f0';
  const divClr = dark ? 'rgba(63,63,70,0.6)' : 'rgba(120,113,108,0.3)';

  const baseStyle = (active) => ({
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '44px',
    height: '44px',
    borderRadius: '12px',
    background: active ? activeBg : iconBg,
    color: active ? activeClr : iconClr,
    border: active && dark ? '1px solid rgba(74,222,128,0.35)' : 'none',
    cursor: 'pointer',
    textDecoration: 'none',
    backdropFilter: 'blur(10px)',
    transition:
      'background 180ms ease, color 180ms ease, transform 180ms ease',
    flexShrink: 0,
  });

  const onEnter = (active) => (e) => {
    Object.assign(e.currentTarget.style, {
      background: active ? activeBg : iconHover,
      color: active ? activeClr : iconClrH,
      transform: 'translateY(-6px) scale(1.12)',
    });
  };
  const onLeave = (active) => (e) => {
    Object.assign(e.currentTarget.style, {
      background: active ? activeBg : iconBg,
      color: active ? activeClr : iconClr,
      transform: 'translateY(0) scale(1)',
    });
  };

  return (
    <nav
      aria-label="Primary navigation dock"
      style={{
        position: 'fixed',
        bottom: '20px',
        left: '50%',
        transform: `translateX(-50%) translateY(${visible ? '0' : 'calc(100% + 28px)'})`,
        transition: 'transform 300ms cubic-bezier(.4,0,.2,1)',
        zIndex: 50,
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        padding: '8px 12px',
        borderRadius: '18px',
        background: dark ? 'rgba(15,15,15,0.72)' : 'rgba(253,248,240,0.82)',
        backdropFilter: 'blur(14px)',
        boxShadow: dark
          ? 'rgba(255,255,255,0.06) 0 0 0 1px inset, 0 8px 32px rgba(0,0,0,0.5)'
          : 'rgba(0,0,0,0.10) 0 0 0 1px inset, 0 8px 32px rgba(0,0,0,0.12)',
      }}
    >
      {/* Internal routes: Home + Blogs */}
      <DockItem>
        <Link
          to="/"
          aria-label="Portfolio Home"
          aria-current={isHome ? 'page' : undefined}
          style={baseStyle(isHome)}
          onMouseEnter={onEnter(isHome)}
          onMouseLeave={onLeave(isHome)}
        >
          <Home size={18} strokeWidth={1.75} />
        </Link>
        <TooltipLabel>Portfolio</TooltipLabel>
      </DockItem>

      <DockItem>
        <Link
          to="/blogs"
          aria-label="Blogs"
          aria-current={isBlogs ? 'page' : undefined}
          style={baseStyle(isBlogs)}
          onMouseEnter={onEnter(isBlogs)}
          onMouseLeave={onLeave(isBlogs)}
        >
          <BookOpen size={18} strokeWidth={1.75} />
        </Link>
        <TooltipLabel>Blogs</TooltipLabel>
      </DockItem>

      <div
        style={{
          width: '1px',
          height: '26px',
          background: divClr,
          margin: '0 2px',
          flexShrink: 0,
        }}
      />

      {SOCIALS.map(({ label, tooltip, Icon, href, isMailto }) => (
        <DockItem key={label}>
          <a
            href={href}
            target={isMailto ? undefined : '_blank'}
            rel={isMailto ? undefined : 'noopener noreferrer'}
            aria-label={label}
            style={baseStyle(false)}
            onMouseEnter={onEnter(false)}
            onMouseLeave={onLeave(false)}
          >
            <Icon size={18} strokeWidth={1.75} />
          </a>
          <TooltipLabel>{tooltip}</TooltipLabel>
        </DockItem>
      ))}

      <div
        style={{
          width: '1px',
          height: '26px',
          background: divClr,
          margin: '0 2px',
          flexShrink: 0,
        }}
      />

      <DockItem>
        <button
          type="button"
          data-theme-toggle="true"
          onClick={onToggle}
          aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
          style={baseStyle(false)}
          onMouseEnter={onEnter(false)}
          onMouseLeave={onLeave(false)}
        >
          {dark ? <Sun size={18} strokeWidth={1.75} /> : <Moon size={18} strokeWidth={1.75} />}
        </button>
        <TooltipLabel>{dark ? 'Light mode' : 'Dark mode'}</TooltipLabel>
      </DockItem>
    </nav>
  );
};
