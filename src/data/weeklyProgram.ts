import { DayWorkoutPlan, WeekdayName } from '../types';
import { EXERCISE_MAP } from './exercises';

export const WEEKDAYS_ORDER: WeekdayName[] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export const WEEKLY_PROGRAM: Record<WeekdayName, DayWorkoutPlan> = {
  Monday: {
    day: 'Monday',
    title: 'MONDAY — CHEST + TRICEPS',
    shortLabel: 'Chest + Triceps',
    isRestDay: false,
    targetDurationRange: '75–90 minutes',
    targetDurationMin: 75,
    targetDurationMax: 90,
    muscleFocus: ['Chest', 'Triceps'],
    rationale:
      'Covers clavicular (upper), sternocostal (middle), and inferior (lower) chest regions plus all three triceps heads (long head in overhead stretch + lateral/medial heads at sides). Note: anatomical heads share common tendons and work synergistically rather than isolating 100%.',
    warmUp: [
      { title: 'Light Incline Treadmill / Bike Warm-Up', durationMin: 5, focus: 'Core temperature & blood flow' },
      { title: 'Band Pull-Aparts & Shoulder Circles', durationMin: 4, focus: 'Scapular upward rotation & rotator cuff prep' },
      { title: '2 Progressive Ramp-Up Sets (Incline DB Press)', durationMin: 5, focus: '50% and 75% working weight neural prep' },
    ],
    exerciseIds: [
      'incline_dumbbell_press',
      'flat_dumbbell_press',
      'high_to_low_cable_fly',
      'cable_chest_fly',
      'overhead_cable_triceps_extension',
      'cable_triceps_pushdown',
    ],
    optionalSeventhExerciseId: 'push_ups',
    coolDown: [
      { title: 'Doorway / Corner Pec Stretch (Gentle)', durationMin: 3, focus: 'Comfortable chest relaxation without bouncing' },
      { title: 'Slow Nasal Breathing & Hydration', durationMin: 3, focus: 'Down-regulate sympathetic drive' },
    ],
  },
  Tuesday: {
    day: 'Tuesday',
    title: 'TUESDAY — BACK + BICEPS + FOREARMS',
    shortLabel: 'Back + Biceps + Forearms',
    isRestDay: false,
    targetDurationRange: '60–75 minutes',
    targetDurationMin: 60,
    targetDurationMax: 75,
    muscleFocus: ['Back', 'Biceps', 'Forearms'],
    rationale:
      'Balances vertical pulling (lats / shoulder adduction) and horizontal pulling (rhomboids & mid-back / scapular retraction), plus upper traps, lower back, biceps long-head vs brachialis, and wrist flexors/grip.',
    educationalNote:
      'Vertical vs. Horizontal Pulling: Vertical pulling (Lat Pulldowns, Pull-ups) emphasizes latissimus dorsi via shoulder adduction/extension. Horizontal pulling (Seated Cable Rows, Barbell Rows) emphasizes rhomboids and middle trapezius via scapular retraction. Biceps Brachii vs. Brachialis: Biceps brachii inserts on the radius (flexing + supinating), whereas the deeper brachialis inserts on the ulna for pure elbow flexion in neutral grips.',
    warmUp: [
      { title: 'Rowing Ergometer or Brisk Walk', durationMin: 5, focus: 'Upper-back blood flow' },
      { title: 'Thoracic Extensions & Scapular Pulldowns', durationMin: 4, focus: 'Scapular depression & thoracic mobility' },
      { title: '2 Ramp-Up Sets (Lat Pulldown)', durationMin: 4, focus: 'Lat engagement cueing' },
    ],
    exerciseIds: [
      'lat_pulldowns',
      'seated_cable_rows',
      'dumbbell_shrugs',
      'back_extensions',
      'incline_dumbbell_curls',
      'hammer_curls',
      'wrist_curls',
    ],
    coolDown: [
      { title: 'Overhead Lat Reach & Forearm Flexor Stretch', durationMin: 4, focus: 'Gentle post-pulling decompression' },
    ],
  },
  Wednesday: {
    day: 'Wednesday',
    title: 'WEDNESDAY — REST DAY',
    shortLabel: 'Recovery Day',
    isRestDay: true,
    targetDurationRange: 'Active Recovery (Optional)',
    targetDurationMin: 0,
    targetDurationMax: 30,
    muscleFocus: [],
    rationale:
      'Strategic mid-week recovery after two high-volume upper-body sessions (Monday pushing + Tuesday pulling). Allows connective tissue, CNS readiness, and muscle protein synthesis to rebound before Thursday–Sunday.',
    warmUp: [],
    exerciseIds: [],
    coolDown: [],
    restDayGuidance: {
      message: 'Rest is not weakness. Recovery is where your body adapts and becomes stronger.',
      hydrationFormula: 'Aim for ~35 ml water per kg body weight (plus electrolytes if sweating heavily).',
      sleepRecommendation: 'Target 7.5–9 hours of consistent sleep to support growth hormone pulses and neuromuscular recovery.',
      optionalActivities: [
        { title: 'Zone 1–2 Outdoor Walk', duration: '20–30 min', detail: 'Easy conversational pace to promote systemic blood flow without adding fatigue.' },
        { title: 'Gentle Thoracic & Hip Mobility Flow', duration: '10–12 min', detail: 'Cat-cow, thoracic open-books, and 90/90 hip switches within comfortable range.' },
        { title: 'Light Comfortable Stretching', duration: '8–10 min', detail: 'Gentle chest, lat, and hamstring holds—never force painful end-ranges.' },
      ],
      education: [
        'Training creates the stimulus; sleep, protein intake, and rest convert that stimulus into measurable strength and muscle tissue.',
        'Planned rest days do NOT break your consistency streak in B GYM—a completed 6-day week with Wednesday recovery equals 100% weekly adherence.',
      ],
    },
  },
  Thursday: {
    day: 'Thursday',
    title: 'THURSDAY — SHOULDERS + ABS/CORE',
    shortLabel: 'Shoulders + Abs/Core',
    isRestDay: false,
    targetDurationRange: '60–75 minutes',
    targetDurationMin: 60,
    targetDurationMax: 75,
    muscleFocus: ['Shoulders', 'Abs/Core'],
    rationale:
      'Covers anterior, lateral, and posterior deltoids cleanly without excessive front-delt volume (which already worked on Monday), paired with loaded rectus abdominis flexion, oblique anti-lateral stability, and deep core anti-extension.',
    educationalNote:
      'Pressing vs. Isolation: Overhead pressing engages anterior deltoids, lateral delts, and triceps under heavy load; lateral and rear raises isolate the side and rear deltoids without extra triceps/front-delt fatigue. Note on Abs: Abdominal strength responds to progressive core training, whereas visible abdominal definition depends primarily on overall body composition, nutrition, and genetics.',
    warmUp: [
      { title: 'Incline Walk or Arm Ergometer', durationMin: 4, focus: 'Shoulder joint lubrication' },
      { title: 'Band External Rotations & Wall Slides', durationMin: 4, focus: 'Rotator cuff activation' },
      { title: '2 Light Ramp-Up Sets (Shoulder Press)', durationMin: 4, focus: 'Scapular plane groove' },
    ],
    exerciseIds: [
      'seated_dumbbell_shoulder_press',
      'cable_lateral_raises',
      'reverse_pec_deck',
      'cable_crunches',
      'side_planks',
      'dead_bugs',
    ],
    coolDown: [
      { title: 'Cross-Body Rear Delt Stretch & Child’s Pose', durationMin: 4, focus: 'Gentle shoulder & spinal relaxation' },
    ],
  },
  Friday: {
    day: 'Friday',
    title: 'FRIDAY — CHEST + BACK',
    shortLabel: 'Chest + Back',
    isRestDay: false,
    targetDurationRange: '60–75 minutes',
    targetDurationMin: 60,
    targetDurationMax: 75,
    muscleFocus: ['Chest', 'Back'],
    rationale:
      'Second weekly frequency stimulus for chest and back using distinct exercise variations (machine press, low-to-high cable fly, push-ups, single-arm DB rows, pull-ups, straight-arm pulldowns) to build strength while managing joint and lower-back fatigue.',
    warmUp: [
      { title: 'Light Cardio Spin or Row', durationMin: 5, focus: 'Systemic warm-up' },
      { title: 'Scapular Push-Ups & Band Dislocates', durationMin: 4, focus: 'Pec/lat readiness' },
      { title: '1–2 Ramp-Up Sets (Incline Machine Press)', durationMin: 3, focus: 'Pattern groove' },
    ],
    exerciseIds: [
      'incline_machine_chest_press',
      'low_to_high_cable_fly',
      'push_ups',
      'single_arm_dumbbell_rows',
      'pull_ups',
      'straight_arm_cable_pulldowns',
    ],
    optionalSeventhExerciseId: 'planks',
    coolDown: [
      { title: 'Thoracic Foam Roll or Gentle Chest/Lat Stretch', durationMin: 4, focus: 'Upper-torso decompression' },
    ],
  },
  Saturday: {
    day: 'Saturday',
    title: 'SATURDAY — SHOULDERS + ARMS + CALVES',
    shortLabel: 'Shoulders + Arms + Calves',
    isRestDay: false,
    targetDurationRange: '60–75 minutes',
    targetDurationMin: 60,
    targetDurationMax: 75,
    muscleFocus: ['Shoulders', 'Biceps', 'Triceps', 'Calves'],
    rationale:
      'Second weekly lateral/rear shoulder stimulus plus balanced biceps (short-head bias) and triceps (long-head + medial/lateral variations distinct from Monday) alongside dedicated straight-leg calf development.',
    warmUp: [
      { title: 'Brisk Treadmill Walk or Cycling', durationMin: 4, focus: 'Lower-leg & upper-body circulation' },
      { title: 'Light Band External Rotations & Wrist Circles', durationMin: 3, focus: 'Elbow, wrist & shoulder readiness' },
    ],
    exerciseIds: [
      'dumbbell_lateral_raises',
      'face_pulls',
      'preacher_curls',
      'reverse_grip_cable_pushdown',
      'overhead_dumbbell_extension',
      'standing_calf_raises',
    ],
    optionalSeventhExerciseId: 'seated_calf_raises',
    coolDown: [
      { title: 'Gentle Calf Wall Stretch & Triceps/Biceps Lengthening', durationMin: 4, focus: 'Restore ankle & elbow comfort' },
    ],
  },
  Sunday: {
    day: 'Sunday',
    title: 'SUNDAY — QUADRICEPS + HAMSTRINGS + GLUTES',
    shortLabel: 'Quads + Hamstrings + Glutes',
    isRestDay: false,
    targetDurationRange: '75–90 minutes',
    targetDurationMin: 75,
    targetDurationMax: 90,
    muscleFocus: ['Quadriceps', 'Hamstrings', 'Glutes'],
    rationale:
      'Balanced knee-dominant (Back Squats, Leg Press, Leg Extensions) and hip-dominant (Romanian Deadlifts, Lying Leg Curls, Barbell Hip Thrusts) lower-body session. Keeps exercise count at 6 high-impact lifts so leg recovery remains sustainable.',
    warmUp: [
      { title: 'Stationary Bike or Incline Walk', durationMin: 5, focus: 'Knee & hip synovial fluid prep' },
      { title: '90/90 Hip Switches, Ankle Dorsiflexion Rocks & Glute Bridges', durationMin: 5, focus: 'Squat & hinge mobility' },
      { title: '3 Progressive Ramp-Up Sets (Barbell Squat)', durationMin: 6, focus: 'Empty bar, 50%, 75% working weight' },
    ],
    exerciseIds: [
      'barbell_back_squats',
      'romanian_deadlifts',
      'leg_press',
      'lying_leg_curls',
      'barbell_hip_thrusts',
      'leg_extensions',
    ],
    optionalSeventhExerciseId: 'seated_calf_raises',
    coolDown: [
      { title: 'Gentle Hip Flexor, Glute & Hamstring Unloading Stretch', durationMin: 5, focus: 'Down-regulate lower-body tension' },
    ],
  },
};

