import React, { useMemo, useState } from 'react';
import { ArrowRight, Layers, ShieldCheck, Target } from 'lucide-react';
import { AnatomyRegionKey, MuscleGroupId } from '../types';
import { ANATOMY_REGIONS } from '../data/anatomyMetadata';
import { ALL_EXERCISES, MUSCLE_GROUPS } from '../data/exercises';
import { ThreeAnatomyViewer } from '../components/ThreeAnatomyViewer';

interface MuscleAnatomyExplorerPageProps {
  onOpenExercise: (exerciseId: string) => void;
}

export const MuscleAnatomyExplorerPage: React.FC<MuscleAnatomyExplorerPageProps> = ({
  onOpenExercise,
}) => {
  const [selectedGroup, setSelectedGroup] = useState<MuscleGroupId>('Chest');
  const [selectedRegion, setSelectedRegion] = useState<AnatomyRegionKey>('upper_chest');

  const regionsInGroup = useMemo(() => {
    return Object.values(ANATOMY_REGIONS).filter((r) => r.muscleGroup === selectedGroup);
  }, [selectedGroup]);

  const activeInfo = ANATOMY_REGIONS[selectedRegion];

  const handleSelectGroup = (group: MuscleGroupId) => {
    setSelectedGroup(group);
    const first = Object.values(ANATOMY_REGIONS).find((r) => r.muscleGroup === group);
    if (first) setSelectedRegion(first.key);
  };

  const handleSelectRegionFrom3D = (key: AnatomyRegionKey) => {
    setSelectedRegion(key);
    const info = ANATOMY_REGIONS[key];
    if (info) setSelectedGroup(info.muscleGroup);
  };

  const matchingExercises = useMemo(() => {
    const primaryMatches = ALL_EXERCISES.filter((ex) =>
      ex.anatomyMapping.primary.includes(selectedRegion)
    );
    const secondaryMatches = ALL_EXERCISES.filter(
      (ex) =>
        !ex.anatomyMapping.primary.includes(selectedRegion) &&
        ex.anatomyMapping.secondary.includes(selectedRegion)
    );
    return { primaryMatches, secondaryMatches };
  }, [selectedRegion]);

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-800/80 pb-4">
        <div className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
          Human Anatomy & Biomechanics
        </div>
        <h1 className="font-display-heading text-3xl sm:text-4xl font-bold tracking-tight text-slate-50 mt-1">
          Interactive 3D Muscle Explorer
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Click any muscle directly on the 3D model or choose a muscle group below to inspect origins, insertions, joint actions, and targeted exercises.
        </p>
      </div>

      {/* Muscle Group Selector */}
      <div className="flex flex-wrap gap-1.5">
        {MUSCLE_GROUPS.map((mg) => (
          <button
            key={mg}
            type="button"
            onClick={() => handleSelectGroup(mg)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              selectedGroup === mg
                ? 'bg-cyan-500 text-slate-950'
                : 'bg-[#0F141B] text-slate-300 hover:text-white border border-slate-800'
            }`}
          >
            {mg}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* 3D Anatomy Canvas */}
        <div className="xl:col-span-6 space-y-3">
          <ThreeAnatomyViewer
            primaryMuscles={[selectedRegion]}
            secondaryMuscles={regionsInGroup
              .map((r) => r.key)
              .filter((k) => k !== selectedRegion)}
            selectedRegion={selectedRegion}
            onSelectRegion={handleSelectRegionFrom3D}
            heightClass="h-[480px]"
          />
        </div>

        {/* Anatomical Detail & Region Selector */}
        <div className="xl:col-span-6 space-y-5">
          {/* Sub-regions within selected muscle group */}
          <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
              <Layers className="h-4 w-4 text-cyan-400" />
              <span>{selectedGroup} Anatomical Regions</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {regionsInGroup.map((region) => (
                <button
                  key={region.key}
                  type="button"
                  onClick={() => setSelectedRegion(region.key)}
                  className={`text-left rounded-lg border px-3 py-2.5 transition-colors cursor-pointer ${
                    selectedRegion === region.key
                      ? 'border-cyan-500/60 bg-cyan-500/15 text-slate-50'
                      : 'border-slate-800 bg-[#090D13] text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="text-xs font-semibold">{region.name}</div>
                  <div className="text-[11px] text-slate-400 italic truncate">{region.latinName}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Active Region Anatomy Card */}
          <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-5 space-y-4">
            <div>
              <div className="text-xs text-cyan-400 font-semibold">{activeInfo.muscleGroup}</div>
              <h2 className="text-xl font-bold text-slate-50 mt-0.5">{activeInfo.name}</h2>
              <div className="text-xs italic text-slate-400">{activeInfo.latinName}</div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg border border-slate-800 bg-[#090D13] p-3">
                <div className="text-slate-400 font-semibold mb-1">Origin</div>
                <p className="text-slate-200 leading-relaxed">{activeInfo.origin}</p>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#090D13] p-3">
                <div className="text-slate-400 font-semibold mb-1">Insertion</div>
                <p className="text-slate-200 leading-relaxed">{activeInfo.insertion}</p>
              </div>
            </div>

            <div className="rounded-lg border border-slate-800 bg-[#090D13] p-3 text-xs">
              <div className="text-cyan-400 font-semibold mb-1">Primary Joint Actions</div>
              <p className="text-slate-200 leading-relaxed">{activeInfo.jointActions}</p>
            </div>

            <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-xs flex items-start gap-2.5">
              <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <div className="text-emerald-300 font-semibold mb-0.5">
                  Biomechanical & Evidence Note
                </div>
                <p className="text-slate-300 leading-relaxed">{activeInfo.clinicalNote}</p>
              </div>
            </div>
          </div>

          {/* Targeted Exercises */}
          <div className="rounded-xl border border-slate-800 bg-[#0F141B] p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
              <Target className="h-4 w-4 text-cyan-400" />
              <span>Exercises Targeting {activeInfo.name}</span>
            </div>

            {matchingExercises.primaryMatches.length === 0 ? (
              <p className="text-xs text-slate-400">No primary exercises mapped to this region.</p>
            ) : (
              <div className="space-y-2">
                {matchingExercises.primaryMatches.map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => onOpenExercise(ex.id)}
                    className="w-full flex items-center justify-between gap-3 rounded-lg border border-slate-800 bg-[#090D13] hover:border-cyan-500/50 px-3.5 py-2.5 text-left transition-colors cursor-pointer"
                  >
                    <div>
                      <div className="text-sm font-semibold text-slate-100">{ex.name}</div>
                      <div className="text-[11px] text-slate-400">
                        Primary stimulus · {ex.defaultSets} × {ex.repRange} · {ex.difficulty}
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-cyan-400 shrink-0" />
                  </button>
                ))}
              </div>
            )}

            {matchingExercises.secondaryMatches.length > 0 && (
              <div className="pt-2 border-t border-slate-800/80 space-y-2">
                <div className="text-[11px] font-medium text-slate-400">
                  Also recruited as a secondary synergist in:
                </div>
                <div className="flex flex-wrap gap-2">
                  {matchingExercises.secondaryMatches.slice(0, 6).map((ex) => (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => onOpenExercise(ex.id)}
                      className="rounded-lg border border-slate-800 bg-[#090D13] hover:border-slate-600 px-2.5 py-1.5 text-xs text-slate-300 cursor-pointer"
                    >
                      {ex.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
