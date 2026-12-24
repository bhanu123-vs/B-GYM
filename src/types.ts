export type WeekdayName =
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday'
  | 'Sunday';

export type MuscleGroupId =
  | 'Chest'
  | 'Back'
  | 'Shoulders'
  | 'Biceps'
  | 'Triceps'
  | 'Forearms'
  | 'Quadriceps'
  | 'Hamstrings'
  | 'Glutes'
  | 'Calves'
  | 'Abs/Core';

export type AnatomyRegionKey =
  | 'upper_chest'
  | 'mid_lower_chest'
  | 'anterior_delt'
  | 'lateral_delt'
  | 'posterior_delt'
  | 'biceps_short'
  | 'biceps_long'
  | 'brachialis'
  | 'triceps_long'
  | 'triceps_lateral'
  | 'triceps_medial'
  | 'forearm_flexors'
  | 'forearm_extensors'
  | 'lats'
  | 'rhomboids_mid_back'
  | 'upper_traps'
  | 'erector_spinae'
  | 'rectus_abdominis'
  | 'obliques'
  | 'glutes'
  | 'quadriceps'
  | 'hamstrings'
  | 'calves';

export type EquipmentId =
  | 'dumbbells'
  | 'barbells'
  | 'adjustable_bench'
  | 'incline_bench'
  | 'cable_machine'
  | 'chest_press_machine'
  | 'shoulder_press_machine'
  | 'lat_pulldown_machine'
  | 'seated_cable_row'
  | 'leg_press'
  | 'leg_curl_machine'
  | 'leg_extension_machine'
  | 'calf_raise_machine'
  | 'pull_up_bar'
  | 'dip_bars'
  | 'bodyweight'
  | 'back_extension_bench'
  | 'preacher_bench';

export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type ExperienceMode = 'beginner' | 'intermediate' | 'advanced';

export type FitnessGoal =
  | 'Muscle growth'
  | 'Strength'
  | 'Fat reduction'
  | 'Endurance'
  | 'Athletic fitness'
  | 'General fitness';

export type MovementRigType =
  | 'incline_db_press'
  | 'incline_db_fly'
  | 'flat_db_press'
  | 'decline_press'
  | 'decline_db_press'
  | 'machine_chest_press'
  | 'cable_fly_low_high'
  | 'cable_fly_mid'
  | 'cable_fly_high_low'
  | 'chest_dips'
  | 'push_ups'
  | 'overhead_triceps_ext'
  | 'cable_pushdown'
  | 'lat_pulldown'
  | 'pull_ups'
  | 'straight_arm_pulldown'
  | 'seated_cable_row'
  | 'barbell_row'
  | 'db_row'
  | 'shrugs'
  | 'back_extension'
  | 'rdl'
  | 'bicep_curl'
  | 'preacher_curl'
  | 'concentration_curl'
  | 'incline_curl'
  | 'bayesian_curl'
  | 'hammer_curl'
  | 'wrist_curl'
  | 'reverse_wrist_curl'
  | 'farmers_carry'
  | 'shoulder_press'
  | 'front_raise'
  | 'lateral_raise'
  | 'reverse_pec_deck'
  | 'face_pull'
  | 'cable_crunch'
  | 'cable_woodchopper'
  | 'ab_crunch'
  | 'reverse_crunch'
  | 'side_plank'
  | 'plank'
  | 'dead_bug'
  | 'squat'
  | 'bulgarian_split_squat'
  | 'leg_press'
  | 'leg_extension'
  | 'leg_curl'
  | 'good_morning'
  | 'hip_thrust'
  | 'glute_bridge'
  | 'calf_raise_standing'
  | 'calf_raise_seated'
  | 'leg_press_calf_raise';

export interface ExerciseAlternative {
  exerciseId: string;
  keyDifference: string;
}

export interface ExerciseCitation {
  source: string;
  title: string;
  url: string;
}

export interface ExerciseAssetRecord {
  exerciseId: string;
  assetType: 'procedural-kinematic';
  source: string;
  license: string;
  rigType: MovementRigType;
  muscleAnatomyMapping: {
    primary: AnatomyRegionKey[];
    secondary: AnatomyRegionKey[];
  };
}

