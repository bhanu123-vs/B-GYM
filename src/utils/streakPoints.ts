import {
  AchievementRecord,
  ScheduleOverride,
  WorkoutSession,
} from '../types';
import { getIstDateOffsetIso } from '../hooks/useServerTime';
import { WEEKLY_PROGRAM } from '../data/weeklyProgram';

export interface StreakRank {
  id: string;
  label: string;
  minPoints: number;
  tone: string;
}

export const STREAK_RANKS: StreakRank[] = [
  { id: 'rookie', label: 'Rookie', minPoints: 0, tone: 'text-slate-300' },
  { id: 'regular', label: 'Iron Regular', minPoints: 500, tone: 'text-cyan-400' },
  { id: 'consistent', label: 'Consistent Lifter', minPoints: 1200, tone: 'text-emerald-400' },
  { id: 'discipline', label: 'Discipline Builder', minPoints: 2500, tone: 'text-green-400' },
  { id: 'athlete', label: 'Strength Athlete', minPoints: 4500, tone: 'text-amber-400' },
  { id: 'veteran', label: 'Iron Veteran', minPoints: 7500, tone: 'text-orange-400' },
  { id: 'legend', label: 'B GYM Legend', minPoints: 12000, tone: 'text-emerald-300' },
];

export const POINTS_CONFIG = {
  completedSession: 100,
  partialSession: 50,
  perCompletedSet: 5,
  perStreakDayBonus: 15,
  streakBonusCapPerDay: 150,
  fullWeekBonus: 200,
  perAchievement: 100,
} as const;

export interface StreakPointsBreakdown {
  sessionPoints: number;
  setPoints: number;
  streakBonusPoints: number;
  fullWeekBonusPoints: number;
  achievementPoints: number;
}

export interface StreakPointsSummary {
  currentStreakDays: number;
  bestStreakDays: number;
  totalPoints: number;
  thisWeekPoints: number;
  todayCompleted: boolean;
  todayEarnedPoints: number;
  todayPotentialPoints: number;
  nextStreakBonus: number;
  fullWeeksCount: number;
  totalCompletedSessions: number;
  totalCompletedSets: number;
  rank: StreakRank;
  nextRank: StreakRank | null;
  pointsToNextRank: number;
  rankProgressPct: number;
  breakdown: StreakPointsBreakdown;
}

function getRankForPoints(points: number): {
  rank: StreakRank;
  nextRank: StreakRank | null;
  pointsToNextRank: number;
  rankProgressPct: number;
} {
  let rank = STREAK_RANKS[0];
  let nextRank: StreakRank | null = null;

  for (let i = 0; i < STREAK_RANKS.length; i++) {
    if (points >= STREAK_RANKS[i].minPoints) {
      rank = STREAK_RANKS[i];
      nextRank = STREAK_RANKS[i + 1] ?? null;
    }
  }

  if (!nextRank) {
    return {
      rank,
      nextRank: null,
      pointsToNextRank: 0,
      rankProgressPct: 100,
    };
  }

  const span = Math.max(1, nextRank.minPoints - rank.minPoints);
  const earned = Math.max(0, points - rank.minPoints);
  return {
    rank,
    nextRank,
    pointsToNextRank: Math.max(0, nextRank.minPoints - points),
    rankProgressPct: Math.min(100, Math.round((earned / span) * 100)),
  };
}

function countCompletedSets(session: WorkoutSession): number {
  let count = 0;
  for (const ex of session.exercises) {
    if (ex.skipped) continue;
    for (const set of ex.sets) {
      if (set.completed) count++;
    }
  }
  return count;
}

function basePointsForSession(session: WorkoutSession): {
  sessionPts: number;
  setPts: number;
  completedSets: number;
} {
  if (session.status === 'skipped') {
    return { sessionPts: 0, setPts: 0, completedSets: 0 };
  }
  const completedSets = countCompletedSets(session);
  if (completedSets === 0 && session.status !== 'completed') {
    return { sessionPts: 0, setPts: 0, completedSets: 0 };
  }
  const sessionPts =
    session.status === 'completed'
      ? POINTS_CONFIG.completedSession
      : POINTS_CONFIG.partialSession;
  const setPts = completedSets * POINTS_CONFIG.perCompletedSet;
  return { sessionPts, setPts, completedSets };
}

