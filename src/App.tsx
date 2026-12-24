import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Bot,
  Calendar,
  Clock,
  Cloud,
  Dumbbell,
  Flame,
  History,
  Home,
  Layers,
  LogIn,
  Menu,
  Play,
  Settings,
  User,
  WifiOff,
  X,
} from 'lucide-react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { auth, formatFirebaseAuthError, googleProvider } from './firebase';
import {
  AIRecommendation,
  AchievementRecord,
  AppPageId,
  BodyWeightLog,
  Exercise,
  ScheduleOverride,
  UserProfile,
  WorkoutSession,
} from './types';
import { useServerTime, getIstDateOffsetIso } from './hooks/useServerTime';
import { ACHIEVEMENT_DEFINITIONS, WEEKLY_PROGRAM } from './data/weeklyProgram';
import {
  DEFAULT_PROFILE,
  addBodyWeightLog,
  clearAllLocalData,
  clearUserCacheOnSignOut,
  hasSeenWelcome,
  loadAllUserData,
  markWelcomeSeen,
  saveAIRecommendation,
  saveAchievement,
  saveScheduleOverride,
  saveUserProfile,
  saveWorkoutSession,
  updateAIRecommendationStatus,
} from './services/storageService';
import {
  calculateStreakPoints,
  estimateSessionEarnedPoints,
} from './utils/streakPoints';
import { BGymLogo } from './components/BGymLogo';
import { AuthModal, AuthModalMode } from './components/AuthModal';
import { WelcomeScreen } from './components/WelcomeScreen';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomeDashboard } from './pages/HomeDashboard';
import { TodayWorkoutPage } from './pages/TodayWorkoutPage';
import { WeeklyCalendarPage } from './pages/WeeklyCalendarPage';
import { ExerciseLibraryPage } from './pages/ExerciseLibraryPage';
import { MuscleAnatomyExplorerPage } from './pages/MuscleAnatomyExplorerPage';
import { AITrainerPage } from './pages/AITrainerPage';
import { WorkoutHistoryPage } from './pages/WorkoutHistoryPage';
import { ProgressAnalyticsPage } from './pages/ProgressAnalyticsPage';
import { ProfilePage } from './pages/ProfilePage';
import { SettingsPage } from './pages/SettingsPage';

interface NavItem {
  id: AppPageId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'today', label: "Today's Workout", icon: Play },
  { id: 'calendar', label: 'Weekly Schedule', icon: Calendar },
  { id: 'library', label: 'Exercise Library', icon: Dumbbell },
  { id: 'anatomy', label: '3D Muscle Anatomy', icon: Layers },
  { id: 'ai-trainer', label: 'AI Trainer', icon: Bot },
  { id: 'history', label: 'Workout History', icon: History },
  { id: 'analytics', label: 'Progress Analytics', icon: BarChart3 },
  { id: 'profile', label: 'Athlete Profile', icon: User },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const MOBILE_PRIMARY_TABS: NavItem[] = [
  { id: 'dashboard', label: 'Home', icon: Home },
  { id: 'today', label: 'Workout', icon: Play },
  { id: 'library', label: 'Library', icon: Dumbbell },
  { id: 'anatomy', label: '3D Body', icon: Layers },
  { id: 'ai-trainer', label: 'Coach', icon: Bot },
];

