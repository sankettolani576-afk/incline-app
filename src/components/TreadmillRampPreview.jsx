import React from 'react';
import { Lock, AlertTriangle } from 'lucide-react';

/**
 * Live tilting SVG treadmill ramp showing true atan(incline%) angle,
 * animated belt speed, and visual warning when grade exceeds clinicalCap.
 */
export default function TreadmillRampPreview({
  inclinePct,
  angleDeg,
  speedKmh,
  maxCap,
  noTreadmill,
  darkMode,
  unitSystem
}) {
  const isBlocked = noTreadmill || inclinePct > maxCap;
  const clampedAngle = Math.min(16, Math.max(0, angleDeg));
  const beltDurSec = Math.max(0.45, 2.8 - speedKmh * 0.35);

  const risePerKm = Math.round(1000 * Math.sin((angleDeg * Math.PI) / 180));
  const displayRise =
    unitSystem === 'imperial'
      ? `${Math.round(risePerKm * 3.28084)} ft/km`
      : `${risePerKm} m/km`;
  const displaySpeed =
    unitSystem === 'imperial'
      ? `${(speedKmh * 0.621371).toFixed(1)} mph`
      : `${speedKmh.toFixed(1)} km/h`;

  const accent = isBlocked ? '#f43f5e' : inclinePct >= 15 ? '#f59e0b' : '#4f46e5';

  return (
    <div
      className={`rounded-xl p-3 border transition-colors ${
        isBlocked
          ? 'bg-rose-500/10 border-rose-500/40'
          : darkMode
          ? 'bg-slate-800/60 border-slate-700/70'
          : 'bg-slate-50 border-slate-200/80'
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-1">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold">
          {isBlocked ? (
            <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
          ) : (
            <Lock className="w-3.5 h-3.5 text-emerald-500" />
          )}
          <span className={isBlocked ? 'text-rose-600 dark:text-rose-400' : darkMode ? 'text-slate-200' : 'text-slate-700'}>
            {noTreadmill
              ? 'Treadmill Locked'
              : inclinePct > maxCap
              ? `Exceeds Safe Cap (≤${maxCap}%)`
              : `Ramp Angle Preview • ${displaySpeed}`}
          </span>
        </div>
        <span className="text-[11px] font-bold" style={{ color: accent }}>
          {inclinePct.toFixed(1)}% ({angleDeg.toFixed(1)}°)
        </span>
      </div>

      <svg
        viewBox="0 0 280 96"
        className="w-full h-24 select-none overflow-visible"
        role="img"
        aria-label={`Treadmill deck tilted at ${inclinePct.toFixed(1)} percent (${angleDeg.toFixed(1)} degrees)`}
      >
        {/* Floor baseline */}
        <line
          x1="18"
          y1="82"
          x2="262"
          y2="82"
          stroke={darkMode ? '#334155' : '#cbd5e1'}
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Reference angle arc */}
        {inclinePct > 0.3 && (
          <path
            d={`M 88 82 A 48 48 0 0 0 ${40 + Math.cos((clampedAngle * Math.PI) / 180) * 48} ${
              82 - Math.sin((clampedAngle * Math.PI) / 180) * 48
            }`}
            fill="none"
            stroke={accent}
            strokeWidth="1.5"
            strokeDasharray="3 2"
            opacity="0.7"
          />
        )}

        {/* Pivoting Treadmill Deck anchored at rear-left (40, 80) */}
        <g transform={`translate(40, 80) rotate(${-clampedAngle})`}>
          {/* Rear support wheel */}
          <circle cx="8" cy="-1" r="4" fill={darkMode ? '#475569' : '#64748b'} />
          {/* Deck chassis */}
          <rect
            x="0"
            y="-12"
            width="190"
            height="12"
            rx="6"
            fill={darkMode ? '#1e293b' : '#e2e8f0'}
            stroke={accent}
            strokeWidth="2"
          />
          {/* Animated belt surface */}
          <line
            x1="10"
            y1="-11"
            x2="180"
            y2="-11"
            stroke={accent}
            strokeWidth="2.5"
            strokeDasharray="6 6"
            strokeLinecap="round"
            className={speedKmh > 0 && !noTreadmill ? 'animate-belt' : ''}
            style={{ animationDuration: `${beltDurSec}s` }}
          />
          {/* Front upright console */}
          <path
            d="M 164 -10 L 176 -56 L 194 -60"
            fill="none"
            stroke={darkMode ? '#64748b' : '#475569'}
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Console display pod */}
          <rect
            x="170"
            y="-67"
            width="28"
            height="12"
            rx="3"
            fill={accent}
            opacity="0.9"
          />
          {/* Side handrail */}
          <path
            d="M 171 -38 L 122 -36"
            fill="none"
            stroke={darkMode ? '#94a3b8' : '#64748b'}
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>

        {/* Elevation rise callout on right */}
        <g>
          <line
            x1="242"
            y1="82"
            x2="242"
            y2={Math.max(26, 80 - Math.sin((clampedAngle * Math.PI) / 180) * 180)}
            stroke={accent}
            strokeWidth="1.5"
            strokeDasharray="2 2"
            opacity="0.65"
          />
          <text
            x="248"
            y={Math.max(38, 76 - Math.sin((clampedAngle * Math.PI) / 180) * 90)}
            fontSize="10"
            fontWeight="700"
            fill={darkMode ? '#e2e8f0' : '#334155'}
          >
            ↑ {displayRise}
          </text>
        </g>

        {/* Pivot label */}
        <text
          x="22"
          y="94"
          fontSize="9.5"
          fontWeight="600"
          fill={darkMode ? '#94a3b8' : '#64748b'}
        >
          0% Flat Reference
        </text>
      </svg>
    </div>
  );
}
