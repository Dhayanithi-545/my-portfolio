import React, { useEffect, useRef, useState } from 'react';
import { Snowflake, RotateCcw } from 'lucide-react';
import { getColors } from './SharedUI';

const BLOG_BODY = "'Inter', system-ui, -apple-system, sans-serif";
const BLOG_HEAD = "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif";

const DEFAULT_SNOW_SETTINGS = {
  enabled: true,
  amount: 24,
  speed: 1,
  size: 1,
};

function amountLabel(n) {
  if (n <= 14) return 'Soft';
  if (n <= 30) return 'Light';
  if (n <= 46) return 'Cozy';
  return 'Flurry';
}

export default function SnowControls({ dark, settings, onChange, onReset }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const c = getColors(dark);

  const isModified =
    settings.enabled !== DEFAULT_SNOW_SETTINGS.enabled ||
    settings.amount !== DEFAULT_SNOW_SETTINGS.amount ||
    settings.speed !== DEFAULT_SNOW_SETTINGS.speed ||
    settings.size !== DEFAULT_SNOW_SETTINGS.size;

  // Close on outside click or Escape key
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const activeColor = dark ? '#4ade80' : '#1c1917';
  const trackBg = dark ? 'rgba(63, 63, 70, 0.85)' : 'rgba(214, 211, 209, 0.95)';

  const sliderPercent = (val, min, max) => ((val - min) / (max - min)) * 100;

  return (
    <div ref={wrapRef} style={{ position: 'relative' }}>
      {/* Crisp Snowflake Icon trigger */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Snowfall settings"
        aria-expanded={open}
        title="Snowfall settings"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '28px',
          height: '28px',
          borderRadius: '999px',
          border: open
            ? `1px solid ${activeColor}`
            : `1px solid ${dark ? 'rgba(63,63,70,0.6)' : 'rgba(214,211,209,0.9)'}`,
          background: open
            ? dark
              ? 'rgba(74,222,128,0.14)'
              : 'rgba(28,25,23,0.08)'
            : 'transparent',
          color: settings.enabled ? activeColor : c.muted,
          cursor: 'pointer',
          padding: 0,
          transition: 'background 150ms ease, border-color 150ms ease, color 150ms ease, transform 150ms ease',
        }}
      >
        <Snowflake size={14} strokeWidth={2} />
      </button>

      {/* Soft-edged compact floating window */}
      {open && (
        <div
          role="dialog"
          aria-label="Snowfall settings"
          style={{
            position: 'absolute',
            top: 'calc(100% + 10px)',
            right: 0,
            width: '252px',
            maxWidth: 'calc(100vw - 32px)',
            padding: '16px',
            borderRadius: '14px',
            background: dark ? 'rgba(17, 17, 19, 0.92)' : 'rgba(253, 248, 240, 0.94)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            border: `1px solid ${dark ? 'rgba(63, 63, 70, 0.7)' : 'rgba(28, 25, 23, 0.14)'}`,
            boxShadow: dark
              ? '0 14px 36px rgba(0, 0, 0, 0.5)'
              : '0 14px 36px rgba(28, 25, 23, 0.14)',
            zIndex: 40,
            fontFamily: BLOG_BODY,
          }}
        >
          {/* Header + On/Off toggle */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '14px',
            }}
          >
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontFamily: BLOG_HEAD,
                fontSize: '13px',
                fontWeight: 700,
                color: c.heading,
              }}
            >
              <Snowflake size={13} color={settings.enabled ? activeColor : c.muted} />
              Snowfall
            </span>

            <button
              type="button"
              role="switch"
              aria-checked={settings.enabled}
              aria-label="Toggle snowfall"
              onClick={() => onChange({ enabled: !settings.enabled })}
              style={{
                position: 'relative',
                width: '36px',
                height: '20px',
                borderRadius: '999px',
                border: 'none',
                padding: '2px',
                cursor: 'pointer',
                background: settings.enabled ? activeColor : trackBg,
                transition: 'background 180ms ease',
              }}
            >
              <span
                style={{
                  display: 'block',
                  width: '16px',
                  height: '16px',
                  borderRadius: '999px',
                  background: settings.enabled && dark ? '#052e16' : '#ffffff',
                  transform: `translateX(${settings.enabled ? '16px' : '0px'})`,
                  transition: 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.22)',
                }}
              />
            </button>
          </div>

          {/* Draggable line sliders */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              opacity: settings.enabled ? 1 : 0.42,
              transition: 'opacity 180ms ease',
            }}
          >
            {/* Amount */}
            <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px' }}>
                <span style={{ color: c.body2, fontWeight: 500 }}>Amount</span>
                <span style={{ color: c.muted }}>
                  {amountLabel(settings.amount)} ({settings.amount})
                </span>
              </div>
              <input
                type="range"
                min={6}
                max={60}
                step={2}
                disabled={!settings.enabled}
                value={settings.amount}
                onChange={(e) => onChange({ amount: Number(e.target.value) })}
                className="snow-slider"
                style={{
                  background: `linear-gradient(to right, ${activeColor} ${sliderPercent(settings.amount, 6, 60)}%, ${trackBg} ${sliderPercent(settings.amount, 6, 60)}%)`,
                }}
              />
            </label>

            {/* Speed */}
            <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px' }}>
                <span style={{ color: c.body2, fontWeight: 500 }}>Speed</span>
                <span style={{ color: c.muted }}>{settings.speed.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={2}
                step={0.1}
                disabled={!settings.enabled}
                value={settings.speed}
                onChange={(e) => onChange({ speed: Number(e.target.value) })}
                className="snow-slider"
                style={{
                  background: `linear-gradient(to right, ${activeColor} ${sliderPercent(settings.speed, 0.5, 2)}%, ${trackBg} ${sliderPercent(settings.speed, 0.5, 2)}%)`,
                }}
              />
            </label>

            {/* Size */}
            <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px' }}>
                <span style={{ color: c.body2, fontWeight: 500 }}>Size</span>
                <span style={{ color: c.muted }}>{settings.size.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min={0.7}
                max={1.5}
                step={0.1}
                disabled={!settings.enabled}
                value={settings.size}
                onChange={(e) => onChange({ size: Number(e.target.value) })}
                className="snow-slider"
                style={{
                  background: `linear-gradient(to right, ${activeColor} ${sliderPercent(settings.size, 0.7, 1.5)}%, ${trackBg} ${sliderPercent(settings.size, 0.7, 1.5)}%)`,
                }}
              />
            </label>
          </div>

          {/* Quiet Reset link */}
          {isModified && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '12px' }}>
              <button
                type="button"
                onClick={onReset}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  background: 'transparent',
                  border: 'none',
                  padding: 0,
                  color: c.muted,
                  fontSize: '11px',
                  cursor: 'pointer',
                }}
              >
                <RotateCcw size={11} />
                Reset
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