function getMondayKey(dateIso: string): string {
  const [y, m, d] = dateIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const day = dt.getUTCDay(); // 0=Sun..6=Sat
  const diffToMon = day === 0 ? -6 : 1 - day;
  dt.setUTCDate(dt.getUTCDate() + diffToMon);
  return dt.toISOString().slice(0, 10);
}

/**
 * Computes transparent Streak Days & Streak Points strictly from recorded
 * WorkoutSession records, planned rest days (Wednesday), approved
 * ScheduleOverrides, and earned AchievementRecords.
 */
export function calculateStreakPoints(
  sessions: WorkoutSession[],
  scheduleOverrides: ScheduleOverride[],
  achievements: AchievementRecord[],
  baseUtcMs: number
): StreakPointsSummary {
  const todayInfo = getIstDateOffsetIso(baseUtcMs, 0);
  const todayIso = todayInfo.dateIso;

  // Deduplicate active sessions per dateIso (keep highest-scoring record per day)
  const bestSessionByDate = new Map<string, WorkoutSession>();
  for (const s of sessions) {
    if (s.status === 'skipped') continue;
    const prev = bestSessionByDate.get(s.dateIso);
    if (!prev) {
      bestSessionByDate.set(s.dateIso, s);
      continue;
    }
    const prevScore =
      (prev.status === 'completed' ? 2 : 1) * 1000 + countCompletedSets(prev);
    const curScore =
      (s.status === 'completed' ? 2 : 1) * 1000 + countCompletedSets(s);
    if (curScore > prevScore) {
      bestSessionByDate.set(s.dateIso, s);
    }
  }

  const overriddenDates = new Set<string>(
    scheduleOverrides.map((o) => o.originalDateIso)
  );

  // Build chronological streak calculation across recorded dates
  const activeDatesAsc = Array.from(bestSessionByDate.keys()).sort((a, b) =>
    a.localeCompare(b)
  );

  let sessionPoints = 0;
  let setPoints = 0;
  let streakBonusPoints = 0;
  let totalCompletedSets = 0;
  let bestStreakDays = 0;
  let runningStreak = 0;

  const isRestOrOverridden = (dateIso: string): boolean => {
    const [y, m, d] = dateIso.split('-').map(Number);
    const utcDay = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    // Wednesday (3) is planned rest day and never breaks streak
    return utcDay === 3 || overriddenDates.has(dateIso);
  };

  const dayDiff = (fromIso: string, toIso: string): number => {
    const [fy, fm, fd] = fromIso.split('-').map(Number);
    const [ty, tm, td] = toIso.split('-').map(Number);
    const fromMs = Date.UTC(fy, fm - 1, fd);
    const toMs = Date.UTC(ty, tm - 1, td);
    return Math.round((toMs - fromMs) / 86400000);
  };

  const addDaysIso = (iso: string, offset: number): string => {
    const [y, m, d] = iso.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d + offset));
    return dt.toISOString().slice(0, 10);
  };

  const streakAtDate = new Map<string, number>();
  const pointsAtDate = new Map<string, number>();

  for (let i = 0; i < activeDatesAsc.length; i++) {
    const dateIso = activeDatesAsc[i];
    const session = bestSessionByDate.get(dateIso)!;

    if (i === 0) {
      runningStreak = 1;
    } else {
      const prevIso = activeDatesAsc[i - 1];
      const gap = dayDiff(prevIso, dateIso);
      if (gap === 1) {
        runningStreak += 1;
      } else {
        let bridged = true;
        for (let step = 1; step < gap; step++) {
          const betweenIso = addDaysIso(prevIso, step);
          if (!isRestOrOverridden(betweenIso)) {
            bridged = false;
            break;
          }
        }
        runningStreak = bridged ? runningStreak + 1 : 1;
      }
    }

    if (runningStreak > bestStreakDays) {
      bestStreakDays = runningStreak;
    }
    streakAtDate.set(dateIso, runningStreak);

    const { sessionPts, setPts, completedSets } = basePointsForSession(session);
    const dayBonus = Math.min(
      POINTS_CONFIG.streakBonusCapPerDay,
      runningStreak * POINTS_CONFIG.perStreakDayBonus
    );

    sessionPoints += sessionPts;
    setPoints += setPts;
    streakBonusPoints += dayBonus;
    totalCompletedSets += completedSets;
    pointsAtDate.set(dateIso, sessionPts + setPts + dayBonus);
  }

  // Current live streak walking backward from today in Asia/Kolkata
  // Planned Wednesday rest days and approved overrides do not break the streak;
  // not yet having trained today also keeps yesterday's streak alive.
  let currentStreakDays = 0;
  let cursorOffset = 0;
  let consecutiveSafeMisses = 0;

  while (cursorOffset >= -365) {
    const info = getIstDateOffsetIso(baseUtcMs, cursorOffset);
    const hasSession = bestSessionByDate.has(info.dateIso);

    if (hasSession) {
      currentStreakDays += 1;
      consecutiveSafeMisses = 0;
      cursorOffset -= 1;
      continue;
    }

    const isRest = WEEKLY_PROGRAM[info.weekday].isRestDay;
    const isOverridden = overriddenDates.has(info.dateIso);

    if (cursorOffset === 0 || isRest || isOverridden) {
      consecutiveSafeMisses += 1;
      // Guard against infinite rest/override loops if there are zero sessions
      if (consecutiveSafeMisses > 7 && currentStreakDays === 0) break;
      cursorOffset -= 1;
      continue;
    }

    break;
  }

  if (currentStreakDays > bestStreakDays) {
    bestStreakDays = currentStreakDays;
  }

  // Full training weeks (6+ active training days in a Mon-Sun week)
  const daysByWeek = new Map<string, Set<string>>();
  for (const dateIso of activeDatesAsc) {
    const wk = getMondayKey(dateIso);
    let set = daysByWeek.get(wk);
    if (!set) {
      set = new Set<string>();
      daysByWeek.set(wk, set);
    }
    set.add(dateIso);
  }
  let fullWeeksCount = 0;
  for (const wkDays of daysByWeek.values()) {
    if (wkDays.size >= 6) {
      fullWeeksCount += 1;
    }
  }
  const fullWeekBonusPoints = fullWeeksCount * POINTS_CONFIG.fullWeekBonus;

  // Achievement bonus points
  const achievementPoints = achievements.length * POINTS_CONFIG.perAchievement;

  const totalPoints =
    sessionPoints +
    setPoints +
    streakBonusPoints +
    fullWeekBonusPoints +
    achievementPoints;

  // Rolling last 7 days points
  let thisWeekPoints = 0;
  for (let d = 0; d < 7; d++) {
    const iso = getIstDateOffsetIso(baseUtcMs, -d).dateIso;
    thisWeekPoints += pointsAtDate.get(iso) ?? 0;
  }
  const currentWeekKey = getMondayKey(todayIso);
  if ((daysByWeek.get(currentWeekKey)?.size ?? 0) >= 6) {
    thisWeekPoints += POINTS_CONFIG.fullWeekBonus;
  }

  const todayCompleted = bestSessionByDate.has(todayIso);
  const todayEarnedPoints = pointsAtDate.get(todayIso) ?? 0;
  const nextStreakDay = currentStreakDays + 1;
  const nextStreakBonus = Math.min(
    POINTS_CONFIG.streakBonusCapPerDay,
    nextStreakDay * POINTS_CONFIG.perStreakDayBonus
  );
  const todayPotentialPoints = WEEKLY_PROGRAM[todayInfo.weekday].isRestDay
    ? 0
    : POINTS_CONFIG.completedSession + nextStreakBonus;

  const { rank, nextRank, pointsToNextRank, rankProgressPct } =
    getRankForPoints(totalPoints);

  return {
    currentStreakDays,
    bestStreakDays,
    totalPoints,
    thisWeekPoints,
    todayCompleted,
    todayEarnedPoints,
    todayPotentialPoints,
    nextStreakBonus,
    fullWeeksCount,
    totalCompletedSessions: bestSessionByDate.size,
    totalCompletedSets,
    rank,
    nextRank,
    pointsToNextRank,
    rankProgressPct,
    breakdown: {
      sessionPoints,
      setPoints,
      streakBonusPoints,
      fullWeekBonusPoints,
      achievementPoints,
    },
  };
}

export function estimateSessionEarnedPoints(
  session: WorkoutSession,
  streakDay: number
): number {
  const { sessionPts, setPts } = basePointsForSession(session);
  if (sessionPts === 0) return 0;
  const bonus = Math.min(
    POINTS_CONFIG.streakBonusCapPerDay,
    Math.max(1, streakDay) * POINTS_CONFIG.perStreakDayBonus
  );
  return sessionPts + setPts + bonus;
}
