// Additional evidence-based constants surfaced from the base research document
// ("Clinical Biomechanics, Bioenergetics, and Systemic Physiology of High-Grade Incline Treadmill Locomotion")

export const CLIMB_LANDMARKS = [
  { id: 'eiffel', name: 'Eiffel Tower', meters: 330, icon: '🗼' },
  { id: 'burj', name: 'Burj Khalifa', meters: 828, icon: '🏙️' },
  { id: 'fuji', name: 'Mount Fuji', meters: 3776, icon: '🗻' },
  { id: 'everest', name: 'Mount Everest', meters: 8849, icon: '🏔️' }
];

export const DEMO_PERSONAS = [
  {
    id: 'healthy_runner',
    label: 'Healthy Adult (35y)',
    desc: 'Cleared • Tier 4 • 20% Goal',
    data: {
      age: 35,
      sex: 'male',
      weightKg: 70,
      habitualActive: true,
      knownDisease: false,
      selectedSymptoms: [],
      selectedMeds: [],
      selectedConditions: ['healthy'],
      fitnessTierId: 'tier4',
      customVO2: '',
      inclinePct: 12,
      speedKmh: 4.8,
      readiness: {
        wbltCm: 11.5,
        slhrLeft: 26,
        slhrRight: 26,
        cstReps: 24,
        slsSec: 30,
        tugSec: 6.5,
        archPainFree: true,
        zeroMorningHeelPain: true
      }
    }
  },
  {
    id: 'knee_oa',
    label: 'Knee OA Beginner (52y)',
    desc: 'Cap ≤10.5% • Slow Uphill',
    data: {
      age: 52,
      sex: 'female',
      weightKg: 88,
      habitualActive: false,
      knownDisease: false,
      selectedSymptoms: [],
      selectedMeds: [],
      selectedConditions: ['knee_oa', 'obesity'],
      fitnessTierId: 'tier2',
      customVO2: '',
      inclinePct: 8,
      speedKmh: 3.0,
      readiness: {
        wbltCm: 9.5,
        slhrLeft: 16,
        slhrRight: 15,
        cstReps: 19,
        slsSec: 18,
        tugSec: 8.5,
        archPainFree: true,
        zeroMorningHeelPain: true
      }
    }
  },
  {
    id: 'senior_bb',
    label: 'Senior on Beta-Blocker (68y)',
    desc: 'Cap ≤10% • RPE / Talk Test',
    data: {
      age: 68,
      sex: 'male',
      weightKg: 76,
      habitualActive: true,
      knownDisease: true,
      selectedSymptoms: [],
      selectedMeds: ['beta_blockers', 'statins'],
      selectedConditions: ['htn_cad'],
      fitnessTierId: 'tier3',
      customVO2: '',
      inclinePct: 6,
      speedKmh: 3.2,
      readiness: {
        wbltCm: 8.5,
        slhrLeft: 12,
        slhrRight: 12,
        cstReps: 15,
        slsSec: 16,
        tugSec: 9.5,
        archPainFree: true,
        zeroMorningHeelPain: true
      }
    }
  }
];

export const SESSION_PHASES_TIMELINE = [
  {
    phase: 'Pre-Walk / Onset (0–3 min)',
    color: 'sky',
    summary: 'Central Command anticipates effort before blood-gas shifts. Heart rate & respiration accelerate via rapid vagal withdrawal while local arterioles begin dilating.'
  },
  {
    phase: 'Intra-Walk Climb (3–11+ min)',
    color: 'indigo',
    summary: 'Pure concentric lifting (>95% positive work above 15%) recruits large motor units (Henneman’s Size Principle). Coronary flow rises 3–4×; ~75% of energy becomes internal heat requiring active fan airflow.'
  },
  {
    phase: 'Post-Walk Window (0–4 hrs)',
    color: 'emerald',
    summary: 'EPOC elevates recovery burn; mast-cell histamine (H1/H2) dilates leg vessels (+20% conductance) driving post-exercise hypotension (PEH), while AMPK keeps GLUT4 glucose uptake elevated for ~4 hours.'
  }
];

export const MYOKINE_MEDIATORS = [
  { name: 'Nitric Oxide (NO)', source: 'Vascular endothelium', effect: 'Shear-stress vasodilation, lowers SBP 5–12 mmHg chronically, improves coronary perfusion.' },
  { name: 'Adenosine', source: 'Working muscle interstitium', effect: 'Couples metabolic demand to immediate arteriolar dilation and active hyperemia.' },
  { name: 'L-Lactate', source: 'Fast glycolytic fibers', effect: 'Fuel shuttle for heart/brain and upstream signaling molecule for PGC-1α mitochondrial growth.' },
  { name: 'AMPK / CaMKII', source: 'Skeletal muscle cytosol', effect: 'Insulin-independent GLUT4 translocation — turns working legs into a ~4-hour blood-sugar sponge.' },
  { name: 'IL-6 (Myokine)', source: 'Contracting muscle', effect: 'Acts anti-inflammatorily (unlike chronic adipose IL-6), stimulating IL-10 and lipid oxidation.' },
  { name: 'Irisin (FNDC5)', source: 'Trained muscle', effect: 'Supports white-to-beige fat thermogenesis and hippocampal neuroprotection.' },
  { name: 'BDNF', source: 'Brain & platelets', effect: 'Enhances focus, mood, synaptic plasticity, and long-term cognitive resilience.' },
  { name: 'Catecholamines', source: 'Sympathetic / adrenal', effect: 'Mobilizes free fatty acids and elevates cardiac output & stroke volume during steep climbs.' },
  { name: 'AEA & β-Endorphin', source: 'CNS / endocannabinoid', effect: 'Drives exercise-induced analgesia, stress buffering, and post-walk mood elevation.' },
  { name: 'GH & ANP', source: 'Pituitary & cardiac atria', effect: 'Growth hormone aids lipolysis & tissue repair; ANP balances plasma volume and natriuresis.' }
];
