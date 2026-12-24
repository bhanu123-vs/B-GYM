import React, { useEffect, useMemo, useState } from 'react';
import { BarChart3, Calendar, Dumbbell, Flame, Play, Scale, TrendingUp } from 'lucide-react';
import { AppPageId, BodyWeightLog, MuscleGroupId, WorkoutSession } from '../types';
import { ALL_EXERCISES, MUSCLE_GROUPS } from '../data/exercises';
import { ServerClockState, getIstDateOffsetIso } from '../hooks/useServerTime';
import { StreakPointsSummary } from '../utils/streakPoints';

interface ProgressAnalyticsPageProps {
  clock: ServerClockState;
  sessions: WorkoutSession[];
  weightLogs: BodyWeightLog[];
  streakStats: StreakPointsSummary;
  onNavigate: (page: AppPageId) => void;
}

function estimateOneRm(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weightKg * 10) / 10;
  return Math.round(weightKg * (1 + reps / 30) * 10) / 10;
}

export const ProgressAnalyticsPage: React.FC<ProgressAnalyticsPageProps> = ({
  clock,
  sessions,
  weightLogs,
  streakStats,
  onNavigate,
}) => {
  const loggedExerciseOptions = useMemo(() => {
    const ids = new Map<string, string>();
    for (const s of sessions) {
      for (const ex of s.exercises) {
        if (!ex.skipped && ex.sets.some((set) => set.completed)) {
          ids.set(ex.exerciseId, ex.exerciseName);
        }
      }
    }
    if (ids.size === 0) {
      return ALL_EXERCISES.slice(0, 6).map((ex) => ({ id: ex.id, name: ex.name }));
    }
    return Array.from(ids.entries()).map(([id, name]) => ({ id, name }));
  }, [sessions]);

  const [selectedExerciseId, setSelectedExerciseId] = useState<string>(
    loggedExerciseOptions[0]?.id || ''
  );

  useEffect(() => {
    if (
      loggedExerciseOptions.length > 0 &&
      !loggedExerciseOptions.some((opt) => opt.id === selectedExerciseId)
    ) {
      setSelectedExerciseId(loggedExerciseOptions[0].id);
    }
  }, [loggedExerciseOptions, selectedExerciseId]);

  // Weekly volume across the last 8 weeks (7-day buckets ending today in IST)
  const weeklyVolumeBuckets = useMemo(() => {
    const buckets: { label: string; volumeKg: number; workouts: number }[] = [];
    for (let w = 7; w >= 0; w--) {
      const startDelta = -(w * 7 + 6);
      const endDelta = -(w * 7);
      const startIso = getIstDateOffsetIso(clock.utcMs, startDelta).dateIso;
      const endIso = getIstDateOffsetIso(clock.utcMs, endDelta).dateIso;

      const matched = sessions.filter(
        (s) => s.status !== 'skipped' && s.dateIso >= startIso && s.dateIso <= endIso
      );
      const volumeKg = matched.reduce((acc, s) => acc + s.totalVolumeKg, 0);
      buckets.push({
        label: w === 0 ? 'This Wk' : `-${w}w`,
        volumeKg,
        workouts: matched.length,
      });
    }
    return buckets;
  }, [clock.utcMs, sessions]);

  // Period Comparison: Last 7 days vs Previous 7 days & Last 30 days vs Previous 30 days
  const comparisons = useMemo(() => {
    const d7Start = getIstDateOffsetIso(clock.utcMs, -6).dateIso;
    const d14Start = getIstDateOffsetIso(clock.utcMs, -13).dateIso;
    const d30Start = getIstDateOffsetIso(clock.utcMs, -29).dateIso;
    const d60Start = getIstDateOffsetIso(clock.utcMs, -59).dateIso;

    const activeSessions = sessions.filter((s) => s.status !== 'skipped');

    const thisWeek = activeSessions.filter((s) => s.dateIso >= d7Start);
    const prevWeek = activeSessions.filter(
      (s) => s.dateIso >= d14Start && s.dateIso < d7Start
    );

    const thisMonth = activeSessions.filter((s) => s.dateIso >= d30Start);
    const prevMonth = activeSessions.filter(
      (s) => s.dateIso >= d60Start && s.dateIso < d30Start
    );

    const sumVol = (arr: WorkoutSession[]) =>
      arr.reduce((acc, s) => acc + s.totalVolumeKg, 0);

    return {
      thisWeekCount: thisWeek.length,
      prevWeekCount: prevWeek.length,
      thisWeekVol: sumVol(thisWeek),
      prevWeekVol: sumVol(prevWeek),
      thisMonthCount: thisMonth.length,
      prevMonthCount: prevMonth.length,
      thisMonthVol: sumVol(thisMonth),
      prevMonthVol: sumVol(prevMonth),
    };
  }, [clock.utcMs, sessions]);

  // Muscle Group Set Frequency across all logged sessions
  const muscleVolumeDistribution = useMemo(() => {
    const counts: Record<MuscleGroupId, number> = {
      Chest: 0,
      Back: 0,
      Shoulders: 0,
      Biceps: 0,
      Triceps: 0,
      Forearms: 0,
      Quadriceps: 0,
      Hamstrings: 0,
      Glutes: 0,
      Calves: 0,
      'Abs/Core': 0,
    };

    for (const s of sessions) {
      if (s.status === 'skipped') continue;
      for (const ex of s.exercises) {
        if (ex.skipped) continue;
        const completed = ex.sets.filter((set) => set.completed).length;
        if (counts[ex.muscleGroup] !== undefined) {
          counts[ex.muscleGroup] += completed;
        }
      }
    }

    const maxSets = Math.max(1, ...Object.values(counts));
    return MUSCLE_GROUPS.map((mg) => ({
      muscleGroup: mg,
      sets: counts[mg],
      pct: Math.round((counts[mg] / maxSets) * 100),
    }));
  }, [sessions]);

  // Per-Exercise Strength Progression (chronological)
  const exerciseProgression = useMemo(() => {
    if (!selectedExerciseId) return [];
    const points: { dateIso: string; topWeightKg: number; bestEst1Rm: number; volumeKg: number }[] = [];
    const chrono = [...sessions].sort((a, b) => a.dateIso.localeCompare(b.dateIso));
    for (const s of chrono) {
      const found = s.exercises.find(
        (ex) => ex.exerciseId === selectedExerciseId && !ex.skipped
      );
      if (!found) continue;
      const doneSets = found.sets.filter((st) => st.completed);
      if (doneSets.length === 0) continue;

      let topWeight = 0;
      let best1Rm = 0;
      let vol = 0;
      for (const st of doneSets) {
        if (st.weightKg > topWeight) topWeight = st.weightKg;
        const est = estimateOneRm(st.weightKg, st.reps);
        if (est > best1Rm) best1Rm = est;
        vol += st.weightKg * st.reps;
      }
      points.push({
        dateIso: s.dateIso,
        topWeightKg: topWeight,
        bestEst1Rm: best1Rm,
        volumeKg: vol,
      });
    }
    return points;
  }, [sessions, selectedExerciseId]);

  const maxWeeklyVol = Math.max(1, ...weeklyVolumeBuckets.map((b) => b.volumeKg));

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-800/80 pb-4">
        <div className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
          Performance Telemetry
        </div>
        <h1 className="font-display-heading text-3xl sm:text-4xl font-bold tracking-tight text-slate-50 mt-1">
          Progress Analytics
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          All volume, strength, consistency, and body-weight charts are computed strictly from your recorded sessions.
        </p>
      </div>

      {/* Period Comparison Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-4 space-y-1">
          <div className="text-xs text-slate-400">Last 7 Days Sessions</div>
          <div className="text-2xl font-bold text-slate-50 tabular-nums">
            {comparisons.thisWeekCount}
          </div>
          <div className="text-[11px] text-slate-400 tabular-nums">
            Previous 7 days: {comparisons.prevWeekCount}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-4 space-y-1">
          <div className="text-xs text-slate-400">Last 7 Days Volume</div>
          <div className="text-2xl font-bold text-cyan-400 tabular-nums">
            {comparisons.thisWeekVol.toLocaleString()} kg
          </div>
          <div className="text-[11px] text-slate-400 tabular-nums">
            Previous 7 days: {comparisons.prevWeekVol.toLocaleString()} kg
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-4 space-y-1">
          <div className="text-xs text-slate-400">Last 30 Days Sessions</div>
          <div className="text-2xl font-bold text-emerald-400 tabular-nums">
            {comparisons.thisMonthCount}
          </div>
          <div className="text-[11px] text-slate-400 tabular-nums">
            Previous 30 days: {comparisons.prevMonthCount}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-4 space-y-1">
          <div className="text-xs text-slate-400">Last 30 Days Volume</div>
          <div className="text-2xl font-bold text-slate-50 tabular-nums">
            {comparisons.thisMonthVol.toLocaleString()} kg
          </div>
          <div className="text-[11px] text-slate-400 tabular-nums">
            Previous 30 days: {comparisons.prevMonthVol.toLocaleString()} kg
          </div>
        </div>
      </div>

      {/* Streak Points Banner */}
      <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-xl border border-amber-500/35 bg-amber-500/10 flex items-center justify-center shrink-0">
            <Flame className="h-5 w-5 text-amber-400" />
          </div>
          <div className="space-y-0.5 tabular-nums">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-base font-bold font-mono text-emerald-400">
                {streakStats.totalPoints.toLocaleString()} Streak Points
              </span>
              <span className={`text-xs font-semibold ${streakStats.rank.tone}`}>
                · {streakStats.rank.label}
              </span>
            </div>
            <div className="text-xs text-slate-400">
              {streakStats.currentStreakDays}-day streak (best {streakStats.bestStreakDays}d) · +{streakStats.thisWeekPoints.toLocaleString()} pts in last 7 days
            </div>
          </div>
        </div>
        <div className="md:w-64 space-y-1 shrink-0">
          <div className="flex items-center justify-between text-[11px] text-slate-400 tabular-nums">
            <span>{streakStats.rankProgressPct}% to next rank</span>
            <span>
              {streakStats.nextRank
                ? `${streakStats.pointsToNextRank.toLocaleString()} pts left`
                : 'Max rank'}
            </span>
          </div>
          <div className="h-2 rounded-full bg-[#090D13] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all"
              style={{ width: `${streakStats.rankProgressPct}%` }}
            />
          </div>
        </div>
      </div>

      {sessions.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-10 text-center space-y-3">
          <BarChart3 className="h-8 w-8 text-slate-500 mx-auto" />
          <h3 className="text-base font-bold text-slate-200">
            Waiting for Your First Logged Workout
          </h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Analytics populate automatically as soon as you record sets and weights during training. No sample or synthetic numbers are injected.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('today')}
            className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-cyan-400 cursor-pointer"
          >
            <Play className="h-3.5 w-3.5" />
            Start Today&apos;s Workout
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* 8-Week Volume Bar Chart */}
          <div className="xl:col-span-7 rounded-xl border border-slate-800 bg-[#0F141B] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-cyan-400" />
                  8-Week Training Volume (kg)
                </h2>
                <p className="text-xs text-slate-400">
                  Total load × reps across rolling 7-day windows
                </p>
              </div>
            </div>

            <div className="h-52 flex items-end gap-2 pt-4">
              {weeklyVolumeBuckets.map((b) => {
                const heightPct = Math.round((b.volumeKg / maxWeeklyVol) * 100);
                return (
                  <div
                    key={b.label}
                    className="flex-1 flex flex-col items-center justify-end h-full gap-1.5"
                  >
                    <div className="text-[10px] text-slate-400 tabular-nums">
                      {b.volumeKg > 0 ? `${Math.round(b.volumeKg / 100) / 10}k` : '0'}
                    </div>
                    <div className="w-full flex-1 flex items-end bg-[#090D13] rounded-md overflow-hidden p-1">
                      <div
                        className="w-full rounded-sm bg-gradient-to-t from-cyan-600 to-cyan-400 transition-all"
                        style={{ height: `${Math.max(b.volumeKg > 0 ? 6 : 0, heightPct)}%` }}
                        title={`${b.label}: ${b.volumeKg.toLocaleString()} kg (${b.workouts} workouts)`}
                      />
                    </div>
                    <div className="text-[11px] text-slate-400">{b.label}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Muscle-Group Set Distribution */}
          <div className="xl:col-span-5 rounded-xl border border-slate-800 bg-[#0F141B] p-5 space-y-4">
            <div>
              <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                <Dumbbell className="h-4 w-4 text-emerald-400" />
                Completed Sets by Muscle Group
              </h2>
              <p className="text-xs text-slate-400">
                Cumulative recorded working sets across all sessions
              </p>
            </div>

            <div className="space-y-2.5">
              {muscleVolumeDistribution.map((row) => (
                <div key={row.muscleGroup} className="space-y-1">
                  <div className="flex items-center justify-between text-xs tabular-nums">
                    <span className="text-slate-300 font-medium">{row.muscleGroup}</span>
                    <span className="text-slate-400">{row.sets} sets</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#090D13] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{ width: `${row.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Per-Exercise Strength Progression */}
          <div className="xl:col-span-7 rounded-xl border border-slate-800 bg-[#0F141B] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-cyan-400" />
                  Exercise Strength Progression
                </h2>
                <p className="text-xs text-slate-400">
                  Top working weight &amp; estimated 1RM (Epley formula)
                </p>
              </div>
              <select
                value={selectedExerciseId}
                onChange={(e) => setSelectedExerciseId(e.target.value)}
                aria-label="Select exercise for strength graph"
                className="rounded-lg border border-slate-700 bg-[#090D13] px-3 py-2 text-xs text-slate-200 max-w-xs focus:border-cyan-500 focus:outline-none"
              >
                {loggedExerciseOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.name}
                  </option>
                ))}
              </select>
            </div>

            {exerciseProgression.length === 0 ? (
              <div className="rounded-lg border border-slate-800 bg-[#090D13] p-6 text-center text-xs text-slate-400">
                No completed sets logged for this exercise yet.
              </div>
            ) : (
              <div className="space-y-3">
                <svg
                  viewBox="0 0 500 160"
                  className="w-full h-44 rounded-lg border border-slate-800 bg-[#090D13]"
                  role="img"
                  aria-label="Exercise strength progression chart"
                >
                  {(() => {
                    const maxVal = Math.max(
                      1,
                      ...exerciseProgression.map((p) => p.bestEst1Rm)
                    );
                    const minVal = Math.min(
                      ...exerciseProgression.map((p) => p.topWeightKg)
                    );
                    const pad = Math.max(5, (maxVal - minVal) * 0.2);
                    const yMax = maxVal + pad;
                    const yMin = Math.max(0, minVal - pad);
                    const span = Math.max(1, yMax - yMin);

                    const toX = (idx: number) =>
                      exerciseProgression.length === 1
                        ? 250
                        : 36 + (idx / (exerciseProgression.length - 1)) * 428;
                    const toY = (val: number) => 134 - ((val - yMin) / span) * 108;

                    const weightPts = exerciseProgression
                      .map((p, i) => `${toX(i)},${toY(p.topWeightKg)}`)
                      .join(' ');
                    const rmPts = exerciseProgression
                      .map((p, i) => `${toX(i)},${toY(p.bestEst1Rm)}`)
                      .join(' ');

                    return (
                      <>
                        <line x1="32" y1="26" x2="468" y2="26" stroke="#1e293b" strokeDasharray="3 3" />
                        <line x1="32" y1="80" x2="468" y2="80" stroke="#1e293b" strokeDasharray="3 3" />
                        <line x1="32" y1="134" x2="468" y2="134" stroke="#1e293b" />
                        {exerciseProgression.length > 1 && (
                          <>
                            <polyline
                              fill="none"
                              stroke="#06B6D4"
                              strokeWidth="2.5"
                              points={weightPts}
                            />
                            <polyline
                              fill="none"
                              stroke="#22C55E"
                              strokeWidth="2"
                              strokeDasharray="4 3"
                              points={rmPts}
                            />
                          </>
                        )}
                        {exerciseProgression.map((p, i) => (
                          <g key={`${p.dateIso}-${i}`}>
                            <circle cx={toX(i)} cy={toY(p.topWeightKg)} r="4" fill="#06B6D4" />
                            <circle cx={toX(i)} cy={toY(p.bestEst1Rm)} r="3.5" fill="#22C55E" />
                          </g>
                        ))}
                      </>
                    );
                  })()}
                </svg>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 tabular-nums">
                  <div className="flex items-center gap-4">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-cyan-400" />
                      Top Weight (kg)
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                      Est. 1RM (kg)
                    </span>
                  </div>
                  <span>
                    Latest:{' '}
                    <strong className="text-slate-100">
                      {exerciseProgression[exerciseProgression.length - 1].topWeightKg} kg
                    </strong>{' '}
                    (Est. 1RM{' '}
                    {exerciseProgression[exerciseProgression.length - 1].bestEst1Rm} kg)
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Body Weight Trend */}
          <div className="xl:col-span-5 rounded-xl border border-slate-800 bg-[#0F141B] p-5 space-y-4">
            <div>
              <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                <Scale className="h-4 w-4 text-cyan-400" />
                Body Weight Progression
              </h2>
              <p className="text-xs text-slate-400">
                Periodic check-ins logged on your Profile page
              </p>
            </div>

            {weightLogs.length === 0 ? (
              <div className="rounded-lg border border-slate-800 bg-[#090D13] p-6 text-center space-y-2">
                <div className="text-xs text-slate-400">
                  No weight check-ins logged yet.
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('profile')}
                  className="rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-300 cursor-pointer"
                >
                  Log Body Weight in Profile
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {[...weightLogs].reverse().map((w) => (
                    <div
                      key={w.id}
                      className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#090D13] px-3 py-2 text-xs tabular-nums"
                    >
                      <span className="text-slate-400">{w.dateIso}</span>
                      <span className="font-bold text-slate-100">{w.weightKg} kg</span>
                      <span className="text-slate-500 truncate max-w-[140px]">
                        {w.note || '—'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