function evaluateEarnedAchievements(
  newSession: WorkoutSession,
  allSessions: WorkoutSession[],
  existingAchievements: AchievementRecord[],
  baseUtcMs: number
): string[] {
  const already = new Set(existingAchievements.map((a) => a.achievementKey));
  const unlocked: string[] = [];
  const activeSessions = allSessions.filter((s) => s.status !== 'skipped');

  if (!already.has('first_workout') && activeSessions.length >= 1) {
    unlocked.push('first_workout');
  }
  if (!already.has('ten_workouts') && activeSessions.length >= 10) {
    unlocked.push('ten_workouts');
  }
  if (!already.has('twenty_five_workouts') && activeSessions.length >= 25) {
    unlocked.push('twenty_five_workouts');
  }
  if (!already.has('fifty_workouts') && activeSessions.length >= 50) {
    unlocked.push('fifty_workouts');
  }

  // Rolling 7-day consistency check (respects planned Wednesday rest day)
  const last7Dates = new Set<string>();
  for (let d = 0; d < 7; d++) {
    last7Dates.add(getIstDateOffsetIso(baseUtcMs, -d).dateIso);
  }
  const distinctTrainedDaysInWeek = new Set(
    activeSessions.filter((s) => last7Dates.has(s.dateIso)).map((s) => s.dateIso)
  ).size;

  if (!already.has('consistency_champion') && distinctTrainedDaysInWeek >= 4) {
    unlocked.push('consistency_champion');
  }
  if (!already.has('seven_day_milestone') && distinctTrainedDaysInWeek >= 6) {
    unlocked.push('seven_day_milestone');
  }

  // Compare newSession exercises against earlier sessions for PR or progressive overload
  const earlierSessions = activeSessions.filter((s) => s.id !== newSession.id);
  if (earlierSessions.length > 0 && newSession.status !== 'skipped') {
    let hitPr = false;
    let hitOverload = false;

    for (const ex of newSession.exercises) {
      if (ex.skipped) continue;
      const doneSets = ex.sets.filter((st) => st.completed);
      if (doneSets.length === 0) continue;

      const curMaxWeight = Math.max(...doneSets.map((st) => st.weightKg));
      const curVol = doneSets.reduce((acc, st) => acc + st.weightKg * st.reps, 0);

      let prevMaxWeight = 0;
      let prevMaxVol = 0;
      let hadPrior = false;

      for (const prev of earlierSessions) {
        const prevEx = prev.exercises.find((pe) => pe.exerciseId === ex.exerciseId && !pe.skipped);
        if (!prevEx) continue;
        const prevDone = prevEx.sets.filter((st) => st.completed);
        if (prevDone.length === 0) continue;
        hadPrior = true;
        prevMaxWeight = Math.max(prevMaxWeight, ...prevDone.map((st) => st.weightKg));
        prevMaxVol = Math.max(
          prevMaxVol,
          prevDone.reduce((acc, st) => acc + st.weightKg * st.reps, 0)
        );
      }

      if (hadPrior) {
        if (curMaxWeight > prevMaxWeight) hitPr = true;
        if (curVol > prevMaxVol) hitOverload = true;
      }
    }

    if (!already.has('personal_record') && hitPr) {
      unlocked.push('personal_record');
    }
    if (!already.has('progressive_overload') && (hitOverload || hitPr)) {
      unlocked.push('progressive_overload');
    }
  }

  return unlocked;
}

