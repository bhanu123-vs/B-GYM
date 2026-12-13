import { AnatomyRegionKey, MuscleGroupId } from '../types';

export interface AnatomyRegionInfo {
  key: AnatomyRegionKey;
  name: string;
  latinName: string;
  muscleGroup: MuscleGroupId;
  origin: string;
  insertion: string;
  jointActions: string;
  clinicalNote: string;
}

export const ANATOMY_REGIONS: Record<AnatomyRegionKey, AnatomyRegionInfo> = {
  upper_chest: {
    key: 'upper_chest',
    name: 'Clavicular Pectoralis Major (Upper Chest)',
    latinName: 'Pectoralis major — pars clavicularis',
    muscleGroup: 'Chest',
    origin: 'Medial half of the anterior surface of the clavicle',
    insertion: 'Lateral lip of the intertubercular sulcus of the humerus',
    jointActions: 'Shoulder flexion (raising arm forward), horizontal adduction, internal rotation',
    clinicalNote:
      'Shares the common pectoralis major tendon; inclined pressing angles (15°–35°) shift mechanical leverage toward clavicular fibers without completely isolating them.',
  },
  mid_lower_chest: {
    key: 'mid_lower_chest',
    name: 'Sternocostal Pectoralis Major (Mid & Lower Chest)',
    latinName: 'Pectoralis major — pars sternocostalis et abdominalis',
    muscleGroup: 'Chest',
    origin: 'Anterior sternum, costal cartilages 1–6, and external oblique aponeurosis',
    insertion: 'Lateral lip of the intertubercular sulcus of the humerus',
    jointActions: 'Horizontal adduction, shoulder adduction, shoulder extension from flexed overhead positions',
    clinicalNote:
      'Makes up the largest portion of chest musculature; flat pressing emphasizes horizontal adduction while slight decline/dip angles bias inferior fibers.',
  },
  anterior_delt: {
    key: 'anterior_delt',
    name: 'Anterior Deltoid (Front Delt)',
    latinName: 'Musculus deltoideus — pars clavicularis',
    muscleGroup: 'Shoulders',
    origin: 'Lateral third of the clavicle',
    insertion: 'Deltoid tuberosity of the humerus',
    jointActions: 'Shoulder flexion, internal rotation, assists horizontal adduction',
    clinicalNote:
      'Heavily recruited during all chest pressing movements; direct front-delt volume should be balanced to avoid shoulder-joint overuse.',
  },
  lateral_delt: {
    key: 'lateral_delt',
    name: 'Lateral Deltoid (Side Delt)',
    latinName: 'Musculus deltoideus — pars acromialis',
    muscleGroup: 'Shoulders',
    origin: 'Lateral margin and superior surface of the acromion of the scapula',
    insertion: 'Deltoid tuberosity of the humerus',
    jointActions: 'Shoulder abduction (especially 15°–90°)',
    clinicalNote:
      'Multipennate fiber architecture gives high force production over a short excursion; responds well to controlled lateral abduction in the scapular plane.',
  },
  posterior_delt: {
    key: 'posterior_delt',
    name: 'Posterior Deltoid (Rear Delt)',
    latinName: 'Musculus deltoideus — pars spinalis',
    muscleGroup: 'Shoulders',
    origin: 'Inferior lip of the spine of the scapula',
    insertion: 'Deltoid tuberosity of the humerus',
    jointActions: 'Horizontal abduction, shoulder extension, external rotation',
    clinicalNote:
      'Frequently under-developed relative to anterior deltoids; vital for glenohumeral balance and scapular posture.',
  },
  biceps_short: {
    key: 'biceps_short',
    name: 'Biceps Brachii — Short Head',
    latinName: 'Caput breve musculi bicipitis brachii',
    muscleGroup: 'Biceps',
    origin: 'Apex of the coracoid process of the scapula',
    insertion: 'Radial tuberosity and bicipital aponeurosis',
    jointActions: 'Elbow flexion, forearm supination, weak shoulder flexion',
    clinicalNote:
      'Both biceps heads flex and supinate together; placing the humerus slightly anterior to the torso (e.g., preacher bench) alters length-tension emphasis.',
  },
  biceps_long: {
    key: 'biceps_long',
    name: 'Biceps Brachii — Long Head',
    latinName: 'Caput longum musculi bicipitis brachii',
    muscleGroup: 'Biceps',
    origin: 'Supraglenoid tubercle of the scapula',
    insertion: 'Radial tuberosity and bicipital aponeurosis',
    jointActions: 'Elbow flexion, forearm supination, humeral head stabilization',
    clinicalNote:
      'Crosses the shoulder joint; extending the shoulder behind the torso (incline curl, Bayesian cable curl) places the long head under greater stretch.',
  },
  brachialis: {
    key: 'brachialis',
    name: 'Brachialis',
    latinName: 'Musculus brachialis',
    muscleGroup: 'Biceps',
    origin: 'Distal half of the anterior surface of the humerus',
    insertion: 'Coronoid process and tuberosity of the ulna',
    jointActions: 'Pure elbow flexion regardless of forearm rotation',
    clinicalNote:
      'Lies deep to the biceps brachii and inserts on the ulna rather than the radius, making it a pure elbow flexor equally active in pronated or neutral grips.',
  },
  triceps_long: {
    key: 'triceps_long',
    name: 'Triceps Brachii — Long Head',
    latinName: 'Caput longum musculi tricipitis brachii',
    muscleGroup: 'Triceps',
    origin: 'Infraglenoid tubercle of the scapula',
    insertion: 'Olecranon process of the ulna',
    jointActions: 'Elbow extension, shoulder extension and adduction',
    clinicalNote:
      'The only biarticular triceps head (crosses the shoulder). Overhead arm positions lengthen the long head, increasing stretch-mediated tension.',
  },
  triceps_lateral: {
    key: 'triceps_lateral',
    name: 'Triceps Brachii — Lateral Head',
    latinName: 'Caput laterale musculi tricipitis brachii',
    muscleGroup: 'Triceps',
    origin: 'Posterior humerus superior to the radial groove',
    insertion: 'Olecranon process of the ulna',
    jointActions: 'Elbow extension',
    clinicalNote:
      'Forms the outer horseshoe contour of the upper arm; strongly recruited against resistance with arms at the sides (pushdowns and presses).',
  },
  triceps_medial: {
    key: 'triceps_medial',
    name: 'Triceps Brachii — Medial Head',
    latinName: 'Caput mediale musculi tricipitis brachii',
    muscleGroup: 'Triceps',
    origin: 'Posterior humerus inferior to the radial groove',
    insertion: 'Olecranon process of the ulna',
    jointActions: 'Elbow extension across all elbow angles',
    clinicalNote:
      'Active during all elbow extension loads from low to maximal intensity; sits deep and distally near the elbow joint.',
  },
  forearm_flexors: {
    key: 'forearm_flexors',
    name: 'Wrist Flexors & Grip Musculature',
    latinName: 'Flexor carpi radialis / ulnaris & flexor digitorum',
    muscleGroup: 'Forearms',
    origin: 'Medial epicondyle of the humerus and anterior ulna/radius',
    insertion: 'Carpals, metacarpals, and phalanges',
    jointActions: 'Wrist flexion, finger flexion (grip)',
    clinicalNote:
      'Stabilize the wrist during heavy pulling and pressing; trained directly via wrist curls and isometric carries.',
  },
  forearm_extensors: {
    key: 'forearm_extensors',
    name: 'Brachioradialis & Wrist Extensors',
    latinName: 'Brachioradialis & extensor carpi group',
    muscleGroup: 'Forearms',
    origin: 'Lateral supracondylar ridge and lateral epicondyle of humerus',
    insertion: 'Styloid process of radius and dorsal metacarpals',
    jointActions: 'Elbow flexion (neutral grip), wrist extension',
    clinicalNote:
      'Brachioradialis contributes substantial forearm thickness and peaks mechanically in neutral (hammer) or pronated elbow flexion.',
  },
  lats: {
    key: 'lats',
    name: 'Latissimus Dorsi',
    latinName: 'Musculus latissimus dorsi',
    muscleGroup: 'Back',
    origin: 'Thoracolumbar fascia, spinous processes T7–L5, iliac crest, lower ribs',
    insertion: 'Floor of the intertubercular groove of the humerus',
    jointActions: 'Shoulder adduction, shoulder extension, internal rotation',
    clinicalNote:
      'Vertical pulling (pulldowns, pull-ups) emphasizes shoulder adduction/extension for back width, while sagittal-plane rows bias shoulder extension.',
  },
  rhomboids_mid_back: {
    key: 'rhomboids_mid_back',
    name: 'Rhomboids & Middle Trapezius',
    latinName: 'Rhomboideus major/minor & trapezius pars transversa',
    muscleGroup: 'Back',
    origin: 'Spinous processes C7–T5 (rhomboids) and T1–T5 (mid traps)',
    insertion: 'Medial border and acromion/spine of the scapula',
    jointActions: 'Scapular retraction, downward rotation (rhomboids), scapular stabilization',
    clinicalNote:
      'Horizontal pulling with controlled scapular protraction and full retraction builds mid-back thickness and postural stability.',
  },
  upper_traps: {
    key: 'upper_traps',
    name: 'Upper Trapezius & Levator Scapulae',
    latinName: 'Musculus trapezius — pars descendens',
    muscleGroup: 'Back',
    origin: 'External occipital protuberance, nuchal ligament, C7 spinous process',
    insertion: 'Lateral third of the clavicle and acromion',
    jointActions: 'Scapular elevation and upward rotation',
    clinicalNote:
      'Works synergistically with the serratus anterior to upwardly rotate the scapula during overhead lifts and carries.',
  },
  erector_spinae: {
    key: 'erector_spinae',
    name: 'Erector Spinae (Lower Back)',
    latinName: 'Iliocostalis, longissimus & spinalis',
    muscleGroup: 'Back',
    origin: 'Sacrum, iliac crest, and lumbar/thoracic spinous processes',
    insertion: 'Ribs, thoracic/cervical vertebrae, and mastoid process',
    jointActions: 'Spinal extension and isometric anti-flexion under load',
    clinicalNote:
      'Acts primarily as a rigid spinal stabilizer during squats, rows, and hip hinges; dynamic extension should remain controlled.',
  },
  rectus_abdominis: {
    key: 'rectus_abdominis',
    name: 'Rectus Abdominis & Transverse Abdominis',
    latinName: 'Musculus rectus abdominis',
    muscleGroup: 'Abs/Core',
    origin: 'Pubic symphysis and pubic crest',
    insertion: 'Xiphoid process and costal cartilages of ribs 5–7',
    jointActions: 'Spinal flexion, posterior pelvic tilt, intra-abdominal bracing',
    clinicalNote:
      'Strength and hypertrophy respond to progressive spinal flexion and bracing; abdominal definition depends on body composition, nutrition, and genetics.',
  },
  obliques: {
    key: 'obliques',
    name: 'External & Internal Obliques',
    latinName: 'Obliquus externus et internus abdominis',
    muscleGroup: 'Abs/Core',
    origin: 'Lower 8 ribs (external) and thoracolumbar fascia/iliac crest (internal)',
    insertion: 'Linea alba, iliac crest, and lower ribs',
    jointActions: 'Lateral spinal flexion, trunk rotation, anti-rotation stability',
    clinicalNote:
      'Critical for resisting unwanted spinal rotation or lateral collapse during unilateral carries, squats, and presses.',
  },
  glutes: {
    key: 'glutes',
    name: 'Gluteus Maximus & Medius',
    latinName: 'Musculus gluteus maximus et medius',
    muscleGroup: 'Glutes',
    origin: 'Posterior ilium, sacrum, coccyx, and thoracolumbar fascia',
    insertion: 'Gluteal tuberosity of femur and iliotibial tract / greater trochanter',
    jointActions: 'Hip extension, hip external rotation, pelvic abduction stabilization',
    clinicalNote:
      'Strongest hip extensor in the human body; squats/RDLs load glutes deeply stretched while hip thrusts maximize torque near full hip extension.',
  },
  quadriceps: {
    key: 'quadriceps',
    name: 'Quadriceps Femoris',
    latinName: 'Rectus femoris, vastus lateralis, medialis & intermedius',
    muscleGroup: 'Quadriceps',
    origin: 'AIIS (rectus femoris) and proximal/anterior femur (vasti)',
    insertion: 'Tibial tuberosity via patellar tendon',
    jointActions: 'Knee extension; rectus femoris also assists hip flexion',
    clinicalNote:
      'Vasti muscles respond robustly to deep knee flexion under load (squats, leg press), whereas rectus femoris receives distinct tension in seated leg extensions.',
  },
  hamstrings: {
    key: 'hamstrings',
    name: 'Hamstrings Group',
    latinName: 'Biceps femoris, semitendinosus & semimembranosus',
    muscleGroup: 'Hamstrings',
    origin: 'Ischial tuberosity (plus linea aspera for biceps femoris short head)',
    insertion: 'Head of fibula and proximal medial tibia',
    jointActions: 'Hip extension and knee flexion',
    clinicalNote:
      'Biarticular design means combining a hip-hinge movement (RDL) with a knee-flexion movement (leg curl) provides complete regional development.',
  },
  calves: {
    key: 'calves',
    name: 'Triceps Surae (Gastrocnemius & Soleus)',
    latinName: 'Gastrocnemius & soleus',
    muscleGroup: 'Calves',
    origin: 'Femoral condyles (gastrocnemius) and posterior tibia/fibula (soleus)',
    insertion: 'Calcaneus via Achilles tendon',
    jointActions: 'Ankle plantarflexion; gastrocnemius assists knee flexion',
    clinicalNote:
      'Straight-knee raises recruit both gastrocnemius and soleus; bent-knee seated raises reduce gastrocnemius leverage and emphasize the soleus.',
  },
};
