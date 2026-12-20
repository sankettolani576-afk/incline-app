import React, { useMemo, useRef } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import { Download, Upload, Trash2, Flame, Mountain, Plus } from 'lucide-react';

/**
 * Strava/Apple-Health inspired workout analytics strip:
 * - Streak / recent volume stats
 * - Recharts climb bar chart across recent walks
 * - Per-entry delete + CSV Export + full JSON Backup/Restore
 */
export default function WorkoutAnalytics({
  workoutLogs,
  onDeleteWorkout,
  onClearWorkouts,
  onExportJson,
  onImportJson,
  onQuickLog,
  manualDuration,
  setManualDuration,
  cappedIncline,
  fmtSpeed,
  fmtRise,
  unitSystem,
  darkMode,
  cardCls,
  subCardCls,
  mutedText,
  landmarks,
  totalLoggedRiseM,
  totalLoggedKcal
}) {
  const fileRef = useRef(null);

  const nextLandmark =
    landmarks.find((l) => totalLoggedRiseM < l.meters) ||
    landmarks[landmarks.length - 1];
  const landmarkPct = Math.min(100, (totalLoggedRiseM / nextLandmark.meters) * 100);

  const stats = useMemo(() => {
    const totalMin = workoutLogs.reduce((a, w) => a + (w.durationMin || 0), 0);
    const avgGrade = workoutLogs.length
      ? workoutLogs.reduce((a, w) => a + (w.incline || 0), 0) / workoutLogs.length
      : 0;
    const now = Date.now();
    const weekAgo = now - 7 * 24 * 60 * 60 * 1000;
    const last7 = workoutLogs.filter((w) => (w.id || 0) >= weekAgo);
    return {
      totalMin,
      avgGrade,
      weekSessions: last7.length,
      weekRiseM: last7.reduce((a, w) => a + (w.verticalM || 0), 0)
    };
  }, [workoutLogs]);

  const chartData = useMemo(() => {
    return workoutLogs
      .slice(0, 10)
      .reverse()
      .map((w, idx) => ({
        name: w.date || `#${idx + 1}`,
        climb: unitSystem === 'imperial' ? Math.round((w.verticalM || 0) * 3.28084) : Math.round(w.verticalM || 0),
        kcal: Math.round(w.kcal || 0)
      }));
  }, [workoutLogs, unitSystem]);

  const handleExportCsv = () => {
    const headers = ['Date', 'Incline %', 'Speed km/h', 'Duration min', 'Vertical Rise m', 'Calories kcal', 'Source'];
    const lines = workoutLogs.map((w) => [
      `"${w.date || ''}"`,
      w.incline,
      w.speed,
      w.durationMin,
      w.verticalM,
      w.kcal,
      `"${w.source || ''}"`
    ].join(','));
    const blob = new Blob([[headers.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inclineiq-workouts-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className={`rounded-2xl p-5 space-y-4 ${cardCls}`}>
      {/* Header + Quick Log */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-base flex items-center gap-2">
            <Mountain className="w-5 h-5 text-emerald-500" />
            Workout Logger, Analytics &amp; Climb Milestones
          </h3>
          <p className={`text-xs mt-0.5 ${mutedText}`}>
            Track your weekly consistency, vertical climb chart, and progress toward Eiffel Tower → Everest.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs">
            <input
              type="number"
              min={1}
              max={120}
              value={manualDuration}
              onChange={(e) => setManualDuration(Math.max(1, Number(e.target.value)))}
              aria-label="Workout duration in minutes"
              className={`w-16 p-1.5 rounded-lg border text-xs text-center font-bold ${
                darkMode ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-300'
              }`}
            />
            <span className={mutedText}>min</span>
          </div>
          <button
            onClick={onQuickLog}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer transition"
          >
            <Plus className="w-4 h-4" /> Log {cappedIncline}% Walk
          </button>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-2.5">
        <div className={`p-3 rounded-xl text-center ${subCardCls}`}>
          <p className="metric-num text-lg font-extrabold text-indigo-600 dark:text-indigo-400">{workoutLogs.length}</p>
          <p className={`text-[10px] font-semibold ${mutedText}`}>Total Walks ({stats.weekSessions} last 7d)</p>
        </div>
        <div className={`p-3 rounded-xl text-center ${subCardCls}`}>
          <p className="metric-num text-lg font-extrabold text-emerald-600 dark:text-emerald-400">↑{fmtRise(totalLoggedRiseM)}</p>
          <p className={`text-[10px] font-semibold ${mutedText}`}>Total Climb</p>
        </div>
        <div className={`p-3 rounded-xl text-center ${subCardCls}`}>
          <p className="metric-num text-lg font-extrabold text-orange-500">{totalLoggedKcal.toLocaleString()}</p>
          <p className={`text-[10px] font-semibold ${mutedText}`}>Total kcal</p>
        </div>
        <div className={`p-3 rounded-xl text-center ${subCardCls}`}>
          <p className="metric-num text-lg font-extrabold text-sky-600 dark:text-sky-400">{stats.totalMin}</p>
          <p className={`text-[10px] font-semibold ${mutedText}`}>Minutes Climbed</p>
        </div>
        <div className={`col-span-2 lg:col-span-1 p-3 rounded-xl text-center ${subCardCls}`}>
          <p className="metric-num text-lg font-extrabold text-indigo-600 dark:text-indigo-300">{stats.avgGrade.toFixed(1)}%</p>
          <p className={`text-[10px] font-semibold ${mutedText}`}>Avg Grade</p>
        </div>
      </div>

      {/* Milestone Bar */}
      <div className={`p-4 rounded-xl space-y-2.5 ${subCardCls}`}>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
          <span>{nextLandmark.icon} Next Milestone: {nextLandmark.name} ({fmtRise(nextLandmark.meters)})</span>
          <span className="text-emerald-600 dark:text-emerald-400 metric-num">{landmarkPct.toFixed(1)}%</span>
        </div>
        <div className={`w-full h-3 rounded-full overflow-hidden ${darkMode ? 'bg-slate-700' : 'bg-slate-200'}`}>
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-emerald-500 transition-all duration-300"
            style={{ width: `${landmarkPct}%` }}
          />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
          {landmarks.map((lm) => {
            const done = totalLoggedRiseM >= lm.meters;
            return (
              <div
                key={lm.id}
                className={`text-[10px] font-semibold px-2.5 py-1.5 rounded-lg flex items-center justify-between border ${
                  done
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                    : darkMode
                    ? 'bg-slate-900/50 border-slate-700 text-slate-400'
                    : 'bg-white border-slate-200 text-slate-500'
                }`}
              >
                <span>{lm.icon} {lm.name}</span>
                <span>{done ? '✓' : fmtRise(lm.meters)}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Climb Chart + Session List */}
      {workoutLogs.length > 0 ? (
        <div className="space-y-4">
          {chartData.length >= 2 && (
            <div className={`p-4 rounded-xl ${subCardCls}`}>
              <p className="text-xs font-bold mb-2 flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-orange-500" />
                Recent Vertical Climb ({unitSystem === 'imperial' ? 'ft' : 'm'} per session)
              </p>
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 6, right: 8, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#334155' : '#e2e8f0'} />
                    <XAxis dataKey="name" stroke={darkMode ? '#94a3b8' : '#64748b'} fontSize={10.5} />
                    <YAxis stroke={darkMode ? '#94a3b8' : '#64748b'} fontSize={10.5} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: darkMode ? '#0f172a' : '#ffffff',
                        borderColor: darkMode ? '#334155' : '#cbd5e1',
                        borderRadius: '10px',
                        fontSize: '11px'
                      }}
                    />
                    <Bar dataKey="climb" name={`Climb (${unitSystem === 'imperial' ? 'ft' : 'm'})`} fill="#10b981" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold">Recent Logged Sessions</p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleExportCsv}
                className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border flex items-center gap-1 cursor-pointer ${
                  darkMode ? 'bg-slate-800 border-slate-700 hover:bg-slate-700' : 'bg-white border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Download className="w-3 h-3" /> Export CSV
              </button>
              <button
                onClick={onExportJson}
                className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border flex items-center gap-1 cursor-pointer ${
                  darkMode ? 'bg-slate-800 border-slate-700 hover:bg-slate-700' : 'bg-white border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Download className="w-3 h-3" /> Backup JSON
              </button>
              <button
                onClick={() => fileRef.current?.click()}
                className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border flex items-center gap-1 cursor-pointer ${
                  darkMode ? 'bg-slate-800 border-slate-700 hover:bg-slate-700' : 'bg-white border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Upload className="w-3 h-3" /> Restore
              </button>
              <button
                onClick={onClearWorkouts}
                className="text-[11px] text-rose-500 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" /> Clear All
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {workoutLogs.slice(0, 12).map((w) => (
              <div key={w.id} className={`p-3 rounded-xl flex items-center justify-between gap-2 text-xs ${subCardCls}`}>
                <div className="min-w-0">
                  <p className="font-bold truncate">{w.incline}% @ {fmtSpeed(w.speed)} • {w.durationMin}m</p>
                  <p className={`text-[11px] ${mutedText}`}>{w.date} • {w.source}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right">
                    <p className="font-bold text-emerald-600 dark:text-emerald-400">↑{fmtRise(w.verticalM)}</p>
                    <p className={`text-[11px] ${mutedText}`}>{w.kcal} kcal</p>
                  </div>
                  <button
                    onClick={() => onDeleteWorkout(w.id)}
                    aria-label="Delete workout"
                    className="p-1 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className={`text-xs ${mutedText}`}>
            No workouts logged yet — launch the <strong>Guided Walk Timer</strong> in Analyzer or click <strong>Log Walk</strong> above.
          </p>
          <button
            onClick={() => fileRef.current?.click()}
            className={`text-[11px] font-semibold px-3 py-1.5 rounded-lg border flex items-center gap-1.5 cursor-pointer ${
              darkMode ? 'bg-slate-800 border-slate-700 hover:bg-slate-700' : 'bg-white border-slate-200 hover:bg-slate-100'
            }`}
          >
            <Upload className="w-3.5 h-3.5" /> Restore JSON Backup
          </button>
        </div>
      )}

      <input
        ref={fileRef}
        type="file"
        accept="application/json"
        className="hidden"
        onChange={onImportJson}
      />
    </section>
  );
}
