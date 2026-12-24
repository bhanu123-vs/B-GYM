import React, { useMemo } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Bot,
  Calendar,
  CheckCircle2,
  Clock,
  Dumbbell,
  Flame,
  HeartPulse,
  Play,
  Sparkles,
} from 'lucide-react';
import {
  AIRecommendation,
  AppPageId,
  ScheduleOverride,
  UserProfile,
  WeekdayName,
  WorkoutSession,
} from '../types';
import { ServerClockState, getIstDateOffsetIso } from '../hooks/useServerTime';
import {
  MOTIVATIONAL_MESSAGES,
  WEEKDAYS_ORDER,
  WEEKLY_PROGRAM,
  calculateWorkoutDurationBreakdown,
} from '../data/weeklyProgram';
import { EXERCISE_MAP } from '../data/exercises';
import { StreakPointsSummary } from '../utils/streakPoints';

interface HomeDashboardProps {
  clock: ServerClockState;
  profile: UserProfile;
  sessions: WorkoutSession[];
  aiRecommendations: AIRecommendation[];
  scheduleOverrides: ScheduleOverride[];
  streakStats: StreakPointsSummary;
  onNavigate: (page: AppPageId, options?: { exerciseId?: string; previewDay?: WeekdayName }) => void;
  onStartWorkout: () => void;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  clock,
  profile,
  sessions,
  aiRecommendations,
  scheduleOverrides,
  streakStats,
  onNavigate,
  onStartWorkout,
}) => {
  const todayPlan = WEEKLY_PROGRAM[clock.weekday];
  const todaySession = sessions.find((s) => s.dateIso === clock.istDateIso);

  // Rotate motivational message cleanly by date + hour
  const quoteIndex = useMemo(() => {
    const daySeed = clock.istDateIso
      .split('-')
      .reduce((acc, part) => acc + parseInt(part, 10), 0);
    return daySeed % MOTIVATIONAL_MESSAGES.length;
  }, [clock.istDateIso]);

  const durationBreakdown = useMemo(() => {
    const cfgs = todayPlan.exerciseIds.map((id) => {
      const ex = EXERCISE_MAP[id];
      return {
        exerciseId: id,
        setsCount: ex?.defaultSets ?? 3,
        restSeconds: ex?.restSeconds ?? 90,
      };
    });
    return calculateWorkoutDurationBreakdown(cfgs, todayPlan);
  }, [todayPlan]);

  // Defensible MET-based resistance training energy estimate (4.5–5.5 METs × active weight × hours)
  const calorieEstimate = useMemo(() => {
    if (todayPlan.isRestDay || !profile.weightKg || durationBreakdown.totalMin === 0) return null;
    const hours = durationBreakdown.totalMin / 60;
    const low = Math.round(4.0 * profile.weightKg * hours);
    const high = Math.round(5.5 * profile.weightKg * hours);
    return { low, high };
  }, [todayPlan.isRestDay, profile.weightKg, durationBreakdown.totalMin]);

  // Check if yesterday (Asia/Kolkata) was a training day with no logged session and no override
  const yesterdayMissed = useMemo(() => {
    const yesterday = getIstDateOffsetIso(clock.utcMs, -1);
    const yPlan = WEEKLY_PROGRAM[yesterday.weekday];
    if (yPlan.isRestDay) return null;
    const logged = sessions.some((s) => s.dateIso === yesterday.dateIso);
    const overridden = scheduleOverrides.some((o) => o.originalDateIso === yesterday.dateIso);
    if (logged || overridden) return null;
    return {
      dateIso: yesterday.dateIso,
      weekday: yesterday.weekday,
      plan: yPlan,
    };
  }, [clock.utcMs, sessions, scheduleOverrides]);

  // Weekly consistency (last 7 IST calendar days, planned rest day counts cleanly)
  const weeklyConsistency = useMemo(() => {
    let completedTrainingDays = 0;
    let totalTrainingDaysSoFar = 0;
    const todayIdx = WEEKDAYS_ORDER.indexOf(clock.weekday);
    const last7: { dateIso: string; weekday: WeekdayName; status: 'done' | 'rest' | 'missed' | 'upcoming' }[] = [];

    for (let i = 0; i < 7; i++) {
      const dayName = WEEKDAYS_ORDER[i];
      const delta = i - todayIdx;
      const info = getIstDateOffsetIso(clock.utcMs, delta);
      const isRest = WEEKLY_PROGRAM[dayName].isRestDay;
      const hasSession = sessions.some((s) => s.dateIso === info.dateIso && s.status !== 'skipped');

      if (isRest) {
        last7.push({ dateIso: info.dateIso, weekday: dayName, status: 'rest' });
      } else if (hasSession) {
        completedTrainingDays++;
        totalTrainingDaysSoFar++;
        last7.push({ dateIso: info.dateIso, weekday: dayName, status: 'done' });
      } else if (delta < 0) {
        totalTrainingDaysSoFar++;
        last7.push({ dateIso: info.dateIso, weekday: dayName, status: 'missed' });
      } else {
        last7.push({ dateIso: info.dateIso, weekday: dayName, status: 'upcoming' });
      }
    }

    const pct = totalTrainingDaysSoFar > 0 ? Math.round((completedTrainingDays / totalTrainingDaysSoFar) * 100) : 100;
    return { completedTrainingDays, totalTrainingDaysSoFar, pct, last7 };
  }, [clock.utcMs, clock.weekday, sessions]);

  // Transparent recovery status based on recent session overlap
  const recoveryStatus = useMemo(() => {
    const yesterday = getIstDateOffsetIso(clock.utcMs, -1);
    const ySession = sessions.find((s) => s.dateIso === yesterday.dateIso);
    if (todayPlan.isRestDay) {
      return {
        label: 'Scheduled Recovery Day',
        detail: 'Zero mandatory resistance load today. Focus on hydration, sleep, and gentle walking.',
        tone: 'text-emerald-400',
      };
    }
    if (!ySession) {
      return {
        label: 'Fresh Baseline',
        detail: 'No overlapping gym session logged yesterday. Ready for planned training intensity.',
        tone: 'text-cyan-400',
      };
    }
    return {
      label: 'Programmed Split Rotation',
      detail: `Yesterday logged ${ySession.workoutTitle}. Today shifts emphasis to ${todayPlan.muscleFocus.join(' & ')}.`,
      tone: 'text-emerald-400',
    };
  }, [clock.utcMs, sessions, todayPlan]);

  const pendingRecs = aiRecommendations.filter((r) => r.status === 'pending');

  return (
    <div className="space-y-6">
      {/* Missed Workout Prompt Banner (Never forces yesterday into today) */}
      {yesterdayMissed && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <div className="text-sm font-semibold text-amber-200">
                Missed Workout Detected: {yesterdayMissed.plan.title} ({yesterdayMissed.dateIso})
              </div>
              <p className="text-xs text-amber-100/80">
                B GYM will never force yesterday’s lifts into today. Review recovery overlap in the Weekly Calendar to reschedule or skip safely.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('calendar')}
            className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 shrink-0 cursor-pointer whitespace-nowrap"
          >
            Manage Missed Day
          </button>
        </div>
      )}

      {/* Main Hero Section */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-[#0F141B]">
        <img
          src={
            todayPlan.isRestDay
              ? '/src/assets/images/recovery_sanctuary_bg_1797172131827.jpg'
              : clock.weekday === 'Tuesday'
              ? '/src/assets/images/muscular_back_pull_1797173510335.jpg'
              : clock.weekday === 'Saturday' || clock.weekday === 'Thursday'
              ? '/src/assets/images/muscular_arms_curl_1797173509517.jpg'
              : clock.weekday === 'Sunday'
              ? '/src/assets/images/muscular_legs_squat_1797173509535.jpg'
              : '/src/assets/images/muscular_hero_bench_1797173508793.jpg'
          }
          alt={todayPlan.isRestDay ? 'Calm athletic recovery studio' : 'Muscular athlete locked in before training'}
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#07090D] via-[#07090D]/85 to-[#07090D]/40" />

        <div className="relative z-10 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-cyan-400 font-medium">
              <span>{clock.istFormattedDate}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{clock.istFormattedTime} IST</span>
              <span aria-hidden="true">·</span>
              <span>
                {todaySession
                  ? `Status: ${todaySession.status === 'completed' ? 'Completed' : 'Logged'}`
                  : todayPlan.isRestDay
                  ? 'Recovery Day'
                  : 'Ready to Train'}
              </span>
            </div>

            <h1 className="font-display-heading text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-50 leading-none">
              {todayPlan.title}
            </h1>

            <div className="space-y-1">
              <p className="text-sm sm:text-base font-bold tracking-wide text-emerald-400">
                “No Guts No Glory”
              </p>
              <p className="text-xs sm:text-sm text-slate-300 font-medium">
                {todayPlan.isRestDay ? todayPlan.restDayGuidance?.message : MOTIVATIONAL_MESSAGES[quoteIndex]}
              </p>
            </div>

            {/* Unboxed Metadata Row */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-xs text-slate-300 tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-cyan-400" />
                {todayPlan.isRestDay
                  ? 'Optional 20–30 min active recovery'
                  : `Target ${todayPlan.targetDurationRange} (~${durationBreakdown.totalMin} min est.)`}
              </span>
              {!todayPlan.isRestDay && (
                <>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1.5">
                    <Dumbbell className="h-3.5 w-3.5 text-emerald-400" />
                    {todayPlan.exerciseIds.length} Main Exercises
                  </span>
                </>
              )}
              {calorieEstimate && (
                <>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1.5" title="MET-based resistance training estimate using your body weight">
                    <Flame className="h-3.5 w-3.5 text-amber-400" />
                    ~{calorieEstimate.low}–{calorieEstimate.high} kcal est.
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onStartWorkout}
              className="inline-flex items-center gap-2.5 rounded-xl bg-cyan-500 px-6 py-3.5 text-sm font-bold text-slate-950 hover:bg-cyan-400 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Play className="h-4 w-4 fill-current" />
              {todayPlan.isRestDay
                ? 'Open Recovery Guide'
                : todaySession
                ? 'Review / Log Workout'
                : 'START WORKOUT'}
            </button>
          </div>
        </div>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Weekly Consistency Ring */}
        <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-5 flex items-center gap-4">
          <div className="relative h-16 w-16 shrink-0 flex items-center justify-center">
            <svg viewBox="0 0 36 36" className="h-16 w-16 -rotate-90">
              <circle cx="18" cy="18" r="15.5" fill="none" stroke="#1E293B" strokeWidth="3.2" />
              <circle
                cx="18"
                cy="18"
                r="15.5"
                fill="none"
                stroke="#22C55E"
                strokeWidth="3.2"
                strokeDasharray={`${(weeklyConsistency.pct * 97.4) / 100} 97.4`}
                strokeLinecap="round"
              />
            </svg>
            <span className="font-mono text-sm font-bold text-slate-100 tabular-nums">
              {weeklyConsistency.pct}%
            </span>
          </div>
          <div className="space-y-1 min-w-0">
            <div className="text-xs text-slate-400">Weekly Consistency</div>
            <div className="text-base font-bold text-slate-100 tabular-nums">
              {weeklyConsistency.totalTrainingDaysSoFar === 0
                ? 'Week Starting · On Track'
                : `${weeklyConsistency.completedTrainingDays} / ${weeklyConsistency.totalTrainingDaysSoFar} Sessions`}
            </div>
            <div className="flex items-center gap-1 pt-0.5">
              {weeklyConsistency.last7.map((d) => (
                <span
                  key={d.dateIso}
                  title={`${d.weekday}: ${d.status}`}
                  className={`h-2 w-4 rounded-sm ${
                    d.status === 'done'
                      ? 'bg-emerald-400'
                      : d.status === 'rest'
                      ? 'bg-cyan-500/60'
                      : d.status === 'missed'
                      ? 'bg-amber-500/70'
                      : 'bg-slate-800'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Streak Points */}
        <div
          onClick={() => onNavigate('profile')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onNavigate('profile');
            }
          }}
          className="rounded-xl border border-slate-800 hover:border-amber-500/45 bg-[#0F141B] p-5 flex flex-col justify-between gap-2 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-slate-400">Streak Points</span>
            <Flame className="h-4 w-4 text-amber-400" />
          </div>
          <div className="flex items-baseline justify-between gap-2 tabular-nums">
            <span className="text-xl font-bold text-slate-50 font-mono">
              {streakStats.totalPoints.toLocaleString()}
              <span className="text-xs font-sans font-medium text-emerald-400 ml-1">pts</span>
            </span>
            <span className={`text-[11px] font-semibold ${streakStats.rank.tone}`}>
              {streakStats.rank.label}
            </span>
          </div>
          <div className="space-y-1.5">
            <div className="h-1.5 rounded-full bg-[#090D13] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all"
                style={{ width: `${streakStats.rankProgressPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-400 tabular-nums">
              <span>
                {streakStats.currentStreakDays}d streak · Best {streakStats.bestStreakDays}d
              </span>
              <span className="text-emerald-400 font-medium">
                {todayPlan.isRestDay
                  ? 'Protected'
                  : streakStats.todayCompleted
                  ? `+${streakStats.todayEarnedPoints} today`
                  : `+${streakStats.todayPotentialPoints}+ today`}
              </span>
            </div>
          </div>
        </div>

        {/* Recovery Status */}
        <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-5 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">Recovery Status (Estimated)</span>
            <HeartPulse className="h-4 w-4 text-emerald-400" />
          </div>
          <div className={`text-base font-bold ${recoveryStatus.tone}`}>{recoveryStatus.label}</div>
          <p className="text-xs text-slate-400 leading-relaxed">{recoveryStatus.detail}</p>
        </div>

        {/* AI Trainer Insights */}
        <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">AI Personal Trainer</span>
            <Bot className="h-4 w-4 text-cyan-400" />
          </div>
          <div>
            <div className="text-base font-bold text-slate-100 tabular-nums">
              {pendingRecs.length > 0
                ? `${pendingRecs.length} Pending Suggestion${pendingRecs.length > 1 ? 's' : ''}`
                : sessions.length > 0
                ? `${sessions.length} Session${sessions.length > 1 ? 's' : ''} Analyzed`
                : 'Ready to Coach'}
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              {pendingRecs[0]?.title || 'Ask about form, alternatives, or overload progression.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('ai-trainer')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:text-cyan-300 cursor-pointer w-fit"
          >
            Open AI Trainer
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Today's Exercise Cards or Rest Day Guidance */}
      {todayPlan.isRestDay ? (
        <div className="rounded-2xl border border-slate-800 bg-[#0F141B] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display-heading text-2xl font-bold text-slate-50">
                Wednesday Recovery Protocol
              </h2>
              <p className="text-xs text-slate-400">
                Optional active recovery — never mandatory, never penalizes your streak.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('today')}
              className="rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3.5 py-2 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20 cursor-pointer"
            >
              View Full Recovery Checklist
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {todayPlan.restDayGuidance?.optionalActivities.map((act) => (
              <div key={act.title} className="rounded-xl border border-slate-800 bg-[#090D13] p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-emerald-400">{act.duration}</span>
                </div>
                <div className="font-semibold text-sm text-slate-100">{act.title}</div>
                <p className="text-xs text-slate-400 leading-relaxed">{act.detail}</p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display-heading text-2xl font-bold text-slate-50">
                Today’s Planned Exercises
              </h2>
              <p className="text-xs text-slate-400">{todayPlan.rationale}</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('calendar')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-cyan-300 cursor-pointer"
            >
              <Calendar className="h-3.5 w-3.5" />
              Full 7-Day Split
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {todayPlan.exerciseIds.map((exId, idx) => {
              const ex = EXERCISE_MAP[exId];
              if (!ex) return null;
              const loggedEx = todaySession?.exercises.find((e) => e.exerciseId === exId);
              const isDone = loggedEx ? loggedEx.sets.every((s) => s.completed) && loggedEx.sets.length > 0 : false;
              return (
                <div
                  key={ex.id}
                  onClick={() => onNavigate('library', { exerciseId: ex.id })}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onNavigate('library', { exerciseId: ex.id });
                    }
                  }}
                  className="group rounded-xl border border-slate-800 bg-[#0F141B] hover:border-cyan-500/45 p-4 transition-colors cursor-pointer flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span className="font-mono text-cyan-400 font-semibold">0{idx + 1}</span>
                      <span>{ex.muscleGroup}</span>
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-base text-slate-100 group-hover:text-cyan-300 transition-colors">
                        {ex.name}
                      </h3>
                      {isDone && <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />}
                    </div>
                    <p className="text-xs text-slate-400">{ex.targetRegion}</p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-xs tabular-nums">
                    <span className="text-slate-300 font-medium">
                      {ex.defaultSets} sets × {ex.repRange}
                    </span>
                    <span className="text-cyan-400 group-hover:translate-x-0.5 transition-transform inline-flex items-center gap-1">
                      3D & Guide
                      <ArrowRight className="h-3 w-3" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Muscular Motivation Gallery */}
      <div className="space-y-3 pt-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display-heading text-2xl font-bold text-slate-50">
              Iron Discipline — Daily Motivation
            </h2>
            <p className="text-xs text-slate-400">
              Discipline beats motivation. Pick a focus area to inspect 3D green-highlighted muscle mechanics.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('anatomy')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-green-400 hover:text-green-300 cursor-pointer"
          >
            Open 3D Muscle Anatomy
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[
            {
              title: 'Chest & Power Pressing',
              quote: 'Every rep counts. Control the stretch, drive the press.',
              img: '/src/assets/images/muscular_hero_bench_1797173508793.jpg',
              exerciseId: 'incline_dumbbell_press',
            },
            {
              title: 'Back Width & Density',
              quote: 'Build a thick, resilient back one strict pull at a time.',
              img: '/src/assets/images/muscular_back_pull_1797173510335.jpg',
              exerciseId: 'lat_pulldowns',
            },
            {
              title: 'Arms & Shoulder Cap',
              quote: 'Zero ego momentum—pure tension through the target fibers.',
              img: '/src/assets/images/muscular_arms_curl_1797173509517.jpg',
              exerciseId: 'incline_dumbbell_curls',
            },
            {
              title: 'Lower-Body Foundation',
              quote: 'Strength starts from the ground up. Own every depth.',
              img: '/src/assets/images/muscular_legs_squat_1797173509535.jpg',
              exerciseId: 'barbell_back_squats',
            },
          ].map((card) => (
            <div
              key={card.title}
              onClick={() => onNavigate('library', { exerciseId: card.exerciseId })}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onNavigate('library', { exerciseId: card.exerciseId });
                }
              }}
              className="group relative h-52 rounded-xl overflow-hidden border border-slate-800 hover:border-green-500/50 cursor-pointer transition-colors"
            >
              <img
                src={card.img}
                alt={card.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#07090D] via-[#07090D]/55 to-transparent" />
              <div className="absolute bottom-3 left-3.5 right-3.5 space-y-1">
                <div className="text-sm font-bold text-slate-50 group-hover:text-green-300 transition-colors">
                  {card.title}
                </div>
                <p className="text-[11px] text-slate-300 leading-snug">{card.quote}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
