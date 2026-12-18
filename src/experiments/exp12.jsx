// Experiment 12 — Resonance Circuits (RLC)
// Procedure / circuits: lab manual §5.8.2 (Figure 5.8.2.1) and §5.9.2 (Figure 5.9.2.1).
// Readings: the solved lab, pp. 46 and 50 ("Measuring with the multimeter").
//   Multimeter only, as asked: the oscilloscope part of §5.8.2 (phase angle, figure 5.8.2.2) is left out,
//   and so are the pointer-diagram drawings (figures 5.9.2.2 / 5.9.2.3).
//   Function generator: U_rms = 3 V (sinusoidal), f = 1 kHz → the 0…20 Vpp output (3 V rms ≈ 8.5 Vpp).
import { autoSolution } from '../lab/autoSolution.js';
import { Fig, W, M, R, Src, Txt, Dot } from '../lab/schem.jsx';

const modules = [
  { id: 'L', type: 'inductor', name: 'L', label: '100mH' },
  { id: 'C', type: 'capacitor', name: 'C', label: '0.47µF' },
  { id: 'R', type: 'resistor', name: 'R', label: '470Ω' },
];
const meters = [{ id: 'm1', title: 'I' }, { id: 'm2', title: 'V' }];
const VAC = { dial: 'V', ac: true };
const MAAC = { dial: 'MA', ac: true };
const GEN = 'psu.0-20Vpp';
const GND = 'psu.0V';

// ---- series (Figure 5.8.2.1): A → L → B → C → C → R → D (0 V) ----
const SERIES = [[GEN, 'L.a'], ['L.b', 'C.a'], ['C.b', 'R.a'], ['R.b', GND]];
const PTS = { AB: ['L.a', 'L.b'], BC: ['C.a', 'C.b'], CD: ['R.a', 'R.b'] };
const seriesV = (k) => {
  const [p, n] = PTS[k];
  return SERIES.map((net) => [...net, ...(net.includes(p) ? ['m2.V'] : []), ...(net.includes(n) ? ['m2.COM'] : [])]);
};

// ---- parallel (Figure 5.9.2.1): A-B total; C-D in the R branch, E-F in the C branch, G-H in the L branch ----
const BRANCH = { CD: 'R', EF: 'C', GH: 'L' };
function parallelI(at) {
  const nets = [];
  const top = [];
  if (at === 'AB') { nets.push([GEN, 'm1.mA']); top.push('m1.COM'); } else top.push(GEN);
  for (const [p, part] of Object.entries(BRANCH)) {
    if (at === p) { top.push('m1.mA'); nets.push(['m1.COM', `${part}.a`]); } else top.push(`${part}.a`);
  }
  return [...nets, top, ['R.b', 'C.b', 'L.b', GND]];
}

const make = (nets, meterModes) => ({ modules, meters, nets, meterModes, solution: autoSolution({ modules, nets, meterModes }) });
const circuits = {
  sAB: make(seriesV('AB'), { m2: VAC }),
  sBC: make(seriesV('BC'), { m2: VAC }),
  sCD: make(seriesV('CD'), { m2: VAC }),
  pAB: make(parallelI('AB'), { m1: MAAC }),
  pCD: make(parallelI('CD'), { m1: MAAC }),
  pEF: make(parallelI('EF'), { m1: MAAC }),
  pGH: make(parallelI('GH'), { m1: MAAC }),
};

const rec = (value, unit, ref) => ({ value, unit, source: 'solved-lab', estimated: false, ref: `Solved lab ${ref}` });
const ON = { mains: true };
const NEED = { ar: ['مولّد الإشارة: 3 V rms جيبي، 1 kHz'], en: ['Function generator: 3 V rms sinusoidal, 1 kHz'] };

