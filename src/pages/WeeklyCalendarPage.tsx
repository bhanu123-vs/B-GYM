import React, { useMemo, useState } from 'react';
import { AlertTriangle, Bot, Calendar as CalendarIcon, CheckCircle2, Clock, ArrowRight } from 'lucide-react';
import { ScheduleOverride, WeekdayName, WorkoutSession } from '../types';
import { ServerClockState, getIstDateOffsetIso } from '../hooks/useServerTime';
import { WEEKDAYS_ORDER, WEEKLY_PROGRAM } from '../data/weeklyProgram';
import { EXERCISE_MAP } from '../data/exercises';
import { RescheduleAdviceResult, fetchRescheduleAdvice } from '../services/aiService';

interface WeeklyCalendarPageProps {
  clock: ServerClockState;
  sessions: WorkoutSession[];
  scheduleOverrides: ScheduleOverride[];
  preferredDurationMin: number;
  onSaveOverride: (ov: ScheduleOverride) => Promise<void>;
  onOpenExercise: (exerciseId: string) => void;
  onGoToToday: () => void;
}

export const WeeklyCalendarPage: React.FC<WeeklyCalendarPageProps> = ({
  clock,
  sessions,
  scheduleOverrides,
  preferredDurationMin,
  onSaveOverride,
  onOpenExercise,
  onGoToToday,
}) => {
  const [selectedDay, setSelectedDay] = useState<WeekdayName>(clock.weekday);
  const [rescheduleLoading, setRescheduleLoading] = useState(false);
  const [advice, setAdvice] = useState<{
    missedDateIso: string;
    missedDay: WeekdayName;
    data: RescheduleAdviceResult;
  } | null>(null);
  const [adviceError, setAdviceError] = useState<string | null>(null);

  const todayIdx = WEEKDAYS_ORDER.indexOf(clock.weekday);

  const weekCards = useMemo(() => {
    return WEEKDAYS_ORDER.map((day, idx) => {
      const delta = idx - todayIdx;
      const dateInfo = getIstDateOffsetIso(clock.utcMs, delta);
      const plan = WEEKLY_PROGRAM[day];
      const session = sessions.find((s) => s.dateIso === dateInfo.dateIso);
      const override = scheduleOverrides.find((o) => o.originalDateIso === dateInfo.dateIso);
      const isMissed = !plan.isRestDay && delta < 0 && !session && !override;

      return {
        day,
        delta,
        dateIso: dateInfo.dateIso,
        plan,
        session,
        override,
        isMissed,
      };
    });
  }, [clock.utcMs, todayIdx, sessions, scheduleOverrides]);

  const previewPlan = WEEKLY_PROGRAM[selectedDay];

  const handleEvaluateMissed = async (missedDay: WeekdayName, missedDateIso: string) => {
    setRescheduleLoading(true);
    setAdviceError(null);
    try {
      const upcoming = weekCards
        .filter((c) => c.delta >= 0)
        .map((c) => ({
          day: c.day,
          title: c.plan.title,
          muscleFocus: c.plan.muscleFocus,
        }));
      const res = await fetchRescheduleAdvice({
        missedDay,
        missedTitle: WEEKLY_PROGRAM[missedDay].title,
        currentDay: clock.weekday,
        upcomingSchedule: upcoming,
        recentSessions: sessions,
        availableMinutes: preferredDurationMin,
      });
      setAdvice({ missedDateIso, missedDay, data: res });
    } catch (err) {
      setAdviceError(err instanceof Error ? err.message : 'Unable to evaluate recovery schedule');
    } finally {
      setRescheduleLoading(false);
    }
  };

  const handleApplyOverride = async (
    missedDay: WeekdayName,
    missedDateIso: string,
    action: 'rescheduled' | 'skipped',
    targetDateIso: string,
    reason: string
  ) => {
    await onSaveOverride({
      id: `ov_${missedDateIso}_${Date.now()}`,
      userId: 'local-athlete',
      originalDateIso: missedDateIso,
      targetDateIso,
      workoutDay: missedDay,
      action,
      reason,
      createdAt: new Date().toISOString(),
    });
    setAdvice(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h1 className="font-display-heading text-3xl sm:text-4xl font-extrabold text-slate-50">
            Weekly Workout Calendar
          </h1>
          <p className="text-xs text-slate-400">
            Today in India (Asia/Kolkata): <strong className="text-cyan-400">{clock.weekday}</strong> · {clock.istFormattedDate}. Preview any day without changing today’s live schedule.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToToday}
          className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-cyan-400 cursor-pointer"
        >
          Go to Today’s Session
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* 7-Day Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
        {weekCards.map((c) => {
          const isToday = c.day === clock.weekday;
          const isSelected = c.day === selectedDay;
          return (
            <div
              key={c.day}
              onClick={() => setSelectedDay(c.day)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedDay(c.day);
                }
              }}
              className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 transition-colors cursor-pointer ${
                isSelected
                  ? 'border-cyan-400 bg-cyan-500/10'
                  : isToday
                  ? 'border-emerald-500/50 bg-[#0F141B]'
                  : 'border-slate-800 bg-[#0F141B] hover:border-slate-700'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className={isToday ? 'font-bold text-emerald-400' : 'text-slate-400'}>
                    {isToday ? 'TODAY' : c.day.slice(0, 3).toUpperCase()}
                  </span>
                  <span className="font-mono text-slate-500 tabular-nums">{c.dateIso.slice(5)}</span>
                </div>
                <div className="font-semibold text-sm text-slate-100 leading-snug">
                  {c.plan.shortLabel}
                </div>
                <div className="text-[11px] text-slate-400">
                  {c.plan.isRestDay ? 'Recovery' : `${c.plan.exerciseIds.length} exercises`}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800/80 text-[11px]">
                {c.session ? (
                  <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Logged
                  </span>
                ) : c.override ? (
                  <span className="text-cyan-400 font-medium capitalize">{c.override.action}</span>
                ) : c.isMissed ? (
                  <span className="inline-flex items-center gap-1 text-amber-400 font-semibold">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Missed
                  </span>
                ) : c.plan.isRestDay ? (
                  <span className="text-emerald-300">Rest & Adapt</span>
                ) : (
                  <span className="text-slate-500">Scheduled</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Missed Workout Recovery Manager */}
      {weekCards.some((c) => c.isMissed) && (
        <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-5 space-y-3">
          <div className="flex items-center gap-2 text-amber-300 font-semibold text-sm">
            <AlertTriangle className="h-4 w-4" />
            <span>Missed Workout Management (Protects Weekly Recovery)</span>
          </div>
          <div className="space-y-2.5">
            {weekCards
              .filter((c) => c.isMissed)
              .map((m) => (
                <div
                  key={m.dateIso}
                  className="rounded-lg border border-amber-500/30 bg-[#090D13] p-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="text-xs">
                    <div className="font-semibold text-slate-100">
                      {m.plan.title} ({m.dateIso})
                    </div>
                    <div className="text-slate-400 mt-0.5">
                      Never stack missed lifts blindly onto today. Evaluate muscle overlap or skip cleanly.
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={rescheduleLoading}
                      onClick={() => void handleEvaluateMissed(m.day, m.dateIso)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-cyan-400 cursor-pointer"
                    >
                      <Bot className="h-3.5 w-3.5" />
                      {rescheduleLoading ? 'Evaluating...' : 'AI Recovery Check'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void handleApplyOverride(
                          m.day,
                          m.dateIso,
                          'skipped',
                          m.dateIso,
                          'Skipped cleanly to protect weekly recovery and avoid overlapping fatigue.'
                        )
                      }
                      className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
                    >
                      Skip Cleanly
                    </button>
                  </div>
                </div>
              ))}
          </div>

          {adviceError && <p className="text-xs text-red-400">{adviceError}</p>}

          {advice && (
            <div className="rounded-xl border border-cyan-500/40 bg-[#0F141B] p-4 space-y-2.5 text-xs">
              <div className="font-semibold text-cyan-300">
                AI Coach Recommendation for Missed {advice.missedDay}: {advice.data.recommendedAction.toUpperCase()}
              </div>
              <p className="text-slate-200 leading-relaxed">{advice.data.recoveryReasoning}</p>
              <p className="text-amber-300">{advice.data.fatigueOverlapWarning}</p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const suggestedCard = weekCards.find(
                      (c) => c.day.toLowerCase() === (advice.data.suggestedTargetDay || '').toLowerCase()
                    );
                    const targetDateIso =
                      advice.data.recommendedAction === 'reschedule'
                        ? suggestedCard?.dateIso || clock.istDateIso
                        : advice.missedDateIso;
                    void handleApplyOverride(
                      advice.missedDay,
                      advice.missedDateIso,
                      advice.data.recommendedAction === 'reschedule' ? 'rescheduled' : 'skipped',
                      targetDateIso,
                      advice.data.recoveryReasoning
                    );
                  }}
                  className="rounded-lg bg-emerald-500 px-3.5 py-1.5 font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                >
                  Confirm & Record Adjustment
                </button>
                <button
                  type="button"
                  onClick={() => setAdvice(null)}
                  className="rounded-lg border border-slate-700 px-3 py-1.5 text-slate-300 cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Selected Day Preview */}
      <div className="rounded-2xl border border-slate-800 bg-[#0F141B] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div>
            <div className="text-xs text-cyan-400 font-medium">
              {selectedDay === clock.weekday ? 'Active Today' : 'Schedule Preview'} · {previewPlan.targetDurationRange}
            </div>
            <h2 className="font-display-heading text-2xl sm:text-3xl font-bold text-slate-50">
              {previewPlan.title}
            </h2>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs text-slate-400">
            <Clock className="h-3.5 w-3.5 text-cyan-400" />
            <span>{previewPlan.isRestDay ? 'Recovery Protocol' : `${previewPlan.exerciseIds.length} Main Exercises`}</span>
          </div>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">{previewPlan.rationale}</p>

        {previewPlan.isRestDay && previewPlan.restDayGuidance ? (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">
            “{previewPlan.restDayGuidance.message}”
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {previewPlan.exerciseIds.map((id, i) => {
              const ex = EXERCISE_MAP[id];
              if (!ex) return null;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onOpenExercise(id)}
                  className="text-left rounded-xl border border-slate-800 bg-[#090D13] hover:border-cyan-500/45 p-3.5 transition-colors cursor-pointer"
                >
                  <div className="text-[11px] text-cyan-400 font-mono">
                    0{i + 1} · {ex.muscleGroup}
                  </div>
                  <div className="font-semibold text-sm text-slate-100 mt-0.5">{ex.name}</div>
                  <div className="text-xs text-slate-400 mt-1 tabular-nums">
                    {ex.defaultSets} sets × {ex.repRange} · {ex.restSeconds}s rest
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
