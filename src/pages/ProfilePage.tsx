import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Check,
  Cloud,
  Flame,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  Plus,
  Save,
  Scale,
  User,
} from 'lucide-react';
import {
  AchievementRecord,
  BodyWeightLog,
  ExperienceMode,
  FitnessGoal,
  UserProfile,
} from '../types';
import { ACHIEVEMENT_DEFINITIONS } from '../data/weeklyProgram';
import { ServerClockState } from '../hooks/useServerTime';
import { StreakPointsSummary } from '../utils/streakPoints';

interface ProfilePageProps {
  clock: ServerClockState;
  profile: UserProfile;
  weightLogs: BodyWeightLog[];
  achievements: AchievementRecord[];
  streakStats: StreakPointsSummary;
  authUser: { uid: string; email: string | null; displayName: string | null } | null;
  authBusy: 'signing-in' | 'signing-out' | null;
  cloudSyncing: boolean;
  pendingVerifyEmail?: string | null;
  authNotice: string | null;
  onClearAuthNotice: () => void;
  onOpenAuth: (mode?: 'signin' | 'signup' | 'verify') => void;
  onSignOutGoogle: () => Promise<void>;
  onSaveProfile: (updated: UserProfile) => Promise<void>;
  onAddWeightLog: (weightKg: number, note: string, dateIso: string) => Promise<void>;
}

const GOAL_OPTIONS: FitnessGoal[] = [
  'Muscle growth',
  'Strength',
  'Fat reduction',
  'Endurance',
  'Athletic fitness',
  'General fitness',
];

