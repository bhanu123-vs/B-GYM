import React, { useEffect, useMemo, useState } from 'react';
import { Check, Dumbbell, Filter, Search, Sparkles } from 'lucide-react';
import { DifficultyLevel, EquipmentId, Exercise, MuscleGroupId } from '../types';
import {
  ALL_EXERCISES,
  EQUIPMENT_LABELS,
  EXERCISE_MAP,
  MUSCLE_GROUPS,
  isExerciseCompatibleWithEquipment,
} from '../data/exercises';
import { ExerciseDetailView } from '../components/ExerciseDetailView';

interface ExerciseLibraryPageProps {
  availableEquipment: EquipmentId[];
  initialExerciseId?: string | null;
  onClearInitialExercise?: () => void;
  onAskAITrainer: (exercise: Exercise) => void;
}

export const ExerciseLibraryPage: React.FC<ExerciseLibraryPageProps> = ({
  availableEquipment,
  initialExerciseId,
  onClearInitialExercise,
  onAskAITrainer,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(initialExerciseId ?? null);
  const [searchQuery, setSearchQuery] = useState('');
  const [muscleFilter, setMuscleFilter] = useState<MuscleGroupId | 'All'>('All');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyLevel | 'All'>('All');
  const [equipmentOnly, setEquipmentOnly] = useState<boolean>(false);

  useEffect(() => {
    if (initialExerciseId) {
      setSelectedId(initialExerciseId);
    }
  }, [initialExerciseId]);

  const activeExercise = selectedId ? EXERCISE_MAP[selectedId] ?? null : null;

  const filteredExercises = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ALL_EXERCISES.filter((ex) => {
      if (muscleFilter !== 'All' && ex.muscleGroup !== muscleFilter) return false;
      if (difficultyFilter !== 'All' && ex.difficulty !== difficultyFilter) return false;
      if (equipmentOnly && !isExerciseCompatibleWithEquipment(ex, availableEquipment)) return false;
      if (q) {
        const hay = `${ex.name} ${ex.muscleGroup} ${ex.targetRegion} ${ex.primaryMuscles.join(' ')} ${ex.secondaryMuscles.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [searchQuery, muscleFilter, difficultyFilter, equipmentOnly, availableEquipment]);

  if (activeExercise) {
    return (
      <ExerciseDetailView
        exercise={activeExercise}
        availableEquipment={availableEquipment}
        onBack={() => {
          setSelectedId(null);
          onClearInitialExercise?.();
        }}
        onSwitchExercise={(alt) => setSelectedId(alt.id)}
        onAskAITrainer={onAskAITrainer}
        showSwitchAction={false}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
            Exercise Science Library
          </div>
          <h1 className="font-display-heading text-3xl sm:text-4xl font-bold tracking-tight text-slate-50 mt-1">
            Biomechanics & Exercise Index
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {ALL_EXERCISES.length} evidence-informed exercises with 3D anatomy, movement demos, coaching cues, and target-preserving alternatives.
          </p>
        </div>
        <div className="text-xs text-slate-400 tabular-nums">
          Showing <strong className="text-slate-100">{filteredExercises.length}</strong> of {ALL_EXERCISES.length} exercises
        </div>
      </div>

      {/* Filters Bar */}
      <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-5 relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search exercise, muscle, or region..."
              className="w-full rounded-lg border border-slate-700 bg-[#090D13] pl-9 pr-3 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value as DifficultyLevel | 'All')}
              aria-label="Filter by difficulty"
              className="w-full rounded-lg border border-slate-700 bg-[#090D13] px-3 py-2.5 text-sm text-slate-200 focus:border-cyan-500 focus:outline-none"
            >
              <option value="All">All Difficulties</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>

          <div className="md:col-span-4 flex items-center justify-between md:justify-end gap-3">
            <button
              type="button"
              onClick={() => setEquipmentOnly((v) => !v)}
              className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                equipmentOnly
                  ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                  : 'border-slate-700 bg-[#090D13] text-slate-300 hover:border-slate-600'
              }`}
            >
              {equipmentOnly ? <Check className="h-3.5 w-3.5" /> : <Filter className="h-3.5 w-3.5" />}
              Compatible With My Gym
            </button>
          </div>
        </div>

        {/* Muscle Group Tabs */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => setMuscleFilter('All')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              muscleFilter === 'All'
                ? 'bg-cyan-500 text-slate-950 font-bold'
                : 'bg-[#090D13] text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            All Muscles
          </button>
          {MUSCLE_GROUPS.map((mg) => (
            <button
              key={mg}
              type="button"
              onClick={() => setMuscleFilter(mg)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                muscleFilter === mg
                  ? 'bg-cyan-500 text-slate-950 font-bold'
                  : 'bg-[#090D13] text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {mg}
            </button>
          ))}
        </div>
      </div>

      {/* Results Grid */}
      {filteredExercises.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-10 text-center space-y-3">
          <Dumbbell className="h-8 w-8 text-slate-500 mx-auto" />
          <h3 className="text-base font-semibold text-slate-200">No matching exercises</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Try clearing your search term or turning off the equipment filter to view the full library.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setMuscleFilter('All');
              setDifficultyFilter('All');
              setEquipmentOnly(false);
            }}
            className="rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-4 py-2 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/25 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredExercises.map((ex) => {
            const compat = isExerciseCompatibleWithEquipment(ex, availableEquipment);
            return (
              <div
                key={ex.id}
                onClick={() => setSelectedId(ex.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedId(ex.id);
                  }
                }}
                className="group rounded-xl border border-slate-800 bg-[#0F141B] hover:border-cyan-500/50 p-4 flex flex-col justify-between gap-4 transition-colors cursor-pointer"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-cyan-400">{ex.muscleGroup}</span>
                    <span className={compat ? 'text-emerald-400' : 'text-amber-400'}>
                      {compat ? 'Gym Ready' : 'Missing Gear'}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-100 group-hover:text-cyan-300 transition-colors">
                    {ex.name}
                  </h3>
                  <div className="text-xs text-slate-400">{ex.targetRegion}</div>
                  <div className="text-xs text-slate-300 pt-1">
                    <span className="text-slate-500">Primary:</span> {ex.primaryMuscles.join(', ')}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2 text-xs text-slate-400 tabular-nums">
                  <span>
                    {ex.defaultSets} × {ex.repRange} · {ex.difficulty}
                  </span>
                  <span className="inline-flex items-center gap-1 text-cyan-400 font-medium group-hover:translate-x-0.5 transition-transform">
                    <Sparkles className="h-3.5 w-3.5" />
                    Inspect 3D
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
