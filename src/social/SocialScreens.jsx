import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity, Award, CalendarDays, ChevronRight, Clock3, Flame, Footprints,
  Heart, MapPin, MessageCircle, Mountain, Pause, Play, Plus, Share2,
  ShieldCheck, SlidersHorizontal, Square, Timer, TrendingUp, Trophy, Users, Zap
} from 'lucide-react';

/* ------------------------------------------------------------------ */
/*  InclineIQ social layer — original design, Strava-inspired patterns */
/*  Demo athletes are local preview data only (labelled in the UI).    */
/* ------------------------------------------------------------------ */

const ORANGE = '#f4511e';

const DEMO_ACTIVITIES = [
  {
    id: 'demo-1', athlete: 'Priya Nair', initials: 'PN', color: '#7c3aed', when: 'Today · 6:42 AM',
    title: 'Sunrise summit repeats', place: 'Treadmill · Home gym',
    grade: 12, speed: 4.8, durationMin: 30, verticalM: 286, kcal: 342, vo2pct: 68,
    kudos: 48, comments: [{ who: 'Rohan', text: 'That vertical number is climbing fast. Strong work!' }]
  },
  {
    id: 'demo-2', athlete: 'Marcus Lee', initials: 'ML', color: '#0e7490', when: 'Yesterday · 7:15 PM',
    title: '12-3-30 club session', place: 'Treadmill · City Fitness',
    grade: 12, speed: 4.8, durationMin: 30, verticalM: 286, kcal: 318, vo2pct: 61,
    kudos: 36, comments: [{ who: 'Priya', text: 'Hands-free the whole way?' }, { who: 'Marcus', text: 'Last 5 minutes only for balance checks.' }]
  },
  {
    id: 'demo-3', athlete: 'Aisha Khan', initials: 'AK', color: '#b45309', when: 'Yesterday · 6:05 AM',
    title: 'Easy grade, big views (in my head)', place: 'Treadmill · Home',
    grade: 8, speed: 4.2, durationMin: 40, verticalM: 224, kcal: 356, vo2pct: 54,
    kudos: 29, comments: []
  },
  {
    id: 'demo-4', athlete: 'Diego Ramos', initials: 'DR', color: '#15803d', when: 'Mon · 8:20 PM',
    title: 'Hill intervals 4 × 3 min', place: 'Treadmill · Studio',
    grade: 15, speed: 4.0, durationMin: 24, verticalM: 238, kcal: 289, vo2pct: 74,
    kudos: 57, comments: [{ who: 'Aisha', text: '15% intervals are no joke. Respect.' }]
  }
];

const CHALLENGES = [
  {
    id: 'vertical-1000', title: '1,000 m Vertical Week', tag: '7-day challenge',
    desc: 'Climb 1,000 vertical metres on the treadmill in seven days. Every metre counts.',
    goal: 1000, unit: 'm climbed', metric: 'weekVertical', athletes: '12,408 athletes',
    ends: 'Ends Sunday', gradient: 'linear-gradient(120deg,#f4511e,#ff8a3d)'
  },
  {
    id: 'club-12330', title: '12-3-30 Club', tag: 'Monthly club',
    desc: 'Complete four 30-minute walks at 12% this month — at your own suggested starting range first.',
    goal: 4, unit: 'sessions', metric: 'clubSessions', athletes: '48,902 athletes',
    ends: 'Ends in 9 days', gradient: 'linear-gradient(120deg,#0f766e,#2dd4bf)'
  },
  {
    id: 'streak-5', title: '5-Day Climb Streak', tag: 'Streak',
    desc: 'Walk uphill on five different days this week. Short and steep beats long and flat.',
    goal: 5, unit: 'active days', metric: 'weekDays', athletes: '8,317 athletes',
    ends: 'Ends Sunday', gradient: 'linear-gradient(120deg,#6d28d9,#c084fc)'
  }
];

const SEGMENTS = [
  {
    id: 'seg-summit', name: 'Summit Ramp — 12% × 10 min', detail: 'Most vertical metres in one 10-minute effort',
    rows: [
      { athlete: 'Diego Ramos', value: '119 m', sub: '15% · 4.0 km/h' },
      { athlete: 'Priya Nair', value: '114 m', sub: '12% · 4.8 km/h' },
      { athlete: 'Marcus Lee', value: '108 m', sub: '12% · 4.5 km/h' }
    ]
  },
  {
    id: 'seg-club', name: '12-3-30 Standard', detail: 'Full 30 minutes at 12% grade, hands-free',
    rows: [
      { athlete: 'Aisha Khan', value: '30:00', sub: '286 m climbed' },
      { athlete: 'Priya Nair', value: '30:00', sub: '286 m climbed' },
      { athlete: 'Rohan Mehta', value: '27:40', sub: '264 m climbed' }
    ]
  }
];

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
}
function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ }
}

