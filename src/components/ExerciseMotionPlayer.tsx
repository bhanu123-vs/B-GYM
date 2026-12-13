import React, { useEffect, useMemo, useState } from 'react';
import {
  Columns2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { Exercise, MovementRigType } from '../types';
import { EXERCISE_ASSET_REGISTRY } from '../data/exercises';
import { MorphAnchor, MorphMotionCanvas } from './MorphMotionCanvas';

interface ExerciseMotionPlayerProps {
  exercise: Exercise;
}

type ViewMode = 'animated' | 'dual';

interface AnatomicalPlateConfig {
  id: string;
  title: string;
  imageSrc: string;
  isLightBg: boolean;
  leftLabel: string;
  rightLabel: string;
  leftPhase: string;
  rightPhase: string;
  anchors: MorphAnchor[];
}

const ANATOMICAL_PLATES: Record<
  | 'chest'
  | 'back_pulldown'
  | 'back_row'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'squat'
  | 'hinge'
  | 'calves'
  | 'core',
  AnatomicalPlateConfig
> = {
  chest: {
    id: 'chest',
    title: 'Chest & Triceps Pressing Mechanics',
    imageSrc: '/src/assets/images/anim_chest_press_1797174495548.jpg',
    isLightBg: true,
    leftLabel: 'Eccentric Stretch',
    rightLabel: 'Concentric Lockout',
    leftPhase: 'Lower & Stretch Target Fibers',
    rightPhase: 'Drive Press to Lockout',
    anchors: [
      // Moving barbell plates, bar center, hands, and elbows
      { a: [0.27, 0.34], b: [0.31, 0.19], weight: 1.4 },
      { a: [0.36, 0.37], b: [0.40, 0.22], weight: 1.5 },
      { a: [0.45, 0.42], b: [0.49, 0.26], weight: 1.4 },
      { a: [0.54, 0.47], b: [0.59, 0.30], weight: 1.5 },
      { a: [0.66, 0.53], b: [0.73, 0.38], weight: 1.4 },
      { a: [0.35, 0.43], b: [0.40, 0.38], weight: 1.2 },
      { a: [0.54, 0.62], b: [0.57, 0.48], weight: 1.2 },
      // Pinned body & bench anchors
      { a: [0.57, 0.42], b: [0.59, 0.42] },
      { a: [0.44, 0.52], b: [0.45, 0.52] },
      { a: [0.32, 0.60], b: [0.32, 0.60] },
      { a: [0.21, 0.68], b: [0.21, 0.68] },
      { a: [0.34, 0.74], b: [0.34, 0.74] },
      { a: [0.10, 0.77], b: [0.10, 0.77] },
      { a: [0.25, 0.87], b: [0.25, 0.87] },
      { a: [0.80, 0.30], b: [0.80, 0.30] },
    ],
  },
  back_pulldown: {
    id: 'back_pulldown',
    title: 'Vertical Pull & Latissimus Mechanics',
    imageSrc: '/src/assets/images/anim_back_pulldown_1797174510175.jpg',
    isLightBg: false,
    leftLabel: 'Full Lat Stretch',
    rightLabel: 'Peak Back Contraction',
    leftPhase: 'Extend Arms & Stretch Lats',
    rightPhase: 'Pull Elbows Down & Squeeze',
    anchors: [
      // Moving bar, hands, elbows, and weight stack
      { a: [0.36, 0.17], b: [0.34, 0.39], weight: 1.5 },
      { a: [0.53, 0.15], b: [0.53, 0.35], weight: 1.5 },
      { a: [0.71, 0.20], b: [0.72, 0.38], weight: 1.5 },
      { a: [0.40, 0.29], b: [0.40, 0.49], weight: 1.3 },
      { a: [0.68, 0.31], b: [0.69, 0.48], weight: 1.3 },
      { a: [0.20, 0.57], b: [0.20, 0.44], weight: 1.2 },
      // Pinned machine, head, shorts, legs
      { a: [0.56, 0.30], b: [0.56, 0.30] },
      { a: [0.53, 0.08], b: [0.53, 0.08] },
      { a: [0.53, 0.64], b: [0.53, 0.64] },
      { a: [0.31, 0.73], b: [0.31, 0.73] },
      { a: [0.32, 0.90], b: [0.32, 0.90] },
    ],
  },
  back_row: {
    id: 'back_row',
    title: 'Horizontal Row & Mid-Back Mechanics',
    imageSrc: '/src/assets/images/anim_cable_row_1797174715211.jpg',
    isLightBg: false,
    leftLabel: 'Scapular Stretch',
    rightLabel: 'Peak Row Squeeze',
    leftPhase: 'Protract Scapulae Forward',
    rightPhase: 'Drive Elbows Back & Squeeze Rhomboids',
    anchors: [
      { a: [0.39, 0.36], b: [0.44, 0.40], weight: 1.5 },
      { a: [0.53, 0.39], b: [0.54, 0.51], weight: 1.4 },
      { a: [0.75, 0.34], b: [0.75, 0.43], weight: 1.4 },
      { a: [0.66, 0.33], b: [0.65, 0.31], weight: 1.1 },
      { a: [0.62, 0.17], b: [0.60, 0.16], weight: 1.1 },
      // Pinned bench, pulley, feet, hips
      { a: [0.13, 0.28], b: [0.13, 0.28] },
      { a: [0.22, 0.65], b: [0.22, 0.65] },
      { a: [0.59, 0.61], b: [0.59, 0.61] },
      { a: [0.72, 0.87], b: [0.72, 0.87] },
    ],
  },
  shoulders: {
    id: 'shoulders',
    title: 'Deltoid & Overhead Press Mechanics',
    imageSrc: '/src/assets/images/anim_shoulder_press_1797174487524.jpg',
    isLightBg: false,
    leftLabel: 'Shoulder Level Start',
    rightLabel: 'Overhead Lockout',
    leftPhase: 'Lower Under Control to Ears',
    rightPhase: 'Press Overhead Through Delts',
    anchors: [
      { a: [0.37, 0.30], b: [0.40, 0.14], weight: 1.5 },
      { a: [0.66, 0.32], b: [0.63, 0.16], weight: 1.5 },
      { a: [0.38, 0.44], b: [0.40, 0.30], weight: 1.3 },
      { a: [0.68, 0.46], b: [0.64, 0.32], weight: 1.3 },
      // Pinned torso, head, legs
      { a: [0.51, 0.26], b: [0.51, 0.26] },
      { a: [0.51, 0.38], b: [0.51, 0.38] },
      { a: [0.47, 0.59], b: [0.47, 0.59] },
      { a: [0.26, 0.72], b: [0.26, 0.72] },
      { a: [0.47, 0.73], b: [0.47, 0.73] },
      { a: [0.44, 0.91], b: [0.44, 0.91] },
    ],
  },
  biceps: {
    id: 'biceps',
    title: 'Biceps, Brachialis & Arm Flexion Mechanics',
    imageSrc: '/src/assets/images/anim_arm_curl_1797174496471.jpg',
    isLightBg: false,
    leftLabel: 'Extended Stretch',
    rightLabel: 'Peak Flexion',
    leftPhase: 'Full Arm Extension Stretch',
    rightPhase: 'Controlled Curl Contraction',
    anchors: [
      // Curved forward swing arc for dumbbells & wrists around elbows
      { a: [0.39, 0.56], b: [0.48, 0.28], arc: [-0.06, 0.02], weight: 1.6 },
      { a: [0.64, 0.52], b: [0.67, 0.27], arc: [0.06, 0.02], weight: 1.6 },
      { a: [0.37, 0.40], b: [0.39, 0.38], weight: 1.2 },
      { a: [0.60, 0.39], b: [0.58, 0.38], weight: 1.2 },
      // Pinned torso, head, legs
      { a: [0.50, 0.15], b: [0.50, 0.15] },
      { a: [0.50, 0.29], b: [0.50, 0.29] },
      { a: [0.50, 0.54], b: [0.50, 0.54] },
      { a: [0.45, 0.72], b: [0.45, 0.72] },
      { a: [0.55, 0.72], b: [0.55, 0.72] },
      { a: [0.43, 0.90], b: [0.43, 0.90] },
      { a: [0.58, 0.88], b: [0.58, 0.88] },
    ],
  },
  triceps: {
    id: 'triceps',
    title: 'Triceps Extension & Lockout Mechanics',
    imageSrc: '/src/assets/images/anim_tricep_pushdown_1797174709625.jpg',
    isLightBg: false,
    leftLabel: 'Flexed Elbow Start',
    rightLabel: 'Full Triceps Lockout',
    leftPhase: 'Stretch Triceps Heads at Top',
    rightPhase: 'Extend Forearms to Squeeze Triceps',
    anchors: [
      { a: [0.47, 0.36], b: [0.35, 0.58], arc: [0.06, 0.02], weight: 1.6 },
      { a: [0.54, 0.37], b: [0.48, 0.56], arc: [0.06, 0.02], weight: 1.6 },
      { a: [0.34, 0.42], b: [0.33, 0.44], weight: 1.2 },
      { a: [0.79, 0.63], b: [0.79, 0.55], weight: 1.2 },
      // Pinned body & cable tower
      { a: [0.40, 0.21], b: [0.40, 0.21] },
      { a: [0.40, 0.33], b: [0.40, 0.33] },
      { a: [0.38, 0.55], b: [0.38, 0.55] },
      { a: [0.37, 0.74], b: [0.37, 0.74] },
      { a: [0.36, 0.92], b: [0.36, 0.92] },
      { a: [0.73, 0.08], b: [0.73, 0.08] },
    ],
  },
  squat: {
    id: 'squat',
    title: 'Lower-Body Squat & Quad/Glute Mechanics',
    imageSrc: '/src/assets/images/anim_leg_squat_1797174487613.jpg',
    isLightBg: false,
    leftLabel: 'Standing Lockout',
    rightLabel: 'Parallel Squat Depth',
    leftPhase: 'Braced Upright Stance',
    rightPhase: 'Controlled Squat & Drive',
    anchors: [
      { a: [0.45, 0.22], b: [0.43, 0.42], weight: 1.4 },
      { a: [0.45, 0.31], b: [0.44, 0.50], weight: 1.4 },
      { a: [0.25, 0.28], b: [0.23, 0.47], weight: 1.5 },
      { a: [0.71, 0.32], b: [0.69, 0.51], weight: 1.5 },
      { a: [0.46, 0.53], b: [0.47, 0.70], weight: 1.4 },
      { a: [0.41, 0.70], b: [0.35, 0.73], weight: 1.3 },
      { a: [0.52, 0.71], b: [0.52, 0.76], weight: 1.3 },
      // Pinned feet & squat rack
      { a: [0.39, 0.87], b: [0.39, 0.87] },
      { a: [0.52, 0.90], b: [0.52, 0.90] },
      { a: [0.40, 0.11], b: [0.40, 0.11] },
      { a: [0.80, 0.09], b: [0.80, 0.09] },
      { a: [0.22, 0.78], b: [0.22, 0.78] },
      { a: [0.86, 0.88], b: [0.86, 0.88] },
    ],
  },
  hinge: {
    id: 'hinge',
    title: 'Posterior Chain Hinge, Hamstring & Glute Mechanics',
    imageSrc: '/src/assets/images/anim_rdl_hinge_1797174701809.jpg',
    isLightBg: false,
    leftLabel: 'Top Lockout',
    rightLabel: 'Deep Hamstring Hinge',
    leftPhase: 'Drive Hips Through & Brace',
    rightPhase: 'Hinge Hips Back & Load Hamstrings',
    anchors: [
      { a: [0.50, 0.14], b: [0.38, 0.31], weight: 1.4 },
      { a: [0.52, 0.30], b: [0.47, 0.39], weight: 1.3 },
      { a: [0.21, 0.58], b: [0.23, 0.78], weight: 1.4 },
      { a: [0.45, 0.53], b: [0.42, 0.72], weight: 1.5 },
      { a: [0.70, 0.49], b: [0.68, 0.65], weight: 1.4 },
      { a: [0.54, 0.50], b: [0.62, 0.52], weight: 1.3 },
      { a: [0.48, 0.72], b: [0.51, 0.73], weight: 1.1 },
      // Pinned feet
      { a: [0.43, 0.90], b: [0.43, 0.90] },
      { a: [0.58, 0.85], b: [0.58, 0.85] },
    ],
  },
  calves: {
    id: 'calves',
    title: 'Gastrocnemius & Soleus Plantarflexion Mechanics',
    imageSrc: '/src/assets/images/anim_calf_raise_1797174714299.jpg',
    isLightBg: false,
    leftLabel: 'Heel Drop Stretch',
    rightLabel: 'Peak Toe Raise',
    leftPhase: 'Controlled Dorsiflexion Stretch',
    rightPhase: 'Drive High Onto Balls of Feet',
    anchors: [
      { a: [0.52, 0.14], b: [0.51, 0.12], weight: 1.3 },
      { a: [0.50, 0.28], b: [0.50, 0.25], weight: 1.3 },
      { a: [0.50, 0.52], b: [0.49, 0.48], weight: 1.3 },
      { a: [0.50, 0.72], b: [0.50, 0.69], weight: 1.3 },
      { a: [0.46, 0.87], b: [0.46, 0.82], weight: 1.5 },
      // Pinned toes & calf block
      { a: [0.54, 0.88], b: [0.54, 0.88] },
      { a: [0.42, 0.90], b: [0.42, 0.90] },
      { a: [0.62, 0.94], b: [0.62, 0.94] },
    ],
  },
  core: {
    id: 'core',
    title: 'Six-Pack Abdominal & Core Flexion Mechanics',
    imageSrc: '/src/assets/images/anim_core_crunch_1797174497087.jpg',
    isLightBg: false,
    leftLabel: 'Ribcage Extension',
    rightLabel: 'Spinal Crunch Peak',
    leftPhase: 'Lengthen Abs Under Tension',
    rightPhase: 'Flex Spine & Contract Six-Pack',
    anchors: [
      { a: [0.51, 0.31], b: [0.59, 0.40], weight: 1.5 },
      { a: [0.50, 0.42], b: [0.53, 0.49], weight: 1.4 },
      { a: [0.48, 0.28], b: [0.52, 0.34], weight: 1.4 },
      { a: [0.35, 0.39], b: [0.39, 0.38], weight: 1.3 },
      { a: [0.67, 0.39], b: [0.73, 0.39], weight: 1.3 },
      { a: [0.50, 0.56], b: [0.50, 0.59], weight: 1.2 },
      // Pinned knees, mat, cable stack
      { a: [0.45, 0.84], b: [0.45, 0.84] },
      { a: [0.58, 0.84], b: [0.58, 0.84] },
      { a: [0.28, 0.08], b: [0.28, 0.08] },
      { a: [0.22, 0.65], b: [0.22, 0.65] },
    ],
  },
};

function selectPlateForExercise(exercise: Exercise): AnatomicalPlateConfig {
  const rig: MovementRigType = exercise.rigType;
  switch (rig) {
    case 'flat_db_press':
    case 'incline_db_press':
    case 'machine_chest_press':
    case 'push_ups':
    case 'cable_fly_low_high':
    case 'cable_fly_mid':
    case 'cable_fly_high_low':
      return ANATOMICAL_PLATES.chest;

    case 'lat_pulldown':
    case 'pull_ups':
    case 'straight_arm_pulldown':
      return ANATOMICAL_PLATES.back_pulldown;

    case 'seated_cable_row':
    case 'barbell_row':
    case 'db_row':
    case 'shrugs':
    case 'reverse_pec_deck':
    case 'face_pull':
      return ANATOMICAL_PLATES.back_row;

    case 'shoulder_press':
    case 'lateral_raise':
      return ANATOMICAL_PLATES.shoulders;

    case 'bicep_curl':
    case 'hammer_curl':
    case 'preacher_curl':
    case 'incline_curl':
    case 'wrist_curl':
    case 'farmers_carry':
      return ANATOMICAL_PLATES.biceps;

    case 'overhead_triceps_ext':
    case 'cable_pushdown':
    case 'chest_dips':
      return ANATOMICAL_PLATES.triceps;

    case 'squat':
    case 'leg_press':
    case 'leg_extension':
      return ANATOMICAL_PLATES.squat;

    case 'rdl':
    case 'leg_curl':
    case 'hip_thrust':
    case 'back_extension':
      return ANATOMICAL_PLATES.hinge;

    case 'calf_raise_standing':
    case 'calf_raise_seated':
      return ANATOMICAL_PLATES.calves;

    case 'cable_crunch':
    case 'reverse_crunch':
    case 'plank':
    case 'side_plank':
    case 'dead_bug':
      return ANATOMICAL_PLATES.core;
  }
}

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
  const plate = useMemo(() => selectPlateForExercise(exercise), [exercise]);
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
            <div className="relative h-full max-h-[340px] aspect-[8/9] overflow-hidden rounded-lg">
              <MorphMotionCanvas
                imageSrc={plate.imageSrc}
                alt={`${exercise.name} continuous anatomical demonstration`}
                anchors={plate.anchors}
                progress={motion.progress}
                className="rounded-lg"
              />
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
