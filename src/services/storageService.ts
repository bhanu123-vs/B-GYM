import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  AchievementRecord,
  AIRecommendation,
  BodyWeightLog,
  EquipmentId,
  ScheduleOverride,
  UserProfile,
  WorkoutSession,
} from '../types';

export const ALL_EQUIPMENT_IDS: EquipmentId[] = [
  'dumbbells',
  'barbells',
  'adjustable_bench',
  'incline_bench',
  'cable_machine',
  'chest_press_machine',
  'shoulder_press_machine',
  'lat_pulldown_machine',
  'seated_cable_row',
  'leg_press',
  'leg_curl_machine',
  'leg_extension_machine',
  'calf_raise_machine',
  'pull_up_bar',
  'dip_bars',
  'bodyweight',
  'back_extension_bench',
  'preacher_bench',
];

export const DEFAULT_PROFILE: UserProfile = {
  uid: 'local-athlete',
  displayName: 'Athlete',
  age: 26,
  heightCm: 175,
  weightKg: 74,
  experience: 'intermediate',
  goals: ['Muscle growth', 'Strength'],
  equipment: [...ALL_EQUIPMENT_IDS],
  preferredDurationMin: 75,
  defaultRestSec: 90,
  soundEnabled: true,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const LOCAL_KEYS = {
  profile: 'bgym_profile_v1',
  sessions: 'bgym_sessions_v1',
  weightLogs: 'bgym_weight_logs_v1',
  achievements: 'bgym_achievements_v1',
  aiRecs: 'bgym_ai_recs_v1',
  overrides: 'bgym_schedule_overrides_v1',
  welcomeSeen: 'bgym_welcome_seen_v1',
  activeDraft: 'bgym_active_workout_draft_v1',
};

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function sanitizeId(input: string): string {
  return input.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128) || 'item';
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

export function hasSeenWelcome(): boolean {
  return localStorage.getItem(LOCAL_KEYS.welcomeSeen) === 'true';
}

export function markWelcomeSeen(): void {
  localStorage.setItem(LOCAL_KEYS.welcomeSeen, 'true');
}

export function loadActiveWorkoutDraft(dateIso: string): {
  dateIso: string;
  startedAtMs: number;
  exercises: WorkoutSession['exercises'];
  replacements: WorkoutSession['replacements'];
  notes: string;
  activeIndex: number;
} | null {
  const draft = readLocal<{
    dateIso: string;
    startedAtMs: number;
    exercises: WorkoutSession['exercises'];
    replacements: WorkoutSession['replacements'];
    notes: string;
    activeIndex: number;
  } | null>(LOCAL_KEYS.activeDraft, null);
  if (!draft || draft.dateIso !== dateIso) return null;
  return draft;
}

export function saveActiveWorkoutDraft(draft: {
  dateIso: string;
  startedAtMs: number;
  exercises: WorkoutSession['exercises'];
  replacements: WorkoutSession['replacements'];
  notes: string;
  activeIndex: number;
} | null): void {
  if (!draft) {
    localStorage.removeItem(LOCAL_KEYS.activeDraft);
    return;
  }
  writeLocal(LOCAL_KEYS.activeDraft, draft);
}

const VALID_DAYS = new Set([
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
]);

function ensureIsoDate(input: unknown): string {
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input)) {
    return input;
  }
  return new Date().toISOString().slice(0, 10);
}

function ensureWeekday(input: unknown): WorkoutSession['dayOfWeek'] {
  if (typeof input === 'string' && VALID_DAYS.has(input)) {
    return input as WorkoutSession['dayOfWeek'];
  }
  return 'Monday';
}

function ensureExperience(input: unknown): UserProfile['experience'] {
  if (input === 'beginner' || input === 'intermediate' || input === 'advanced') {
    return input;
  }
  return DEFAULT_PROFILE.experience;
}

