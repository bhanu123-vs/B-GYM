import React, { useState } from 'react';
import {
  ArrowRightLeft,
  Calendar,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  Dumbbell,
  Play,
} from 'lucide-react';
import { AppPageId, WorkoutSession } from '../types';

interface WorkoutHistoryPageProps {
  sessions: WorkoutSession[];
  onNavigate: (page: AppPageId) => void;
}

export const WorkoutHistoryPage: React.FC<WorkoutHistoryPageProps> = ({
  sessions,
  onNavigate,
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(
    sessions[0]?.id ?? null
  );

  const handleExportJson = () => {
    const payload = JSON.stringify(sessions, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `b-gym-workout-history-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-800/80 pb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
            Training Logbook
          </div>
          <h1 className="font-display-heading text-3xl sm:text-4xl font-bold tracking-tight text-slate-50 mt-1">
            Workout History
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Every logged session, set, weight, replacement, and coaching note stored cleanly.
          </p>
        </div>

        {sessions.length > 0 && (
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#0F141B] hover:border-cyan-500/40 px-3.5 py-2 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            <Download className="h-4 w-4 text-cyan-400" />
            Export History (JSON)
          </button>
        )}
      </div>

      {sessions.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-10 text-center space-y-3">
          <Dumbbell className="h-8 w-8 text-slate-500 mx-auto" />
          <h3 className="text-base font-bold text-slate-200">No Workout History Recorded Yet</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            B GYM never invents fake training logs. Complete your first workout session to see detailed set-by-set records here.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('today')}
            className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-cyan-400 cursor-pointer"
          >
            <Play className="h-3.5 w-3.5" />
            Go to Today&apos;s Workout
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {sessions.map((session) => {
            const isOpen = expandedId === session.id;
            const durationMin = Math.max(1, Math.round(session.durationSec / 60));

            return (
              <div
                key={session.id}
                className="rounded-xl border border-slate-800 bg-[#0F141B] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : session.id)}
                  className="w-full p-4 flex flex-wrap items-center justify-between gap-4 text-left hover:bg-slate-900/40 transition-colors cursor-pointer"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-cyan-400" />
                        {session.dateIso}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-semibold uppercase ${
                          session.status === 'completed'
                            ? 'text-emerald-400'
                            : session.status === 'partial'
                              ? 'text-amber-400'
                              : 'text-slate-500'
                        }`}
                      >
                        {session.status}
                      </span>
                    </div>
                    <div className="text-base font-bold text-slate-100">
                      {session.workoutTitle}
                    </div>
                  </div>

                  <div className="flex items-center gap-5 text-xs tabular-nums">
                    <div>
                      <div className="text-slate-400">Duration</div>
                      <div className="font-bold text-slate-100 inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-cyan-400" />
                        {durationMin}m
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Sets</div>
                      <div className="font-bold text-slate-100">{session.completedSets}</div>
                    </div>
                    <div>
                      <div className="text-slate-400">Volume</div>
                      <div className="font-bold text-emerald-400">
                        {session.totalVolumeKg.toLocaleString()} kg
                      </div>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-slate-400" />
                    )}
                  </div>
                </button>

                {isOpen && (
                  <div className="border-t border-slate-800 p-4 space-y-4 bg-[#090D13]">
                    {session.notes && (
                      <div className="rounded-lg border border-slate-800 bg-[#0F141B] p-3 text-xs text-slate-300">
                        <span className="font-semibold text-slate-400">Session Notes: </span>
                        {session.notes}
                      </div>
                    )}

                    {session.replacements.length > 0 && (
                      <div className="rounded-lg border border-cyan-500/20 bg-cyan-500/5 p-3 space-y-1 text-xs">
                        <div className="font-semibold text-cyan-300 flex items-center gap-1.5">
                          <ArrowRightLeft className="h-3.5 w-3.5" />
                          Exercise Swaps During Session
                        </div>
                        {session.replacements.map((rep, idx) => (
                          <div key={idx} className="text-slate-300">
                            {rep.originalExerciseName} →{' '}
                            <strong className="text-slate-100">{rep.replacementExerciseName}</strong>
                            {rep.reason ? ` (${rep.reason})` : ''}
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {session.exercises.map((ex, idx) => (
                        <div
                          key={`${ex.exerciseId}-${idx}`}
                          className="rounded-lg border border-slate-800 bg-[#0F141B] p-3 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <div className="text-sm font-semibold text-slate-100">
                                {ex.exerciseName}
                              </div>
                              <div className="text-[11px] text-slate-400">
                                {ex.muscleGroup} · Target {ex.targetRepRange}
                              </div>
                            </div>
                            {ex.skipped && (
                              <span className="text-[11px] text-amber-400 font-medium">
                                Skipped
                              </span>
                            )}
                          </div>

                          <div className="space-y-1 text-xs tabular-nums">
                            {ex.sets.map((s) => (
                              <div
                                key={s.setNumber}
                                className="flex items-center justify-between text-slate-300 border-t border-slate-800/60 pt-1"
                              >
                                <span className="text-slate-500">Set {s.setNumber}</span>
                                <span>
                                  {s.weightKg} kg × {s.reps} reps
                                </span>
                                <span
                                  className={
                                    s.completed ? 'text-emerald-400' : 'text-slate-500'
                                  }
                                >
                                  {s.completed ? 'Done' : 'Unchecked'}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
