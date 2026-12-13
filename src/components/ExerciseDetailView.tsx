import React, { useState } from 'react';
import { ArrowLeft, ArrowRightLeft, Bot, Check, Dumbbell, Layers, PlayCircle, Sparkles } from 'lucide-react';
import { EquipmentId, Exercise } from '../types';
import { EQUIPMENT_LABELS, getExerciseAlternatives } from '../data/exercises';
import { ThreeAnatomyViewer } from './ThreeAnatomyViewer';
import { ExerciseMotionPlayer } from './ExerciseMotionPlayer';
import { TechniqueAnalysisPanel } from './TechniqueAnalysisPanel';

interface ExerciseDetailViewProps {
  exercise: Exercise;
  availableEquipment: EquipmentId[];
  onBack?: () => void;
  onSwitchExercise?: (replacement: Exercise) => void;
  onAskAITrainer?: (exercise: Exercise) => void;
  showSwitchAction?: boolean;
}

export const ExerciseDetailView: React.FC<ExerciseDetailViewProps> = ({
  exercise,
  availableEquipment,
  onBack,
  onSwitchExercise,
  onAskAITrainer,
  showSwitchAction = false,
}) => {
  const [activeLayer, setActiveLayer] = useState<'all' | 'anatomy' | 'motion' | 'technique'>('all');
  const [showAltModal, setShowAltModal] = useState(false);

  const alternatives = getExerciseAlternatives(exercise.id, availableEquipment);

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div className="space-y-1.5">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-cyan-300 mb-1 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>
          )}
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="text-cyan-400 font-medium">{exercise.muscleGroup}</span>
            <span aria-hidden="true">·</span>
            <span>{exercise.targetRegion}</span>
            <span aria-hidden="true">·</span>
            <span>{exercise.difficulty}</span>
          </div>
          <h2 className="font-display-heading text-3xl sm:text-4xl font-bold tracking-tight text-slate-50">
            {exercise.name}
          </h2>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400 tabular-nums">
            <span>
              <strong className="text-slate-200">Primary:</strong> {exercise.primaryMuscles.join(', ')}
            </span>
            {exercise.secondaryMuscles.length > 0 && (
              <span>
                <strong className="text-slate-200">Secondary:</strong> {exercise.secondaryMuscles.join(', ')}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {onAskAITrainer && (
            <button
              type="button"
              onClick={() => onAskAITrainer(exercise)}
              className="inline-flex items-center gap-2 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3.5 py-2 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20 cursor-pointer whitespace-nowrap"
            >
              <Bot className="h-4 w-4" />
              Ask AI Coach
            </button>
          )}
          {showSwitchAction && (
            <button
              type="button"
              onClick={() => setShowAltModal(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400 cursor-pointer whitespace-nowrap"
            >
              <ArrowRightLeft className="h-4 w-4" />
              SWITCH EXERCISE
            </button>
          )}
        </div>
      </div>

      {/* Quick Prescription Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-3.5">
          <div className="text-[11px] text-slate-400">Prescription</div>
          <div className="text-base font-bold text-slate-100 tabular-nums mt-0.5">
            {exercise.defaultSets} sets × {exercise.repRange}
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-3.5">
          <div className="text-[11px] text-slate-400">Rest Interval</div>
          <div className="text-base font-bold text-cyan-400 tabular-nums mt-0.5">
            {exercise.restSeconds}s
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-3.5">
          <div className="text-[11px] text-slate-400">Difficulty</div>
          <div className="text-base font-bold text-slate-100 mt-0.5">{exercise.difficulty}</div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-3.5">
          <div className="text-[11px] text-slate-400">Equipment</div>
          <div className="text-xs font-medium text-slate-200 mt-1 truncate">
            {exercise.equipmentRequired.map((e) => EQUIPMENT_LABELS[e] || e).join(', ')}
          </div>
        </div>
      </div>

      {/* Layer Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-[#0F141B] p-1 text-xs">
          {[
            { id: 'all', label: 'All 3 Layers' },
            { id: 'anatomy', label: 'Layer A · 3D Anatomy' },
            { id: 'motion', label: 'Layer B · Movement Demo' },
            { id: 'technique', label: 'Layer C · Technique' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveLayer(tab.id as typeof activeLayer)}
              className={`px-3 py-1.5 rounded-md font-medium transition-colors whitespace-nowrap cursor-pointer ${
                activeLayer === tab.id
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Layer A + Layer B Split */}
      {(activeLayer === 'all' || activeLayer === 'anatomy' || activeLayer === 'motion') && (
        <div className={`grid gap-4 ${activeLayer === 'all' ? 'grid-cols-1 xl:grid-cols-2' : 'grid-cols-1'}`}>
          {(activeLayer === 'all' || activeLayer === 'anatomy') && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                <Layers className="h-4 w-4 text-cyan-400" />
                <span>Layer A — Interactive 3D Muscle Anatomy</span>
              </div>
              <ThreeAnatomyViewer
                primaryMuscles={exercise.anatomyMapping.primary}
                secondaryMuscles={exercise.anatomyMapping.secondary}
                heightClass={activeLayer === 'anatomy' ? 'h-[480px]' : 'h-[380px]'}
              />
            </div>
          )}
          {(activeLayer === 'all' || activeLayer === 'motion') && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                <PlayCircle className="h-4 w-4 text-green-400" />
                <span>Layer B — 3D Exercise Animator (Green Muscle Highlight)</span>
              </div>
              <ExerciseMotionPlayer exercise={exercise} />
            </div>
          )}
        </div>
      )}

      {/* Layer C Technique & Biomechanics */}
      {(activeLayer === 'all' || activeLayer === 'technique') && (
        <TechniqueAnalysisPanel exercise={exercise} />
      )}

      {/* Alternatives Section */}
      <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-semibold text-slate-100">
              Target-Preserving Exercise Alternatives
            </h4>
            <p className="text-xs text-slate-400">
              Preserve muscle emphasis when equipment is busy or uncomfortable.
            </p>
          </div>
          {showSwitchAction && (
            <button
              type="button"
              onClick={() => setShowAltModal(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/25 cursor-pointer"
            >
              <ArrowRightLeft className="h-3.5 w-3.5" />
              Switch Exercise
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {alternatives.slice(0, 3).map(({ exercise: alt, keyDifference, equipmentMatch }) => (
            <div
              key={alt.id}
              className="rounded-lg border border-slate-800 bg-[#090D13] p-3.5 flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-cyan-400 font-medium">{alt.difficulty}</span>
                  <span className={equipmentMatch ? 'text-emerald-400' : 'text-amber-400'}>
                    {equipmentMatch ? 'Equipment Ready' : 'Missing Equipment'}
                  </span>
                </div>
                <div className="font-semibold text-sm text-slate-100">{alt.name}</div>
                <div className="text-[11px] text-slate-400">
                  {alt.defaultSets} × {alt.repRange} · {alt.equipmentRequired.map((e) => EQUIPMENT_LABELS[e] || e).join(', ')}
                </div>
                <p className="text-xs text-slate-300 leading-relaxed pt-1">{keyDifference}</p>
              </div>
              {onSwitchExercise && (
                <button
                  type="button"
                  onClick={() => onSwitchExercise(alt)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-cyan-500 hover:text-slate-950 hover:border-cyan-400 px-3 py-2 text-xs font-semibold text-slate-100 transition-colors cursor-pointer"
                >
                  Select {alt.name}
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Alternative Switch Modal */}
      {showAltModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-slate-800 bg-[#0F141B] p-5 space-y-4 max-h-[88vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-100">
                  Switch Exercise — {exercise.name}
                </h3>
                <p className="text-xs text-slate-400">
                  Your completed sets in other exercises and original history stay intact.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAltModal(false)}
                className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:text-white cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="space-y-3">
              {alternatives.map(({ exercise: alt, keyDifference, equipmentMatch }) => (
                <div
                  key={alt.id}
                  className="rounded-xl border border-slate-800 bg-[#090D13] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-semibold text-slate-100 text-sm">{alt.name}</span>
                      <span className="text-slate-500">·</span>
                      <span className={equipmentMatch ? 'text-emerald-400' : 'text-amber-400'}>
                        {equipmentMatch ? 'Available in your gym' : 'Requires unchecked equipment'}
                      </span>
                    </div>
                    <div className="text-xs text-cyan-400">
                      {alt.primaryMuscles.join(', ')} · {alt.defaultSets} sets × {alt.repRange}
                    </div>
                    <p className="text-xs text-slate-300">{keyDifference}</p>
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-400 pt-0.5">
                      <Dumbbell className="h-3 w-3" />
                      <span>{alt.equipmentRequired.map((e) => EQUIPMENT_LABELS[e] || e).join(', ')}</span>
                    </div>
                  </div>
                  {onSwitchExercise && (
                    <button
                      type="button"
                      onClick={() => {
                        onSwitchExercise(alt);
                        setShowAltModal(false);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-cyan-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-cyan-400 shrink-0 cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Use This Exercise
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
