import React, { useState, useEffect, useRef, useMemo } from 'react';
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
  AlertTriangle,
  Volume2,
  VolumeX,
  Sun,
  Minus,
  Plus,
  Mic,
  MicOff
} from 'lucide-react';
import TreadmillRampPreview from './TreadmillRampPreview';

function formatClock(totalSeconds) {
  const s = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function speakCoach(text) {
  try {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.98;
    u.pitch = 1.0;
    u.volume = 0.95;
    window.speechSynthesis.speak(u);
  } catch {
    // Speech synthesis unavailable or blocked
  }
}

function stopCoachSpeech() {
  try {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}

function playChime(kind = 'phase') {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = kind === 'done' ? [523.25, 659.25, 783.99] : [440, 587.33];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.18);
      gain.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + idx * 0.18 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.18 + 0.36);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.18);
      osc.stop(ctx.currentTime + idx * 0.18 + 0.38);
    });
  } catch {
    // Audio playback blocked or unavailable
  }
}

/**
 * Gym-side Guided Walk Timer modal:
 * - Steady Climb (Warm-Up -> Main Climb -> Mandatory 0% Cool-Down)
 * - Hill Intervals (Warm-Up -> 4x3 min Climb / 1 min Flat Recovery -> Cool-Down)
 * - Screen Wake Lock, Web Audio phase chimes, live tilting ramp, mid-walk +/- nudges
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
  const safeInitialIncline = noTreadmill ? 0 : Math.min(inclinePct, maxCap);
  const wasCapped = !noTreadmill && inclinePct > maxCap;

  const [mode, setMode] = useState('steady'); // 'steady' | 'intervals'
  const [liveIncline, setLiveIncline] = useState(safeInitialIncline);
  const [liveSpeed, setLiveSpeed] = useState(speedKmh);
  const [soundOn, setSoundOn] = useState(true);
  const [voiceOn, setVoiceOn] = useState(true);
  const [wakeOn, setWakeOn] = useState(false);
  const wakeLockRef = useRef(null);

  const phases = useMemo(() => {
    const warm = {
      id: 'warmup',
      name: 'Warm-Up',
      durationSec: 5 * 60,
      incline: Math.min(2, liveIncline),
      speed: Math.max(2.5, Number((liveSpeed * 0.72).toFixed(1))),
      kind: 'warmup',
      cue: 'Gradual ramp: wake up calves, ankles & airways. Keep shoulders relaxed and gaze straight ahead.'
    };
    const cool = {
      id: 'cooldown',
      name: 'Mandatory 0% Cool-Down',
      durationSec: 5 * 60,
      incline: 0,
      speed: Math.max(2.2, Math.min(3.2, Number((liveSpeed * 0.6).toFixed(1)))),
      kind: 'cooldown',
      cue: 'Drop belt to 0% flat! Prevents post-walk histamine venous pooling & dizziness. Pause 5–10s on rails after stopping.'
    };

    if (mode === 'intervals') {
      const blocks = [];
      for (let i = 1; i <= 4; i++) {
        blocks.push({
          id: `climb-${i}`,
          name: `Climb ${i}/4`,
          durationSec: 3 * 60,
          incline: liveIncline,
          speed: liveSpeed,
          kind: 'climb',
          cue: onBetaBlocker
            ? 'Hands OFF rails. Beta-blocker mode: pace by Borg RPE 12–15 & Talk Test.'
            : 'Hands OFF rails! Drive smoothly through the heels and glutes with floor fan running.'
        });
        if (i < 4) {
          blocks.push({
            id: `rec-${i}`,
            name: `Flat Rec ${i}`,
            durationSec: 60,
            incline: Math.min(1, liveIncline),
            speed: Math.max(2.5, Number((liveSpeed * 0.75).toFixed(1))),
            kind: 'recovery',
            cue: 'Active recovery: slow breathing and shake out calves before the next climb.'
          });
        }
      }
      return [warm, ...blocks, cool];
    }

    return [
      warm,
      {
        id: 'climb',
        name: 'Main Climb',
        durationSec: Math.max(60, Math.round(durationMin * 60)),
        incline: liveIncline,
        speed: liveSpeed,
        kind: 'climb',
        cue: onBetaBlocker
          ? 'Hands OFF rails. Beta-blocker mode: pace by Borg RPE 11–14 & Talk Test, not heart rate.'
          : 'Hands OFF rails for full calorie burn (+32%). Keep floor fan ≥10–17 km/h on your torso.'
      },
      cool
    ];
  }, [mode, liveIncline, liveSpeed, durationMin, onBetaBlocker]);

  const [phaseIdx, setPhaseIdx] = useState(0);
  const [elapsedInPhase, setElapsedInPhase] = useState(0);
  const [running, setRunning] = useState(false);
  const [logged, setLogged] = useState(false);
  const [completed, setCompleted] = useState(false);

  // Sync fresh props when opened
  useEffect(() => {
    if (open) {
      setLiveIncline(safeInitialIncline);
      setLiveSpeed(speedKmh);
      setPhaseIdx(0);
      setElapsedInPhase(0);
      setRunning(false);
      setLogged(false);
      setCompleted(false);
    }
  }, [open, safeInitialIncline, speedKmh]);

  // Reset timeline on mode switch
  const handleModeSwitch = (nextMode) => {
    setMode(nextMode);
    setPhaseIdx(0);
    setElapsedInPhase(0);
    setRunning(false);
    setCompleted(false);
    setLogged(false);
  };

  // Wake Lock management
  useEffect(() => {
    let active = true;
    const release = async () => {
      if (wakeLockRef.current) {
        try {
          await wakeLockRef.current.release();
        } catch {
          // ignore
        }
        wakeLockRef.current = null;
      }
    };

    if (open && wakeOn && running && 'wakeLock' in navigator) {
      navigator.wakeLock
        .request('screen')
        .then((lock) => {
          if (active) wakeLockRef.current = lock;
          else lock.release().catch(() => {});
        })
        .catch(() => setWakeOn(false));
    } else {
      release();
    }

    return () => {
      active = false;
      release();
    };
  }, [open, wakeOn, running]);

  // Escape to close
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  // Stop speech when modal closes
  useEffect(() => {
    if (!open) stopCoachSpeech();
    return () => stopCoachSpeech();
  }, [open]);

  // Timer tick
  useEffect(() => {
    if (!open || !running || completed) return;
    const id = window.setInterval(() => {
      setElapsedInPhase((prev) => {
        const curPhase = phases[phaseIdx];
        const curDur = curPhase?.durationSec ?? 60;
        const nextElapsed = prev + 1;

        // 60-second remaining cue during longer climb phases
        if (voiceOn && curPhase?.kind === 'climb' && curDur >= 180 && curDur - nextElapsed === 60) {
          speakCoach('One minute left in this climb. Keep your hands off the rails and breathe steady.');
        }

        if (nextElapsed >= curDur) {
          if (phaseIdx < phases.length - 1) {
            const nxt = phases[phaseIdx + 1];
            if (soundOn) playChime('phase');
            if (voiceOn && nxt) {
              const unitWord = unitSystem === 'imperial' ? 'miles per hour' : 'kilometers per hour';
              const spdVal = unitSystem === 'imperial' ? (nxt.speed * 0.621371).toFixed(1) : nxt.speed.toFixed(1);
              speakCoach(`${nxt.name}. Set incline to ${nxt.incline} percent and speed to ${spdVal} ${unitWord}.`);
            }
            setPhaseIdx((p) => p + 1);
            return 0;
          }
          if (soundOn) playChime('done');
          if (voiceOn) {
            speakCoach('Walk complete. Great job! Pause five to ten seconds with hands lightly on the rails before stepping off.');
          }
          setRunning(false);
          setCompleted(true);
          return curDur;
        }
        return nextElapsed;
      });
    }, 1000);
    return () => window.clearInterval(id);
  });

  if (!open) return null;

  const activePhase = phases[Math.min(phaseIdx, phases.length - 1)];
  const remainingSec = Math.max(0, activePhase.durationSec - elapsedInPhase);
  const phasePct = Math.min(100, (elapsedInPhase / activePhase.durationSec) * 100);

  const totalSec = phases.reduce((acc, p) => acc + p.durationSec, 0);
  const totalElapsedSec =
    phases.slice(0, phaseIdx).reduce((acc, p) => acc + p.durationSec, 0) + elapsedInPhase;
  const overallPct = Math.min(100, (totalElapsedSec / totalSec) * 100);

  // Live kcal & climb accrual proportional to phase grades
  let estKcalSoFar = 0;
  let riseMSoFar = 0;
  phases.forEach((p, idx) => {
    const secs = idx < phaseIdx ? p.durationSec : idx === phaseIdx ? elapsedInPhase : 0;
    if (secs <= 0) return;
    const factor = p.kind === 'climb' ? 1 : 0.48;
    estKcalSoFar += (secs / 60) * Math.max(2.5, bio.kcalPerMin * factor);
    const distKm = (secs / 3600) * p.speed;
    riseMSoFar += 1000 * Math.sin(Math.atan(p.incline / 100)) * distKm;
  });

  const activeAngleDeg = (Math.atan(activePhase.incline / 100) * 180) / Math.PI;
  const displayRise =
    unitSystem === 'imperial'
      ? `${Math.round(riseMSoFar * 3.28084)} ft`
      : `${Math.round(riseMSoFar)} m`;
  const displaySpeed =
    unitSystem === 'imperial'
      ? `${(activePhase.speed * 0.621371).toFixed(1)} mph`
      : `${activePhase.speed.toFixed(1)} km/h`;

  const handleLog = () => {
    const mins = Math.max(1, Math.round(totalElapsedSec / 60 || (mode === 'intervals' ? 15 : durationMin)));
    const estKcal = Math.max(
      1,
      Math.round(estKcalSoFar > 5 ? estKcalSoFar : bio.kcalPerMin * mins)
    );
    const riseM = Math.round(
      riseMSoFar > 1 ? riseMSoFar : bio.verticalRisePerKm * ((liveSpeed * mins) / 60)
    );
    onLogWorkout({
      incline: liveIncline,
      speed: liveSpeed,
      durationMin: mins,
      kcal: estKcal,
      verticalM: riseM,
      source: mode === 'intervals' ? 'Hill Intervals' : 'Guided Timer'
    });
    setLogged(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="guided-walk-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-lg rounded-2xl p-4 sm:p-6 space-y-4 shadow-2xl max-h-[94vh] overflow-y-auto ${
          darkMode
            ? 'bg-slate-900 border border-slate-700 text-slate-100'
            : 'bg-white border border-slate-200 text-slate-900'
        }`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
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

          <div className="flex items-center gap-1">
            <button
              onClick={() => {
                setVoiceOn((v) => {
                  if (v) stopCoachSpeech();
                  return !v;
                });
              }}
              aria-label={voiceOn ? 'Disable voice coach' : 'Enable voice coach'}
              title={voiceOn ? 'Spoken Voice Coach ON' : 'Spoken Voice Coach OFF'}
              className={`p-2 rounded-xl border transition cursor-pointer ${
                voiceOn
                  ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-600 dark:text-emerald-400'
                  : darkMode
                  ? 'bg-slate-800 border-slate-700 text-slate-400'
                  : 'bg-slate-100 border-slate-200 text-slate-500'
              }`}
            >
              {voiceOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
            </button>
            <button
              onClick={() => setSoundOn((s) => !s)}
              aria-label={soundOn ? 'Mute phase chimes' : 'Enable phase chimes'}
              title={soundOn ? 'Audio chimes ON' : 'Audio chimes OFF'}
              className={`p-2 rounded-xl border transition cursor-pointer ${
                soundOn
                  ? 'bg-indigo-500/12 border-indigo-500/30 text-indigo-600 dark:text-indigo-400'
                  : darkMode
                  ? 'bg-slate-800 border-slate-700 text-slate-400'
                  : 'bg-slate-100 border-slate-200 text-slate-500'
              }`}
            >
              {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              onClick={() => setWakeOn((w) => !w)}
              aria-label={wakeOn ? 'Disable keep screen awake' : 'Keep screen awake'}
              title="Keep phone screen awake while walking"
              className={`p-2 rounded-xl border transition cursor-pointer ${
                wakeOn
                  ? 'bg-amber-500/15 border-amber-500/35 text-amber-600 dark:text-amber-400'
                  : darkMode
                  ? 'bg-slate-800 border-slate-700 text-slate-400'
                  : 'bg-slate-100 border-slate-200 text-slate-500'
              }`}
            >
              <Sun className="w-4 h-4" />
            </button>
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
        </div>

        {/* Mode Switcher: Steady Climb vs Hill Intervals */}
        <div
          className={`grid grid-cols-2 gap-1 p-1 rounded-xl border ${
            darkMode ? 'bg-slate-800/70 border-slate-700/80' : 'bg-slate-100 border-slate-200'
          }`}
        >
          <button
            onClick={() => handleModeSwitch('steady')}
            className={`py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              mode === 'steady'
                ? darkMode
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-white text-slate-900 shadow-sm'
                : 'opacity-70 hover:opacity-100'
            }`}
          >
            Steady Climb ({Math.round(durationMin)}m)
          </button>
          <button
            onClick={() => handleModeSwitch('intervals')}
            className={`py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              mode === 'intervals'
                ? darkMode
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-white text-slate-900 shadow-sm'
                : 'opacity-70 hover:opacity-100'
            }`}
          >
            Hill Intervals (4×3m)
          </button>
        </div>

        {wasCapped && (
          <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2 text-[11px] text-amber-800 dark:text-amber-300">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Climb automatically capped from <strong>{inclinePct}%</strong> to your safe clinical ceiling of <strong>{safeInitialIncline}%</strong>.
            </span>
          </div>
        )}

        {/* Live Tilting Ramp Preview synced to Active Phase */}
        <TreadmillRampPreview
          inclinePct={activePhase.incline}
          angleDeg={activeAngleDeg}
          speedKmh={activePhase.speed}
          maxCap={maxCap}
          noTreadmill={noTreadmill}
          darkMode={darkMode}
          unitSystem={unitSystem}
        />

        {/* Phase Countdown Hero */}
        <div
          className={`rounded-2xl p-5 text-center space-y-2.5 border ${
            completed
              ? 'bg-emerald-500/12 border-emerald-500/40'
              : activePhase.kind === 'cooldown'
              ? 'bg-emerald-500/10 border-emerald-500/30'
              : activePhase.kind === 'warmup' || activePhase.kind === 'recovery'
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
              <p className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                Phase {phaseIdx + 1} of {phases.length} • {activePhase.name}
              </p>
              <p className="metric-num text-5xl font-black tracking-tight tabular-nums">
                {formatClock(remainingSec)}
              </p>
              <div className="flex items-center justify-center gap-3 text-xs font-bold">
                <span>Incline: {activePhase.incline.toFixed(1)}%</span>
                <span>•</span>
                <span>Speed: {displaySpeed}</span>
              </div>
              <div
                className={`w-full h-2 rounded-full overflow-hidden ${
                  darkMode ? 'bg-slate-800' : 'bg-white/70'
                }`}
              >
                <div
                  className={`h-full transition-all duration-500 ${
                    activePhase.kind === 'cooldown'
                      ? 'bg-emerald-500'
                      : activePhase.kind === 'warmup' || activePhase.kind === 'recovery'
                      ? 'bg-sky-500'
                      : 'bg-indigo-600'
                  }`}
                  style={{ width: `${phasePct}%` }}
                />
              </div>
              <p className="text-[11px] leading-relaxed opacity-90 pt-0.5">
                {activePhase.cue}
              </p>
            </>
          )}
        </div>

        {/* Mid-Walk Safe +/- Live Adjustments */}
        {!completed && (
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className={`p-2 rounded-xl border flex items-center justify-between ${darkMode ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
              <button
                onClick={() => setLiveIncline((v) => Math.max(0, Number((v - 0.5).toFixed(1))))}
                aria-label="Decrease climb incline"
                className="p-1.5 rounded-lg hover:bg-slate-500/20 cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="font-bold tabular-nums">Peak {liveIncline.toFixed(1)}%</span>
              <button
                onClick={() => setLiveIncline((v) => Math.min(maxCap, Number((v + 0.5).toFixed(1))))}
                disabled={noTreadmill || liveIncline >= maxCap}
                aria-label="Increase climb incline"
                className="p-1.5 rounded-lg hover:bg-slate-500/20 cursor-pointer disabled:opacity-30"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className={`p-2 rounded-xl border flex items-center justify-between ${darkMode ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
              <button
                onClick={() => setLiveSpeed((v) => Math.max(2.0, Number((v - 0.2).toFixed(1))))}
                aria-label="Decrease speed"
                className="p-1.5 rounded-lg hover:bg-slate-500/20 cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="font-bold tabular-nums">
                {unitSystem === 'imperial' ? `${(liveSpeed * 0.621371).toFixed(1)} mph` : `${liveSpeed.toFixed(1)} km/h`}
              </span>
              <button
                onClick={() => setLiveSpeed((v) => Math.min(6.0, Number((v + 0.2).toFixed(1))))}
                aria-label="Increase speed"
                className="p-1.5 rounded-lg hover:bg-slate-500/20 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Live Accrued Metrics */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className={`p-2.5 rounded-xl border ${darkMode ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
            <Flame className="w-3.5 h-3.5 text-orange-500 mx-auto mb-0.5" />
            <p className="metric-num text-sm font-extrabold">{Math.round(estKcalSoFar)} kcal</p>
            <p className="text-[10px] opacity-70">Est. Burn</p>
          </div>
          <div className={`p-2.5 rounded-xl border ${darkMode ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
            <Mountain className="w-3.5 h-3.5 text-emerald-500 mx-auto mb-0.5" />
            <p className="metric-num text-sm font-extrabold">↑ {displayRise}</p>
            <p className="text-[10px] opacity-70">Climb</p>
          </div>
          <div className={`p-2.5 rounded-xl border ${darkMode ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
            <ShieldCheck className="w-3.5 h-3.5 text-indigo-500 mx-auto mb-0.5" />
            <p className="metric-num text-sm font-extrabold">{Math.round(overallPct)}%</p>
            <p className="text-[10px] opacity-70">Complete</p>
          </div>
        </div>

        {/* Transport Controls */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {!completed && (
            <button
              onClick={() => {
                setRunning((r) => {
                  const next = !r;
                  if (next && voiceOn && elapsedInPhase === 0) {
                    const unitWord = unitSystem === 'imperial' ? 'miles per hour' : 'kilometers per hour';
                    const spdVal = unitSystem === 'imperial' ? (activePhase.speed * 0.621371).toFixed(1) : activePhase.speed.toFixed(1);
                    speakCoach(`Starting ${activePhase.name}. Incline ${activePhase.incline} percent, speed ${spdVal} ${unitWord}.`);
                  } else if (!next) {
                    stopCoachSpeech();
                  }
                  return next;
                });
              }}
              className="flex-1 min-w-[140px] flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white text-sm font-bold shadow-sm transition cursor-pointer"
            >
              {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
              {running ? 'Pause' : elapsedInPhase > 0 ? 'Resume' : 'Start Timer'}
            </button>
          )}
          {!completed && phaseIdx < phases.length - 1 && (
            <button
              onClick={() => {
                if (soundOn) playChime('phase');
                setPhaseIdx((p) => p + 1);
                setElapsedInPhase(0);
              }}
              className={`flex items-center gap-1.5 py-2.5 px-3.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                darkMode
                  ? 'bg-slate-800 border-slate-700 hover:bg-slate-700'
                  : 'bg-slate-100 border-slate-200 hover:bg-slate-200'
              }`}
            >
              <SkipForward className="w-4 h-4" /> Skip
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
            Save this walk to update streaks, analytics &amp; climb milestones.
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