export function activityDistanceKm(w) {
  return ((w.speed || 0) * (w.durationMin || 0)) / 60;
}
function fmtClock(totalSec) {
  const s = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const mm = h > 0 ? String(m).padStart(2, '0') : String(m);
  return `${h > 0 ? `${h}:` : ''}${mm}:${String(sec).padStart(2, '0')}`;
}
function weekLogs(workoutLogs) {
  const cutoff = Date.now() - 7 * 24 * 3600 * 1000;
  return workoutLogs.filter((w) => (w.id || 0) >= cutoff);
}
export function socialStats(workoutLogs) {
  const week = weekLogs(workoutLogs);
  const sum = (arr, f) => arr.reduce((a, w) => a + f(w), 0);
  const days = new Set(workoutLogs.map((w) => new Date(w.id || 0).toDateString()));
  let streak = 0;
  const cursor = new Date();
  if (!days.has(cursor.toDateString())) cursor.setDate(cursor.getDate() - 1);
  while (days.has(cursor.toDateString())) { streak += 1; cursor.setDate(cursor.getDate() - 1); }
  return {
    weekCount: week.length,
    weekDistanceKm: sum(week, activityDistanceKm),
    weekMinutes: sum(week, (w) => w.durationMin || 0),
    weekVertical: sum(week, (w) => w.verticalM || 0),
    weekDays: new Set(week.map((w) => new Date(w.id || 0).toDateString())).size,
    clubSessions: workoutLogs.filter((w) => (w.incline || 0) >= 11.5 && (w.durationMin || 0) >= 28).length,
    totalCount: workoutLogs.length,
    totalDistanceKm: sum(workoutLogs, activityDistanceKm),
    totalMinutes: sum(workoutLogs, (w) => w.durationMin || 0),
    totalVertical: sum(workoutLogs, (w) => w.verticalM || 0),
    totalKcal: sum(workoutLogs, (w) => w.kcal || 0),
    streak,
    bestGrade: workoutLogs.reduce((a, w) => Math.max(a, w.incline || 0), 0),
    bestVertical: workoutLogs.reduce((a, w) => Math.max(a, w.verticalM || 0), 0),
    longestMin: workoutLogs.reduce((a, w) => Math.max(a, w.durationMin || 0), 0)
  };
}

function Avatar({ initials, color, size = 44 }) {
  return (
    <div
      aria-hidden="true"
      className="rounded-full flex items-center justify-center text-white font-extrabold shrink-0"
      style={{ width: size, height: size, background: color, fontSize: size * 0.34 }}
    >
      {initials}
    </div>
  );
}

function Metric({ label, value, accent }) {
  return (
    <div className="min-w-0">
      <p className={`text-lg sm:text-xl font-extrabold leading-none metric-num truncate ${accent ? 'text-[#f4511e]' : ''}`}>{value}</p>
      <p className="text-[10px] font-semibold uppercase tracking-wider opacity-55 mt-1">{label}</p>
    </div>
  );
}

