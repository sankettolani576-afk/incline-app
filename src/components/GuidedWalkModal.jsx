import React, { useState, useEffect } from 'react';
import {
  X,
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  Wind,
  CheckCircle2,
  Flame,
  Mountain,
  ShieldCheck,
  AlertTriangle
} from 'lucide-react';

function formatClock(totalSeconds) {
  const s = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Gym-side Guided Walk Timer modal:
 * Phase 1: 5-min progressive warm-up
 * Phase 2: Main incline climb (simulator settings, clamped safely if needed)
 * Phase 3: Mandatory 5-min 0% flat active cool-down (prevents histamine venous pooling)
 */
export default function GuidedWalkModal({
  open,
  onClose,
  inclinePct,
  speedKmh,
  durationMin,
  bio,
  onBetaBlocker,
  maxCap,
  noTreadmill,
  darkMode,
  unitSystem,
  onLogWorkout
}) {
  const safeIncline = noTreadmill ? 0 : Math.min(inclinePct, maxCap);
  const wasCapped = !noTreadmill && inclinePct > maxCap;

  const phases = [
    {
      id: 'warmup',
      name: 'Warm-Up',
      durationSec: 5 * 60,
      incline: Math.min(2, safeIncline),
      speed: Math.max(2.5, Number((speedKmh * 0.72).toFixed(1))),
      color: 'sky',
      cue: 'Gradual ramp: wake up calves, ankles & airways. Keep shoulders relaxed and gaze straight ahead.'
    },
    {
      id: 'climb',
      name: 'Main Climb',
      durationSec: Math.max(60, Math.round(durationMin * 60)),
      incline: safeIncline,
      speed: speedKmh,
      color: 'indigo',
      cue: onBetaBlocker
        ? 'Hands OFF rails. Beta-blocker mode: pace by Borg RPE 11–14 & Talk Test, not heart rate.'
        : 'Hands OFF rails for full calorie burn (+32%). Keep floor fan ≥10–17 km/h on your torso.'
    },
    {
      id: 'cooldown',
      name: 'Mandatory 0% Cool-Down',
      durationSec: 5 * 60,
      incline: 0,
      speed: Math.max(2.2, Math.min(3.2, Number((speedKmh * 0.6).toFixed(1)))),
      color: 'emerald',
      cue: 'Drop belt to 0% flat! Prevents post-walk histamine venous pooling & dizziness. Pause 5–10s on rails after stopping.'
    }
  ];

  const [phaseIdx, setPhaseIdx] = useState(0);
  const [elapsedInPhase, setElapsedInPhase] = useState(0);
  const [running, setRunning] = useState(false);
  const [logged, setLogged] = useState(false);
  const [completed, setCompleted] = useState(false);

  // Reset cleanly each time modal opens
  useEffect(() => {
    if (open) {
      setPhaseIdx(0);
      setElapsedInPhase(0);
      setRunning(false);
      setLogged(false);
      setCompleted(false);
    }
  }, [open]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  // Timer tick
  useEffect(() => {
    if (!open || !running || completed) return;
    const id = window.setInterval(() => {
      setElapsedInPhase((prev) => {
        const curDur = phases[phaseIdx].durationSec;
        if (prev + 1 >= curDur) {
          if (phaseIdx < phases.length - 1) {
            setPhaseIdx((p) => p + 1);
            return 0;
          }
          setRunning(false);
          setCompleted(true);
          return curDur;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  });

  if (!open) return null;

  const activePhase = phases[phaseIdx];
  const remainingSec = Math.max(0, activePhase.durationSec - elapsedInPhase);
  const phasePct = Math.min(100, (elapsedInPhase / activePhase.durationSec) * 100);

  const totalSec = phases.reduce((acc, p) => acc + p.durationSec, 0);
  const totalElapsedSec =
    phases.slice(0, phaseIdx).reduce((acc, p) => acc + p.durationSec, 0) + elapsedInPhase;
  const overallPct = Math.min(100, (totalElapsedSec / totalSec) * 100);

  // Estimate accrued kcal & vertical climb live
  const climbSecCompleted =
    phaseIdx === 0 ? 0 : phaseIdx === 1 ? elapsedInPhase : phases[1].durationSec;
  const warmupSecCompleted = phaseIdx === 0 ? elapsedInPhase : phases[0].durationSec;
  const cooldownSecCompleted = phaseIdx === 2 ? elapsedInPhase : 0;

  const estKcalSoFar =
    ((warmupSecCompleted + cooldownSecCompleted) / 60) * Math.max(2.5, bio.kcalPerMin * 0.45) +
    (climbSecCompleted / 60) * bio.kcalPerMin;
  const climbDistKm = (climbSecCompleted / 3600) * speedKmh;
  const riseMSoFar = bio.verticalRisePerKm * climbDistKm;

  const displayRise =
    unitSystem === 'imperial'
      ? `${Math.round(riseMSoFar * 3.28084)} ft`
      : `${Math.round(riseMSoFar)} m`;
  const displaySpeed =
    unitSystem === 'imperial'
      ? `${(activePhase.speed * 0.621371).toFixed(1)} mph`
      : `${activePhase.speed.toFixed(1)} km/h`;

  const handleLog = () => {
    const mins = Math.max(1, Math.round(climbSecCompleted / 60 || durationMin));
    const estKcal = Math.max(
      1,
      Math.round(estKcalSoFar > 5 ? estKcalSoFar : bio.kcalPerMin * mins)
    );
    const riseM = Math.round(
      riseMSoFar > 1 ? riseMSoFar : bio.verticalRisePerKm * ((speedKmh * mins) / 60)
    );
    onLogWorkout({
      incline: safeIncline,
      speed: speedKmh,
      durationMin: mins,
      kcal: estKcal,
      verticalM: riseM,
      source: 'Guided Timer'
    });
    setLogged(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="guided-walk-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-lg rounded-2xl p-5 sm:p-6 space-y-5 shadow-2xl max-h-[92vh] overflow-y-auto ${
          darkMode
            ? 'bg-slate-900 border border-slate-700 text-slate-100'
            : 'bg-white border border-slate-200 text-slate-900'
        }`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
                Gym-Side Timer
              </span>
              {bio.internalHeatW >= 450 && (
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center gap-1">
                  <Wind className="w-3 h-3" /> Fan On!
                </span>
              )}
            </div>
            <h2 id="guided-walk-title" className="text-lg font-bold mt-1">
              Guided Incline Walk Session
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close Guided Walk Timer"
            className={`p-2 rounded-xl cursor-pointer transition ${
              darkMode ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-100 text-slate-600'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {wasCapped && (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Main Climb automatically capped from <strong>{inclinePct}%</strong> to your safe clinical ceiling of <strong>{safeIncline}%</strong>.
            </span>
          </div>
        )}

        {/* Phase Steps */}
        <div className="grid grid-cols-3 gap-2">
          {phases.map((p, idx) => {
            const isCurrent = idx === phaseIdx && !completed;
            const isDone = idx < phaseIdx || completed;
            return (
              <div
                key={p.id}
                className={`p-2.5 rounded-xl border text-center transition ${
                  isCurrent
                    ? 'bg-indigo-600/15 border-indigo-500 text-indigo-700 dark:text-indigo-300'
                    : isDone
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                    : darkMode
                    ? 'bg-slate-800/50 border-slate-800 text-slate-400'
                    : 'bg-slate-50 border-slate-200 text-slate-500'
                }`}
              >
                <p className="text-[10px] font-bold uppercase tracking-wide">
                  {isDone ? '✓ ' : `${idx + 1}. `}
                  {p.id === 'cooldown' ? '0% Cool' : p.name}
                </p>
                <p className="text-[11px] font-semibold mt-0.5">
                  {Math.round(p.durationSec / 60)} min
                </p>
              </div>
            );
          })}
        </div>

        {/* Main Countdown Display */}
        <div
          className={`rounded-2xl p-6 text-center space-y-3 border ${
            completed
              ? 'bg-emerald-500/10 border-emerald-500/40'
              : activePhase.id === 'cooldown'
              ? 'bg-emerald-500/10 border-emerald-500/30'
              : activePhase.id === 'warmup'
              ? 'bg-sky-500/10 border-sky-500/30'
              : 'bg-indigo-500/10 border-indigo-500/30'
          }`}
        >
          {completed ? (
            <>
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
              <p className="text-xl font-extrabold text-emerald-700 dark:text-emerald-300">
                Session Complete!
              </p>
              <p className="text-xs opacity-85">
                Pause 5–10 seconds with hands lightly on the rails before stepping off the stopped belt.
              </p>
            </>
          ) : (
            <>
              <p className="text-xs font-bold uppercase tracking-wider opacity-80">
                Phase {phaseIdx + 1} of 3 • {activePhase.name}
              </p>
              <p className="text-5xl font-black tracking-tight tabular-nums">
                {formatClock(remainingSec)}
              </p>
              <div className="flex items-center justify-center gap-4 text-xs font-bold">
                <span>Incline: {activePhase.incline.toFixed(1)}%</span>
                <span>•</span>
                <span>Speed: {displaySpeed}</span>
              </div>
              <div
                className={`w-full h-2.5 rounded-full overflow-hidden ${
                  darkMode ? 'bg-slate-800' : 'bg-white/70'
                }`}
              >
                <div
                  className={`h-full transition-all duration-500 ${
                    activePhase.id === 'cooldown'
                      ? 'bg-emerald-500'
                      : activePhase.id === 'warmup'
                      ? 'bg-sky-500'
                      : 'bg-indigo-600'
                  }`}
                  style={{ width: `${phasePct}%` }}
                />
              </div>
              <p className="text-[11px] leading-relaxed opacity-90 pt-1">
                {activePhase.cue}
              </p>
            </>
          )}
        </div>

        {/* Live Accrued Metrics */}
        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className={`p-3 rounded-xl border ${darkMode ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
            <Flame className="w-4 h-4 text-orange-500 mx-auto mb-0.5" />
            <p className="text-sm font-extrabold tabular-nums">{Math.round(estKcalSoFar)} kcal</p>
            <p className="text-[10px] opacity-70">Est. Burn</p>
          </div>
          <div className={`p-3 rounded-xl border ${darkMode ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
            <Mountain className="w-4 h-4 text-emerald-500 mx-auto mb-0.5" />
            <p className="text-sm font-extrabold tabular-nums">↑ {displayRise}</p>
            <p className="text-[10px] opacity-70">Climb</p>
          </div>
          <div className={`p-3 rounded-xl border ${darkMode ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
            <ShieldCheck className="w-4 h-4 text-indigo-500 mx-auto mb-0.5" />
            <p className="text-sm font-extrabold tabular-nums">{Math.round(overallPct)}%</p>
            <p className="text-[10px] opacity-70">Total Done</p>
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {!completed && (
            <button
              onClick={() => setRunning((r) => !r)}
              className="flex-1 min-w-[140px] flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold transition cursor-pointer"
            >
              {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {running ? 'Pause' : elapsedInPhase > 0 ? 'Resume' : 'Start Timer'}
            </button>
          )}
          {!completed && phaseIdx < phases.length - 1 && (
            <button
              onClick={() => {
                setPhaseIdx((p) => p + 1);
                setElapsedInPhase(0);
              }}
              className={`flex items-center gap-1.5 py-2.5 px-3.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                darkMode
                  ? 'bg-slate-800 border-slate-700 hover:bg-slate-700'
                  : 'bg-slate-100 border-slate-200 hover:bg-slate-200'
              }`}
            >
              <SkipForward className="w-4 h-4" /> Next Phase
            </button>
          )}
          <button
            onClick={() => {
              setPhaseIdx(0);
              setElapsedInPhase(0);
              setRunning(false);
              setCompleted(false);
              setLogged(false);
            }}
            aria-label="Reset Timer"
            className={`flex items-center gap-1.5 py-2.5 px-3.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
              darkMode
                ? 'bg-slate-800 border-slate-700 hover:bg-slate-700'
                : 'bg-slate-100 border-slate-200 hover:bg-slate-200'
            }`}
          >
            <RotateCcw className="w-4 h-4" /> Reset
          </button>
        </div>

        {/* Save Session CTA */}
        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <p className="text-[11px] opacity-75">
            Save this walk to track your cumulative elevation milestones (Burj Khalifa → Mt. Everest).
          </p>
          <button
            disabled={logged}
            onClick={handleLog}
            className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
              logged
                ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 cursor-default'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
            }`}
          >
            {logged ? '✓ Logged!' : 'Log Walk'}
          </button>
        </div>
      </div>
    </div>
  );
}
