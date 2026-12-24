import React, { useEffect, useMemo, useState } from 'react';
import {
  Columns2,
  Info,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { Exercise } from '../types';
import { EXERCISE_ASSET_REGISTRY } from '../data/exercises';
import { resolveExerciseAnimation } from '../data/animationRegistry';
import { MorphMotionCanvas } from './MorphMotionCanvas';

interface ExerciseMotionPlayerProps {
  exercise: Exercise;
}

type ViewMode = 'animated' | 'dual';

function computeMotionProgress(cycle: number): {
  progress: number;
  activeHalf: 'left' | 'right';
  phaseLabel: string;
} {
  // Continuous smooth athletic rep: brief athletic pause at bottom/top, 86% continuous active motion
  if (cycle < 0.06) {
    return {
      progress: 0,
      activeHalf: 'left',
      phaseLabel: 'Start Position · Braced Setup',
    };
  }
  if (cycle < 0.5) {
    const u = (cycle - 0.06) / 0.44;
    const smooth = u * u * (3 - 2 * u);
    return {
      progress: smooth,
      activeHalf: smooth < 0.5 ? 'left' : 'right',
      phaseLabel: 'Concentric Contraction Drive',
    };
  }
  if (cycle < 0.56) {
    return {
      progress: 1,
      activeHalf: 'right',
      phaseLabel: 'Peak Contraction Squeeze',
    };
  }
  const u = (cycle - 0.56) / 0.44;
  const smooth = 1 - u * u * (3 - 2 * u);
  return {
    progress: smooth,
    activeHalf: smooth < 0.5 ? 'left' : 'right',
    phaseLabel: 'Controlled Eccentric Return',
  };
}

export const ExerciseMotionPlayer: React.FC<ExerciseMotionPlayerProps> = ({ exercise }) => {
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [cycle, setCycle] = useState(0);
  const [viewMode, setViewMode] = useState<ViewMode>('animated');
  const [fullscreen, setFullscreen] = useState(false);

  const assetInfo = EXERCISE_ASSET_REGISTRY[exercise.id];
  const { plate, binding } = useMemo(() => resolveExerciseAnimation(exercise), [exercise]);
  const motion = useMemo(() => computeMotionProgress(cycle), [cycle]);

  useEffect(() => {
    setCycle(0);
  }, [exercise.id]);

  useEffect(() => {
    if (!playing) return;
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      setCycle((prev) => (prev + dt * 0.4 * speed) % 1);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [playing, speed]);

  const renderViewport = (expanded: boolean) => {
    const frameBg = plate.isLightBg ? 'bg-[#F3F5F8]' : 'bg-[#090D13]';
    const currentCaption =
      motion.activeHalf === 'left' ? plate.leftPhase : plate.rightPhase;

    return (
      <div className="rounded-xl border border-slate-800 bg-[#090D13] overflow-hidden flex flex-col">
        {/* Top Status Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 px-3.5 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="font-semibold text-green-400">Anatomical Exercise Animator</span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span className="text-slate-200 font-medium truncate">{motion.phaseLabel}</span>
          </div>

          <div className="flex items-center gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 text-green-400 font-medium">
              <span className="h-2.5 w-2.5 rounded-sm bg-green-500" />
              Active Muscles Highlighted Green
            </span>
          </div>
        </div>

        {/* Visual Demonstration Canvas */}
        <div
          className={`relative w-full overflow-hidden flex items-center justify-center ${frameBg} ${
            expanded ? 'min-h-[380px] sm:min-h-[430px] p-4' : 'h-[340px] sm:h-[360px] p-3'
          }`}
        >
          {/* Mode Switcher */}
          <div className="absolute top-3 right-3 z-20 flex items-center gap-1 rounded-lg border border-slate-700/80 bg-[#0D1219]/95 p-1 text-[11px]">
            <button
              type="button"
              onClick={() => setViewMode('animated')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded font-medium cursor-pointer transition-colors ${
                viewMode === 'animated'
                  ? 'bg-green-500/20 text-green-300 border border-green-500/40'
                  : 'text-slate-300 hover:text-white border border-transparent'
              }`}
            >
              <Play className="h-3 w-3" />
              Animated
            </button>
            <button
              type="button"
              onClick={() => setViewMode('dual')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded font-medium cursor-pointer transition-colors ${
                viewMode === 'dual'
                  ? 'bg-green-500/20 text-green-300 border border-green-500/40'
                  : 'text-slate-300 hover:text-white border border-transparent'
              }`}
            >
              <Columns2 className="h-3 w-3" />
              Side-by-Side
            </button>
          </div>

          {viewMode === 'animated' ? (
            /* Continuous GPU Landmark-Warped Anatomical Motion (60fps, zero slide jumps) */
            <div
              className={`relative aspect-[8/9] overflow-hidden rounded-lg ${
                expanded ? 'h-[380px] sm:h-[420px]' : 'h-full max-h-[320px]'
              }`}
            >
              <MorphMotionCanvas
                imageSrc={plate.imageSrc}
                alt={`${exercise.name} continuous anatomical demonstration`}
                anchors={plate.anchors}
                progress={motion.progress}
                singleHalf={plate.singleHalf}
                className="rounded-lg"
              />
            </div>
          ) : plate.singleHalf ? (
            /* Single-half clean reference crop (never displays unrelated opposite half) */
            <div
              className={`relative aspect-[8/9] overflow-hidden rounded-lg border-2 border-green-500/50 ${
                expanded ? 'h-[380px] sm:h-[420px]' : 'h-full max-h-[320px]'
              }`}
            >
              <img
                src={plate.imageSrc}
                alt={`${exercise.name} anatomical reference`}
                referrerPolicy="no-referrer"
                style={{ left: plate.singleHalf === 'right' ? '-102%' : '0%' }}
                className="absolute top-0 h-full w-[202%] max-w-none object-cover select-none pointer-events-none"
              />
              <span className="pointer-events-none absolute bottom-2 left-2 rounded bg-[#0D1219]/90 px-2 py-0.5 text-[10px] font-semibold text-green-300 border border-green-500/30">
                {motion.activeHalf === 'left' ? `1. ${plate.leftLabel}` : `2. ${plate.rightLabel}`}
              </span>
            </div>
          ) : (
            /* Dual-Pose Side-by-Side Reference Sheet */
            <div className="relative w-full max-w-[600px] aspect-[16/9] overflow-hidden rounded-lg">
              <img
                src={plate.imageSrc}
                alt={`${exercise.name} start and end anatomical demonstration`}
                referrerPolicy="no-referrer"
                className="h-full w-full object-contain select-none pointer-events-none"
              />
              <div
                className={`pointer-events-none absolute inset-y-1 left-1 w-[48.5%] rounded-lg border-2 transition-opacity ${
                  motion.activeHalf === 'left'
                    ? 'border-green-500/75 opacity-100'
                    : 'border-slate-500/20 opacity-40'
                }`}
              >
                <span className="absolute bottom-2 left-2 rounded bg-[#0D1219]/90 px-2 py-0.5 text-[10px] font-semibold text-green-300 border border-green-500/30">
                  1. {plate.leftLabel}
                </span>
              </div>
              <div
                className={`pointer-events-none absolute inset-y-1 right-1 w-[48.5%] rounded-lg border-2 transition-opacity ${
                  motion.activeHalf === 'right'
                    ? 'border-green-500/75 opacity-100'
                    : 'border-slate-500/20 opacity-40'
                }`}
              >
                <span className="absolute bottom-2 right-2 rounded bg-[#0D1219]/90 px-2 py-0.5 text-[10px] font-semibold text-green-300 border border-green-500/30">
                  2. {plate.rightLabel}
                </span>
              </div>
            </div>
          )}

          {/* Top-Left Pattern Badge */}
          <div className="pointer-events-none absolute top-3 left-3 z-20 rounded-lg border border-slate-700/80 bg-[#0D1219]/95 px-2.5 py-1.5 text-[11px] text-slate-200 max-w-[230px] truncate">
            {currentCaption}
          </div>

          {/* Bottom-Left Primary Muscle Callout */}
          <div className="pointer-events-none absolute bottom-3 left-3 z-20 rounded-lg border border-green-500/35 bg-[#0D1219]/95 px-2.5 py-1.5 text-[11px] text-slate-200">
            <span className="text-green-400 font-semibold">Green Target:</span>{' '}
            {exercise.primaryMuscles.join(', ')}
          </div>
        </div>

        {/* Playback Controls */}
        <div className="border-t border-slate-800/80 bg-[#0D1219] px-3.5 py-2.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-green-500/15 border border-green-500/40 px-3 py-1.5 text-xs font-semibold text-green-300 hover:bg-green-500/25 cursor-pointer"
              >
                {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {playing ? 'Pause' : 'Play'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setCycle(0);
                  setPlaying(true);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-300 hover:text-white cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Replay
              </button>
            </div>

            <div className="flex items-center gap-1">
              {[0.5, 0.75, 1, 1.25].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSpeed(s)}
                  className={`px-2 py-1 rounded text-[11px] font-mono tabular-nums cursor-pointer ${
                    speed === s
                      ? 'bg-slate-800 text-green-300 border border-green-500/40'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  {s}x
                </button>
              ))}
              {!expanded && (
                <button
                  type="button"
                  onClick={() => setFullscreen(true)}
                  aria-label="Expand exercise demonstration"
                  className="ml-1 p-1.5 rounded-lg border border-slate-800 text-slate-400 hover:text-white cursor-pointer"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Rep Phase Scrubber */}
          <input
            type="range"
            min={0}
            max={0.99}
            step={0.01}
            value={cycle}
            onChange={(e) => {
              setPlaying(false);
              setCycle(parseFloat(e.target.value));
            }}
            aria-label="Scrub repetition phase"
            className="w-full accent-green-500 h-1.5 cursor-pointer"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-green-400" />
              {plate.title}
            </span>
            {assetInfo && (
              <span className="font-mono">
                {exercise.muscleGroup} · {exercise.equipmentRequired[0]?.replace(/_/g, ' ') || 'gym'}
              </span>
            )}
          </div>

          {binding.equipmentNote && (
            <div className="flex items-start gap-1.5 rounded-lg border border-amber-500/25 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-200/90">
              <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-400" />
              <span>{binding.equipmentNote}</span>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {renderViewport(false)}
      {fullscreen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 overflow-y-auto">
          <div className="w-full max-w-4xl rounded-2xl border border-slate-800 bg-[#090D13] p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-100">{exercise.name}</h3>
                <p className="text-xs text-green-400">
                  Green Highlighted Muscles: {exercise.primaryMuscles.join(', ')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFullscreen(false)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:text-white cursor-pointer"
              >
                <Minimize2 className="h-3.5 w-3.5" />
                Close
              </button>
            </div>

            {renderViewport(true)}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg border border-slate-800 bg-[#0F141B] p-3 space-y-1">
                <div className="font-semibold text-green-400">Primary Muscles Engaged</div>
                <p className="text-slate-200">{exercise.primaryMuscles.join(', ')}</p>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#0F141B] p-3 space-y-1">
                <div className="font-semibold text-emerald-400">Secondary Synergists</div>
                <p className="text-slate-200">
                  {exercise.secondaryMuscles.length > 0
                    ? exercise.secondaryMuscles.join(', ')
                    : 'Core stabilization'}
                </p>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#0F141B] p-3 space-y-1 md:col-span-2">
                <div className="font-semibold text-cyan-400">Execution Cues</div>
                <ul className="list-disc pl-4 text-slate-300 space-y-1">
                  {exercise.execution.map((cue, i) => (
                    <li key={i}>{cue}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
