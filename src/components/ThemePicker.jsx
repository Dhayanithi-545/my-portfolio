import React, { useEffect, useRef, useState } from 'react';
import { Sun, Moon, X } from 'lucide-react';

const BLOG_FONT = "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif";

export default function ThemePicker({ dark, onPreview, onSelect, onDismiss }) {
  const barRef = useRef(null);
  const trailRef = useRef(null);
  const onDismissRef = useRef(onDismiss);
  const darkRef = useRef(dark);
  const flyingRef = useRef(false);
  const [hidden, setHidden] = useState(false);

  onDismissRef.current = onDismiss;
  darkRef.current = dark;

  const triggerDockPop = (isDark) => {
    const target = document.querySelector('[data-theme-toggle="true"]');
    if (!target || typeof target.animate !== 'function') return;

    const ringColor = isDark ? 'rgba(74, 222, 128, 0.7)' : 'rgba(28, 25, 23, 0.45)';
    target.animate(
      [
        { transform: 'scale(1)', boxShadow: `0 0 0 0px ${ringColor}` },
        { transform: 'scale(1.32)', boxShadow: `0 0 0 8px rgba(74,222,128,0)` },
        { transform: 'scale(0.95)', boxShadow: '0 0 0 0px rgba(0,0,0,0)' },
        { transform: 'scale(1)', boxShadow: '0 0 0 0px rgba(0,0,0,0)' },
      ],
      { duration: 480, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
    );
  };

  const flyToDock = (isDark = darkRef.current, doneCb = () => onDismissRef.current()) => {
    if (flyingRef.current) return;
    flyingRef.current = true;

    const el = barRef.current;
    const target = document.querySelector('[data-theme-toggle="true"]');
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (!el || !target || reduced || typeof el.animate !== 'function') {
      setHidden(true);
      setTimeout(doneCb, 200);
      return;
    }

    const from = el.getBoundingClientRect();
    const to = target.getBoundingClientRect();

    const fromX = from.left + from.width / 2;
    const fromY = from.top + from.height / 2;
    const toX = to.left + to.width / 2;
    const toY = to.top + to.height / 2;

    const dx = toX - fromX;
    const dy = toY - fromY;

    // Gentle sideways curve so the movement reads like a falling star
    const curveX = dx >= 0 ? Math.max(55, dx * 0.25) : Math.min(-55, dx * 0.25);
    const glow = isDark
      ? '0 0 22px rgba(74, 222, 128, 0.9), 0 0 42px rgba(74, 222, 128, 0.45)'
      : '0 0 20px rgba(28, 25, 23, 0.55), 0 0 36px rgba(120, 113, 108, 0.35)';

    // Spawn a tiny glowing star streak following the same arc
    const star = trailRef.current;
    if (star) {
      star.style.opacity = '1';
      star.animate(
        [
          {
            transform: 'translate(-50%, -50%) scale(1)',
            opacity: 0,
          },
          {
            transform: `translate(calc(-50% + ${dx * 0.2 + curveX * 0.7}px), calc(-50% + ${dy * 0.18}px)) scale(1.25)`,
            opacity: 0.95,
            offset: 0.24,
          },
          {
            transform: `translate(calc(-50% + ${dx * 0.6 + curveX}px), calc(-50% + ${dy * 0.55}px)) scale(0.95)`,
            opacity: 0.85,
            offset: 0.58,
          },
          {
            transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.35)`,
            opacity: 0,
          },
        ],
        { duration: 920, easing: 'cubic-bezier(0.32, 0.08, 0.24, 1)', fill: 'forwards' }
      );
    }

    const anim = el.animate(
      [
        {
          transform: 'translateX(-50%) translate(0px, 0px) scale(1) rotate(0deg)',
          borderRadius: '8px',
          opacity: 1,
          boxShadow: isDark
            ? '0 8px 24px rgba(0,0,0,0.45)'
            : '0 8px 24px rgba(28,25,23,0.16)',
        },
        {
          transform: `translateX(-50%) translate(${dx * 0.18 + curveX * 0.7}px, ${dy * 0.16}px) scale(0.62) rotate(-6deg)`,
          borderRadius: '999px',
          opacity: 0.98,
          boxShadow: glow,
          offset: 0.28,
        },
        {
          transform: `translateX(-50%) translate(${dx * 0.58 + curveX}px, ${dy * 0.54}px) scale(0.3) rotate(5deg)`,
          borderRadius: '999px',
          opacity: 0.92,
          boxShadow: glow,
          offset: 0.62,
        },
        {
          transform: `translateX(-50%) translate(${dx}px, ${dy}px) scale(0.08) rotate(12deg)`,
          borderRadius: '999px',
          opacity: 0.2,
          boxShadow: glow,
        },
      ],
      {
        duration: 920,
        easing: 'cubic-bezier(0.32, 0.08, 0.24, 1)',
        fill: 'forwards',
      }
    );

    anim.onfinish = () => {
      triggerDockPop(isDark);
      doneCb();
    };
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      flyToDock(darkRef.current, () => onDismissRef.current());
    }, 7000);
    return () => clearTimeout(timer);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleClose = () => {
    setHidden(true);
    setTimeout(() => onDismissRef.current(), 180);
  };

  const handlePick = (nextDark) => {
    onPreview(nextDark);
    flyToDock(nextDark, () => onSelect(nextDark));
  };

  return (
    <>
      {/* Subtle falling-star glow dot that travels along the arc */}
      <div
        ref={trailRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          top: '36px',
          left: '50%',
          zIndex: 89,
          width: '14px',
          height: '14px',
          borderRadius: '999px',
          pointerEvents: 'none',
          opacity: 0,
          background: dark ? '#4ade80' : '#1c1917',
          boxShadow: dark
            ? '0 0 18px 6px rgba(74,222,128,0.65)'
            : '0 0 16px 5px rgba(28,25,23,0.4)',
        }}
      />

      <div
        ref={barRef}
        role="status"
        aria-label="Choose display theme"
        style={{
          position: 'fixed',
          top: '16px',
          left: '50%',
          transform: `translateX(-50%) translateY(${hidden ? '-16px' : '0'})`,
          opacity: hidden ? 0 : 1,
          transition: 'opacity 180ms ease, transform 180ms ease, background-color 220ms ease, border-color 220ms ease',
          zIndex: 90,
          width: 'min(360px, calc(100vw - 32px))',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '8px 34px 8px 10px',
          borderRadius: '8px',
          background: dark ? '#111113' : '#fdf8f0',
          border: `1.5px solid ${dark ? '#27272a' : '#1c1917'}`,
          boxShadow: dark
            ? '0 8px 24px rgba(0,0,0,0.45)'
            : '0 8px 24px rgba(28,25,23,0.16)',
          willChange: 'transform, opacity',
        }}
      >
        {/* Left: Light button (always light colored) */}
        <button
          type="button"
          onMouseEnter={() => onPreview(false)}
          onFocus={() => onPreview(false)}
          onClick={() => handlePick(false)}
          style={{
            flex: 1,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            padding: '7px 14px',
            borderRadius: '5px',
            border: `1.5px solid ${!dark ? '#1c1917' : '#d6d3d1'}`,
            background: '#fdf8f0',
            color: '#1c1917',
            fontFamily: BLOG_FONT,
            fontSize: '12.5px',
            fontWeight: 600,
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            boxShadow: !dark ? '0 0 0 1px #1c1917' : 'none',
            transition: 'border-color 150ms ease, box-shadow 150ms ease',
          }}
        >
          <Sun size={13} strokeWidth={2.1} />
          Light
        </button>

        {/* Right: Dark button (always dark colored) */}
        <button
          type="button"
          onMouseEnter={() => onPreview(true)}
          onFocus={() => onPreview(true)}
          onClick={() => handlePick(true)}
          style={{
            flex: 1,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            padding: '7px 14px',
            borderRadius: '5px',
            border: `1.5px solid ${dark ? '#4ade80' : '#3f3f46'}`,
            background: '#09090b',
            color: dark ? '#4ade80' : '#f4f4f5',
            fontFamily: BLOG_FONT,
            fontSize: '12.5px',
            fontWeight: 600,
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            boxShadow: dark ? '0 0 0 1px rgba(74,222,128,0.45)' : 'none',
            transition: 'border-color 150ms ease, color 150ms ease, box-shadow 150ms ease',
          }}
        >
          <Moon size={13} strokeWidth={2.1} />
          Dark
        </button>

        {/* Small close X at top-right */}
        <button
          type="button"
          onClick={handleClose}
          aria-label="Dismiss theme prompt"
          style={{
            position: 'absolute',
            top: '50%',
            right: '8px',
            transform: 'translateY(-50%)',
            width: '20px',
            height: '20px',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: 'none',
            background: 'transparent',
            color: dark ? '#71717a' : '#78716c',
            cursor: 'pointer',
            padding: 0,
            borderRadius: '4px',
          }}
        >
          <X size={13} strokeWidth={2.2} />
        </button>
      </div>
    </>
  );
}