export interface DurationBreakdown {
  preparationMin: number;
  warmUpMin: number;
  mainWorkMin: number;
  restIntervalsMin: number;
  coolDownMin: number;
  totalMin: number;
}

export function calculateWorkoutDurationBreakdown(
  exerciseConfigs: { exerciseId: string; setsCount: number; restSeconds: number }[],
  plan: DayWorkoutPlan
): DurationBreakdown {
  if (plan.isRestDay || exerciseConfigs.length === 0) {
    return {
      preparationMin: 0,
      warmUpMin: 0,
      mainWorkMin: 0,
      restIntervalsMin: 0,
      coolDownMin: 0,
      totalMin: 0,
    };
  }

  const preparationMin = 4; // Equipment check & bench/rack setup
  const warmUpMin = plan.warmUp.reduce((acc, w) => acc + w.durationMin, 0);
  const coolDownMin = plan.coolDown.reduce((acc, c) => acc + c.durationMin, 0);

  let workSec = 0;
  let restSec = 0;

  for (const cfg of exerciseConfigs) {
    const ex = EXERCISE_MAP[cfg.exerciseId];
    const perSetSec = ex ? ex.estimatedSetDurationSec : 42;
    workSec += cfg.setsCount * perSetSec + 60; // +60s transition between exercises
    restSec += Math.max(0, cfg.setsCount - 1) * cfg.restSeconds + 75;
  }

  const mainWorkMin = Math.round(workSec / 60);
  const restIntervalsMin = Math.round(restSec / 60);
  const totalMin = preparationMin + warmUpMin + mainWorkMin + restIntervalsMin + coolDownMin;

  return {
    preparationMin,
    warmUpMin,
    mainWorkMin,
    restIntervalsMin,
    coolDownMin,
    totalMin,
  };
}