function ElevationSpark({ grade }) {
  const peak = 8 + Math.min(30, grade * 1.6);
  const pts = `0,38 30,${38 - peak * 0.35} 60,${38 - peak * 0.55} 95,${38 - peak * 0.8} 130,${38 - peak} 165,${38 - peak * 0.9} 200,${38 - peak * 0.98}`;
  return (
    <svg viewBox="0 0 200 42" className="w-full h-10" aria-hidden="true" preserveAspectRatio="none">
      <polyline points={`${pts} 200,42 0,42`} fill="rgba(244,81,30,0.14)" stroke="none" />
      <polyline points={pts} fill="none" stroke={ORANGE} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

function ActivityCard({ activity, darkMode, kudosGiven, onKudos, comments, onComment }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [shared, setShared] = useState(false);
  const distanceKm = (activity.speed * activity.durationMin) / 60;
  const card = darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90';
  const share = async () => {
    const text = `${activity.title} — ${activity.grade}% grade · ${activity.verticalM} m climbed · ${activity.durationMin} min on InclineIQ`;
    try {
      if (navigator.share) await navigator.share({ title: 'InclineIQ activity', text });
      else await navigator.clipboard.writeText(text);
      setShared(true); setTimeout(() => setShared(false), 2000);
    } catch { /* dismissed */ }
  };
  return (
    <article className={`rounded-3xl border shadow-sm overflow-hidden ${card}`}>
      <div className="p-4 sm:p-5 pb-3">
        <div className="flex items-center gap-3">
          <Avatar initials={activity.initials} color={activity.color} />
          <div className="min-w-0 flex-1">
            <p className="font-bold text-sm truncate">{activity.athlete}</p>
            <p className="text-xs opacity-55 flex items-center gap-1 truncate">
              <MapPin className="w-3 h-3 shrink-0" /> {activity.place} · {activity.when}
            </p>
          </div>
          {activity.demo && (
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">Demo</span>
          )}
          {activity.mine && (
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full bg-[#f4511e]/12 text-[#f4511e] border border-[#f4511e]/30">You</span>
          )}
        </div>
        <h3 className="mt-3 text-lg sm:text-xl font-extrabold tracking-tight leading-snug">{activity.title}</h3>
        <div className="mt-3 grid grid-cols-4 gap-2">
          <Metric label="Distance" value={`${distanceKm.toFixed(2)} km`} />
          <Metric label="Vertical" value={`${activity.verticalM} m`} accent />
          <Metric label="Grade" value={`${activity.grade}%`} />
          <Metric label="Time" value={`${activity.durationMin}m`} />
        </div>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs opacity-65 font-medium">
          <span className="flex items-center gap-1"><Footprints className="w-3.5 h-3.5" /> {activity.speed} km/h</span>
          <span className="flex items-center gap-1"><Flame className="w-3.5 h-3.5" /> ~{activity.kcal} kcal est.</span>
          {activity.vo2pct ? <span className="flex items-center gap-1"><Zap className="w-3.5 h-3.5" /> ~{activity.vo2pct}% of est. VO2max</span> : null}
        </div>
      </div>
      <div className="px-4 sm:px-5"><ElevationSpark grade={activity.grade} /></div>
      <div className={`flex items-center gap-1 px-2 py-2 border-t ${darkMode ? 'border-slate-800' : 'border-slate-100'}`}>
        <button onClick={onKudos} aria-pressed={kudosGiven}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-bold transition cursor-pointer ${kudosGiven ? 'text-[#f4511e] bg-[#f4511e]/10' : 'opacity-70 hover:opacity-100'}`}>
          <Heart className={`w-4 h-4 ${kudosGiven ? 'fill-[#f4511e]' : ''}`} /> {activity.kudos + (kudosGiven ? 1 : 0)} Kudos
        </button>
        <button onClick={() => setOpen(!open)}
          className="flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-bold opacity-70 hover:opacity-100 transition cursor-pointer">
          <MessageCircle className="w-4 h-4" /> {comments.length} Comments
        </button>
        <button onClick={share}
          className="ml-auto flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-bold opacity-70 hover:opacity-100 transition cursor-pointer">
          <Share2 className="w-4 h-4" /> {shared ? 'Shared!' : 'Share'}
        </button>
      </div>
      {open && (
        <div className={`px-4 sm:px-5 pb-4 space-y-2.5 border-t ${darkMode ? 'border-slate-800' : 'border-slate-100'}`}>
          {comments.map((c, i) => (
            <p key={i} className="text-sm pt-2"><strong>{c.who}</strong> <span className="opacity-75">{c.text}</span></p>
          ))}
          {comments.length === 0 && <p className="text-sm opacity-55 pt-2">No comments yet — cheer them on.</p>}
          <form className="flex gap-2 pt-1" onSubmit={(e) => { e.preventDefault(); if (draft.trim()) { onComment(draft.trim()); setDraft(''); } }}>
            <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Add a comment…"
              className={`flex-1 min-w-0 rounded-full px-4 py-2 text-sm border outline-none focus:ring-2 focus:ring-[#f4511e]/40 ${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-200'}`} />
            <button type="submit" className="px-4 py-2 rounded-full bg-[#f4511e] hover:bg-[#d84315] text-white text-sm font-bold cursor-pointer">Post</button>
          </form>
        </div>
      )}
    </article>
  );
}

export function FeedScreen({ workoutLogs, user, darkMode, onNavigate, onRecord }) {
  const stats = useMemo(() => socialStats(workoutLogs), [workoutLogs]);
  const [kudos, setKudos] = useState(() => load('inclineiq_kudos', {}));
  const [extraComments, setExtraComments] = useState(() => load('inclineiq_comments', {}));
  const name = user?.displayName || 'You';
  const initials = name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase() || 'YO';
  const goalM = 1000;
  const ringPct = Math.min(100, (stats.weekVertical / goalM) * 100);

  const mine = workoutLogs.slice(0, 6).map((w) => ({
    id: `mine-${w.id}`, athlete: name, initials, color: ORANGE, mine: true,
    when: w.date || 'Logged walk', title: w.title || `${w.incline}% incline walk`,
    place: 'Treadmill', grade: w.incline || 0, speed: w.speed || 0,
    durationMin: w.durationMin || 0, verticalM: w.verticalM || 0, kcal: w.kcal || 0,
    vo2pct: w.vo2pct || null, kudos: w.kudos || 0, comments: []
  }));
  const feed = [...mine, ...DEMO_ACTIVITIES.map((a) => ({ ...a, demo: true }))];

  const toggleKudos = (id) => {
    const next = { ...kudos, [id]: !kudos[id] };
    setKudos(next); save('inclineiq_kudos', next);
  };
  const addComment = (id, text) => {
    const next = { ...extraComments, [id]: [...(extraComments[id] || []), { who: 'You', text }] };
    setExtraComments(next); save('inclineiq_comments', next);
  };

  return (
    <div className="space-y-4 max-w-2xl mx-auto w-full">
      {/* Athlete header + weekly summary */}
      <section className={`rounded-3xl border shadow-sm p-4 sm:p-5 ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'}`}>
        <div className="flex items-center gap-3">
          <Avatar initials={initials} color={ORANGE} size={52} />
          <div className="flex-1 min-w-0">
            <h2 className="text-lg font-extrabold tracking-tight truncate">{name}</h2>
            <p className="text-xs opacity-55 flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-[#f4511e]" />
              {stats.streak > 0 ? `${stats.streak}-day climb streak` : 'Start a climb streak today'} · Incline walker
            </p>
          </div>
          <button onClick={onRecord} className="flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#f4511e] hover:bg-[#d84315] text-white text-sm font-extrabold shadow-md shadow-orange-600/25 cursor-pointer">
            <Plus className="w-4 h-4" /> Record
          </button>
        </div>
        <div className="mt-4 flex items-center gap-4">
          <div className="relative w-20 h-20 shrink-0" aria-label={`Weekly vertical goal ${Math.round(ringPct)} percent`}>
            <svg viewBox="0 0 80 80" className="w-20 h-20 -rotate-90">
              <circle cx="40" cy="40" r="34" fill="none" strokeWidth="8" className={darkMode ? 'stroke-slate-800' : 'stroke-slate-100'} />
              <circle cx="40" cy="40" r="34" fill="none" stroke={ORANGE} strokeWidth="8" strokeLinecap="round"
                strokeDasharray={`${(ringPct / 100) * 213.6} 213.6`} />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-sm font-extrabold metric-num">{Math.round(ringPct)}%</span>
              <span className="text-[9px] font-semibold uppercase tracking-wide opacity-55">of 1,000 m</span>
            </div>
          </div>
          <div className="flex-1">
            <p className="text-[11px] font-bold uppercase tracking-wider opacity-55">This week</p>
            <div className="mt-1.5 grid grid-cols-3 gap-2">
              <Metric label="Distance" value={`${stats.weekDistanceKm.toFixed(1)} km`} />
              <Metric label="Time" value={`${Math.floor(stats.weekMinutes / 60)}h ${stats.weekMinutes % 60}m`} />
              <Metric label="Vertical" value={`${stats.weekVertical} m`} accent />
            </div>
            <p className="text-xs opacity-55 mt-2">{stats.weekCount} {stats.weekCount === 1 ? 'activity' : 'activities'} in the last 7 days</p>
          </div>
        </div>
        {workoutLogs.length === 0 && (
          <p className="mt-3 text-xs rounded-2xl bg-[#f4511e]/10 border border-[#f4511e]/25 px-3 py-2">
            No walks logged yet — your stats above are real and start at zero. The athletes below are demo preview data so you can see how the feed feels.
          </p>
        )}
      </section>

      {/* Quick actions into existing core tools */}
      <div className="grid grid-cols-3 gap-2.5">
        {[
          { tab: 'screening', label: 'Safety Gate', icon: ShieldCheck },
          { tab: 'analyzer', label: 'Analyzer', icon: SlidersHorizontal },
          { tab: 'explorer', label: 'Body Explorer', icon: Activity }
        ].map(({ tab, label, icon: Icon }) => (
          <button key={tab} onClick={() => onNavigate(tab)}
            className={`rounded-2xl border px-3 py-3 text-left shadow-sm cursor-pointer transition hover:-translate-y-0.5 ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'}`}>
            <Icon className="w-5 h-5 text-[#f4511e]" />
            <span className="block mt-1.5 text-xs font-extrabold leading-tight">{label}</span>
          </button>
        ))}
      </div>

      <div className="flex items-end justify-between pt-1">
        <h2 className="text-xl font-extrabold tracking-tight">Activity feed</h2>
        <span className="text-xs opacity-55 flex items-center gap-1"><Users className="w-3.5 h-3.5" /> Demo athletes in preview</span>
      </div>

      {feed.map((a) => (
        <ActivityCard key={a.id} activity={a} darkMode={darkMode}
          kudosGiven={!!kudos[a.id]} onKudos={() => toggleKudos(a.id)}
          comments={[...(a.comments || []), ...(extraComments[a.id] || [])]}
          onComment={(text) => addComment(a.id, text)} />
      ))}

      <p className="text-[11px] leading-relaxed opacity-55 px-1 pb-2">
        InclineIQ provides educational estimates from published formulas — it is not a medical device and does not
        diagnose, treat or clear you for exercise. Consult a qualified healthcare professional before starting or
        changing an exercise programme, especially if you have a medical condition or symptoms.
      </p>
    </div>
  );
}

export function RecordScreen({
  darkMode, inclinePct, setInclinePct, speedKmh, setSpeedKmh, bio, pctVO2max,
  clinicalCap, screeningStatus, onOpenGuided, onSaveActivity, onNavigate
}) {
  const [phase, setPhase] = useState('ready'); // ready | running | paused | done
  const [elapsed, setElapsed] = useState(0);
  const [title, setTitle] = useState('');
  const [saved, setSaved] = useState(false);
  const startedAt = useRef(null);
  const accumulated = useRef(0);

  useEffect(() => {
    if (phase !== 'running') return undefined;
    startedAt.current = Date.now();
    const t = setInterval(() => {
      setElapsed(accumulated.current + (Date.now() - startedAt.current) / 1000);
    }, 250);
    return () => { accumulated.current += (Date.now() - startedAt.current) / 1000; clearInterval(t); };
  }, [phase]);

  const minutes = elapsed / 60;
  const distanceKm = (speedKmh * minutes) / 60;
  const verticalM = bio.verticalRisePerKm * distanceKm;
  const kcal = bio.kcalPerMin * minutes;
  const pace = speedKmh > 0 ? 60 / speedKmh : 0;
  const capped = clinicalCap.noTreadmill;
  const overCap = !capped && inclinePct > clinicalCap.maxCap;

  const finish = () => setPhase('done');
  const saveActivity = async () => {
    await onSaveActivity({
      title: title.trim() || `${inclinePct}% incline walk`,
      incline: inclinePct, speed: speedKmh,
      durationMin: Math.max(1, Math.round(minutes)),
      kcal: Math.round(kcal), verticalM: Math.round(verticalM),
      vo2pct: Math.round(pctVO2max), source: 'Record'
    });
    setSaved(true);
  };
  const reset = () => { accumulated.current = 0; setElapsed(0); setTitle(''); setSaved(false); setPhase('ready'); };

  const stepper = (label, value, unit, dec, inc, stepLabel) => (
    <div className={`flex-1 rounded-3xl border p-4 ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'}`}>
      <p className="text-[11px] font-bold uppercase tracking-wider opacity-55">{label}</p>
      <p className="mt-1 text-3xl font-extrabold metric-num">{value}<span className="text-base opacity-50 ml-1">{unit}</span></p>
      <div className="mt-3 flex gap-2">
        <button onClick={dec} aria-label={`Decrease ${label}`} className={`flex-1 py-2 rounded-full text-lg font-extrabold cursor-pointer ${darkMode ? 'bg-slate-800' : 'bg-slate-100'}`}>−</button>
        <button onClick={inc} aria-label={`Increase ${label}`} className="flex-1 py-2 rounded-full text-lg font-extrabold bg-[#f4511e] text-white cursor-pointer">+</button>
      </div>
      <p className="text-[10px] opacity-45 mt-2 text-center">{stepLabel}</p>
    </div>
  );

  return (
    <div className="space-y-4 max-w-2xl mx-auto w-full">
      <div className="rounded-[2rem] overflow-hidden text-white shadow-xl" style={{ background: 'linear-gradient(140deg,#14181d 0%,#1f2937 55%,#7c2d12 130%)' }}>
        <div className="p-5 sm:p-7">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-orange-300 flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${phase === 'running' ? 'bg-red-500 animate-pulse' : 'bg-orange-400'}`} />
            {phase === 'ready' ? 'Record incline walk' : phase === 'running' ? 'Recording' : phase === 'paused' ? 'Paused' : 'Walk complete'}
          </p>
          <p className="mt-3 text-6xl sm:text-7xl font-extrabold metric-num tracking-tight">{fmtClock(elapsed)}</p>
          <div className="mt-5 grid grid-cols-4 gap-3">
            {[
              ['Distance', `${distanceKm.toFixed(2)} km`],
              ['Vertical', `${Math.round(verticalM)} m`],
              ['Pace', pace ? `${Math.floor(pace)}:${String(Math.round((pace % 1) * 60)).padStart(2, '0')} /km` : '—'],
              ['Calories est.', `${Math.round(kcal)}`]
            ].map(([label, value]) => (
              <div key={label}>
                <p className="text-base sm:text-lg font-extrabold metric-num truncate">{value}</p>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-white/55 mt-0.5">{label}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-white/65">
            At {inclinePct}% · {speedKmh.toFixed(1)} km/h you are at an estimated {Math.round(pctVO2max)}% of your estimated VO2max.
          </p>
        </div>
      </div>

      {(capped || overCap || screeningStatus.level === 'stop') && (
        <div className="rounded-3xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm">
          <strong>{capped ? 'Treadmill walking is not suggested for your current screening answers.' : overCap ? `This grade is above your suggested starting range (≤${clinicalCap.maxCap}%).` : screeningStatus.title}</strong>
          <span className="opacity-75"> This is general guidance, not medical clearance. </span>
          <button onClick={() => onNavigate('screening')} className="font-bold underline underline-offset-2 cursor-pointer">Review Safety Gate</button>
        </div>
      )}

      <div className="flex gap-3">
        {stepper('Grade', inclinePct, '%',
          () => setInclinePct(Math.max(0, inclinePct - 1)),
          () => setInclinePct(Math.min(25, inclinePct + 1)), 'steps of 1%')}
        {stepper('Speed', speedKmh.toFixed(1), 'km/h',
          () => setSpeedKmh(Math.max(1, Math.round((speedKmh - 0.1) * 10) / 10)),
          () => setSpeedKmh(Math.min(10, Math.round((speedKmh + 0.1) * 10) / 10)), 'steps of 0.1')}
      </div>

      {phase === 'ready' && (
        <>
          <button onClick={() => setPhase('running')} disabled={capped}
            className="w-full py-4 rounded-full bg-[#f4511e] hover:bg-[#d84315] disabled:opacity-40 text-white text-lg font-extrabold shadow-lg shadow-orange-600/30 flex items-center justify-center gap-2 cursor-pointer">
            <Play className="w-6 h-6 fill-white" /> Start walk
          </button>
          <button onClick={onOpenGuided} disabled={capped}
            className={`w-full py-3.5 rounded-full border text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 ${darkMode ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'}`}>
            <Timer className="w-4 h-4 text-[#f4511e]" /> Or use the guided coach with voice cues & hill intervals
          </button>
        </>
      )}
      {(phase === 'running' || phase === 'paused') && (
        <div className="flex gap-3">
          <button onClick={() => setPhase(phase === 'running' ? 'paused' : 'running')}
            className={`flex-1 py-4 rounded-full border text-base font-extrabold flex items-center justify-center gap-2 cursor-pointer ${darkMode ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'}`}>
            {phase === 'running' ? <><Pause className="w-5 h-5" /> Pause</> : <><Play className="w-5 h-5" /> Resume</>}
          </button>
          <button onClick={finish}
            className="flex-1 py-4 rounded-full bg-[#14181d] hover:bg-black text-white text-base font-extrabold flex items-center justify-center gap-2 cursor-pointer">
            <Square className="w-5 h-5 fill-white" /> Finish
          </button>
        </div>
      )}
      {phase === 'done' && !saved && (
        <div className={`rounded-3xl border p-4 sm:p-5 space-y-3 ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'}`}>
          <h3 className="font-extrabold text-lg">Save this activity</h3>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={`${inclinePct}% incline walk`}
            className={`w-full rounded-2xl px-4 py-3 text-sm border outline-none focus:ring-2 focus:ring-[#f4511e]/40 ${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-200'}`} />
          <div className="flex gap-3">
            <button onClick={reset} className={`px-5 py-3 rounded-full border text-sm font-bold cursor-pointer ${darkMode ? 'border-slate-700' : 'border-slate-200'}`}>Discard</button>
            <button onClick={saveActivity} className="flex-1 py-3 rounded-full bg-[#f4511e] hover:bg-[#d84315] text-white text-sm font-extrabold cursor-pointer">Save to feed</button>
          </div>
        </div>
      )}
      {saved && (
        <div className="rounded-3xl border border-emerald-500/40 bg-emerald-500/10 p-5 text-center space-y-3">
          <Trophy className="w-8 h-8 mx-auto text-emerald-500" />
          <p className="font-extrabold">Activity saved — it is now at the top of your feed.</p>
          <div className="flex gap-3 justify-center">
            <button onClick={() => onNavigate('feed')} className="px-5 py-2.5 rounded-full bg-[#f4511e] text-white text-sm font-extrabold cursor-pointer">View feed</button>
            <button onClick={reset} className={`px-5 py-2.5 rounded-full border text-sm font-bold cursor-pointer ${darkMode ? 'border-slate-700' : 'border-slate-200 bg-white'}`}>Record another</button>
          </div>
        </div>
      )}
      <p className="text-[11px] opacity-55 px-1">
        Estimates only — distance, vertical climb and calories are calculated from the grade and speed you set,
        not measured by sensors. Stop and seek help if you feel chest pain, severe breathlessness, dizziness or pain.
      </p>
    </div>
  );
}

export function ChallengesScreen({ workoutLogs, darkMode, onRecord }) {
  const stats = useMemo(() => socialStats(workoutLogs), [workoutLogs]);
  const [joined, setJoined] = useState(() => load('inclineiq_challenges', {}));
  const toggle = (id) => {
    const next = { ...joined, [id]: !joined[id] };
    setJoined(next); save('inclineiq_challenges', next);
  };
  const card = darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90';
  return (
    <div className="space-y-4 max-w-2xl mx-auto w-full">
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight">Challenges</h2>
        <p className="text-sm opacity-60 mt-0.5">Climb goals that keep the streak alive. Progress uses your real logged walks.</p>
      </div>
      {CHALLENGES.map((c) => {
        const progress = stats[c.metric] || 0;
        const pct = Math.min(100, (progress / c.goal) * 100);
        const isJoined = !!joined[c.id];
        return (
          <article key={c.id} className={`rounded-3xl border shadow-sm overflow-hidden ${card}`}>
            <div className="p-4 sm:p-5 text-white" style={{ background: c.gradient }}>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/80">{c.tag} · {c.ends}</p>
              <h3 className="mt-1 text-xl font-extrabold tracking-tight">{c.title}</h3>
              <p className="text-sm text-white/85 mt-1 leading-relaxed">{c.desc}</p>
            </div>
            <div className="p-4 sm:p-5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-bold metric-num">{progress.toLocaleString()} / {c.goal.toLocaleString()} {c.unit}</span>
                <span className="opacity-55 text-xs flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {c.athletes} <span className="opacity-70">(demo)</span></span>
              </div>
              <div className={`mt-2 h-2.5 rounded-full overflow-hidden ${darkMode ? 'bg-slate-800' : 'bg-slate-100'}`}>
                <div className="h-full rounded-full bg-[#f4511e] transition-all" style={{ width: `${pct}%` }} />
              </div>
              <div className="mt-3.5 flex gap-2.5">
                <button onClick={() => toggle(c.id)}
                  className={`flex-1 py-2.5 rounded-full text-sm font-extrabold cursor-pointer ${isJoined ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40' : 'bg-[#f4511e] hover:bg-[#d84315] text-white'}`}>
                  {isJoined ? 'Joined ✓ — tap to leave' : 'Join challenge'}
                </button>
                <button onClick={onRecord} className={`px-5 py-2.5 rounded-full border text-sm font-bold cursor-pointer ${darkMode ? 'border-slate-700' : 'border-slate-200'}`}>Record</button>
              </div>
            </div>
          </article>
        );
      })}

      <div className="pt-2">
        <h2 className="text-2xl font-extrabold tracking-tight">Segments</h2>
        <p className="text-sm opacity-60 mt-0.5">Leaderboards for classic incline efforts. Demo entries in this preview — your best effort slots in live.</p>
      </div>
      {SEGMENTS.map((seg) => (
        <article key={seg.id} className={`rounded-3xl border shadow-sm p-4 sm:p-5 ${card}`}>
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#f4511e]/12 flex items-center justify-center shrink-0">
              <Mountain className="w-5 h-5 text-[#f4511e]" />
            </div>
            <div>
              <h3 className="font-extrabold leading-tight">{seg.name}</h3>
              <p className="text-xs opacity-55 mt-0.5">{seg.detail}</p>
            </div>
          </div>
          <ol className="mt-4 space-y-1">
            {seg.rows.map((r, i) => (
              <li key={r.athlete} className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 ${darkMode ? 'bg-slate-800/60' : 'bg-slate-50'}`}>
                <span className={`w-6 text-center font-extrabold metric-num ${i === 0 ? 'text-[#f4511e]' : 'opacity-50'}`}>{i + 1}</span>
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-bold truncate">{r.athlete} <span className="text-[10px] uppercase tracking-wide opacity-45 font-semibold">demo</span></span>
                  <span className="block text-xs opacity-55">{r.sub}</span>
                </span>
                <span className="font-extrabold metric-num">{r.value}</span>
              </li>
            ))}
            <li className="flex items-center gap-3 rounded-2xl px-3 py-2.5 border border-dashed border-[#f4511e]/50 bg-[#f4511e]/5">
              <span className="w-6 text-center font-extrabold text-[#f4511e]">You</span>
              <span className="flex-1 text-sm font-bold">Your best vertical session</span>
              <span className="font-extrabold metric-num">{stats.bestVertical ? `${stats.bestVertical} m` : '—'}</span>
            </li>
          </ol>
        </article>
      ))}
    </div>
  );
}

export function ProfileScreen({ workoutLogs, user, darkMode, onNavigate, onRecord }) {
  const stats = useMemo(() => socialStats(workoutLogs), [workoutLogs]);
  const name = user?.displayName || 'Incline Athlete';
  const initials = name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  const card = darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90';

  const last8Weeks = useMemo(() => {
    const weeks = [];
    for (let i = 7; i >= 0; i--) {
      const end = Date.now() - i * 7 * 24 * 3600 * 1000;
      const start = end - 7 * 24 * 3600 * 1000;
      const vertical = workoutLogs
        .filter((w) => (w.id || 0) > start && (w.id || 0) <= end)
        .reduce((a, w) => a + (w.verticalM || 0), 0);
      weeks.push({ label: i === 0 ? 'Now' : `-${i}w`, vertical });
    }
    return weeks;
  }, [workoutLogs]);
  const maxWeek = Math.max(1, ...last8Weeks.map((w) => w.vertical));

  return (
    <div className="space-y-4 max-w-2xl mx-auto w-full">
      <section className={`rounded-3xl border shadow-sm overflow-hidden ${card}`}>
        <div className="h-24 sm:h-28" style={{ background: 'linear-gradient(120deg,#14181d,#7c2d12 75%,#f4511e 130%)' }} />
        <div className="px-4 sm:px-5 pb-5">
          <div className="-mt-9 flex items-end justify-between">
            <div className="ring-4 ring-white dark:ring-slate-900 rounded-full">
              <Avatar initials={initials} color={ORANGE} size={72} />
            </div>
            <button onClick={onRecord} className="px-4 py-2 rounded-full bg-[#f4511e] hover:bg-[#d84315] text-white text-sm font-extrabold cursor-pointer">Record walk</button>
          </div>
          <h2 className="mt-2 text-xl font-extrabold tracking-tight">{name}</h2>
          <p className="text-sm opacity-60 flex items-center gap-1.5 mt-0.5">
            <MapPin className="w-3.5 h-3.5" /> Treadmill climber · <Flame className="w-3.5 h-3.5 text-[#f4511e]" /> {stats.streak}-day streak
          </p>
          <div className="mt-4 grid grid-cols-4 gap-2 text-center">
            {[
              ['Activities', stats.totalCount],
              ['Distance', `${stats.totalDistanceKm.toFixed(1)} km`],
              ['Vertical', `${stats.totalVertical.toLocaleString()} m`],
              ['Time', `${Math.floor(stats.totalMinutes / 60)}h ${stats.totalMinutes % 60}m`]
            ].map(([label, value]) => (
              <div key={label} className={`rounded-2xl py-3 px-1 ${darkMode ? 'bg-slate-800/60' : 'bg-slate-50'}`}>
                <p className="font-extrabold metric-num truncate">{value}</p>
                <p className="text-[10px] font-semibold uppercase tracking-wider opacity-55 mt-0.5">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className={`rounded-3xl border shadow-sm p-4 sm:p-5 ${card}`}>
        <h3 className="font-extrabold flex items-center gap-2"><TrendingUp className="w-4 h-4 text-[#f4511e]" /> Weekly vertical climb</h3>
        <div className="mt-4 flex items-end gap-2 h-28" role="img" aria-label="Bar chart of vertical metres climbed per week for the last 8 weeks">
          {last8Weeks.map((w) => (
            <div key={w.label} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
              <span className="text-[10px] font-bold metric-num opacity-60">{w.vertical || ''}</span>
              <div className="w-full max-w-9 rounded-t-lg bg-gradient-to-t from-[#f4511e] to-[#ff8a3d] transition-all"
                style={{ height: `${Math.max(3, (w.vertical / maxWeek) * 72)}%` }} />
              <span className="text-[10px] font-semibold opacity-50">{w.label}</span>
            </div>
          ))}
        </div>
        {workoutLogs.length === 0 && <p className="text-xs opacity-55 mt-2">Record your first walk and this chart comes alive.</p>}
      </section>

      <section className={`rounded-3xl border shadow-sm p-4 sm:p-5 ${card}`}>
        <h3 className="font-extrabold flex items-center gap-2"><Award className="w-4 h-4 text-[#f4511e]" /> Personal records</h3>
        <div className="mt-3 space-y-1">
          {[
            ['Highest grade', stats.bestGrade ? `${stats.bestGrade}%` : '—', Mountain],
            ['Most vertical in a session', stats.bestVertical ? `${stats.bestVertical} m` : '—', TrendingUp],
            ['Longest walk', stats.longestMin ? `${stats.longestMin} min` : '—', Clock3],
            ['Total calories (est.)', stats.totalKcal ? `${stats.totalKcal.toLocaleString()} kcal` : '—', Flame]
          ].map(([label, value, Icon]) => (
            <div key={label} className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 ${darkMode ? 'bg-slate-800/60' : 'bg-slate-50'}`}>
              <Icon className="w-4 h-4 text-[#f4511e] shrink-0" />
              <span className="flex-1 text-sm font-semibold">{label}</span>
              <span className="font-extrabold metric-num">{value}</span>
            </div>
          ))}
        </div>
      </section>

      <section className={`rounded-3xl border shadow-sm p-2 ${card}`}>
        {[
          ['screening', 'Safety Gate', 'Screening & suggested starting range', ShieldCheck],
          ['analyzer', 'Incline Analyzer', 'Grade, speed & estimated intensity', SlidersHorizontal],
          ['goals', 'Goal Roadmap', 'Your multi-week climb plan', CalendarDays],
          ['explorer', 'Body Explorer', 'What each grade loads', Activity],
          ['progression', 'Training Log & Analytics', 'History, charts & exports', TrendingUp]
        ].map(([tab, label, sub, Icon]) => (
          <button key={tab} onClick={() => onNavigate(tab)}
            className={`w-full flex items-center gap-3 rounded-2xl px-3 py-3 text-left cursor-pointer transition ${darkMode ? 'hover:bg-slate-800' : 'hover:bg-slate-50'}`}>
            <span className="w-10 h-10 rounded-2xl bg-[#f4511e]/12 flex items-center justify-center shrink-0">
              <Icon className="w-5 h-5 text-[#f4511e]" />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-sm font-extrabold">{label}</span>
              <span className="block text-xs opacity-55 truncate">{sub}</span>
            </span>
            <ChevronRight className="w-4 h-4 opacity-40" />
          </button>
        ))}
      </section>
      <p className="text-[11px] opacity-55 px-1 pb-2">
        Profile, records and charts are calculated from walks stored on this device (and your account if you sign in).
        Friends, followers and a shared feed need the social backend described in the redesign notes.
      </p>
    </div>
  );
}