export const ProfilePage: React.FC<ProfilePageProps> = ({
  clock,
  profile,
  weightLogs,
  achievements,
  streakStats,
  authUser,
  authBusy,
  cloudSyncing,
  pendingVerifyEmail,
  authNotice,
  onClearAuthNotice,
  onOpenAuth,
  onSignOutGoogle,
  onSaveProfile,
  onAddWeightLog,
}) => {
  const [form, setForm] = useState<UserProfile>(profile);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);

  const [newWeight, setNewWeight] = useState<string>(String(profile.weightKg));
  const [weightNote, setWeightNote] = useState<string>('');
  const [weightError, setWeightError] = useState<string | null>(null);
  const [loggingWeight, setLoggingWeight] = useState(false);

  useEffect(() => {
    setForm(profile);
    setNewWeight(String(profile.weightKg));
  }, [profile]);

  const toggleGoal = (goal: FitnessGoal) => {
    setForm((prev) => {
      const exists = prev.goals.includes(goal);
      if (exists && prev.goals.length === 1) return prev;
      return {
        ...prev,
        goals: exists ? prev.goals.filter((g) => g !== goal) : [...prev.goals, goal],
      };
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.displayName.trim().length < 1 || form.displayName.trim().length > 80) {
      setSaveMsg({ text: 'Please enter a name between 1 and 80 characters.', tone: 'err' });
      return;
    }
    setSaving(true);
    setSaveMsg(null);
    try {
      await onSaveProfile(form);
      setSaveMsg({ text: 'Profile updated.', tone: 'ok' });
    } catch {
      setSaveMsg({ text: 'Saved locally — cloud sync reported an error above.', tone: 'err' });
    } finally {
      setSaving(false);
    }
  };

  const handleLogWeight = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(newWeight);
    if (!Number.isFinite(val) || val < 25 || val > 300) {
      setWeightError('Enter a body weight between 25 and 300 kg.');
      return;
    }
    setWeightError(null);
    setLoggingWeight(true);
    try {
      await onAddWeightLog(val, weightNote.trim(), clock.istDateIso);
      setWeightNote('');
    } finally {
      setLoggingWeight(false);
    }
  };

  const earnedMap = new Map<string, AchievementRecord>(
    achievements.map((a) => [a.achievementKey, a])
  );

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-800/80 pb-4">
        <div className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
          Athlete Identity &amp; Milestones
        </div>
        <h1 className="font-display-heading text-3xl sm:text-4xl font-bold tracking-tight text-slate-50 mt-1">
          Athlete Profile
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Manage body metrics, training difficulty mode, cloud sync, and earned milestones.
        </p>
      </div>

      {/* Athlete Card + Cloud Sync */}
      <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img
              src="/src/assets/images/athlete_avatar_portrait_1797172132245.jpg"
              alt="B GYM Athlete"
              className="h-16 w-16 rounded-xl object-cover border border-cyan-500/40"
            />
            <div>
              <h2 className="text-xl font-bold text-slate-100">{profile.displayName}</h2>
              <div className="text-xs text-slate-400 flex flex-wrap items-center gap-2 mt-0.5 tabular-nums">
                <span className="capitalize text-cyan-400 font-medium">{profile.experience} mode</span>
                <span aria-hidden="true">·</span>
                <span>{profile.heightCm} cm</span>
                <span aria-hidden="true">·</span>
                <span>{profile.weightKg} kg</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-1.5">
                <Cloud
                  className={`h-3.5 w-3.5 ${
                    authUser ? 'text-emerald-400' : 'text-cyan-400'
                  }`}
                />
                {authUser
                  ? cloudSyncing
                    ? `Syncing cloud workouts for ${authUser.email || authUser.displayName || 'Google Account'}...`
                    : `Cloud synced as ${authUser.email || authUser.displayName || 'Google Account'}`
                  : 'Using instant local device persistence (sign in to sync across devices)'}
              </div>
            </div>
          </div>

          <div>
            {authUser ? (
              <button
                type="button"
                disabled={authBusy !== null}
                onClick={() => void onSignOutGoogle()}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#090D13] hover:border-red-500/40 disabled:opacity-60 px-4 py-2.5 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                {authBusy === 'signing-out' ? (
                  <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
                ) : (
                  <LogOut className="h-4 w-4 text-slate-400" />
                )}
                {authBusy === 'signing-out' ? 'Signing Out...' : 'Sign Out'}
              </button>
            ) : pendingVerifyEmail ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenAuth('verify')}
                  className="inline-flex items-center gap-2 rounded-lg bg-amber-500 hover:bg-amber-400 px-4 py-2.5 text-xs font-bold text-slate-950 cursor-pointer"
                >
                  Verify Email
                </button>
                <button
                  type="button"
                  disabled={authBusy !== null}
                  onClick={() => void onSignOutGoogle()}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#090D13] hover:border-red-500/40 disabled:opacity-60 px-3.5 py-2.5 text-xs font-semibold text-slate-200 cursor-pointer"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={authBusy !== null}
                  onClick={() => onOpenAuth('signin')}
                  className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 px-4 py-2.5 text-xs font-bold text-slate-950 cursor-pointer"
                >
                  <LogIn className="h-4 w-4" />
                  Sign In
                </button>
                <button
                  type="button"
                  disabled={authBusy !== null}
                  onClick={() => onOpenAuth('signup')}
                  className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 disabled:opacity-60 px-4 py-2.5 text-xs font-bold text-emerald-300 cursor-pointer"
                >
                  Create Account
                </button>
              </div>
            )}
          </div>
        </div>

        {authNotice && (
          <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 flex items-start justify-between gap-3 text-xs text-amber-200">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
              <span>{authNotice}</span>
            </div>
            <button
              type="button"
              onClick={onClearAuthNotice}
              className="text-amber-300 hover:text-white cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}
        {/* Streak Points & Rank Progress */}
        <div className="border-t border-slate-800/80 pt-4 space-y-3">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-lg border border-slate-800 bg-[#090D13] p-3">
              <div className="text-[11px] text-slate-400">Total Streak Points</div>
              <div className="text-lg font-bold font-mono text-emerald-400 tabular-nums mt-0.5">
                {streakStats.totalPoints.toLocaleString()} pts
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#090D13] p-3">
              <div className="text-[11px] text-slate-400 inline-flex items-center gap-1">
                <Flame className="h-3.5 w-3.5 text-amber-400" />
                Current Streak
              </div>
              <div className="text-lg font-bold text-amber-300 tabular-nums mt-0.5">
                {streakStats.currentStreakDays} {streakStats.currentStreakDays === 1 ? 'Day' : 'Days'}
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#090D13] p-3">
              <div className="text-[11px] text-slate-400">Best Streak</div>
              <div className="text-lg font-bold text-slate-100 tabular-nums mt-0.5">
                {streakStats.bestStreakDays} {streakStats.bestStreakDays === 1 ? 'Day' : 'Days'}
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#090D13] p-3">
              <div className="text-[11px] text-slate-400">Last 7 Days</div>
              <div className="text-lg font-bold font-mono text-cyan-400 tabular-nums mt-0.5">
                +{streakStats.thisWeekPoints.toLocaleString()} pts
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
              <span className="text-slate-300">
                Rank: <strong className={streakStats.rank.tone}>{streakStats.rank.label}</strong>
              </span>
              <span className="text-slate-400">
                {streakStats.nextRank
                  ? `${streakStats.pointsToNextRank.toLocaleString()} pts to ${streakStats.nextRank.label}`
                  : 'Top rank reached'}
              </span>
            </div>
            <div className="h-2 rounded-full bg-[#090D13] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all"
                style={{ width: `${streakStats.rankProgressPct}%` }}
              />
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 tabular-nums pt-0.5">
              <span>Sessions: +{streakStats.breakdown.sessionPoints}</span>
              <span>Sets (+5/set): +{streakStats.breakdown.setPoints}</span>
              <span>Streak Bonus (+15×day): +{streakStats.breakdown.streakBonusPoints}</span>
              <span>Full Weeks (+200): +{streakStats.breakdown.fullWeekBonusPoints}</span>
              <span>Milestones (+100): +{streakStats.breakdown.achievementPoints}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Profile Form */}
        <form
          onSubmit={handleSave}
          className="xl:col-span-7 rounded-xl border border-slate-800 bg-[#0F141B] p-5 space-y-5"
        >
          <div className="flex items-center gap-2 text-sm font-bold text-slate-100">
            <User className="h-4 w-4 text-cyan-400" />
            Biometrics &amp; Training Mode
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5 text-xs">
              <span className="text-slate-400 font-medium">Name / Handle</span>
              <input
                type="text"
                value={form.displayName}
                onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                className="w-full rounded-lg border border-slate-700 bg-[#090D13] px-3 py-2.5 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5 text-xs">
              <span className="text-slate-400 font-medium">Age (years)</span>
              <input
                type="number"
                min={13}
                max={100}
                value={form.age}
                onChange={(e) => setForm({ ...form, age: Number(e.target.value) })}
                className="w-full rounded-lg border border-slate-700 bg-[#090D13] px-3 py-2.5 text-sm text-slate-100 tabular-nums focus:border-cyan-500 focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5 text-xs">
              <span className="text-slate-400 font-medium">Height (cm)</span>
              <input
                type="number"
                min={100}
                max={250}
                value={form.heightCm}
                onChange={(e) => setForm({ ...form, heightCm: Number(e.target.value) })}
                className="w-full rounded-lg border border-slate-700 bg-[#090D13] px-3 py-2.5 text-sm text-slate-100 tabular-nums focus:border-cyan-500 focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5 text-xs">
              <span className="text-slate-400 font-medium">Current Weight (kg)</span>
              <input
                type="number"
                step="0.1"
                min={25}
                max={300}
                value={form.weightKg}
                onChange={(e) => setForm({ ...form, weightKg: Number(e.target.value) })}
                className="w-full rounded-lg border border-slate-700 bg-[#090D13] px-3 py-2.5 text-sm text-slate-100 tabular-nums focus:border-cyan-500 focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5 text-xs">
              <span className="text-slate-400 font-medium">Training Experience Mode</span>
              <select
                value={form.experience}
                onChange={(e) =>
                  setForm({ ...form, experience: e.target.value as ExperienceMode })
                }
                className="w-full rounded-lg border border-slate-700 bg-[#090D13] px-3 py-2.5 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
              >
                <option value="beginner">Beginner (Technique &amp; Base Volume)</option>
                <option value="intermediate">Intermediate (Structured Progression)</option>
                <option value="advanced">Advanced (High-Precision Overload)</option>
              </select>
            </label>

            <label className="block space-y-1.5 text-xs">
              <span className="text-slate-400 font-medium">Preferred Workout Duration (min)</span>
              <input
                type="number"
                min={30}
                max={150}
                step={5}
                value={form.preferredDurationMin}
                onChange={(e) =>
                  setForm({ ...form, preferredDurationMin: Number(e.target.value) })
                }
                className="w-full rounded-lg border border-slate-700 bg-[#090D13] px-3 py-2.5 text-sm text-slate-100 tabular-nums focus:border-cyan-500 focus:outline-none"
              />
            </label>
          </div>

          <div className="space-y-2">
            <div className="text-xs text-slate-400 font-medium">Fitness Objectives</div>
            <div className="flex flex-wrap gap-2">
              {GOAL_OPTIONS.map((goal) => {
                const active = form.goals.includes(goal);
                return (
                  <button
                    key={goal}
                    type="button"
                    onClick={() => toggleGoal(goal)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer transition-colors ${
                      active
                        ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-300'
                        : 'border-slate-800 bg-[#090D13] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {active && <Check className="h-3.5 w-3.5" />}
                    {goal}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-2">
            <span
              className={`text-xs ${
                saveMsg?.tone === 'err' ? 'text-amber-400' : 'text-emerald-400'
              }`}
            >
              {saveMsg?.text}
            </span>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 px-4 py-2.5 text-xs font-bold text-slate-950 cursor-pointer"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>

        {/* Body Weight Check-in Logger */}
        <div className="xl:col-span-5 rounded-xl border border-slate-800 bg-[#0F141B] p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-100">
            <Scale className="h-4 w-4 text-emerald-400" />
            Body Weight Check-In
          </div>

          <form onSubmit={handleLogWeight} className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="number"
                step="0.1"
                min={25}
                max={300}
                value={newWeight}
                onChange={(e) => setNewWeight(e.target.value)}
                aria-label="Weight in kg"
                className="rounded-lg border border-slate-700 bg-[#090D13] px-3 py-2.5 text-sm text-slate-100 tabular-nums focus:border-cyan-500 focus:outline-none"
                placeholder="kg"
              />
              <input
                type="text"
                value={weightNote}
                onChange={(e) => setWeightNote(e.target.value)}
                placeholder="Note (e.g. Morning fasted)"
                className="rounded-lg border border-slate-700 bg-[#090D13] px-3 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
              />
            </div>
            {weightError && (
              <p className="text-xs text-amber-400">{weightError}</p>
            )}
            <button
              type="submit"
              disabled={loggingWeight}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 px-4 py-2.5 text-xs font-bold text-emerald-300 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Log Today&apos;s Weight ({clock.istDateIso})
            </button>
          </form>

          {weightLogs.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-slate-800 max-h-60 overflow-y-auto pr-1">
              {[...weightLogs].reverse().map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#090D13] px-3 py-2 text-xs tabular-nums"
                >
                  <span className="text-slate-400">{entry.dateIso}</span>
                  <span className="font-bold text-slate-100">{entry.weightKg} kg</span>
                  <span className="text-slate-500 truncate max-w-[120px]">
                    {entry.note || 'Check-in'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Achievement Gallery */}
      <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-100">
            <Award className="h-4 w-4 text-cyan-400" />
            Milestones &amp; Achievements
          </div>
          <span className="text-xs text-slate-400 tabular-nums">
            {earnedMap.size} / {ACHIEVEMENT_DEFINITIONS.length} Earned
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {ACHIEVEMENT_DEFINITIONS.map((def) => {
            const earned = earnedMap.get(def.key);
            return (
              <div
                key={def.key}
                className={`rounded-xl border p-4 space-y-2 ${
                  earned
                    ? 'border-emerald-500/40 bg-emerald-500/10'
                    : 'border-slate-800 bg-[#090D13] opacity-75'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span
                    className={`uppercase tracking-wider font-semibold ${
                      earned ? 'text-emerald-400' : 'text-slate-500'
                    }`}
                  >
                    {def.category}
                  </span>
                  {earned ? (
                    <Award className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 text-slate-600" />
                  )}
                </div>
                <div className="text-sm font-bold text-slate-100">{def.title}</div>
                <p className="text-xs text-slate-400 leading-relaxed">{def.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
