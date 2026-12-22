import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ShieldAlert,
  Activity,
  Heart,
  Flame,
  User,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Printer,
  Sun,
  Moon,
  Wind,
  Info,
  Sliders,
  TrendingUp,
  Calendar,
  BookOpen,
  Footprints,
  Thermometer,
  Stethoscope,
  Pill,
  Clock,
  Award,
  Search,
  Trash2,
  Plus,
  RefreshCw,
  ChevronRight,
  Lock,
  Target,
  Flag,
  Sparkles,
  ArrowRight,
  Mountain,
  CheckSquare,
  Square,
  Play,
  X,
  RotateCcw,
  Users,
  Copy,
  Check,
  Download,
  Share2
} from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ReferenceArea,
  Legend
} from 'recharts';
import TreadmillRampPreview from './components/TreadmillRampPreview';
import GuidedWalkModal from './components/GuidedWalkModal';
import Vo2Gauge from './components/Vo2Gauge';
import ProtocolComparator from './components/ProtocolComparator';
import WorkoutAnalytics from './components/WorkoutAnalytics';
import CommandPalette from './components/CommandPalette';
import { FeedScreen, RecordScreen, ChallengesScreen, ProfileScreen } from './social/SocialScreens';
import inclineHeroImg from './assets/incline-hero.jpg';
import bodyAnatomyImg from './assets/body-anatomy.jpg';
import { onAuthStateChanged } from 'firebase/auth';
import {
  doc,
  setDoc,
  deleteDoc,
  collection,
  query,
  where,
  getDocs,
  onSnapshot,
  serverTimestamp,
  writeBatch
} from 'firebase/firestore';
import {
  auth,
  db,
  signInWithGoogle,
  signOutUser,
  deleteCurrentAccount,
  handleFirestoreError,
  OperationType
} from './firebase';
import { AuthHeaderButton, AuthNoticeBanner } from './components/AuthControls';
import {
  CLIMB_LANDMARKS,
  DEMO_PERSONAS,
  SESSION_PHASES_TIMELINE,
  MYOKINE_MEDIATORS
} from './data/clinicalExtras';

// ============================================================================
// CLINICAL DATA CONSTANTS (ACSM, FRIEND Registry 2022, ACOG, AHA/ACC, IWGDF)
// ============================================================================

const FRIEND_MEDIANS = [
  { minAge: 20, maxAge: 29, label: '20–29', male: 46.5, female: 36.6 },
  { minAge: 30, maxAge: 39, label: '30–39', male: 39.7, female: 28.3 },
  { minAge: 40, maxAge: 49, label: '40–49', male: 35.3, female: 25.7 },
  { minAge: 50, maxAge: 59, label: '50–59', male: 29.2, female: 22.9 },
  { minAge: 60, maxAge: 69, label: '60–69', male: 24.6, female: 19.6 },
  { minAge: 70, maxAge: 79, label: '70–79', male: 20.6, female: 17.2 },
  { minAge: 80, maxAge: 89, label: '80–89', male: 17.6, female: 15.4 }
];

const FITNESS_TIERS = [
  { id: 'tier1', label: 'Tier 1: Very Low / Deconditioned', vo2: 17.5, range: '<20 mL/kg/min', desc: 'Inactive, recovering, or brisk flat walking feels hard' },
  { id: 'tier2', label: 'Tier 2: Low / Beginner', vo2: 24.0, range: '20–27 mL/kg/min', desc: 'Minimal recent cardio; building baseline stamina' },
  { id: 'tier3', label: 'Tier 3: Fair / Lightly Active', vo2: 31.5, range: '28–35 mL/kg/min', desc: 'Walks occasionally; comfortable on gentle hills' },
  { id: 'tier4', label: 'Tier 4: Average / Moderately Fit', vo2: 39.5, range: '36–43 mL/kg/min', desc: 'Regular 2–3x/wk aerobic exercise' },
  { id: 'tier5', label: 'Tier 5: Good / Regularly Trained', vo2: 48.0, range: '44–52 mL/kg/min', desc: 'Consistent runner, hiker, or cyclist' },
  { id: 'tier6', label: 'Tier 6: Superior / Endurance Athlete', vo2: 57.5, range: '≥53 mL/kg/min', desc: 'High-volume endurance or trail athlete' }
];

const RED_FLAG_SYMPTOMS = [
  { id: 'chest_pain', label: 'Chest, neck, jaw, or arm pain/discomfort (rest or exertion)' },
  { id: 'dyspnea', label: 'Unusual shortness of breath at rest or mild effort' },
  { id: 'dizziness', label: 'Dizziness, lightheadedness, or fainting (syncope)' },
  { id: 'edema', label: 'Ankle swelling (edema) or orthopnea' },
  { id: 'palpitations', label: 'Palpitations or unusually rapid/irregular heartbeat' },
  { id: 'claudication', label: 'Intermittent calf cramping/pain while walking (claudication)' },
  { id: 'fatigue', label: 'Unusual fatigue with routine daily activities' }
];

const MEDICATIONS = [
  {
    id: 'beta_blockers',
    name: 'Beta-Blockers',
    examples: 'metoprolol, atenolol, propranolol, bisoprolol',
    cap: null,
    severity: 'warning',
    alert: 'Blunts heart rate response. Age-predicted HR zones are disabled — use Borg RPE (11–14 moderate / 15 vigorous) and the Talk Test. Ensure active fan cooling.'
  },
  {
    id: 'fluoroquinolones',
    name: 'Fluoroquinolone Antibiotics ± Oral Steroids',
    examples: 'ciprofloxacin, levofloxacin, ofloxacin',
    cap: 0,
    hardLock: true,
    severity: 'critical',
    alert: 'HARD LOCK (0% FLAT ONLY): High risk of Achilles tendon rupture (OR 3.95–4.30 overall; OR 6.4 ages 60–79; OR 20.4 age ≥80). Do NOT perform incline walking during or shortly after therapy.'
  },
  {
    id: 'insulin_su',
    name: 'Insulin / Sulfonylureas',
    examples: 'glargine, lispro, glipizide, glimepiride',
    cap: null,
    severity: 'warning',
    alert: 'Check blood glucose pre- and post-walk. Carry 15–20g fast-acting carbs. For Type 1 Diabetes, test ketones if BG ≥250 mg/dL before starting.'
  },
  {
    id: 'sglt2',
    name: 'SGLT2 Inhibitors',
    examples: 'empagliflozin, dapagliflozin, canagliflozin',
    cap: null,
    severity: 'warning',
    alert: 'Euglycemic DKA risk: Avoid fasted, very low-carb, or dehydrated steep incline sessions. Maintain steady hydration.'
  },
  {
    id: 'diuretics_vasodilators',
    name: 'Diuretics / Vasodilators / Nitrates',
    examples: 'furosemide, HCTZ, amlodipine, nitroglycerin',
    cap: null,
    severity: 'warning',
    alert: 'Elevated risk of post-exercise hypotension/syncope. Mandatory electrolyte hydration and extended 5–10 min flat (0%) active cool-down.'
  },
  {
    id: 'statins',
    name: 'Statins',
    examples: 'atorvastatin, rosuvastatin, simvastatin',
    cap: null,
    severity: 'info',
    alert: 'Ramp incline gradually (+1–2% every 1–2 wks). Distinguish normal calf/glute soreness from symmetric proximal muscle weakness or dark urine.'
  },
  {
    id: 'nsaids',
    name: 'Pre-Workout NSAIDs',
    examples: 'ibuprofen, naproxen, diclofenac, aspirin',
    cap: null,
    severity: 'warning',
    alert: 'Avoid prophylactic pre-walk NSAIDs: worsens exercise-induced gut permeability (Ex-GIS), blocks renal prostaglandins, and blunts tendon collagen synthesis.'
  }
];

const HEALTH_CONDITIONS = [
  { id: 'healthy', name: 'Healthy / No Known Conditions', cap: 25, target: 'Fitness-based', speedNote: '3.0–5.4 km/h', benefit: 'Full progressive range available based on VO2max and readiness.', risk: 'Respect tendon remodeling (36–72h) and indoor fan cooling.' },
  { id: 'knee_oa', name: 'Medial Knee Osteoarthritis (KL II–III)', cap: 14, target: '5%–14% slow', speedNote: '2.8–4.0 km/h', benefit: 'Cuts medial knee abduction torque (−32% to −43%) and early-stance load (−23% to −35%).', risk: 'Avoid fast uphill speeds or downhill walking.' },
  { id: 'pfps', name: 'Patellofemoral / Anterior Knee Pain', cap: 8, target: '0%–6% (max 8%)', speedNote: '3.0–4.0 km/h', benefit: 'Slight forward trunk lean moderates external knee flexion moment.', risk: 'Steep grades deepen knee flexion and raise patellar tendon load (+0.37 BW at +8°).' },
  { id: 'obesity', name: 'Obesity (BMI ≥30)', cap: 10.5, target: '5%–10.5% slow', speedNote: '2.5–3.2 km/h', benefit: 'Slow uphill walking cuts tibiofemoral peak force by 23%–35% vs fast level walking.', risk: 'Keep speed slow; monitor indoor heat load and skin friction.' },
  { id: 'acl_rehab', name: 'ACL Reconstruction Rehab (Cleared)', cap: 12, target: '5%–12%', speedNote: '3.0–4.2 km/h', benefit: 'Flexed-knee uphill gait improves hamstring leverage to restrain anterior tibial shift.', risk: 'Requires PT clearance and hands-free gait symmetry.' },
  { id: 'acl_unstable', name: 'Unstable ACL-Deficient Knee', cap: 4, target: '0%–4%', speedNote: '2.5–3.5 km/h', benefit: 'Gentle controlled loading without pivot shear.', risk: 'Steep slopes unmask dynamic knee instability.' },
  { id: 'achilles_mid', name: 'Midportion Achilles Tendinopathy', cap: 8, target: '0%–3% reactive → 3%–8% rehab', speedNote: '2.8–3.8 km/h', benefit: 'Controlled strain (4.5%–6.5%) stimulates tendon remodeling.', risk: 'Monitor next-morning stiffness; space sessions ≥48h.' },
  { id: 'achilles_ins', name: 'Insertional Achilles Tendinopathy', cap: 0, hardLock: true, target: '0% FLAT ONLY', speedNote: 'Flat ground only', benefit: 'Avoids painful calcaneal bone compression against the tendon.', risk: 'HARD CAP 0%: Deep ankle dorsiflexion compresses the insertional tendon against the heel.' },
  { id: 'plantar', name: 'Plantar Fasciopathy', cap: 8, target: '0%–3% acute → 4%–8% recovered', speedNote: '2.8–3.8 km/h', benefit: 'Gradual arch strengthening once morning first-step pain resolves.', risk: 'Steep grades intensify windlass stretch on the plantar fascia.' },
  { id: 'hip_fai', name: 'Hip FAI / Hip Osteoarthritis', cap: 5, target: '0%–5%', speedNote: '2.8–3.8 km/h', benefit: 'Maintains gentle hip mobility below impingement angle.', risk: 'Steep inclines more than double hip flexion (18°→42°+), triggering groin pinch.' },
  { id: 'stenosis', name: 'Lumbar Spinal Stenosis', cap: 10, target: '5%–10% unloaded', speedNote: '2.5–3.8 km/h', benefit: 'Mild forward trunk lean opens lumbar spinal canal space and eases neurogenic symptoms.', risk: 'Never wear a backpack; keep posture controlled.' },
  { id: 'lbp_disc', name: 'Discogenic LBP / Osteoporosis w/ Vertebral Fx', cap: 3, target: '0%–3% (VF) / 0%–5% (LBP)', speedNote: '2.5–3.5 km/h', benefit: 'Neutral spine walking with gentle core bracing unloads disc compression.', risk: 'Avoid heavy packs and deep trunk flexion; strict neutral spine if vertebral fracture history.' },
  { id: 'htn_cad', name: 'Controlled Hypertension / Stable CAD', cap: 10, target: 'Phase II: 0%–5% / Phase III: 5%–10%', speedNote: '3.0–4.5 km/h', benefit: 'Lowers resting SBP 6–12 mmHg chronically; improves endothelial NO function.', risk: 'Medical clearance required before ≥6 METs; mandatory 5–10 min flat cool-down.' },
  { id: 'hf_nyha', name: 'Stable Heart Failure (NYHA II–III)', cap: 6, target: '0%–2% initial → 3%–6% supervised', speedNote: '2.0–3.2 km/h', benefit: 'Improves peripheral muscle oxygen extraction and functional capacity.', risk: 'Requires cardiology supervision; stop immediately for dyspnea or dizziness.' },
  { id: 'pad', name: 'Peripheral Artery Disease (PAD / Claudication)', cap: 8, target: '0%–8%+ (Intermittent SET)', speedNote: '~3.2 km/h', benefit: 'ACC/AHA Class 1A first-line therapy; significantly extends pain-free walking distance.', risk: 'Use structured walk-to-moderate-claudication and rest intervals.' },
  { id: 'copd', name: 'COPD (Moderate–Severe)', cap: 2, hardLock: true, target: '0%–2% MAX', speedNote: '2.0–3.2 km/h', benefit: 'Preserves safe aerobic conditioning without ventilatory trap.', risk: 'HARD CAP 2%: Grades ≥4% rapidly trigger dynamic hyperinflation and severe dyspnea.' },
  { id: 'asthma', name: 'Asthma / Exercise-Induced Bronchoconstriction', cap: 15, target: '0%–15% w/ 10–15 min warm-up', speedNote: '3.0–4.5 km/h', benefit: 'Gradual warm-up induces refractory period reducing airway spasm.', risk: 'Keep prescribed SABA inhaler on hand; avoid cold dry air.' },
  { id: 'dpn', name: 'Diabetic Neuropathy / Ulcer Risk (IWGDF 1–2)', cap: 5, target: '0%–5% max', speedNote: '2.5–3.5 km/h', benefit: 'Improves glycemic control via AMPK glucose uptake while capping forefoot shear.', risk: 'Requires therapeutic footwear, moisture-wicking socks, and daily foot/skin-temp checks.' },
  { id: 'dfu_active', name: 'Active Diabetic Foot Ulcer', cap: -1, noTreadmill: true, hardLock: true, target: 'NO TREADMILL WALKING', speedNote: 'Offloading required', benefit: 'Strict offloading protects limb salvage (IWGDF 2023).', risk: 'STRICT LOCK: Weight-bearing treadmill walking is contraindicated. Use non-weight-bearing exercise.' },
  { id: 'parkinsons', name: "Parkinson's Disease (H&Y 1–2)", cap: 10, target: '0%–10%', speedNote: '2.5–3.8 km/h', benefit: 'Rhythmic treadmill cueing improves stride length and gait automaticity.', risk: 'Screen for orthostatic hypotension; use safety clip and light supervision.' },
  { id: 'stroke', name: 'Post-Stroke Hemiparesis', cap: 8, target: '0%–8%', speedNote: '2.0–3.5 km/h', benefit: 'Enhances paretic limb hip/knee extensor activation and walking symmetry.', risk: 'Ensure harness/supervision if balance or foot-drop is present.' },
  { id: 'pregnancy', name: 'Pregnancy (Uncomplicated, OB-Cleared)', cap: 8, target: '0%–8% (Talk Test RPE 13–14)', speedNote: '2.8–4.0 km/h', benefit: 'Meets ACOG 150 min/wk guidance; lowers gestational diabetes & preeclampsia risk.', risk: 'Avoid overheating & fall risk. Stop immediately for bleeding, fluid leak, contractions, or dizziness.' },
  { id: 'postpartum', name: 'Postpartum (0–12+ Weeks)', cap: 5, target: '0% (wks 0–4) → 2–5% (wks 4–8) → 6–12% (8–12+)', speedNote: '2.5–3.8 km/h', benefit: 'Low-impact pelvic-floor friendly return to cardio.', risk: 'Only advance above 5% after week 8 if zero urinary leakage or pelvic heaviness.' },
  { id: 'ckd', name: 'Chronic Kidney Disease (Non-Dialysis)', cap: 6, target: '0%–6% (<60% VO2max)', speedNote: '2.5–3.8 km/h', benefit: 'Moderate bouts >30 min improve eGFR (+2.62 mL/min/1.73m²) and creatinine.', risk: 'Avoid vigorous heat-dehydrated climbs (>60% VO2max) that acutely cut renal perfusion.' }
];

const BODY_PARTS = [
  {
    id: 'brain',
    name: 'Brain, Eyes & Vestibular',
    shortName: 'Brain',
    labelSide: 'left',
    cx: 150, cy: 52, labelY: 52,
    getStatus: (g) => (g >= 15 ? 'amber' : 'amber'),
    mechanics: (g) => g === 0 ? 'Neutral gaze and baseline optic flow.' : `Central Command accelerates HR/ventilation early. Head pitch adjusts (~83.7° at steep grades) to reconcile optic flow with the ${Math.atan(g/100)*180/Math.PI | 0}° tilt.`,
    benefit: 'Boosts Brain-Derived Neurotrophic Factor (BDNF) and myokine signaling, sharpening focus, mood, and neuroplasticity.',
    risk: 'Looking down at a phone/belt loads the cervical spine; stopping abruptly can cause transient post-walk sway or dizziness.',
    tip: 'Keep gaze level ahead, never hold handrails to hunch, and pause briefly on the rails after the belt stops.'
  },
  {
    id: 'heart_lungs',
    name: 'Heart, Vessels & Lungs',
    shortName: 'Heart & Lungs',
    labelSide: 'left',
    cx: 147, cy: 112, labelY: 112,
    getStatus: (g) => (g >= 15 ? 'red' : g >= 8 ? 'amber' : 'green'),
    mechanics: (g) => `At ${g}% grade, cardiac output, 3–4× coronary flow, and minute ventilation scale sharply. Nitric oxide (NO) and post-walk mast-cell histamine (H1/H2) dilate leg vessels by ~20% for 2–4 hours.`,
    benefit: 'High-efficiency VO2max stimulus; lowers resting systolic blood pressure by 5–12 mmHg chronically.',
    risk: 'Grades ≥4% trigger dynamic hyperinflation in moderate–severe COPD; abrupt stops cause venous pooling/syncope.',
    tip: 'Always perform a 5–10 min flat (0%) active cool-down; avoid pre-walk antihistamines if seeking full vascular benefit.'
  },
  {
    id: 'skin_heat',
    name: 'Thermoregulation & Skin',
    shortName: 'Heat & Skin',
    labelSide: 'right',
    cx: 184, cy: 114, labelY: 108,
    getStatus: (g) => (g >= 12 ? 'red' : g >= 5 ? 'amber' : 'green'),
    mechanics: (g) => `Human uphill muscle efficiency plateaus at ~24.3%, turning 75%–82% of gross energy directly into internal body heat (520–984 W at 20%).`,
    benefit: 'Stimulates plasma volume expansion within 1–3 days and improves heat-dissipation capacity.',
    risk: 'Indoor treadmills have ~0.5 m/s stagnant air, creating a hidden heat trap that drives cardiovascular drift and halves endurance.',
    tip: 'Place a floor fan delivering ≥10–17 km/h airflow directly on your torso and hydrate with electrolytes.'
  },
  {
    id: 'spine_core',
    name: 'Spine, Core & Pelvic Floor',
    shortName: 'Spine & Core',
    labelSide: 'right',
    cx: 150, cy: 156, labelY: 158,
    getStatus: (g) => (g >= 15 ? 'amber' : 'green'),
    mechanics: (g) => `Mild forward trunk hinge engages lumbar paravertebrals and obliques; thoracic axial rotation increases to counter-rotate against leg drive. Pelvic floor avoids running impact.`,
    benefit: 'Protects pelvic floor vs running (44% UI prevalence in runners); unloaded 5%–10% builds postural endurance.',
    risk: 'Carrying a heavy backpack (40% BW at +10°) pushes L4–L5 shear to 1.57× BW (exceeding safety limits).',
    tip: 'Walk unloaded, hinge slightly from the ankles/hips without hunching, and breathe rhythmically.'
  },
  {
    id: 'hips_glutes',
    name: 'Hips & Glutes',
    shortName: 'Hips',
    labelSide: 'left',
    cx: 127, cy: 196, labelY: 196,
    getStatus: (g) => (g >= 15 ? 'red' : g >= 5 ? 'amber' : 'green'),
    mechanics: (g) => `Hip flexion more than doubles at foot strike (18°→42°+ by +8°). Gluteus maximus power surges +140% to +175% at +9° to haul the torso upward.`,
    benefit: 'Premier low-impact posterior-chain strengthening for gluteus maximus and medius.',
    risk: 'Older adults (72y) hit 73% of maximal glute capacity at +9° (vs 33% in 25y); deep flexion can pinch FAI hips.',
    tip: 'Pair incline walking with twice-weekly hip hinges/glute bridges; cap at ≤5% if you have hip FAI.'
  },
  {
    id: 'thighs',
    name: 'Thighs (Quads & Hamstrings)',
    shortName: 'Thighs',
    labelSide: 'left',
    cx: 130, cy: 238, labelY: 238,
    getStatus: (g) => (g >= 10 ? 'amber' : 'green'),
    mechanics: (g) => `Hamstring power surges +200% to +230% while vastus lateralis/medialis stay active longer through stance to extend the flexed knee.`,
    benefit: 'Activates AMPK for insulin-independent GLUT4 glucose uptake (4-hour sugar sponge) and releases anti-inflammatory IL-6.',
    risk: 'Rapid fatigue in deconditioned legs can lead to compensatory handrail gripping.',
    tip: 'Lower speed before grabbing rails; prioritize smooth concentric push-through.'
  },
  {
    id: 'knees',
    name: 'Knees (Medial & Patellofemoral)',
    shortName: 'Knees',
    labelSide: 'right',
    cx: 169, cy: 280, labelY: 280,
    getStatus: (g) => (g >= 15 ? 'amber' : 'green'),
    mechanics: (g) => `Foot impact shock drops 53%–59% vs isocaloric jogging and medial knee abduction torque (KAM) drops 32%–43% by 20%. However, deeper stance flexion raises patellar tendon load (+0.37 BW at +8°).`,
    benefit: 'GREEN ZONE for medial knee OA and obesity when performed at slow-to-moderate speeds (5%–14%).',
    risk: 'Fast uphill walking raises absolute patellofemoral compression; stop if front-knee pain flares.',
    tip: 'Keep speed modest (2.8–4.0 km/h) for knee protection and avoid extreme 25–40 mm heel-drop shoes.'
  },
  {
    id: 'calves_shins',
    name: 'Calves & Shins',
    shortName: 'Calves',
    labelSide: 'left',
    cx: 128, cy: 318, labelY: 318,
    getStatus: (g) => (g >= 12 ? 'red' : g >= 5 ? 'amber' : 'green'),
    mechanics: (g) => `Soleus trunk power surges +300% and accounts for the largest share of uphill energy cost alongside vastus lateralis. Shin (tibialis anterior) braking stays lower than jogging.`,
    benefit: 'Builds powerful plantarflexor endurance and drives the skeletal muscle venous pump.',
    risk: 'Brisk steep speeds can provoke anterior shin tightness or chronic exertional compartment syndrome (CECS).',
    tip: 'Avoid overly tight ankle lacing and train straight- and bent-knee calf raises twice weekly.'
  },
  {
    id: 'achilles',
    name: 'Achilles Tendon',
    shortName: 'Achilles',
    labelSide: 'right',
    cx: 168, cy: 353, labelY: 344,
    getStatus: (g) => (g >= 10 ? 'red' : g >= 5 ? 'amber' : 'green'),
    mechanics: (g) => `Deep repetitive ankle dorsiflexion drives peak Achilles tension to ~4.0× BW (+43% vs flat at 20% grade) and compresses the insertional heel attachment.`,
    benefit: 'Progressive loading (4.5%–6.5% strain) thickens collagen over ≥12 weeks.',
    risk: '#1 overuse injury site. Net collagen degradation occurs 0–36h post-bout before net synthesis (36–72h). Critical rupture risk with fluoroquinolones.',
    tip: 'Space steep sessions ≥36–48h apart, ramp +1–2% every 1–2 wks, and HARD CAP at 0% for insertional Achilles pain.'
  },
  {
    id: 'foot_arch',
    name: 'Foot Arch, Plantar Fascia & Hallux',
    shortName: 'Foot & Arch',
    labelSide: 'right',
    cx: 173, cy: 374, labelY: 378,
    getStatus: (g) => (g >= 12 ? 'red' : g >= 5 ? 'amber' : 'green'),
    mechanics: (g) => `Heel pressure drops (~27%) while load shifts to the lateral arch and forefoot. Midtarsal work rises +21% and the plantar fascia undergoes strong windlass stretch.`,
    benefit: 'Strengthens intrinsic foot arch muscles over 6–8 weeks.',
    risk: 'Forefoot shear drives blisters (22%–28% in cotton socks) and neuropathic foot ulcers in diabetic neuropathy.',
    tip: 'Wear synthetic moisture-wicking socks (cuts blisters to 0%–8%) and inspect feet daily if diabetic.'
  }
];

