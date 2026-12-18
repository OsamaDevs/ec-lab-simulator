// Experiment 6 — Network Circuits: Series & Parallel Circuiting of Resistors
// Procedure / circuits: lab manual §4.7.2 (Fig. 4.7.2.1, Tab. 4.7.2.1) and §4.8.2 (Fig. 4.8.2.1,
// Tab. 4.8.2.1). Readings: the solved lab, pp. 24–27 ("measured" rows; its "calculated" rows are not used).
//
// The ammeter is moved between the test points ("break the connection X-Y and measure the current"),
// so every test point is its own correct circuit. While measuring voltages the ammeter stays at A-B.
import { autoSolution } from '../lab/autoSolution.js';
import { Fig, W, M, R, Src, Txt, Dot } from '../lab/schem.jsx';

const modules = [
  { id: 'R1', type: 'resistor', name: 'R1', label: '100Ω' },
  { id: 'R2', type: 'resistor', name: 'R2', label: '220Ω' },
  { id: 'R3', type: 'resistor', name: 'R3', label: '470Ω' },
];
const meters = [{ id: 'm1', title: 'I' }, { id: 'm2', title: 'V' }];
const MA = { dial: 'MA', ac: false };
const VDC = { dial: 'V', ac: false };
const SUP = 'psu.0-25V';
const GND = 'psu.0V';

const make = (nets, meterModes) => ({
  modules, meters, nets, meterModes,
  solution: autoSolution({ modules, nets, meterModes, dc: 10 }),
});

// ---- series (Fig. 4.7.2.1): A=+, B=R1 in, C=R1 out, D=R2 in, E=R2 out, F=R3 in, G=R3 out, H=− ----
const SEG = { AB: [SUP, 'R1.a'], CD: ['R1.b', 'R2.a'], EF: ['R2.b', 'R3.a'], GH: ['R3.b', GND] };
const PT = { B: 'R1.a', C: 'R1.b', D: 'R2.a', E: 'R2.b', F: 'R3.a', G: 'R3.b' };
const seriesNets = (ammeterAt) => Object.entries(SEG).flatMap(([k, [x, y]]) => (
  k === ammeterAt ? [[x, 'm1.mA'], ['m1.COM', y]] : [[x, y]]
));
const withVoltmeter = (nets, plus, minus) => nets.map((n) => [
  ...n, ...(n.includes(plus) ? ['m2.V'] : []), ...(n.includes(minus) ? ['m2.COM'] : []),
]);
const sI = (p) => make(seriesNets(p), { m1: MA });
const sV = (x, y) => make(withVoltmeter(seriesNets('AB'), PT[x], PT[y]), { m1: MA, m2: VDC });

// ---- parallel (Fig. 4.8.2.1): A-B total in, C-D / E-F / G-H the branches of R1 / R2 / R3, L-K total out ----
const BRANCH = { CD: 'R1', EF: 'R2', GH: 'R3' };
function parallelNets(ammeterAt, voltmeter = false) {
  const nets = [];
  const top = [];
  const bottom = ['R1.b', 'R2.b', 'R3.b'];
  if (ammeterAt === 'AB') { nets.push([SUP, 'm1.mA']); top.push('m1.COM'); } else top.push(SUP);
  for (const [p, r] of Object.entries(BRANCH)) {
    if (ammeterAt === p) { top.push('m1.mA'); nets.push(['m1.COM', `${r}.a`]); } else top.push(`${r}.a`);
  }
  if (ammeterAt === 'LK') { bottom.push('m1.mA'); nets.push(['m1.COM', GND]); } else bottom.push(GND);
  if (voltmeter) { top.push('m2.V'); bottom.push('m2.COM'); }
  return [...nets, top, bottom];
}
const pI = (p) => make(parallelNets(p), { m1: MA });

const circuits = {
  sAB: sI('AB'), sCD: sI('CD'), sEF: sI('EF'), sGH: sI('GH'),
  sBC: sV('B', 'C'), sDE: sV('D', 'E'), sFG: sV('F', 'G'), sBG: sV('B', 'G'),
  pAB: pI('AB'), pCD: pI('CD'), pEF: pI('EF'), pGH: pI('GH'), pLK: pI('LK'),
  pV: make(parallelNets('AB', true), { m1: MA, m2: VDC }),
};