export interface Exercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroupId;
  targetRegion: string;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  anatomyMapping: {
    primary: AnatomyRegionKey[];
    secondary: AnatomyRegionKey[];
  };
  jointActions: string;
  movementMechanics: string;
  difficulty: DifficultyLevel;
  equipmentRequired: EquipmentId[];
  defaultSets: number;
  repRange: string;
  restSeconds: number;
  estimatedSetDurationSec: number;
  anatomicalFacts: string;
  researchNotes: string;
  coachingCues: string[];
  startingPosition: string[];
  execution: string[];
  breathing: string;
  commonMistakes: string[];
  safetyConsiderations: string[];
  alternatives: ExerciseAlternative[];
  citations: ExerciseCitation[];
  rigType: MovementRigType;
}

export interface WorkoutWarmupItem {
  title: string;
  durationMin: number;
  focus: string;
}

export interface DayWorkoutPlan {
  day: WeekdayName;
  title: string;
  shortLabel: string;
  isRestDay: boolean;
  targetDurationRange: string;
  targetDurationMin: number;
  targetDurationMax: number;
  muscleFocus: MuscleGroupId[];
  rationale: string;
  educationalNote?: string;
  warmUp: WorkoutWarmupItem[];
  exerciseIds: string[];
  optionalSeventhExerciseId?: string;
  coolDown: WorkoutWarmupItem[];
  restDayGuidance?: {
    message: string;
    hydrationFormula: string;
    sleepRecommendation: string;
    optionalActivities: { title: string; duration: string; detail: string }[];
    education: string[];
  };
}

export interface LoggedSet {
  setNumber: number;
  weightKg: number;
  reps: number;
  completed: boolean;
}

export interface LoggedExercisePerformance {
  exerciseId: string;
  exerciseName: string;
  muscleGroup: MuscleGroupId;
  targetRepRange: string;
  restSeconds: number;
  sets: LoggedSet[];
  skipped: boolean;
  replacedFromId?: string;
  replacedFromName?: string;
}

export interface ReplacementRecord {
  originalExerciseId: string;
  originalExerciseName: string;
  replacementExerciseId: string;
  replacementExerciseName: string;
  reason: string;
}

export interface WorkoutSession {
  id: string;
  userId: string;
  dateIso: string; // YYYY-MM-DD in Asia/Kolkata
  dayOfWeek: WeekdayName;
  workoutTitle: string;
  status: 'completed' | 'partial' | 'skipped';
  durationSec: number;
  totalExercises: number;
  completedExercises: number;
  completedSets: number;
  totalReps: number;
  totalVolumeKg: number;
  notes: string;
  exercises: LoggedExercisePerformance[];
  replacements: ReplacementRecord[];
  createdAt: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  age: number;
  heightCm: number;
  weightKg: number;
  experience: ExperienceMode;
  goals: FitnessGoal[];
  equipment: EquipmentId[];
  preferredDurationMin: number;
  defaultRestSec: number;
  soundEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BodyWeightLog {
  id: string;
  userId: string;
  dateIso: string;
  weightKg: number;
  note: string;
  createdAt: string;
}

export interface AchievementRecord {
  id: string;
  userId: string;
  achievementKey: string;
  title: string;
  description: string;
  earnedAt: string;
}

export interface AIRecommendation {
  id: string;
  userId: string;
  dateIso: string;
  category: 'overload' | 'recovery' | 'volume' | 'alternative';
  title: string;
  reason: string;
  targetExerciseId: string;
  suggestedWeightKg?: number;
  suggestedReps?: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: string;
}

export interface ScheduleOverride {
  id: string;
  userId: string;
  originalDateIso: string;
  targetDateIso: string;
  workoutDay: WeekdayName;
  action: 'rescheduled' | 'skipped';
  reason: string;
  createdAt: string;
}

export type AppPageId =
  | 'dashboard'
  | 'today'
  | 'calendar'
  | 'library'
  | 'anatomy'
  | 'ai-trainer'
  | 'history'
  | 'analytics'
  | 'profile'
  | 'settings';
