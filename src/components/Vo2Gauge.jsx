import React from 'react';

/**
 * Compact circular SVG arc gauge showing % of VO2max at a glance.
 */
export default function Vo2Gauge({ pct, darkMode }) {
  const clamped = Math.max(0, Math.min(115, pct));
  const norm = Math.min(1, clamped / 100);
  const r = 19;
  const c = 2 * Math.PI * r;
  const dashOffset = c * (1 - norm);

  const stroke =
    clamped > 95 ? '#f43f5e' : clamped > 75 ? '#f59e0b' : '#10b981';

  return (
    <div className="relative w-12 h-12 shrink-0 flex items-center justify-center">
      <svg viewBox="0 0 48 48" className="w-12 h-12 -rotate-90" aria-hidden="true">
        <circle
          cx="24"
          cy="24"
          r={r}
          fill="none"
          stroke={darkMode ? 'rgba(148,163,184,0.18)' : 'rgba(15,23,42,0.09)'}
          strokeWidth="5"
        />
        <circle
          cx="24"
          cy="24"
          r={r}
          fill="none"
          stroke={stroke}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={dashOffset}
          style={{ transition: 'stroke-dashoffset 0.35s ease, stroke 0.25s ease' }}
        />
      </svg>
      <span
        className="metric-num absolute text-[11px] font-extrabold"
        style={{ color: stroke }}
      >
        {Math.round(pct)}%
      </span>
    </div>
  );
}