function BGymAppShell() {
  const { clock, resync } = useServerTime();

  const [showWelcome, setShowWelcome] = useState<boolean>(() => !hasSeenWelcome());
  const [activePage, setActivePage] = useState<AppPageId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [libraryExerciseId, setLibraryExerciseId] = useState<string | null>(null);
  const [aiContextExercise, setAiContextExercise] = useState<Exercise | null>(null);

  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState<'signing-in' | 'signing-out' | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>('signin');
  const [pendingVerifyEmail, setPendingVerifyEmail] = useState<string | null>(null);
  const [cloudSyncing, setCloudSyncing] = useState(false);
  const [authUser, setAuthUser] = useState<{
    uid: string;
    email: string | null;
    displayName: string | null;
  } | null>(null);

  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [weightLogs, setWeightLogs] = useState<BodyWeightLog[]>([]);
  const [achievements, setAchievements] = useState<AchievementRecord[]>([]);
  const [aiRecommendations, setAiRecommendations] = useState<AIRecommendation[]>([]);
  const [scheduleOverrides, setScheduleOverrides] = useState<ScheduleOverride[]>([]);
  const [achievementToast, setAchievementToast] = useState<string | null>(null);
  const [syncSuccessToast, setSyncSuccessToast] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const refreshSeqRef = React.useRef(0);
  const pendingSignUpNameRef = React.useRef<string | null>(null);

  const refreshData = useCallback(async (uid?: string | null) => {
    const seq = ++refreshSeqRef.current;
    if (uid) setCloudSyncing(true);
    try {
      const data = await loadAllUserData(uid);
      if (seq !== refreshSeqRef.current) return;
      const pendingName = pendingSignUpNameRef.current;
      setProfile(
        pendingName && !uid
          ? { ...data.profile, displayName: pendingName }
          : data.profile
      );
      setSessions(data.sessions);
      setWeightLogs(data.weightLogs);
      setAchievements(data.achievements);
      setAiRecommendations(data.aiRecommendations);
      setScheduleOverrides(data.scheduleOverrides);
    } catch (err) {
      if (seq !== refreshSeqRef.current) return;
      let msg = err instanceof Error ? err.message : 'Cloud sync could not be loaded.';
      try {
        const parsed = JSON.parse(msg) as { error?: string; path?: string };
        if (parsed.error) {
          msg = `Cloud sync issue (${parsed.path || 'database'}): ${parsed.error}`;
        }
      } catch {
        // plain string
      }
      setAuthNotice(msg);
    } finally {
      if (seq === refreshSeqRef.current) {
        setCloudSyncing(false);
      }
    }
  }, []);

  const formatCloudError = (err: unknown): string => {
    let msg = err instanceof Error ? err.message : 'Cloud sync error occurred.';
    try {
      const parsed = JSON.parse(msg) as { error?: string; path?: string };
      if (parsed.error) {
        msg = `Saved locally · Cloud sync issue (${parsed.path || 'database'}): ${parsed.error}`;
      }
    } catch {
      // plain error string
    }
    return msg;
  };

  useEffect(() => {
    let active = true;
    const unsub = onAuthStateChanged(auth, (user) => {
      if (!active) return;
      setAuthReady(true);
      if (user && user.emailVerified) {
        setAuthUser({
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
        });
        setPendingVerifyEmail(null);
        setAuthNotice(null);
        void refreshData(user.uid);
      } else if (user && !user.emailVerified) {
        setAuthUser(null);
        setPendingVerifyEmail(user.email);
        void refreshData(null);
      } else {
        setAuthUser(null);
        setPendingVerifyEmail(null);
        void refreshData(null);
      }
    });
    return () => {
      active = false;
      unsub();
    };
  }, [refreshData]);

  const handleNavigate = (
    page: AppPageId,
    options?: { exerciseId?: string }
  ) => {
    if (options?.exerciseId && page === 'library') {
      setLibraryExerciseId(options.exerciseId);
    }
    setActivePage(page);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAskAITrainer = (exercise?: Exercise) => {
    setAiContextExercise(exercise ?? null);
    setActivePage('ai-trainer');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveProfile = async (updated: UserProfile) => {
    setProfile(updated);
    try {
      const saved = await saveUserProfile(updated, authUser?.uid);
      setProfile(saved);
    } catch (err) {
      setAuthNotice(formatCloudError(err));
      throw err;
    }
  };

  const handleSaveSession = async (session: WorkoutSession) => {
    let saved = session;
    try {
      saved = await saveWorkoutSession(session, authUser?.uid);
    } catch (err) {
      setAuthNotice(formatCloudError(err));
    }
    const nextSessions = [saved, ...sessions.filter((s) => s.id !== saved.id)];
    setSessions(nextSessions);

    const nextStreakStats = calculateStreakPoints(
      nextSessions,
      scheduleOverrides,
      achievements,
      clock.utcMs
    );

    const newKeys = evaluateEarnedAchievements(
      saved,
      nextSessions,
      achievements,
      clock.utcMs
    );
    const earnedPts = estimateSessionEarnedPoints(
      saved,
      Math.max(1, nextStreakStats.currentStreakDays)
    );
    if (newKeys.length > 0) {
      const newlySaved: AchievementRecord[] = [];
      for (const key of newKeys) {
        const def = ACHIEVEMENT_DEFINITIONS.find((d) => d.key === key);
        if (!def) continue;
        const achPayload: AchievementRecord = {
          id: `ach_${key}`,
          userId: authUser?.uid || 'local-athlete',
          achievementKey: key,
          title: def.title,
          description: def.description,
          earnedAt: new Date().toISOString(),
        };
        try {
          const rec = await saveAchievement(achPayload, authUser?.uid);
          newlySaved.push(rec);
        } catch (err) {
          setAuthNotice(formatCloudError(err));
          newlySaved.push(achPayload);
        }
      }
      if (newlySaved.length > 0) {
        setAchievements((prev) => {
          const seen = new Set(prev.map((a) => a.achievementKey));
          const uniqueNew = newlySaved.filter((a) => !seen.has(a.achievementKey));
          return [...prev, ...uniqueNew];
        });
        const bonusPts = newlySaved.length * 100;
        const ptsSummary =
          earnedPts > 0
            ? ` (+${earnedPts + bonusPts} Streak Points)`
            : ` (+${bonusPts} Streak Points)`;
        setAchievementToast(
          `${newlySaved.map((a) => a.title).join(' · ')}${ptsSummary}`
        );
        window.setTimeout(() => setAchievementToast(null), 6000);
      }
    } else if (earnedPts > 0) {
      setAchievementToast(
        `+${earnedPts} Streak Points earned · ${nextStreakStats.currentStreakDays}-day streak`
      );
      window.setTimeout(() => setAchievementToast(null), 6000);
    }
  };

  const handleSaveRecommendations = async (
    recs: Omit<AIRecommendation, 'id' | 'userId' | 'createdAt'>[]
  ) => {
    const savedList: AIRecommendation[] = [];
    for (let i = 0; i < recs.length; i++) {
      const r = recs[i];
      const full: AIRecommendation = {
        ...r,
        id: `rec_${Date.now()}_${i}`,
        userId: authUser?.uid || 'local-athlete',
        createdAt: new Date().toISOString(),
      };
      try {
        const saved = await saveAIRecommendation(full, authUser?.uid);
        savedList.push(saved);
      } catch (err) {
        setAuthNotice(formatCloudError(err));
        savedList.push(full);
      }
    }
    setAiRecommendations((prev) => [...savedList, ...prev].slice(0, 50));
  };

  const handleUpdateRecommendationStatus = async (
    recId: string,
    status: 'accepted' | 'rejected'
  ) => {
    setAiRecommendations((prev) =>
      prev.map((r) => (r.id === recId ? { ...r, status } : r))
    );
    try {
      await updateAIRecommendationStatus(recId, status, authUser?.uid);
    } catch (err) {
      setAuthNotice(formatCloudError(err));
    }
  };

  const handleAddWeightLog = async (weightKg: number, note: string, dateIso: string) => {
    const payload: BodyWeightLog = {
      id: `wt_${Date.now()}`,
      userId: authUser?.uid || 'local-athlete',
      dateIso,
      weightKg,
      note,
      createdAt: new Date().toISOString(),
    };
    let log = payload;
    try {
      log = await addBodyWeightLog(payload, authUser?.uid);
    } catch (err) {
      setAuthNotice(formatCloudError(err));
    }
    setWeightLogs((prev) =>
      [...prev.filter((w) => w.id !== log.id), log].sort((a, b) =>
        a.dateIso.localeCompare(b.dateIso)
      )
    );
    try {
      const updatedProfile = await saveUserProfile(
        { ...profile, weightKg: log.weightKg },
        authUser?.uid
      );
      setProfile(updatedProfile);
    } catch (err) {
      setAuthNotice(formatCloudError(err));
      setProfile((prev) => ({ ...prev, weightKg: log.weightKg }));
    }
  };

  const handleSaveOverride = async (ov: ScheduleOverride) => {
    let saved = ov;
    try {
      saved = await saveScheduleOverride(ov, authUser?.uid);
    } catch (err) {
      setAuthNotice(formatCloudError(err));
    }
    setScheduleOverrides((prev) => [saved, ...prev.filter((o) => o.id !== saved.id)]);
  };

  const openAuthModal = (mode: AuthModalMode = 'signin') => {
    setAuthNotice(null);
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  };

  const handleSignInGoogle = async (): Promise<boolean> => {
    if (authBusy) return false;
    setAuthNotice(null);
    setAuthBusy('signing-in');
    try {
      const credential = await signInWithPopup(auth, googleProvider);
      if (credential.user && !credential.user.emailVerified) {
        setPendingVerifyEmail(credential.user.email);
        setAuthModalMode('verify');
        setAuthNotice(
          'Your signed-in Google account email is not verified. Cloud sync requires a verified email address.'
        );
        return false;
      } else if (credential.user) {
        setPendingVerifyEmail(null);
        setSyncSuccessToast(
          `Cloud sync connected for ${credential.user.email || credential.user.displayName || 'your Google account'}.`
        );
        window.setTimeout(() => setSyncSuccessToast(null), 5000);
        return true;
      }
      return false;
    } catch (err) {
      setAuthNotice(formatFirebaseAuthError(err));
      return false;
    } finally {
      setAuthBusy(null);
    }
  };

  const handleSignInEmail = async (
    email: string,
    password: string
  ): Promise<'verified' | 'unverified' | 'error'> => {
    if (authBusy) return 'error';
    setAuthNotice(null);
    setAuthBusy('signing-in');
    try {
      const credential = await signInWithEmailAndPassword(auth, email, password);
      if (credential.user.emailVerified) {
        setPendingVerifyEmail(null);
        setSyncSuccessToast(
          `Welcome back! Cloud sync connected for ${credential.user.email || 'your account'}.`
        );
        window.setTimeout(() => setSyncSuccessToast(null), 5000);
        return 'verified';
      }
      setPendingVerifyEmail(credential.user.email);
      return 'unverified';
    } catch (err) {
      setAuthNotice(formatFirebaseAuthError(err));
      return 'error';
    } finally {
      setAuthBusy(null);
    }
  };

  const handleSignUpEmail = async (
    fullName: string,
    email: string,
    password: string
  ): Promise<'verify-sent' | 'error'> => {
    if (authBusy) return 'error';
    setAuthNotice(null);
    setAuthBusy('signing-in');
    try {
      pendingSignUpNameRef.current = fullName;
      const credential = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(credential.user, { displayName: fullName });
      await sendEmailVerification(credential.user);
      setPendingVerifyEmail(credential.user.email);
      const updated = await saveUserProfile({ ...profile, displayName: fullName }, null);
      setProfile(updated);
      return 'verify-sent';
    } catch (err) {
      pendingSignUpNameRef.current = null;
      setAuthNotice(formatFirebaseAuthError(err));
      return 'error';
    } finally {
      setAuthBusy(null);
    }
  };

  const handleResetPassword = async (email: string): Promise<boolean> => {
    if (authBusy) return false;
    setAuthNotice(null);
    setAuthBusy('signing-in');
    try {
      await sendPasswordResetEmail(auth, email);
      return true;
    } catch (err) {
      setAuthNotice(formatFirebaseAuthError(err));
      return false;
    } finally {
      setAuthBusy(null);
    }
  };

  const handleResendVerification = async (): Promise<boolean> => {
    if (authBusy || !auth.currentUser) return false;
    setAuthNotice(null);
    setAuthBusy('signing-in');
    try {
      await sendEmailVerification(auth.currentUser);
      return true;
    } catch (err) {
      setAuthNotice(formatFirebaseAuthError(err));
      return false;
    } finally {
      setAuthBusy(null);
    }
  };

  const handleRefreshVerification = async (): Promise<boolean> => {
    if (authBusy || !auth.currentUser) return false;
    setAuthNotice(null);
    setAuthBusy('signing-in');
    try {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      const user = auth.currentUser;
      if (user.emailVerified) {
        setAuthUser({
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
        });
        setPendingVerifyEmail(null);
        setSyncSuccessToast(
          `Email verified! Cloud sync connected for ${user.email || 'your account'}.`
        );
        window.setTimeout(() => setSyncSuccessToast(null), 5000);
        void refreshData(user.uid);
        return true;
      }
      return false;
    } catch (err) {
      setAuthNotice(formatFirebaseAuthError(err));
      return false;
    } finally {
      setAuthBusy(null);
    }
  };

  const handleSignOutGoogle = async () => {
    if (authBusy) return;
    setAuthNotice(null);
    setAuthBusy('signing-out');
    try {
      refreshSeqRef.current += 1;
      pendingSignUpNameRef.current = null;
      clearUserCacheOnSignOut();
      await signOut(auth);
      setAuthUser(null);
      setPendingVerifyEmail(null);
      setSyncSuccessToast(null);
      setProfile(DEFAULT_PROFILE);
      setSessions([]);
      setWeightLogs([]);
      setAchievements([]);
      setAiRecommendations([]);
      setScheduleOverrides([]);
    } catch (err) {
      setAuthNotice(formatFirebaseAuthError(err));
    } finally {
      setAuthBusy(null);
    }
  };

  const handleResetLocalData = () => {
    clearAllLocalData();
    setProfile(DEFAULT_PROFILE);
    setSessions([]);
    setWeightLogs([]);
    setAchievements([]);
    setAiRecommendations([]);
    setScheduleOverrides([]);
    setAuthNotice(null);
    setAchievementToast(null);
  };

  const todayPlan = WEEKLY_PROGRAM[clock.weekday];
  const pendingRecCount = aiRecommendations.filter((r) => r.status === 'pending').length;
  const streakStats = useMemo(
    () =>
      calculateStreakPoints(
        sessions,
        scheduleOverrides,
        achievements,
        clock.utcMs
      ),
    [sessions, scheduleOverrides, achievements, clock.utcMs]
  );

  return (
    <div className="min-h-screen bg-[#07090D] text-slate-100 flex">
      {showWelcome && (
        <WelcomeScreen
          todayTitle={todayPlan.title}
          onEnter={() => {
            markWelcomeSeen();
            setShowWelcome(false);
          }}
          onOpenAuth={() => {
            markWelcomeSeen();
            setShowWelcome(false);
            openAuthModal('signin');
          }}
        />
      )}

      <AuthModal
        open={authModalOpen}
        initialMode={authModalMode}
        busy={authBusy !== null}
        error={authNotice}
        pendingVerifyEmail={pendingVerifyEmail}
        onClose={() => setAuthModalOpen(false)}
        onClearError={() => setAuthNotice(null)}
        onSignInGoogle={handleSignInGoogle}
        onSignInEmail={handleSignInEmail}
        onSignUpEmail={handleSignUpEmail}
        onResetPassword={handleResetPassword}
        onResendVerification={handleResendVerification}
        onRefreshVerification={handleRefreshVerification}
        onSignOut={handleSignOutGoogle}
      />

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-800/80 bg-[#0A0E14] z-30">
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800/80">
          <button
            type="button"
            onClick={() => handleNavigate('dashboard')}
            className="cursor-pointer"
          >
            <BGymLogo size="md" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`w-full flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/35'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/40 border border-transparent'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className={`h-4 w-4 ${active ? 'text-cyan-400' : 'text-slate-500'}`} />
                  {item.label}
                </span>
                {item.id === 'ai-trainer' && pendingRecCount > 0 && (
                  <span className="text-[11px] font-bold text-cyan-400 tabular-nums">
                    {pendingRecCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800/80 space-y-2">
          <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-3">
            <div className="text-[11px] text-slate-400">Today&apos;s Program</div>
            <div className="text-xs font-bold text-slate-100 mt-0.5 truncate">
              {todayPlan.shortLabel}
            </div>
            <div className="text-[11px] text-cyan-400 mt-0.5 tabular-nums">
              {todayPlan.targetDurationRange}
            </div>
            <button
              type="button"
              onClick={() => handleNavigate('profile')}
              className="mt-2 pt-2 border-t border-slate-800/80 w-full flex items-center justify-between text-[11px] cursor-pointer hover:text-amber-300 transition-colors tabular-nums"
            >
              <span className="inline-flex items-center gap-1 text-amber-400 font-semibold">
                <Flame className="h-3.5 w-3.5" />
                {streakStats.currentStreakDays}d streak
              </span>
              <span className="font-mono font-bold text-emerald-400">
                {streakStats.totalPoints.toLocaleString()} pts
              </span>
            </button>
          </div>
          <div className="text-[11px] text-slate-500 text-center font-medium space-y-0.5">
            <div>NO EXCUSES. JUST PROGRESS.</div>
            <div className="text-emerald-400/90 font-semibold">“No Guts No Glory”</div>
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-20 h-16 border-b border-slate-800/80 bg-[#07090D]/90 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="lg:hidden rounded-lg border border-slate-800 bg-[#0F141B] p-2 text-slate-300 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <div className="lg:hidden">
              <BGymLogo size="sm" />
            </div>

            {/* Live Asia/Kolkata Server Clock */}
            <div className="flex items-center gap-2.5 text-xs tabular-nums min-w-0">
              <Clock className="h-4 w-4 text-cyan-400 shrink-0 hidden sm:block" />
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="font-semibold text-slate-100">{clock.weekday}</span>
                <span className="text-slate-600 hidden sm:inline">·</span>
                <span className="text-slate-300 hidden sm:inline">{clock.istFormattedDate}</span>
                <span className="text-slate-600 hidden sm:inline">·</span>
                <span className="font-mono font-bold text-cyan-400">
                  {clock.istFormattedTime} IST
                </span>
                {clock.syncStatus === 'offline-fallback' && (
                  <span
                    className="inline-flex items-center gap-1 text-[11px] text-amber-400"
                    title="Server unreachable; running from last successful UTC sync"
                  >
                    <WifiOff className="h-3 w-3" />
                    Last sync fallback
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleNavigate('profile')}
              title={`${streakStats.rank.label} · ${streakStats.currentStreakDays}-day streak · ${streakStats.totalPoints.toLocaleString()} Streak Points`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/35 bg-amber-500/10 hover:bg-amber-500/15 px-2.5 py-1.5 text-xs font-semibold text-amber-300 tabular-nums cursor-pointer"
            >
              <Flame className="h-3.5 w-3.5 text-amber-400" />
              <span>{streakStats.currentStreakDays}d</span>
              <span className="text-amber-500/60 hidden sm:inline">·</span>
              <span className="hidden sm:inline font-mono text-emerald-300">
                {streakStats.totalPoints.toLocaleString()} pts
              </span>
            </button>

            {authUser ? (
              <button
                type="button"
                onClick={() => handleNavigate('profile')}
                title={`Cloud synced as ${authUser.email || authUser.displayName || 'Google Account'}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/15 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 cursor-pointer"
              >
                <Cloud className="h-3.5 w-3.5 text-emerald-400" />
                <span className="hidden sm:inline">{cloudSyncing ? 'Syncing...' : 'Synced'}</span>
              </button>
            ) : (
              authReady && (
                <button
                  type="button"
                  onClick={() => openAuthModal(pendingVerifyEmail ? 'verify' : 'signin')}
                  disabled={authBusy !== null}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 px-3 py-1.5 text-xs font-bold text-slate-950 cursor-pointer"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>{pendingVerifyEmail ? 'Verify Email' : 'Sign In'}</span>
                </button>
              )
            )}

            <button
              type="button"
              onClick={() => handleNavigate('profile')}
              aria-label="Open Athlete Profile"
              className="flex items-center gap-2 rounded-lg border border-slate-800 bg-[#0F141B] hover:border-cyan-500/40 px-2.5 py-1.5 text-xs text-slate-200 cursor-pointer"
            >
              <img
                src="/src/assets/images/athlete_avatar_portrait_1797172132245.jpg"
                alt={profile.displayName}
                className="h-6 w-6 rounded-md object-cover"
              />
              <span className="hidden sm:inline font-medium max-w-[110px] truncate">
                {profile.displayName}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleNavigate('settings')}
              aria-label="Open Settings"
              className="rounded-lg border border-slate-800 bg-[#0F141B] hover:border-cyan-500/40 p-2 text-slate-300 hover:text-cyan-300 cursor-pointer"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-x-0 top-16 bottom-16 z-30 bg-[#07090D]/98 border-b border-slate-800 overflow-y-auto p-4 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`w-full flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium cursor-pointer ${
                    active
                      ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/35'
                      : 'text-slate-300 hover:bg-slate-800/40 border border-transparent'
                  }`}
                >
                  <Icon className="h-4 w-4 text-cyan-400" />
                  {item.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Achievement Unlock Banner */}
        {achievementToast && (
          <div className="mx-4 sm:mx-6 mt-4 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-emerald-200">
              <Activity className="h-4 w-4 text-emerald-400 shrink-0" />
              <span>
                <strong>Milestone Unlocked:</strong> {achievementToast}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setAchievementToast(null)}
              className="text-emerald-300 hover:text-white cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {syncSuccessToast && (
          <div className="mx-4 sm:mx-6 mt-4 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 flex items-center justify-between gap-3 text-xs text-emerald-200">
            <div className="flex items-center gap-2">
              <Cloud className="h-4 w-4 text-emerald-400 shrink-0" />
              <span>{syncSuccessToast}</span>
            </div>
            <button
              type="button"
              onClick={() => setSyncSuccessToast(null)}
              className="text-emerald-300 hover:text-white cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {pendingVerifyEmail && !authUser && (
          <div className="mx-4 sm:mx-6 mt-4 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-200">
            <span>
              Verify <strong>{pendingVerifyEmail}</strong> to activate cloud sync across all your devices.
            </span>
            <button
              type="button"
              onClick={() => openAuthModal('verify')}
              className="rounded-lg bg-amber-500 hover:bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 cursor-pointer shrink-0"
            >
              Verify Email
            </button>
          </div>
        )}

        {authNotice && !authModalOpen && (
          <div className="mx-4 sm:mx-6 mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 flex items-center justify-between gap-3 text-xs text-amber-200">
            <span>{authNotice}</span>
            <button
              type="button"
              onClick={() => setAuthNotice(null)}
              className="text-amber-300 hover:text-white cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-8 max-w-7xl w-full mx-auto">
          {activePage === 'dashboard' && (
            <HomeDashboard
              clock={clock}
              profile={profile}
              sessions={sessions}
              aiRecommendations={aiRecommendations}
              scheduleOverrides={scheduleOverrides}
              streakStats={streakStats}
              onNavigate={handleNavigate}
              onStartWorkout={() => handleNavigate('today')}
            />
          )}

          {activePage === 'today' && (
            <TodayWorkoutPage
              clock={clock}
              profile={profile}
              sessions={sessions}
              onSaveSession={handleSaveSession}
              onSaveRecommendations={handleSaveRecommendations}
              onAskAITrainer={handleAskAITrainer}
            />
          )}

          {activePage === 'calendar' && (
            <WeeklyCalendarPage
              clock={clock}
              sessions={sessions}
              scheduleOverrides={scheduleOverrides}
              preferredDurationMin={profile.preferredDurationMin}
              onSaveOverride={handleSaveOverride}
              onOpenExercise={(id) => handleNavigate('library', { exerciseId: id })}
              onGoToToday={() => handleNavigate('today')}
            />
          )}

          {activePage === 'library' && (
            <ExerciseLibraryPage
              availableEquipment={profile.equipment}
              initialExerciseId={libraryExerciseId}
              onClearInitialExercise={() => setLibraryExerciseId(null)}
              onAskAITrainer={handleAskAITrainer}
            />
          )}

          {activePage === 'anatomy' && (
            <MuscleAnatomyExplorerPage
              onOpenExercise={(id) => handleNavigate('library', { exerciseId: id })}
            />
          )}

          {activePage === 'ai-trainer' && (
            <AITrainerPage
              profile={profile}
              sessions={sessions}
              aiRecommendations={aiRecommendations}
              initialExercise={aiContextExercise}
              onUpdateRecommendationStatus={handleUpdateRecommendationStatus}
            />
          )}

          {activePage === 'history' && (
            <WorkoutHistoryPage
              sessions={sessions}
              onNavigate={(p) => handleNavigate(p)}
            />
          )}

          {activePage === 'analytics' && (
            <ProgressAnalyticsPage
              clock={clock}
              sessions={sessions}
              weightLogs={weightLogs}
              streakStats={streakStats}
              onNavigate={(p) => handleNavigate(p)}
            />
          )}

          {activePage === 'profile' && (
            <ProfilePage
              clock={clock}
              profile={profile}
              weightLogs={weightLogs}
              achievements={achievements}
              streakStats={streakStats}
              authUser={authUser}
              authBusy={authBusy}
              cloudSyncing={cloudSyncing}
              pendingVerifyEmail={pendingVerifyEmail}
              authNotice={authNotice}
              onClearAuthNotice={() => setAuthNotice(null)}
              onOpenAuth={(m) => openAuthModal(m || 'signin')}
              onSignOutGoogle={handleSignOutGoogle}
              onSaveProfile={handleSaveProfile}
              onAddWeightLog={handleAddWeightLog}
            />
          )}

          {activePage === 'settings' && (
            <SettingsPage
              clock={clock}
              profile={profile}
              onResyncClock={resync}
              onSaveProfile={handleSaveProfile}
              onResetLocalData={handleResetLocalData}
            />
          )}
        </main>

        {/* Page Footer */}
        <footer className="border-t border-slate-800/80 bg-[#07090D] px-4 sm:px-6 lg:px-8 pt-4 pb-24 lg:pb-6">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
            <span>B GYM · NO EXCUSES. JUST PROGRESS.</span>
            <span className="font-medium text-slate-300">
              created by{' '}
              <span className="text-cyan-400 font-semibold">Bhanu Venkata Nagesh Dakoju</span>
            </span>
          </div>
        </footer>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-20 h-16 border-t border-slate-800 bg-[#0A0E14]/95 backdrop-blur-md grid grid-cols-5">
        {MOBILE_PRIMARY_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activePage === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleNavigate(tab.id)}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium cursor-pointer ${
                active ? 'text-cyan-400' : 'text-slate-400'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BGymAppShell />
    </ErrorBoundary>
  );
}
