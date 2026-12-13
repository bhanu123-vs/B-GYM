import { CHEST_TRICEPS_EXERCISES } from './exercisesChestTriceps';
import { BACK_BICEPS_EXERCISES } from './exercisesBackBiceps';
import { SHOULDERS_CORE_LEGS_EXERCISES } from './exercisesShouldersCoreLegs';
import { EquipmentId, Exercise, ExerciseAssetRecord, MuscleGroupId } from '../types';

export const ALL_EXERCISES: Exercise[] = [
  ...CHEST_TRICEPS_EXERCISES,
  ...BACK_BICEPS_EXERCISES,
  ...SHOULDERS_CORE_LEGS_EXERCISES,
];

export const EXERCISE_MAP: Record<string, Exercise> = Object.fromEntries(
  ALL_EXERCISES.map((ex) => [ex.id, ex])
);

export const EXERCISE_ASSET_REGISTRY: Record<string, ExerciseAssetRecord> = Object.fromEntries(
  ALL_EXERCISES.map((ex) => [
    ex.id,
    {
      exerciseId: ex.id,
      assetType: 'procedural-kinematic',
      source: 'B GYM Biomechanics Rig Engine (ExRx / NSCA Reference Geometry)',
      license: 'Internal Procedural Simulation (Zero External Broken Media)',
      rigType: ex.rigType,
      muscleAnatomyMapping: ex.anatomyMapping,
    },
  ])
);

export const EQUIPMENT_LABELS: Record<EquipmentId, string> = {
  dumbbells: 'Dumbbells',
  barbells: 'Barbells & Plates',
  adjustable_bench: 'Adjustable Bench',
  incline_bench: 'Incline Bench',
  cable_machine: 'Cable Machine',
  chest_press_machine: 'Chest Press / Pec Deck',
  shoulder_press_machine: 'Shoulder Press / Lateral Machine',
  lat_pulldown_machine: 'Lat Pulldown Machine',
  seated_cable_row: 'Seated Cable Row',
  leg_press: 'Leg Press Sled',
  leg_curl_machine: 'Leg Curl Machine',
  leg_extension_machine: 'Leg Extension Machine',
  calf_raise_machine: 'Calf Raise Machine',
  pull_up_bar: 'Pull-Up Bar',
  dip_bars: 'Parallel Dip Bars',
  bodyweight: 'Bodyweight / Floor Mat',
  back_extension_bench: '45° Back Extension Bench',
  preacher_bench: 'Preacher Curl Bench',
};

export const MUSCLE_GROUPS: MuscleGroupId[] = [
  'Chest',
  'Back',
  'Shoulders',
  'Biceps',
  'Triceps',
  'Forearms',
  'Quadriceps',
  'Hamstrings',
  'Glutes',
  'Calves',
  'Abs/Core',
];

export function isExerciseCompatibleWithEquipment(
  exercise: Exercise,
  availableEquipment: EquipmentId[]
): boolean {
  if (exercise.equipmentRequired.includes('bodyweight')) {
    return true;
  }
  return exercise.equipmentRequired.some((req) => availableEquipment.includes(req));
}

export function getExerciseAlternatives(
  exerciseId: string,
  availableEquipment?: EquipmentId[]
): { exercise: Exercise; keyDifference: string; equipmentMatch: boolean }[] {
  const source = EXERCISE_MAP[exerciseId];
  if (!source) return [];

  const results: { exercise: Exercise; keyDifference: string; equipmentMatch: boolean }[] = [];
  for (const alt of source.alternatives) {
    const target = EXERCISE_MAP[alt.exerciseId];
    if (target) {
      results.push({
        exercise: target,
        keyDifference: alt.keyDifference,
        equipmentMatch: availableEquipment
          ? isExerciseCompatibleWithEquipment(target, availableEquipment)
          : true,
      });
    }
  }

  // If fewer than 3 or user needs an equipment-matched fallback in same muscleGroup, append compatible options
  if (availableEquipment) {
    const existingIds = new Set([exerciseId, ...results.map((r) => r.exercise.id)]);
    const extraCompat = ALL_EXERCISES.filter(
      (ex) =>
        !existingIds.has(ex.id) &&
        ex.muscleGroup === source.muscleGroup &&
        isExerciseCompatibleWithEquipment(ex, availableEquipment)
    ).slice(0, 3);

    for (const ex of extraCompat) {
      results.push({
        exercise: ex,
        keyDifference: `Equipment-matched ${source.muscleGroup.toLowerCase()} option (${ex.targetRegion}).`,
        equipmentMatch: true,
      });
    }
  }

  return results;
}