export async function loadAllUserData(uid?: string | null): Promise<{
  profile: UserProfile;
  sessions: WorkoutSession[];
  weightLogs: BodyWeightLog[];
  achievements: AchievementRecord[];
  aiRecommendations: AIRecommendation[];
  scheduleOverrides: ScheduleOverride[];
}> {
  const localProfile = readLocal<UserProfile>(LOCAL_KEYS.profile, DEFAULT_PROFILE);
  const localSessions = readLocal<WorkoutSession[]>(LOCAL_KEYS.sessions, []);
  const localWeightLogs = readLocal<BodyWeightLog[]>(LOCAL_KEYS.weightLogs, []);
  const localAchievements = readLocal<AchievementRecord[]>(LOCAL_KEYS.achievements, []);
  const localAiRecs = readLocal<AIRecommendation[]>(LOCAL_KEYS.aiRecs, []);
  const localOverrides = readLocal<ScheduleOverride[]>(LOCAL_KEYS.overrides, []);

  const currentUser = auth.currentUser;
  if (!uid || !currentUser || currentUser.uid !== uid || !currentUser.emailVerified) {
    return {
      profile: localProfile,
      sessions: localSessions,
      weightLogs: localWeightLogs,
      achievements: localAchievements,
      aiRecommendations: localAiRecs,
      scheduleOverrides: localOverrides,
    };
  }

  // Load authenticated user profile from Firestore
  const seedBase = localProfile.uid === 'local-athlete' ? localProfile : DEFAULT_PROFILE;
  const preferredGoogleName =
    seedBase.displayName === 'Athlete' && currentUser.displayName
      ? currentUser.displayName.trim().slice(0, 80) || 'Athlete'
      : seedBase.displayName;
  let profile: UserProfile = {
    ...seedBase,
    uid,
    displayName: preferredGoogleName,
  };
  const profilePath = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (snap.exists()) {
      const data = snap.data();
      profile = {
        uid,
        displayName: String(data.displayName || preferredGoogleName),
        age: Number(data.age ?? seedBase.age),
        heightCm: Number(data.heightCm ?? seedBase.heightCm),
        weightKg: Number(data.weightKg ?? seedBase.weightKg),
        experience: ensureExperience(data.experience),
        goals: Array.isArray(data.goals)
          ? data.goals.filter((g): g is UserProfile['goals'][number] => typeof g === 'string')
          : seedBase.goals,
        equipment: Array.isArray(data.equipment)
          ? data.equipment.filter((e): e is EquipmentId => typeof e === 'string')
          : seedBase.equipment,
        preferredDurationMin: Number(data.preferredDurationMin ?? seedBase.preferredDurationMin),
        defaultRestSec: Number(data.defaultRestSec ?? seedBase.defaultRestSec),
        soundEnabled: Boolean(data.soundEnabled ?? seedBase.soundEnabled),
        createdAt:
          typeof data.createdAt?.toDate === 'function'
            ? data.createdAt.toDate().toISOString()
            : seedBase.createdAt,
        updatedAt:
          typeof data.updatedAt?.toDate === 'function'
            ? data.updatedAt.toDate().toISOString()
            : seedBase.updatedAt,
      };
      writeLocal(LOCAL_KEYS.profile, profile);
    } else {
      profile = await saveUserProfile(profile, uid, true);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, profilePath);
  }

  const sessionsPath = `users/${uid}/sessions`;
  let sessions: WorkoutSession[] = [];
  try {
    const q = query(
      collection(db, 'users', uid, 'sessions'),
      where('userId', '==', uid),
      limit(200)
    );
    const snaps = await getDocs(q);
    sessions = snaps.docs.map((d) => {
      const data = d.data();
      return {
        ...(data as Omit<WorkoutSession, 'createdAt'>),
        createdAt:
          typeof data.createdAt?.toDate === 'function'
            ? data.createdAt.toDate().toISOString()
            : typeof data.dateIso === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.dateIso)
            ? `${data.dateIso}T00:00:00.000Z`
            : new Date().toISOString(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, sessionsPath);
  }

  // Migrate unsynced pre-sign-in local sessions safely
  const existingSessionIds = new Set(sessions.map((s) => s.id));
  for (const localSess of localSessions) {
    if (localSess.userId === 'local-athlete' && !existingSessionIds.has(sanitizeId(localSess.id))) {
      try {
        const migrated = await saveWorkoutSession(localSess, uid);
        sessions.push(migrated);
        existingSessionIds.add(migrated.id);
      } catch (err) {
        console.warn('Skipped local session migration:', err);
      }
    }
  }
  sessions.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  writeLocal(LOCAL_KEYS.sessions, sessions);

  const weightPath = `users/${uid}/weightLogs`;
  let weightLogs: BodyWeightLog[] = [];
  try {
    const q = query(
      collection(db, 'users', uid, 'weightLogs'),
      where('userId', '==', uid),
      limit(200)
    );
    const snaps = await getDocs(q);
    weightLogs = snaps.docs.map((d) => {
      const data = d.data();
      return {
        ...(data as Omit<BodyWeightLog, 'createdAt'>),
        createdAt:
          typeof data.createdAt?.toDate === 'function'
            ? data.createdAt.toDate().toISOString()
            : new Date().toISOString(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, weightPath);
  }

  const existingWeightIds = new Set(weightLogs.map((w) => w.id));
  for (const localLog of localWeightLogs) {
    if (localLog.userId === 'local-athlete' && !existingWeightIds.has(sanitizeId(localLog.id))) {
      try {
        const migrated = await addBodyWeightLog(localLog, uid);
        weightLogs.push(migrated);
        existingWeightIds.add(migrated.id);
      } catch (err) {
        console.warn('Skipped local weight log migration:', err);
      }
    }
  }
  weightLogs.sort((a, b) => a.dateIso.localeCompare(b.dateIso));
  writeLocal(LOCAL_KEYS.weightLogs, weightLogs);

  const achPath = `users/${uid}/achievements`;
  let achievements: AchievementRecord[] = [];
  try {
    const q = query(
      collection(db, 'users', uid, 'achievements'),
      where('userId', '==', uid),
      limit(50)
    );
    const snaps = await getDocs(q);
    achievements = snaps.docs.map((d) => {
      const data = d.data();
      return {
        ...(data as Omit<AchievementRecord, 'earnedAt'>),
        earnedAt:
          typeof data.earnedAt?.toDate === 'function'
            ? data.earnedAt.toDate().toISOString()
            : new Date().toISOString(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, achPath);
  }

  const existingAchKeys = new Set(achievements.map((a) => a.achievementKey));
  for (const localAch of localAchievements) {
    if (localAch.userId === 'local-athlete' && !existingAchKeys.has(localAch.achievementKey)) {
      try {
        const migrated = await saveAchievement(localAch, uid);
        achievements.push(migrated);
        existingAchKeys.add(migrated.achievementKey);
      } catch (err) {
        console.warn('Skipped local achievement migration:', err);
      }
    }
  }
  writeLocal(LOCAL_KEYS.achievements, achievements);

  const recsPath = `users/${uid}/aiRecommendations`;
  let aiRecommendations: AIRecommendation[] = [];
  try {
    const q = query(
      collection(db, 'users', uid, 'aiRecommendations'),
      where('userId', '==', uid),
      limit(50)
    );
    const snaps = await getDocs(q);
    aiRecommendations = snaps.docs.map((d) => {
      const data = d.data();
      return {
        ...(data as Omit<AIRecommendation, 'createdAt'>),
        createdAt:
          typeof data.createdAt?.toDate === 'function'
            ? data.createdAt.toDate().toISOString()
            : new Date().toISOString(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, recsPath);
  }

  const existingRecIds = new Set(aiRecommendations.map((r) => r.id));
  for (const localRec of localAiRecs) {
    if (localRec.userId === 'local-athlete' && !existingRecIds.has(sanitizeId(localRec.id))) {
      try {
        const migrated = await saveAIRecommendation(localRec, uid);
        aiRecommendations.push(migrated);
        existingRecIds.add(migrated.id);
      } catch (err) {
        console.warn('Skipped local AI recommendation migration:', err);
      }
    }
  }
  aiRecommendations.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  writeLocal(LOCAL_KEYS.aiRecs, aiRecommendations.slice(0, 50));

  const ovPath = `users/${uid}/scheduleOverrides`;
  let scheduleOverrides: ScheduleOverride[] = [];
  try {
    const q = query(
      collection(db, 'users', uid, 'scheduleOverrides'),
      where('userId', '==', uid),
      limit(50)
    );
    const snaps = await getDocs(q);
    scheduleOverrides = snaps.docs.map((d) => {
      const data = d.data();
      return {
        ...(data as Omit<ScheduleOverride, 'createdAt'>),
        createdAt:
          typeof data.createdAt?.toDate === 'function'
            ? data.createdAt.toDate().toISOString()
            : new Date().toISOString(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ovPath);
  }

  const existingOvIds = new Set(scheduleOverrides.map((o) => o.id));
  for (const localOv of localOverrides) {
    if (localOv.userId === 'local-athlete' && !existingOvIds.has(sanitizeId(localOv.id))) {
      try {
        const migrated = await saveScheduleOverride(localOv, uid);
        scheduleOverrides.push(migrated);
        existingOvIds.add(migrated.id);
      } catch (err) {
        console.warn('Skipped local schedule override migration:', err);
      }
    }
  }
  writeLocal(LOCAL_KEYS.overrides, scheduleOverrides.slice(0, 50));

  return {
    profile,
    sessions,
    weightLogs,
    achievements,
    aiRecommendations: aiRecommendations.slice(0, 50),
    scheduleOverrides: scheduleOverrides.slice(0, 50),
  };
}

export async function saveUserProfile(
  profile: UserProfile,
  uid?: string | null,
  isCreate = false
): Promise<UserProfile> {
  const safeNum = (val: unknown, min: number, max: number, fallback: number, decimals = 0) => {
    const n = typeof val === 'number' ? val : Number(val);
    if (!Number.isFinite(n)) return fallback;
    const clamped = Math.min(max, Math.max(min, n));
    const factor = Math.pow(10, decimals);
    return Math.round(clamped * factor) / factor;
  };

  const sanitizedGoals = (Array.isArray(profile.goals) ? profile.goals : DEFAULT_PROFILE.goals)
    .filter((g): g is UserProfile['goals'][number] => typeof g === 'string' && g.trim().length > 0)
    .slice(0, 6);
  const sanitizedEquip = (
    Array.isArray(profile.equipment) ? profile.equipment : DEFAULT_PROFILE.equipment
  )
    .filter((e): e is EquipmentId => typeof e === 'string' && e.trim().length > 0)
    .slice(0, 25);

  const sanitized: UserProfile = {
    ...profile,
    uid: uid || profile.uid || 'local-athlete',
    displayName: (profile.displayName || '').trim().slice(0, 80) || 'Athlete',
    age: safeNum(profile.age, 13, 100, DEFAULT_PROFILE.age),
    heightCm: safeNum(profile.heightCm, 100, 250, DEFAULT_PROFILE.heightCm),
    weightKg: safeNum(profile.weightKg, 25, 300, DEFAULT_PROFILE.weightKg, 1),
    experience: ensureExperience(profile.experience),
    goals: sanitizedGoals.length > 0 ? sanitizedGoals : DEFAULT_PROFILE.goals,
    equipment: sanitizedEquip.length > 0 ? sanitizedEquip : ['bodyweight'],
    preferredDurationMin: safeNum(profile.preferredDurationMin, 30, 150, DEFAULT_PROFILE.preferredDurationMin),
    defaultRestSec: safeNum(profile.defaultRestSec, 15, 300, DEFAULT_PROFILE.defaultRestSec),
    soundEnabled: Boolean(profile.soundEnabled),
    updatedAt: new Date().toISOString(),
  };

  writeLocal(LOCAL_KEYS.profile, sanitized);

  if (uid && auth.currentUser?.uid === uid && auth.currentUser?.emailVerified) {
    const path = `users/${uid}`;
    try {
      const ref = doc(db, 'users', uid);
      if (isCreate) {
        await setDoc(ref, {
          uid,
          displayName: sanitized.displayName,
          age: sanitized.age,
          heightCm: sanitized.heightCm,
          weightKg: sanitized.weightKg,
          experience: sanitized.experience,
          goals: sanitized.goals,
          equipment: sanitized.equipment,
          preferredDurationMin: sanitized.preferredDurationMin,
          defaultRestSec: sanitized.defaultRestSec,
          soundEnabled: sanitized.soundEnabled,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          await setDoc(ref, {
            uid,
            displayName: sanitized.displayName,
            age: sanitized.age,
            heightCm: sanitized.heightCm,
            weightKg: sanitized.weightKg,
            experience: sanitized.experience,
            goals: sanitized.goals,
            equipment: sanitized.equipment,
            preferredDurationMin: sanitized.preferredDurationMin,
            defaultRestSec: sanitized.defaultRestSec,
            soundEnabled: sanitized.soundEnabled,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(ref, {
            displayName: sanitized.displayName,
            age: sanitized.age,
            heightCm: sanitized.heightCm,
            weightKg: sanitized.weightKg,
            experience: sanitized.experience,
            goals: sanitized.goals,
            equipment: sanitized.equipment,
            preferredDurationMin: sanitized.preferredDurationMin,
            defaultRestSec: sanitized.defaultRestSec,
            soundEnabled: sanitized.soundEnabled,
            updatedAt: serverTimestamp(),
          });
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  return sanitized;
}

export async function saveWorkoutSession(
  session: WorkoutSession,
  uid?: string | null
): Promise<WorkoutSession> {
  const cleanId = sanitizeId(session.id);
  const clamp = (n: number, min: number, max: number) =>
    Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : min;
  const cleanStatus: WorkoutSession['status'] =
    session.status === 'completed' || session.status === 'partial' || session.status === 'skipped'
      ? session.status
      : 'completed';

  const cleanSession: WorkoutSession = {
    ...session,
    id: cleanId,
    userId: uid || session.userId || 'local-athlete',
    dateIso: ensureIsoDate(session.dateIso),
    dayOfWeek: ensureWeekday(session.dayOfWeek),
    workoutTitle: (session.workoutTitle || '').trim().slice(0, 120) || 'B GYM Workout',
    status: cleanStatus,
    durationSec: clamp(session.durationSec, 0, 28800),
    totalExercises: clamp(session.totalExercises, 0, 10),
    completedExercises: clamp(session.completedExercises, 0, 10),
    completedSets: clamp(session.completedSets, 0, 100),
    totalReps: clamp(session.totalReps, 0, 2000),
    totalVolumeKg: clamp(session.totalVolumeKg, 0, 200000),
    notes: (session.notes || '').slice(0, 1000),
    exercises: stripUndefinedDeep(
      (Array.isArray(session.exercises) ? session.exercises : []).slice(0, 10)
    ),
    replacements: stripUndefinedDeep(
      (Array.isArray(session.replacements) ? session.replacements : []).slice(0, 10)
    ),
  };

  const existing = readLocal<WorkoutSession[]>(LOCAL_KEYS.sessions, []);
  const updated = [cleanSession, ...existing.filter((s) => s.id !== cleanId)].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
  writeLocal(LOCAL_KEYS.sessions, updated);

  if (uid && auth.currentUser?.uid === uid && auth.currentUser?.emailVerified) {
    const path = `users/${uid}/sessions/${cleanId}`;
    try {
      const ref = doc(db, 'users', uid, 'sessions', cleanId);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          id: cleanId,
          userId: uid,
          dateIso: cleanSession.dateIso,
          dayOfWeek: cleanSession.dayOfWeek,
          workoutTitle: cleanSession.workoutTitle,
          status: cleanSession.status,
          durationSec: cleanSession.durationSec,
          totalExercises: cleanSession.totalExercises,
          completedExercises: cleanSession.completedExercises,
          completedSets: cleanSession.completedSets,
          totalReps: cleanSession.totalReps,
          totalVolumeKg: cleanSession.totalVolumeKg,
          notes: cleanSession.notes,
          exercises: cleanSession.exercises,
          replacements: cleanSession.replacements,
          createdAt: serverTimestamp(),
        });
      } else {
        await updateDoc(ref, { notes: cleanSession.notes });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  return cleanSession;
}

export async function addBodyWeightLog(
  log: BodyWeightLog,
  uid?: string | null
): Promise<BodyWeightLog> {
  const cleanId = sanitizeId(log.id);
  const rawWeight = Number(log.weightKg);
  const cleanWeight = Number.isFinite(rawWeight)
    ? Math.min(300, Math.max(25, Math.round(rawWeight * 10) / 10))
    : DEFAULT_PROFILE.weightKg;

  const cleanLog: BodyWeightLog = {
    ...log,
    id: cleanId,
    userId: uid || log.userId || 'local-athlete',
    dateIso: ensureIsoDate(log.dateIso),
    weightKg: cleanWeight,
    note: (log.note || '').slice(0, 200),
  };

  const existing = readLocal<BodyWeightLog[]>(LOCAL_KEYS.weightLogs, []);
  const updated = [...existing.filter((l) => l.id !== cleanId), cleanLog].sort((a, b) =>
    a.dateIso.localeCompare(b.dateIso)
  );
  writeLocal(LOCAL_KEYS.weightLogs, updated);

  if (uid && auth.currentUser?.uid === uid && auth.currentUser?.emailVerified) {
    const path = `users/${uid}/weightLogs/${cleanId}`;
    try {
      await setDoc(doc(db, 'users', uid, 'weightLogs', cleanId), {
        id: cleanId,
        userId: uid,
        dateIso: cleanLog.dateIso,
        weightKg: cleanLog.weightKg,
        note: cleanLog.note,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  return cleanLog;
}

export async function saveAchievement(
  ach: AchievementRecord,
  uid?: string | null
): Promise<AchievementRecord> {
  const cleanId = sanitizeId(ach.id);
  const cleanAch: AchievementRecord = {
    ...ach,
    id: cleanId,
    userId: uid || ach.userId || 'local-athlete',
    achievementKey: (ach.achievementKey || 'milestone').slice(0, 64),
    title: (ach.title || '').trim().slice(0, 100) || 'Milestone Unlocked',
    description: (ach.description || '').trim().slice(0, 240) || 'Training achievement unlocked.',
  };

  const existing = readLocal<AchievementRecord[]>(LOCAL_KEYS.achievements, []);
  if (!existing.some((a) => a.achievementKey === cleanAch.achievementKey)) {
    writeLocal(LOCAL_KEYS.achievements, [...existing, cleanAch]);
  }

  if (uid && auth.currentUser?.uid === uid && auth.currentUser?.emailVerified) {
    const path = `users/${uid}/achievements/${cleanId}`;
    try {
      const ref = doc(db, 'users', uid, 'achievements', cleanId);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          id: cleanId,
          userId: uid,
          achievementKey: cleanAch.achievementKey,
          title: cleanAch.title,
          description: cleanAch.description,
          earnedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  return cleanAch;
}

export async function saveAIRecommendation(
  rec: AIRecommendation,
  uid?: string | null
): Promise<AIRecommendation> {
  const cleanId = sanitizeId(rec.id);
  const cleanCategory: AIRecommendation['category'] =
    rec.category === 'overload' ||
    rec.category === 'recovery' ||
    rec.category === 'volume' ||
    rec.category === 'alternative'
      ? rec.category
      : 'overload';

  const cleanRec: AIRecommendation = {
    ...rec,
    id: cleanId,
    userId: uid || rec.userId || 'local-athlete',
    dateIso: ensureIsoDate(rec.dateIso),
    category: cleanCategory,
    title: (rec.title || '').trim().slice(0, 120) || 'Training Progression Suggestion',
    reason:
      (rec.reason || '').trim().slice(0, 600) ||
      'Maintain controlled technique and steady progressive overload.',
    targetExerciseId: (rec.targetExerciseId || '').slice(0, 80),
  };

  const existing = readLocal<AIRecommendation[]>(LOCAL_KEYS.aiRecs, []);
  writeLocal(
    LOCAL_KEYS.aiRecs,
    [cleanRec, ...existing.filter((r) => r.id !== cleanId)].slice(0, 50)
  );

  if (uid && auth.currentUser?.uid === uid && auth.currentUser?.emailVerified) {
    const path = `users/${uid}/aiRecommendations/${cleanId}`;
    try {
      await setDoc(doc(db, 'users', uid, 'aiRecommendations', cleanId), {
        id: cleanId,
        userId: uid,
        dateIso: cleanRec.dateIso,
        category: cleanRec.category,
        title: cleanRec.title,
        reason: cleanRec.reason,
        targetExerciseId: cleanRec.targetExerciseId,
        status: 'pending',
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  return cleanRec;
}

export async function updateAIRecommendationStatus(
  recId: string,
  status: 'accepted' | 'rejected',
  uid?: string | null
): Promise<void> {
  const cleanId = sanitizeId(recId);
  const existing = readLocal<AIRecommendation[]>(LOCAL_KEYS.aiRecs, []);
  writeLocal(
    LOCAL_KEYS.aiRecs,
    existing.map((r) => (r.id === cleanId ? { ...r, status } : r))
  );

  if (uid && auth.currentUser?.uid === uid && auth.currentUser?.emailVerified) {
    const path = `users/${uid}/aiRecommendations/${cleanId}`;
    try {
      const ref = doc(db, 'users', uid, 'aiRecommendations', cleanId);
      const snap = await getDoc(ref);
      if (snap.exists() && snap.data().status === 'pending') {
        await updateDoc(ref, { status });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }
}

export async function saveScheduleOverride(
  override: ScheduleOverride,
  uid?: string | null
): Promise<ScheduleOverride> {
  const cleanId = sanitizeId(override.id);
  const cleanAction: ScheduleOverride['action'] =
    override.action === 'rescheduled' || override.action === 'skipped'
      ? override.action
      : 'rescheduled';

  const cleanOv: ScheduleOverride = {
    ...override,
    id: cleanId,
    userId: uid || override.userId || 'local-athlete',
    originalDateIso: ensureIsoDate(override.originalDateIso),
    targetDateIso: ensureIsoDate(override.targetDateIso),
    workoutDay: ensureWeekday(override.workoutDay),
    action: cleanAction,
    reason: (override.reason || '').slice(0, 400),
  };

  const existing = readLocal<ScheduleOverride[]>(LOCAL_KEYS.overrides, []);
  writeLocal(
    LOCAL_KEYS.overrides,
    [cleanOv, ...existing.filter((o) => o.id !== cleanId)].slice(0, 50)
  );

  if (uid && auth.currentUser?.uid === uid && auth.currentUser?.emailVerified) {
    const path = `users/${uid}/scheduleOverrides/${cleanId}`;
    try {
      await setDoc(doc(db, 'users', uid, 'scheduleOverrides', cleanId), {
        id: cleanId,
        userId: uid,
        originalDateIso: cleanOv.originalDateIso,
        targetDateIso: cleanOv.targetDateIso,
        workoutDay: cleanOv.workoutDay,
        action: cleanOv.action,
        reason: cleanOv.reason,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  return cleanOv;
}

export function clearUserCacheOnSignOut(): void {
  localStorage.removeItem(LOCAL_KEYS.profile);
  localStorage.removeItem(LOCAL_KEYS.sessions);
  localStorage.removeItem(LOCAL_KEYS.weightLogs);
  localStorage.removeItem(LOCAL_KEYS.achievements);
  localStorage.removeItem(LOCAL_KEYS.aiRecs);
  localStorage.removeItem(LOCAL_KEYS.overrides);
  localStorage.removeItem(LOCAL_KEYS.activeDraft);
}

export function clearAllLocalData(): void {
  Object.values(LOCAL_KEYS).forEach((k) => localStorage.removeItem(k));
}
