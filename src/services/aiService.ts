import { Exercise, UserProfile, WeekdayName, WorkoutSession } from '../types';

export interface SessionAnalysisResult {
  summary: string;
  progressiveOverloadRecommendations: {
    exerciseId: string;
    exerciseName: string;
    category: 'overload' | 'recovery' | 'volume' | 'alternative';
    title: string;
    reason: string;
    suggestedWeightKg?: number;
    suggestedReps?: string;
  }[];
  recoveryObservation: string;
  nextSessionFocus: string;
}

export interface WeeklyReportResult {
  consistencyAssessment: string;
  strengthProgression: string;
  muscleVolumeBalance: string;
  recoveryObservation: string;
  keyImprovements: string[];
  nextWeekAdjustments: string[];
}

export interface RescheduleAdviceResult {
  recommendedAction: 'reschedule' | 'skip';
  suggestedTargetDay: string;
  recoveryReasoning: string;
  fatigueOverlapWarning: string;
}

export async function sendTrainerChat(params: {
  message: string;
  history: { role: 'user' | 'assistant'; text: string }[];
  profile: UserProfile;
  recentSessions: WorkoutSession[];
  activeExercise?: Exercise | null;
  recoveryFeedback?: string;
}): Promise<{ reply: string; usedHistoryCount: number }> {
  const res = await fetch('/api/ai/trainer-chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: params.message,
      history: params.history,
      profile: params.profile,
      recentSessions: params.recentSessions.slice(0, 10),
      activeExercise: params.activeExercise
        ? {
            id: params.activeExercise.id,
            name: params.activeExercise.name,
            muscleGroup: params.activeExercise.muscleGroup,
            targetRegion: params.activeExercise.targetRegion,
            primaryMuscles: params.activeExercise.primaryMuscles,
            secondaryMuscles: params.activeExercise.secondaryMuscles,
            commonMistakes: params.activeExercise.commonMistakes,
            alternatives: params.activeExercise.alternatives,
          }
        : null,
      recoveryFeedback: params.recoveryFeedback,
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || `AI request failed (${res.status})`);
  }
  return data;
}

export async function analyzeCompletedSession(params: {
  currentSession: WorkoutSession;
  previousSessions: WorkoutSession[];
  profile: UserProfile;
  sorenessRating: number;
  energyRating: number;
}): Promise<SessionAnalysisResult> {
  const res = await fetch('/api/ai/analyze-session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || `Session analysis failed (${res.status})`);
  }
  return data;
}

export async function fetchWeeklyAIReport(params: {
  weekSessions: WorkoutSession[];
  profile: UserProfile;
  sorenessNotes: string;
}): Promise<WeeklyReportResult> {
  const res = await fetch('/api/ai/weekly-report', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || `Weekly report failed (${res.status})`);
  }
  return data;
}

export async function fetchRescheduleAdvice(params: {
  missedDay: WeekdayName;
  missedTitle: string;
  currentDay: WeekdayName;
  upcomingSchedule: { day: string; title: string; muscleFocus: string[] }[];
  recentSessions: WorkoutSession[];
  availableMinutes: number;
}): Promise<RescheduleAdviceResult> {
  const res = await fetch('/api/ai/reschedule-advice', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || `Reschedule evaluation failed (${res.status})`);
  }
  return data;
}
