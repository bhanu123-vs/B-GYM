import { Exercise } from '../types';

export const CHEST_TRICEPS_EXERCISES: Exercise[] = [
  {
    id: 'incline_dumbbell_press',
    name: 'Incline Dumbbell Press',
    muscleGroup: 'Chest',
    targetRegion: 'Upper Chest (Clavicular Pectoralis Major)',
    primaryMuscles: ['Clavicular Pectoralis Major'],
    secondaryMuscles: ['Anterior Deltoid', 'Triceps Brachii'],
    anatomyMapping: {
      primary: ['upper_chest'],
      secondary: ['anterior_delt', 'triceps_lateral', 'triceps_medial', 'mid_lower_chest'],
    },
    jointActions: 'Shoulder horizontal adduction & flexion; elbow extension',
    movementMechanics:
      'Set at a 25°–35° bench incline, pressing dumbbells along a slight arc toward upper-chest level shifts mechanical torque toward clavicular chest fibers while still engaging the sternocostal chest.',
    difficulty: 'Beginner',
    equipmentRequired: ['dumbbells', 'incline_bench'],
    defaultSets: 3,
    repRange: '8–12',
    restSeconds: 105,
    estimatedSetDurationSec: 45,
    anatomicalFacts:
      'The pectoralis major inserts onto the humerus via a single twisting tendon; incline angles emphasize the clavicular head rather than isolating it completely.',
    researchNotes:
      'Surface EMG studies (Barnett et al., 1995; Rodríguez-Ridao et al., 2020) support moderate 30° inclines for maximizing clavicular pectoralis activation without excessive anterior-deltoid takeover.',
    coachingCues: [
      'Keep bench angle around 30° rather than 45°+ to avoid turning the lift into a front-delt press.',
      'Tuck elbows roughly 45°–60° from the torso rather than flaring 90° out.',
      'Control a 2–3 second descent until dumbbells reach outer upper-chest depth.',
    ],
    startingPosition: [
      'Adjust bench backrest to 30° (or second notch above flat) and elevate the seat pad slightly to prevent sliding.',
      'Plant feet flat on the floor for stable leg drive; retract and depress shoulder blades into the bench.',
      'Kick dumbbells up to shoulder height with palms facing forward and wrists stacked over elbows.',
    ],
    execution: [
      'Inhale and brace your torso lightly while lowering the dumbbells under control toward the sides of your upper chest.',
      'Pause briefly near the bottom with forearms vertical and a gentle chest stretch.',
      'Exhale as you press up and slightly inward until arms are nearly extended without clanking the dumbbells.',
    ],
    breathing: 'Inhale on the controlled descent (eccentric); exhale steadily through the sticking point of the press (concentric).',
    commonMistakes: [
      'Setting the bench too steep (45°–60°), shifting workload away from upper chest to anterior deltoids.',
      'Flaring elbows to 90°, increasing anterior shoulder joint stress.',
      'Bouncing dumbbells at the bottom or hyperextending the lumbar spine off the pad.',
      'Using excessive weight that restricts full comfortable range of motion.',
    ],
    safetyConsiderations: [
      'Keep wrists neutral rather than bent backward under load.',
      'Lower dumbbells to thighs before sitting up, or drop safely to the sides only if using spotters/gym rubber flooring.',
      'Stop immediately if you feel sharp pinching in the anterior shoulder.',
    ],
    alternatives: [
      {
        exerciseId: 'incline_machine_chest_press',
        keyDifference: 'Fixed path removes stability demand, helpful when fatigued or training alone.',
      },
      {
        exerciseId: 'low_to_high_cable_fly',
        keyDifference: 'Isolates upper-chest horizontal adduction and flexion with constant cable tension and zero triceps fatigue.',
      },
      {
        exerciseId: 'incline_dumbbell_fly',
        keyDifference: 'Single-joint adduction emphasizing deep clavicular stretch at lighter absolute loads.',
      },
    ],
    citations: [
      { source: 'ExRx.net', title: 'Dumbbell Incline Chest Press Kinesiology', url: 'https://exrx.net/WeightExercises/PectoralClavicular/DBInclineBenchPress' },
      { source: 'NSCA', title: 'Essentials of Strength Training and Conditioning (4th Ed.)', url: 'https://www.nsca.com' },
      { source: 'PubMed', title: 'Rodríguez-Ridao et al. (2020) — Effect of Bench Inclination on Pectoralis Major EMG', url: 'https://pubmed.ncbi.nlm.nih.gov/33049982/' },
    ],
    rigType: 'incline_db_press',
  },
  {
    id: 'incline_machine_chest_press',
    name: 'Incline Machine Chest Press',
    muscleGroup: 'Chest',
    targetRegion: 'Upper Chest (Clavicular Pectoralis Major)',
    primaryMuscles: ['Clavicular Pectoralis Major'],
    secondaryMuscles: ['Anterior Deltoid', 'Triceps Brachii'],
    anatomyMapping: {
      primary: ['upper_chest'],
      secondary: ['anterior_delt', 'triceps_lateral', 'triceps_medial'],
    },
    jointActions: 'Shoulder horizontal adduction & flexion; elbow extension',
    movementMechanics:
      'Converging lever arms follow a guided upward-inward press path, reducing stabilization demands and allowing safe proximity to muscular fatigue.',
    difficulty: 'Beginner',
    equipmentRequired: ['chest_press_machine'],
    defaultSets: 3,
    repRange: '10–12',
    restSeconds: 90,
    estimatedSetDurationSec: 40,
    anatomicalFacts:
      'Converging machine handles mirror natural humeral horizontal adduction across the ribcage.',
    researchNotes:
      'Guided resistance machines maintain high mechanical tension safely when training near technical failure without a spotter.',
    coachingCues: [
      'Adjust seat height so handles align with upper chest when seated.',
      'Keep shoulder blades pinned back against the pad throughout the press.',
    ],
    startingPosition: [
      'Set seat height so handles line up with your clavicular chest.',
      'Press feet firmly into the floor and retract scapulae against the backrest.',
      'Grip handles with wrists aligned directly behind forearms.',
    ],
    execution: [
      'Press handles smoothly forward and upward until elbows are just shy of full lockout.',
      'Return along a controlled 2–3 second path without letting the weight stack slam.',
    ],
    breathing: 'Exhale during the press; inhale during the controlled return.',
    commonMistakes: [
      'Setting the seat too high, causing shoulders to shrug upward.',
      'Protracting shoulders forward at lockout and losing chest tension.',
    ],
    safetyConsiderations: [
      'Use the foot pedal (if equipped) to lift the handles into starting position without straining the shoulder capsule.',
    ],
    alternatives: [
      { exerciseId: 'incline_dumbbell_press', keyDifference: 'Free-weight variation requiring greater stabilizer recruitment.' },
      { exerciseId: 'low_to_high_cable_fly', keyDifference: 'Single-joint cable adduction without triceps involvement.' },
      { exerciseId: 'push_ups', keyDifference: 'Bodyweight horizontal press accessible with zero equipment (elevate feet for slight upper emphasis).' },
    ],
    citations: [
      { source: 'ExRx.net', title: 'Lever Incline Chest Press', url: 'https://exrx.net/WeightExercises/PectoralClavicular/LVInclineChestPress' },
      { source: 'ACSM', title: 'ACSM Guidelines for Resistance Training', url: 'https://www.acsm.org' },
    ],
    rigType: 'machine_chest_press',
  },
  {
    id: 'low_to_high_cable_fly',
    name: 'Low-to-High Cable Fly',
    muscleGroup: 'Chest',
    targetRegion: 'Upper Chest (Clavicular Pectoralis Major)',
    primaryMuscles: ['Clavicular Pectoralis Major'],
    secondaryMuscles: ['Anterior Deltoid', 'Biceps Brachii (stabilizer)'],
    anatomyMapping: {
      primary: ['upper_chest'],
      secondary: ['anterior_delt', 'mid_lower_chest'],
    },
    jointActions: 'Shoulder flexion and upward horizontal adduction',
    movementMechanics:
      'Drawing cables upward from hip level toward upper-chest midline aligns cable resistance directly with the clavicular fibers’ line of pull.',
    difficulty: 'Intermediate',
    equipmentRequired: ['cable_machine'],
    defaultSets: 3,
    repRange: '12–15',
    restSeconds: 75,
    estimatedSetDurationSec: 45,
    anatomicalFacts:
      'Clavicular pectoralis fibers run obliquely downward and laterally; pulling upward and inward aligns with their anatomical fiber orientation.',
    researchNotes:
      'Cable pulleys deliver continuous tension across the entire adduction arc, including the peak contracted midline position.',
    coachingCues: [
      'Maintain a fixed 15°–20° elbow bend like hugging a wide barrel.',
      'Bring hands together around collarbone height rather than dropping them down.',
    ],
    startingPosition: [
      'Set dual pulleys to the lowest position and attach D-handles.',
      'Step forward into a staggered athletic stance with torso tall and slight natural arch.',
      'Hold handles out to the sides with palms angled upward/forward and soft elbows.',
    ],
    execution: [
      'Sweep arms upward and inward in a wide arc until hands meet in front of your upper chest.',
      'Pause for 1 second to squeeze the upper chest without shrugging the traps.',
      'Lower back smoothly under control to a comfortable pectoral stretch.',
    ],
    breathing: 'Exhale while bringing the cables together; inhale as arms open wide.',
    commonMistakes: [
      'Turning the fly into a front-raise or pressing motion by bending elbows excessively.',
      'Allowing shoulders to roll forward at the end of the stretch.',
    ],
    safetyConsiderations: [
      'Avoid excessive behind-the-torso arm travel that strains the anterior shoulder capsule.',
    ],
    alternatives: [
      { exerciseId: 'incline_dumbbell_fly', keyDifference: 'Dumbbell stretch-biased equivalent with peak tension at the bottom.' },
      { exerciseId: 'incline_dumbbell_press', keyDifference: 'Compound pressing movement allowing heavier mechanical loading.' },
      { exerciseId: 'cable_chest_fly', keyDifference: 'Horizontal cable angle emphasizing middle sternocostal chest fibers.' },
    ],
    citations: [
      { source: 'ExRx.net', title: 'Cable Incline Fly', url: 'https://exrx.net/WeightExercises/PectoralClavicular/CBInclineFly' },
    ],
    rigType: 'cable_fly_low_high',
  },
  {
    id: 'incline_dumbbell_fly',
    name: 'Incline Dumbbell Fly',
    muscleGroup: 'Chest',
    targetRegion: 'Upper Chest (Clavicular Pectoralis Major)',
    primaryMuscles: ['Clavicular Pectoralis Major'],
    secondaryMuscles: ['Anterior Deltoid'],
    anatomyMapping: {
      primary: ['upper_chest'],
      secondary: ['anterior_delt', 'mid_lower_chest'],
    },
    jointActions: 'Shoulder horizontal adduction',
    movementMechanics:
      'Gravity creates maximal resistance torque when the arms are abducted wide at the bottom, emphasizing loaded stretch on clavicular fibers.',
    difficulty: 'Intermediate',
    equipmentRequired: ['dumbbells', 'incline_bench'],
    defaultSets: 3,
    repRange: '10–15',
    restSeconds: 75,
    estimatedSetDurationSec: 42,
    anatomicalFacts:
      'Because dumbbell torque drops near vertical lockout, stopping slightly short of hands touching maintains muscular tension.',
    researchNotes:
      'Training muscles at longer muscle lengths can support hypertrophy when load and range of motion are well controlled.',
    coachingCues: [
      'Keep a soft, unchanging bend in the elbows throughout.',
      'Think about pushing the elbows together rather than just lifting the hands.',
    ],
    startingPosition: [
      'Set bench to 30° incline and hold lighter dumbbells above upper chest with palms facing each other.',
      'Pin shoulder blades down and back against the bench.',
    ],
    execution: [
      'Open arms slowly in a wide arc until a deep, comfortable stretch is felt across the upper chest.',
      'Reverse smoothly along the same arc until dumbbells are over the upper chest.',
    ],
    breathing: 'Inhale while opening arms; exhale while drawing arms back up.',
    commonMistakes: [
      'Dropping elbows too low below shoulder plane with heavy weight.',
      'Bending elbows deeply at the bottom and pressing back up.',
    ],
    safetyConsiderations: [
      'Choose conservative weights and stop descent once upper arms align roughly with torso plane.',
    ],
    alternatives: [
      { exerciseId: 'low_to_high_cable_fly', keyDifference: 'Provides uniform resistance throughout the entire arc including peak contraction.' },
      { exerciseId: 'incline_dumbbell_press', keyDifference: 'Allows safer progressive loading via multi-joint pressing.' },
      { exerciseId: 'cable_chest_fly', keyDifference: 'Cable horizontal fly shifting bias toward sternocostal chest.' },
    ],
    citations: [
      { source: 'ExRx.net', title: 'Dumbbell Incline Fly', url: 'https://exrx.net/WeightExercises/PectoralClavicular/DBInclineFly' },
    ],
    rigType: 'incline_db_press',
  },
  {
    id: 'flat_dumbbell_press',
    name: 'Flat Dumbbell Press',
    muscleGroup: 'Chest',
    targetRegion: 'Middle Chest (Sternocostal Pectoralis Major)',
    primaryMuscles: ['Sternocostal Pectoralis Major'],
    secondaryMuscles: ['Anterior Deltoid', 'Triceps Brachii'],
    anatomyMapping: {
      primary: ['mid_lower_chest'],
      secondary: ['upper_chest', 'anterior_delt', 'triceps_lateral', 'triceps_medial'],
    },
    jointActions: 'Shoulder horizontal adduction; elbow extension',
    movementMechanics:
      'Independent dumbbells allow natural scapular motion, fuller horizontal adduction at the top, and slightly deeper range of motion than a straight barbell.',
    difficulty: 'Beginner',
    equipmentRequired: ['dumbbells', 'adjustable_bench'],
    defaultSets: 3,
    repRange: '8–12',
    restSeconds: 105,
    estimatedSetDurationSec: 45,
    anatomicalFacts:
      'The sternocostal head comprises roughly 70–80% of pectoralis major cross-sectional area and generates strong horizontal adduction torque.',
    researchNotes:
      'Free-weight dumbbell pressing recruits comparable pectoralis activation to barbell bench press while offering customizable wrist and elbow angles (Saeterbakken et al., 2011).',
    coachingCues: [
      'Pull shoulder blades back and down before pressing.',
      'Maintain ~45°–60° upper-arm angle relative to torso.',
      'Drive feet into the floor without lifting glutes off the bench.',
    ],
    startingPosition: [
      'Lie flat on the bench with eyes aligned cleanly, feet planted wide and stable.',
      'Set dumbbells at chest level with forearms vertical and wrists neutral.',
    ],
    execution: [
      'Inhale, lower dumbbells smoothly to outer mid-chest level for 2–3 seconds.',
      'Press up and slightly inward in a controlled arc until arms are nearly extended.',
    ],
    breathing: 'Inhale on descent; exhale during press.',
    commonMistakes: [
      'Flaring elbows perpendicular to torso (90°).',
      'Lifting hips off the bench or bouncing dumbbells.',
    ],
    safetyConsiderations: [
      'Use thighs to guide dumbbells up and back down safely after the final rep.',
    ],
    alternatives: [
      { exerciseId: 'flat_machine_chest_press', keyDifference: 'Guided path eliminates balance demand for controlled high-effort sets.' },
      { exerciseId: 'dumbbell_hex_press', keyDifference: 'Neutral grip pressing dumbbells together increases constant adduction cueing and reduces shoulder flare.' },
      { exerciseId: 'push_ups', keyDifference: 'Zero-equipment closed-chain horizontal press allowing natural scapular upward rotation.' },
    ],
    citations: [
      { source: 'ExRx.net', title: 'Dumbbell Bench Press', url: 'https://exrx.net/WeightExercises/PectoralSternal/DBBenchPress' },
      { source: 'PubMed', title: 'Saeterbakken et al. (2011) — Barbell vs Dumbbell Bench Press EMG', url: 'https://pubmed.ncbi.nlm.nih.gov/21225489/' },
    ],
    rigType: 'flat_db_press',
  },
  {
    id: 'flat_machine_chest_press',
    name: 'Flat Machine Chest Press',
    muscleGroup: 'Chest',
    targetRegion: 'Middle Chest (Sternocostal Pectoralis Major)',
    primaryMuscles: ['Sternocostal Pectoralis Major'],
    secondaryMuscles: ['Anterior Deltoid', 'Triceps Brachii'],
    anatomyMapping: {
      primary: ['mid_lower_chest'],
      secondary: ['upper_chest', 'anterior_delt', 'triceps_lateral'],
    },
    jointActions: 'Shoulder horizontal adduction; elbow extension',
    movementMechanics:
      'Fixed-track horizontal press that isolates prime movers from trunk/grip stabilization limits.',
    difficulty: 'Beginner',
    equipmentRequired: ['chest_press_machine'],
    defaultSets: 3,
    repRange: '10–12',
    restSeconds: 90,
    estimatedSetDurationSec: 40,
    anatomicalFacts:
      'Sternocostal fibers pull horizontally across the midline when the humerus abducts to ~45°–60°.',
    researchNotes:
      'Ideal for beginners learning scapular retraction and for advanced lifters finishing chest sessions safely.',
    coachingCues: [
      'Align handles with mid-sternum.',
      'Control the eccentric return without letting plates clack.',
    ],
    startingPosition: [
      'Adjust seat so handles sit in line with mid-chest.',
      'Retract shoulder blades against the back pad and plant feet.',
    ],
    execution: [
      'Press handles forward smoothly while keeping chest proud.',
      'Lower smoothly back to full comfortable chest stretch.',
    ],
    breathing: 'Exhale on push; inhale on return.',
    commonMistakes: ['Forward head posture or shoulder protraction at the end of the rep.'],
    safetyConsiderations: ['Adjust pin-loaded weight conservatively before testing seat ergonomics.'],
    alternatives: [
      { exerciseId: 'flat_dumbbell_press', keyDifference: 'Free-weight unilateral demand with deeper adduction arc.' },
      { exerciseId: 'cable_chest_fly', keyDifference: 'Single-joint horizontal adduction with continuous cable load.' },
      { exerciseId: 'push_ups', keyDifference: 'Closed-chain bodyweight alternative requiring core bracing.' },
    ],
    citations: [
      { source: 'ExRx.net', title: 'Lever Chest Press', url: 'https://exrx.net/WeightExercises/PectoralSternal/LVChestPress' },
    ],
    rigType: 'machine_chest_press',
  },
  {
    id: 'cable_chest_fly',
    name: 'Cable Chest Fly',
    muscleGroup: 'Chest',
    targetRegion: 'Middle Chest (Horizontal Adduction)',
    primaryMuscles: ['Sternocostal Pectoralis Major'],
    secondaryMuscles: ['Clavicular Pectoralis Major', 'Anterior Deltoid'],
    anatomyMapping: {
      primary: ['mid_lower_chest'],
      secondary: ['upper_chest', 'anterior_delt'],
    },
    jointActions: 'Shoulder horizontal adduction',
    movementMechanics:
      'Standing dual-pulley horizontal adduction keeps resistance perpendicular to the arm throughout mid-range and peak squeeze.',
    difficulty: 'Beginner',
    equipmentRequired: ['cable_machine'],
    defaultSets: 3,
    repRange: '12–15',
    restSeconds: 75,
    estimatedSetDurationSec: 42,
    anatomicalFacts:
      'Eliminates triceps elbow extension so pectoralis major horizontal adduction drives the movement cleanly.',
    researchNotes:
      'Cables avoid the zero-torque dead zone at lockout seen in free-weight dumbbell flyes.',
    coachingCues: [
      'Step forward with one foot for stability and keep chest lifted.',
      'Touch knuckles/handles gently at sternum midline without crossing excessively unless shoulder mobility allows.',
    ],
    startingPosition: [
      'Set both pulleys at chest/shoulder height.',
      'Take one step forward into a split stance with soft elbow bend.',
    ],
    execution: [
      'Draw hands together in a wide horizontal arc at mid-chest level.',
      'Hold contraction briefly, then open arms slowly until elbows align with torso.',
    ],
    breathing: 'Exhale on adduction; inhale on stretch.',
    commonMistakes: ['Bending elbows into a standing cable press instead of maintaining a fly arc.'],
    safetyConsiderations: ['Do not allow cables to yank the shoulders backward past neutral torso plane.'],
    alternatives: [
      { exerciseId: 'flat_dumbbell_press', keyDifference: 'Multi-joint heavy pressing alternative.' },
      { exerciseId: 'high_to_low_cable_fly', keyDifference: 'Angled downward path biasing lower sternocostal fibers.' },
      { exerciseId: 'dumbbell_hex_press', keyDifference: 'Dumbbell isometric adduction squeeze press when cables are busy.' },
    ],
    citations: [
      { source: 'ExRx.net', title: 'Cable Standing Fly', url: 'https://exrx.net/WeightExercises/PectoralSternal/CBStandingFly' },
    ],
    rigType: 'cable_fly_mid',
  },
  {
    id: 'dumbbell_hex_press',
    name: 'Dumbbell Hex Press',
    muscleGroup: 'Chest',
    targetRegion: 'Middle & Inner-Sternum Chest Emphasis',
    primaryMuscles: ['Sternocostal Pectoralis Major'],
    secondaryMuscles: ['Triceps Brachii', 'Anterior Deltoid'],
    anatomyMapping: {
      primary: ['mid_lower_chest'],
      secondary: ['triceps_lateral', 'triceps_medial', 'anterior_delt'],
    },
    jointActions: 'Elbow extension with continuous isometric horizontal adduction',
    movementMechanics:
      'Pressing two flat-sided dumbbells inward against each other while pressing vertically creates continuous pectoral contraction without excessive shoulder abduction.',
    difficulty: 'Beginner',
    equipmentRequired: ['dumbbells', 'adjustable_bench'],
    defaultSets: 3,
    repRange: '10–12',
    restSeconds: 90,
    estimatedSetDurationSec: 40,
    anatomicalFacts:
      'Neutral grip keeps the humeral head well centered in the glenoid fossa, making it shoulder-friendly.',
    researchNotes:
      'Isometric inward squeeze reinforces mind-muscle engagement during horizontal pressing.',
    coachingCues: [
      'Actively crush the two dumbbells together throughout every inch of the rep.',
      'Keep forearms vertical and elbows tucked close to the ribcage.',
    ],
    startingPosition: [
      'Lie on a flat bench holding two dumbbells pressed firmly together over mid-chest, palms facing each other.',
    ],
    execution: [
      'Lower the pressed-together dumbbells down to touch the mid-sternum gently.',
      'Drive straight back up while maintaining inward pressure between both bells.',
    ],
    breathing: 'Inhale lowering to chest; exhale pressing upward.',
    commonMistakes: ['Letting the dumbbells drift apart or flaring elbows wide.'],
    safetyConsiderations: ['Ensure hexagonal or rubberized flat-edged dumbbells are used so fingers cannot pinch.'],
    alternatives: [
      { exerciseId: 'flat_dumbbell_press', keyDifference: 'Wider pressing path offering greater pectoral stretch at the bottom.' },
      { exerciseId: 'cable_chest_fly', keyDifference: 'Pure adduction movement without elbow-extension triceps fatigue.' },
      { exerciseId: 'push_ups', keyDifference: 'Bodyweight pressing alternative with no dumbbells needed.' },
    ],
    citations: [
      { source: 'NSCA', title: 'Neutral-Grip Pressing Biomechanics Reference', url: 'https://www.nsca.com' },
    ],
    rigType: 'flat_db_press',
  },
  {
    id: 'push_ups',
    name: 'Push-ups',
    muscleGroup: 'Chest',
    targetRegion: 'Middle Chest & Scapular Stabilizers',
    primaryMuscles: ['Sternocostal Pectoralis Major'],
    secondaryMuscles: ['Anterior Deltoid', 'Triceps Brachii', 'Serratus Anterior', 'Rectus Abdominis'],
    anatomyMapping: {
      primary: ['mid_lower_chest'],
      secondary: ['anterior_delt', 'triceps_lateral', 'rectus_abdominis'],
    },
    jointActions: 'Shoulder horizontal adduction; elbow extension; scapular protraction/retraction',
    movementMechanics:
      'Closed-kinetic-chain horizontal press allowing free scapular protraction at the top (recruiting serratus anterior) and total-body core bracing.',
    difficulty: 'Beginner',
    equipmentRequired: ['bodyweight'],
    defaultSets: 3,
    repRange: '10–20',
    restSeconds: 75,
    estimatedSetDurationSec: 40,
    anatomicalFacts:
      'Unlike bench pressing, the shoulder blades move freely around the ribcage, supporting healthy scapulohumeral rhythm.',
    researchNotes:
      'Calatayud et al. (2015) demonstrated comparable pectoralis EMG and strength gains between push-ups and matched-load bench presses.',
    coachingCues: [
      'Maintain a rigid straight line from heels to ears—squeeze glutes and brace abs.',
      'Point elbows ~45° back rather than flaring out to a T.',
    ],
    startingPosition: [
      'Set hands slightly wider than shoulder width directly under shoulders.',
      'Extend legs behind you on toes with glutes and core braced.',
    ],
    execution: [
      'Lower chest steadily until ~2–3 cm from the floor while shoulder blades glide together.',
      'Press forcefully into the floor until arms reach full extension and upper back slightly protracts.',
    ],
    breathing: 'Inhale while lowering; exhale while pushing away from the floor.',
    commonMistakes: ['Sagging lower back, piking hips high, or cutting depth short.'],
    safetyConsiderations: ['Regress to incline push-ups on a bench if form breaks down or wrists feel pinched.'],
    alternatives: [
      { exerciseId: 'flat_dumbbell_press', keyDifference: 'External dumbbell loading allows finer incremental progression.' },
      { exerciseId: 'flat_machine_chest_press', keyDifference: 'Seated chest support removes core fatigue limitations.' },
      { exerciseId: 'close_grip_push_up', keyDifference: 'Narrower hand stance shifts greater demand onto triceps brachii.' },
    ],
    citations: [
      { source: 'PubMed', title: 'Calatayud et al. (2015) — Push-Up vs Bench Press Strength & EMG', url: 'https://pubmed.ncbi.nlm.nih.gov/24983847/' },
      { source: 'ExRx.net', title: 'Push-Up Kinesiology', url: 'https://exrx.net/WeightExercises/PectoralSternal/BWPushup' },
    ],
    rigType: 'push_ups',
  },
  {
    id: 'forward_leaning_chest_dips',
    name: 'Forward-Leaning Chest Dips',
    muscleGroup: 'Chest',
    targetRegion: 'Lower Chest (Inferior Sternocostal Fibers)',
    primaryMuscles: ['Lower Sternocostal Pectoralis Major'],
    secondaryMuscles: ['Triceps Brachii', 'Anterior Deltoid'],
    anatomyMapping: {
      primary: ['mid_lower_chest'],
      secondary: ['triceps_lateral', 'triceps_long', 'anterior_delt'],
    },
    jointActions: 'Shoulder flexion/adduction from extension; elbow extension',
    movementMechanics:
      'Tilting the torso 20°–30° forward positions the humerus into greater shoulder flexion demand, aligning resistance with lower pectoralis fibers.',
    difficulty: 'Intermediate',
    equipmentRequired: ['dip_bars', 'bodyweight'],
    defaultSets: 3,
    repRange: '8–12',
    restSeconds: 105,
    estimatedSetDurationSec: 45,
    anatomicalFacts:
      'Shoulder depression and forward torso lean increase sternocostal/abdominal pectoralis fiber leverage.',
    researchNotes:
      'Effective compound lower-chest and triceps builder when shoulder extension mobility is adequate.',
    coachingCues: [
      'Depress shoulders away from ears throughout the set.',
      'Lean chest slightly forward and tuck knees slightly behind or crossed.',
    ],
    startingPosition: [
      'Grip parallel dip bars securely, support bodyweight with locked-out arms and depressed shoulders.',
      'Lean torso forward ~25°.',
    ],
    execution: [
      'Lower slowly until upper arms reach roughly parallel to the floor (about 90° elbow bend).',
      'Press powerfully back up while maintaining forward lean.',
    ],
    breathing: 'Inhale during controlled descent; exhale driving upward.',
    commonMistakes: ['Dropping deeper than shoulder mobility permits or shrugging ears toward shoulders.'],
    safetyConsiderations: ['Avoid deep dips if you feel anterior shoulder pain; substitute high-to-low cable flyes immediately.'],
    alternatives: [
      { exerciseId: 'high_to_low_cable_fly', keyDifference: 'Zero anterior shoulder compression and exact lower-chest angle control.' },
      { exerciseId: 'decline_dumbbell_press', keyDifference: 'Back-supported free-weight pressing targeting lower chest.' },
      { exerciseId: 'decline_chest_press', keyDifference: 'Stable barbell/machine decline alternative.' },
    ],
    citations: [
      { source: 'ExRx.net', title: 'Chest Dip Kinesiology', url: 'https://exrx.net/WeightExercises/PectoralSternal/BWChestDip' },
    ],
    rigType: 'chest_dips',
  },
  {
    id: 'high_to_low_cable_fly',
    name: 'High-to-Low Cable Fly',
    muscleGroup: 'Chest',
    targetRegion: 'Lower Chest (Inferior Sternocostal Fibers)',
    primaryMuscles: ['Lower Sternocostal Pectoralis Major'],
    secondaryMuscles: ['Anterior Deltoid', 'Rectus Abdominis (stabilizer)'],
    anatomyMapping: {
      primary: ['mid_lower_chest'],
      secondary: ['anterior_delt', 'rectus_abdominis'],
    },
    jointActions: 'Shoulder adduction and downward horizontal adduction',
    movementMechanics:
      'Drawing dual high pulleys downward and inward toward the lower abdomen aligns directly with inferior sternocostal and abdominal chest fibers.',
    difficulty: 'Beginner',
    equipmentRequired: ['cable_machine'],
    defaultSets: 3,
    repRange: '12–15',
    restSeconds: 75,
    estimatedSetDurationSec: 42,
    anatomicalFacts:
      'Lower chest fibers run slightly downward and medially, assisting arm depression and adduction across the lower ribcage.',
    researchNotes:
      'Provides continuous adduction resistance with minimal joint stress compared to deep decline pressing or dips.',
    coachingCues: [
      'Hinge slightly at the hips (10°–15°) and keep chest proud.',
      'Bring wrists together near navel height with elbows softly fixed.',
    ],
    startingPosition: [
      'Set pulleys above head height, step forward into staggered stance, elbows slightly bent.',
    ],
    execution: [
      'Sweep arms downward and inward until handles meet in front of the lower abdomen.',
      'Return smoothly upward and outward to shoulder-level stretch.',
    ],
    breathing: 'Exhale while squeezing downward; inhale opening arms.',
    commonMistakes: ['Bending elbows into a tricep pushdown instead of keeping a wide arc.'],
    safetyConsiderations: ['Use controlled weights so torso does not jerk forward.'],
    alternatives: [
      { exerciseId: 'forward_leaning_chest_dips', keyDifference: 'Heavy compound bodyweight alternative engaging triceps simultaneously.' },
      { exerciseId: 'decline_dumbbell_press', keyDifference: 'Free-weight decline press for mechanical overload.' },
      { exerciseId: 'cable_chest_fly', keyDifference: 'Mid-pulley horizontal path targeting mid-sternocostal fibers.' },
    ],
    citations: [
      { source: 'ExRx.net', title: 'Cable Standing Decline Fly', url: 'https://exrx.net/WeightExercises/PectoralSternal/CBStandingFly' },
    ],
    rigType: 'cable_fly_high_low',
  },
  {
    id: 'decline_chest_press',
    name: 'Decline Chest Press',
    muscleGroup: 'Chest',
    targetRegion: 'Lower Chest (Inferior Sternocostal Fibers)',
    primaryMuscles: ['Lower Sternocostal Pectoralis Major'],
    secondaryMuscles: ['Triceps Brachii', 'Anterior Deltoid'],
    anatomyMapping: {
      primary: ['mid_lower_chest'],
      secondary: ['triceps_lateral', 'triceps_medial', 'anterior_delt'],
    },
    jointActions: 'Shoulder horizontal adduction; elbow extension',
    movementMechanics:
      'A mild 15° decline places the humerus at a slight downward angle relative to the torso, emphasizing sternocostal chest while reducing anterior-deltoid stress.',
    difficulty: 'Intermediate',
    equipmentRequired: ['barbells', 'adjustable_bench'],
    defaultSets: 3,
    repRange: '8–12',
    restSeconds: 105,
    estimatedSetDurationSec: 45,
    anatomicalFacts:
      'Shorter effective vertical bar path allows strong force output with reduced shoulder elevation.',
    researchNotes:
      'A gentle 15° decline provides similar benefits without uncomfortable head-rush pressure from steeper angles.',
    coachingCues: ['Touch the lower sternum smoothly without bouncing.', 'Use safety catches or a spotter on barbell setups.'],
    startingPosition: ['Lock feet under decline roller pads, retract shoulder blades, grip bar slightly wider than shoulders.'],
    execution: ['Lower bar smoothly to lower chest.', 'Press firmly upward to stacked alignment over shoulders.'],
    breathing: 'Inhale descending; exhale pressing.',
    commonMistakes: ['Setting decline angle steeper than 20°, causing sliding or blood-pressure discomfort.'],
    safetyConsiderations: ['Never train to failure on decline barbell without safety pins or a spotter.'],
    alternatives: [
      { exerciseId: 'decline_dumbbell_press', keyDifference: 'Independent dumbbells eliminate bar trapping risk.' },
      { exerciseId: 'high_to_low_cable_fly', keyDifference: 'Cable isolation without head-down decline bench positioning.' },
      { exerciseId: 'forward_leaning_chest_dips', keyDifference: 'Bodyweight compound vertical/decline pressing pattern.' },
    ],
    citations: [
      { source: 'ExRx.net', title: 'Barbell Decline Bench Press', url: 'https://exrx.net/WeightExercises/PectoralSternal/BBDeclineBenchPress' },
    ],
    rigType: 'flat_db_press',
  },
  {
    id: 'decline_dumbbell_press',
    name: 'Decline Dumbbell Press',
    muscleGroup: 'Chest',
    targetRegion: 'Lower Chest (Inferior Sternocostal Fibers)',
    primaryMuscles: ['Lower Sternocostal Pectoralis Major'],
    secondaryMuscles: ['Triceps Brachii', 'Anterior Deltoid'],
    anatomyMapping: {
      primary: ['mid_lower_chest'],
      secondary: ['triceps_lateral', 'anterior_delt'],
    },
    jointActions: 'Shoulder horizontal adduction; elbow extension',
    movementMechanics:
      'Combines shoulder-friendly decline humeral angle with independent dumbbell convergence.',
    difficulty: 'Intermediate',
    equipmentRequired: ['dumbbells', 'adjustable_bench'],
    defaultSets: 3,
    repRange: '8–12',
    restSeconds: 90,
    estimatedSetDurationSec: 45,
    anatomicalFacts:
      'Allows natural wrist rotation and adduction inward at the top of the press.',
    researchNotes:
      'Great lower-chest compound option when barbell safety spotters are unavailable.',
    coachingCues: ['Brace legs securely under rollers and control descent to lower ribs.'],
    startingPosition: ['Sit on decline bench, bring dumbbells to thighs, recline smoothly while locking feet.'],
    execution: ['Lower dumbbells outside lower chest, then press up and slightly together.'],
    breathing: 'Inhale on eccentric; exhale on concentric.',
    commonMistakes: ['Pressing forward toward the face instead of straight up perpendicular to the floor.'],
    safetyConsiderations: ['Use moderate weights that can be safely picked up and set down alone.'],
    alternatives: [
      { exerciseId: 'high_to_low_cable_fly', keyDifference: 'Standing cable variation with zero setup hassle.' },
      { exerciseId: 'forward_leaning_chest_dips', keyDifference: 'Bodyweight parallel bar pressing movement.' },
      { exerciseId: 'flat_dumbbell_press', keyDifference: 'Flat bench compound alternative training middle and lower sternocostal chest.' },
    ],
    citations: [
      { source: 'ExRx.net', title: 'Dumbbell Decline Bench Press', url: 'https://exrx.net/WeightExercises/PectoralSternal/DBDeclineBenchPress' },
    ],
    rigType: 'flat_db_press',
  },
  // TRICEPS
  {
    id: 'overhead_cable_triceps_extension',
    name: 'Overhead Cable Triceps Extension',
    muscleGroup: 'Triceps',
    targetRegion: 'Triceps Long Head Emphasis',
    primaryMuscles: ['Triceps Brachii (Long Head Emphasis)'],
    secondaryMuscles: ['Triceps Lateral Head', 'Triceps Medial Head'],
    anatomyMapping: {
      primary: ['triceps_long'],
      secondary: ['triceps_lateral', 'triceps_medial'],
    },
    jointActions: 'Elbow extension with shoulder held in flexion (~130°–160°)',
    movementMechanics:
      'Raising the upper arm overhead places the biarticular long head of the triceps on a deep mechanical stretch, maximizing stretch-mediated hypertrophy stimulus.',
    difficulty: 'Beginner',
    equipmentRequired: ['cable_machine'],
    defaultSets: 3,
    repRange: '10–14',
    restSeconds: 75,
    estimatedSetDurationSec: 42,
    anatomicalFacts:
      'All three triceps heads share the common olecranon insertion and fire together during elbow extension; overhead shoulder flexion specifically lengthens the long head across the shoulder.',
    researchNotes:
      'Maeo et al. (2022) found substantially greater triceps hypertrophy—especially in the long head—when performing overhead cable extensions compared to neutral-arm pushdowns.',
    coachingCues: [
      'Keep upper arms pointed steadily upward/forward without letting elbows flare excessively.',
      'Allow forearms to fold fully behind the head for a deep stretch before extending.',
    ],
    startingPosition: [
      'Attach a rope to a waist-to-low cable pulley, face away in a split stance, and bring rope overhead.',
      'Brace core gently so lower back stays neutral rather than hyperextended.',
    ],
    execution: [
      'Bend elbows to let hands travel behind your head under control for a deep triceps stretch.',
      'Extend elbows smoothly overhead while keeping upper arms relatively stationary.',
    ],
    breathing: 'Inhale while flexing elbows behind head; exhale extending overhead.',
    commonMistakes: [
      'Excessively arching the lumbar spine to counterbalance heavy stacks.',
      'Letting elbows swing wildly forward and backward like a pullover.',
    ],
    safetyConsiderations: [
      'Start with moderate cable weight to allow the elbow tendon to warm up safely.',
    ],
    alternatives: [
      { exerciseId: 'overhead_dumbbell_extension', keyDifference: 'Single dumbbell or two-dumbbell overhead option when cables are unavailable.' },
      { exerciseId: 'incline_dumbbell_triceps_extension', keyDifference: 'Incline bench provides back support and locks torso stability.' },
      { exerciseId: 'cable_triceps_pushdown', keyDifference: 'Arms-at-sides variation placing greater relative leverage on lateral and medial heads.' },
    ],
    citations: [
      { source: 'PubMed', title: 'Maeo et al. (2022) — Overhead vs Neutral Triceps Extension Hypertrophy', url: 'https://pubmed.ncbi.nlm.nih.gov/35819335/' },
      { source: 'ExRx.net', title: 'Cable Overhead Triceps Extension', url: 'https://exrx.net/WeightExercises/Triceps/CBOverheadTriExtRope' },
    ],
    rigType: 'overhead_triceps_ext',
  },
  {
    id: 'overhead_dumbbell_extension',
    name: 'Overhead Dumbbell Extension',
    muscleGroup: 'Triceps',
    targetRegion: 'Triceps Long Head Emphasis',
    primaryMuscles: ['Triceps Brachii (Long Head Emphasis)'],
    secondaryMuscles: ['Triceps Lateral Head', 'Triceps Medial Head'],
    anatomyMapping: {
      primary: ['triceps_long'],
      secondary: ['triceps_lateral', 'triceps_medial'],
    },
    jointActions: 'Elbow extension with flexed shoulder',
    movementMechanics:
      'Seated or standing overhead elbow extension providing peak mechanical load in the stretched position.',
    difficulty: 'Beginner',
    equipmentRequired: ['dumbbells', 'adjustable_bench'],
    defaultSets: 3,
    repRange: '10–12',
    restSeconds: 75,
    estimatedSetDurationSec: 40,
    anatomicalFacts:
      'Overhead positioning places the long head near its optimal stretched length-tension range.',
    researchNotes:
      'Seated bench support helps prevent lumbar hyperextension compared to standing.',
    coachingCues: ['Keep elbows pointed forward/upward rather than flaring straight out.', 'Lower smoothly behind head.'],
    startingPosition: ['Sit upright on a short-back bench, hold one dumbbell vertically by the top plates with both palms.'],
    execution: ['Lower dumbbell behind head by bending only at the elbows.', 'Extend arms overhead cleanly without snapping joints.'],
    breathing: 'Inhale lowering behind head; exhale pressing upward.',
    commonMistakes: ['Flaring elbows wide or ducking chin forward into chest.'],
    safetyConsiderations: ['Ensure hands grip securely beneath the top dumbbell plate; use lighter dual dumbbells if shoulders feel tight.'],
    alternatives: [
      { exerciseId: 'overhead_cable_triceps_extension', keyDifference: 'Constant cable tension even at full elbow extension.' },
      { exerciseId: 'incline_dumbbell_triceps_extension', keyDifference: 'Dual-dumbbell incline setup avoiding overhead shoulder impingement.' },
      { exerciseId: 'cable_triceps_pushdown', keyDifference: 'Downward cable extension if overhead position irritates shoulders.' },
    ],
    citations: [
      { source: 'ExRx.net', title: 'Dumbbell Overhead Triceps Extension', url: 'https://exrx.net/WeightExercises/Triceps/DBOneArmTriExt' },
    ],
    rigType: 'overhead_triceps_ext',
  },
  {
    id: 'incline_dumbbell_triceps_extension',
    name: 'Incline Dumbbell Triceps Extension',
    muscleGroup: 'Chest' === 'Chest' ? 'Triceps' : 'Triceps',
    targetRegion: 'Triceps Long Head Emphasis',
    primaryMuscles: ['Triceps Brachii (Long Head Emphasis)'],
    secondaryMuscles: ['Triceps Lateral Head', 'Triceps Medial Head'],
    anatomyMapping: {
      primary: ['triceps_long'],
      secondary: ['triceps_lateral', 'triceps_medial'],
    },
    jointActions: 'Elbow extension from ~120° shoulder angle',
    movementMechanics:
      'Using a 45°–60° incline bench stretches the triceps long head while offering comfortable shoulder angle and full spinal support.',
    difficulty: 'Beginner',
    equipmentRequired: ['dumbbells', 'incline_bench'],
    defaultSets: 3,
    repRange: '10–12',
    restSeconds: 75,
    estimatedSetDurationSec: 40,
    anatomicalFacts:
      'Dual dumbbells allow independent arm paths, accommodating subtle left/right elbow differences.',
    researchNotes:
      'Great compromise between overhead stretch and elbow comfort.',
    coachingCues: ['Angle upper arms slightly behind vertical so tension remains even near lockout.'],
    startingPosition: ['Lie on a 45° incline bench holding two dumbbells with neutral palms facing each other.'],
    execution: ['Hinge elbows to lower dumbbells alongside ears/temples.', 'Extend elbows smoothly back up along the slight rearward angle.'],
    breathing: 'Inhale lowering; exhale extending.',
    commonMistakes: ['Moving upper arms up and down like a pullover instead of isolating elbow hinge.'],
    safetyConsiderations: ['Control the lowering speed so dumbbells stay clear of your head.'],
    alternatives: [
      { exerciseId: 'overhead_cable_triceps_extension', keyDifference: 'Cable tension removes gravity dead zone at lockout.' },
      { exerciseId: 'overhead_dumbbell_extension', keyDifference: 'Upright single-dumbbell stretch variant.' },
      { exerciseId: 'cable_triceps_pushdown', keyDifference: 'Standing lateral/medial-head biased pushdown.' },
    ],
    citations: [
      { source: 'ExRx.net', title: 'Dumbbell Incline Triceps Extension', url: 'https://exrx.net/WeightExercises/Triceps/DBInclineTriExt' },
    ],
    rigType: 'overhead_triceps_ext',
  },
  {
    id: 'cable_triceps_pushdown',
    name: 'Cable Triceps Pushdown',
    muscleGroup: 'Triceps',
    targetRegion: 'Lateral & Medial Head Emphasis',
    primaryMuscles: ['Triceps Brachii (Lateral & Medial Heads)'],
    secondaryMuscles: ['Triceps Long Head'],
    anatomyMapping: {
      primary: ['triceps_lateral', 'triceps_medial'],
      secondary: ['triceps_long'],
    },
    jointActions: 'Elbow extension with upper arm at side',
    movementMechanics:
      'With upper arms pinned near the sides, the long head stays shorter while lateral and medial heads generate forceful elbow extension with minimal elbow joint strain.',
    difficulty: 'Beginner',
    equipmentRequired: ['cable_machine'],
    defaultSets: 3,
    repRange: '10–14',
    restSeconds: 75,
    estimatedSetDurationSec: 38,
    anatomicalFacts:
      'All three heads work together; neutral-arm pushdowns complement overhead extensions for balanced triceps development.',
    researchNotes:
      'Rope or V-bar handles allow natural wrist alignment compared to stiff straight bars for many lifters.',
    coachingCues: [
      'Pin elbows softly beside your ribs without pinning them unnaturally tight.',
      'Flex forearms all the way up until bicep meets forearm before pressing down.',
    ],
    startingPosition: [
      'Attach rope or V-bar to high pulley, hinge slightly at hips (~10°), elbows at sides.',
    ],
    execution: [
      'Press handle down to full elbow extension, gently spreading rope ends apart at the bottom.',
      'Allow forearms to rise smoothly back past 90° elbow flexion without elbows drifting forward.',
    ],
    breathing: 'Exhale pressing down; inhale returning upward.',
    commonMistakes: ['Leaning body weight over the rope to turn it into a chest press.', 'Cutting the upper range of motion in half.'],
    safetyConsiderations: ['Keep shoulders depressed rather than rolling forward at the bottom.'],
    alternatives: [
      { exerciseId: 'straight_bar_pushdown', keyDifference: 'Pronated rigid bar allows slightly heavier loading.' },
      { exerciseId: 'reverse_grip_cable_pushdown', keyDifference: 'Supinated grip alters forearm mechanics and biases medial/lateral control.' },
      { exerciseId: 'close_grip_push_up', keyDifference: 'Bodyweight closed-chain triceps press with no cable machine needed.' },
    ],
    citations: [
      { source: 'ExRx.net', title: 'Cable Pushdown', url: 'https://exrx.net/WeightExercises/Triceps/CBPushdown' },
    ],
    rigType: 'cable_pushdown',
  },
  {
    id: 'straight_bar_pushdown',
    name: 'Straight-Bar Pushdown',
    muscleGroup: 'Triceps',
    targetRegion: 'Lateral Head Emphasis',
    primaryMuscles: ['Triceps Brachii (Lateral Head Emphasis)'],
    secondaryMuscles: ['Triceps Medial Head', 'Triceps Long Head'],
    anatomyMapping: {
      primary: ['triceps_lateral'],
      secondary: ['triceps_medial', 'triceps_long'],
    },
    jointActions: 'Elbow extension (pronated grip)',
    movementMechanics:
      'Rigid straight or cambered attachment eliminates wrist wobble and enables steady progressive overload.',
    difficulty: 'Beginner',
    equipmentRequired: ['cable_machine'],
    defaultSets: 3,
    repRange: '10–12',
    restSeconds: 75,
    estimatedSetDurationSec: 38,
    anatomicalFacts:
      'Pronated forearm grip stabilizes the radioulnar joint while extending the elbow.',
    researchNotes:
      'Pairs naturally with overhead long-head work for complete 3-head stimulation.',
    coachingCues: ['Keep wrists neutral and straight—do not bend them backward.', 'Lock elbows cleanly for a brief pause.'],
    startingPosition: ['Grip high-pulley straight bar overhand at shoulder width, elbows by ribs.'],
    execution: ['Extend elbows smoothly until arms are straight at thighs.', 'Return past 90° flexion under control.'],
    breathing: 'Exhale down; inhale up.',
    commonMistakes: ['Using momentum with torso sway.', 'Flaring elbows wide out to the sides.'],
    safetyConsiderations: ['Switch to an angled EZ-bar or rope if straight bar causes wrist discomfort.'],
    alternatives: [
      { exerciseId: 'cable_triceps_pushdown', keyDifference: 'Rope attachment allows slight outward wrist sweep at lockout.' },
      { exerciseId: 'reverse_grip_cable_pushdown', keyDifference: 'Underhand grip shifts wrist alignment and encourages strict form.' },
      { exerciseId: 'close_grip_push_up', keyDifference: 'Zero-equipment bodyweight compound triceps alternative.' },
    ],
    citations: [
      { source: 'ExRx.net', title: 'Cable Bar Pushdown', url: 'https://exrx.net/WeightExercises/Triceps/CBPushdown' },
    ],
    rigType: 'cable_pushdown',
  },
  {
    id: 'reverse_grip_cable_pushdown',
    name: 'Reverse-Grip Cable Pushdown',
    muscleGroup: 'Triceps',
    targetRegion: 'Medial & Lateral Head Emphasis',
    primaryMuscles: ['Triceps Brachii (Medial & Lateral Heads)'],
    secondaryMuscles: ['Triceps Long Head', 'Forearm Flexors'],
    anatomyMapping: {
      primary: ['triceps_medial', 'triceps_lateral'],
      secondary: ['triceps_long', 'forearm_flexors'],
    },
    jointActions: 'Elbow extension (supinated grip)',
    movementMechanics:
      'Supinated grip discourages torso leaning and enforces strict elbow-hinge tracking close to the body, highlighting controlled medial-head engagement.',
    difficulty: 'Intermediate',
    equipmentRequired: ['cable_machine'],
    defaultSets: 3,
    repRange: '12–15',
    restSeconds: 60,
    estimatedSetDurationSec: 38,
    anatomicalFacts:
      'Forearm supination does not anatomically isolate the medial head (since triceps insert on the ulna, not the radius), but it modifies grip torque and encourages strict lighter-load control.',
    researchNotes:
      'Useful variation on Saturday arm sessions to avoid repeating Monday’s exact pushdown angle.',
    coachingCues: ['Use a moderate weight where you can keep palms fully open/supinated without wrist strain.'],
    startingPosition: ['Hold a straight or EZ-bar underhand (palms up) attached to a high pulley, elbows tucked at sides.'],
    execution: ['Extend forearms downward smoothly until elbows straighten.', 'Raise slowly under control up to chest level.'],
    breathing: 'Exhale downward; inhale upward.',
    commonMistakes: ['Loading too heavy so fingers peel off the bar.'],
    safetyConsiderations: ['Keep wrists flat; use an angled EZ attachment if straight supination feels tight.'],
    alternatives: [
      { exerciseId: 'cable_triceps_pushdown', keyDifference: 'Neutral rope grip handles heavier loads comfortably.' },
      { exerciseId: 'straight_bar_pushdown', keyDifference: 'Overhand grip allows greater absolute force output.' },
      { exerciseId: 'close_grip_push_up', keyDifference: 'Bodyweight pressing alternative targeting all three triceps heads.' },
    ],
    citations: [
      { source: 'ExRx.net', title: 'Cable Reverse Pushdown', url: 'https://exrx.net/WeightExercises/Triceps/CBReversePushdown' },
    ],
    rigType: 'cable_pushdown',
  },
  {
    id: 'close_grip_push_up',
    name: 'Close-Grip Push-up',
    muscleGroup: 'Triceps',
    targetRegion: 'Medial & Lateral Triceps + Inner Chest',
    primaryMuscles: ['Triceps Brachii'],
    secondaryMuscles: ['Sternocostal Pectoralis Major', 'Anterior Deltoid', 'Core'],
    anatomyMapping: {
      primary: ['triceps_medial', 'triceps_lateral'],
      secondary: ['triceps_long', 'mid_lower_chest', 'anterior_delt'],
    },
    jointActions: 'Elbow extension; shoulder flexion/horizontal adduction',
    movementMechanics:
      'Narrowing hand placement inside shoulder width increases elbow flexion moment arm, shifting emphasis onto the triceps.',
    difficulty: 'Beginner',
    equipmentRequired: ['bodyweight'],
    defaultSets: 3,
    repRange: '10–16',
    restSeconds: 75,
    estimatedSetDurationSec: 40,
    anatomicalFacts:
      'Closed-chain loading recruits triceps brachii synergistically with anterior deltoids and pectorals.',
    researchNotes:
      'EMG analyses consistently show high triceps brachii activation in narrow-stance push-ups (Cogley et al., 2005).',
    coachingCues: ['Keep hands just inside shoulder width (rather than extreme diamond if wrists hurt) and track elbows back along ribs.'],
    startingPosition: ['Plank position with hands slightly narrower than shoulder width, core and glutes braced.'],
    execution: ['Lower torso smoothly with elbows brushing close to ribs.', 'Drive through palms to full elbow extension.'],
    breathing: 'Inhale down; exhale pushing up.',
    commonMistakes: ['Flaring elbows out wide or dropping hips toward the floor.'],
    safetyConsiderations: ['Slightly turn fingers outward (10°–15°) to reduce wrist compression.'],
    alternatives: [
      { exerciseId: 'cable_triceps_pushdown', keyDifference: 'Isolates elbow extension without chest or core fatigue.' },
      { exerciseId: 'forward_leaning_chest_dips', keyDifference: 'Higher bodyweight vertical load for compound pushing.' },
      { exerciseId: 'overhead_dumbbell_extension', keyDifference: 'Emphasizes the stretched long head.' },
    ],
    citations: [
      { source: 'PubMed', title: 'Cogley et al. (2005) — Hand Position Effects in Push-Up EMG', url: 'https://pubmed.ncbi.nlm.nih.gov/16095413/' },
    ],
    rigType: 'push_ups',
  },
];