const steps = [
  {
    circuit: 'sAB', expect: ON, need: NEED,
    text: {
      ar: 'توصيل R و C و L على التوالي — ركّب الدائرة 5.8.2.1، ووصّل مولّد الإشارة على U_rms = 3 V (جيبي)، f = 1 kHz:\n'
        + '→ مخرج المولّد (A) ← L (100 mH) ← (B) ← C (0.47 µF) ← (C) ← R (470 Ω) ← (D) 0V\n'
        + 'قِس بالملتيميتر على V (AC). أول حاجة جهد الملف V_L (نقط القياس A-B):\n'
        + '• VΩHz ← A، و COM ← B.',
      en: 'Series circuiting of resistor, capacitor and coil — set up the experiment according to the circuit (figure 5.8.2.1), connect the function generator and set U_rms = 3 V (sinusoidal), f = 1 kHz:\n'
        + '→ generator output (A) → L (100 mH) → (B) → C (0.47 µF) → (C) → R (470 Ω) → (D) 0V\n'
        + 'Measuring with the multimeter on V (AC). First the coil voltage V_L (test points A-B):\n'
        + '• VΩHz → A, COM → B.',
    },
    readings: { m2: rec('3.324', 'V', 'p. 46 — U_L (A-B)') },
  },
  {
    circuit: 'sBC', expect: ON, need: NEED,
    text: { ar: 'جهد المكثف V_C (نقط القياس B-C): انقل جهاز V على C.', en: 'Capacitor voltage V_C (test points B-C): move meter V across C.' },
    readings: { m2: rec('1.768', 'V', 'p. 46 — U_C (B-C)') },
  },
  {
    circuit: 'sCD', expect: ON, need: NEED,
    text: {
      ar: 'الجهد الفعّال V_R (نقط القياس C-D): انقل جهاز V على R.\n'
        + '• احسب الجهد الكلي: V = √(V_R² + (V_L − V_C)²) — في الحل 2.93 V.',
      en: 'Active voltage V_R (test points C-D): move meter V across R.\n'
        + '• Calculate the total voltage: V = √(V_R² + (V_L − V_C)²) — solved lab: 2.93 V.',
    },
    readings: { m2: rec('2.485', 'V', 'p. 46 — U_R (C-D)') },
  },
  {
    circuit: 'pAB', expect: ON, need: NEED,
    text: {
      ar: 'توصيل R و C و L على التوازي — ركّب الدائرة 5.9.2.1، والمولّد على U_rms = 3 V (جيبي)، f = 1 kHz:\n'
        + '→ مخرج المولّد ← جهاز I على mA (AC) (A-B) ← طرف R و C و L\n'
        + '→ الطرف التاني من R و C و L ← 0V\n'
        + 'قِس بالملتيميتر. أول حاجة التيار الكلي I (نقط القياس A-B).',
      en: 'Parallel circuiting of resistor, capacitor and coil — set up the experiment according to the circuit (figure 5.9.2.1), connect the function generator and set U_rms = 3 V (sinusoidal), f = 1 kHz:\n'
        + '→ generator output → meter I on mA (AC) (A-B) → one terminal of R, C and L\n'
        + '→ other terminal of R, C and L → 0V\n'
        + 'Measuring with the multimeter. First the total current I (test points A-B).',
    },
    readings: { m1: rec('7.57', 'mA', 'p. 50 — I (A-B)') },
  },
  {
    circuit: 'pCD', expect: ON, need: NEED,
    text: { ar: 'التيار الفعّال I_R (نقط القياس C-D): حط جهاز I في فرع R.', en: 'Active current I_R (test points C-D): put meter I in the R branch.' },
    readings: { m1: rec('6.25', 'mA', 'p. 50 — I_R (C-D)') },
  },
  {
    circuit: 'pEF', expect: ON, need: NEED,
    text: { ar: 'تيار المكثف I_C (نقط القياس E-F): حط جهاز I في فرع C.', en: 'Capacitor current I_C (test points E-F): put meter I in the C branch.' },
    readings: { m1: rec('8.83', 'mA', 'p. 50 — I_C (E-F)') },
  },
  {
    circuit: 'pGH', expect: ON, need: NEED,
    text: {
      ar: 'تيار الملف I_L (نقط القياس G-H): حط جهاز I في فرع L.\n'
        + '• احسب زاوية الطور: tan φ = (I_C − I_L) / I_R — في الحل (8.83 − 4.68) / 6.25 = 0.664.',
      en: 'Coil current I_L (test points G-H): put meter I in the L branch.\n'
        + '• Calculate the phase angle: tan φ = (I_C − I_L) / I_R — solved lab: (8.83 − 4.68) / 6.25 = 0.664.',
    },
    readings: { m1: rec('4.68', 'mA', 'p. 50 — I_L (G-H)') },
  },
  {
    circuit: 'pGH',
    expect: null,
    text: {
      ar: 'حسابات لرسم مخططات المتجهات: B_C = ω·C، و B_L = 1 / (ω·L)، و G = 1 / R، و Y = √(G² + (B_C − B_L)²).',
      en: 'Calculations for constructing the pointer diagrams: B_C = ω·C, B_L = 1 / (ω·L), G = 1 / R, Y = √(G² + (B_C − B_L)²).',
    },
  },
];

