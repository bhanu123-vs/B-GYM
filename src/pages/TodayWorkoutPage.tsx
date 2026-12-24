import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Droplets,
  Dumbbell,
  Flag,
  Moon,
  Plus,
  SkipForward,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  AIRecommendation,
  Exercise,
  LoggedExercisePerformance,
  ReplacementRecord,
  UserProfile,
  WorkoutSession,
} from '../types';
import { ServerClockState } from '../hooks/useServerTime';
import {
  WEEKLY_PROGRAM,
  calculateWorkoutDurationBreakdown,
} from '../data/weeklyProgram';
import { EXERCISE_MAP, getExerciseAlternatives } from '../data/exercises';
import {
  loadActiveWorkoutDraft,
  saveActiveWorkoutDraft,
} from '../services/storageService';
import { SessionAnalysisResult, analyzeCompletedSession } from '../services/aiService';
import { RestTimerBar } from '../components/RestTimerBar';
import { ThreeAnatomyViewer } from '../components/ThreeAnatomyViewer';
import { ExerciseMotionPlayer } from '../components/ExerciseMotionPlayer';
import { TechniqueAnalysisPanel } from '../components/TechniqueAnalysisPanel';

interface TodayWorkoutPageProps {
  clock: ServerClockState;
  profile: UserProfile;
  sessions: WorkoutSession[];
  onSaveSession: (session: WorkoutSession) => Promise<void>;
  onSaveRecommendations: (recs: Omit<AIRecommendation, 'id' | 'userId' | 'createdAt'>[]) => Promise<void>;
  onAskAITrainer: (exercise?: Exercise) => void;
}

function parseDefaultReps(repRange: string): number {
  const match = repRange.match(/\d+/);
  return match ? parseInt(match[0], 10) : 10;
}

function getLastWeightForExercise(exerciseId: string, sessions: WorkoutSession[]): number {
  for (const s of sessions) {
    const found = s.exercises.find((e) => e.exerciseId === exerciseId);
    if (found && found.sets.length > 0) {
      const completed = found.sets.filter((st) => st.completed);
      if (completed.length > 0) return completed[0].weightKg;
      return found.sets[0].weightKg;
    }
  }
  return 10;
}