const ADAPTATION_TIMELINE = [
  { name: 'Plasma Volume Expansion', time: '1–3 Days', pct: 8, color: 'bg-emerald-500', cat: 'Fast Cardiovascular' },
  { name: 'Tendon Collagen Balance', time: '0–36h Loss → 36–72h Synthesis', pct: 16, color: 'bg-rose-500', cat: 'Acute Recovery Window' },
  { name: 'Mitochondrial Respiration', time: '2 Weeks', pct: 25, color: 'bg-emerald-500', cat: 'Fast Metabolic' },
  { name: 'Stroke Volume & Foot Intrinsics', time: '6–8 Weeks', pct: 52, color: 'bg-amber-500', cat: 'Intermediate Adaptation' },
  { name: 'Tendon Stiffness Remodeling', time: '≥12 Weeks', pct: 82, color: 'bg-rose-500', cat: 'Slow Structural' },
  { name: 'Bone Remodeling Cycle', time: '~120 Days (17 Weeks)', pct: 100, color: 'bg-indigo-500', cat: 'Slow Structural' }
];

const FUTURE_GOAL_PRESETS = [
  {
    id: 'steep_20',
    title: '20% Steep Climb Mastery',
    subtitle: '1 km @ 5.4 km/h (~11 min, ↑196 m)',
    incline: 20,
    speed: 5.4,
    duration: 11,
    frequency: 3,
    minWeeks: 12,
    category: 'Peak Performance',
    focus: 'Suprathreshold VO2max stimulus, maximal posterior-chain power (glutes/hamstrings/soleus), and 196 m vertical climb.',
    expectedBenefits: [
      'Maximal aerobic capacity (VO2max) and mitochondrial biogenesis (PGC-1α)',
      'Strong post-walk BDNF & myokine surge without running impact shock',
      'High gluteus maximus (+140–175%) and soleus (+300%) power output'
    ],
    keyPreconditions: [
      'Pass WBLT ankle mobility (≥10 cm) & Single-Leg Heel-Raise benchmarks',
      'Complete ≥12 weeks progressive tendon loading before 20% attempts',
      'Mandatory floor fan (≥10–17 km/h) and 5–10 min flat 0% cool-down'
    ]
  },
  {
    id: 'metabolic_fat',
    title: 'Fat Loss & Blood Sugar Control',
    subtitle: '12% @ 4.8 km/h × 30 min (12-3-30 Style)',
    incline: 12,
    speed: 4.8,
    duration: 30,
    frequency: 4,
    minWeeks: 8,
    category: 'Metabolic & Glycemic',
    focus: 'Sustainable high caloric expenditure paired with AMPK-driven GLUT4 glucose clearance (4-hour post-walk sugar sponge).',
    expectedBenefits: [
      'High weekly calorie burn with sustainable moderate-to-vigorous fat oxidation',
      'Improves insulin sensitivity and lowers HbA1c (~0.5% with 150+ min/wk)',
      '53%–59% less foot landing shock than calorie-matched jogging'
    ],
    keyPreconditions: [
      'Keep hands off handrails (leaning back erases 32% of calorie burn)',
      'Monitor blood glucose pre/post if taking insulin or sulfonylureas',
      'Pair with 1.2–1.6 g/kg/day protein to preserve lean muscle mass'
    ]
  },
  {
    id: 'cardio_bp',
    title: 'Heart Longevity & BP Lowering',
    subtitle: '8% @ 4.2 km/h × 30 min',
    incline: 8,
    speed: 4.2,
    duration: 30,
    frequency: 5,
    minWeeks: 6,
    category: 'Cardiovascular Health',
    focus: 'Steady aerobic Zone 2–3 conditioning optimizing endothelial Nitric Oxide (NO) and post-walk histamine H1/H2 vasodilation.',
    expectedBenefits: [
      'Chronic resting systolic blood pressure reduction of 5–12 mmHg',
      '2–4 hours of widened leg microvessels (+20% conductance) post-walk',
      'Stimulates microvascular capillary growth (angiogenesis) with low injury risk'
    ],
    keyPreconditions: [
      'Obtain physician clearance if inactive with known heart/metabolic disease',
      'Use Borg RPE 12–13 & Talk Test if taking beta-blockers',
      'Always finish with 5–10 min flat 0% cool-down to prevent dizziness'
    ]
  },
  {
    id: 'knee_safe',
    title: 'Joint-Safe Knee OA / Weight Loss',
    subtitle: '10% @ 3.2 km/h × 25 min (Slow Uphill)',
    incline: 10,
    speed: 3.2,
    duration: 25,
    frequency: 4,
    minWeeks: 6,
    category: 'Joint Protection',
    focus: 'Controlled slow uphill gait engineered to offload medial knee abduction torque and early-stance tibiofemoral compression.',
    expectedBenefits: [
      'Cuts medial knee torque (−32% to −43% across 10%–20% vs fast level gait)',
      'Lowers early-stance knee joint load by 23%–35% compared to fast flat walking',
      'Strengthens quadriceps and glutes to stabilize osteoarthritic knees'
    ],
    keyPreconditions: [
      'Strictly keep belt speed slow (2.5–3.5 km/h); never walk downhill',
      'Wear moderate-drop (~10 mm) shoes; avoid extreme 25–40 mm heel drops',
      'Stop or reduce grade if front kneecap (patellofemoral) pain exceeds 3/10'
    ]
  },
  {
    id: 'mountain_trek',
    title: 'Mountain Trekking & Elevation Prep',
    subtitle: '15% @ 4.0 km/h × 45 min (~445 m Climb)',
    incline: 15,
    speed: 4.0,
    duration: 45,
    frequency: 3,
    minWeeks: 12,
    category: 'Endurance & Trail',
    focus: 'Pure concentric climbing durability (>95% positive lifting work), heat acclimation, and sustained hip/calf fatigue resistance.',
    expectedBenefits: [
      'Builds real-world uphill economy approaching trained mountain athlete curves',
      'Conditions Achilles tendon stiffness & plantar arch intrinsic endurance',
      'High vertical elevation volume (~1,300+ meters climbed per week)'
    ],
    keyPreconditions: [
      'Do NOT wear heavy 40% BW packs on steep grades (exceeds L4–L5 shear limit)',
      'Use technical synthetic socks to prevent blisters (0%–8% vs 22%–28% cotton)',
      'Replace 1.5 L electrolyte fluid per kg of sweat lost during long climbs'
    ]
  },
  {
    id: 'senior_vitality',
    title: 'Healthy Aging, Glutes & Mobility',
    subtitle: '6% @ 3.2 km/h × 25 min',
    incline: 6,
    speed: 3.2,
    duration: 25,
    frequency: 4,
    minWeeks: 6,
    category: 'Longevity & Mobility',
    focus: 'Rebuilds hip extensor and calf push-off power safely below older-adult gluteal exhaustion and balance-perturbation thresholds.',
    expectedBenefits: [
      'Counters age-related sarcopenia and strengthens stair-climbing glutes',
      'Preserves aerobic VO2max independence without high fall or cardiac risk',
      'Supports daily functional mobility and pelvic/core endurance'
    ],
    keyPreconditions: [
      'Verify Timed Up & Go <13.5 s and Single-Leg Stance ≥5 s before unsupported climbs',
      'Pair with twice-weekly chair stands, hip bridges, and calf raises',
      'Pause 5–10 sec with hands on rails after belt stops before stepping off'
    ]
  },
  {
    id: 'custom',
    title: 'Custom Personal Goal',
    subtitle: 'Set your exact target incline, speed & duration',
    incline: 15,
    speed: 4.5,
    duration: 20,
    frequency: 3,
    minWeeks: 8,
    category: 'Custom Target',
    focus: 'Tailored bioenergetic gap analysis and safe clinical ramp-up calculated dynamically from your exact personal target.',
    expectedBenefits: [
      'Personalized MET, VO2max gap, and calorie/elevation projections',
      'Automatic enforcement of your active medical, medication, and readiness caps',
      'Structured week-by-week ramp with deloads and tendon recovery spacing'
    ],
    keyPreconditions: [
      'Never increase both incline % and belt speed in the same week',
      'Space steep sessions (≥10%) by ≥36–48 hours for tendon collagen synthesis',
      'Use Daily Traffic-Light Check to autoregulate on high-fatigue mornings'
    ]
  }
];

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function getFriendMedian(age, sex) {
  const clampedAge = Math.max(20, Math.min(89, age));
  const row = FRIEND_MEDIANS.find((r) => clampedAge >= r.minAge && clampedAge <= r.maxAge) || FRIEND_MEDIANS[0];
  return sex === 'female' ? row.female : row.male;
}

function calcBioenergetics(inclinePct, speedKmh, weightKg, handrailLeaning = false) {
  const G = inclinePct / 100;
  const angleRad = Math.atan(G);
  const angleDeg = angleRad * (180 / Math.PI);
  const speedMmin = (speedKmh * 1000) / 60;
  const speedMs = speedKmh / 3.6;

  const acsmVO2 = 3.5 + 0.1 * speedMmin + 1.8 * speedMmin * G;
  const acsmMETs = acsmVO2 / 3.5;

  const minettiCost =
    280.5 * Math.pow(G, 5) -
    58.7 * Math.pow(G, 4) -
    76.8 * Math.pow(G, 3) +
    51.9 * Math.pow(G, 2) +
    19.6 * G +
    2.5;
  const minettiVO2 = 3.5 + (minettiCost * speedMs * 60) / 20.92;
  const minettiMETs = minettiVO2 / 3.5;

  const verticalRisePerKm = 1000 * Math.sin(angleRad);
  const grossPowerW = ((acsmVO2 * weightKg) / 1000) * 348.7;
  const verticalMechPowerW = weightKg * 9.81 * speedMs * Math.sin(angleRad);
  const internalHeatW = Math.max(0, grossPowerW - verticalMechPowerW);
  const rawKcalPerMin = (acsmVO2 * weightKg) / 200;
  const kcalPerMin = handrailLeaning ? rawKcalPerMin * 0.68 : rawKcalPerMin;

  return {
    G,
    angleDeg,
    speedMmin,
    speedMs,
    acsmVO2,
    acsmMETs,
    minettiCost,
    minettiVO2,
    minettiMETs,
    verticalRisePerKm,
    grossPowerW,
    verticalMechPowerW,
    internalHeatW,
    kcalPerMin,
    rawKcalPerMin
  };
}

function loadStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function getCappedSliderStyle(value, maxCap, noTreadmill, darkMode) {
  const safePct = noTreadmill ? 0 : Math.min(100, Math.max(0, (maxCap / 25) * 100));
  const valPct = Math.min(100, Math.max(0, (value / 25) * 100));
  const safeTrack = darkMode ? '#334155' : '#cbd5e1';
  const fillColor = noTreadmill || value > maxCap ? '#f43f5e' : '#f4511e';
  const unsafeTint = darkMode ? 'rgba(244,63,94,0.38)' : 'rgba(244,63,94,0.28)';

  if (safePct >= 100) {
    return { background: `linear-gradient(to right, ${fillColor} ${valPct}%, ${safeTrack} ${valPct}%)` };
  }
  if (valPct <= safePct) {
    return {
      background: `linear-gradient(to right, ${fillColor} 0%, ${fillColor} ${valPct}%, ${safeTrack} ${valPct}%, ${safeTrack} ${safePct}%, ${unsafeTint} ${safePct}%, ${unsafeTint} 100%)`
    };
  }
  return {
    background: `linear-gradient(to right, #f4511e 0%, #f4511e ${safePct}%, #f43f5e ${safePct}%, #f43f5e ${valPct}%, ${unsafeTint} ${valPct}%, ${unsafeTint} 100%)`
  };
}

// ============================================================================
// MAIN APPLICATION COMPONENT
// ============================================================================