const rec = (value, unit, ref) => ({ value, unit, source: 'solved-lab', estimated: false, ref: `Solved lab ${ref}` });
const ON10 = { mains: true, dc: 10 };
const NEED10 = { ar: ['مصدر DC على 10 V'], en: ['DC supply on 10 V'] };

const curStep = (circuit, pts, value, tab, ar, en) => ({
  circuit, expect: ON10, need: NEED10,
  text: { ar, en },
  readings: { m1: rec(value, 'mA', `${tab} — ${pts}`) },
});
const sVoltStep = (circuit, pts, value, ar, en) => ({
  circuit, expect: ON10, need: NEED10, text: { ar, en },
  readings: { m1: rec('12.83', 'mA', 'Tab. 4.7.2.1 — A-B'), m2: rec(value, 'V', `Tab. 4.7.2.1 — ${pts}`) },
});

const steps = [
  {
    circuit: 'sAB', expect: ON10, need: NEED10,
    text: {
      ar: 'توصيل المقاومات على التوالي — ركّب الدائرة 4.7.2.1 وطبّق 10 V DC على الدخل:\n'
        + '→ مخرج DC (A) ← جهاز I على mA ← R1 (100 Ω) (B)\n'
        + '→ R1 ← R2 (220 Ω) (C-D)\n'
        + '→ R2 ← R3 (470 Ω) (E-F)\n'
        + '→ R3 (G) ← 0V (H)\n'
        + 'افصل التوصيلات A-B و C-D و E-F و G-H واحدة ورا التانية، وقِس التيار في كل نقطة. أول نقطة: A-B.',
      en: 'Series circuiting of resistors — set up the experiment according to circuit 4.7.2.1 and apply 10 V DC to the input:\n'
        + '→ DC output (A) → meter I on mA → R1 (100 Ω) (B)\n'
        + '→ R1 → R2 (220 Ω) (C-D)\n'
        + '→ R2 → R3 (470 Ω) (E-F)\n'
        + '→ R3 (G) → 0V (H)\n'
        + 'Break the connections between A-B, C-D, E-F and G-H one after another and measure the current through the series circuit between the test points. First point: A-B.',
    },
    readings: { m1: rec('12.83', 'mA', 'Tab. 4.7.2.1 — A-B') },
  },
  curStep('sCD', 'C-D', '12.86', 'Tab. 4.7.2.1',
    'رجّع A-B متوصّلة، وافصل C-D وحط جهاز I (mA) بين C و D:\n→ R1 ← جهاز I ← R2',
    'Reconnect A-B, break C-D and put meter I (mA) between C and D:\n→ R1 → meter I → R2'),
  curStep('sEF', 'E-F', '12.86', 'Tab. 4.7.2.1',
    'رجّع C-D، وافصل E-F وحط جهاز I بين E و F:\n→ R2 ← جهاز I ← R3',
    'Reconnect C-D, break E-F and put meter I between E and F:\n→ R2 → meter I → R3'),
  curStep('sGH', 'H-G', '12.85', 'Tab. 4.7.2.1',
    'رجّع E-F، وافصل G-H وحط جهاز I بين G و H:\n→ R3 ← جهاز I ← 0V',
    'Reconnect E-F, break G-H and put meter I between G and H:\n→ R3 → meter I → 0V'),
  sVoltStep('sBC', 'B-C (V_R1)', '1.257',
    'قِس الجهود الجزئية. رجّع جهاز I بين A و B، وحط جهاز V على V (DC) بين B و C (على R1):\n→ VΩHz ← B، و COM ← C',
    'Then measure the partial voltages. Put meter I back between A and B, and meter V on V (DC) between B and C (across R1):\n→ VΩHz → B, COM → C'),
  sVoltStep('sDE', 'D-E (V_R2)', '2.79',
    'انقل جهاز V بين D و E (على R2).',
    'Move meter V to D-E (across R2).'),
  sVoltStep('sFG', 'F-G (V_R3)', '5.93',
    'انقل جهاز V بين F و G (على R3).',
    'Move meter V to F-G (across R3).'),
  sVoltStep('sBG', 'B-G (V_tot)', '9.978',
    'قِس الجهد الكلّي: حط جهاز V بين B و G (على R1 و R2 و R3 مع بعض). سجّل كل القيم في الجدول 4.7.2.1.',
    'Measure the total voltage at test points B-G (across R1, R2 and R3 together). Enter all measured values in table 4.7.2.1.'),
  {
    circuit: 'pAB', expect: ON10, need: NEED10,
    text: {
      ar: 'توصيل المقاومات على التوازي — ركّب الدائرة 4.8.2.1 وطبّق 10 V DC على الدخل:\n'
        + '→ مخرج DC (A) ← جهاز I على mA (B) ← الطرف الأول من R1 و R2 و R3\n'
        + '→ الطرف التاني من R1 و R2 و R3 (K) ← 0V (L)\n'
        + '• R1 = 100 Ω، R2 = 220 Ω، R3 = 470 Ω.\n'
        + 'افصل A-B و C-D و E-F و G-H و L-K واحدة ورا التانية وقِس التيار في كل مرة. أول نقطة: A-B (التيار الكلّي).',
      en: 'Parallel circuiting of resistors — set up the experiment according to circuit 4.8.2.1 and apply 10 V DC to the input:\n'
        + '→ DC output (A) → meter I on mA (B) → first terminal of R1, R2 and R3\n'
        + '→ second terminal of R1, R2 and R3 (K) → 0V (L)\n'
        + '• R1 = 100 Ω, R2 = 220 Ω, R3 = 470 Ω.\n'
        + 'Break the connections between A-B, C-D, E-F, G-H and L-K one after another and measure the current each time. First point: A-B (total current).',
    },
    readings: { m1: rec('161.6', 'mA', 'Tab. 4.8.2.1 — A-B') },
  },
  curStep('pCD', 'C-D', '93.6', 'Tab. 4.8.2.1',
    'رجّع A-B، وحط جهاز I في فرع R1 (بين C و D):\n→ الخط اللي فوق ← جهاز I ← R1',
    'Reconnect A-B and put meter I in the R1 branch (between C and D):\n→ top line → meter I → R1'),
  curStep('pEF', 'E-F', '45.3', 'Tab. 4.8.2.1',
    'حط جهاز I في فرع R2 (بين E و F):\n→ الخط اللي فوق ← جهاز I ← R2',
    'Put meter I in the R2 branch (between E and F):\n→ top line → meter I → R2'),
  curStep('pGH', 'G-H', '21.46', 'Tab. 4.8.2.1',
    'حط جهاز I في فرع R3 (بين G و H):\n→ الخط اللي فوق ← جهاز I ← R3',
    'Put meter I in the R3 branch (between G and H):\n→ top line → meter I → R3'),
  curStep('pLK', 'L-K', '161.8', 'Tab. 4.8.2.1',
    'حط جهاز I في الراجع (بين K و L):\n→ الخط اللي تحت (K) ← جهاز I ← 0V (L)',
    'Put meter I in the return line (between K and L):\n→ bottom line (K) → meter I → 0V (L)'),
  {
    circuit: 'pV', expect: ON10, need: NEED10,
    text: {
      ar: 'رجّع جهاز I بين A و B، وقِس الجهد على R1 و R2 و R3 (النقط D-K و F-K و H-K) بجهاز V على V (DC). النقط التلاتة على نفس الخطين، فالقراءة واحدة. سجّل القيم في الجدول 4.8.2.1.',
      en: 'Put meter I back between A and B and measure the voltages across the resistors R1, R2 and R3 (test points D-K, F-K, H-K) with meter V on V (DC). The three pairs of points are on the same two lines, so the reading is the same. Enter the measured values in table 4.8.2.1.',
    },
    readings: { m1: rec('161.6', 'mA', 'Tab. 4.8.2.1 — A-B'), m2: rec('10.01', 'V', 'Tab. 4.8.2.1 — D-K = F-K = H-K') },
  },
];

