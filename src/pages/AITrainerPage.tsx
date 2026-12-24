import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Check,
  FileBarChart,
  Loader2,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import {
  AIRecommendation,
  Exercise,
  UserProfile,
  WorkoutSession,
} from '../types';
import { ALL_EXERCISES, EXERCISE_MAP } from '../data/exercises';
import {
  WeeklyReportResult,
  fetchWeeklyAIReport,
  sendTrainerChat,
} from '../services/aiService';
import { getIstDateOffsetIso } from '../hooks/useServerTime';

interface AITrainerPageProps {
  profile: UserProfile;
  sessions: WorkoutSession[];
  aiRecommendations: AIRecommendation[];
  initialExercise?: Exercise | null;
  onUpdateRecommendationStatus: (recId: string, status: 'accepted' | 'rejected') => Promise<void>;
}

const QUICK_PROMPTS = [
  'How do I perform my selected exercise safely?',
  'Am I recovering properly given my recent sessions?',
  'How did I perform this week?',
  'Should I increase weight on my main compound lifts?',
  'What safe alternative can I do if a cable machine is occupied?',
];

export const AITrainerPage: React.FC<AITrainerPageProps> = ({
  profile,
  sessions,
  aiRecommendations,
  initialExercise = null,
  onUpdateRecommendationStatus,
}) => {
  const [selectedExerciseId, setSelectedExerciseId] = useState<string>(
    initialExercise?.id || ''
  );
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant'; text: string }[]>([
    {
      role: 'assistant',
      text:
        sessions.length > 0
          ? `Welcome back, ${profile.displayName}. I have your ${sessions.length} recorded session${sessions.length === 1 ? '' : 's'} and gym equipment profile loaded. Ask about exercise form, recovery, or progressive overload.`
          : `Welcome, ${profile.displayName}. You do not have any recorded workout sessions yet, so I can give general evidence-based technique and program guidance now—and personalized load progression once you log your first workout.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [recoveryFeedback, setRecoveryFeedback] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const [weeklyReport, setWeeklyReport] = useState<WeeklyReportResult | null>(null);
  const [isLoadingReport, setIsLoadingReport] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialExercise?.id) {
      setSelectedExerciseId(initialExercise.id);
    }
  }, [initialExercise?.id]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isSending]);

  const activeExercise = selectedExerciseId ? EXERCISE_MAP[selectedExerciseId] ?? null : null;

  const handleSend = async (overrideText?: string) => {
    const text = (overrideText ?? input).trim();
    if (!text || isSending) return;

    const nextHistory = [...messages, { role: 'user' as const, text }];
    setMessages(nextHistory);
    if (!overrideText) setInput('');
    setChatError(null);
    setIsSending(true);

    try {
      const res = await sendTrainerChat({
        message: text,
        history: messages,
        profile,
        recentSessions: sessions.slice(0, 10),
        activeExercise,
        recoveryFeedback: recoveryFeedback.trim() || undefined,
      });
      setMessages((prev) => [...prev, { role: 'assistant', text: res.reply }]);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Unable to reach AI Trainer.');
    } finally {
      setIsSending(false);
    }
  };

  const handleGenerateWeeklyReport = async () => {
    setIsLoadingReport(true);
    setReportError(null);
    try {
      const cutoffDate = getIstDateOffsetIso(Date.now(), -6).dateIso;
      const recentWeekSessions = sessions.filter((s) => s.dateIso >= cutoffDate);
      const report = await fetchWeeklyAIReport({
        weekSessions: recentWeekSessions,
        profile,
        sorenessNotes: recoveryFeedback.trim() || 'No soreness notes entered.',
      });
      setWeeklyReport(report);
    } catch (err) {
      setReportError(err instanceof Error ? err.message : 'Failed to generate weekly report.');
    } finally {
      setIsLoadingReport(false);
    }
  };

  const pendingRecs = aiRecommendations.filter((r) => r.status === 'pending');
  const reviewedRecs = aiRecommendations.filter((r) => r.status !== 'pending');

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-800/80 pb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
            Intelligent Coaching Engine
          </div>
          <h1 className="font-display-heading text-3xl sm:text-4xl font-bold tracking-tight text-slate-50 mt-1">
            AI Personal Trainer
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Honest, training-grounded guidance using your real workout history, recovery notes, and equipment checklist.
          </p>
        </div>

        <button
          type="button"
          onClick={handleGenerateWeeklyReport}
          disabled={isLoadingReport}
          className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-cyan-400 disabled:opacity-60 cursor-pointer"
        >
          {isLoadingReport ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <FileBarChart className="h-4 w-4" />
          )}
          Generate Weekly AI Report
        </button>
      </div>

      {/* Safety Notice */}
      <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 px-4 py-3 flex items-start gap-3 text-xs text-slate-300">
        <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
        <div>
          <strong className="text-amber-300">Coaching & Safety Scope:</strong> B GYM provides structured strength and conditioning guidance. It does not diagnose injuries—if you experience sharp joint pain, dizziness, or numbness, stop the movement and consult a qualified clinician.
        </div>
      </div>

      {/* Weekly Report Panel if generated */}
      {reportError && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-xs text-red-300">
          {reportError}
        </div>
      )}

      {weeklyReport && (
        <div className="rounded-xl border border-cyan-500/30 bg-[#0F141B] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-100">
              <Sparkles className="h-4 w-4 text-cyan-400" />
              Weekly AI Performance & Recovery Report
            </div>
            <button
              type="button"
              onClick={() => setWeeklyReport(null)}
              className="text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg border border-slate-800 bg-[#090D13] p-3.5 space-y-1">
              <div className="font-semibold text-cyan-400">Consistency Assessment</div>
              <p className="text-slate-300 leading-relaxed">{weeklyReport.consistencyAssessment}</p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#090D13] p-3.5 space-y-1">
              <div className="font-semibold text-emerald-400">Strength Progression</div>
              <p className="text-slate-300 leading-relaxed">{weeklyReport.strengthProgression}</p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#090D13] p-3.5 space-y-1">
              <div className="font-semibold text-slate-200">Muscle Volume Balance</div>
              <p className="text-slate-300 leading-relaxed">{weeklyReport.muscleVolumeBalance}</p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#090D13] p-3.5 space-y-1">
              <div className="font-semibold text-amber-300">Recovery Observation</div>
              <p className="text-slate-300 leading-relaxed">{weeklyReport.recoveryObservation}</p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg border border-slate-800 bg-[#090D13] p-3.5 space-y-1.5">
              <div className="font-semibold text-slate-200">Key Improvements</div>
              <ul className="space-y-1 text-slate-300 list-disc pl-4">
                {(weeklyReport.keyImprovements || []).map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#090D13] p-3.5 space-y-1.5">
              <div className="font-semibold text-cyan-300">Next Week Adjustments</div>
              <ul className="space-y-1 text-slate-300 list-disc pl-4">
                {(weeklyReport.nextWeekAdjustments || []).map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Conversational Trainer */}
        <div className="xl:col-span-7 rounded-xl border border-slate-800 bg-[#0F141B] flex flex-col overflow-hidden">
          <div className="p-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-lg bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center">
                <Bot className="h-5 w-5 text-cyan-400" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-100">Coach Dialogue</div>
                <div className="text-[11px] text-slate-400 tabular-nums">
                  {sessions.length > 0
                    ? `Grounded in ${Math.min(sessions.length, 10)} recent sessions`
                    : 'General exercise-science mode (0 workouts logged yet)'}
                </div>
              </div>
            </div>

            <select
              value={selectedExerciseId}
              onChange={(e) => setSelectedExerciseId(e.target.value)}
              aria-label="Context exercise"
              className="rounded-lg border border-slate-700 bg-[#090D13] px-3 py-2 text-xs text-slate-200 max-w-xs focus:border-cyan-500 focus:outline-none"
            >
              <option value="">No specific exercise selected</option>
              {ALL_EXERCISES.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  Context: {ex.name}
                </option>
              ))}
            </select>
          </div>

          {/* Optional Recovery/Soreness Context */}
          <div className="px-4 py-2.5 border-b border-slate-800/80 bg-[#090D13]">
            <input
              type="text"
              value={recoveryFeedback}
              onChange={(e) => setRecoveryFeedback(e.target.value)}
              placeholder="Optional recovery context (e.g., 'Mild chest soreness, slept 7 hrs, feeling strong')"
              className="w-full bg-transparent text-xs text-slate-200 placeholder-slate-500 focus:outline-none"
            />
          </div>

          {/* Chat Thread */}
          <div className="p-4 space-y-3 h-[380px] overflow-y-auto">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-4 py-3 text-xs leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-cyan-500 text-slate-950 font-medium'
                      : 'border border-slate-800 bg-[#090D13] text-slate-200'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {isSending && (
              <div className="flex justify-start">
                <div className="rounded-xl border border-slate-800 bg-[#090D13] px-4 py-3 text-xs text-slate-400 inline-flex items-center gap-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-400" />
                  Analyzing biomechanics and training logs...
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {chatError && (
            <div className="mx-4 mb-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {chatError}
            </div>
          )}

          {/* Quick Prompt Chips */}
          <div className="px-4 py-2.5 border-t border-slate-800/80 flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => handleSend(q)}
                disabled={isSending}
                className="rounded-lg border border-slate-800 bg-[#090D13] hover:border-cyan-500/40 px-2.5 py-1.5 text-[11px] text-slate-300 hover:text-cyan-300 cursor-pointer transition-colors"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input Box */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSend();
            }}
            className="p-3 border-t border-slate-800 flex items-center gap-2 bg-[#090D13]"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about form cues, progression, swaps, or recovery..."
              className="flex-1 rounded-lg border border-slate-700 bg-[#0F141B] px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || isSending}
              className="inline-flex items-center justify-center rounded-lg bg-cyan-500 px-4 py-2.5 text-slate-950 font-bold text-xs hover:bg-cyan-400 disabled:opacity-50 cursor-pointer min-h-[42px]"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>

        {/* Progressive Overload & Recovery Recommendations Queue */}
        <div className="xl:col-span-5 rounded-xl border border-slate-800 bg-[#0F141B] p-4 space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-100">
              AI Progressive Overload & Recovery Queue
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Generated after completed sessions. You stay in control—accept or reject every adjustment.
            </p>
          </div>

          {pendingRecs.length === 0 ? (
            <div className="rounded-lg border border-slate-800 bg-[#090D13] p-5 text-center space-y-2">
              <Sparkles className="h-6 w-6 text-slate-500 mx-auto" />
              <div className="text-xs font-medium text-slate-300">No pending recommendations</div>
              <p className="text-[11px] text-slate-400">
                Complete a workout and request post-session AI review to receive tailored load or rep adjustments.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {pendingRecs.map((rec) => {
                const targetEx = EXERCISE_MAP[rec.targetExerciseId];
                return (
                  <div
                    key={rec.id}
                    className="rounded-lg border border-cyan-500/30 bg-[#090D13] p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="uppercase tracking-wider font-semibold text-cyan-400">
                        {rec.category}
                      </span>
                      <span className="text-slate-500 tabular-nums">{rec.dateIso}</span>
                    </div>
                    <div className="text-sm font-bold text-slate-100">{rec.title}</div>
                    {targetEx && (
                      <div className="text-[11px] text-slate-400">
                        Target: <strong className="text-slate-200">{targetEx.name}</strong>
                      </div>
                    )}
                    <p className="text-xs text-slate-300 leading-relaxed">{rec.reason}</p>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => void onUpdateRecommendationStatus(rec.id, 'accepted')}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => void onUpdateRecommendationStatus(rec.id, 'rejected')}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                        Reject
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {reviewedRecs.length > 0 && (
            <div className="pt-3 border-t border-slate-800 space-y-2">
              <div className="text-xs font-semibold text-slate-400">
                Recent Decisions ({reviewedRecs.length})
              </div>
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {reviewedRecs.slice(0, 8).map((rec) => (
                  <div
                    key={rec.id}
                    className="rounded-lg border border-slate-800/80 bg-[#090D13] px-3 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-slate-200 truncate">{rec.title}</div>
                      <div className="text-[11px] text-slate-500 tabular-nums">{rec.dateIso}</div>
                    </div>
                    <span
                      className={`text-[11px] font-semibold uppercase ${
                        rec.status === 'accepted' ? 'text-emerald-400' : 'text-slate-500'
                      }`}
                    >
                      {rec.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
