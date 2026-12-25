import React from 'react';

// Deterministic pool of 60 flakes so sliders never trigger random jumps.
// Side margins get denser coverage so the center reading column stays calm.
const SIDE_POSITIONS = [
  2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24,
  76, 78, 80, 82, 84, 86, 88, 90, 92, 94, 96, 98,
  3, 7, 11, 15, 19, 23, 77, 81, 85, 89, 93, 97,
  5, 9, 13, 17, 21, 79, 83, 87, 91, 95,
];
const CENTER_POSITIONS = [28, 34, 40, 47, 53, 60, 66, 72, 31, 44, 57, 69, 37, 63];

const FLAKES = Array.from({ length: 60 }, (_, i) => {
  const isCenter = i % 5 === 2 && i < 55;
  const pool = isCenter ? CENTER_POSITIONS : SIDE_POSITIONS;
  const left = pool[(i * 7 + 3) % pool.length];
  const baseSize = isCenter ? 2 + (i % 2) * 0.6 : 2.2 + (i % 4) * 0.85;
  const baseDur = 13 + ((i * 5) % 12);
  const delay = -((i * 3.7) % baseDur);
  const drift = ((i % 2 === 0 ? 1 : -1) * (10 + ((i * 7) % 16)));
  const opacity = isCenter ? 0.16 + (i % 3) * 0.04 : 0.34 + (i % 4) * 0.08;
  return { left, baseSize, baseDur, delay, drift, opacity };
});

const SNOW_CSS = `
@keyframes snowfall-drift {
  0% {
    transform: translate3d(0, -12vh, 0);
    opacity: 0;
  }
  10% {
    opacity: var(--flake-opacity);
  }
  50% {
    transform: translate3d(var(--flake-drift), 48vh, 0);
  }
  88% {
    opacity: var(--flake-opacity);
  }
  100% {
    transform: translate3d(calc(var(--flake-drift) * -0.4), 108vh, 0);
    opacity: 0;
  }
}

.snow-flake {
  position: absolute;
  top: 0;
  border-radius: 999px;
  animation-name: snowfall-drift;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
  will-change: transform, opacity;
}

@media (prefers-reduced-motion: reduce) {
  .snowfall-layer {
    display: none;
  }
}
`;

export default function Snowfall({
  dark,
  enabled = true,
  amount = 24,
  speed = 1,
  size = 1,
}) {
  const count = enabled ? Math.max(0, Math.min(FLAKES.length, Math.round(amount))) : 0;
  const safeSpeed = Math.max(0.4, Math.min(2.2, speed));
  const safeSize = Math.max(0.6, Math.min(1.6, size));

  return (
    <>
      <style>{SNOW_CSS}</style>
      <div
        className="snowfall-layer"
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 1,
          overflow: 'hidden',
          pointerEvents: 'none',
          opacity: enabled ? 1 : 0,
          transition: 'opacity 320ms ease',
        }}
      >
        {FLAKES.slice(0, count).map((f, i) => {
          const px = f.baseSize * safeSize;
          const dur = f.baseDur / safeSpeed;
          return (
            <span
              key={i}
              className="snow-flake"
              style={{
                left: `${f.left}%`,
                width: `${px.toFixed(2)}px`,
                height: `${px.toFixed(2)}px`,
                background: dark
                  ? 'rgba(244, 244, 245, 0.9)'
                  : 'rgba(148, 163, 184, 0.85)',
                boxShadow: dark
                  ? '0 0 6px rgba(255, 255, 255, 0.35)'
                  : '0 0 4px rgba(255, 255, 255, 0.9)',
                animationDuration: `${dur.toFixed(2)}s`,
                animationDelay: `${f.delay.toFixed(2)}s`,
                '--flake-drift': `${f.drift}px`,
                '--flake-opacity': f.opacity,
              }}
            />
          );
        })}
      </div>
    </>
  );
}