const LABEL = {
  sAB: 'mA: A-B', sCD: 'mA: C-D', sEF: 'mA: E-F', sGH: 'mA: G-H',
  sBC: 'V: B-C', sDE: 'V: D-E', sFG: 'V: F-G', sBG: 'V: B-G',
  pAB: 'mA: A-B', pCD: 'mA: C-D', pEF: 'mA: E-F', pGH: 'mA: G-H', pLK: 'mA: L-K', pV: 'V: D-K / F-K / H-K',
};

function Schematic({ which = 'sAB' }) {
  if (which.startsWith('s')) {
    return (
      <Fig label="Fig. 4.7.2.1" h={210}>
        <Src label="V = 10 V" />
        <W d="M44 40 H75 M105 40 H125 M165 40 H190 M230 40 H300 V120 M300 160 V170 H44" />
        <M x={90} y={40} kind="mA" />
        <R x={145} y={40} dir="h" label="R1 100Ω" ly={66} />
        <R x={210} y={40} dir="h" label="R2 220Ω" ly={66} />
        <R x={300} y={140} label="R3 470Ω" lx={220} ly={145} />
        <Txt x={60} y={30} size={11}>A</Txt><Txt x={112} y={30} size={11}>B</Txt>
        <Txt x={166} y={30} size={11}>C D</Txt><Txt x={232} y={30} size={11}>E F</Txt>
        <Txt x={308} y={168} size={11}>G</Txt><Txt x={150} y={186} size={11}>H</Txt>
        <Txt x={170} y={204} size={12} anchor="middle">{LABEL[which]}</Txt>
      </Fig>
    );
  }
  return (
    <Fig label="Fig. 4.8.2.1" h={210}>
      <Src label="V = 10 V" y2={170} />
      <W d="M44 40 H75 M105 40 H300 M44 170 H300 M140 40 V100 M220 40 V100 M300 40 V100 M140 140 V170 M220 140 V170 M300 140 V170" />
      <M x={90} y={40} kind="mA" />
      <R x={140} y={120} label="R1" /><R x={220} y={120} label="R2" /><R x={300} y={120} label="R3" />
      <Dot x={140} y={40} /><Dot x={220} y={40} /><Dot x={140} y={170} /><Dot x={220} y={170} />
      <Txt x={60} y={30} size={11}>A</Txt><Txt x={112} y={30} size={11}>B</Txt>
      <Txt x={146} y={70} size={11}>C D</Txt><Txt x={226} y={70} size={11}>E F</Txt><Txt x={306} y={70} size={11}>G H</Txt>
      <Txt x={60} y={186} size={11}>L</Txt><Txt x={112} y={186} size={11}>K</Txt>
      <Txt x={170} y={204} size={12} anchor="middle">{LABEL[which]}</Txt>
    </Fig>
  );
}

