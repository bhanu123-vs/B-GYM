import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ALL_EXERCISES } from '../src/data/exercises';
import {
  ANATOMICAL_PLATES,
  EXERCISE_ANIMATION_REGISTRY,
  resolveExerciseAnimation,
} from '../src/data/animationRegistry';

const ids = ALL_EXERCISES.map((e) => e.id);
const uniqueIds = new Set(ids);

assert.equal(ids.length, uniqueIds.size, 'Duplicate exercise IDs detected in ALL_EXERCISES');

const missingRegistry: string[] = [];
const rigMismatches: string[] = [];
const missingAssets: string[] = [];

for (const ex of ALL_EXERCISES) {
  const binding = EXERCISE_ANIMATION_REGISTRY[ex.id];
  if (!binding) {
    missingRegistry.push(ex.id);
    continue;
  }
  if (binding.rigType !== ex.rigType) {
    rigMismatches.push(`${ex.id}: registry=${binding.rigType} vs data=${ex.rigType}`);
  }
  const resolved = resolveExerciseAnimation(ex);
  const diskPath = path.join(process.cwd(), resolved.plate.imageSrc.replace(/^\//, ''));
  if (!fs.existsSync(diskPath)) {
    missingAssets.push(`${ex.id} -> ${resolved.plate.imageSrc}`);
  }
}

// Check no orphaned registry entries exist
const orphanedRegistry = Object.keys(EXERCISE_ANIMATION_REGISTRY).filter((id) => !uniqueIds.has(id));

// Check forbidden mismatched plate assignments
const mustNotEqual: Array<[string, string, string]> = [
  ['incline_dumbbell_fly', 'cable_fly', 'Incline Dumbbell Fly must not use cable fly plate'],
  ['dumbbell_front_raises', 'lateral_raise', 'Front Raises must not use lateral raise plate'],
  ['forward_leaning_chest_dips', 'push_ups', 'Chest Dips must not use push-up plate'],
  ['straight_arm_cable_pulldowns', 'back_pulldown', 'Straight-Arm Pulldown must not use lat pulldown plate'],
  ['dumbbell_shrugs', 'back_row', 'Dumbbell Shrugs must not use row plate'],
  ['barbell_shrugs', 'back_row', 'Barbell Shrugs must not use row plate'],
  ['concentration_curls', 'biceps', 'Concentration Curls must not use standing curl plate'],
  ['reverse_crunches', 'cable_crunch', 'Reverse Crunches must not use cable crunch plate'],
  ['dead_bugs', 'cable_crunch', 'Dead Bugs must not use cable crunch plate'],
  ['controlled_abdominal_crunches', 'reverse_crunch', 'Ab Crunches must not use reverse crunch plate'],
  ['cable_woodchoppers', 'cable_crunch', 'Cable Woodchoppers must not use cable crunch plate'],
  ['side_planks', 'plank', 'Side Planks must not use regular plank plate'],
  ['bulgarian_split_squats', 'squat', 'Bulgarian Split Squats must not use regular squat plate'],
  ['good_mornings', 'hinge', 'Good Mornings must not use RDL plate'],
  ['barbell_hip_thrusts', 'hinge', 'Hip Thrusts must not use RDL plate'],
  ['glute_bridges', 'hinge', 'Glute Bridges must not use RDL plate'],
  ['leg_press_calf_raises', 'calves', 'Leg Press Calf Raises must not use standing calf raise plate'],
  ['leg_press', 'squat', 'Leg Press must not use squat plate'],
  ['leg_extensions', 'squat', 'Leg Extensions must not use squat plate'],
  ['decline_chest_press', 'chest', 'Decline Chest Press must not use flat bench plate'],
  ['decline_dumbbell_press', 'chest', 'Decline Dumbbell Press must not use flat bench plate'],
  ['bayesian_cable_curls', 'biceps', 'Bayesian Cable Curls must not use standing curl plate'],
  ['seated_leg_curls', 'leg_curl', 'Seated Leg Curls must not use lying leg curl plate'],
  ['seated_calf_raises', 'calves', 'Seated Calf Raises must not use standing calf raise plate'],
  ['back_extensions', 'hinge', 'Back Extensions must not use standing RDL plate'],
  ['reverse_wrist_curls', 'wrist_curl', 'Reverse Wrist Curls must not use palm-up wrist flexion plate'],
  ['incline_dumbbell_press', 'chest', 'Incline Dumbbell Press must not use flat bench plate'],
  ['decline_dumbbell_press', 'decline_press', 'Decline Dumbbell Press must use dedicated DB decline plate'],
  ['barbell_shrugs', 'shrugs', 'Barbell Shrugs must use dedicated barbell shrug plate'],
  ['cable_crunches', 'ab_crunch', 'Cable Crunches must not use floor ab crunch plate'],
  ['cable_crunches', 'reverse_crunch', 'Cable Crunches must not use floor reverse crunch plate'],
  ['low_to_high_cable_fly', 'cable_fly', 'Low-to-High Cable Fly must use dedicated low-pulley plate'],
  ['flat_dumbbell_press', 'chest', 'Flat Dumbbell Press must not use barbell bench plate'],
  ['dumbbell_hex_press', 'chest', 'Dumbbell Hex Press must not use barbell bench plate'],
  ['overhead_cable_triceps_extension', 'overhead_triceps', 'Overhead Cable Triceps Extension must not use dumbbell plate'],
  ['incline_dumbbell_triceps_extension', 'overhead_triceps', 'Incline Dumbbell Triceps Extension must not use standing dumbbell plate'],
  ['pull_ups', 'back_pulldown', 'Pull-Ups must not use seated lat pulldown machine plate'],
  ['straight_bar_pushdown', 'triceps', 'Straight-Bar Pushdown must not use rope pushdown plate'],
  ['reverse_grip_cable_pushdown', 'triceps', 'Reverse-Grip Cable Pushdown must not use overhand rope plate'],
  ['incline_machine_chest_press', 'chest', 'Incline Machine Chest Press must not use flat barbell plate'],
  ['flat_machine_chest_press', 'chest', 'Flat Machine Chest Press must not use flat barbell plate'],
  ['goblet_squats', 'squat', 'Goblet Squats must not use barbell back squat plate'],
];

const forbiddenFailures: string[] = [];
for (const [exId, badPlate, msg] of mustNotEqual) {
  const actual = EXERCISE_ANIMATION_REGISTRY[exId]?.plateId;
  if (actual === badPlate) forbiddenFailures.push(`${msg} (got ${actual})`);
}

// Summary counts
let dedicated = 0;
let shared = 0;
let pending = 0;
for (const b of Object.values(EXERCISE_ANIMATION_REGISTRY)) {
  if (b.matchType === 'dedicated') dedicated++;
  else if (b.matchType === 'shared_biomechanics') shared++;
  else pending++;
}

assert.equal(
  EXERCISE_ANIMATION_REGISTRY['cable_crunches']?.plateId,
  'cable_crunch',
  'Cable Crunches must bind to dedicated cable_crunch plate'
);

const usedPlates = new Set(Object.values(EXERCISE_ANIMATION_REGISTRY).map((b) => b.plateId));
const unusedPlates = Object.keys(ANATOMICAL_PLATES).filter(
  (id) => !usedPlates.has(id as keyof typeof ANATOMICAL_PLATES)
);
assert.equal(unusedPlates.length, 0, `Unused animation plates: ${unusedPlates.join(', ')}`);

assert.equal(missingRegistry.length, 0, `Missing registry entries: ${missingRegistry.join(', ')}`);
assert.equal(orphanedRegistry.length, 0, `Orphaned registry entries: ${orphanedRegistry.join(', ')}`);
assert.equal(rigMismatches.length, 0, `rigType mismatches: ${rigMismatches.join('; ')}`);
assert.equal(missingAssets.length, 0, `Missing image assets: ${missingAssets.join('; ')}`);
assert.equal(forbiddenFailures.length, 0, `Forbidden mappings: ${forbiddenFailures.join('; ')}`);
assert.equal(pending, 0, `Expected zero equipment_pending exercises, got ${pending}`);

console.log(
  JSON.stringify(
    {
      status: 'PASS',
      totalExercises: ALL_EXERCISES.length,
      totalPlates: Object.keys(ANATOMICAL_PLATES).length,
      unusedPlates: unusedPlates.length,
      dedicated,
      sharedBiomechanics: shared,
      equipmentPending: pending,
      missingRegistry: missingRegistry.length,
      orphanedRegistry: orphanedRegistry.length,
      rigMismatches: rigMismatches.length,
      missingAssets: missingAssets.length,
      forbiddenFailures: forbiddenFailures.length,
    },
    null,
    2,
  ),
);