export const MOTIVATIONAL_MESSAGES: string[] = [
  'No Guts No Glory.',
  'Welcome to B GYM. Your next version starts today.',
  'Today is another opportunity to become stronger than yesterday.',
  'Discipline beats motivation.',
  'One more rep. One step stronger.',
  "Your competition is yesterday's version of you.",
  'Progress takes patience. Strength takes consistency.',
  "Don't chase perfection. Chase progression.",
  "You showed up. That's already a victory.",
  'Build strength. Build discipline. Build yourself.',
  'Your future physique is built by the decisions you make today.',
  "Don't count the days. Make the days count.",
  'Strength is earned one controlled repetition at a time.',
  'Consistency is your greatest competitive advantage.',
];

export interface AchievementDefinition {
  key: string;
  title: string;
  description: string;
  category: 'milestone' | 'consistency' | 'strength';
}

export const ACHIEVEMENT_DEFINITIONS: AchievementDefinition[] = [
  {
    key: 'first_workout',
    title: 'First Workout Completed',
    description: 'Completed and logged your very first B GYM training session.',
    category: 'milestone',
  },
  {
    key: 'seven_day_milestone',
    title: 'Seven-Day Training Milestone',
    description: 'Completed a full balanced week including planned Wednesday recovery.',
    category: 'consistency',
  },
  {
    key: 'ten_workouts',
    title: '10 Workouts Completed',
    description: 'Logged 10 structured training sessions in your history.',
    category: 'milestone',
  },
  {
    key: 'twenty_five_workouts',
    title: '25 Workouts Completed',
    description: 'Sustained momentum across 25 recorded gym workouts.',
    category: 'milestone',
  },
  {
    key: 'fifty_workouts',
    title: '50 Workouts Completed',
    description: 'Built serious long-term discipline across 50 logged sessions.',
    category: 'milestone',
  },
  {
    key: 'personal_record',
    title: 'Personal Record Achieved',
    description: 'Surpassed your previous best working load or volume on an exercise.',
    category: 'strength',
  },
  {
    key: 'consistency_champion',
    title: 'Consistency Champion',
    description: 'Maintained at least 4 completed training sessions in a calendar week.',
    category: 'consistency',
  },
  {
    key: 'progressive_overload',
    title: 'Progressive Overload Milestone',
    description: 'Demonstrated measurable rep or load progression over a prior session.',
    category: 'strength',
  },
];