export default {
  id: 6,
  title: { ar: 'الدوائر الشبكية: توصيل المقاومات على التوالي والتوازي', en: 'Network Circuits: Series & Parallel Circuiting of Resistors' },
  manualRef: 'Manual §4.7.2, §4.8.2 — Fig. 4.7.2.1, 4.8.2.1, Tab. 4.7.2.1, 4.8.2.1',
  objective: {
    ar: 'بقياس التيار والجهد: إثبات إن التيار واحد في كل نقطة في دائرة التوالي وإن مجموع الجهود الجزئية بيساوي الجهد الكلّي؛ وإن الجهد واحد على كل المقاومات في دائرة التوازي وإن مجموع التيارات الجزئية بيساوي التيار الكلّي.',
    en: 'By measuring current and voltage, prove that the current is the same at every point in a series circuit and that the sum of the partial voltages gives the total voltage; and that the voltage on all resistors in a parallel circuit is the same and that the sum of the partial currents is equal to the total current.',
  },
  components: ['Resistors R1 = 100 Ω, R2 = 220 Ω, R3 = 470 Ω', 'DC supply set to 10 V', 'Bridge plugs', 'Test leads'],
  instruments: ['2 × PeakTech 3695 multimeter (mA DC, V DC)'],
  circuit: circuits.sAB,
  circuits,
  steps,
  Schematic,
};
