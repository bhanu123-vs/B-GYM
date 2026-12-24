import { auth } from '../firebase';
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

async function buildApiHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const currentUser = auth.currentUser;
  if (currentUser) {
    try {
      const idToken = await currentUser.getIdToken();
      if (idToken) {
        headers.Authorization = `Bearer ${idToken}`;
      }
    } catch {
      // Proceed without Authorization header if token refresh fails momentarily
    }
  }
  return headers;
}

async function parseApiResponse<T>(res: Response, fallbackLabel: string): Promise<T> {
  const raw = await res.text();
  let data: Record<string, unknown> | null = null;
  try {
    data = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
  } catch {
    data = null;
  }
  if (!res.ok) {
    const serverMsg =
      data && typeof data.error === 'string' && data.error.trim()
        ? data.error
        : `${fallbackLabel} failed (${res.status})`;
    throw new Error(serverMsg);
  }
  if (!data) {
    throw new Error(`${fallbackLabel} returned an unexpected non-JSON response.`);
  }
  return data as T;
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
    headers: await buildApiHeaders(),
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
  return parseApiResponse<{ reply: string; usedHistoryCount: number }>(res, 'AI trainer request');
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
    headers: await buildApiHeaders(),
    body: JSON.stringify(params),
  });
  return parseApiResponse<SessionAnalysisResult>(res, 'Session analysis');
}

export async function fetchWeeklyAIReport(params: {
  weekSessions: WorkoutSession[];
  profile: UserProfile;
  sorenessNotes: string;
}): Promise<WeeklyReportResult> {
  const res = await fetch('/api/ai/weekly-report', {
    method: 'POST',
    headers: await buildApiHeaders(),
    body: JSON.stringify(params),
  });
  return parseApiResponse<WeeklyReportResult>(res, 'Weekly report');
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
    headers: await buildApiHeaders(),
    body: JSON.stringify(params),
  });
  return parseApiResponse<RescheduleAdviceResult>(res, 'Reschedule evaluation');
}