export const TodayWorkoutPage: React.FC<TodayWorkoutPageProps> = ({
  clock,
  profile,
  sessions,
  onSaveSession,
  onSaveRecommendations,
  onAskAITrainer,
}) => {
  const plan = WEEKLY_PROGRAM[clock.weekday];

  const [exercisesState, setExercisesState] = useState<LoggedExercisePerformance[]>(() => {
    const draft = loadActiveWorkoutDraft(clock.istDateIso);
    if (draft && draft.exercises.length > 0) return draft.exercises;

    return plan.exerciseIds.map((id) => {
      const ex = EXERCISE_MAP[id];
      const lastWeight = getLastWeightForExercise(id, sessions);
      const defaultReps = parseDefaultReps(ex?.repRange || '10');
      return {
        exerciseId: id,
        exerciseName: ex?.name || id,
        muscleGroup: ex?.muscleGroup || 'Chest',
        targetRepRange: ex?.repRange || '8–12',
        restSeconds: ex?.restSeconds || profile.defaultRestSec || 90,
        skipped: false,
        sets: Array.from({ length: ex?.defaultSets || 3 }, (_, idx) => ({
          setNumber: idx + 1,
          weightKg: lastWeight,
          reps: defaultReps,
          completed: false,
        })),
      };
    });
  });

  const [replacements, setReplacements] = useState<ReplacementRecord[]>(() => {
    return loadActiveWorkoutDraft(clock.istDateIso)?.replacements || [];
  });
  const [activeIndex, setActiveIndex] = useState<number>(() => {
    return loadActiveWorkoutDraft(clock.istDateIso)?.activeIndex || 0;
  });
  const [startedAtMs, setStartedAtMs] = useState<number>(() => {
    return loadActiveWorkoutDraft(clock.istDateIso)?.startedAtMs || Date.now();
  });
  const [sessionNotes, setSessionNotes] = useState<string>(() => {
    return loadActiveWorkoutDraft(clock.istDateIso)?.notes || '';
  });

  const [showWarmup, setShowWarmup] = useState(false);
  const [showCooldown, setShowCooldown] = useState(false);
  const [visualTab, setVisualTab] = useState<'anatomy' | 'motion' | 'technique'>('anatomy');
  const [restTrigger, setRestTrigger] = useState(0);
  const [activeRestSec, setActiveRestSec] = useState(profile.defaultRestSec || 90);
  const [switchModalOpen, setSwitchModalOpen] = useState(false);
  const [finishModalOpen, setFinishModalOpen] = useState(false);
  const [completedSummary, setCompletedSummary] = useState<WorkoutSession | null>(null);
  const [sorenessRating, setSorenessRating] = useState(2);
  const [energyRating, setEnergyRating] = useState(4);
  const [aiAnalysis, setAiAnalysis] = useState<SessionAnalysisResult | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Rest day interactive checklist
  const [recoveryChecks, setRecoveryChecks] = useState<Record<string, boolean>>({});
  const hadDraftOnMountRef = React.useRef<boolean>(Boolean(loadActiveWorkoutDraft(clock.istDateIso)));
  const lastInitializedDateRef = React.useRef<string>(clock.istDateIso);
  const sessionsRef = React.useRef(sessions);
  sessionsRef.current = sessions;
  const defaultRestRef = React.useRef(profile.defaultRestSec);
  defaultRestRef.current = profile.defaultRestSec;

  // Re-initialize only when the IST calendar date actually rolls over
  useEffect(() => {
    if (lastInitializedDateRef.current === clock.istDateIso) return;
    lastInitializedDateRef.current = clock.istDateIso;
    const draft = loadActiveWorkoutDraft(clock.istDateIso);
    hadDraftOnMountRef.current = Boolean(draft);
    if (!draft && !plan.isRestDay) {
      setExercisesState(
        plan.exerciseIds.map((id) => {
          const ex = EXERCISE_MAP[id];
          const lastWeight = getLastWeightForExercise(id, sessionsRef.current);
          const defaultReps = parseDefaultReps(ex?.repRange || '10');
          return {
            exerciseId: id,
            exerciseName: ex?.name || id,
            muscleGroup: ex?.muscleGroup || 'Chest',
            targetRepRange: ex?.repRange || '8–12',
            restSeconds: ex?.restSeconds || defaultRestRef.current || 90,
            skipped: false,
            sets: Array.from({ length: ex?.defaultSets || 3 }, (_, idx) => ({
              setNumber: idx + 1,
              weightKg: lastWeight,
              reps: defaultReps,
              completed: false,
            })),
          };
        })
      );
      setReplacements([]);
      setActiveIndex(0);
      setStartedAtMs(Date.now());
      setSessionNotes('');
      setCompletedSummary(null);
    }
  }, [clock.istDateIso, plan.isRestDay, plan.exerciseIds]);

  // Populate prior working weights once cloud sessions arrive if user has not edited/logged sets yet
  useEffect(() => {
    if (sessions.length === 0 || plan.isRestDay || hadDraftOnMountRef.current) return;
    setExercisesState((prev) => {
      const anyTouched = prev.some((ex) => ex.skipped || ex.sets.some((s) => s.completed));
      if (anyTouched) return prev;
      return prev.map((ex) => {
        const lastW = getLastWeightForExercise(ex.exerciseId, sessions);
        if (lastW === 10) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s) => (s.weightKg === 10 ? { ...s, weightKg: lastW } : s)),
        };
      });
    });
  }, [sessions, clock.istDateIso, plan.isRestDay]);

  // Persist draft automatically
  useEffect(() => {
    if (plan.isRestDay || completedSummary) return;
    saveActiveWorkoutDraft({
      dateIso: clock.istDateIso,
      startedAtMs,
      exercises: exercisesState,
      replacements,
      notes: sessionNotes,
      activeIndex,
    });
  }, [clock.istDateIso, startedAtMs, exercisesState, replacements, sessionNotes, activeIndex, plan.isRestDay, completedSummary]);

  const durationBreakdown = useMemo(() => {
    return calculateWorkoutDurationBreakdown(
      exercisesState
        .filter((e) => !e.skipped)
        .map((e) => ({
          exerciseId: e.exerciseId,
          setsCount: e.sets.length,
          restSeconds: e.restSeconds,
        })),
      plan
    );
  }, [exercisesState, plan]);

  if (plan.isRestDay && plan.restDayGuidance) {
    const hydrationLiters = ((profile.weightKg * 35) / 1000).toFixed(1);
    return (
      <div className="space-y-6">
        <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-[#0F141B] p-6 sm:p-8">
          <img
            src="/src/assets/images/recovery_sanctuary_bg_1797172131827.jpg"
            alt="Recovery Sanctuary"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover opacity-30"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#07090D] via-[#07090D]/90 to-[#07090D]/65" />
          <div className="relative z-10 max-w-2xl space-y-3">
            <div className="text-xs font-semibold text-emerald-400">
              Recovery Day · {clock.istFormattedDate}
            </div>
            <h1 className="font-display-heading text-4xl sm:text-5xl font-extrabold text-slate-50">
              {plan.title}
            </h1>
            <p className="text-base text-slate-200 font-medium">
              “{plan.restDayGuidance.message}”
            </p>
            <p className="text-xs text-slate-400 leading-relaxed">{plan.rationale}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-5 space-y-2">
            <div className="flex items-center gap-2 text-cyan-400">
              <Droplets className="h-4 w-4" />
              <h3 className="text-sm font-semibold">Hydration Guidance</h3>
            </div>
            <div className="text-2xl font-bold text-slate-100 tabular-nums">~{hydrationLiters} L / day</div>
            <p className="text-xs text-slate-400">{plan.restDayGuidance.hydrationFormula}</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-5 space-y-2">
            <div className="flex items-center gap-2 text-emerald-400">
              <Moon className="h-4 w-4" />
              <h3 className="text-sm font-semibold">Sleep & Nervous System Recovery</h3>
            </div>
            <div className="text-2xl font-bold text-slate-100 tabular-nums">7.5 – 9 hrs</div>
            <p className="text-xs text-slate-400">{plan.restDayGuidance.sleepRecommendation}</p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-5 space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-100">Optional Active Recovery Session</h3>
            <p className="text-xs text-slate-400">
              Choose any gentle restorative activity below if you feel stiff—never forced.
            </p>
          </div>
          <div className="space-y-2.5">
            {plan.restDayGuidance.optionalActivities.map((act) => {
              const checked = Boolean(recoveryChecks[act.title]);
              return (
                <button
                  key={act.title}
                  type="button"
                  onClick={() =>
                    setRecoveryChecks((prev) => ({ ...prev, [act.title]: !prev[act.title] }))
                  }
                  className={`w-full text-left rounded-xl border p-4 flex items-center justify-between gap-4 transition-colors cursor-pointer ${
                    checked
                      ? 'border-emerald-500/40 bg-emerald-500/10'
                      : 'border-slate-800 bg-[#090D13] hover:border-slate-700'
                  }`}
                >
                  <div>
                    <div className="text-sm font-semibold text-slate-100">{act.title}</div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {act.duration} · {act.detail}
                    </div>
                  </div>
                  <span
                    className={`h-7 w-7 rounded-lg border flex items-center justify-center shrink-0 ${
                      checked
                        ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                        : 'border-slate-700 text-transparent'
                    }`}
                  >
                    <Check className="h-4 w-4" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-5 space-y-2">
          <h3 className="text-sm font-semibold text-slate-100">Recovery Science</h3>
          <ul className="space-y-1.5 text-xs text-slate-300">
            {plan.restDayGuidance.education.map((line, i) => (
              <li key={i}>• {line}</li>
            ))}
          </ul>
        </div>
      </div>
    );
  }

  const activeItem = exercisesState[activeIndex] || exercisesState[0];
  const activeExerciseDef = activeItem ? EXERCISE_MAP[activeItem.exerciseId] : undefined;

  const totalSetsCompleted = exercisesState.reduce(
    (sum, ex) => sum + ex.sets.filter((s) => s.completed).length,
    0
  );
  const totalSetsPlanned = exercisesState.reduce((sum, ex) => sum + (ex.skipped ? 0 : ex.sets.length), 0);
  const completedExercisesCount = exercisesState.filter(
    (ex) => !ex.skipped && ex.sets.length > 0 && ex.sets.every((s) => s.completed)
  ).length;

  const updateSetField = (
    exIdx: number,
    setIdx: number,
    field: 'weightKg' | 'reps',
    value: number
  ) => {
    const safeVal = Number.isFinite(value)
      ? field === 'weightKg'
        ? Math.min(1000, Math.max(0, value))
        : Math.min(500, Math.max(0, Math.round(value)))
      : 0;
    setExercisesState((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s, si) =>
            si === setIdx ? { ...s, [field]: safeVal } : s
          ),
        };
      })
    );
  };

  const toggleSetCompleted = (exIdx: number, setIdx: number) => {
    const targetEx = exercisesState[exIdx];
    const targetSet = targetEx?.sets[setIdx];
    const becomingComplete = targetSet ? !targetSet.completed : false;

    setExercisesState((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        return {
          ...ex,
          skipped: false,
          sets: ex.sets.map((s, si) =>
            si === setIdx ? { ...s, completed: !s.completed } : s
          ),
        };
      })
    );

    if (becomingComplete && targetEx) {
      setActiveRestSec(targetEx.restSeconds);
      setRestTrigger((k) => k + 1);
    }
  };

  const addSet = (exIdx: number) => {
    setExercisesState((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx || ex.sets.length >= 10) return ex;
        const last = ex.sets[ex.sets.length - 1];
        return {
          ...ex,
          sets: [
            ...ex.sets,
            {
              setNumber: ex.sets.length + 1,
              weightKg: last ? last.weightKg : 10,
              reps: last ? last.reps : 10,
              completed: false,
            },
          ],
        };
      })
    );
  };

  const removeLastSet = (exIdx: number) => {
    setExercisesState((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx || ex.sets.length <= 1) return ex;
        return {
          ...ex,
          sets: ex.sets.slice(0, -1),
        };
      })
    );
  };

  const updateRestTime = (exIdx: number, sec: number) => {
    const clamped = Math.min(300, Math.max(30, sec));
    setExercisesState((prev) =>
      prev.map((ex, i) => (i === exIdx ? { ...ex, restSeconds: clamped } : ex))
    );
    setActiveRestSec(clamped);
  };

  const toggleSkipExercise = (exIdx: number) => {
    setExercisesState((prev) =>
      prev.map((ex, i) => (i === exIdx ? { ...ex, skipped: !ex.skipped } : ex))
    );
  };

  const handleSwitchExercise = (replacement: Exercise) => {
    if (!activeItem) return;
    const origId = activeItem.exerciseId;
    const origName = activeItem.exerciseName;
    const lastW = getLastWeightForExercise(replacement.id, sessions);
    const defaultR = parseDefaultReps(replacement.repRange);

    setExercisesState((prev) =>
      prev.map((ex, idx) =>
        idx === activeIndex
          ? {
              exerciseId: replacement.id,
              exerciseName: replacement.name,
              muscleGroup: replacement.muscleGroup,
              targetRepRange: replacement.repRange,
              restSeconds: replacement.restSeconds,
              skipped: false,
              replacedFromId: origId,
              replacedFromName: origName,
              sets: Array.from({ length: replacement.defaultSets }, (_, i) => ({
                setNumber: i + 1,
                weightKg: lastW,
                reps: defaultR,
                completed: false,
              })),
            }
          : ex
      )
    );
    setReplacements((prev) => [
      ...prev,
      {
        originalExerciseId: origId,
        originalExerciseName: origName,
        replacementExerciseId: replacement.id,
        replacementExerciseName: replacement.name,
        reason: 'User switched via Alternative System',
      },
    ]);
    setSwitchModalOpen(false);
  };

  const handleFinishWorkout = async () => {
    setSaving(true);
    setSaveError(null);
    let totalReps = 0;
    let totalVolumeKg = 0;

    for (const ex of exercisesState) {
      if (ex.skipped) continue;
      for (const s of ex.sets) {
        if (s.completed) {
          totalReps += s.reps;
          totalVolumeKg += s.weightKg * s.reps;
        }
      }
    }

    const durationSec = Math.min(28800, Math.max(60, Math.round((Date.now() - startedAtMs) / 1000)));
    const status: WorkoutSession['status'] =
      completedExercisesCount === 0 && totalSetsCompleted === 0
        ? 'skipped'
        : completedExercisesCount === exercisesState.filter((e) => !e.skipped).length &&
          completedExercisesCount > 0
        ? 'completed'
        : 'partial';

    const sessionRecord: WorkoutSession = {
      id: `sess_${clock.istDateIso}_${Date.now()}`,
      userId: profile.uid,
      dateIso: clock.istDateIso,
      dayOfWeek: clock.weekday,
      workoutTitle: plan.title,
      status,
      durationSec,
      totalExercises: exercisesState.length,
      completedExercises: completedExercisesCount,
      completedSets: totalSetsCompleted,
      totalReps,
      totalVolumeKg: Math.round(totalVolumeKg),
      notes: sessionNotes.trim(),
      exercises: exercisesState,
      replacements,
      createdAt: new Date().toISOString(),
    };

    try {
      await onSaveSession(sessionRecord);
      saveActiveWorkoutDraft(null);
      setCompletedSummary(sessionRecord);
      setFinishModalOpen(false);

      // Run AI Post-Workout Analysis
      setAiLoading(true);
      setAiError(null);
      try {
        const analysis = await analyzeCompletedSession({
          currentSession: sessionRecord,
          previousSessions: sessions,
          profile,
          sorenessRating,
          energyRating,
        });
        setAiAnalysis(analysis);
        if (analysis.progressiveOverloadRecommendations?.length > 0) {
          await onSaveRecommendations(
            analysis.progressiveOverloadRecommendations.map((r) => ({
              dateIso: clock.istDateIso,
              category: (['overload', 'recovery', 'volume', 'alternative'].includes(r.category)
                ? r.category
                : 'overload') as AIRecommendation['category'],
              title: r.title || `Progression for ${r.exerciseName}`,
              reason: r.reason || 'Follow progressive overload and controlled form.',
              targetExerciseId: r.exerciseId || '',
              suggestedWeightKg: r.suggestedWeightKg,
              suggestedReps: r.suggestedReps,
              status: 'pending',
            }))
          );
        }
      } catch (err) {
        setAiError(err instanceof Error ? err.message : 'AI analysis unavailable');
      } finally {
        setAiLoading(false);
      }
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not save workout session.');
    } finally {
      setSaving(false);
    }
  };

  if (completedSummary) {
    return (
      <div className="max-w-3xl mx-auto space-y-6 py-4">
        <div className="rounded-2xl border border-emerald-500/40 bg-gradient-to-b from-emerald-500/15 via-[#0F141B] to-[#0F141B] p-8 text-center space-y-3">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-400 mx-auto">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <div className="text-xs font-semibold text-emerald-400">
            +1 SESSION LOGGED · {completedSummary.dateIso}
          </div>
          <h1 className="font-display-heading text-4xl sm:text-5xl font-extrabold text-slate-50">
            {clock.weekday.toUpperCase()} COMPLETE!
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-lg mx-auto">
            {completedSummary.completedExercises} of {completedSummary.totalExercises} exercises completed. You showed up and did the work.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-4">
            <div className="text-xs text-slate-400">Completed Sets</div>
            <div className="text-2xl font-bold text-slate-100 tabular-nums mt-1">
              {completedSummary.completedSets}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-4">
            <div className="text-xs text-slate-400">Total Reps</div>
            <div className="text-2xl font-bold text-cyan-400 tabular-nums mt-1">
              {completedSummary.totalReps}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-4">
            <div className="text-xs text-slate-400">Total Volume</div>
            <div className="text-2xl font-bold text-emerald-400 tabular-nums mt-1">
              {completedSummary.totalVolumeKg.toLocaleString()} kg
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-4">
            <div className="text-xs text-slate-400">Replacements</div>
            <div className="text-2xl font-bold text-slate-100 tabular-nums mt-1">
              {completedSummary.replacements.length}
            </div>
          </div>
        </div>

        {/* AI Post-Workout Comparison */}
        <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-5 space-y-3">
          <div className="flex items-center gap-2 text-cyan-400">
            <Bot className="h-4 w-4" />
            <h3 className="text-sm font-semibold">AI Personal Trainer Post-Session Review</h3>
          </div>
          {aiLoading && (
            <p className="text-xs text-slate-400">Comparing performance against your recorded history...</p>
          )}
          {aiError && (
            <p className="text-xs text-amber-400">
              AI Coach offline ({aiError}). Your workout history was still saved safely.
            </p>
          )}
          {aiAnalysis && (
            <div className="space-y-3">
              <p className="text-sm text-slate-200 leading-relaxed">{aiAnalysis.summary}</p>
              <div className="rounded-lg border border-slate-800 bg-[#090D13] p-3 text-xs text-slate-300">
                <strong className="text-emerald-400">Recovery Note: </strong>
                {aiAnalysis.recoveryObservation}
              </div>
              {aiAnalysis.progressiveOverloadRecommendations?.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-300">
                    Saved Recommendations (Review in AI Trainer tab to Accept/Reject):
                  </div>
                  {aiAnalysis.progressiveOverloadRecommendations.map((rec, i) => (
                    <div key={i} className="rounded-lg border border-cyan-500/25 bg-cyan-500/5 p-3 text-xs">
                      <div className="font-semibold text-cyan-300">{rec.title}</div>
                      <p className="text-slate-300 mt-0.5">{rec.reason}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setCompletedSummary(null)}
          className="w-full rounded-xl border border-slate-700 bg-slate-900 py-3 text-xs font-semibold text-slate-200 hover:text-white cursor-pointer"
        >
          Back to Today’s Session View
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Session Hero Bar */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-[#0F141B] p-5 sm:p-6">
        <img
          src={
            clock.weekday === 'Tuesday'
              ? '/src/assets/images/muscular_back_pull_1797173510335.jpg'
              : clock.weekday === 'Saturday' || clock.weekday === 'Thursday'
              ? '/src/assets/images/muscular_arms_curl_1797173509517.jpg'
              : clock.weekday === 'Sunday'
              ? '/src/assets/images/muscular_legs_squat_1797173509535.jpg'
              : '/src/assets/images/muscular_hero_bench_1797173508793.jpg'
          }
          alt="Muscular athlete focused on today's training session"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#07090D] via-[#07090D]/85 to-[#07090D]/45" />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300 tabular-nums">
              <span className="text-cyan-400 font-semibold">{clock.istFormattedDate}</span>
              <span aria-hidden="true">·</span>
              <span>{totalSetsCompleted} / {totalSetsPlanned} Sets Done</span>
              <span aria-hidden="true">·</span>
              <span>Est. {durationBreakdown.totalMin} min total</span>
            </div>
            <h1 className="font-display-heading text-3xl sm:text-4xl font-extrabold text-slate-50 mt-0.5">
              {plan.title}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setFinishModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer whitespace-nowrap"
          >
            <Flag className="h-4 w-4" />
            FINISH WORKOUT
          </button>
        </div>
      </div>

      {/* Time Breakdown + Educational Note */}
      <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300 tabular-nums">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5 text-slate-100 font-semibold">
            <Clock className="h-3.5 w-3.5 text-cyan-400" />
            Time Budget ({plan.targetDurationRange}):
          </span>
          <span>Prep {durationBreakdown.preparationMin}m</span>
          <span>Warm-up {durationBreakdown.warmUpMin}m</span>
          <span>Work {durationBreakdown.mainWorkMin}m</span>
          <span>Rest {durationBreakdown.restIntervalsMin}m</span>
          <span>Cooldown {durationBreakdown.coolDownMin}m</span>
        </div>
        {plan.educationalNote && (
          <p className="text-[11px] text-slate-400 w-full border-t border-slate-800/70 pt-2">
            {plan.educationalNote}
          </p>
        )}
      </div>

      {/* Optional Pre-Workout Warm-up Section (Separate from main count) */}
      <div className="rounded-xl border border-slate-800 bg-[#0F141B] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowWarmup((v) => !v)}
          className="w-full px-4 py-3 flex items-center justify-between text-xs font-semibold text-slate-200 hover:bg-slate-900/60 cursor-pointer"
        >
          <span>Pre-Workout Preparation & Mobility (Optional · Separate from main exercises)</span>
          {showWarmup ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
        {showWarmup && (
          <div className="border-t border-slate-800 px-4 py-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
            {plan.warmUp.map((w) => (
              <div key={w.title} className="rounded-lg border border-slate-800 bg-[#090D13] p-3 text-xs">
                <div className="font-semibold text-cyan-300">{w.durationMin} min · {w.title}</div>
                <div className="text-slate-400 mt-0.5">{w.focus}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Rest Timer Bar */}
      <RestTimerBar
        defaultSeconds={activeRestSec}
        soundEnabled={profile.soundEnabled}
        triggerKey={restTrigger}
      />

      {/* Exercise Selector Rail + Main Active Exercise Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Exercise List */}
        <div className="lg:col-span-4 space-y-2">
          <div className="text-xs font-semibold text-slate-400 px-1">
            Main Exercises ({exercisesState.length} / 7 max)
          </div>
          {exercisesState.map((ex, idx) => {
            const doneSets = ex.sets.filter((s) => s.completed).length;
            const isComplete = !ex.skipped && ex.sets.length > 0 && doneSets === ex.sets.length;
            const isActive = idx === activeIndex;

            return (
              <button
                key={`${ex.exerciseId}-${idx}`}
                type="button"
                onClick={() => {
                  setActiveIndex(idx);
                  setActiveRestSec(ex.restSeconds);
                }}
                className={`w-full text-left rounded-xl border p-3.5 transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                  isActive
                    ? 'border-cyan-500/60 bg-cyan-500/10'
                    : 'border-slate-800 bg-[#0F141B] hover:border-slate-700'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-[11px] text-slate-400">
                    <span className="font-mono text-cyan-400">0{idx + 1}</span>
                    <span>{ex.muscleGroup}</span>
                    {ex.replacedFromName && <span className="text-amber-400">Switched</span>}
                  </div>
                  <div className={`font-semibold text-sm truncate mt-0.5 ${ex.skipped ? 'line-through text-slate-500' : 'text-slate-100'}`}>
                    {ex.exerciseName}
                  </div>
                  <div className="text-xs text-slate-400 tabular-nums mt-0.5">
                    {ex.skipped ? 'Skipped' : `${doneSets}/${ex.sets.length} sets · ${ex.targetRepRange}`}
                  </div>
                </div>
                {isComplete && <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />}
              </button>
            );
          })}
        </div>

        {/* Right Active Exercise Workspace */}
        {activeItem && activeExerciseDef && (
          <div className="lg:col-span-8 space-y-4">
            <div className="rounded-2xl border border-slate-800 bg-[#0F141B] p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-xs text-cyan-400 font-medium">
                    {activeExerciseDef.targetRegion}
                  </div>
                  <h2 className="font-display-heading text-3xl font-bold text-slate-50 mt-0.5">
                    {activeExerciseDef.name}
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Primary: {activeExerciseDef.primaryMuscles.join(', ')}
                    {activeExerciseDef.secondaryMuscles.length > 0 &&
                      ` · Secondary: ${activeExerciseDef.secondaryMuscles.join(', ')}`}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onAskAITrainer(activeExerciseDef)}
                    className="h-10 px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 text-xs font-semibold text-slate-200 hover:text-cyan-300 cursor-pointer"
                  >
                    <Bot className="h-3.5 w-3.5 text-cyan-400" />
                    Coach
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleSkipExercise(activeIndex)}
                    className="h-10 px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 text-xs font-semibold text-slate-300 hover:text-amber-300 cursor-pointer"
                  >
                    <SkipForward className="h-3.5 w-3.5" />
                    {activeItem.skipped ? 'Unskip' : 'Skip'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSwitchModalOpen(true)}
                    className="h-10 px-3.5 inline-flex items-center gap-1.5 rounded-lg bg-cyan-500/15 border border-cyan-500/40 text-xs font-bold text-cyan-300 hover:bg-cyan-500/25 cursor-pointer"
                  >
                    <ArrowRightLeft className="h-3.5 w-3.5" />
                    SWITCH EXERCISE
                  </button>
                </div>
              </div>

              {/* Individual Set & Rep Tracking Table (Large Gym Touch Targets) */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-200">
                    Set Tracking (Target: {activeItem.targetRepRange} reps)
                  </span>
                  <div className="flex items-center gap-2">
                    <label className="text-slate-400">
                      Rest (sec):
                      <input
                        type="number"
                        min={30}
                        max={300}
                        step={15}
                        value={activeItem.restSeconds}
                        onChange={(e) => updateRestTime(activeIndex, Number(e.target.value))}
                        className="ml-1.5 w-16 rounded-md border border-slate-700 bg-[#090D13] px-2 py-1 text-xs font-mono text-slate-100 tabular-nums"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => addSet(activeIndex)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-200 hover:text-cyan-300 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Set
                    </button>
                    {activeItem.sets.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeLastSet(activeIndex)}
                        aria-label="Remove last set"
                        className="inline-flex items-center rounded-md border border-slate-800 bg-slate-900 p-1.5 text-slate-400 hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 text-[11px] text-slate-400">
                        <th className="py-2 pr-3 font-medium">Set</th>
                        <th className="py-2 px-3 font-medium">Weight (kg)</th>
                        <th className="py-2 px-3 font-medium">Reps</th>
                        <th className="py-2 pl-3 text-right font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {activeItem.sets.map((s, sIdx) => (
                        <tr key={s.setNumber} className={s.completed ? 'bg-emerald-500/5' : ''}>
                          <td className="py-2.5 pr-3 font-mono text-sm font-bold text-slate-300 tabular-nums">
                            {s.setNumber}
                          </td>
                          <td className="py-2.5 px-3">
                            <input
                              type="number"
                              min={0}
                              step={0.5}
                              value={s.weightKg}
                              onChange={(e) =>
                                updateSetField(activeIndex, sIdx, 'weightKg', parseFloat(e.target.value) || 0)
                              }
                              className="h-11 w-24 rounded-lg border border-slate-700 bg-[#090D13] px-3 text-sm font-mono text-slate-100 tabular-nums focus:border-cyan-400 focus:outline-none"
                            />
                          </td>
                          <td className="py-2.5 px-3">
                            <input
                              type="number"
                              min={0}
                              step={1}
                              value={s.reps}
                              onChange={(e) =>
                                updateSetField(activeIndex, sIdx, 'reps', parseInt(e.target.value, 10) || 0)
                              }
                              className="h-11 w-20 rounded-lg border border-slate-700 bg-[#090D13] px-3 text-sm font-mono text-slate-100 tabular-nums focus:border-cyan-400 focus:outline-none"
                            />
                          </td>
                          <td className="py-2.5 pl-3 text-right">
                            <button
                              type="button"
                              onClick={() => toggleSetCompleted(activeIndex, sIdx)}
                              className={`h-11 px-4 inline-flex items-center gap-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                                s.completed
                                  ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                                  : 'border border-slate-700 bg-slate-900 text-slate-200 hover:border-cyan-400'
                              }`}
                            >
                              <Check className="h-4 w-4" />
                              {s.completed ? 'Complete' : 'Mark Done'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* 3-Layer Visual System Tabs */}
            <div className="space-y-3">
              <div className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-[#0F141B] p-1 text-xs">
                {[
                  { id: 'anatomy', label: 'Layer A · 3D Anatomy' },
                  { id: 'motion', label: 'Layer B · Movement Demo' },
                  { id: 'technique', label: 'Layer C · Form & Mistakes' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setVisualTab(t.id as typeof visualTab)}
                    className={`px-3 py-2 rounded-md font-medium cursor-pointer whitespace-nowrap ${
                      visualTab === t.id
                        ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                        : 'text-slate-400 hover:text-slate-200 border border-transparent'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {visualTab === 'anatomy' && (
                <ThreeAnatomyViewer
                  primaryMuscles={activeExerciseDef.anatomyMapping.primary}
                  secondaryMuscles={activeExerciseDef.anatomyMapping.secondary}
                  heightClass="h-[380px]"
                />
              )}
              {visualTab === 'motion' && <ExerciseMotionPlayer exercise={activeExerciseDef} />}
              {visualTab === 'technique' && <TechniqueAnalysisPanel exercise={activeExerciseDef} />}
            </div>
          </div>
        )}
      </div>

      {/* Optional Post-Workout Cooldown */}
      <div className="rounded-xl border border-slate-800 bg-[#0F141B] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowCooldown((v) => !v)}
          className="w-full px-4 py-3 flex items-center justify-between text-xs font-semibold text-slate-200 hover:bg-slate-900/60 cursor-pointer"
        >
          <span>Post-Workout Cooldown & Recovery (Optional)</span>
          {showCooldown ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
        {showCooldown && (
          <div className="border-t border-slate-800 px-4 py-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {plan.coolDown.map((c) => (
              <div key={c.title} className="rounded-lg border border-slate-800 bg-[#090D13] p-3 text-xs">
                <div className="font-semibold text-emerald-400">{c.durationMin} min · {c.title}</div>
                <div className="text-slate-400 mt-0.5">{c.focus}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Switch Exercise Modal */}
      {switchModalOpen && activeExerciseDef && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-slate-800 bg-[#0F141B] p-5 space-y-4 max-h-[86vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-100">
                  Switch {activeExerciseDef.name}
                </h3>
                <p className="text-xs text-slate-400">
                  Target-preserving alternatives filtered against your selected gym equipment.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSwitchModalOpen(false)}
                className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
            </div>
            <div className="space-y-3">
              {getExerciseAlternatives(activeExerciseDef.id, profile.equipment).map(
                ({ exercise: alt, keyDifference, equipmentMatch }) => (
                  <div
                    key={alt.id}
                    className="rounded-xl border border-slate-800 bg-[#090D13] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-bold text-slate-100 text-sm">{alt.name}</span>
                        <span className="text-slate-600">·</span>
                        <span className={equipmentMatch ? 'text-emerald-400' : 'text-amber-400'}>
                          {equipmentMatch ? 'Equipment Ready' : 'Not in Equipment List'}
                        </span>
                      </div>
                      <div className="text-xs text-cyan-400">
                        {alt.defaultSets} sets × {alt.repRange} · {alt.difficulty}
                      </div>
                      <p className="text-xs text-slate-300">{keyDifference}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSwitchExercise(alt)}
                      className="h-11 px-4 rounded-lg bg-cyan-500 text-xs font-bold text-slate-950 hover:bg-cyan-400 shrink-0 cursor-pointer"
                    >
                      Switch to This
                    </button>
                  </div>
                )
              )}
            </div>
          </div>
        </div>
      )}

      {/* Finish Workout Modal */}
      {finishModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-[#0F141B] p-6 space-y-4">
            <h3 className="font-display-heading text-2xl font-bold text-slate-50">
              Complete & Log Today’s Session
            </h3>
            <div className="grid grid-cols-3 gap-2 text-center rounded-xl border border-slate-800 bg-[#090D13] p-3 text-xs tabular-nums">
              <div>
                <div className="text-slate-400">Exercises Done</div>
                <div className="text-base font-bold text-slate-100 mt-0.5">
                  {completedExercisesCount}/{exercisesState.length}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Sets Logged</div>
                <div className="text-base font-bold text-cyan-400 mt-0.5">{totalSetsCompleted}</div>
              </div>
              <div>
                <div className="text-slate-400">Switched</div>
                <div className="text-base font-bold text-slate-100 mt-0.5">{replacements.length}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-slate-300 font-medium">Muscle Soreness (1 low – 5 high)</span>
                <input
                  type="range"
                  min={1}
                  max={5}
                  value={sorenessRating}
                  onChange={(e) => setSorenessRating(Number(e.target.value))}
                  className="w-full accent-cyan-400"
                />
                <span className="font-mono text-cyan-400">{sorenessRating} / 5</span>
              </label>
              <label className="space-y-1">
                <span className="text-slate-300 font-medium">Session Energy (1 low – 5 high)</span>
                <input
                  type="range"
                  min={1}
                  max={5}
                  value={energyRating}
                  onChange={(e) => setEnergyRating(Number(e.target.value))}
                  className="w-full accent-emerald-400"
                />
                <span className="font-mono text-emerald-400">{energyRating} / 5</span>
              </label>
            </div>

            <label className="block space-y-1.5 text-xs">
              <span className="text-slate-300 font-medium">Session Notes (optional)</span>
              <textarea
                rows={3}
                maxLength={1000}
                value={sessionNotes}
                onChange={(e) => setSessionNotes(e.target.value)}
                placeholder="How did weights, technique, and joints feel today?"
                className="w-full rounded-xl border border-slate-700 bg-[#090D13] p-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </label>

            {saveError && (
              <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {saveError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setFinishModalOpen(false)}
                className="h-11 px-4 rounded-xl border border-slate-700 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
              >
                Keep Training
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleFinishWorkout()}
                className="h-11 px-5 rounded-xl bg-emerald-500 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save & View Summary'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
