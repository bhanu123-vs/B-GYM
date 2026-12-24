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
  singleHalf?: 'left' | 'right';
  anchors: MorphAnchor[];
}

const ANATOMICAL_PLATES: Record<
  | 'chest'
  | 'cable_fly'
  | 'incline_db_fly'
  | 'push_ups'
  | 'chest_dips'
  | 'back_pulldown'
  | 'back_row'
  | 'shoulders'
  | 'lateral_raise'
  | 'front_raise'
  | 'face_pull'
  | 'reverse_fly'
  | 'biceps'
  | 'wrist_curl'
  | 'farmers_carry'
  | 'triceps'
  | 'overhead_triceps'
  | 'squat'
  | 'bulgarian_split_squat'
  | 'leg_press'
  | 'leg_extension'
  | 'hinge'
  | 'good_morning'
  | 'hip_thrust'
  | 'glute_bridge'
  | 'leg_curl'
  | 'calves'
  | 'core'
  | 'ab_crunch'
  | 'cable_woodchopper'
  | 'plank'
  | 'side_plank',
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
  cable_fly: {
    id: 'cable_fly',
    title: 'Chest Fly Adduction Mechanics',
    imageSrc: '/src/assets/images/anim_cable_fly_1798094634328.jpg',
    isLightBg: false,
    leftLabel: 'Wide Chest Stretch',
    rightLabel: 'Midline Squeeze',
    leftPhase: 'Open Arms Wide & Stretch Pecs',
    rightPhase: 'Sweep Hands Together & Squeeze Chest',
    anchors: [
      // Moving hands, handles & elbows sweeping across chest
      { a: [0.18, 0.38], b: [0.54, 0.42], arc: [0.02, 0.08], weight: 1.7 },
      { a: [0.29, 0.34], b: [0.38, 0.39], weight: 1.4 },
      { a: [0.82, 0.37], b: [0.61, 0.42], arc: [-0.02, 0.08], weight: 1.7 },
      { a: [0.71, 0.34], b: [0.66, 0.38], weight: 1.4 },
      // Pinned head, torso, stance & cable towers
      { a: [0.52, 0.19], b: [0.52, 0.19] },
      { a: [0.42, 0.30], b: [0.44, 0.30] },
      { a: [0.59, 0.30], b: [0.60, 0.30] },
      { a: [0.51, 0.45], b: [0.51, 0.45] },
      { a: [0.48, 0.56], b: [0.48, 0.56] },
      { a: [0.39, 0.70], b: [0.39, 0.70] },
      { a: [0.64, 0.70], b: [0.64, 0.70] },
      { a: [0.34, 0.90], b: [0.34, 0.90] },
      { a: [0.68, 0.92], b: [0.68, 0.92] },
      { a: [0.93, 0.25], b: [0.93, 0.25] },
      { a: [0.93, 0.72], b: [0.93, 0.72] },
      { a: [0.04, 0.10], b: [0.04, 0.10] },
    ],
  },
  incline_db_fly: {
    id: 'incline_db_fly',
    title: 'Incline Bench Dumbbell Fly Mechanics',
    imageSrc: '/src/assets/images/anim_incline_db_fly_1798121427537.jpg',
    isLightBg: false,
    leftLabel: 'Wide Bench Stretch',
    rightLabel: 'Upper-Chest Squeeze',
    leftPhase: 'Open Arms Wide on Incline Bench Stretching Upper Pecs',
    rightPhase: 'Sweep Dumbbells Together Above Upper Chest',
    anchors: [
      // Moving dumbbells & elbows sweeping inward in wide fly arc
      { a: [0.19, 0.28], b: [0.45, 0.16], arc: [-0.04, -0.05], weight: 1.7 },
      { a: [0.30, 0.34], b: [0.36, 0.28], weight: 1.4 },
      { a: [0.86, 0.30], b: [0.57, 0.16], arc: [0.04, -0.05], weight: 1.7 },
      { a: [0.71, 0.38], b: [0.65, 0.28], weight: 1.4 },
      // Pinned head, torso, legs, feet & incline bench
      { a: [0.56, 0.24], b: [0.56, 0.24] },
      { a: [0.52, 0.34], b: [0.52, 0.34] },
      { a: [0.44, 0.44], b: [0.44, 0.44] },
      { a: [0.36, 0.56], b: [0.36, 0.56] },
      { a: [0.41, 0.68], b: [0.41, 0.68] },
      { a: [0.15, 0.64], b: [0.15, 0.64] },
      { a: [0.41, 0.92], b: [0.41, 0.92] },
      { a: [0.14, 0.87], b: [0.14, 0.87] },
      { a: [0.73, 0.72], b: [0.73, 0.72] },
    ],
  },
  push_ups: {
    id: 'push_ups',
    title: 'Bodyweight Push-Up Press Mechanics',
    imageSrc: '/src/assets/images/anim_push_ups_1798094640464.jpg',
    isLightBg: false,
    leftLabel: 'Top Plank Lockout',
    rightLabel: 'Lowered Chest Depth',
    leftPhase: 'Brace Straight Plank & Extend Arms',
    rightPhase: 'Lower Chest With Elbows ~45° Tucked',
    anchors: [
      // Moving head, shoulders, chest, elbows, hips
      { a: [0.15, 0.41], b: [0.14, 0.58], weight: 1.5 },
      { a: [0.34, 0.46], b: [0.34, 0.63], weight: 1.5 },
      { a: [0.27, 0.56], b: [0.28, 0.71], weight: 1.4 },
      { a: [0.19, 0.65], b: [0.22, 0.75], weight: 1.3 },
      { a: [0.44, 0.66], b: [0.53, 0.71], weight: 1.4 },
      { a: [0.57, 0.62], b: [0.59, 0.69], weight: 1.3 },
      { a: [0.73, 0.69], b: [0.75, 0.74], weight: 1.1 },
      // Pinned hands and toes on floor
      { a: [0.15, 0.82], b: [0.16, 0.83] },
      { a: [0.40, 0.86], b: [0.40, 0.86] },
      { a: [0.84, 0.76], b: [0.85, 0.77] },
      { a: [0.91, 0.78], b: [0.92, 0.79] },
    ],
  },
  chest_dips: {
    id: 'chest_dips',
    title: 'Forward-Leaning Chest Dips Mechanics',
    imageSrc: '/src/assets/images/anim_chest_dips_1798121041712.jpg',
    isLightBg: false,
    leftLabel: 'Top Bar Support',
    rightLabel: 'Forward-Lean Bottom',
    leftPhase: 'Brace Shoulders Down & Lock Arms on Bars',
    rightPhase: 'Lean Torso Forward & Lower Chest to Bar Level',
    anchors: [
      // Moving head, torso, shoulders & bent elbows
      { a: [0.62, 0.11], b: [0.69, 0.25], weight: 1.5 },
      { a: [0.57, 0.27], b: [0.59, 0.40], weight: 1.5 },
      { a: [0.44, 0.24], b: [0.49, 0.32], weight: 1.4 },
      { a: [0.39, 0.38], b: [0.33, 0.34], weight: 1.4 },
      // Pinned hands on parallel bars, hips, lower legs & dip frame
      { a: [0.39, 0.53], b: [0.39, 0.53] },
      { a: [0.61, 0.52], b: [0.61, 0.52] },
      { a: [0.44, 0.58], b: [0.44, 0.58] },
      { a: [0.32, 0.87], b: [0.32, 0.87] },
      { a: [0.22, 0.90], b: [0.22, 0.90] },
      { a: [0.16, 0.65], b: [0.16, 0.65] },
      { a: [0.84, 0.65], b: [0.84, 0.65] },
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
  lateral_raise: {
    id: 'lateral_raise',
    title: 'Lateral Deltoid Raise Mechanics',
    imageSrc: '/src/assets/images/anim_lateral_raise_1798094638985.jpg',
    isLightBg: false,
    leftLabel: 'Arms Down Start',
    rightLabel: 'Shoulder-Height Raise',
    leftPhase: 'Lower Slowly With Light Elbow Bend',
    rightPhase: 'Sweep Arms Wide to Shoulder Height',
    anchors: [
      // Moving dumbbells & elbows swinging outward in arc
      { a: [0.39, 0.53], b: [0.15, 0.22], arc: [-0.08, 0.04], weight: 1.7 },
      { a: [0.37, 0.41], b: [0.29, 0.24], arc: [-0.04, 0.02], weight: 1.4 },
      { a: [0.66, 0.51], b: [0.84, 0.25], arc: [0.06, 0.04], weight: 1.7 },
      { a: [0.62, 0.39], b: [0.71, 0.24], arc: [0.03, 0.02], weight: 1.4 },
      // Pinned head, torso, hips, legs & feet
      { a: [0.51, 0.12], b: [0.51, 0.12] },
      { a: [0.41, 0.25], b: [0.42, 0.24] },
      { a: [0.59, 0.25], b: [0.59, 0.24] },
      { a: [0.52, 0.28], b: [0.52, 0.28] },
      { a: [0.52, 0.40], b: [0.52, 0.40] },
      { a: [0.50, 0.52], b: [0.50, 0.52] },
      { a: [0.44, 0.72], b: [0.44, 0.72] },
      { a: [0.57, 0.70], b: [0.57, 0.70] },
      { a: [0.43, 0.92], b: [0.43, 0.92] },
      { a: [0.60, 0.90], b: [0.60, 0.90] },
    ],
  },
  front_raise: {
    id: 'front_raise',
    title: 'Anterior Deltoid Front Raise Mechanics',
    imageSrc: '/src/assets/images/anim_front_raise_1798121045051.jpg',
    isLightBg: false,
    leftLabel: 'Arms Lowered Start',
    rightLabel: 'Forward Shoulder Raise',
    leftPhase: 'Control Dumbbells Down in Front of Thighs',
    rightPhase: 'Raise Straight Forward to Shoulder Height',
    anchors: [
      // Moving dumbbells & elbows raising forward
      { a: [0.42, 0.54], b: [0.69, 0.22], arc: [0.08, 0.03], weight: 1.7 },
      { a: [0.66, 0.53], b: [0.83, 0.22], arc: [0.07, 0.02], weight: 1.6 },
      { a: [0.37, 0.39], b: [0.54, 0.24], weight: 1.4 },
      // Pinned standing posture
      { a: [0.50, 0.11], b: [0.50, 0.11] },
      { a: [0.50, 0.29], b: [0.50, 0.29] },
      { a: [0.50, 0.51], b: [0.50, 0.51] },
      { a: [0.46, 0.73], b: [0.46, 0.73] },
      { a: [0.56, 0.73], b: [0.56, 0.73] },
      { a: [0.43, 0.92], b: [0.43, 0.92] },
      { a: [0.62, 0.92], b: [0.62, 0.92] },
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
    title: 'Downward Triceps Pushdown Mechanics',
    imageSrc: '/src/assets/images/anim_tricep_pushdown_1797174709625.jpg',
    isLightBg: false,
    leftLabel: 'Flexed Elbow Start',
    rightLabel: 'Full Triceps Lockout',
    leftPhase: 'Stretch Triceps Heads at Top',
    rightPhase: 'Extend Forearms Down to Lockout',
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
  overhead_triceps: {
    id: 'overhead_triceps',
    title: 'Overhead Triceps Long-Head Extension',
    imageSrc: '/src/assets/images/anim_overhead_triceps_1798094640273.jpg',
    isLightBg: false,
    leftLabel: 'Deep Overhead Stretch',
    rightLabel: 'Vertical Lockout',
    leftPhase: 'Lower Behind Head Stretching Long Head',
    rightPhase: 'Extend Forearms Straight Overhead',
    anchors: [
      // Moving dumbbell, wrists, forearms & slight elbow adjustment
      { a: [0.44, 0.19], b: [0.44, 0.04], weight: 1.5 },
      { a: [0.45, 0.24], b: [0.46, 0.08], weight: 1.6 },
      { a: [0.55, 0.20], b: [0.50, 0.10], weight: 1.4 },
      { a: [0.60, 0.20], b: [0.55, 0.20], weight: 1.2 },
      { a: [0.44, 0.30], b: [0.44, 0.20], weight: 1.2 },
      // Pinned head, torso, hips, legs & feet
      { a: [0.52, 0.27], b: [0.50, 0.27] },
      { a: [0.51, 0.37], b: [0.49, 0.37] },
      { a: [0.50, 0.54], b: [0.49, 0.54] },
      { a: [0.49, 0.74], b: [0.48, 0.74] },
      { a: [0.48, 0.92], b: [0.47, 0.92] },
      { a: [0.57, 0.94], b: [0.56, 0.94] },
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
  bulgarian_split_squat: {
    id: 'bulgarian_split_squat',
    title: 'Rear-Foot-Elevated Bulgarian Split Squat Mechanics',
    imageSrc: '/src/assets/images/anim_bulgarian_split_squat_1798121044115.jpg',
    isLightBg: false,
    leftLabel: 'Top Split Stance',
    rightLabel: 'Deep Lunge Depth',
    leftPhase: 'Brace Upright With Rear Foot Elevated on Bench',
    rightPhase: 'Lower Back Knee Down & Drive Through Front Heel',
    anchors: [
      // Moving head, torso, hips, front knee & dumbbells
      { a: [0.35, 0.12], b: [0.39, 0.30], weight: 1.5 },
      { a: [0.36, 0.28], b: [0.41, 0.45], weight: 1.4 },
      { a: [0.39, 0.46], b: [0.44, 0.61], weight: 1.4 },
      { a: [0.33, 0.63], b: [0.25, 0.66], weight: 1.4 },
      { a: [0.30, 0.53], b: [0.33, 0.72], weight: 1.5 },
      { a: [0.45, 0.53], b: [0.50, 0.72], weight: 1.5 },
      // Pinned front foot, rear foot on bench & bench frame
      { a: [0.35, 0.93], b: [0.29, 0.93] },
      { a: [0.70, 0.67], b: [0.74, 0.67] },
      { a: [0.68, 0.84], b: [0.68, 0.84] },
      { a: [0.85, 0.84], b: [0.85, 0.84] },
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
  good_morning: {
    id: 'good_morning',
    title: 'Barbell Good Morning Hip Hinge Mechanics',
    imageSrc: '/src/assets/images/anim_good_morning_1798121430260.jpg',
    isLightBg: false,
    leftLabel: 'Standing Bar Setup',
    rightLabel: 'Forward Hip Hinge',
    leftPhase: 'Lock Barbell Across Upper Back & Brace Neutral Spine',
    rightPhase: 'Push Hips Far Back Hinging Torso Forward ~50°',
    anchors: [
      // Moving head, barbell across upper back, elbows, torso & hips
      { a: [0.56, 0.10], b: [0.67, 0.27], weight: 1.5 },
      { a: [0.52, 0.19], b: [0.56, 0.28], weight: 1.5 },
      { a: [0.31, 0.21], b: [0.40, 0.30], weight: 1.4 },
      { a: [0.70, 0.17], b: [0.70, 0.26], weight: 1.4 },
      { a: [0.40, 0.30], b: [0.47, 0.38], weight: 1.3 },
      { a: [0.46, 0.39], b: [0.42, 0.42], weight: 1.3 },
      { a: [0.44, 0.49], b: [0.34, 0.49], weight: 1.4 },
      // Pinned knees, calves & planted feet
      { a: [0.46, 0.69], b: [0.46, 0.69] },
      { a: [0.44, 0.81], b: [0.44, 0.81] },
      { a: [0.52, 0.93], b: [0.52, 0.93] },
      { a: [0.45, 0.89], b: [0.45, 0.89] },
    ],
  },
  hip_thrust: {
    id: 'hip_thrust',
    title: 'Bench-Supported Barbell Hip Thrust Mechanics',
    imageSrc: '/src/assets/images/anim_hip_thrust_dual_1798121431758.jpg',
    isLightBg: false,
    leftLabel: 'Controlled Lowering',
    rightLabel: 'Peak Glute Lockout',
    leftPhase: 'Hinge Hips Down Keeping Chin Tucked',
    rightPhase: 'Drive Through Heels & Squeeze Glutes at Top',
    anchors: [
      // Moving barbell, plates, hips, glutes & mid thighs
      { a: [0.59, 0.47], b: [0.59, 0.39], weight: 1.6 },
      { a: [0.57, 0.42], b: [0.57, 0.36], weight: 1.3 },
      { a: [0.54, 0.54], b: [0.54, 0.48], weight: 1.6 },
      { a: [0.67, 0.52], b: [0.67, 0.47], weight: 1.5 },
      { a: [0.41, 0.46], b: [0.41, 0.44], weight: 1.2 },
      // Pinned bench, head, shoulders, knees, shins & feet
      { a: [0.16, 0.34], b: [0.16, 0.34] },
      { a: [0.26, 0.51], b: [0.26, 0.51] },
      { a: [0.20, 0.79], b: [0.20, 0.79] },
      { a: [0.35, 0.71], b: [0.35, 0.71] },
      { a: [0.78, 0.49], b: [0.78, 0.49] },
      { a: [0.79, 0.64], b: [0.79, 0.64] },
      { a: [0.83, 0.77], b: [0.83, 0.77] },
    ],
  },
  glute_bridge: {
    id: 'glute_bridge',
    title: 'Supine Floor Glute Bridge Mechanics',
    imageSrc: '/src/assets/images/anim_glute_bridge_1798121044114.jpg',
    isLightBg: false,
    leftLabel: 'Hips Down Setup',
    rightLabel: 'Peak Bridge Extension',
    leftPhase: 'Rest Hips Lightly on Mat With Feet Planted',
    rightPhase: 'Drive Through Heels & Squeeze Glutes High',
    anchors: [
      // Moving hips, mid thigh, lower abs & slight knee line
      { a: [0.45, 0.61], b: [0.48, 0.47], weight: 1.7 },
      { a: [0.34, 0.49], b: [0.35, 0.40], weight: 1.5 },
      { a: [0.57, 0.57], b: [0.58, 0.49], weight: 1.5 },
      { a: [0.25, 0.36], b: [0.26, 0.35], weight: 1.1 },
      // Pinned feet, hands, shoulders, head & floor mat
      { a: [0.11, 0.65], b: [0.11, 0.65] },
      { a: [0.19, 0.63], b: [0.19, 0.63] },
      { a: [0.39, 0.67], b: [0.39, 0.67] },
      { a: [0.67, 0.63], b: [0.67, 0.63] },
      { a: [0.86, 0.57], b: [0.86, 0.57] },
      { a: [0.10, 0.74], b: [0.10, 0.74] },
      { a: [0.89, 0.74], b: [0.89, 0.74] },
    ],
  },
  leg_curl: {
    id: 'leg_curl',
    title: 'Hamstring Knee-Flexion Curl Mechanics',
    imageSrc: '/src/assets/images/anim_leg_curl_1798094641836.jpg',
    isLightBg: false,
    leftLabel: 'Extended Stretch',
    rightLabel: 'Full Heel Curl',
    leftPhase: 'Lower Pad Smoothly Under Control',
    rightPhase: 'Curl Heels Tight Toward Glutes',
    anchors: [
      // Moving lower legs, feet & ankle roller pad arcing up
      { a: [0.22, 0.70], b: [0.26, 0.45], arc: [-0.08, -0.02], weight: 1.6 },
      { a: [0.20, 0.79], b: [0.22, 0.49], arc: [-0.10, -0.02], weight: 1.7 },
      { a: [0.14, 0.73], b: [0.14, 0.46], arc: [-0.08, -0.02], weight: 1.6 },
      { a: [0.29, 0.69], b: [0.32, 0.56], arc: [-0.04, 0.0], weight: 1.3 },
      // Pinned bench, torso, hips, knees & head
      { a: [0.80, 0.25], b: [0.80, 0.25] },
      { a: [0.66, 0.35], b: [0.66, 0.35] },
      { a: [0.50, 0.46], b: [0.50, 0.46] },
      { a: [0.37, 0.62], b: [0.37, 0.64] },
      { a: [0.44, 0.88], b: [0.44, 0.88] },
      { a: [0.74, 0.70], b: [0.74, 0.70] },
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
  ab_crunch: {
    id: 'ab_crunch',
    title: 'Conventional Floor Abdominal Crunch Mechanics',
    imageSrc: '/src/assets/images/anim_ab_crunch_1798121431055.jpg',
    isLightBg: false,
    leftLabel: 'Shoulders Down Setup',
    rightLabel: 'Peak Ribcage Crunch',
    leftPhase: 'Rest Upper Back Lightly on Mat & Brace Core',
    rightPhase: 'Curl Shoulders & Ribcage Up Squeezing Six-Pack Abs',
    anchors: [
      // Moving head, hands, elbows, upper chest & upper abs
      { a: [0.85, 0.41], b: [0.82, 0.29], weight: 1.6 },
      { a: [0.83, 0.44], b: [0.80, 0.33], weight: 1.5 },
      { a: [0.80, 0.48], b: [0.78, 0.40], weight: 1.4 },
      { a: [0.72, 0.39], b: [0.71, 0.35], weight: 1.4 },
      { a: [0.62, 0.38], b: [0.62, 0.37], weight: 1.1 },
      // Pinned pelvis, knees, feet & mat
      { a: [0.45, 0.42], b: [0.45, 0.42] },
      { a: [0.31, 0.26], b: [0.31, 0.26] },
      { a: [0.16, 0.46], b: [0.16, 0.46] },
      { a: [0.06, 0.50], b: [0.06, 0.50] },
      { a: [0.93, 0.50], b: [0.93, 0.50] },
    ],
  },
  cable_woodchopper: {
    id: 'cable_woodchopper',
    title: 'High-to-Low Rotational Cable Woodchopper',
    imageSrc: '/src/assets/images/anim_cable_woodchopper_1798121043681.jpg',
    isLightBg: false,
    leftLabel: 'High Start Reach',
    rightLabel: 'Diagonal Chop Finish',
    leftPhase: 'Brace Hips & Reach Handle High Across Shoulder',
    rightPhase: 'Rotate Ribcage Diagonally Down Through Obliques',
    anchors: [
      // Moving pulley shuttle, hands/handle, elbows & upper torso twist
      { a: [0.24, 0.19], b: [0.24, 0.76], weight: 1.4 },
      { a: [0.80, 0.09], b: [0.77, 0.62], arc: [0.08, 0.0], weight: 1.7 },
      { a: [0.69, 0.23], b: [0.69, 0.48], weight: 1.5 },
      { a: [0.57, 0.27], b: [0.57, 0.31], weight: 1.2 },
      { a: [0.58, 0.17], b: [0.60, 0.19], weight: 1.1 },
      // Pinned cable tower, hips, legs & feet
      { a: [0.08, 0.10], b: [0.08, 0.10] },
      { a: [0.08, 0.88], b: [0.08, 0.88] },
      { a: [0.55, 0.52], b: [0.55, 0.52] },
      { a: [0.55, 0.72], b: [0.55, 0.72] },
      { a: [0.71, 0.72], b: [0.71, 0.72] },
      { a: [0.47, 0.92], b: [0.47, 0.92] },
      { a: [0.74, 0.92], b: [0.74, 0.92] },
    ],
  },
  plank: {
    id: 'plank',
    title: 'Isometric Core Brace & Plank Mechanics',
    imageSrc: '/src/assets/images/anim_plank_1798094642430.jpg',
    isLightBg: false,
    leftLabel: 'Neutral Setup',
    rightLabel: 'Peak Core Brace',
    leftPhase: 'Stack Elbows Under Shoulders & Align Spine',
    rightPhase: 'Brace Abs, Knit Ribs & Squeeze Glutes',
    anchors: [
      // Subtle isometric tension anchors — prevents tearing while green core pulses
      { a: [0.48, 0.71], b: [0.48, 0.70], weight: 1.1 },
      { a: [0.58, 0.67], b: [0.58, 0.66], weight: 1.1 },
      { a: [0.17, 0.59], b: [0.17, 0.59] },
      { a: [0.35, 0.63], b: [0.35, 0.63] },
      { a: [0.22, 0.85], b: [0.22, 0.85] },
      { a: [0.38, 0.86], b: [0.38, 0.86] },
      { a: [0.73, 0.72], b: [0.73, 0.72] },
      { a: [0.85, 0.77], b: [0.85, 0.77] },
    ],
  },
  side_plank: {
    id: 'side_plank',
    title: 'Lateral Isometric Side Plank Mechanics',
    imageSrc: '/src/assets/images/anim_side_plank_clean.jpg',
    isLightBg: false,
    leftLabel: 'Aligned Setup',
    rightLabel: 'Peak Oblique Hold',
    leftPhase: 'Stack Supporting Elbow & Align Body Straight',
    rightPhase: 'Lift Hips High & Brace Lateral Obliques Firmly',
    anchors: [
      // Subtle isometric lateral elevation while green obliques brighten cleanly
      { a: [0.40, 0.54], b: [0.40, 0.53], weight: 1.1 },
      { a: [0.47, 0.59], b: [0.47, 0.58], weight: 1.1 },
      { a: [0.47, 0.55], b: [0.47, 0.54], weight: 1.1 },
      { a: [0.15, 0.47], b: [0.15, 0.47] },
      { a: [0.31, 0.40], b: [0.31, 0.40] },
      { a: [0.21, 0.71], b: [0.21, 0.71] },
      { a: [0.66, 0.63], b: [0.66, 0.63] },
      { a: [0.87, 0.68], b: [0.87, 0.68] },
      { a: [0.06, 0.74], b: [0.06, 0.74] },
      { a: [0.93, 0.74], b: [0.93, 0.74] },
    ],
  },
  face_pull: {
    id: 'face_pull',
    title: 'Cable Rope Face Pull & External Rotation',
    imageSrc: '/src/assets/images/anim_face_pull_1798120567831.jpg',
    isLightBg: false,
    leftLabel: 'Arms Extended Start',
    rightLabel: 'Peak High-Row Squeeze',
    leftPhase: 'Extend Arms Straight Holding Rope Ends',
    rightPhase: 'Pull Rope to Forehead & Externally Rotate',
    anchors: [
      { a: [0.42, 0.37], b: [0.50, 0.19], weight: 1.6 },
      { a: [0.51, 0.40], b: [0.71, 0.21], weight: 1.6 },
      { a: [0.52, 0.35], b: [0.48, 0.28], weight: 1.3 },
      { a: [0.65, 0.36], b: [0.81, 0.27], weight: 1.4 },
      { a: [0.25, 0.67], b: [0.25, 0.56], weight: 1.2 },
      // Pinned tower, head, torso, hips, legs & feet
      { a: [0.35, 0.08], b: [0.35, 0.08] },
      { a: [0.22, 0.87], b: [0.22, 0.87] },
      { a: [0.67, 0.20], b: [0.66, 0.20] },
      { a: [0.67, 0.32], b: [0.66, 0.32] },
      { a: [0.68, 0.56], b: [0.67, 0.56] },
      { a: [0.60, 0.72], b: [0.60, 0.72] },
      { a: [0.76, 0.72], b: [0.76, 0.72] },
      { a: [0.54, 0.94], b: [0.54, 0.94] },
      { a: [0.77, 0.92], b: [0.77, 0.92] },
    ],
  },
  reverse_fly: {
    id: 'reverse_fly',
    title: 'Rear-Delt Reverse Fly Abduction Mechanics',
    imageSrc: '/src/assets/images/anim_reverse_fly_1798120570307.jpg',
    isLightBg: false,
    leftLabel: 'Forward Stretch Start',
    rightLabel: 'Wide Rear-Delt Squeeze',
    leftPhase: 'Brace Chest on Pad With Arms Forward',
    rightPhase: 'Sweep Arms Wide & Squeeze Rear Delts',
    anchors: [
      { a: [0.25, 0.39], b: [0.16, 0.39], arc: [-0.03, 0.0], weight: 1.6 },
      { a: [0.35, 0.38], b: [0.28, 0.38], weight: 1.3 },
      { a: [0.67, 0.36], b: [0.88, 0.40], arc: [0.04, 0.0], weight: 1.7 },
      { a: [0.69, 0.36], b: [0.79, 0.38], weight: 1.4 },
      { a: [0.58, 0.14], b: [0.86, 0.18], weight: 1.4 },
      { a: [0.26, 0.65], b: [0.26, 0.60], weight: 1.1 },
      // Pinned head, torso, hips, legs & machine base
      { a: [0.60, 0.21], b: [0.59, 0.21] },
      { a: [0.61, 0.35], b: [0.60, 0.35] },
      { a: [0.60, 0.56], b: [0.60, 0.56] },
      { a: [0.37, 0.65], b: [0.37, 0.65] },
      { a: [0.35, 0.90], b: [0.35, 0.90] },
      { a: [0.55, 0.09], b: [0.55, 0.09] },
      { a: [0.65, 0.90], b: [0.65, 0.90] },
    ],
  },
  wrist_curl: {
    id: 'wrist_curl',
    title: 'Forearm Wrist Flexion Mechanics',
    imageSrc: '/src/assets/images/anim_wrist_curl_1798120569332.jpg',
    isLightBg: false,
    leftLabel: 'Wrist Lowered Stretch',
    rightLabel: 'Peak Wrist Curl',
    leftPhase: 'Anchor Forearms & Lower Wrists Under Control',
    rightPhase: 'Curl Only the Wrists Upward & Squeeze',
    anchors: [
      { a: [0.32, 0.57], b: [0.28, 0.46], weight: 1.5 },
      { a: [0.52, 0.58], b: [0.51, 0.47], weight: 1.6 },
      { a: [0.76, 0.51], b: [0.75, 0.43], weight: 1.6 },
      { a: [0.88, 0.48], b: [0.89, 0.38], weight: 1.4 },
      // Pinned elbows, torso, knees, bench & feet
      { a: [0.36, 0.38], b: [0.36, 0.38] },
      { a: [0.43, 0.48], b: [0.43, 0.46] },
      { a: [0.58, 0.37], b: [0.58, 0.37] },
      { a: [0.44, 0.25], b: [0.44, 0.25] },
      { a: [0.35, 0.48], b: [0.35, 0.48] },
      { a: [0.52, 0.62], b: [0.52, 0.62] },
      { a: [0.58, 0.93], b: [0.58, 0.93] },
      { a: [0.83, 0.85], b: [0.83, 0.85] },
      { a: [0.16, 0.72], b: [0.16, 0.72] },
    ],
  },
  farmers_carry: {
    id: 'farmers_carry',
    title: 'Loaded Farmer’s Carry Walk & Grip Mechanics',
    imageSrc: '/src/assets/images/anim_farmers_carry_1798120572181.jpg',
    isLightBg: false,
    leftLabel: 'Braced Stride Setup',
    rightLabel: 'Peak Grip & Core Tension',
    leftPhase: 'Pack Shoulders Down & Stand Tall',
    rightPhase: 'Crush Handles & Drive Controlled Steps',
    anchors: [
      // Rock-solid upright posture anchors while green forearms, traps & core pulse cleanly
      { a: [0.46, 0.12], b: [0.46, 0.12] },
      { a: [0.45, 0.21], b: [0.45, 0.21] },
      { a: [0.48, 0.38], b: [0.48, 0.37], weight: 1.1 },
      { a: [0.33, 0.56], b: [0.33, 0.56] },
      { a: [0.59, 0.55], b: [0.59, 0.55] },
      { a: [0.46, 0.51], b: [0.46, 0.51] },
      { a: [0.41, 0.72], b: [0.41, 0.72] },
      { a: [0.50, 0.72], b: [0.50, 0.72] },
      { a: [0.34, 0.85], b: [0.34, 0.85] },
      { a: [0.51, 0.93], b: [0.51, 0.93] },
    ],
  },
  leg_press: {
    id: 'leg_press',
    title: '45° Leg Press Sled Mechanics',
    imageSrc: '/src/assets/images/anim_leg_press_1798120572344.jpg',
    isLightBg: false,
    leftLabel: 'Lowered Deep Depth',
    rightLabel: 'Extended Press Drive',
    leftPhase: 'Control Sled Down Keeping Lower Back Flat',
    rightPhase: 'Drive Through Heels Without Locking Knees',
    anchors: [
      { a: [0.48, 0.42], b: [0.63, 0.58], weight: 1.6 },
      { a: [0.45, 0.41], b: [0.60, 0.57], weight: 1.5 },
      { a: [0.73, 0.41], b: [0.79, 0.38], weight: 1.5 },
      { a: [0.69, 0.36], b: [0.73, 0.33], weight: 1.4 },
      { a: [0.82, 0.44], b: [0.85, 0.41], weight: 1.4 },
      { a: [0.46, 0.53], b: [0.55, 0.62], weight: 1.3 },
      // Pinned head, torso, backrest, handles & base frame
      { a: [0.27, 0.32], b: [0.27, 0.32] },
      { a: [0.32, 0.45], b: [0.32, 0.45] },
      { a: [0.45, 0.63], b: [0.45, 0.63] },
      { a: [0.50, 0.68], b: [0.50, 0.68] },
      { a: [0.16, 0.47], b: [0.16, 0.47] },
      { a: [0.18, 0.88], b: [0.18, 0.88] },
      { a: [0.84, 0.88], b: [0.84, 0.88] },
    ],
  },
  leg_extension: {
    id: 'leg_extension',
    title: 'Seated Isolated Knee Extension Mechanics',
    imageSrc: '/src/assets/images/anim_leg_extension_1798120570138.jpg',
    isLightBg: false,
    leftLabel: '90° Knee Start',
    rightLabel: 'Full Quad Lockout',
    leftPhase: 'Seat Back Flat & Control Shins Down',
    rightPhase: 'Extend Lower Legs Straight & Squeeze Quads',
    anchors: [
      { a: [0.41, 0.77], b: [0.29, 0.56], arc: [-0.08, 0.02], weight: 1.7 },
      { a: [0.36, 0.84], b: [0.25, 0.62], arc: [-0.08, 0.02], weight: 1.7 },
      { a: [0.28, 0.81], b: [0.18, 0.57], arc: [-0.08, 0.02], weight: 1.6 },
      { a: [0.46, 0.67], b: [0.38, 0.58], arc: [-0.03, 0.01], weight: 1.3 },
      { a: [0.47, 0.46], b: [0.47, 0.39], weight: 1.1 },
      // Pinned head, torso, hips, thighs, knees & machine frame
      { a: [0.66, 0.16], b: [0.66, 0.16] },
      { a: [0.66, 0.34], b: [0.66, 0.34] },
      { a: [0.63, 0.56], b: [0.63, 0.56] },
      { a: [0.73, 0.63], b: [0.73, 0.63] },
      { a: [0.47, 0.54], b: [0.47, 0.54] },
      { a: [0.38, 0.53], b: [0.38, 0.53] },
      { a: [0.48, 0.11], b: [0.48, 0.11] },
      { a: [0.81, 0.87], b: [0.81, 0.87] },
    ],
  },
};

function selectPlateForExercise(exercise: Exercise): AnatomicalPlateConfig {
  const rig: MovementRigType = exercise.rigType;
  switch (rig) {
    case 'flat_db_press':
    case 'incline_db_press':
    case 'machine_chest_press':
      return ANATOMICAL_PLATES.chest;

    case 'cable_fly_low_high':
    case 'cable_fly_mid':
    case 'cable_fly_high_low':
      return exercise.id === 'incline_dumbbell_fly'
        ? ANATOMICAL_PLATES.incline_db_fly
        : ANATOMICAL_PLATES.cable_fly;

    case 'push_ups':
      return ANATOMICAL_PLATES.push_ups;

    case 'chest_dips':
      return ANATOMICAL_PLATES.chest_dips;

    case 'lat_pulldown':
    case 'pull_ups':
    case 'straight_arm_pulldown':
      return ANATOMICAL_PLATES.back_pulldown;

    case 'seated_cable_row':
    case 'barbell_row':
    case 'db_row':
    case 'shrugs':
      return ANATOMICAL_PLATES.back_row;

    case 'face_pull':
      return ANATOMICAL_PLATES.face_pull;

    case 'reverse_pec_deck':
      return exercise.id === 'rear_delt_cable_fly'
        ? {
            ...ANATOMICAL_PLATES.reverse_fly,
            title: 'Rear Delt Reverse Fly Pattern',
            leftPhase: 'Arms Forward Stretching Rear Delts',
            rightPhase: 'Sweep Arms Wide & Squeeze Rear Shoulders',
          }
        : ANATOMICAL_PLATES.reverse_fly;

    case 'shoulder_press':
      return ANATOMICAL_PLATES.shoulders;

    case 'lateral_raise':
      return exercise.id === 'dumbbell_front_raises'
        ? ANATOMICAL_PLATES.front_raise
        : ANATOMICAL_PLATES.lateral_raise;

    case 'bicep_curl':
    case 'hammer_curl':
    case 'preacher_curl':
    case 'incline_curl':
      return ANATOMICAL_PLATES.biceps;

    case 'wrist_curl':
      return exercise.id === 'reverse_wrist_curls'
        ? {
            ...ANATOMICAL_PLATES.wrist_curl,
            title: 'Forearm Wrist Extension Mechanics',
            leftPhase: 'Anchor Forearms With Palms Down & Lower Wrists',
            rightPhase: 'Extend Wrists Upward & Squeeze Extensors',
          }
        : ANATOMICAL_PLATES.wrist_curl;

    case 'farmers_carry':
      return ANATOMICAL_PLATES.farmers_carry;

    case 'overhead_triceps_ext':
      return ANATOMICAL_PLATES.overhead_triceps;

    case 'cable_pushdown':
      return ANATOMICAL_PLATES.triceps;

    case 'squat':
      return exercise.id === 'bulgarian_split_squats'
        ? ANATOMICAL_PLATES.bulgarian_split_squat
        : ANATOMICAL_PLATES.squat;

    case 'leg_press':
      return ANATOMICAL_PLATES.leg_press;

    case 'leg_extension':
      return ANATOMICAL_PLATES.leg_extension;

    case 'leg_curl':
      return ANATOMICAL_PLATES.leg_curl;

    case 'rdl':
      return exercise.id === 'good_mornings'
        ? ANATOMICAL_PLATES.good_morning
        : ANATOMICAL_PLATES.hinge;

    case 'hip_thrust':
      if (exercise.id === 'glute_bridges') return ANATOMICAL_PLATES.glute_bridge;
      return ANATOMICAL_PLATES.hip_thrust;

    case 'back_extension':
      return ANATOMICAL_PLATES.hinge;

    case 'calf_raise_standing':
    case 'calf_raise_seated':
      return ANATOMICAL_PLATES.calves;

    case 'plank':
      return ANATOMICAL_PLATES.plank;

    case 'side_plank':
      return ANATOMICAL_PLATES.side_plank;

    case 'cable_crunch':
      return exercise.id === 'cable_woodchoppers'
        ? ANATOMICAL_PLATES.cable_woodchopper
        : ANATOMICAL_PLATES.core;

    case 'reverse_crunch':
      return exercise.id === 'controlled_abdominal_crunches'
        ? ANATOMICAL_PLATES.ab_crunch
        : ANATOMICAL_PLATES.core;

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
            /* Single-half clean reference crop (never displays artifacted opposite half) */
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
