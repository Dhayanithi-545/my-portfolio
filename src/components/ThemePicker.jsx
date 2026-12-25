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
        { transform: 'scale(1.3)', boxShadow: '0 0 0 8px rgba(74,222,128,0)' },
        { transform: 'scale(0.96)', boxShadow: '0 0 0 0px rgba(0,0,0,0)' },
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

    const curveX = dx >= 0 ? Math.max(55, dx * 0.25) : Math.min(-55, dx * 0.25);
    const glow = isDark
      ? '0 0 22px rgba(74, 222, 128, 0.85), 0 0 42px rgba(74, 222, 128, 0.4)'
      : '0 0 18px rgba(28, 25, 23, 0.5), 0 0 34px rgba(120, 113, 108, 0.3)';

    const star = trailRef.current;
    if (star) {
      star.style.opacity = '1';
      star.animate(
        [
          { transform: 'translate(-50%, -50%) scale(1)', opacity: 0 },
          {
            transform: `translate(calc(-50% + ${dx * 0.2 + curveX * 0.7}px), calc(-50% + ${dy * 0.18}px)) scale(1.2)`,
            opacity: 0.92,
            offset: 0.24,
          },
          {
            transform: `translate(calc(-50% + ${dx * 0.6 + curveX}px), calc(-50% + ${dy * 0.55}px)) scale(0.9)`,
            opacity: 0.8,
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
          borderRadius: '999px',
          opacity: 1,
        },
        {
          transform: `translateX(-50%) translate(${dx * 0.18 + curveX * 0.7}px, ${dy * 0.16}px) scale(0.55) rotate(-6deg)`,
          borderRadius: '999px',
          opacity: 0.96,
          boxShadow: glow,
          offset: 0.28,
        },
        {
          transform: `translateX(-50%) translate(${dx * 0.58 + curveX}px, ${dy * 0.54}px) scale(0.28) rotate(5deg)`,
          borderRadius: '999px',
          opacity: 0.9,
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

  // Theme-matched translucent surfaces so the bar blends smoothly into either mode
  const barBg = dark ? 'rgba(15, 15, 17, 0.78)' : 'rgba(253, 248, 240, 0.84)';
  const barBorder = dark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(28, 25, 23, 0.13)';
  const barShadow = dark
    ? '0 8px 28px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.05)'
    : '0 8px 28px rgba(28, 25, 23, 0.1), inset 0 1px 0 rgba(255, 255, 255, 0.6)';

  const activeBtnBg = dark ? 'rgba(74, 222, 128, 0.15)' : 'rgba(28, 25, 23, 0.9)';
  const activeBtnColor = dark ? '#4ade80' : '#fdf8f0';
  const activeBtnBorder = dark ? 'rgba(74, 222, 128, 0.3)' : 'rgba(28, 25, 23, 0.9)';

  const inactiveColor = dark ? '#a1a1aa' : '#57534e';

  const btnBase = (isActive) => ({
    flex: 1,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    height: '28px',
    padding: '0 14px',
    borderRadius: '999px',
    border: `1px solid ${isActive ? activeBtnBorder : 'transparent'}`,
    background: isActive ? activeBtnBg : 'transparent',
    color: isActive ? activeBtnColor : inactiveColor,
    fontFamily: BLOG_FONT,
    fontSize: '12px',
    fontWeight: isActive ? 600 : 500,
    letterSpacing: '0.01em',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition: 'background-color 220ms ease, color 220ms ease, border-color 220ms ease',
  });

  return (
    <>
      <div
        ref={trailRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          top: '30px',
          left: '50%',
          zIndex: 89,
          width: '12px',
          height: '12px',
          borderRadius: '999px',
          pointerEvents: 'none',
          opacity: 0,
          background: dark ? '#4ade80' : '#1c1917',
          boxShadow: dark
            ? '0 0 18px 6px rgba(74,222,128,0.65)'
            : '0 0 16px 5px rgba(28,25,23,0.35)',
        }}
      />

      <div
        ref={barRef}
        role="status"
        aria-label="Choose display theme"
        style={{
          position: 'fixed',
          top: '14px',
          left: '50%',
          transform: `translateX(-50%) translateY(${hidden ? '-14px' : '0'})`,
          opacity: hidden ? 0 : 1,
          transition:
            'opacity 220ms ease, transform 240ms cubic-bezier(0.22, 1, 0.36, 1), background-color 260ms ease, border-color 260ms ease, box-shadow 260ms ease',
          zIndex: 90,
          width: 'min(410px, calc(100vw - 28px))',
          display: 'flex',
          alignItems: 'center',
          gap: '4px',
          padding: '4px 30px 4px 5px',
          borderRadius: '999px',
          background: barBg,
          backdropFilter: 'blur(14px)',
          WebkitBackdropFilter: 'blur(14px)',
          border: `1px solid ${barBorder}`,
          boxShadow: barShadow,
          willChange: 'transform, opacity',
        }}
      >
        <button
          type="button"
          onMouseEnter={() => onPreview(false)}
          onFocus={() => onPreview(false)}
          onClick={() => handlePick(false)}
          style={btnBase(!dark)}
        >
          <Sun size={12.5} strokeWidth={2} />
          Light
        </button>

        <button
          type="button"
          onMouseEnter={() => onPreview(true)}
          onFocus={() => onPreview(true)}
          onClick={() => handlePick(true)}
          style={btnBase(dark)}
        >
          <Moon size={12.5} strokeWidth={2} />
          Dark
        </button>

        <button
          type="button"
          onClick={handleClose}
          aria-label="Dismiss theme prompt"
          style={{
            position: 'absolute',
            top: '50%',
            right: '7px',
            transform: 'translateY(-50%)',
            width: '18px',
            height: '18px',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: 'none',
            background: 'transparent',
            color: dark ? '#71717a' : '#78716c',
            cursor: 'pointer',
            padding: 0,
            borderRadius: '999px',
          }}
        >
          <X size={11.5} strokeWidth={2.2} />
        </button>
      </div>
    </>
  );
}