const LABEL = {
  sAB: 'V: A-B (V_L)', sBC: 'V: B-C (V_C)', sCD: 'V: C-D (V_R)',
  pAB: 'mA: A-B (I)', pCD: 'mA: C-D (I_R)', pEF: 'mA: E-F (I_C)', pGH: 'mA: G-H (I_L)',
};

function Coil({ x, y }) {
  return <path d={`M${x} ${y - 20} q8 5 0 10 q8 5 0 10 q8 5 0 10 q8 5 0 10`} fill="none" />;
}
function Cap({ x, y }) {
  return <><path d={`M${x - 12} ${y - 4} H${x + 12} M${x - 12} ${y + 4} H${x + 12}`} strokeWidth="2.5" /></>;
}

function Schematic({ which = 'sAB' }) {
  if (which.startsWith('s')) {
    return (
      <Fig label="Figure 5.8.2.1" h={220}>
        <Src label="3 V rms, 1 kHz" y2={180} />
        <W d="M44 40 H220 V60 M220 100 V116 M220 124 V140 M220 140 V140 M220 180 H44" />
        <Coil x={220} y={80} />
        <Cap x={220} y={120} />
        <R x={220} y={160} label="" />
        <Txt x={234} y={84} size={11}>L 100 mH</Txt><Txt x={234} y={124} size={11}>C 0.47 µF</Txt><Txt x={234} y={164} size={11}>R 470 Ω</Txt>
        <Txt x={204} y={44} size={12}>A</Txt><Txt x={204} y={104} size={12}>B</Txt><Txt x={204} y={140} size={12}>C</Txt><Txt x={204} y={194} size={12}>D</Txt>
        <Txt x={170} y={214} size={12} anchor="middle">{LABEL[which]}</Txt>
      </Fig>
    );
  }
  return (
    <Fig label="Figure 5.9.2.1" h={220}>
      <Src label="3 V rms, 1 kHz" y2={180} />
      <W d="M44 40 H75 M105 40 H300 M140 40 V100 M220 40 V112 M300 40 V100 M140 140 V180 M220 128 V180 M300 140 V180 M44 180 H300" />
      <M x={90} y={40} kind="mA" />
      <R x={140} y={120} label="R" />
      <Cap x={220} y={120} />
      <Coil x={300} y={120} />
      <Txt x={112} y={150} size={10}>470Ω</Txt><Txt x={228} y={150} size={10}>0.47µF</Txt><Txt x={308} y={150} size={10}>100mH</Txt>
      <Dot x={140} y={40} /><Dot x={220} y={40} /><Dot x={140} y={180} /><Dot x={220} y={180} />
      <Txt x={60} y={30} size={11}>A</Txt><Txt x={112} y={30} size={11}>B</Txt>
      <Txt x={146} y={74} size={11}>C D</Txt><Txt x={226} y={74} size={11}>E F</Txt><Txt x={306} y={74} size={11}>G H</Txt>
      <Txt x={170} y={214} size={12} anchor="middle">{LABEL[which]}</Txt>
    </Fig>
  );
}

export default {
  id: 12,
  title: { ar: 'دوائر الرنين (RLC) — قياس بالملتيميتر', en: 'Resonance Circuits (RLC) — multimeter measurements' },
  manualRef: 'Manual §5.8.2, §5.9.2 — Figure 5.8.2.1, 5.9.2.1',
  objective: {
    ar: 'قياس الجهود V_R و V_C و V_L في دائرة توالي من مقاومة ومكثف وملف، وقياس التيارات I و I_L و I_C و I_R في دائرة توازي وحساب زاوية الطور φ.',
    en: 'Measure the voltages V_R, V_C and V_L in a series circuit of resistor, capacitor and coil; measure the currents I, I_L, I_C and I_R in a parallel circuit of resistor, capacitor and coil and calculate the phase angle φ.',
  },
  components: ['Resistor R = 470 Ω', 'Capacitor C = 0.47 µF', 'Coil L = 100 mH', 'Function generator 3 V rms, 1 kHz (sinusoidal)', 'Bridge plugs', 'Test leads'],
  instruments: ['2 × PeakTech 3695 multimeter (V AC, mA AC)'],
  circuit: circuits.sAB,
  circuits,
  steps,
  Schematic,
};