export default function App() {
  const [darkMode, setDarkMode] = useState(() => loadStorage('inclineiq_dark', false));
  const [unitSystem, setUnitSystem] = useState(() => loadStorage('inclineiq_unit', 'metric')); // 'metric' | 'imperial'
  const [activeTab, setActiveTab] = useState('feed');
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [showGuidedWalk, setShowGuidedWalk] = useState(false);
  const [showPalette, setShowPalette] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [copiedKind, setCopiedKind] = useState(''); // '' | 'summary' | 'link'
  const [showWelcome, setShowWelcome] = useState(() => !loadStorage('inclineiq_welcome_dismissed', false));
  const [user, setUser] = useState(null);
  const [syncStatus, setSyncStatus] = useState('idle'); // 'idle' | 'saving' | 'synced'
  const [authError, setAuthError] = useState('');
  const profileHydratedRef = useRef(false);

  // Module 1: Screening State
  const [habitualActive, setHabitualActive] = useState(() => loadStorage('inclineiq_active', true));
  const [knownDisease, setKnownDisease] = useState(() => loadStorage('inclineiq_disease', false));
  const [selectedSymptoms, setSelectedSymptoms] = useState(() => loadStorage('inclineiq_symptoms', []));
  const [selectedMeds, setSelectedMeds] = useState(() => loadStorage('inclineiq_meds', []));
  const [selectedConditions, setSelectedConditions] = useState(() => loadStorage('inclineiq_conditions', ['healthy']));

  // Module 2: Profile & Simulator State
  const [age, setAge] = useState(() => loadStorage('inclineiq_age', 35));
  const [sex, setSex] = useState(() => loadStorage('inclineiq_sex', 'male'));
  const [weightKg, setWeightKg] = useState(() => loadStorage('inclineiq_weight', 70));
  const [fitnessTierId, setFitnessTierId] = useState(() => loadStorage('inclineiq_tier', 'tier4'));
  const [customVO2, setCustomVO2] = useState(() => loadStorage('inclineiq_custom_vo2', ''));
  const [inclinePct, setInclinePct] = useState(() => loadStorage('inclineiq_incline', 10));
  const [speedKmh, setSpeedKmh] = useState(() => loadStorage('inclineiq_speed', 4.5));
  const [targetMode, setTargetMode] = useState('distance'); // 'distance' | 'duration'
  const [targetDistanceKm, setTargetDistanceKm] = useState(1.0);
  const [targetDurationMin, setTargetDurationMin] = useState(20);
  const [handrailLeaning, setHandrailLeaning] = useState(false);

  // Module 3: Body Explorer State
  const [explorerGrade, setExplorerGrade] = useState(15);
  const [selectedPartId, setSelectedPartId] = useState('achilles');
  const [compareMode, setCompareMode] = useState('flat'); // 'flat' | 'jogging'

  // Module 4: Readiness Self-Tests State
  const [readiness, setReadiness] = useState(() =>
    loadStorage('inclineiq_readiness', {
      wbltCm: 10.5,
      slhrLeft: 25,
      slhrRight: 25,
      cstReps: 22,
      slsSec: 25,
      tugSec: 7.5,
      archPainFree: true,
      zeroMorningHeelPain: true
    })
  );

  // Module 5: Daily Traffic-Light & Workout Logger State
  const [tlMorning, setTlMorning] = useState('none'); // 'none' | 'mild' | 'severe'
  const [tlPain, setTlPain] = useState(0); // 0-10
  const [tlSystemic, setTlSystemic] = useState('good'); // 'good' | 'tired' | 'redflag'
  const [trafficLogs, setTrafficLogs] = useState(() => loadStorage('inclineiq_logs', []));
  const [workoutLogs, setWorkoutLogs] = useState(() => loadStorage('inclineiq_workouts', []));
  const [manualDuration, setManualDuration] = useState(20);

  // Module 6: Reference Hub State
  const [refTab, setRefTab] = useState('met'); // 'met' | 'fitness' | 'age' | 'conditions' | 'myokines'
  const [refSearch, setRefSearch] = useState('');

  // Future Goal Planner State
  const [goalPresetId, setGoalPresetId] = useState(() => loadStorage('inclineiq_goal_preset', 'steep_20'));
  const [goalIncline, setGoalIncline] = useState(() => loadStorage('inclineiq_goal_incline', 20));
  const [goalSpeed, setGoalSpeed] = useState(() => loadStorage('inclineiq_goal_speed', 5.4));
  const [goalDuration, setGoalDuration] = useState(() => loadStorage('inclineiq_goal_duration', 11));
  const [goalFrequency, setGoalFrequency] = useState(() => loadStorage('inclineiq_goal_freq', 3));
  const [completedMilestones, setCompletedMilestones] = useState(() => loadStorage('inclineiq_goal_milestones', []));
  const [completedWeeks, setCompletedWeeks] = useState(() => loadStorage('inclineiq_completed_weeks', []));

  // Sync Tailwind v4 class-based dark mode on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  // Hydrate initial tab / shared plan parameters from URL query string
  useEffect(() => {
    try {
      const p = new URLSearchParams(window.location.search);
      const validTabs = ['feed', 'record', 'challenges', 'profile', 'screening', 'analyzer', 'goals', 'explorer', 'readiness', 'progression', 'reference'];
      const tab = p.get('tab');
      if (tab && validTabs.includes(tab)) {
        setActiveTab(tab);
        setShowWelcome(false);
      }
      const qAge = p.has('age') ? Number(p.get('age')) : NaN;
      if (!isNaN(qAge) && qAge >= 8 && qAge <= 89) setAge(qAge);
      const qSex = p.get('sex');
      if (qSex === 'male' || qSex === 'female') setSex(qSex);
      const qW = p.has('w') ? Number(p.get('w')) : NaN;
      if (!isNaN(qW) && qW >= 35 && qW <= 150) setWeightKg(qW);
      const qG = p.has('g') ? Number(p.get('g')) : NaN;
      if (!isNaN(qG) && qG >= 0 && qG <= 25) setInclinePct(qG);
      const qS = p.has('s') ? Number(p.get('s')) : NaN;
      if (!isNaN(qS) && qS >= 2 && qS <= 6) setSpeedKmh(qS);
    } catch {
      // ignore invalid query strings
    }
  }, []);

  // Capture PWA Install Prompt for Android/Desktop Chrome/Edge
  useEffect(() => {
    const onPrompt = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  // Global Cmd/Ctrl + K Command Palette shortcut
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowPalette((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Scroll cleanly to top when switching tabs
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [activeTab]);

  // Close Print Summary modal with Escape
  useEffect(() => {
    if (!showPrintModal) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setShowPrintModal(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showPrintModal]);

  // Attach scoped Firestore realtime listeners strictly after Google Sign-In
  useEffect(() => {
    let unsubProfile = null;
    let unsubWorkouts = null;
    let unsubCheckIns = null;

    const unsubAuth = onAuthStateChanged(auth, (u) => {
      unsubProfile?.();
      unsubWorkouts?.();
      unsubCheckIns?.();
      unsubProfile = null;
      unsubWorkouts = null;
      unsubCheckIns = null;
      profileHydratedRef.current = false;
      setUser(u);

      if (!u) {
        setSyncStatus('idle');
        return;
      }

      setAuthError('');
      setSyncStatus('synced');

      const profileRef = doc(db, 'userProfiles', u.uid);
      unsubProfile = onSnapshot(
        profileRef,
        (snap) => {
          if (snap.exists()) {
            const d = snap.data();
            if (typeof d.age === 'number') setAge(d.age);
            if (d.sex === 'male' || d.sex === 'female') setSex(d.sex);
            if (typeof d.weightKg === 'number') setWeightKg(d.weightKg);
            if (d.unitSystem === 'metric' || d.unitSystem === 'imperial') setUnitSystem(d.unitSystem);
            if (typeof d.fitnessTierId === 'string') setFitnessTierId(d.fitnessTierId);
            if (typeof d.customVO2 === 'string') setCustomVO2(d.customVO2);
            if (typeof d.habitualActive === 'boolean') setHabitualActive(d.habitualActive);
            if (typeof d.knownDisease === 'boolean') setKnownDisease(d.knownDisease);
            if (Array.isArray(d.selectedSymptoms)) setSelectedSymptoms(d.selectedSymptoms);
            if (Array.isArray(d.selectedMeds)) setSelectedMeds(d.selectedMeds);
            if (Array.isArray(d.selectedConditions)) setSelectedConditions(d.selectedConditions);
            if (typeof d.inclinePct === 'number') setInclinePct(d.inclinePct);
            if (typeof d.speedKmh === 'number') setSpeedKmh(d.speedKmh);
            if (typeof d.goalPresetId === 'string') setGoalPresetId(d.goalPresetId);
            if (typeof d.goalIncline === 'number') setGoalIncline(d.goalIncline);
            if (typeof d.goalSpeed === 'number') setGoalSpeed(d.goalSpeed);
            if (typeof d.goalDuration === 'number') setGoalDuration(d.goalDuration);
            if (typeof d.goalFrequency === 'number') setGoalFrequency(d.goalFrequency);
            if (Array.isArray(d.completedMilestones)) setCompletedMilestones(d.completedMilestones);
            if (Array.isArray(d.completedWeeks)) setCompletedWeeks(d.completedWeeks);
            if (d.readiness && typeof d.readiness === 'object') setReadiness((prev) => ({ ...prev, ...d.readiness }));
          }
          profileHydratedRef.current = true;
        },
        (err) => handleFirestoreError(err, OperationType.GET, `userProfiles/${u.uid}`)
      );

      const workoutsQ = query(collection(db, 'workouts'), where('ownerId', '==', u.uid));
      unsubWorkouts = onSnapshot(
        workoutsQ,
        (snap) => {
          const rows = snap.docs
            .map((ds) => {
              const d = ds.data();
              const tsMs = d.createdAt?.toMillis ? d.createdAt.toMillis() : Number(ds.id) || 0;
              return { id: ds.id, tsMs, ...d };
            })
            .sort((a, b) => b.tsMs - a.tsMs);
          setWorkoutLogs(rows);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'workouts')
      );

      const checkInsQ = query(collection(db, 'checkIns'), where('ownerId', '==', u.uid));
      unsubCheckIns = onSnapshot(
        checkInsQ,
        (snap) => {
          const rows = snap.docs
            .map((ds) => {
              const d = ds.data();
              const tsMs = d.createdAt?.toMillis ? d.createdAt.toMillis() : Number(ds.id) || 0;
              return { id: ds.id, tsMs, ...d };
            })
            .sort((a, b) => b.tsMs - a.tsMs)
            .slice(0, 12);
          setTrafficLogs(rows);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'checkIns')
      );
    });

    return () => {
      unsubAuth();
      unsubProfile?.();
      unsubWorkouts?.();
      unsubCheckIns?.();
    };
  }, []);

  // Debounced cloud sync of profile/settings when authenticated & hydrated
  useEffect(() => {
    if (!user || !profileHydratedRef.current) return;
    const timer = window.setTimeout(async () => {
      const path = `userProfiles/${user.uid}`;
      try {
        setSyncStatus('saving');
        await setDoc(
          doc(db, 'userProfiles', user.uid),
          {
            uid: user.uid,
            displayName: String(user.displayName || '').slice(0, 100),
            age: Math.max(8, Math.min(89, Number(age))),
            sex: sex === 'female' ? 'female' : 'male',
            weightKg: Math.max(35, Math.min(150, Number(weightKg))),
            unitSystem: unitSystem === 'imperial' ? 'imperial' : 'metric',
            fitnessTierId: String(fitnessTierId || 'tier4').slice(0, 20),
            customVO2: String(customVO2 || '').slice(0, 10),
            habitualActive: Boolean(habitualActive),
            knownDisease: Boolean(knownDisease),
            selectedSymptoms: selectedSymptoms.slice(0, 15),
            selectedMeds: selectedMeds.slice(0, 15),
            selectedConditions: selectedConditions.slice(0, 30),
            inclinePct: Math.max(0, Math.min(25, Number(inclinePct))),
            speedKmh: Math.max(2, Math.min(6, Number(speedKmh))),
            goalPresetId: String(goalPresetId || 'steep_20').slice(0, 30),
            goalIncline: Math.max(0, Math.min(25, Number(goalIncline))),
            goalSpeed: Math.max(2, Math.min(6, Number(goalSpeed))),
            goalDuration: Math.max(1, Math.min(120, Number(goalDuration))),
            goalFrequency: Math.max(1, Math.min(7, Number(goalFrequency))),
            completedMilestones: completedMilestones.slice(0, 20),
            completedWeeks: completedWeeks.slice(0, 40),
            readiness,
            updatedAt: serverTimestamp()
          },
          { merge: true }
        );
        setSyncStatus('synced');
      } catch (err) {
        setSyncStatus('idle');
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    }, 900);
    return () => window.clearTimeout(timer);
  }, [
    user, age, sex, weightKg, unitSystem, fitnessTierId, customVO2,
    habitualActive, knownDisease, selectedSymptoms, selectedMeds, selectedConditions,
    inclinePct, speedKmh, goalPresetId, goalIncline, goalSpeed, goalDuration,
    goalFrequency, completedMilestones, completedWeeks, readiness
  ]);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('inclineiq_dark', JSON.stringify(darkMode));
      localStorage.setItem('inclineiq_unit', JSON.stringify(unitSystem));
      localStorage.setItem('inclineiq_active', JSON.stringify(habitualActive));
      localStorage.setItem('inclineiq_disease', JSON.stringify(knownDisease));
      localStorage.setItem('inclineiq_symptoms', JSON.stringify(selectedSymptoms));
      localStorage.setItem('inclineiq_meds', JSON.stringify(selectedMeds));
      localStorage.setItem('inclineiq_conditions', JSON.stringify(selectedConditions));
      localStorage.setItem('inclineiq_age', JSON.stringify(age));
      localStorage.setItem('inclineiq_sex', JSON.stringify(sex));
      localStorage.setItem('inclineiq_weight', JSON.stringify(weightKg));
      localStorage.setItem('inclineiq_tier', JSON.stringify(fitnessTierId));
      localStorage.setItem('inclineiq_custom_vo2', JSON.stringify(customVO2));
      localStorage.setItem('inclineiq_incline', JSON.stringify(inclinePct));
      localStorage.setItem('inclineiq_speed', JSON.stringify(speedKmh));
      localStorage.setItem('inclineiq_readiness', JSON.stringify(readiness));
      localStorage.setItem('inclineiq_logs', JSON.stringify(trafficLogs));
      localStorage.setItem('inclineiq_workouts', JSON.stringify(workoutLogs));
      localStorage.setItem('inclineiq_goal_preset', JSON.stringify(goalPresetId));
      localStorage.setItem('inclineiq_goal_incline', JSON.stringify(goalIncline));
      localStorage.setItem('inclineiq_goal_speed', JSON.stringify(goalSpeed));
      localStorage.setItem('inclineiq_goal_duration', JSON.stringify(goalDuration));
      localStorage.setItem('inclineiq_goal_freq', JSON.stringify(goalFrequency));
      localStorage.setItem('inclineiq_goal_milestones', JSON.stringify(completedMilestones));
      localStorage.setItem('inclineiq_completed_weeks', JSON.stringify(completedWeeks));
      localStorage.setItem('inclineiq_welcome_dismissed', JSON.stringify(!showWelcome));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    darkMode, unitSystem, habitualActive, knownDisease, selectedSymptoms, selectedMeds,
    selectedConditions, age, sex, weightKg, fitnessTierId, customVO2,
    inclinePct, speedKmh, readiness, trafficLogs, workoutLogs,
    goalPresetId, goalIncline, goalSpeed, goalDuration, goalFrequency,
    completedMilestones, completedWeeks, showWelcome
  ]);

  // Unit formatting helpers
  const fmtWeight = (kg) => unitSystem === 'imperial' ? `${Math.round(kg * 2.20462)} lbs` : `${kg} kg`;
  const fmtSpeed = (kmh) => unitSystem === 'imperial' ? `${(kmh * 0.621371).toFixed(1)} mph` : `${kmh.toFixed(1)} km/h`;
  const fmtRise = (m) => unitSystem === 'imperial' ? `${Math.round(m * 3.28084).toLocaleString()} ft` : `${Math.round(m).toLocaleString()} m`;

  const handleApplyPersona = (persona) => {
    const d = persona.data;
    setAge(d.age);
    setSex(d.sex);
    setWeightKg(d.weightKg);
    setHabitualActive(d.habitualActive);
    setKnownDisease(d.knownDisease);
    setSelectedSymptoms(d.selectedSymptoms);
    setSelectedMeds(d.selectedMeds);
    setSelectedConditions(d.selectedConditions);
    setFitnessTierId(d.fitnessTierId);
    setCustomVO2(d.customVO2);
    setInclinePct(d.inclinePct);
    setSpeedKmh(d.speedKmh);
    setReadiness(d.readiness);
    setShowWelcome(false);
    setActiveTab('analyzer');
  };

  const handleResetAllData = () => {
    if (!window.confirm('Reset all saved profile data, check-ins, workouts, and goal progress?')) return;
    Object.keys(localStorage).forEach((k) => {
      if (k.startsWith('inclineiq_')) localStorage.removeItem(k);
    });
    setHabitualActive(true);
    setKnownDisease(false);
    setSelectedSymptoms([]);
    setSelectedMeds([]);
    setSelectedConditions(['healthy']);
    setAge(35);
    setSex('male');
    setWeightKg(70);
    setFitnessTierId('tier4');
    setCustomVO2('');
    setInclinePct(10);
    setSpeedKmh(4.5);
    setHandrailLeaning(false);
    setReadiness({ wbltCm: 10.5, slhrLeft: 25, slhrRight: 25, cstReps: 22, slsSec: 25, tugSec: 7.5, archPainFree: true, zeroMorningHeelPain: true });
    setTrafficLogs([]);
    setWorkoutLogs([]);
    setGoalPresetId('steep_20');
    setGoalIncline(20);
    setGoalSpeed(5.4);
    setGoalDuration(11);
    setGoalFrequency(3);
    setCompletedMilestones([]);
    setCompletedWeeks([]);
    setShowWelcome(false);
  };

  const ensureSignedIn = async () => {
    if (auth.currentUser) return auth.currentUser;
    try {
      setAuthError('');
      const signedInUser = await signInWithGoogle();
      return signedInUser;
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in was cancelled or blocked.');
      return null;
    }
  };

  const handleSignInClick = async () => {
    await ensureSignedIn();
  };

  const handleSignOutClick = async () => {
    try {
      await signOutUser();
      setAuthError('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Could not sign out.');
    }
  };

  const handleDeleteAccount = async () => {
    const activeUser = auth.currentUser;
    if (!activeUser) return;
    const confirmed = window.confirm(
      'Permanently delete your InclineIQ account and ALL synced cloud & local data (profile, check-ins, workouts, and goals)? This cannot be undone.'
    );
    if (!confirmed) return;

    const uid = activeUser.uid;
    try {
      setAuthError('');
      setSyncStatus('saving');

      const [workoutsSnap, checkInsSnap] = await Promise.all([
        getDocs(query(collection(db, 'workouts'), where('ownerId', '==', uid))),
        getDocs(query(collection(db, 'checkIns'), where('ownerId', '==', uid)))
      ]);

      const refsToDelete = [
        ...workoutsSnap.docs.map((d) => d.ref),
        ...checkInsSnap.docs.map((d) => d.ref)
      ];

      for (let i = 0; i < refsToDelete.length; i += 400) {
        const batch = writeBatch(db);
        refsToDelete.slice(i, i + 400).forEach((ref) => batch.delete(ref));
        await batch.commit();
      }

      await deleteDoc(doc(db, 'userProfiles', uid)).catch(() => {});

      await deleteCurrentAccount();

      Object.keys(localStorage).forEach((k) => {
        if (k.startsWith('inclineiq_')) localStorage.removeItem(k);
      });
      setTrafficLogs([]);
      setWorkoutLogs([]);
      setCompletedMilestones([]);
      setCompletedWeeks([]);
      setSyncStatus('idle');
      window.alert('Your InclineIQ account and all synced data have been permanently deleted.');
    } catch (err) {
      setSyncStatus('idle');
      if (err && typeof err === 'object' && 'code' in err && err.code === 'auth/requires-recent-login') {
        Object.keys(localStorage).forEach((k) => {
          if (k.startsWith('inclineiq_')) localStorage.removeItem(k);
        });
        setTrafficLogs([]);
        setWorkoutLogs([]);
        setAuthError(
          'Your synced cloud data was deleted. For security, please sign out, sign back in, and click "Delete Account & Data" again to finish removing your login.'
        );
      } else {
        setAuthError(err instanceof Error ? err.message : 'Could not delete account. Please try again.');
      }
    }
  };

  const handleLogWorkout = async (entry) => {
    const activeUser = await ensureSignedIn();
    if (!activeUser) return;
    const workoutId = `${Date.now()}`;
    const docData = {
      ownerId: activeUser.uid,
      date: new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      incline: Math.max(0, Math.min(25, Number(entry.incline || 0))),
      speed: Math.max(1, Math.min(10, Number(entry.speed || 3))),
      durationMin: Math.max(1, Math.min(240, Number(entry.durationMin || 1))),
      kcal: Math.max(0, Math.min(5000, Math.round(Number(entry.kcal || 0)))),
      verticalM: Math.max(0, Math.min(10000, Math.round(Number(entry.verticalM || 0)))),
      source: String(entry.source || 'Quick Log').slice(0, 40),
      createdAt: serverTimestamp()
    };
    try {
      setSyncStatus('saving');
      await setDoc(doc(db, 'workouts', workoutId), docData);
      setSyncStatus('synced');
    } catch (err) {
      setSyncStatus('idle');
      handleFirestoreError(err, OperationType.CREATE, `workouts/${workoutId}`);
    }
  };

  // Social Record screen: save locally first (works signed-out); sync when signed in.
  const handleSaveActivity = async (entry) => {
    const local = {
      id: Date.now(),
      date: new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      title: entry.title,
      incline: entry.incline, speed: entry.speed, durationMin: entry.durationMin,
      kcal: entry.kcal, verticalM: entry.verticalM, vo2pct: entry.vo2pct,
      source: entry.source || 'Record'
    };
    setWorkoutLogs((prev) => [local, ...prev]);
    if (user) {
      try { await handleLogWorkout(entry); } catch { /* local copy kept */ }
    }
  };

  const handleDeleteWorkout = async (id) => {
    const activeUser = await ensureSignedIn();
    if (!activeUser) return;
    const path = `workouts/${id}`;
    try {
      setSyncStatus('saving');
      await deleteDoc(doc(db, 'workouts', String(id)));
      setSyncStatus('synced');
    } catch (err) {
      setSyncStatus('idle');
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const handleClearWorkouts = async () => {
    const activeUser = await ensureSignedIn();
    if (!activeUser) return;
    try {
      setSyncStatus('saving');
      const batch = writeBatch(db);
      workoutLogs.forEach((w) => batch.delete(doc(db, 'workouts', String(w.id))));
      await batch.commit();
      setSyncStatus('synced');
    } catch (err) {
      setSyncStatus('idle');
      handleFirestoreError(err, OperationType.DELETE, 'workouts');
    }
  };

  const handleExportJson = () => {
    const payload = {
      app: 'InclineIQ',
      exportedAt: new Date().toISOString(),
      data: Object.fromEntries(
        Object.keys(localStorage)
          .filter((k) => k.startsWith('inclineiq_'))
          .map((k) => [k, loadStorage(k, null)])
      )
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inclineiq-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (parsed?.data && typeof parsed.data === 'object') {
          Object.entries(parsed.data).forEach(([k, v]) => {
            if (k.startsWith('inclineiq_')) {
              localStorage.setItem(k, JSON.stringify(v));
            }
          });
          window.location.reload();
        }
      } catch {
        window.alert('Could not read backup file. Please select a valid InclineIQ JSON backup.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleInstallApp = async () => {
    if (!installPrompt) return;
    try {
      await installPrompt.prompt();
      setInstallPrompt(null);
    } catch {
      // ignore dismissed prompt
    }
  };

  const flashCopied = (kind) => {
    setCopiedKind(kind);
    window.setTimeout(() => setCopiedKind(''), 2200);
  };

  const handleCopyShareLink = async () => {
    const params = new URLSearchParams({
      tab: activeTab,
      age: String(age),
      sex,
      w: String(weightKg),
      g: String(inclinePct),
      s: String(speedKmh)
    });
    const shareUrl = `${window.location.origin}/?${params.toString()}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      flashCopied('link');
    } catch {
      window.prompt('Copy this shareable link:', shareUrl);
    }
  };

  // ==========================================================================
  // DERIVED CLINICAL LOGIC & CAPS
  // ==========================================================================

  const userVO2max = useMemo(() => {
    const parsed = parseFloat(customVO2);
    if (!isNaN(parsed) && parsed >= 10 && parsed <= 90) return parsed;
    const tier = FITNESS_TIERS.find((t) => t.id === fitnessTierId);
    return tier ? tier.vo2 : getFriendMedian(age, sex);
  }, [customVO2, fitnessTierId, age, sex]);

  const friendMedianVO2 = useMemo(() => getFriendMedian(age, sex), [age, sex]);
  const hrMax = useMemo(() => Math.round(208 - 0.7 * age), [age]);
  const onBetaBlocker = selectedMeds.includes('beta_blockers');

  // ACSM Screening Status
  const screeningStatus = useMemo(() => {
    if (selectedSymptoms.length > 0) {
      return {
        level: 'stop',
        title: 'Medical Clearance Required Before Exercise',
        desc: 'You reported one or more cardiovascular/metabolic red-flag symptoms. Discontinue vigorous incline walking and consult a physician before starting.'
      };
    }
    if (!habitualActive && knownDisease) {
      return {
        level: 'stop',
        title: 'Medical Clearance Required Before Steep Inclines',
        desc: 'Habitually inactive adults with known CV, metabolic, or renal disease face up to a 50× transient acute myocardial infarction (AMI) risk when jumping into unaccustomed vigorous exertion (≥6 METs). Obtain medical clearance and start at light flat-to-gentle grades.'
      };
    }
    if (habitualActive && knownDisease) {
      return {
        level: 'caution',
        title: 'Moderate intensity may be appropriate; check with a clinician before vigorous (≥6 METs)',
        desc: 'As an active asymptomatic individual with known disease, you may continue moderate walking (3–5.9 METs) but should obtain physician clearance before progressing to vigorous (≥6 METs) steep inclines.'
      };
    }
    if (!habitualActive && !knownDisease) {
      return {
        level: 'caution',
        title: 'Suggested light-to-moderate start (gradual ramp)',
        desc: 'Begin at 0%–5% incline and progress by +1%–2% every 1–2 weeks to avoid the unaccustomed vigorous cardiac risk spike and tendon overload.'
      };
    }
    return {
      level: 'clear',
      title: 'No red flags selected — general guidance only, not medical clearance',
      desc: 'No ACSM pre-screening red flags were selected. Follow your personalized incline ceiling, tendon spacing (≥36–48h for steep bouts), and indoor fan cooling rules.'
    };
  }, [habitualActive, knownDisease, selectedSymptoms]);

  // Strictest Safe Incline Cap Calculation (Age + Medications + Conditions + Readiness)
  const clinicalCap = useMemo(() => {
    let maxCap = 25;
    let noTreadmill = false;
    const reasons = [];

    // Age rules
    if (age < 12) {
      maxCap = Math.min(maxCap, 0);
      reasons.push('Age <12y: Avoid steep motorized treadmills (Sever’s disease & pediatric belt burn hazard).');
    } else if (age < 18) {
      maxCap = Math.min(maxCap, 10);
      reasons.push('Age 12–17y: Cap ≤10% to protect open growth plates (Osgood-Schlatter / Sever’s).');
    }

    // Medication rules
    selectedMeds.forEach((mId) => {
      const med = MEDICATIONS.find((m) => m.id === mId);
      if (med && med.cap !== null && med.cap < maxCap) {
        maxCap = med.cap;
        reasons.push(`${med.name}: Hard cap ${med.cap}%`);
      }
    });

    // Condition rules
    selectedConditions.forEach((cId) => {
      if (cId === 'healthy') return;
      const cond = HEALTH_CONDITIONS.find((c) => c.id === cId);
      if (cond) {
        if (cond.noTreadmill) {
          noTreadmill = true;
          maxCap = 0;
          reasons.push(`${cond.name}: NO treadmill walking (strict offloading required).`);
        } else if (cond.cap < maxCap) {
          maxCap = cond.cap;
          reasons.push(`${cond.name}: Cap ≤${cond.cap}%`);
        }
      }
    });

    // Readiness WBLT & Balance caps
    if (readiness.wbltCm < 7) {
      if (10 < maxCap) {
        maxCap = 10;
        reasons.push('Readiness (WBLT <7 cm): Limited ankle dorsiflexion caps incline ≤8–10%.');
      }
    }
    if (readiness.slsSec < 5 || readiness.tugSec >= 13.5) {
      if (4 < maxCap) {
        maxCap = 4;
        reasons.push('Readiness (Balance/Fall Risk): No unsupported steep treadmill walking (cap ≤4%).');
      }
    }

    return { maxCap, noTreadmill, reasons };
  }, [age, selectedMeds, selectedConditions, readiness]);

  // Bioenergetic Calculations for Current Simulator Setting
  const bio = useMemo(
    () => calcBioenergetics(inclinePct, speedKmh, weightKg, handrailLeaning),
    [inclinePct, speedKmh, weightKg, handrailLeaning]
  );

  const vo2ReservePct = ((bio.acsmVO2 - 3.5) / Math.max(1, userVO2max - 3.5)) * 100;
  const pctVO2max = (bio.acsmVO2 / userVO2max) * 100;

  const sessionMetrics = useMemo(() => {
    const durationMin = targetMode === 'distance' ? (targetDistanceKm / speedKmh) * 60 : targetDurationMin;
    const distanceKm = targetMode === 'distance' ? targetDistanceKm : (speedKmh * targetDurationMin) / 60;
    const totalKcal = bio.kcalPerMin * durationMin;
    const totalRiseM = bio.verticalRisePerKm * distanceKm;
    return { durationMin, distanceKm, totalKcal, totalRiseM };
  }, [targetMode, targetDistanceKm, targetDurationMin, speedKmh, bio]);

  // Recommended Safe Starting Prescription
  const prescription = useMemo(() => {
    if (clinicalCap.noTreadmill) {
      return {
        startLow: 0,
        startHigh: 0,
        recSpeed: 0,
        duration: '0 min (Offload)',
        spacing: 'Non-weight-bearing alternatives only',
        rpe: 'N/A',
        zoneLabel: 'Contraindicated'
      };
    }

    // Target 45% to 55% VO2R at a comfortable speed
    const recSpeed = age >= 70 ? 2.8 : age >= 60 ? 3.2 : selectedConditions.includes('obesity') || selectedConditions.includes('knee_oa') ? 3.2 : 4.0;
    const speedMmin = (recSpeed * 1000) / 60;
    const targetVO2Low = 3.5 + 0.4 * Math.max(5, userVO2max - 3.5);
    const targetVO2High = 3.5 + 0.58 * Math.max(5, userVO2max - 3.5);

    let calcLow = ((targetVO2Low - 3.5 - 0.1 * speedMmin) / (1.8 * speedMmin)) * 100;
    let calcHigh = ((targetVO2High - 3.5 - 0.1 * speedMmin) / (1.8 * speedMmin)) * 100;

    calcLow = Math.max(0, Math.round(calcLow * 2) / 2);
    calcHigh = Math.max(calcLow, Math.round(calcHigh * 2) / 2);

    // Enforce beginner cap if inactive
    if (!habitualActive) {
      calcLow = Math.min(calcLow, 2);
      calcHigh = Math.min(calcHigh, 5);
    }

    // Enforce clinical cap
    const startLow = Math.min(calcLow, clinicalCap.maxCap);
    const startHigh = Math.min(calcHigh, clinicalCap.maxCap);

    const spacing = startHigh >= 10 ? 'Every other day (≥36–48h between steep bouts)' : '3–5 days/week (progressive)';
    const duration = !habitualActive ? '15–20 min (+ 5 min flat cool-down)' : '20–30 min (+ 5 min flat cool-down)';
    const rpe = onBetaBlocker ? 'Borg RPE 11–14 (Talk Test — HR disabled)' : `Borg RPE 12–13 | HR ${Math.round(hrMax * 0.64)}–${Math.round(hrMax * 0.76)} bpm`;

    return { startLow, startHigh, recSpeed, duration, spacing, rpe };
  }, [clinicalCap, age, selectedConditions, userVO2max, habitualActive, onBetaBlocker, hrMax]);

  // Future Goal Clinical Gap Analysis & Dynamic Week-by-Week Roadmap
  const goalPreset = useMemo(
    () => FUTURE_GOAL_PRESETS.find((g) => g.id === goalPresetId) || FUTURE_GOAL_PRESETS[0],
    [goalPresetId]
  );

  const handleSelectGoalPreset = (preset) => {
    setGoalPresetId(preset.id);
    if (preset.id !== 'custom') {
      setGoalIncline(preset.incline);
      setGoalSpeed(preset.speed);
      setGoalDuration(preset.duration);
      setGoalFrequency(preset.frequency);
    }
  };

  const goalAnalysis = useMemo(() => {
    const rawBio = calcBioenergetics(goalIncline, goalSpeed, weightKg, false);
    const safeTargetIncline = clinicalCap.noTreadmill ? 0 : Math.min(goalIncline, clinicalCap.maxCap);
    const isClinicallyCapped = clinicalCap.noTreadmill || goalIncline > clinicalCap.maxCap;
    const safeBio = calcBioenergetics(safeTargetIncline, goalSpeed, weightKg, false);

    // Sustainable fraction of VO2max depends on target duration
    const sustainableFrac = goalDuration <= 15 ? 0.90 : goalDuration <= 30 ? 0.80 : 0.72;
    const requiredVO2max = rawBio.acsmVO2 / sustainableFrac;
    const vo2Gap = Math.max(0, requiredVO2max - userVO2max);
    const vo2GainPctNeeded = (vo2Gap / Math.max(10, userVO2max)) * 100;

    // Starting baseline
    const startIncline = clinicalCap.noTreadmill ? 0 : prescription.startLow;
    const startSpeed = Math.min(goalSpeed, prescription.recSpeed || 3.5);
    const startDuration = Math.min(goalDuration, !habitualActive ? 15 : 20);

    // Progression rate: safer slower ramp for beginners, older adults, or high-cap restrictions
    const gradeStepPerBlock = !habitualActive || age >= 55 ? 1.0 : 1.5;
    const weeksPerGradeStep = !habitualActive || age >= 60 ? 2 : 1.5;

    const gradeDelta = Math.max(0, safeTargetIncline - startIncline);
    const speedDelta = Math.max(0, goalSpeed - startSpeed);

    const gradeRampWeeks = gradeDelta > 0 ? Math.ceil((gradeDelta / gradeStepPerBlock) * weeksPerGradeStep) : 0;
    const speedRampWeeks = speedDelta > 0 ? Math.ceil((speedDelta / 0.3) * 1.5) : 0;
    const aerobicAdaptWeeks = vo2GainPctNeeded > 0 ? Math.ceil(vo2GainPctNeeded * 0.75) : 0;
    const tendonFloorWeeks = safeTargetIncline >= 15 ? 12 : safeTargetIncline >= 10 ? 8 : 4;

    // Add 1 deload week per 4 active weeks
    const rawTotalWeeks = Math.max(tendonFloorWeeks, gradeRampWeeks + speedRampWeeks, aerobicAdaptWeeks, goalPreset.minWeeks || 6);
    const deloadCount = Math.floor(rawTotalWeeks / 4);
    const estimatedWeeks = clinicalCap.noTreadmill ? 0 : Math.min(28, Math.max(4, rawTotalWeeks + deloadCount));
    const exceeds28Weeks = rawTotalWeeks + deloadCount > 28;

    // Feasibility rating
    let feasibility = { status: 'optimal', label: 'Realistic & evidence-informed', color: 'emerald' };
    if (clinicalCap.noTreadmill) {
      feasibility = { status: 'blocked', label: 'Treadmill Contraindicated (Medical Lock)', color: 'rose' };
    } else if (isClinicallyCapped) {
      feasibility = { status: 'capped', label: `Exceeds Your Clinical Cap (Safe Limit ≤${clinicalCap.maxCap}%)`, color: 'rose' };
    } else if (screeningStatus.level === 'stop') {
      feasibility = { status: 'clearance', label: 'Requires Physician Clearance First', color: 'rose' };
    } else if (vo2GainPctNeeded > 28) {
      feasibility = { status: 'stretch', label: 'Long-Term Stretch Goal (+6–12 Months Aerobic Build)', color: 'amber' };
    } else if (age >= 60 && safeTargetIncline >= 15) {
      feasibility = { status: 'caution', label: 'Ambitious for Age 60+ (Gluteal & Balance Caution)', color: 'amber' };
    }

    // Build week-by-week trajectory (strictly alternating incline vs speed weeks + every 4th week deload)
    const weeks = [];
    if (!clinicalCap.noTreadmill && estimatedWeeks > 0) {
      let curG = startIncline;
      let curS = startSpeed;
      let curD = startDuration;

      const activeWeeksTotal = Math.max(1, estimatedWeeks - Math.floor(estimatedWeeks / 4));
      const gPerActiveWk = gradeDelta / Math.max(1, Math.round(activeWeeksTotal * 0.65));
      const sPerActiveWk = speedDelta / Math.max(1, Math.round(activeWeeksTotal * 0.35));
      const dPerActiveWk = Math.max(0, goalDuration - startDuration) / activeWeeksTotal;

      let activeIdx = 0;
      const gradeActiveCutoff = Math.max(1, Math.round(activeWeeksTotal * 0.65));

      for (let w = 1; w <= estimatedWeeks; w++) {
        const isDeload = w % 4 === 0 && w < estimatedWeeks;
        let phase = 'Phase 1: Base & Technique';
        if (w > estimatedWeeks * 0.75) phase = 'Phase 4: Goal Mastery';
        else if (w > estimatedWeeks * 0.5) phase = 'Phase 3: Speed & Stamina';
        else if (w > estimatedWeeks * 0.25) phase = 'Phase 2: Incline Build (Tendon Zone)';

        let wkG = curG;
        let wkS = curS;
        let wkD = curD;
        let focus = '';

        if (isDeload) {
          wkG = Math.max(0, Number((curG * 0.75).toFixed(1)));
          wkS = Number(curS.toFixed(1));
          wkD = Math.max(10, Math.round(curD * 0.8));
          focus = 'Recovery Deload (−20–25% load) for collagen synthesis & nervous system reset';
        } else {
          activeIdx += 1;
          if (w === estimatedWeeks) {
            wkG = safeTargetIncline;
            wkS = goalSpeed;
            wkD = goalDuration;
            focus = 'Goal Achievement Benchmark — Hands-free, fan cooling & 5–10 min flat cool-down';
          } else if (activeIdx <= gradeActiveCutoff && curG < safeTargetIncline) {
            curG = Math.min(safeTargetIncline, Number((curG + gPerActiveWk).toFixed(1)));
            curD = Math.min(goalDuration, Math.round(curD + dPerActiveWk));
            wkG = curG;
            wkS = curS;
            wkD = curD;
            focus = 'Grade Progression Week (Speed held steady to protect tendons)';
          } else {
            curS = Math.min(goalSpeed, Number((curS + sPerActiveWk).toFixed(1)));
            curD = Math.min(goalDuration, Math.round(curD + dPerActiveWk));
            wkG = curG;
            wkS = curS;
            wkD = curD;
            focus = 'Speed & Duration Progression Week (Grade held steady)';
          }
        }

        const wkBio = calcBioenergetics(wkG, wkS, weightKg, false);
        const wkDistKm = (wkS * wkD) / 60;
        const wkRiseM = Math.round(wkBio.verticalRisePerKm * wkDistKm);
        const wkKcal = Math.round(wkBio.kcalPerMin * wkD);
        // Model gradual projected VO2max adaptation across the plan
        const projectedVO2max = Number((userVO2max + Math.min(vo2Gap, userVO2max * 0.22) * (w / estimatedWeeks)).toFixed(1));

        weeks.push({
          week: w,
          label: `W${w}`,
          phase,
          isDeload,
          incline: Number(wkG.toFixed(1)),
          speed: Number(wkS.toFixed(1)),
          duration: wkD,
          sessions: wkG >= 10 ? Math.min(goalFrequency, 3) : goalFrequency,
          estVO2: Number(wkBio.acsmVO2.toFixed(1)),
          projectedVO2max,
          estMETs: Number(wkBio.acsmMETs.toFixed(1)),
          estKcal: wkKcal,
          verticalM: wkRiseM,
          focus
        });
      }
    }

    const sessionDistKm = (goalSpeed * goalDuration) / 60;
    const sessionKcal = Math.round(safeBio.kcalPerMin * goalDuration);
    const weeklyKcal = sessionKcal * goalFrequency;
    const sessionRiseM = Math.round(safeBio.verticalRisePerKm * sessionDistKm);
    const weeklyRiseM = sessionRiseM * goalFrequency;
    const weeklyFloors = Math.round(weeklyRiseM / 3.3);

    return {
      rawBio,
      safeBio,
      safeTargetIncline,
      isClinicallyCapped,
      requiredVO2max,
      vo2Gap,
      vo2GainPctNeeded,
      estimatedWeeks,
      exceeds28Weeks,
      feasibility,
      weeks,
      sessionDistKm,
      sessionKcal,
      weeklyKcal,
      sessionRiseM,
      weeklyRiseM,
      weeklyFloors,
      startIncline,
      startSpeed
    };
  }, [
    goalIncline, goalSpeed, goalDuration, goalFrequency, weightKg,
    clinicalCap, userVO2max, prescription, habitualActive, age,
    screeningStatus, goalPreset
  ]);

  const goalMilestones = useMemo(() => [
    {
      id: 'm_screen',
      title: 'Step 1: Medical Screening & Clearance Complete',
      detail: screeningStatus.level === 'clear' ? 'No red flags found in Module 1.' : 'Confirm physician guidance & respect active medication/condition caps.'
    },
    {
      id: 'm_readiness',
      title: 'Step 2: Pass Ankle, Calf & Balance Readiness Benchmarks',
      detail: 'Complete WBLT, Single-Leg Heel-Raise, 30-Sec Chair Stand, and SLS/TUG in Self-Tests.'
    },
    {
      id: 'm_base',
      title: `Step 3: Establish Pain-Free Base (${goalAnalysis.startIncline}% @ ${goalAnalysis.startSpeed.toFixed(1)} km/h)`,
      detail: 'Complete 3–4 consecutive weeks hands-free with zero next-morning Achilles stiffness.'
    },
    {
      id: 'm_tendon',
      title: 'Step 4: Cross the 12-Week Tendon Remodeling Threshold',
      detail: 'Maintain ≥36–48h between steep bouts + twice-weekly HSR calf & glute strength.'
    },
    {
      id: 'm_target',
      title: `Step 5: Achieve Future Goal (${goalAnalysis.safeTargetIncline}% @ ${goalSpeed.toFixed(1)} km/h × ${goalDuration} min)`,
      detail: `Hands-free form, active fan cooling (${Math.round(goalAnalysis.safeBio.internalHeatW)} W heat load), and 5–10 min flat 0% cool-down.`
    }
  ], [screeningStatus, goalAnalysis, goalSpeed, goalDuration]);

  // Current Zone Badge
  const zoneBadge = useMemo(() => {
    if (clinicalCap.noTreadmill) {
      return { label: 'Treadmill Contraindicated', color: 'bg-rose-600 text-white' };
    }
    if (inclinePct > clinicalCap.maxCap) {
      return { label: `Exceeds Clinical Cap (Max ${clinicalCap.maxCap}%)`, color: 'bg-rose-600 text-white' };
    }
    if (pctVO2max > 100) {
      return { label: 'Supramaximal (>100% VO2max)', color: 'bg-rose-600 text-white' };
    }
    if (vo2ReservePct >= 80) {
      return { label: 'Near-Maximal (≥80% VO2R)', color: 'bg-orange-600 text-white' };
    }
    if (vo2ReservePct >= 60) {
      return { label: 'Vigorous (60%–79% VO2R)', color: 'bg-amber-500 text-slate-950' };
    }
    if (vo2ReservePct >= 40) {
      return { label: 'Moderate Aerobic (40%–59% VO2R)', color: 'bg-emerald-600 text-white' };
    }
    return { label: 'Light / Warm-Up (<40% VO2R)', color: 'bg-sky-600 text-white' };
  }, [clinicalCap, inclinePct, pctVO2max, vo2ReservePct]);

  // Chart Data (0% to 25% at current speed)
  const chartData = useMemo(() => {
    const pts = [];
    for (let g = 0; g <= 25; g += 1) {
      const b = calcBioenergetics(g, speedKmh, weightKg, false);
      pts.push({
        grade: g,
        acsmVO2: Number(b.acsmVO2.toFixed(1)),
        minettiVO2: Number(b.minettiVO2.toFixed(1)),
        acsmMETs: Number(b.acsmMETs.toFixed(1))
      });
    }
    return pts;
  }, [speedKmh, weightKg]);

  const modLowVO2 = Number((3.5 + 0.4 * Math.max(5, userVO2max - 3.5)).toFixed(1));
  const modHighVO2 = Number((3.5 + 0.59 * Math.max(5, userVO2max - 3.5)).toFixed(1));

  // Readiness Evaluation
  const readinessEval = useMemo(() => {
    const wbltPass = age < 50 ? 10 : age < 60 ? 9.5 : age < 70 ? 8.0 : 6.5;
    const wbltStatus = readiness.wbltCm >= wbltPass ? 'pass' : readiness.wbltCm >= 7 ? 'borderline' : 'restrict';

    const slhrPass = age < 40 ? 25 : age < 60 ? 15 : 10;
    const slhrMin = Math.min(readiness.slhrLeft, readiness.slhrRight);
    const slhrDiff = Math.abs(readiness.slhrLeft - readiness.slhrRight);
    const slhrStatus = slhrMin >= slhrPass && slhrDiff <= 3 ? 'pass' : slhrMin >= slhrPass * 0.7 ? 'borderline' : 'restrict';

    const cstPass = age < 60 ? 22 : age < 70 ? (sex === 'male' ? 14 : 12) : sex === 'male' ? 12 : 10;
    const cstStatus = readiness.cstReps >= cstPass ? 'pass' : readiness.cstReps >= cstPass - 3 ? 'borderline' : 'restrict';

    const balStatus = readiness.slsSec < 5 || readiness.tugSec >= 13.5 ? 'restrict' : readiness.slsSec < 15 || readiness.tugSec >= 10 ? 'borderline' : 'pass';
    const footStatus = readiness.archPainFree && readiness.zeroMorningHeelPain ? 'pass' : 'restrict';

    return { wbltStatus, wbltPass, slhrStatus, slhrPass, slhrDiff, cstStatus, cstPass, balStatus, footStatus };
  }, [readiness, age, sex]);

  // Traffic-Light Evaluation
  const trafficResult = useMemo(() => {
    if (tlMorning === 'severe' || tlPain >= 5 || tlSystemic === 'redflag') {
      return {
        color: 'red',
        title: 'RED — Stop Steep Inclines & Seek Clinical Review',
        action: 'Rest from incline walking today. Significant morning tendon stiffness (>30 min), sharp pain (≥5/10), or systemic red flags indicate tissue overload or medical concern.'
      };
    }
    if (tlMorning === 'mild' || (tlPain >= 3 && tlPain <= 4) || tlSystemic === 'tired') {
      return {
        color: 'yellow',
        title: 'YELLOW — Modify Today (Hold or Drop Grade 4%–6%)',
        action: 'Reduce incline by 4%–6%, shorten duration by 30%, or take a 48–72h tendon recovery window with flat walking and gentle calf isometrics.'
      };
    }
    return {
      color: 'green',
      title: 'GREEN — Proceed as Planned',
      action: 'Tissues and systemic recovery look solid. Execute today’s planned incline session with a 5–10 min warm-up, fan cooling, and flat cool-down.'
    };
  }, [tlMorning, tlPain, tlSystemic]);

  const handleSaveTrafficLog = async () => {
    const activeUser = await ensureSignedIn();
    if (!activeUser) return;
    const checkInId = `${Date.now()}`;
    const docData = {
      ownerId: activeUser.uid,
      date: new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
      status: trafficResult.color,
      pain: Math.max(0, Math.min(10, Number(tlPain))),
      morning: tlMorning === 'mild' || tlMorning === 'severe' ? tlMorning : 'none',
      incline: Math.max(0, Math.min(25, Number(inclinePct))),
      createdAt: serverTimestamp()
    };
    try {
      setSyncStatus('saving');
      await setDoc(doc(db, 'checkIns', checkInId), docData);
      setSyncStatus('synced');
    } catch (err) {
      setSyncStatus('idle');
      handleFirestoreError(err, OperationType.CREATE, `checkIns/${checkInId}`);
    }
  };

  const handleClearTrafficLogs = async () => {
    const activeUser = await ensureSignedIn();
    if (!activeUser) return;
    try {
      setSyncStatus('saving');
      const batch = writeBatch(db);
      trafficLogs.forEach((l) => batch.delete(doc(db, 'checkIns', String(l.id))));
      await batch.commit();
      setSyncStatus('synced');
    } catch (err) {
      setSyncStatus('idle');
      handleFirestoreError(err, OperationType.DELETE, 'checkIns');
    }
  };

  // Toggle helpers
  const toggleArrayItem = (setter, id) => {
    setter((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleCondition = (id) => {
    if (id === 'healthy') {
      setSelectedConditions(['healthy']);
      return;
    }
    setSelectedConditions((prev) => {
      const withoutHealthy = prev.filter((x) => x !== 'healthy');
      const next = withoutHealthy.includes(id) ? withoutHealthy.filter((x) => x !== id) : [...withoutHealthy, id];
      return next.length === 0 ? ['healthy'] : next;
    });
  };

  // Theme classes — elevated layered clinical-athletic palette
  const bgPage = darkMode ? 'app-surface-dark text-slate-100' : 'app-surface-light text-slate-900';
  const cardCls = darkMode ? 'card-dark' : 'card-light';
  const subCardCls = darkMode
    ? 'bg-slate-800/55 border border-slate-700/55'
    : 'bg-slate-50/90 border border-slate-200/75';
  const mutedText = darkMode ? 'text-slate-400' : 'text-slate-500';

  const navItems = [
    { id: 'screening', label: '1. Safety Gate', short: 'Safety', icon: ShieldAlert },
    { id: 'analyzer', label: '2. Incline Analyzer', short: 'Analyzer', icon: Sliders },
    { id: 'goals', label: '3. Future Goal', short: 'Goals', icon: Target },
    { id: 'explorer', label: '4. Body Explorer', short: 'Body', icon: Activity },
    { id: 'readiness', label: '5. Self-Tests', short: 'Tests', icon: CheckCircle2 },
    { id: 'progression', label: '6. 16-Wk & Daily', short: 'Daily', icon: TrendingUp },
    { id: 'reference', label: '7. Clinical Hub', short: 'Hub', icon: BookOpen }
  ];

  const primaryNav = [
    { id: 'feed', label: 'Feed', short: 'Feed', icon: Activity },
    { id: 'record', label: 'Record', short: 'Record', icon: Play },
    { id: 'analyzer', label: 'Plan', short: 'Plan', icon: Sliders },
    { id: 'challenges', label: 'Challenges', short: 'Challenges', icon: Award },
    { id: 'profile', label: 'Profile', short: 'Profile', icon: User }
  ];
  const isSocialTab = ['feed', 'record', 'challenges', 'profile'].includes(activeTab);

  const selectedBodyPart = BODY_PARTS.find((p) => p.id === selectedPartId) || BODY_PARTS[0];

  const totalLoggedRiseM = workoutLogs.reduce((acc, w) => acc + (w.verticalM || 0), 0);
  const totalLoggedKcal = workoutLogs.reduce((acc, w) => acc + (w.kcal || 0), 0);

  return (
    <div className={`min-h-screen transition-colors duration-300 ${bgPage} pb-20 md:pb-10`}>
      {/* ====================================================================
          TOP HEADER & SEGMENTED NAVIGATION
         ==================================================================== */}
      <header
        className={`sticky top-0 z-30 backdrop-blur-xl border-b transition-colors ${
          darkMode
            ? 'bg-[#070c16]/80 border-slate-800/80 shadow-[0_1px_0_rgba(255,255,255,0.03)]'
            : 'bg-white/82 border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)]'
        }`}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-5 py-2.5 flex items-center justify-between gap-2">
          <button
            onClick={() => setShowWelcome(true)}
            title="Show overview banner"
            className="flex items-center gap-2.5 min-w-0 pr-2 rounded-xl text-left cursor-pointer group focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/60"
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-[#f4511e] to-[#ff8a3d] flex items-center justify-center text-white shadow-md shadow-orange-600/25 shrink-0 transition-transform group-hover:scale-105">
              <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-extrabold tracking-tight leading-tight flex items-center gap-2 truncate">
                InclineIQ
                <span className="hidden sm:inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#f4511e]/12 text-[#c2410c] dark:text-orange-300 border border-[#f4511e]/25">
                  Climb Club
                </span>
              </h1>
              <p className={`hidden sm:block text-[11px] truncate ${mutedText}`}>Climb more. Guess less. Incline walking, together.</p>
            </div>
          </button>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Active Cap Indicator — ALWAYS visible on mobile & desktop for safety */}
            <button
              onClick={() => setActiveTab('screening')}
              title="View suggested grade range"
              className={`flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold px-2.5 sm:px-3 py-1.5 rounded-full border cursor-pointer transition whitespace-nowrap ${
                clinicalCap.noTreadmill || clinicalCap.maxCap === 0
                  ? 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/30 hover:bg-rose-500/20'
                  : clinicalCap.maxCap < 25
                  ? 'bg-amber-500/12 text-amber-800 dark:text-amber-300 border-amber-500/30 hover:bg-amber-500/20'
                  : 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/20'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  clinicalCap.noTreadmill || clinicalCap.maxCap === 0
                    ? 'bg-rose-500'
                    : clinicalCap.maxCap < 25
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
                }`}
              />
              <span className="hidden sm:inline">{clinicalCap.noTreadmill ? 'No Treadmill' : `Suggested ≤${clinicalCap.maxCap}%`}</span>
              <span className="sm:hidden">{clinicalCap.noTreadmill ? 'Lock' : `≤${clinicalCap.maxCap}%`}</span>
            </button>

            {/* Quick Search / Command Palette Trigger */}
            <button
              onClick={() => setShowPalette(true)}
              aria-label="Quick search (Ctrl+K)"
              title="Quick Jump (⌘K / Ctrl+K)"
              className={`hidden sm:flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1.5 rounded-xl border transition cursor-pointer ${
                darkMode
                  ? 'bg-slate-800/80 border-slate-700/80 text-slate-300 hover:bg-slate-700'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100 shadow-xs'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              <kbd className="text-[10px] opacity-70 font-mono">⌘K</kbd>
            </button>

            {/* Install App button (shown automatically when browser supports PWA install) */}
            {installPrompt && (
              <button
                onClick={handleInstallApp}
                className="hidden sm:flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Install App
              </button>
            )}

            {/* Global Metric / Imperial Toggle */}
            <button
              onClick={() => setUnitSystem((u) => (u === 'metric' ? 'imperial' : 'metric'))}
              aria-label={`Switch units (currently ${unitSystem})`}
              title="Toggle Metric (kg/km/m) / Imperial (lbs/mph/ft)"
              className={`hidden min-[420px]:block text-[11px] font-bold px-2.5 py-1.5 rounded-xl border transition cursor-pointer ${
                darkMode
                  ? 'bg-slate-800/80 border-slate-700/80 text-slate-200 hover:bg-slate-700'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100 shadow-xs'
              }`}
            >
              {unitSystem === 'metric' ? 'km/kg' : 'mi/lb'}
            </button>

            <button
              onClick={() => setShowPrintModal(true)}
              aria-label="Print or Export Summary"
              title="Print / Export Personal Summary"
              className="hidden sm:flex items-center gap-1.5 text-xs font-semibold px-2.5 sm:px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#f4511e] to-[#ff8a3d] hover:from-indigo-500 hover:to-blue-500 text-white shadow-sm shadow-indigo-600/20 transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden lg:inline">Export Summary</span>
            </button>

            <button
              onClick={handleResetAllData}
              aria-label="Reset all saved data"
              title="Reset all saved data"
              className={`hidden sm:flex p-2 rounded-xl border transition cursor-pointer ${
                darkMode
                  ? 'bg-slate-800/80 border-slate-700/80 text-slate-300 hover:text-rose-400 hover:border-rose-500/40'
                  : 'bg-white border-slate-200 text-slate-600 hover:text-rose-600 hover:border-rose-300 shadow-xs'
              }`}
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              onClick={() => setDarkMode(!darkMode)}
              aria-label="Toggle Theme"
              title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className={`p-2 rounded-xl border transition cursor-pointer ${
                darkMode
                  ? 'bg-slate-800/80 border-slate-700/80 text-amber-300 hover:bg-slate-700'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100 shadow-xs'
              }`}
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <AuthHeaderButton
              user={user}
              syncStatus={syncStatus}
              onSignIn={handleSignInClick}
              onSignOut={handleSignOutClick}
              darkMode={darkMode}
            />
          </div>
        </div>

        {/* Desktop Floating Segmented Pill Navigation */}
        <div className="hidden md:block max-w-7xl mx-auto px-5 pb-2.5 overflow-x-auto no-scrollbar">
          <div
            className={`inline-flex items-center gap-1 p-1 rounded-2xl border min-w-max ${
              darkMode
                ? 'bg-slate-900/80 border-slate-800/90'
                : 'bg-slate-100/90 border-slate-200/80'
            }`}
          >
            {[...primaryNav, ...navItems.filter((n) => n.id !== 'analyzer')].map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all duration-150 cursor-pointer ${
                    isActive
                      ? darkMode
                        ? 'bg-slate-800 text-white shadow-sm shadow-black/40 border border-slate-700/80'
                        : 'bg-white text-slate-900 shadow-sm border border-slate-200/80'
                      : darkMode
                      ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 border border-transparent'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/60 border border-transparent'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#f4511e]' : ''}`} />
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* ====================================================================
          MAIN CONTENT CONTAINER
         ==================================================================== */}
      <main className="max-w-7xl mx-auto px-3 sm:px-5 py-4 sm:py-6 space-y-5 sm:space-y-6">
        {/* Flagship Editorial Hero Banner (Skippable) */}
        {showWelcome && !isSocialTab && (
          <section className="relative overflow-hidden rounded-3xl border border-slate-800/80 bg-[#0b1220] text-white shadow-xl shadow-slate-950/20">
            <img
              src={inclineHeroImg}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover object-right opacity-85 select-none pointer-events-none"
            />
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(95deg, rgba(7,12,22,0.96) 0%, rgba(7,12,22,0.88) 48%, rgba(7,12,22,0.30) 100%)'
              }}
            />

            <div className="relative p-5 sm:p-8 flex flex-col gap-5">
              <div className="flex items-start justify-between gap-4">
                <div className="max-w-xl space-y-2.5">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-400">
                    ACSM • FRIEND 2022 • AHA/ACC • IWGDF
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-[1.12] text-white">
                    Train uphill smarter, safer, and grounded in physiology.
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-lg">
                    Personalize your safe treadmill grade, simulate live metabolic and heat load, plan a multi-week progression, and walk with the built-in gym timer.
                  </p>
                </div>

                <button
                  onClick={() => setShowWelcome(false)}
                  aria-label="Dismiss welcome banner"
                  className="shrink-0 p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 transition cursor-pointer backdrop-blur-sm"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Action Buttons & Clinical Scope Strip */}
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  onClick={() => {
                    setActiveTab('screening');
                    setShowWelcome(false);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 shadow-lg shadow-emerald-950/30 transition cursor-pointer"
                >
                  Start Safety Gate <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => {
                    setActiveTab('analyzer');
                    setShowWelcome(false);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-white/12 hover:bg-white/20 text-white border border-white/15 text-xs font-bold flex items-center gap-1.5 backdrop-blur-sm transition cursor-pointer"
                >
                  <Sliders className="w-3.5 h-3.5" /> Open Live Analyzer
                </button>

                <div className="hidden lg:flex items-center gap-4 ml-auto text-[11px] font-semibold text-slate-300/90">
                  <span><strong className="text-white metric-num">24</strong> Conditions</span>
                  <span className="w-1 h-1 rounded-full bg-slate-500" />
                  <span><strong className="text-white metric-num">7</strong> Meds Screened</span>
                  <span className="w-1 h-1 rounded-full bg-slate-500" />
                  <span><strong className="text-white metric-num">10</strong> Myokines Mapped</span>
                </div>
              </div>

              {/* One-Click Demo Personas */}
              <div className="pt-3 border-t border-white/10 flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold text-slate-400 mr-1">Preview persona:</span>
                {DEMO_PERSONAS.map((persona) => (
                  <button
                    key={persona.id}
                    onClick={() => handleApplyPersona(persona)}
                    className="flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1.5 rounded-full bg-white/8 hover:bg-white/16 border border-white/15 text-slate-100 transition cursor-pointer backdrop-blur-sm"
                  >
                    <Users className="w-3 h-3 text-emerald-400" />
                    <span>{persona.label}</span>
                    <span className="hidden sm:inline text-slate-400 font-normal">• {persona.desc}</span>
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        <AuthNoticeBanner
          authError={authError}
          onDismiss={() => setAuthError('')}
          darkMode={darkMode}
        />

        {/* Active module panel wrapper for smooth tab fade-slide animation */}
        <div key={activeTab} className="panel-enter space-y-5 sm:space-y-6">
        {activeTab === 'feed' && (
          <FeedScreen workoutLogs={workoutLogs} user={user} darkMode={darkMode}
            onNavigate={setActiveTab} onRecord={() => setActiveTab('record')} />
        )}
        {activeTab === 'record' && (
          <RecordScreen darkMode={darkMode} inclinePct={inclinePct} setInclinePct={setInclinePct}
            speedKmh={speedKmh} setSpeedKmh={setSpeedKmh} bio={bio} pctVO2max={pctVO2max}
            clinicalCap={clinicalCap} screeningStatus={screeningStatus}
            onOpenGuided={() => setShowGuidedWalk(true)} onSaveActivity={handleSaveActivity}
            onNavigate={setActiveTab} />
        )}
        {activeTab === 'challenges' && (
          <ChallengesScreen workoutLogs={workoutLogs} darkMode={darkMode}
            onRecord={() => setActiveTab('record')} />
        )}
        {activeTab === 'profile' && (
          <ProfileScreen workoutLogs={workoutLogs} user={user} darkMode={darkMode}
            onNavigate={setActiveTab} onRecord={() => setActiveTab('record')} />
        )}

        {/* ==================================================================
            MODULE 1: SAFETY & MEDICATION PRE-SCREENING GATE
           ================================================================== */}
        {activeTab === 'screening' && (
          <div className="space-y-6">
            {/* Dynamic ACSM Status Banner */}
            <div className={`rounded-2xl p-5 border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
              screeningStatus.level === 'stop'
                ? 'bg-rose-500/10 border-rose-500/40 text-rose-700 dark:text-rose-300'
                : screeningStatus.level === 'caution'
                ? 'bg-amber-500/10 border-amber-500/40 text-amber-800 dark:text-amber-300'
                : 'bg-emerald-500/10 border-emerald-500/40 text-emerald-800 dark:text-emerald-300'
            }`}>
              <div className="flex items-start gap-3">
                {screeningStatus.level === 'stop' ? (
                  <XCircle className="w-6 h-6 shrink-0 mt-0.5 text-rose-500" />
                ) : screeningStatus.level === 'caution' ? (
                  <AlertTriangle className="w-6 h-6 shrink-0 mt-0.5 text-amber-500" />
                ) : (
                  <CheckCircle2 className="w-6 h-6 shrink-0 mt-0.5 text-emerald-500" />
                )}
                <div>
                  <h2 className="font-bold text-base">{screeningStatus.title}</h2>
                  <p className="text-sm opacity-90 mt-1">{screeningStatus.desc}</p>
                </div>
              </div>
              <button
                onClick={() => setActiveTab('analyzer')}
                className="shrink-0 flex items-center gap-1 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition cursor-pointer"
              >
                Go to Analyzer <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Step A: Activity & Symptoms */}
              <section className={`rounded-2xl p-5 space-y-5 ${cardCls}`}>
                <div className="flex items-center gap-2">
                  <Stethoscope className="w-5 h-5 text-indigo-500" />
                  <h3 className="font-bold text-base">Step A: ACSM Activity & Symptom Check</h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className={`p-3.5 rounded-xl ${subCardCls}`}>
                    <p className="text-xs font-semibold mb-2">Habitual Activity (≥30 min, ≥3d/wk, ≥3 mo)?</p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setHabitualActive(true)}
                        className={`flex-1 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                          habitualActive ? 'bg-emerald-600 text-white' : darkMode ? 'bg-slate-700 text-slate-300' : 'bg-white border border-slate-300 text-slate-700'
                        }`}
                      >
                        Regularly Active
                      </button>
                      <button
                        onClick={() => setHabitualActive(false)}
                        className={`flex-1 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                          !habitualActive ? 'bg-amber-500 text-slate-950' : darkMode ? 'bg-slate-700 text-slate-300' : 'bg-white border border-slate-300 text-slate-700'
                        }`}
                      >
                        Inactive / Beginner
                      </button>
                    </div>
                  </div>

                  <div className={`p-3.5 rounded-xl ${subCardCls}`}>
                    <p className="text-xs font-semibold mb-2">Known CV, Metabolic (Diabetes), or Renal Disease?</p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setKnownDisease(false)}
                        className={`flex-1 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                          !knownDisease ? 'bg-emerald-600 text-white' : darkMode ? 'bg-slate-700 text-slate-300' : 'bg-white border border-slate-300 text-slate-700'
                        }`}
                      >
                        No
                      </button>
                      <button
                        onClick={() => setKnownDisease(true)}
                        className={`flex-1 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                          knownDisease ? 'bg-rose-600 text-white' : darkMode ? 'bg-slate-700 text-slate-300' : 'bg-white border border-slate-300 text-slate-700'
                        }`}
                      >
                        Yes
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold mb-2 text-rose-500">Red-Flag Symptoms (Check any that apply):</p>
                  <div className="space-y-2">
                    {RED_FLAG_SYMPTOMS.map((sym) => {
                      const checked = selectedSymptoms.includes(sym.id);
                      return (
                        <label
                          key={sym.id}
                          className={`flex items-start gap-2.5 p-2.5 rounded-xl cursor-pointer border transition ${
                            checked
                              ? 'bg-rose-500/10 border-rose-500/40'
                              : darkMode
                              ? 'bg-slate-800/40 border-slate-800 hover:border-slate-700'
                              : 'bg-slate-50 border-slate-200/70 hover:border-slate-300'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleArrayItem(setSelectedSymptoms, sym.id)}
                            className="mt-0.5 accent-rose-600 w-4 h-4"
                          />
                          <span className="text-xs leading-snug">{sym.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </section>

              {/* Step B: Medication Interaction Checker */}
              <section className={`rounded-2xl p-5 space-y-4 ${cardCls}`}>
                <div className="flex items-center gap-2">
                  <Pill className="w-5 h-5 text-indigo-500" />
                  <h3 className="font-bold text-base">Step B: Medication Interaction Checker</h3>
                </div>
                <p className={`text-xs ${mutedText}`}>
                  Select any current medications. Active pharmacological alerts and hard safety locks automatically sync to your Analyzer prescription.
                </p>

                <div className="space-y-2.5">
                  {MEDICATIONS.map((med) => {
                    const checked = selectedMeds.includes(med.id);
                    return (
                      <div
                        key={med.id}
                        className={`p-3 rounded-xl border transition ${
                          checked
                            ? med.hardLock
                              ? 'bg-rose-500/15 border-rose-500/50'
                              : 'bg-amber-500/10 border-amber-500/40'
                            : darkMode
                            ? 'bg-slate-800/40 border-slate-800'
                            : 'bg-slate-50 border-slate-200/70'
                        }`}
                      >
                        <label className="flex items-start gap-2.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleArrayItem(setSelectedMeds, med.id)}
                            className="mt-0.5 accent-indigo-600 w-4 h-4"
                          />
                          <div className="flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold">{med.name}</span>
                              {med.hardLock && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-600 text-white">
                                  0% HARD LOCK
                                </span>
                              )}
                            </div>
                            <p className={`text-[11px] ${mutedText}`}>{med.examples}</p>
                            {checked && (
                              <p className="text-xs mt-1.5 font-medium leading-relaxed text-amber-700 dark:text-amber-300">
                                {med.alert}
                              </p>
                            )}
                          </div>
                        </label>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* Step C: Health Conditions Multi-Select */}
            <section className={`rounded-2xl p-5 space-y-4 ${cardCls}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Heart className="w-5 h-5 text-indigo-500" />
                  <h3 className="font-bold text-base">Step C: Health Conditions & Orthopedic Caps</h3>
                </div>
                <span className={`text-xs font-semibold px-3 py-1 rounded-full ${
                  clinicalCap.noTreadmill || clinicalCap.maxCap === 0
                    ? 'bg-rose-500/15 text-rose-500'
                    : 'bg-indigo-500/15 text-indigo-500'
                }`}>
                  Strictest Active Cap: {clinicalCap.noTreadmill ? 'NO TREADMILL' : `≤${clinicalCap.maxCap}%`}
                </span>
              </div>
              <p className={`text-xs ${mutedText}`}>
                Select all that apply. If multiple conditions are chosen, InclineIQ automatically enforces the strictest (lowest) safe incline ceiling.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {HEALTH_CONDITIONS.map((cond) => {
                  const active = selectedConditions.includes(cond.id);
                  return (
                    <button
                      key={cond.id}
                      onClick={() => toggleCondition(cond.id)}
                      className={`text-left p-3 rounded-xl border transition cursor-pointer ${
                        active
                          ? cond.hardLock
                            ? 'bg-rose-500/15 border-rose-500/60'
                            : cond.id === 'healthy'
                            ? 'bg-emerald-500/15 border-emerald-500/60'
                            : 'bg-indigo-500/15 border-indigo-500/60'
                          : darkMode
                          ? 'bg-slate-800/40 border-slate-800 hover:border-slate-700'
                          : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold leading-snug">{cond.name}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                          cond.noTreadmill || cond.cap === 0
                            ? 'bg-rose-600 text-white'
                            : cond.cap <= 5
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-emerald-600/20 text-emerald-600 dark:text-emerald-400'
                        }`}>
                          {cond.noTreadmill ? 'LOCK' : cond.id === 'healthy' ? 'No Cap' : `≤${cond.cap}%`}
                        </span>
                      </div>
                      <p className={`text-[11px] mt-1 ${mutedText}`}>{cond.target}</p>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* ==================================================================
            MODULE 2: PERSONAL INCLINE ANALYZER & LIVE BIOENERGETIC SIMULATOR
           ================================================================== */}
        {activeTab === 'analyzer' && (
          <div className="space-y-6">
            {/* Pediatric / Clinical Hard Lock Alerts */}
            {age < 12 && (
              <div className="rounded-2xl p-4 bg-rose-500/15 border border-rose-500/40 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                <div className="text-xs">
                  <p className="font-bold text-rose-600 dark:text-rose-400">Pediatric Safety Alert (Age &lt;12)</p>
                  <p className="mt-0.5">Avoid steep motorized treadmills. High risk of calcaneal apophysitis (Sever’s disease) and severe pediatric treadmill belt friction burns.</p>
                </div>
              </div>
            )}

            {clinicalCap.reasons.length > 0 && (
              <div className="rounded-2xl p-4 bg-amber-500/10 border border-amber-500/40 flex items-start gap-3">
                <Lock className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <div className="text-xs space-y-1">
                  <p className="font-bold text-amber-700 dark:text-amber-300">
                    Active Clinical Ceiling: {clinicalCap.noTreadmill ? 'TREADMILL CONTRAINDICATED' : `Max ≤${clinicalCap.maxCap}% Incline`}
                  </p>
                  <ul className="list-disc pl-4 space-y-0.5 opacity-90">
                    {clinicalCap.reasons.map((r, i) => <li key={i}>{r}</li>)}
                  </ul>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* LEFT COLUMN: Profile & Simulator Controls */}
              <div className="lg:col-span-5 space-y-5">
                {/* Profile Card */}
                <section className={`rounded-2xl p-5 space-y-4 ${cardCls}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <User className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                      <h3 className="font-bold text-base truncate">Your Physiological Profile</h3>
                    </div>
                    <button
                      onClick={() => {
                        setCustomVO2(String(friendMedianVO2));
                      }}
                      className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Use FRIEND ({friendMedianVO2})
                    </button>
                  </div>

                  {/* Age & Sex */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold flex justify-between mb-1">
                        <span>Age</span>
                        <span className="text-indigo-600 dark:text-indigo-400 font-bold">{age} yrs</span>
                      </label>
                      <input
                        type="range"
                        min={8}
                        max={89}
                        value={age}
                        onChange={(e) => setAge(Number(e.target.value))}
                        className="w-full accent-indigo-600"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold block mb-1">Biological Sex</label>
                      <div className="flex gap-1.5">
                        {['male', 'female'].map((s) => (
                          <button
                            key={s}
                            onClick={() => setSex(s)}
                            className={`flex-1 py-1.5 rounded-lg text-xs font-semibold capitalize transition cursor-pointer ${
                              sex === s ? 'bg-indigo-600 text-white' : darkMode ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Weight */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-semibold">Body Weight</label>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                          {fmtWeight(weightKg)}
                        </span>
                        <button
                          onClick={() => setUnitSystem(unitSystem === 'metric' ? 'imperial' : 'metric')}
                          className={`text-[10px] px-2 py-0.5 rounded border cursor-pointer ${darkMode ? 'border-slate-700 bg-slate-800' : 'border-slate-300 bg-slate-100'}`}
                        >
                          Use {unitSystem === 'metric' ? 'lbs/mph' : 'kg/km'}
                        </button>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={35}
                      max={150}
                      value={weightKg}
                      onChange={(e) => setWeightKg(Number(e.target.value))}
                      className="w-full accent-indigo-600"
                    />
                  </div>

                  {/* Fitness Tier & Custom VO2max */}
                  <div className="space-y-2">
                    <label className="text-xs font-semibold block">Fitness Level (VO2max: {userVO2max.toFixed(1)} mL/kg/min)</label>
                    <select
                      value={fitnessTierId}
                      onChange={(e) => {
                        setFitnessTierId(e.target.value);
                        setCustomVO2('');
                      }}
                      className={`w-full text-xs p-2.5 rounded-xl border ${darkMode ? 'bg-slate-800 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'}`}
                    >
                      {FITNESS_TIERS.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label} ({t.range})
                        </option>
                      ))}
                    </select>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        placeholder={`Custom VO2max (FRIEND Median: ${friendMedianVO2})`}
                        value={customVO2}
                        onChange={(e) => setCustomVO2(e.target.value)}
                        className={`flex-1 text-xs p-2 rounded-xl border ${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                      />
                      {customVO2 && (
                        <button
                          onClick={() => setCustomVO2('')}
                          className="text-xs px-2.5 py-2 rounded-xl bg-slate-500/20 hover:bg-slate-500/30 cursor-pointer"
                        >
                          Reset
                        </button>
                      )}
                    </div>
                  </div>
                </section>

                {/* Treadmill Simulator Controls */}
                <section className={`rounded-2xl p-5 space-y-4 ${cardCls}`}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Sliders className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                      <h3 className="font-bold text-base">Live Treadmill Simulator</h3>
                    </div>
                    <button
                      onClick={() => setShowGuidedWalk(true)}
                      disabled={clinicalCap.noTreadmill}
                      className={`flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl transition ${
                        clinicalCap.noTreadmill
                          ? 'bg-slate-500/20 text-slate-400 cursor-not-allowed'
                          : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm cursor-pointer'
                      }`}
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      Guided Walk
                    </button>
                  </div>

                  {/* Live Tilting Treadmill Ramp SVG */}
                  <TreadmillRampPreview
                    inclinePct={inclinePct}
                    angleDeg={bio.angleDeg}
                    speedKmh={speedKmh}
                    maxCap={clinicalCap.maxCap}
                    noTreadmill={clinicalCap.noTreadmill}
                    darkMode={darkMode}
                    unitSystem={unitSystem}
                  />

                  {/* Quick Presets */}
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      onClick={() => { setInclinePct(prescription.startLow); setSpeedKmh(prescription.recSpeed || 3.5); }}
                      className="text-[11px] font-semibold px-2.5 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/25 cursor-pointer"
                    >
                      My Safe Start
                    </button>
                    <button
                      onClick={() => { setInclinePct(goalAnalysis.safeTargetIncline); setSpeedKmh(goalSpeed); setTargetMode('duration'); setTargetDurationMin(goalDuration); }}
                      className="text-[11px] font-semibold px-2.5 py-1.5 rounded-lg bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-500/25 cursor-pointer"
                    >
                      My Future Goal ({goalAnalysis.safeTargetIncline}%)
                    </button>
                    <button
                      onClick={() => { setInclinePct(12); setSpeedKmh(4.8); setTargetMode('duration'); setTargetDurationMin(30); }}
                      className="text-[11px] font-semibold px-2.5 py-1.5 rounded-lg bg-sky-500/15 text-sky-700 dark:text-sky-300 hover:bg-sky-500/25 cursor-pointer"
                    >
                      12-3-30 (12% @ {fmtSpeed(4.8)})
                    </button>
                    <button
                      onClick={() => { setInclinePct(20); setSpeedKmh(5.4); setTargetMode('distance'); setTargetDistanceKm(1); }}
                      className="text-[11px] font-semibold px-2.5 py-1.5 rounded-lg bg-rose-500/15 text-rose-700 dark:text-rose-400 hover:bg-rose-500/25 cursor-pointer"
                    >
                      20% Climb ({fmtSpeed(5.4)})
                    </button>
                    <button
                      onClick={() => { setInclinePct(10); setSpeedKmh(3.0); }}
                      className="text-[11px] font-semibold px-2.5 py-1.5 rounded-lg bg-amber-500/15 text-amber-800 dark:text-amber-300 hover:bg-amber-500/25 cursor-pointer"
                    >
                      Knee OA Slow (10% @ {fmtSpeed(3.0)})
                    </button>
                  </div>

                  {/* Incline Slider with red-shaded unsafe track */}
                  <div>
                    <div className="flex justify-between text-xs font-semibold mb-1.5">
                      <span>Treadmill Incline</span>
                      <span className={`font-bold ${clinicalCap.noTreadmill || inclinePct > clinicalCap.maxCap ? 'text-rose-600 dark:text-rose-400' : 'text-indigo-600 dark:text-indigo-400'}`}>
                        {inclinePct.toFixed(1)}% ({bio.angleDeg.toFixed(1)}°)
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={25}
                      step={0.5}
                      value={inclinePct}
                      onChange={(e) => setInclinePct(Number(e.target.value))}
                      style={getCappedSliderStyle(inclinePct, clinicalCap.maxCap, clinicalCap.noTreadmill, darkMode)}
                      className="w-full incline-slider"
                      aria-label="Treadmill incline percentage"
                    />
                    <div className="flex justify-between text-[10px] mt-1 opacity-75">
                      <span>0%</span>
                      {clinicalCap.maxCap < 25 && (
                        <span className="text-rose-600 dark:text-rose-400 font-semibold">
                          Red zone &gt; {clinicalCap.noTreadmill ? '0%' : `${clinicalCap.maxCap}%`} (capped)
                        </span>
                      )}
                      <span>25%</span>
                    </div>
                  </div>

                  {/* Speed Slider */}
                  <div>
                    <div className="flex justify-between text-xs font-semibold mb-1">
                      <span>Walking Speed</span>
                      <span className="text-indigo-600 dark:text-indigo-400 font-bold">
                        {fmtSpeed(speedKmh)} <span className={`font-normal ${mutedText}`}>({unitSystem === 'metric' ? `${(speedKmh * 0.621371).toFixed(1)} mph` : `${speedKmh.toFixed(1)} km/h`})</span>
                      </span>
                    </div>
                    <input
                      type="range"
                      min={2.0}
                      max={6.0}
                      step={0.1}
                      value={speedKmh}
                      onChange={(e) => setSpeedKmh(Number(e.target.value))}
                      className="w-full accent-indigo-600"
                    />
                  </div>

                  {/* Session Target */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex gap-1">
                      <button
                        onClick={() => setTargetMode('distance')}
                        className={`flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${targetMode === 'distance' ? 'bg-indigo-600 text-white' : darkMode ? 'bg-slate-800' : 'bg-slate-100'}`}
                      >
                        Distance (km)
                      </button>
                      <button
                        onClick={() => setTargetMode('duration')}
                        className={`flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${targetMode === 'duration' ? 'bg-indigo-600 text-white' : darkMode ? 'bg-slate-800' : 'bg-slate-100'}`}
                      >
                        Time (min)
                      </button>
                    </div>
                    {targetMode === 'distance' ? (
                      <input
                        type="number"
                        step={0.5}
                        min={0.5}
                        max={20}
                        value={targetDistanceKm}
                        onChange={(e) => setTargetDistanceKm(Math.max(0.1, Number(e.target.value)))}
                        className={`text-xs p-1.5 rounded-lg border text-center font-bold ${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                      />
                    ) : (
                      <input
                        type="number"
                        step={5}
                        min={5}
                        max={120}
                        value={targetDurationMin}
                        onChange={(e) => setTargetDurationMin(Math.max(1, Number(e.target.value)))}
                        className={`text-xs p-1.5 rounded-lg border text-center font-bold ${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                      />
                    )}
                  </div>

                  {/* Handrail Toggle */}
                  <div className={`p-3 rounded-xl border ${handrailLeaning ? 'bg-amber-500/10 border-amber-500/40' : subCardCls}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold">Handrail Form</span>
                      <button
                        onClick={() => setHandrailLeaning(!handrailLeaning)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                          handrailLeaning ? 'bg-amber-500 text-slate-950' : 'bg-emerald-600 text-white'
                        }`}
                      >
                        {handrailLeaning ? 'Leaning on Rails (−32% Burn)' : 'Hands-Free (Proper Form)'}
                      </button>
                    </div>
                    {handrailLeaning && (
                      <p className="text-[11px] text-amber-800 dark:text-amber-300 mt-1.5">
                        Leaning backward on handrails cuts calorie burn by ~32% (from {bio.rawKcalPerMin.toFixed(1)} to {bio.kcalPerMin.toFixed(1)} kcal/min) and blunts frontoparietal brain engagement. Lower incline or speed instead.
                      </p>
                    )}
                  </div>
                </section>
              </div>

              {/* RIGHT COLUMN: Prescription, Live Bioenergetics & Chart */}
              <div className="lg:col-span-7 space-y-5">
                {/* Safe Starting Prescription Card */}
                <section className={`rounded-2xl p-5 ${cardCls} border-l-4 border-l-emerald-500`}>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <h3 className="font-bold text-base flex items-center gap-2">
                      <Award className="w-5 h-5 text-emerald-500" />
                      Your Recommended Starting Prescription
                    </h3>
                    <span className={`text-xs font-bold px-3 py-1 rounded-full ${zoneBadge.color}`}>
                      Current Sim: {zoneBadge.label}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className={`p-3 rounded-xl ${subCardCls}`}>
                      <p className={`text-[11px] ${mutedText}`}>Safe Start Incline</p>
                      <p className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
                        {clinicalCap.noTreadmill ? '0% (Offload)' : `${prescription.startLow}%–${prescription.startHigh}%`}
                      </p>
                    </div>
                    <div className={`p-3 rounded-xl ${subCardCls}`}>
                      <p className={`text-[11px] ${mutedText}`}>Target Speed</p>
                      <p className="text-lg font-extrabold text-indigo-600 dark:text-indigo-400">
                        {prescription.recSpeed > 0 ? fmtSpeed(prescription.recSpeed) : 'N/A'}
                      </p>
                    </div>
                    <div className={`p-3 rounded-xl ${subCardCls}`}>
                      <p className={`text-[11px] ${mutedText}`}>Session Duration</p>
                      <p className="text-xs font-bold mt-1">{prescription.duration}</p>
                    </div>
                    <div className={`p-3 rounded-xl ${subCardCls}`}>
                      <p className={`text-[11px] ${mutedText}`}>Weekly Spacing</p>
                      <p className="text-xs font-bold mt-1">{prescription.spacing}</p>
                    </div>
                  </div>
                  <p className={`text-xs mt-3 font-medium ${mutedText}`}>
                    <strong className={darkMode ? 'text-slate-200' : 'text-slate-800'}>Intensity Target:</strong> {prescription.rpe}
                  </p>
                  <div className="mt-3 pt-3 border-t border-slate-200/70 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs">
                      <span className={mutedText}>Active Future Goal: </span>
                      <strong className="text-indigo-600 dark:text-indigo-400">{goalPreset.title} ({goalAnalysis.safeTargetIncline}% @ {fmtSpeed(goalSpeed)})</strong>
                      <span className={mutedText}> — Est. {goalAnalysis.estimatedWeeks} wks</span>
                    </p>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => setShowGuidedWalk(true)}
                        disabled={clinicalCap.noTreadmill}
                        className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer disabled:opacity-40"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" /> Start Walk Timer
                      </button>
                      <button
                        onClick={() => setActiveTab('goals')}
                        className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        Goal Plan <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </section>

                {/* Live Bioenergetic Metrics Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className={`rounded-2xl p-4 card-interactive flex flex-col justify-between ${cardCls}`}>
                    <div className="flex items-center justify-between gap-2">
                      <p className={`text-[11px] font-semibold ${mutedText}`}>ACSM METs</p>
                      <span className="p-1.5 rounded-lg bg-indigo-500/12 text-indigo-600 dark:text-indigo-400">
                        <Activity className="w-3.5 h-3.5" />
                      </span>
                    </div>
                    <p className="metric-num text-2xl font-extrabold text-indigo-600 dark:text-indigo-400 mt-1.5">{bio.acsmMETs.toFixed(1)}</p>
                    <p className={`text-[11px] mt-0.5 ${mutedText}`}>Minetti: <strong className={darkMode ? 'text-slate-300' : 'text-slate-700'}>{bio.minettiMETs.toFixed(1)}</strong></p>
                  </div>

                  <div className={`rounded-2xl p-4 card-interactive flex flex-col justify-between ${cardCls}`}>
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className={`text-[11px] font-semibold ${mutedText}`}>% VO2max</p>
                        <p className={`text-[11px] mt-1 ${mutedText}`}>VO2: <strong className={darkMode ? 'text-slate-200' : 'text-slate-800'}>{bio.acsmVO2.toFixed(1)}</strong></p>
                        <p className={`text-[10px] ${mutedText}`}>mL/kg/min</p>
                      </div>
                      <Vo2Gauge pct={pctVO2max} darkMode={darkMode} />
                    </div>
                  </div>

                  <div className={`rounded-2xl p-4 card-interactive flex flex-col justify-between ${cardCls}`}>
                    <div className="flex items-center justify-between gap-2">
                      <p className={`text-[11px] font-semibold ${mutedText}`}>Session Burn</p>
                      <span className="p-1.5 rounded-lg bg-orange-500/12 text-orange-600 dark:text-orange-400">
                        <Flame className="w-3.5 h-3.5" />
                      </span>
                    </div>
                    <p className="metric-num text-2xl font-extrabold text-orange-500 mt-1.5">{Math.round(sessionMetrics.totalKcal)} <span className="text-xs font-bold opacity-80">kcal</span></p>
                    <p className={`text-[11px] mt-0.5 ${mutedText}`}>
                      {sessionMetrics.durationMin.toFixed(1)} min • ↑{fmtRise(sessionMetrics.totalRiseM)}
                    </p>
                  </div>

                  <div className={`rounded-2xl p-4 card-interactive flex flex-col justify-between ${cardCls} ${bio.internalHeatW >= 450 ? '!border-rose-500/45 bg-rose-500/5' : ''}`}>
                    <div className="flex items-center justify-between gap-2">
                      <p className={`text-[11px] font-semibold ${mutedText}`}>Heat Load</p>
                      <span className={`p-1.5 rounded-lg ${bio.internalHeatW >= 450 ? 'bg-rose-500/15 text-rose-500' : 'bg-sky-500/12 text-sky-600 dark:text-sky-400'}`}>
                        <Wind className="w-3.5 h-3.5" />
                      </span>
                    </div>
                    <p className={`metric-num text-2xl font-extrabold mt-1.5 ${bio.internalHeatW >= 450 ? 'text-rose-500' : 'text-sky-600 dark:text-sky-400'}`}>
                      {Math.round(bio.internalHeatW)} <span className="text-xs font-bold opacity-80">W</span>
                    </p>
                    <div className="mt-1.5 space-y-1">
                      <div className={`h-1.5 rounded-full overflow-hidden ${darkMode ? 'bg-slate-800' : 'bg-slate-200'}`}>
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${bio.internalHeatW >= 450 ? 'bg-rose-500' : 'bg-sky-500'}`}
                          style={{ width: `${Math.min(100, (bio.internalHeatW / 750) * 100)}%` }}
                        />
                      </div>
                      <p className={`text-[10px] ${bio.internalHeatW >= 450 ? 'text-rose-600 dark:text-rose-400 font-semibold' : mutedText}`}>
                        {bio.internalHeatW >= 450 ? 'Fan ≥10–17 km/h!' : 'Moderate thermal load'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Indoor Heat Trap Alert */}
                {bio.internalHeatW >= 450 && (
                  <div className="rounded-2xl p-3.5 bg-rose-500/10 border border-rose-500/30 flex items-center gap-3 text-xs">
                    <Wind className="w-5 h-5 text-rose-500 shrink-0" />
                    <p>
                      <strong className="text-rose-600 dark:text-rose-400">Indoor Heat Trap Alert ({Math.round(bio.internalHeatW)} W):</strong> Over 75% of your energy becomes internal body heat in stagnant room air. Turn on a floor fan delivering ≥10–17 km/h airflow to prevent premature fatigue and cardiac drift.
                    </p>
                  </div>
                )}

                {/* Recharts ACSM vs Minetti Curve */}
                <section className={`rounded-2xl p-5 ${cardCls}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div>
                      <h4 className="font-bold text-sm">VO2 Demand Curve (0%–25% at {fmtSpeed(speedKmh)})</h4>
                      <p className={`text-[11px] ${mutedText}`}>
                        Shaded green band = Your Moderate Zone (40%–59% VO2R) • Red dashed line = Your VO2max Ceiling ({userVO2max.toFixed(1)})
                      </p>
                    </div>
                  </div>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={chartData} margin={{ top: 10, right: 15, left: -10, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#334155' : '#e2e8f0'} />
                        <XAxis
                          dataKey="grade"
                          ticks={[0, 5, 10, 15, 20, 25]}
                          tickFormatter={(v) => `${v}%`}
                          stroke={darkMode ? '#94a3b8' : '#64748b'}
                          fontSize={11}
                        />
                        <YAxis
                          stroke={darkMode ? '#94a3b8' : '#64748b'}
                          fontSize={11}
                          domain={[0, Math.max(60, Math.ceil(userVO2max + 10))]}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: darkMode ? '#0f172a' : '#ffffff',
                            borderColor: darkMode ? '#334155' : '#cbd5e1',
                            borderRadius: '12px',
                            fontSize: '12px'
                          }}
                          labelFormatter={(v) => `Incline: ${v}%`}
                        />
                        <Legend wrapperStyle={{ fontSize: '11px' }} />
                        <ReferenceArea y1={modLowVO2} y2={modHighVO2} fill="#10b981" fillOpacity={0.14} />
                        <ReferenceLine
                          y={userVO2max}
                          stroke="#ef4444"
                          strokeDasharray="5 5"
                          strokeWidth={2}
                          label={{ value: 'Your VO2max', position: 'insideBottomLeft', fill: '#ef4444', fontSize: 10.5, fontWeight: 700, dy: -3 }}
                        />
                        <ReferenceLine x={inclinePct} stroke="#6366f1" strokeWidth={2} />
                        <Line type="monotone" dataKey="acsmVO2" name="ACSM Clinical VO2" stroke="#6366f1" strokeWidth={2.5} dot={false} />
                        <Line type="monotone" dataKey="minettiVO2" name="Minetti Athletic VO2" stroke="#10b981" strokeWidth={2} strokeDasharray="4 2" dot={false} />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                </section>
              </div>
            </div>

            {/* Side-by-Side Protocol Comparator */}
            <ProtocolComparator
              inclinePct={inclinePct}
              speedKmh={speedKmh}
              durationMin={sessionMetrics.durationMin}
              weightKg={weightKg}
              calcBioenergetics={calcBioenergetics}
              fmtSpeed={fmtSpeed}
              fmtRise={fmtRise}
              darkMode={darkMode}
              cardCls={cardCls}
              mutedText={mutedText}
            />
          </div>
        )}

        {/* ==================================================================
            MODULE 3: PERSONAL FUTURE GOAL PLANNER & GAP ANALYSIS
           ================================================================== */}
        {activeTab === 'goals' && (
          <div className="space-y-6">
            {/* Hero Feasibility Banner */}
            <div className={`rounded-2xl p-5 border flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${
              goalAnalysis.feasibility.color === 'rose'
                ? 'bg-rose-500/10 border-rose-500/40 text-rose-800 dark:text-rose-200'
                : goalAnalysis.feasibility.color === 'amber'
                ? 'bg-amber-500/10 border-amber-500/40 text-amber-900 dark:text-amber-200'
                : 'bg-emerald-500/10 border-emerald-500/40 text-emerald-900 dark:text-emerald-200'
            }`}>
              <div className="flex items-start gap-3">
                <Target className="w-6 h-6 shrink-0 mt-0.5" />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-bold text-base">Future Goal Feasibility: {goalAnalysis.feasibility.label}</h2>
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-black/10 dark:bg-white/10">
                      {clinicalCap.noTreadmill ? 'Offload Required' : `Est. Safe Timeline: ${goalAnalysis.estimatedWeeks}${goalAnalysis.exceeds28Weeks ? '+' : ''} Weeks`}
                    </span>
                  </div>
                  <p className="text-xs mt-1 opacity-90">
                    {clinicalCap.noTreadmill
                      ? 'Your screening profile currently has a strict non-weight-bearing treadmill lock. Resolve the active medical contraindication before planning incline goals.'
                      : goalAnalysis.isClinicallyCapped
                      ? `Your chosen target (${goalIncline}%) exceeds your active clinical ceiling (≤${clinicalCap.maxCap}%). Your roadmap below is automatically capped at ${goalAnalysis.safeTargetIncline}% for safety.`
                      : `Progressing from your safe starting zone (${goalAnalysis.startIncline}% @ ${goalAnalysis.startSpeed.toFixed(1)} km/h) to ${goalAnalysis.safeTargetIncline}% @ ${goalSpeed.toFixed(1)} km/h respects tendon collagen synthesis (≥36–48h spacing), periodic 4th-week deloads, and aerobic adaptation.`}
                  </p>
                </div>
              </div>
              {goalAnalysis.isClinicallyCapped && !clinicalCap.noTreadmill && (
                <button
                  onClick={() => {
                    setGoalPresetId('custom');
                    setGoalIncline(clinicalCap.maxCap);
                  }}
                  className="shrink-0 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition cursor-pointer"
                >
                  Snap Goal to Safe Limit ({clinicalCap.maxCap}%)
                </button>
              )}
            </div>

            {/* Step 1: Choose Future Goal Preset */}
            <section className={`rounded-2xl p-5 space-y-4 ${cardCls}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Flag className="w-5 h-5 text-indigo-500" />
                  <h3 className="font-bold text-base">1. Select Your Future Incline Goal</h3>
                </div>
                <span className={`text-xs ${mutedText}`}>Click any evidence-based goal or customize exact numbers below</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {FUTURE_GOAL_PRESETS.map((preset) => {
                  const isActive = goalPresetId === preset.id;
                  const exceedsCap = !clinicalCap.noTreadmill && preset.id !== 'custom' && preset.incline > clinicalCap.maxCap;
                  return (
                    <button
                      key={preset.id}
                      onClick={() => handleSelectGoalPreset(preset)}
                      className={`text-left p-3.5 rounded-xl border transition cursor-pointer flex flex-col justify-between gap-2 ${
                        isActive
                          ? 'bg-indigo-600/15 border-indigo-500 shadow-sm'
                          : darkMode
                          ? 'bg-slate-800/40 border-slate-800 hover:border-slate-700'
                          : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1.5 mb-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-500">{preset.category}</span>
                          {exceedsCap && (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-500">
                              Above Cap
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-bold leading-snug">{preset.title}</p>
                        <p className={`text-[11px] mt-0.5 ${mutedText}`}>{preset.subtitle}</p>
                      </div>
                      <div className="flex items-center justify-between text-[10px] font-semibold pt-1.5 border-t border-slate-200/50 dark:border-slate-700/50">
                        <span>{preset.id === 'custom' ? `${goalIncline}% • ${goalSpeed} km/h` : `${preset.incline}% • ${preset.speed} km/h`}</span>
                        <span className={mutedText}>{preset.id === 'custom' ? `${goalFrequency}×/wk` : `${preset.frequency}×/wk`}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Step 2: Custom Target Controls + Bioenergetic Gap Analysis */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Target Parameter Sliders */}
              <section className={`lg:col-span-5 rounded-2xl p-5 space-y-4 ${cardCls}`}>
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-base flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-indigo-500" />
                    2. Fine-Tune Target Parameters
                  </h3>
                  <span className="text-[11px] font-semibold text-indigo-500">{goalPreset.title}</span>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span>Target Future Incline</span>
                    <span className={`font-bold ${goalIncline > clinicalCap.maxCap ? 'text-rose-500' : 'text-indigo-500'}`}>
                      {goalIncline.toFixed(1)}% ({goalAnalysis.rawBio.angleDeg.toFixed(1)}°)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={25}
                    step={0.5}
                    value={goalIncline}
                    onChange={(e) => {
                      setGoalPresetId('custom');
                      setGoalIncline(Number(e.target.value));
                    }}
                    style={getCappedSliderStyle(goalIncline, clinicalCap.maxCap, clinicalCap.noTreadmill, darkMode)}
                    className="w-full incline-slider"
                    aria-label="Target future incline percentage"
                  />
                  <div className="flex justify-between text-[10px] opacity-75 mt-1">
                    <span>Start: {goalAnalysis.startIncline}%</span>
                    <span className={goalIncline > clinicalCap.maxCap || clinicalCap.noTreadmill ? 'text-rose-600 dark:text-rose-400 font-semibold' : ''}>
                      Clinical Cap: ≤{clinicalCap.noTreadmill ? '0%' : `${clinicalCap.maxCap}%`}
                    </span>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span>Target Walking Speed</span>
                    <span className="text-indigo-500 font-bold">
                      {goalSpeed.toFixed(1)} km/h ({(goalSpeed * 0.621371).toFixed(1)} mph)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={2.0}
                    max={6.0}
                    step={0.1}
                    value={goalSpeed}
                    onChange={(e) => {
                      setGoalPresetId('custom');
                      setGoalSpeed(Number(e.target.value));
                    }}
                    className="w-full accent-indigo-600"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between text-xs font-semibold mb-1">
                      <span>Duration</span>
                      <span className="text-indigo-500 font-bold">{goalDuration} min</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={60}
                      step={1}
                      value={goalDuration}
                      onChange={(e) => {
                        setGoalPresetId('custom');
                        setGoalDuration(Number(e.target.value));
                      }}
                      className="w-full accent-indigo-600"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-semibold mb-1">
                      <span>Sessions / Wk</span>
                      <span className="text-indigo-500 font-bold">{goalFrequency}× / wk</span>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={6}
                      step={1}
                      value={goalFrequency}
                      onChange={(e) => {
                        setGoalPresetId('custom');
                        setGoalFrequency(Number(e.target.value));
                      }}
                      className="w-full accent-indigo-600"
                    />
                  </div>
                </div>

                {goalIncline >= 12 && goalFrequency > 3 && (
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-800 dark:text-amber-300">
                    <strong>Tendon Recovery Note:</strong> Because Achilles collagen shows net loss for 0–36h before synthesis (36–72h), keep <strong>steep sessions (≥12%) to ≤3×/week</strong> and make extra days flat or low-grade recovery walks.
                  </div>
                )}

                <div className={`p-3.5 rounded-xl space-y-2 ${subCardCls}`}>
                  <p className="text-xs font-bold text-indigo-500">Primary Physiological Focus</p>
                  <p className="text-xs leading-relaxed">{goalPreset.focus}</p>
                </div>
              </section>

              {/* Gap Analysis & Projected Outcomes */}
              <section className={`lg:col-span-7 rounded-2xl p-5 space-y-4 ${cardCls}`}>
                <h3 className="font-bold text-base flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-emerald-500" />
                  3. Clinical Gap Analysis &amp; Projected Goal Outcomes
                </h3>

                {/* Gap Comparison Metrics */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className={`p-3 rounded-xl ${subCardCls}`}>
                    <p className={`text-[11px] ${mutedText}`}>Goal Workload</p>
                    <p className="text-lg font-extrabold text-indigo-500">{goalAnalysis.safeBio.acsmMETs.toFixed(1)} METs</p>
                    <p className={`text-[10px] ${mutedText}`}>VO2: {goalAnalysis.safeBio.acsmVO2.toFixed(1)} mL/kg/min</p>
                  </div>
                  <div className={`p-3 rounded-xl ${subCardCls}`}>
                    <p className={`text-[11px] ${mutedText}`}>Aerobic VO2max Gap</p>
                    <p className={`text-lg font-extrabold ${goalAnalysis.vo2Gap > 8 ? 'text-amber-500' : 'text-emerald-500'}`}>
                      {goalAnalysis.vo2Gap <= 0.5 ? 'Ready Now' : `+${goalAnalysis.vo2Gap.toFixed(1)}`}
                    </p>
                    <p className={`text-[10px] ${mutedText}`}>
                      {goalAnalysis.vo2Gap <= 0.5
                        ? `Current ${userVO2max.toFixed(1)} meets need`
                        : `Need ~${goalAnalysis.requiredVO2max.toFixed(1)} (+${goalAnalysis.vo2GainPctNeeded.toFixed(0)}%)`}
                    </p>
                  </div>
                  <div className={`p-3 rounded-xl ${subCardCls}`}>
                    <p className={`text-[11px] ${mutedText}`}>Weekly Calorie Burn</p>
                    <p className="text-lg font-extrabold text-orange-500">{goalAnalysis.weeklyKcal.toLocaleString()} kcal</p>
                    <p className={`text-[10px] ${mutedText}`}>{goalAnalysis.sessionKcal} kcal × {goalFrequency}/wk</p>
                  </div>
                  <div className={`p-3 rounded-xl ${subCardCls}`}>
                    <p className={`text-[11px] ${mutedText}`}>Weekly Vertical Climb</p>
                    <p className="text-lg font-extrabold text-emerald-500">↑{goalAnalysis.weeklyRiseM.toLocaleString()} m</p>
                    <p className={`text-[10px] ${mutedText}`}>≈ {goalAnalysis.weeklyFloors} building floors/wk</p>
                  </div>
                </div>

                {/* Expected Benefits & Preconditions */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 space-y-1.5">
                    <p className="font-bold text-emerald-700 dark:text-emerald-400">Expected Physiological Gains</p>
                    <ul className="list-disc pl-4 space-y-1">
                      {goalPreset.expectedBenefits.map((b, i) => <li key={i}>{b}</li>)}
                    </ul>
                  </div>
                  <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 space-y-1.5">
                    <p className="font-bold text-amber-800 dark:text-amber-300">Mandatory Goal Preconditions</p>
                    <ul className="list-disc pl-4 space-y-1">
                      {goalPreset.keyPreconditions.map((p, i) => <li key={i}>{p}</li>)}
                    </ul>
                  </div>
                </div>

                {/* Goal Heat & Distance Summary Strip */}
                <div className={`p-3 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs ${subCardCls}`}>
                  <span>
                    <strong>Goal Distance/Session:</strong> {goalAnalysis.sessionDistKm.toFixed(2)} km (↑{goalAnalysis.sessionRiseM} m)
                  </span>
                  <span>
                    <strong>Goal Heat Load:</strong>{' '}
                    <span className={goalAnalysis.safeBio.internalHeatW >= 450 ? 'text-rose-500 font-bold' : 'text-sky-500 font-bold'}>
                      {Math.round(goalAnalysis.safeBio.internalHeatW)} W {goalAnalysis.safeBio.internalHeatW >= 450 ? '(Fan Required!)' : ''}
                    </span>
                  </span>
                  <button
                    onClick={() => {
                      setInclinePct(goalAnalysis.safeTargetIncline);
                      setSpeedKmh(goalSpeed);
                      setTargetMode('duration');
                      setTargetDurationMin(goalDuration);
                      setActiveTab('analyzer');
                    }}
                    className="font-semibold text-indigo-500 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    Simulate in Analyzer <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </section>
            </div>

            {/* Step 4: Projected Trajectory Chart & Week-by-Week Roadmap */}
            {!clinicalCap.noTreadmill && goalAnalysis.weeks.length > 0 && (
              <section className={`rounded-2xl p-5 space-y-5 ${cardCls}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-base flex items-center gap-2">
                      <Mountain className="w-5 h-5 text-indigo-500" />
                      4. Safe Week-by-Week Progression Trajectory ({goalAnalysis.estimatedWeeks} Weeks)
                    </h3>
                    <p className={`text-xs ${mutedText}`}>
                      Strictly separates Incline % build weeks from Speed build weeks, inserts 4th-week collagen deloads, and highlights the Weeks 3–10 Tendon Mismatch Danger Zone.
                    </p>
                  </div>
                </div>

                {/* Recharts Trajectory Chart */}
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={goalAnalysis.weeks} margin={{ top: 10, right: 15, left: -10, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#334155' : '#e2e8f0'} />
                      <XAxis dataKey="label" stroke={darkMode ? '#94a3b8' : '#64748b'} fontSize={11} />
                      <YAxis
                        yAxisId="left"
                        stroke="#6366f1"
                        fontSize={11}
                        tickFormatter={(v) => `${v}%`}
                        domain={[0, Math.max(25, Math.ceil(goalAnalysis.safeTargetIncline + 3))]}
                      />
                      <YAxis
                        yAxisId="right"
                        orientation="right"
                        stroke="#10b981"
                        fontSize={11}
                        domain={[0, Math.max(55, Math.ceil(Math.max(goalAnalysis.safeBio.acsmVO2, userVO2max) + 8))]}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: darkMode ? '#0f172a' : '#ffffff',
                          borderColor: darkMode ? '#334155' : '#cbd5e1',
                          borderRadius: '12px',
                          fontSize: '12px'
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      {goalAnalysis.weeks.length >= 10 && (
                        <ReferenceArea yAxisId="left" x1="W3" x2="W10" fill="#f43f5e" fillOpacity={0.08} />
                      )}
                      <Area
                        yAxisId="left"
                        type="monotone"
                        dataKey="incline"
                        name="Target Incline (%)"
                        stroke="#6366f1"
                        fill="#6366f1"
                        fillOpacity={0.18}
                        strokeWidth={2.5}
                      />
                      <Line
                        yAxisId="right"
                        type="monotone"
                        dataKey="estVO2"
                        name="Session VO2 Demand"
                        stroke="#f59e0b"
                        strokeWidth={2}
                        dot={{ r: 2.5 }}
                      />
                      <Line
                        yAxisId="right"
                        type="monotone"
                        dataKey="projectedVO2max"
                        name="Projected VO2max"
                        stroke="#10b981"
                        strokeWidth={2}
                        strokeDasharray="4 2"
                        dot={false}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>

                {/* Progress bar for completed roadmap weeks */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold">
                    Roadmap Progress: <strong className="text-emerald-600 dark:text-emerald-400 metric-num">{completedWeeks.filter((w) => w <= goalAnalysis.estimatedWeeks).length} / {goalAnalysis.estimatedWeeks} weeks</strong>
                  </span>
                  {completedWeeks.length > 0 && (
                    <button
                      onClick={() => setCompletedWeeks([])}
                      className="text-[11px] text-rose-500 hover:underline cursor-pointer"
                    >
                      Reset Check-Offs
                    </button>
                  )}
                </div>
                <div className={`w-full h-2 rounded-full overflow-hidden ${darkMode ? 'bg-slate-800' : 'bg-slate-200'}`}>
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-emerald-500 transition-all duration-300"
                    style={{
                      width: `${goalAnalysis.estimatedWeeks > 0 ? Math.min(100, (completedWeeks.filter((w) => w <= goalAnalysis.estimatedWeeks).length / goalAnalysis.estimatedWeeks) * 100) : 0}%`
                    }}
                  />
                </div>

                {/* Detailed Week-by-Week Schedule Table */}
                <div className="overflow-x-auto max-h-80 overflow-y-auto rounded-xl border border-slate-200/70 dark:border-slate-800">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead className={`sticky top-0 z-10 ${darkMode ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-700'}`}>
                      <tr>
                        <th className="py-2.5 px-3">Done</th>
                        <th className="py-2.5 px-3">Week</th>
                        <th className="py-2.5 px-3">Phase</th>
                        <th className="py-2.5 px-3">Incline</th>
                        <th className="py-2.5 px-3">Speed</th>
                        <th className="py-2.5 px-3">Duration</th>
                        <th className="py-2.5 px-3">METs / Climb</th>
                        <th className="py-2.5 px-3">Action</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${darkMode ? 'divide-slate-800' : 'divide-slate-200'}`}>
                      {goalAnalysis.weeks.map((wk) => {
                        const isDone = completedWeeks.includes(wk.week);
                        return (
                          <tr
                            key={wk.week}
                            className={`transition-colors ${
                              isDone
                                ? darkMode ? 'bg-emerald-950/25 opacity-75' : 'bg-emerald-50/70 opacity-85'
                                : wk.isDeload
                                ? darkMode ? 'bg-sky-950/30' : 'bg-sky-50/70'
                                : wk.week === goalAnalysis.estimatedWeeks
                                ? darkMode ? 'bg-emerald-950/30' : 'bg-emerald-50/70'
                                : ''
                            }`}
                          >
                            <td className="py-2 px-3">
                              <button
                                onClick={() => toggleArrayItem(setCompletedWeeks, wk.week)}
                                aria-label={`Mark week ${wk.week} as ${isDone ? 'incomplete' : 'complete'}`}
                                className="text-emerald-600 dark:text-emerald-400 cursor-pointer flex items-center"
                              >
                                {isDone ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4 opacity-50" />}
                              </button>
                            </td>
                            <td className="py-2 px-3 font-bold whitespace-nowrap">
                              Wk {wk.week}
                              {wk.isDeload && <span className="ml-1.5 text-[9px] px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-600 dark:text-sky-300">DELOAD</span>}
                              {wk.week === goalAnalysis.estimatedWeeks && <span className="ml-1.5 text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-600 dark:text-emerald-300">GOAL</span>}
                            </td>
                            <td className="py-2 px-3">{wk.phase}</td>
                            <td className="py-2 px-3 font-bold text-indigo-600 dark:text-indigo-300">{wk.incline}%</td>
                            <td className="py-2 px-3 whitespace-nowrap">{fmtSpeed(wk.speed)}</td>
                            <td className="py-2 px-3 whitespace-nowrap">{wk.duration} min • {wk.sessions}×/wk</td>
                            <td className="py-2 px-3 whitespace-nowrap">{wk.estMETs} METs • ↑{fmtRise(wk.verticalM)}</td>
                            <td className="py-2 px-3">
                              <button
                                onClick={() => {
                                  setInclinePct(wk.incline);
                                  setSpeedKmh(wk.speed);
                                  setTargetMode('duration');
                                  setTargetDurationMin(wk.duration);
                                  setActiveTab('analyzer');
                                }}
                                className="text-[10px] font-bold px-2 py-1 rounded-lg bg-indigo-500/12 text-indigo-600 dark:text-indigo-300 hover:bg-indigo-500/25 cursor-pointer whitespace-nowrap"
                              >
                                Load →
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* Step 5: Interactive Goal Milestone Tracker */}
            <section className={`rounded-2xl p-5 space-y-3 ${cardCls}`}>
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h3 className="font-bold text-base">5. Goal Readiness &amp; Milestone Checklist</h3>
                  <p className={`text-xs ${mutedText}`}>Track your progression gates (saved automatically in your browser).</p>
                </div>
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-indigo-500/15 text-indigo-500">
                  {completedMilestones.length} / {goalMilestones.length} Completed
                </span>
              </div>

              <div className="space-y-2">
                {goalMilestones.map((m) => {
                  const done = completedMilestones.includes(m.id);
                  return (
                    <button
                      key={m.id}
                      onClick={() => toggleArrayItem(setCompletedMilestones, m.id)}
                      className={`w-full text-left p-3.5 rounded-xl border flex items-start gap-3 transition cursor-pointer ${
                        done
                          ? 'bg-emerald-500/10 border-emerald-500/40'
                          : darkMode
                          ? 'bg-slate-800/40 border-slate-800 hover:border-slate-700'
                          : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {done ? (
                        <CheckSquare className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                      ) : (
                        <Square className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p className={`text-xs font-bold ${done ? 'line-through opacity-75' : ''}`}>{m.title}</p>
                        <p className={`text-[11px] mt-0.5 ${mutedText}`}>{m.detail}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* ==================================================================
            MODULE 4: INTERACTIVE BODY-PART IMPACT & BENEFITS EXPLORER
           ================================================================== */}
        {activeTab === 'explorer' && (
          <div className="space-y-5">
            {/* Incline Selector Bar */}
            <section className={`rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 ${cardCls}`}>
              <div className="space-y-0.5">
                <h2 className="font-bold text-base">Interactive Anatomical Impact Explorer</h2>
                <p className={`text-xs ${mutedText}`}>Drag the grade slider or pick a preset, then click any labeled body node or pill to inspect benefits and risks.</p>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
                <div className="flex items-center gap-2.5 min-w-[190px]">
                  <input
                    type="range"
                    min={0}
                    max={20}
                    step={1}
                    value={explorerGrade}
                    onChange={(e) => setExplorerGrade(Number(e.target.value))}
                    aria-label="Incline grade percentage"
                    className="flex-1 accent-indigo-600 cursor-pointer"
                  />
                  <span className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400 w-10 text-right tabular-nums">{explorerGrade}%</span>
                </div>
                <div className="flex items-center gap-1 flex-wrap">
                  {[0, 5, 10, 12, 15, 20].map((g) => (
                    <button
                      key={g}
                      onClick={() => setExplorerGrade(g)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                        explorerGrade === g
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : darkMode
                          ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {g}%
                    </button>
                  ))}
                </div>
              </div>
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* SVG Human Body Figure */}
              <section className={`lg:col-span-5 rounded-2xl p-4 sm:p-5 flex flex-col items-center ${cardCls}`}>
                {/* Quick Region Pills placed cleanly above figure so always above the fold */}
                <div className="flex flex-wrap justify-center gap-1.5 mb-3">
                  {BODY_PARTS.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => setSelectedPartId(p.id)}
                      className={`text-[10px] font-semibold px-2.5 py-1 rounded-full transition cursor-pointer ${
                        selectedPartId === p.id
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : darkMode
                          ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {p.shortName}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] font-semibold mb-2">
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Protected</span>
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> High Benefit</span>
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> High Strain</span>
                </div>

                {/* Framed Studio Anatomical Viewport */}
                <div className="relative w-full max-w-[350px] aspect-[3/4] rounded-2xl overflow-hidden bg-[#090f1d] border border-slate-800/90 shadow-lg shadow-slate-950/25">
                  <img
                    src={bodyAnatomyImg}
                    alt="Front-facing anatomical human body showing incline walking biomechanics hotspots"
                    className="absolute inset-0 w-full h-full object-cover select-none pointer-events-none"
                  />
                  {/* Subtle top/bottom vignette to blend cleanly into studio frame */}
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background:
                        'radial-gradient(ellipse at 50% 50%, transparent 55%, rgba(9,15,29,0.52) 100%)'
                    }}
                  />

                  <svg
                    viewBox="0 0 300 400"
                    className="absolute inset-0 w-full h-full select-none"
                    role="group"
                    aria-label="Interactive anatomical hotspots"
                  >
                    {/* Subtle spine & midline guide */}
                    <line
                      x1="150"
                      y1="30"
                      x2="150"
                      y2="378"
                      stroke="rgba(148,163,184,0.14)"
                      strokeWidth="0.75"
                      strokeDasharray="2 3"
                    />

                    {/* Interactive Hotspots + Leader Lines + Callout Labels */}
                    {BODY_PARTS.map((part) => {
                      const status = part.getStatus(explorerGrade);
                      const fill = status === 'green' ? '#10b981' : status === 'amber' ? '#f59e0b' : '#f43f5e';
                      const isSelected = part.id === selectedPartId;
                      const isLeft = part.labelSide === 'left';
                      const ly = part.labelY ?? part.cy;
                      const elbowX = isLeft ? 82 : 218;
                      const lineEndX = isLeft ? 74 : 226;
                      const textX = isLeft ? 69 : 231;
                      const textAnchor = isLeft ? 'end' : 'start';

                      return (
                        <g
                          key={part.id}
                          onClick={() => setSelectedPartId(part.id)}
                          className="cursor-pointer group"
                          role="button"
                          tabIndex={0}
                          aria-label={`Inspect ${part.name}`}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setSelectedPartId(part.id);
                            }
                          }}
                        >
                          <title>{`${part.name} — ${status === 'green' ? 'Protected' : status === 'amber' ? 'High Benefit' : 'High Strain'}`}</title>

                          {/* Angled leader line from joint to edge label */}
                          <polyline
                            points={`${part.cx},${part.cy} ${elbowX},${ly} ${lineEndX},${ly}`}
                            fill="none"
                            stroke={isSelected ? fill : 'rgba(203,213,225,0.48)'}
                            strokeWidth={isSelected ? 1.5 : 0.9}
                            strokeDasharray={isSelected ? undefined : '2 2'}
                            strokeLinejoin="round"
                            strokeLinecap="round"
                          />

                          {/* Small terminal dot on label side */}
                          <circle
                            cx={lineEndX}
                            cy={ly}
                            r={isSelected ? 2 : 1.3}
                            fill={isSelected ? fill : 'rgba(203,213,225,0.65)'}
                          />

                          {/* Callout label with dark backing halo for crisp legibility */}
                          <text
                            x={textX}
                            y={ly + 3.2}
                            textAnchor={textAnchor}
                            fontSize={isSelected ? '9.6' : '8.8'}
                            fontWeight={isSelected ? '800' : '600'}
                            fill={isSelected ? '#ffffff' : '#cbd5e1'}
                            stroke="#090f1d"
                            strokeWidth="3"
                            paintOrder="stroke"
                            strokeLinejoin="round"
                          >
                            {part.shortName}
                          </text>

                          {/* Soft outer pulse ring on selected hotspot */}
                          {isSelected && (
                            <circle
                              cx={part.cx}
                              cy={part.cy}
                              r="13"
                              fill={fill}
                              className="body-node-pulse"
                            />
                          )}

                          {/* Translucent halo */}
                          <circle
                            cx={part.cx}
                            cy={part.cy}
                            r={isSelected ? 8.5 : 6.2}
                            fill={fill}
                            fillOpacity={isSelected ? 0.34 : 0.22}
                          />

                          {/* Crisp core hotspot pin */}
                          <circle
                            cx={part.cx}
                            cy={part.cy}
                            r={isSelected ? 5.2 : 3.9}
                            fill={fill}
                            stroke="#ffffff"
                            strokeWidth={isSelected ? 1.9 : 1.3}
                          />
                        </g>
                      );
                    })}
                  </svg>

                  {/* Active Grade Overlay Chip */}
                  <div className="absolute top-2.5 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-slate-950/80 border border-white/12 backdrop-blur-md text-[10px] font-bold text-slate-200 whitespace-nowrap pointer-events-none">
                    Grade: <span className="text-emerald-400">{explorerGrade}%</span> • Tap any region
                  </div>
                </div>
              </section>

              {/* Inspector Panel & Benefits Comparison */}
              <div className="lg:col-span-7 space-y-5">
                <section className={`rounded-2xl p-6 space-y-4 ${cardCls}`}>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-lg">{selectedBodyPart.name}</h3>
                    <span className={`text-xs font-bold px-3 py-1 rounded-full uppercase ${
                      selectedBodyPart.getStatus(explorerGrade) === 'green'
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                        : selectedBodyPart.getStatus(explorerGrade) === 'amber'
                        ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                        : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                    }`}>
                      At {explorerGrade}% Grade: {selectedBodyPart.getStatus(explorerGrade) === 'green' ? 'Protected' : selectedBodyPart.getStatus(explorerGrade) === 'amber' ? 'High Benefit' : 'High Strain'}
                    </span>
                  </div>

                  <div className="space-y-3 text-sm">
                    <div className={`p-3.5 rounded-xl ${subCardCls}`}>
                      <p className="text-xs font-bold uppercase tracking-wider text-indigo-500 mb-1">Biomechanical & Physiological Change</p>
                      <p className="text-xs leading-relaxed">{selectedBodyPart.mechanics(explorerGrade)}</p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                        <p className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-1">Key Clinical Benefit</p>
                        <p className="text-xs leading-relaxed">{selectedBodyPart.benefit}</p>
                      </div>
                      <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20">
                        <p className="text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400 mb-1">Overuse / Clinical Watch-Out</p>
                        <p className="text-xs leading-relaxed">{selectedBodyPart.risk}</p>
                      </div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20">
                      <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 mb-1">How to Protect It</p>
                      <p className="text-xs leading-relaxed">{selectedBodyPart.tip}</p>
                    </div>
                  </div>
                </section>

                {/* Benefits Comparison Toggle */}
                <section className={`rounded-2xl p-5 space-y-3 ${cardCls}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-bold text-sm">Evidence-Based Comparison</h4>
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => setCompareMode('flat')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${compareMode === 'flat' ? 'bg-indigo-600 text-white' : darkMode ? 'bg-slate-800' : 'bg-slate-100'}`}
                      >
                        20% Incline vs. Flat Walk
                      </button>
                      <button
                        onClick={() => setCompareMode('jogging')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${compareMode === 'jogging' ? 'bg-indigo-600 text-white' : darkMode ? 'bg-slate-800' : 'bg-slate-100'}`}
                      >
                        Incline vs. Level Jogging (Matched Burn)
                      </button>
                    </div>
                  </div>

                  {compareMode === 'flat' ? (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div className={`p-3 rounded-xl ${subCardCls}`}>
                        <p className="font-bold text-indigo-500">3× to 3.5× Energy Cost</p>
                        <p className="mt-1 opacity-85">Pendular recoil disappears above 15%; muscles perform &gt;95% pure concentric lifting work.</p>
                      </div>
                      <div className={`p-3 rounded-xl ${subCardCls}`}>
                        <p className="font-bold text-emerald-500">Posterior Chain Surge</p>
                        <p className="mt-1 opacity-85">Glute power (+140–175%), hamstrings (+200–230%), and soleus (+300%) skyrocket vs flat walking.</p>
                      </div>
                      <div className={`p-3 rounded-xl ${subCardCls}`}>
                        <p className="font-bold text-rose-500">+43% Achilles Load</p>
                        <p className="mt-1 opacity-85">Deep dorsiflexion raises Achilles tension and indoor heat load (520–984 W).</p>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div className={`p-3 rounded-xl ${subCardCls}`}>
                        <p className="font-bold text-emerald-500">−53% to −59% Impact Shock</p>
                        <p className="mt-1 opacity-85">No flight phase eliminates running’s 2.5–3.0× BW landing impact and cuts medial knee torque 32%–43%.</p>
                      </div>
                      <div className={`p-3 rounded-xl ${subCardCls}`}>
                        <p className="font-bold text-indigo-500">Fat Oxidation Science</p>
                        <p className="mt-1 opacity-85">Fat vs carb burn is driven by relative intensity (%VO2max), not magic slope burn (confirmed in 12-3-30 vs running trials).</p>
                      </div>
                      <div className={`p-3 rounded-xl ${subCardCls}`}>
                        <p className="font-bold text-amber-500">Pelvic Floor & Shin Relief</p>
                        <p className="mt-1 opacity-85">Lower tibialis anterior braking and less than half the pelvic-floor impact shock of jogging.</p>
                      </div>
                    </div>
                  )}
                </section>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================================
            MODULE 4: OBJECTIVE BODY-READINESS SELF-TESTS
           ================================================================== */}
        {activeTab === 'readiness' && (
          <div className="space-y-6">
            <div className={`rounded-2xl p-5 ${cardCls}`}>
              <h2 className="font-bold text-base">Objective Body-Readiness Self-Tests</h2>
              <p className={`text-xs mt-1 ${mutedText}`}>
                Complete these checks before advancing above 8%–10% incline. <strong>WBLT ankle mobility (&lt;7 cm)</strong> and <strong>Balance (SLS/TUG)</strong> automatically cap your safe incline ceiling; <strong>SLHR</strong> and <strong>30-Sec Chair Stand</strong> flag tendon and lower-body strength to build twice weekly.
              </p>
            </div>

            {readinessEval.balStatus === 'restrict' && (
              <div className="rounded-2xl p-4 bg-rose-500/15 border border-rose-500/40 flex items-start gap-3 text-xs">
                <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0" />
                <div>
                  <p className="font-bold text-rose-600 dark:text-rose-400">Balance / Fall-Risk Alert: No Unsupported Steep Treadmill Walking</p>
                  <p className="mt-0.5">Single-Leg Stance &lt;5 s or Timed Up &amp; Go ≥13.5 s indicates elevated fall risk. Your incline cap is automatically restricted to ≤4% with supervision.</p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* 1. WBLT */}
              <div className={`rounded-2xl p-5 space-y-3 ${cardCls}`}>
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm">1. Ankle Dorsiflexion (Weight-Bearing Lunge)</h3>
                  <StatusPill status={readinessEval.wbltStatus} />
                </div>
                <p className={`text-xs ${mutedText}`}>Knee-to-wall distance with heel flat. Age-adjusted pass: ≥{readinessEval.wbltPass} cm (&lt;7 cm caps incline ≤8–10%).</p>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={3}
                    max={16}
                    step={0.5}
                    value={readiness.wbltCm}
                    onChange={(e) => setReadiness({ ...readiness, wbltCm: Number(e.target.value) })}
                    className="flex-1 accent-indigo-600"
                  />
                  <span className="text-sm font-bold w-16 text-right">{readiness.wbltCm} cm</span>
                </div>
              </div>

              {/* 2. SLHR */}
              <div className={`rounded-2xl p-5 space-y-3 ${cardCls}`}>
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm">2. Calf & Achilles (Single-Leg Heel-Raise)</h3>
                  <StatusPill status={readinessEval.slhrStatus} />
                </div>
                <p className={`text-xs ${mutedText}`}>Pain-free full-height reps (1 rep / 2s). Age pass: ≥{readinessEval.slhrPass} reps &amp; L/R asymmetry ≤3 reps (Current diff: {readinessEval.slhrDiff}).</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold">Left Leg Reps</label>
                    <input
                      type="number"
                      min={0}
                      max={60}
                      value={readiness.slhrLeft}
                      onChange={(e) => setReadiness({ ...readiness, slhrLeft: Number(e.target.value) })}
                      className={`w-full mt-1 p-2 rounded-xl border text-xs font-bold ${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold">Right Leg Reps</label>
                    <input
                      type="number"
                      min={0}
                      max={60}
                      value={readiness.slhrRight}
                      onChange={(e) => setReadiness({ ...readiness, slhrRight: Number(e.target.value) })}
                      className={`w-full mt-1 p-2 rounded-xl border text-xs font-bold ${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                    />
                  </div>
                </div>
              </div>

              {/* 3. 30-CST */}
              <div className={`rounded-2xl p-5 space-y-3 ${cardCls}`}>
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm">3. Hip & Quad Strength (30-Sec Chair Stand)</h3>
                  <StatusPill status={readinessEval.cstStatus} />
                </div>
                <p className={`text-xs ${mutedText}`}>Full hands-free stands from a standard chair in 30 seconds. Your age/sex pass benchmark: ≥{readinessEval.cstPass} reps.</p>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={4}
                    max={35}
                    value={readiness.cstReps}
                    onChange={(e) => setReadiness({ ...readiness, cstReps: Number(e.target.value) })}
                    className="flex-1 accent-indigo-600"
                  />
                  <span className="text-sm font-bold w-16 text-right">{readiness.cstReps} reps</span>
                </div>
              </div>

              {/* 4. Balance */}
              <div className={`rounded-2xl p-5 space-y-3 ${cardCls}`}>
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm">4. Balance & Fall Risk (SLS &amp; TUG)</h3>
                  <StatusPill status={readinessEval.balStatus} />
                </div>
                <p className={`text-xs ${mutedText}`}>Single-Leg Stance Eyes Open (pass ≥15s; &lt;5s restrict) &amp; Timed Up &amp; Go (pass &lt;10s; ≥13.5s restrict).</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold">SLS Eyes Open (sec)</label>
                    <input
                      type="number"
                      min={0}
                      max={60}
                      value={readiness.slsSec}
                      onChange={(e) => setReadiness({ ...readiness, slsSec: Number(e.target.value) })}
                      className={`w-full mt-1 p-2 rounded-xl border text-xs font-bold ${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold">Timed Up &amp; Go (sec)</label>
                    <input
                      type="number"
                      step={0.5}
                      min={3}
                      max={30}
                      value={readiness.tugSec}
                      onChange={(e) => setReadiness({ ...readiness, tugSec: Number(e.target.value) })}
                      className={`w-full mt-1 p-2 rounded-xl border text-xs font-bold ${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                    />
                  </div>
                </div>
              </div>

              {/* 5. Foot Arch & Morning Heel */}
              <div className={`md:col-span-2 rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${cardCls}`}>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-sm">5. Foot Arch &amp; Morning Heel Check</h3>
                    <StatusPill status={readinessEval.footStatus} />
                  </div>
                  <p className={`text-xs mt-1 ${mutedText}`}>Confirm pain-free short-foot arch doming and zero first-step morning heel pain before steep grades.</p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={readiness.archPainFree}
                      onChange={(e) => setReadiness({ ...readiness, archPainFree: e.target.checked })}
                      className="accent-emerald-600 w-4 h-4"
                    />
                    Pain-Free Arch Dome
                  </label>
                  <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={readiness.zeroMorningHeelPain}
                      onChange={(e) => setReadiness({ ...readiness, zeroMorningHeelPain: e.target.checked })}
                      className="accent-emerald-600 w-4 h-4"
                    />
                    Zero Morning Heel Pain
                  </label>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================================
            MODULE 5: ADAPTATION TIMELINE, 16-WEEK PROGRESSION & DAILY CHECK
           ================================================================== */}
        {activeTab === 'progression' && (
          <div className="space-y-6">
            {/* Asynchronous Adaptation Timeline */}
            <section className={`rounded-2xl p-5 space-y-4 ${cardCls}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-bold text-base">Asynchronous Tissue Adaptation Timeline</h2>
                  <p className={`text-xs ${mutedText}`}>
                    Heart and lungs adapt in days to weeks, while tendons and bone take 12–17+ weeks. <strong className="text-rose-500">Weeks 3–10 are the Adaptation Mismatch Danger Zone.</strong>
                  </p>
                </div>
              </div>
              <div className="space-y-3">
                {ADAPTATION_TIMELINE.map((item) => (
                  <div key={item.name} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span>{item.name} <span className={`text-[11px] font-normal ${mutedText}`}>({item.cat})</span></span>
                      <span>{item.time}</span>
                    </div>
                    <div className={`w-full h-3 rounded-full overflow-hidden ${darkMode ? 'bg-slate-800' : 'bg-slate-200'}`}>
                      <div className={`h-full rounded-full ${item.color}`} style={{ width: `${item.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* 4-Phase (16-Week) Progression Roadmap */}
            <section className={`rounded-2xl p-5 space-y-4 ${cardCls}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold text-base">Personalized 4-Phase Roadmap Toward: {goalPreset.title}</h3>
                  <p className={`text-xs ${mutedText}`}>
                    Scaled from your safe start ({goalAnalysis.startIncline}%) to your safe future goal ({clinicalCap.noTreadmill ? 'Offload' : `${goalAnalysis.safeTargetIncline}%`}, est. {goalAnalysis.estimatedWeeks} wks). Never raise speed &amp; grade in the same week; ≥36–48h between steep bouts.
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab('goals')}
                  className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-indigo-500/15 text-indigo-500 hover:bg-indigo-500/25 cursor-pointer"
                >
                  View Full Week-by-Week Table
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {(() => {
                  const s = goalAnalysis.startIncline;
                  const t = goalAnalysis.safeTargetIncline;
                  const span = Math.max(0, t - s);
                  const p1Hi = Number((s + span * 0.25).toFixed(1));
                  const p2Hi = Number((s + span * 0.6).toFixed(1));
                  const p3Hi = Number((s + span * 0.85).toFixed(1));
                  return [
                    {
                      phase: 'Phase 1: Base & Form',
                      grade: `${s}%–${p1Hi}%`,
                      freq: '3×/wk (Mon/Wed/Fri)',
                      note: `Build aerobic base at ${goalAnalysis.startSpeed.toFixed(1)} km/h & flat-floor calf/arch tolerance. Wk 4 deload.`
                    },
                    {
                      phase: 'Phase 2: Incline Build',
                      grade: `${p1Hi}%–${p2Hi}%`,
                      freq: '3×/wk (≥48h spacing)',
                      note: 'Tendon Mismatch Danger Zone (Wks 3–10) — resist daily steep climbs. Deload every 4th wk.'
                    },
                    {
                      phase: 'Phase 3: Speed & Stamina',
                      grade: `${p2Hi}%–${p3Hi}%`,
                      freq: '2–3 steep + 1 flat',
                      note: `Tendon stiffness remodeling catches up (~Wk 12). Gradually build pace toward ${goalSpeed.toFixed(1)} km/h.`
                    },
                    {
                      phase: 'Phase 4: Goal Mastery',
                      grade: `Target ${t}%`,
                      freq: `${goalFrequency}×/wk (≤3 steep)`,
                      note: `Hit ${t}% @ ${goalSpeed.toFixed(1)} km/h × ${goalDuration} min hands-free with fan cooling & HSR strength.`
                    }
                  ];
                })().map((p) => (
                  <div key={p.phase} className={`p-4 rounded-xl ${subCardCls} space-y-2`}>
                    <p className="text-xs font-bold text-indigo-500">{p.phase}</p>
                    <p className="text-lg font-extrabold">{clinicalCap.noTreadmill ? 'Offload' : p.grade}</p>
                    <p className="text-[11px] font-semibold">{p.freq}</p>
                    <p className={`text-[11px] leading-relaxed ${mutedText}`}>{p.note}</p>
                  </div>
                ))}
              </div>

              {/* Auxiliary Preconditioning */}
              <div className="pt-2">
                <p className="text-xs font-bold mb-2">Twice-Weekly Tissue Preconditioning (Weak-Link Protection):</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
                  {[
                    { t: 'HSR Calf Raises', d: 'Straight & bent-knee (3×10–12 slow). Flat floor ONLY if insertional Achilles.' },
                    { t: 'Rathleff Raises', d: 'Rolled towel under toes for plantar fascia windlass conditioning.' },
                    { t: 'Short-Foot Holds', d: 'Gentle arch doming without toe curling (3×30s) for foot core.' },
                    { t: 'Glute / Hip Hinges', d: 'Bridges or Romanian deadlifts to prevent proximal hip exhaustion.' },
                    { t: 'McGill Core Big 3', d: 'Bird-dog, side plank, curl-up for lumbar shear protection.' }
                  ].map((ex) => (
                    <div key={ex.t} className={`p-3 rounded-xl border ${darkMode ? 'border-slate-800 bg-slate-800/30' : 'border-slate-200 bg-white'}`}>
                      <p className="font-bold">{ex.t}</p>
                      <p className={`text-[11px] mt-1 ${mutedText}`}>{ex.d}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Interactive Daily Traffic-Light Autoregulation */}
            <section className={`rounded-2xl p-5 space-y-4 ${cardCls}`}>
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h3 className="font-bold text-base">Daily Traffic-Light Autoregulation Check</h3>
                <button
                  onClick={handleSaveTrafficLog}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Save Today’s Check-In
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className={`p-3.5 rounded-xl ${subCardCls}`}>
                  <p className="text-xs font-semibold mb-2">1. Morning Achilles / Heel Stiffness</p>
                  <div className="space-y-1.5">
                    {[
                      { id: 'none', l: 'None / <5 min' },
                      { id: 'mild', l: 'Mild (5–30 min)' },
                      { id: 'severe', l: 'Severe (>30 min / limping)' }
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        onClick={() => setTlMorning(opt.id)}
                        className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                          tlMorning === opt.id ? 'bg-indigo-600 text-white' : darkMode ? 'bg-slate-700/60' : 'bg-white border border-slate-200'
                        }`}
                      >
                        {opt.l}
                      </button>
                    ))}
                  </div>
                </div>

                <div className={`p-3.5 rounded-xl ${subCardCls}`}>
                  <p className="text-xs font-semibold mb-2">2. During-Walk Pain (0–10): <span className="text-indigo-500 font-bold">{tlPain}/10</span></p>
                  <input
                    type="range"
                    min={0}
                    max={10}
                    value={tlPain}
                    onChange={(e) => setTlPain(Number(e.target.value))}
                    className="w-full accent-indigo-600 mt-3"
                  />
                  <div className="flex justify-between text-[10px] mt-1 opacity-70">
                    <span>0 (None)</span>
                    <span>3–4 (Caution)</span>
                    <span>5+ (Stop)</span>
                  </div>
                </div>

                <div className={`p-3.5 rounded-xl ${subCardCls}`}>
                  <p className="text-xs font-semibold mb-2">3. Sleep &amp; Systemic Status</p>
                  <div className="space-y-1.5">
                    {[
                      { id: 'good', l: 'Well-rested (7–9h sleep)' },
                      { id: 'tired', l: 'Fatigued / Poor sleep' },
                      { id: 'redflag', l: 'Dizzy / Chest discomfort / Fever' }
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        onClick={() => setTlSystemic(opt.id)}
                        className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                          tlSystemic === opt.id ? 'bg-indigo-600 text-white' : darkMode ? 'bg-slate-700/60' : 'bg-white border border-slate-200'
                        }`}
                      >
                        {opt.l}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Traffic-Light Directive with One-Click Auto-Sync */}
              <div className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                trafficResult.color === 'green'
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-800 dark:text-emerald-300'
                  : trafficResult.color === 'yellow'
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-800 dark:text-amber-300'
                  : 'bg-rose-500/15 border-rose-500/40 text-rose-800 dark:text-rose-300'
              }`}>
                <div>
                  <p className="font-bold text-sm">{trafficResult.title}</p>
                  <p className="text-xs mt-1 opacity-90">{trafficResult.action}</p>
                </div>
                <button
                  onClick={() => {
                    if (trafficResult.color === 'red') {
                      setInclinePct(0);
                      setSpeedKmh((s) => Math.min(s, 3.2));
                      setActiveTab('analyzer');
                    } else if (trafficResult.color === 'yellow') {
                      setInclinePct((g) => Math.max(0, Number((g - 5).toFixed(1))));
                      setTargetMode('duration');
                      setTargetDurationMin((d) => Math.max(10, Math.round(d * 0.7)));
                      setActiveTab('analyzer');
                    } else if (!clinicalCap.noTreadmill) {
                      setShowGuidedWalk(true);
                    }
                  }}
                  className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                    trafficResult.color === 'green'
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : trafficResult.color === 'yellow'
                      ? 'bg-amber-600 hover:bg-amber-700 text-white'
                      : 'bg-rose-600 hover:bg-rose-700 text-white'
                  }`}
                >
                  {trafficResult.color === 'green'
                    ? 'Start Guided Walk →'
                    : trafficResult.color === 'yellow'
                    ? 'Apply −5% Deload →'
                    : 'Set 0% Recovery →'}
                </button>
              </div>

              {/* Saved Logs */}
              {trafficLogs.length > 0 && (
                <div className="pt-2">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs font-bold">Recent Check-In Log</p>
                    <button
                      onClick={handleClearTrafficLogs}
                      className="text-[11px] text-rose-500 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" /> Clear Log
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {trafficLogs.map((log) => (
                      <div key={log.id} className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold flex items-center gap-2 ${subCardCls}`}>
                        <span className={`w-2.5 h-2.5 rounded-full ${log.status === 'green' ? 'bg-emerald-500' : log.status === 'yellow' ? 'bg-amber-500' : 'bg-rose-500'}`} />
                        <span>{log.date}</span>
                        <span className={mutedText}>Pain {log.pain}/10 • {log.incline}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Upgraded Workout Logger, Analytics Chart & Backup/Restore */}
            <WorkoutAnalytics
              workoutLogs={workoutLogs}
              onDeleteWorkout={handleDeleteWorkout}
              onClearWorkouts={handleClearWorkouts}
              onExportJson={handleExportJson}
              onImportJson={handleImportJson}
              onQuickLog={() => {
                const safeG = clinicalCap.noTreadmill ? 0 : Math.min(inclinePct, clinicalCap.maxCap);
                const wBio = calcBioenergetics(safeG, speedKmh, weightKg, handrailLeaning);
                const distKm = (speedKmh * manualDuration) / 60;
                handleLogWorkout({
                  incline: safeG,
                  speed: speedKmh,
                  durationMin: manualDuration,
                  kcal: Math.round(wBio.kcalPerMin * manualDuration),
                  verticalM: Math.round(wBio.verticalRisePerKm * distKm),
                  source: 'Quick Log'
                });
              }}
              manualDuration={manualDuration}
              setManualDuration={setManualDuration}
              cappedIncline={clinicalCap.noTreadmill ? 0 : Math.min(inclinePct, clinicalCap.maxCap)}
              fmtSpeed={fmtSpeed}
              fmtRise={fmtRise}
              unitSystem={unitSystem}
              darkMode={darkMode}
              cardCls={cardCls}
              subCardCls={subCardCls}
              mutedText={mutedText}
              landmarks={CLIMB_LANDMARKS}
              totalLoggedRiseM={totalLoggedRiseM}
              totalLoggedKcal={totalLoggedKcal}
            />
          </div>
        )}

        {/* ==================================================================
            MODULE 6: PRECAUTIONS, RECOVERY & CLINICAL REFERENCE HUB
           ================================================================== */}
        {activeTab === 'reference' && (
          <div className="space-y-6">
            {/* 7 Non-Negotiable Safety Rules */}
            <section className={`rounded-2xl p-5 space-y-4 ${cardCls}`}>
              <h2 className="font-bold text-base">7 Non-Negotiable Incline Walking Safety Rules</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                {[
                  { n: '1. Hands Off Rails', d: 'Leaning back cuts burn 32% & blunts brain engagement. Keep neutral forward gaze (no looking down at phone).' },
                  { n: '2. Active Indoor Fan', d: 'Run ≥10–17 km/h airflow (room ≤20°C, <50% RH) to offset 75%–82% internal heat generation.' },
                  { n: '3. Warm-Up & 0% Cool-Down', d: '5–10 min progressive warm-up + mandatory 5–10 min flat (0%) cool-down to prevent histamine venous pooling.' },
                  { n: '4. Pause Before Dismount', d: 'After belt stops, rest hands briefly on rails for 5–10s to counter transient post-walk postural sway.' },
                  { n: '5. Socks & Shoe Drop', d: 'Moisture-wicking synthetic socks cut blisters from 22–28% to 0–8%. Use ~10 mm drop shoes (avoid 25–40 mm).' },
                  { n: '6. No Heavy Backpacks', d: 'A 40% BW pack on +10° drives L4–L5 lumbar shear to 1.57× BW, exceeding safe shear limits.' },
                  { n: '7. Strict Child Safety', d: 'Keep toddlers out of the room: 80.4% of severe pediatric treadmill hand burns happen from behind an adult user.' }
                ].map((r) => (
                  <div key={r.n} className={`p-3.5 rounded-xl ${subCardCls}`}>
                    <p className="font-bold text-indigo-600 dark:text-indigo-400">{r.n}</p>
                    <p className={`text-[11px] mt-1 leading-relaxed ${mutedText}`}>{r.d}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Pre / Intra / Post-Walk Physiological Timeline */}
            <section className={`rounded-2xl p-5 space-y-3 ${cardCls}`}>
              <h3 className="font-bold text-sm flex items-center gap-2">
                <Clock className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                Pre-Walk, Intra-Walk &amp; Post-Walk Physiological Timeline
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                {SESSION_PHASES_TIMELINE.map((item) => (
                  <div
                    key={item.phase}
                    className={`p-3.5 rounded-xl border ${
                      item.color === 'sky'
                        ? 'bg-sky-500/10 border-sky-500/25'
                        : item.color === 'indigo'
                        ? 'bg-indigo-500/10 border-indigo-500/25'
                        : 'bg-emerald-500/10 border-emerald-500/25'
                    }`}
                  >
                    <p className={`font-bold ${
                      item.color === 'sky'
                        ? 'text-sky-700 dark:text-sky-300'
                        : item.color === 'indigo'
                        ? 'text-indigo-700 dark:text-indigo-300'
                        : 'text-emerald-700 dark:text-emerald-300'
                    }`}>
                      {item.phase}
                    </p>
                    <p className="text-[11px] mt-1 leading-relaxed opacity-90">{item.summary}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Recovery & Fueling Strip */}
            <section className={`rounded-2xl p-5 ${cardCls}`}>
              <h3 className="font-bold text-sm mb-3">Evidence-Based Recovery &amp; Fueling Strip</h3>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className={`p-3 rounded-xl ${subCardCls}`}>
                  <p className="font-bold text-emerald-600 dark:text-emerald-400">Daily Protein</p>
                  <p className="mt-1">1.2–1.6 g/kg/day (0.4–0.5 g/kg/meal for older adults).</p>
                </div>
                <div className={`p-3 rounded-xl ${subCardCls}`}>
                  <p className="font-bold text-indigo-600 dark:text-indigo-400">Tendon Collagen (Optional)</p>
                  <p className="mt-1">15–30 g collagen/gelatin + 50 mg Vitamin C 60 min pre-loading.</p>
                </div>
                <div className={`p-3 rounded-xl ${subCardCls}`}>
                  <p className="font-bold text-sky-600 dark:text-sky-400">Hydration</p>
                  <p className="mt-1">Keep sweat loss &lt;2% BW; replace 1.5 L electrolyte fluid per kg lost.</p>
                </div>
                <div className={`p-3 rounded-xl ${subCardCls}`}>
                  <p className="font-bold text-amber-600 dark:text-amber-400">Sleep</p>
                  <p className="mt-1">7–9 hours (adults) • 8–10 hours (teens) for collagen &amp; neural repair.</p>
                </div>
              </div>
            </section>

            {/* Searchable Clinical Reference Tables */}
            <section className={`rounded-2xl p-5 space-y-4 ${cardCls}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'met', l: 'Grade × Speed MET Matrix' },
                    { id: 'fitness', l: 'Fitness Tier Matrix' },
                    { id: 'age', l: 'Age & Sex (FRIEND 2022)' },
                    { id: 'conditions', l: 'Health Condition Matrix' },
                    { id: 'myokines', l: 'Biochemistry & Myokines' }
                  ].map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setRefTab(t.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition ${
                        refTab === t.id ? 'bg-indigo-600 text-white' : darkMode ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {t.l}
                    </button>
                  ))}
                </div>
                {refTab === 'conditions' && (
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Filter condition..."
                      value={refSearch}
                      onChange={(e) => setRefSearch(e.target.value)}
                      className={`pl-8 pr-3 py-1.5 rounded-xl border text-xs ${darkMode ? 'bg-slate-800 border-slate-700 text-slate-100 placeholder:text-slate-400' : 'bg-slate-50 border-slate-300 text-slate-900'}`}
                    />
                  </div>
                )}
              </div>

              <div className="overflow-x-auto">
                {refTab === 'met' && (
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className={`border-b ${darkMode ? 'border-slate-800 text-slate-300' : 'border-slate-200 text-slate-700'}`}>
                        <th className="py-2 pr-4">Incline %</th>
                        <th className="py-2 pr-4">Angle (°)</th>
                        <th className="py-2 pr-4">{fmtSpeed(3.0)} (ACSM / Minetti)</th>
                        <th className="py-2 pr-4">{fmtSpeed(4.0)} (ACSM / Minetti)</th>
                        <th className="py-2 pr-4">{fmtSpeed(5.4)} (ACSM / Minetti)</th>
                        <th className="py-2">Rise / km</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${darkMode ? 'divide-slate-800' : 'divide-slate-200'}`}>
                      {[0, 2, 5, 8, 10, 12, 15, 20, 25].map((g) => {
                        const b3 = calcBioenergetics(g, 3.0, 70);
                        const b4 = calcBioenergetics(g, 4.0, 70);
                        const b5 = calcBioenergetics(g, 5.4, 70);
                        return (
                          <tr key={g}>
                            <td className="py-2 font-bold">{g}%</td>
                            <td className="py-2">{b3.angleDeg.toFixed(1)}°</td>
                            <td className="py-2">{b3.acsmMETs.toFixed(1)} / {b3.minettiMETs.toFixed(1)}</td>
                            <td className="py-2">{b4.acsmMETs.toFixed(1)} / {b4.minettiMETs.toFixed(1)}</td>
                            <td className="py-2 font-semibold text-indigo-600 dark:text-indigo-300">{b5.acsmMETs.toFixed(1)} / {b5.minettiMETs.toFixed(1)}</td>
                            <td className="py-2">{fmtRise(b3.verticalRisePerKm)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}

                {refTab === 'fitness' && (
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className={`border-b ${darkMode ? 'border-slate-800 text-slate-300' : 'border-slate-200 text-slate-700'}`}>
                        <th className="py-2 pr-4">Fitness Tier</th>
                        <th className="py-2 pr-4">VO2max Range</th>
                        <th className="py-2">Profile Description</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${darkMode ? 'divide-slate-800' : 'divide-slate-200'}`}>
                      {FITNESS_TIERS.map((t) => (
                        <tr key={t.id}>
                          <td className="py-2.5 font-bold">{t.label}</td>
                          <td className="py-2.5 text-indigo-600 dark:text-indigo-300 font-semibold">{t.range}</td>
                          <td className="py-2.5">{t.desc}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {refTab === 'age' && (
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className={`border-b ${darkMode ? 'border-slate-800 text-slate-300' : 'border-slate-200 text-slate-700'}`}>
                        <th className="py-2 pr-4">Age Decade</th>
                        <th className="py-2 pr-4">Male Median VO2max</th>
                        <th className="py-2 pr-4">Female Median VO2max</th>
                        <th className="py-2">Est. Tanaka HRmax (Midpoint)</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${darkMode ? 'divide-slate-800' : 'divide-slate-200'}`}>
                      {FRIEND_MEDIANS.map((r) => {
                        const mid = (r.minAge + r.maxAge) / 2;
                        const hr = Math.round(208 - 0.7 * mid);
                        return (
                          <tr key={r.label}>
                            <td className="py-2.5 font-bold">{r.label} yrs</td>
                            <td className="py-2.5">{r.male} mL/kg/min</td>
                            <td className="py-2.5">{r.female} mL/kg/min</td>
                            <td className="py-2.5 text-indigo-600 dark:text-indigo-300 font-semibold">~{hr} bpm (Mod: {Math.round(hr * 0.64)}–{Math.round(hr * 0.76)})</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}

                {refTab === 'conditions' && (
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className={`border-b ${darkMode ? 'border-slate-800 text-slate-300' : 'border-slate-200 text-slate-700'}`}>
                        <th className="py-2 pr-3">Condition</th>
                        <th className="py-2 pr-3">Cap / Target</th>
                        <th className="py-2 pr-3">Pace</th>
                        <th className="py-2">Key Clinical Note</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${darkMode ? 'divide-slate-800' : 'divide-slate-200'}`}>
                      {HEALTH_CONDITIONS.filter((c) =>
                        c.name.toLowerCase().includes(refSearch.toLowerCase()) ||
                        c.target.toLowerCase().includes(refSearch.toLowerCase())
                      ).map((c) => (
                        <tr key={c.id}>
                          <td className="py-2.5 pr-3 font-bold">{c.name}</td>
                          <td className={`py-2.5 pr-3 font-semibold ${
                            c.hardLock ? 'text-rose-600 dark:text-rose-400' : 'text-indigo-600 dark:text-indigo-300'
                          }`}>{c.target}</td>
                          <td className="py-2.5 pr-3">{c.speedNote}</td>
                          <td className="py-2.5">{c.risk}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {refTab === 'myokines' && (
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className={`border-b ${darkMode ? 'border-slate-800 text-slate-300' : 'border-slate-200 text-slate-700'}`}>
                        <th className="py-2 pr-3">Mediator / Myokine</th>
                        <th className="py-2 pr-3">Primary Source</th>
                        <th className="py-2">Key Systemic Effect During / After Incline Walking</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${darkMode ? 'divide-slate-800' : 'divide-slate-200'}`}>
                      {MYOKINE_MEDIATORS.map((m) => (
                        <tr key={m.name}>
                          <td className="py-2.5 pr-3 font-bold text-indigo-600 dark:text-indigo-300 whitespace-nowrap">{m.name}</td>
                          <td className="py-2.5 pr-3 opacity-85">{m.source}</td>
                          <td className="py-2.5">{m.effect}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </section>
          </div>
        )}
        </div>
      </main>

      {/* ====================================================================
          NON-OVERLAPPING CLINICAL DISCLAIMER FOOTER
         ==================================================================== */}
      <footer className={`max-w-7xl mx-auto px-4 mt-4 pt-5 pb-6 border-t text-center text-[11px] leading-relaxed ${
        darkMode ? 'border-slate-800/80 text-slate-400' : 'border-slate-200/80 text-slate-500'
      }`}>
        <p>
          Educational estimation tool based on ACSM, FRIEND Registry 2022, ACOG, AHA/ACC, and IWGDF clinical literature. Not a substitute for medical diagnosis or individualized physician clearance.
        </p>
        <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5">
          <a
            href="/privacy.html"
            className="font-medium underline underline-offset-2 hover:text-indigo-500 transition"
          >
            Privacy Policy
          </a>
          <a
            href="mailto:sankettolani.aimers@outlook.com"
            className="font-medium hover:text-indigo-500 transition"
          >
            Support
          </a>
          {user && (
            <button
              type="button"
              onClick={handleDeleteAccount}
              className="font-medium text-rose-500 hover:text-rose-600 dark:text-rose-400 dark:hover:text-rose-300 underline underline-offset-2 cursor-pointer transition"
            >
              Delete Account &amp; Data
            </button>
          )}
        </div>
      </footer>

      {/* ====================================================================
          MOBILE BOTTOM NAVIGATION BAR (< md)
         ==================================================================== */}
      <nav
        aria-label="Primary mobile navigation"
        className={`md:hidden fixed bottom-0 inset-x-0 z-30 border-t backdrop-blur-md px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] ${
          darkMode ? 'bg-slate-950/95 border-slate-800' : 'bg-white/95 border-slate-200'
        }`}
      >
        <div className="flex items-end justify-between max-w-md mx-auto">
          {primaryNav.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            if (item.id === 'record') {
              return (
                <button key={item.id} onClick={() => setActiveTab(item.id)} aria-label="Record"
                  className="flex flex-col items-center -mt-5 cursor-pointer">
                  <span className={`w-14 h-14 rounded-full flex items-center justify-center text-white shadow-lg shadow-orange-600/35 border-4 ${darkMode ? 'border-slate-950' : 'border-white'} bg-gradient-to-br from-[#f4511e] to-[#ff8a3d] transition-transform ${isActive ? 'scale-105' : ''}`}>
                    <Icon className="w-6 h-6 fill-white" />
                  </span>
                  <span className={`text-[10px] font-bold mt-1 ${isActive ? 'text-[#f4511e]' : darkMode ? 'text-slate-400' : 'text-slate-500'}`}>{item.short}</span>
                </button>
              );
            }
            return (
              <button key={item.id} onClick={() => setActiveTab(item.id)}
                className={`flex-1 flex flex-col items-center justify-center py-1 px-1 rounded-xl text-[10px] font-bold transition cursor-pointer ${
                  isActive ? 'text-[#f4511e]' : darkMode ? 'text-slate-400' : 'text-slate-500'
                }`}>
                <Icon className="w-5 h-5 mb-0.5" />
                <span className="truncate">{item.short}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* ====================================================================
          GYM-SIDE GUIDED WALK TIMER MODAL
         ==================================================================== */}
      <GuidedWalkModal
        open={showGuidedWalk}
        onClose={() => setShowGuidedWalk(false)}
        inclinePct={inclinePct}
        speedKmh={speedKmh}
        durationMin={sessionMetrics.durationMin}
        bio={bio}
        onBetaBlocker={onBetaBlocker}
        maxCap={clinicalCap.maxCap}
        noTreadmill={clinicalCap.noTreadmill}
        darkMode={darkMode}
        unitSystem={unitSystem}
        onLogWorkout={handleLogWorkout}
      />

      {/* ====================================================================
          QUICK SEARCH COMMAND PALETTE (Cmd/Ctrl + K)
         ==================================================================== */}
      <CommandPalette
        open={showPalette}
        onClose={() => setShowPalette(false)}
        navItems={navItems}
        bodyParts={BODY_PARTS}
        goalPresets={FUTURE_GOAL_PRESETS}
        conditions={HEALTH_CONDITIONS}
        onNavigateTab={(tabId, search) => {
          setShowWelcome(false);
          setActiveTab(tabId);
          if (search && tabId === 'reference') {
            setRefTab('conditions');
            setRefSearch(search);
          }
        }}
        onSelectBodyPart={(partId) => {
          setShowWelcome(false);
          setSelectedPartId(partId);
          setActiveTab('explorer');
        }}
        onSelectGoal={(preset) => {
          setShowWelcome(false);
          handleSelectGoalPreset(preset);
          setActiveTab('goals');
        }}
        onOpenTimer={() => {
          if (!clinicalCap.noTreadmill) setShowGuidedWalk(true);
        }}
        onOpenPrint={() => setShowPrintModal(true)}
        onToggleTheme={() => setDarkMode((d) => !d)}
        darkMode={darkMode}
      />

      {/* ====================================================================
          PRINT / EXPORT PERSONAL SUMMARY MODAL
         ==================================================================== */}
      {showPrintModal && (
        <div
          className="print-summary-overlay fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowPrintModal(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="print-modal-title"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`print-summary-card w-full max-w-2xl rounded-2xl p-6 max-h-[90vh] overflow-y-auto space-y-4 ${darkMode ? 'bg-slate-900 border border-slate-700' : 'bg-white'}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3 border-slate-200 dark:border-slate-800">
              <div>
                <h2 id="print-modal-title" className="font-bold text-lg">InclineIQ — Personal Clinical Summary</h2>
                <p className={`text-xs ${mutedText}`}>Generated {new Date().toLocaleDateString()}</p>
              </div>
              <div className="print-hide flex flex-wrap gap-1.5">
                <button
                  onClick={async () => {
                    const summaryText = [
                      'InclineIQ — Personal Clinical Summary',
                      `Profile: ${age}y ${sex}, ${fmtWeight(weightKg)}, est. VO2max ${userVO2max.toFixed(1)} mL/kg/min`,
                      `ACSM Status: ${screeningStatus.title}`,
                      `Safe Cap: ${clinicalCap.noTreadmill ? 'NO TREADMILL (Offload Required)' : `≤${clinicalCap.maxCap}% incline`}`,
                      `Start Prescription: ${clinicalCap.noTreadmill ? 'N/A' : `${prescription.startLow}%–${prescription.startHigh}% @ ${fmtSpeed(prescription.recSpeed)} | ${prescription.duration} | ${prescription.spacing}`}`,
                      `Future Goal: ${goalPreset.title} (${goalAnalysis.safeTargetIncline}% @ ${fmtSpeed(goalSpeed)} × ${goalDuration} min, ${goalFrequency}×/wk, est. ${goalAnalysis.estimatedWeeks} wks)`,
                      clinicalCap.reasons.length ? `Alerts: ${clinicalCap.reasons.join('; ')}` : 'Alerts: None'
                    ].join('\n');
                    try {
                      await navigator.clipboard.writeText(summaryText);
                      flashCopied('summary');
                    } catch {
                      window.prompt('Copy clinical summary:', summaryText);
                    }
                  }}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                    copiedKind === 'summary'
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                      : darkMode
                      ? 'bg-slate-800 border-slate-700 hover:bg-slate-700'
                      : 'bg-slate-100 border-slate-200 hover:bg-slate-200'
                  }`}
                >
                  {copiedKind === 'summary' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKind === 'summary' ? 'Copied!' : 'Copy Text'}
                </button>
                <button
                  onClick={handleCopyShareLink}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                    copiedKind === 'link'
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                      : darkMode
                      ? 'bg-slate-800 border-slate-700 hover:bg-slate-700'
                      : 'bg-slate-100 border-slate-200 hover:bg-slate-200'
                  }`}
                >
                  {copiedKind === 'link' ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
                  {copiedKind === 'link' ? 'Link Copied!' : 'Share Link'}
                </button>
                <button
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" /> Print / PDF
                </button>
                <button
                  onClick={() => setShowPrintModal(false)}
                  className="px-3 py-1.5 rounded-xl bg-slate-500/20 text-xs font-semibold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className={`p-3 rounded-xl ${subCardCls}`}>
                <p className="font-bold mb-1">Profile</p>
                <p>Age: {age} yrs | Sex: {sex} | Weight: {fmtWeight(weightKg)}</p>
                <p>Est. VO2max: {userVO2max.toFixed(1)} mL/kg/min</p>
                <p>ACSM Status: {screeningStatus.title}</p>
              </div>
              <div className={`p-3 rounded-xl ${subCardCls}`}>
                <p className="font-bold mb-1">Safe Starting Prescription</p>
                <p>Start Incline: {clinicalCap.noTreadmill ? 'NO TREADMILL' : `${prescription.startLow}%–${prescription.startHigh}%`}</p>
                <p>Target Speed: {prescription.recSpeed > 0 ? fmtSpeed(prescription.recSpeed) : 'N/A'} | {prescription.duration}</p>
                <p>Spacing: {prescription.spacing}</p>
              </div>
            </div>

            <div className={`p-3 rounded-xl text-xs ${subCardCls}`}>
              <p className="font-bold mb-1 text-indigo-600 dark:text-indigo-400">Future Goal Plan: {goalPreset.title}</p>
              <p>
                Target: {clinicalCap.noTreadmill ? 'Offload Required' : `${goalAnalysis.safeTargetIncline}% @ ${fmtSpeed(goalSpeed)} × ${goalDuration} min (${goalFrequency}×/wk)`} • Est. Safe Timeline: {goalAnalysis.estimatedWeeks} weeks
              </p>
              <p className="mt-1">
                Feasibility: {goalAnalysis.feasibility.label} • Weekly Output: {goalAnalysis.weeklyKcal.toLocaleString()} kcal &amp; ↑{fmtRise(goalAnalysis.weeklyRiseM)} ({goalAnalysis.weeklyFloors} floors)
              </p>
            </div>

            {clinicalCap.reasons.length > 0 && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs">
                <p className="font-bold mb-1">Active Clinical Caps &amp; Medication Alerts:</p>
                <ul className="list-disc pl-4 space-y-0.5">
                  {clinicalCap.reasons.map((r, i) => <li key={i}>{r}</li>)}
                </ul>
              </div>
            )}

            <div className={`p-3 rounded-xl text-xs ${subCardCls}`}>
              <p className="font-bold mb-1">Non-Negotiable Execution Rules</p>
              <p>• Walk hands-free • Turn on indoor fan (≥10–17 km/h) • 5–10 min flat (0%) cool-down • Synthetic socks &amp; ~10 mm drop shoes • Progress +1–2% every 1–2 weeks.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Small reusable status pill for Module 4
function StatusPill({ status }) {
  if (status === 'pass') {
    return <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 uppercase">Pass</span>;
  }
  if (status === 'borderline') {
    return <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 uppercase">Borderline</span>;
  }
  return <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-400 uppercase">Restrict</span>;
}