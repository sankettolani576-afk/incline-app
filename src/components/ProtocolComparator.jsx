import React from 'react';
import { Scale } from 'lucide-react';

/**
 * Dynamic side-by-side protocol comparison strip computed for the user's exact body weight & duration.
 * Compares: Current Sim vs. Flat Walk (0%) vs. 12-3-30 vs. Level Jogging (matched calorie burn).
 */
export default function ProtocolComparator({
  inclinePct,
  speedKmh,
  durationMin,
  weightKg,
  calcBioenergetics,
  fmtSpeed,
  fmtRise,
  darkMode,
  cardCls,
  mutedText
}) {
  const cur = calcBioenergetics(inclinePct, speedKmh, weightKg, false);
  const flat = calcBioenergetics(0, speedKmh, weightKg, false);
  const p1230 = calcBioenergetics(12, 4.8, weightKg, false);

  const curKcal = Math.round(cur.kcalPerMin * durationMin);
  const flatKcal = Math.round(flat.kcalPerMin * durationMin);
  const p1230Kcal = Math.round(p1230.kcalPerMin * 30);

  const curRise = cur.verticalRisePerKm * ((speedKmh * durationMin) / 60);
  const p1230Rise = p1230.verticalRisePerKm * ((4.8 * 30) / 60);

  const multVsFlat = flat.kcalPerMin > 0 ? (cur.kcalPerMin / flat.kcalPerMin).toFixed(1) : '1.0';
  const jogMinutesMatched = cur.kcalPerMin > 0 ? Math.round(curKcal / Math.max(8, (weightKg * 9.5) / 60)) : 0;

  const rows = [
    {
      name: 'Your Current Setting',
      sub: `${inclinePct.toFixed(1)}% @ ${fmtSpeed(speedKmh)} × ${durationMin.toFixed(0)}m`,
      kcal: curKcal,
      mets: cur.acsmMETs.toFixed(1),
      rise: `↑${fmtRise(curRise)}`,
      impact: inclinePct >= 5 ? 'Low (no flight)' : 'Very Low',
      highlight: true,
      badge: `${multVsFlat}× flat burn`
    },
    {
      name: 'Flat Walk (Same Speed)',
      sub: `0% @ ${fmtSpeed(speedKmh)} × ${durationMin.toFixed(0)}m`,
      kcal: flatKcal,
      mets: flat.acsmMETs.toFixed(1),
      rise: '—',
      impact: 'Very Low',
      badge: 'Baseline'
    },
    {
      name: '12-3-30 Benchmark',
      sub: `12% @ ${fmtSpeed(4.8)} × 30m`,
      kcal: p1230Kcal,
      mets: p1230.acsmMETs.toFixed(1),
      rise: `↑${fmtRise(p1230Rise)}`,
      impact: 'Low (no flight)',
      badge: 'Popular'
    },
    {
      name: 'Level Jogging (Matched)',
      sub: `~9.5 MET jog × ${jogMinutesMatched}m`,
      kcal: curKcal,
      mets: '9.5',
      rise: '—',
      impact: 'High (2.5–3× BW)',
      warn: true,
      badge: '+53–59% shock'
    }
  ];

  return (
    <section className={`rounded-2xl p-5 space-y-3.5 ${cardCls}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Scale className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <h4 className="font-bold text-sm">Side-by-Side Protocol Comparator</h4>
        </div>
        <span className={`text-[11px] ${mutedText}`}>Calibrated to your body weight &amp; pace</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {rows.map((r) => (
          <div
            key={r.name}
            className={`p-3.5 rounded-xl border space-y-1.5 transition ${
              r.highlight
                ? darkMode
                  ? 'bg-indigo-500/12 border-indigo-400/40'
                  : 'bg-indigo-50/90 border-indigo-300'
                : r.warn
                ? darkMode
                  ? 'bg-rose-500/8 border-rose-500/25'
                  : 'bg-rose-50/70 border-rose-200'
                : darkMode
                ? 'bg-slate-800/50 border-slate-700/60'
                : 'bg-slate-50 border-slate-200/80'
            }`}
          >
            <div className="flex items-center justify-between gap-1.5">
              <p className="text-[11px] font-bold truncate">{r.name}</p>
              <span
                className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full shrink-0 ${
                  r.highlight
                    ? 'bg-indigo-600 text-white'
                    : r.warn
                    ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                    : darkMode
                    ? 'bg-slate-700 text-slate-300'
                    : 'bg-slate-200/80 text-slate-600'
                }`}
              >
                {r.badge}
              </span>
            </div>
            <p className={`text-[10px] ${mutedText}`}>{r.sub}</p>
            <div className="flex items-baseline justify-between pt-1">
              <span className="metric-num text-lg font-extrabold">{r.kcal} <span className="text-[10px] font-semibold opacity-75">kcal</span></span>
              <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-300">{r.mets} METs</span>
            </div>
            <div className={`flex items-center justify-between text-[10px] pt-1 border-t ${darkMode ? 'border-slate-700/50' : 'border-slate-200/70'}`}>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">{r.rise}</span>
              <span className={r.warn ? 'text-rose-600 dark:text-rose-400 font-semibold' : mutedText}>
                {r.impact}
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
