// Experiment 10 — Electrical Power (P) and Work (W)
// Procedure / circuit: lab manual §8.2 (Fig. 8.2.1, Tab. 8.2.1, Tab. 8.2.2). Readings: the solved lab, p. 40.
//   Measured currents only; the solved table's power row is a calculation (P = V·I) and is not shown on a meter.
//   Empty cells (12 V / 14 V, and 10 V for 33 Ω) have no recorded value.
// The meters are computed by the circuit engine (src/lab/engine.js) from the actual wiring. The recorded
// readings below are NOT shown on the meters: scripts/compare.mjs uses them to check the engine.
//   At the 33 Ω resistor the voltage must be limited to +8 V (max. power loss 2 W) — no reading above 8 V.
//   Plotting steps (diagrams 8.2.2 / 8.2.3) are left out.
import { autoSolution } from '../lab/autoSolution.js';
import { Fig, W, M, R, Src, Txt, Dot } from '../lab/schem.jsx';

const modules = [{ id: 'R', type: 'resistor', name: 'R', label: 'R', options: ['33', '100', '220'], unit: 'Ω' }];
const meters = [{ id: 'm1', title: 'I' }, { id: 'm2', title: 'V' }];
const MA = { dial: 'MA', ac: false };
const VDC = { dial: 'V', ac: false };
const nets = [['psu.0-25V', 'm1.mA'], ['m1.COM', 'R.a', 'm2.V'], ['R.b', 'm2.COM', 'psu.0V']];
const meterModes = { m1: MA, m2: VDC };
const circuit = { modules, meters, nets, meterModes, solution: autoSolution({ modules, nets, meterModes, dc: 2, values: { R: '33' } }) };

const VOLTS = [0, 2, 3, 4, 6, 8, 10, 12, 14];
// Tab. 8.2.1, I [mA] (solved lab p. 40); null = empty cell
const I = {
  33: ['0', '57', '85.2', '116.2', '171.1', '229.7', null, null, null],
  100: ['0', '19.85', '29.63', '40.4', '59.4', '80', '99.4', null, null],
  220: ['0', '9.1', '13.6', '18.56', '27.3', '36.88', '45.7', null, null],
};
const MAX = { 33: 8, 100: 14, 220: 14 };

const rec = (value, unit, ref) => ({ value, unit, source: 'solved-lab', ref: `Solved lab ${ref}` });
const cell = (r, k) => (I[r][k] !== null
  ? { m1: rec(I[r][k], 'mA', `Tab. 8.2.1 — R = ${r} Ω, ${VOLTS[k]} V`) }
  : null);

const rStep = (r, first) => ({
  expect: { mains: true, values: { R: r } },
  need: {
    ar: [`R = ${r} Ω`, `مصدر DC على ${VOLTS.filter((v) => v <= MAX[r] && v > 0).join(' / ')} V`],
    en: [`R = ${r} Ω`, `DC supply on ${VOLTS.filter((v) => v <= MAX[r] && v > 0).join(' / ')} V`],
  },
  text: first ? {
    ar: 'ركّب التجربة حسب الدائرة 8.2.1:\n'
      + '→ مخرج DC (0…14 V) ← جهاز I على mA ← المقاومة R\n'
      + '→ الطرف التاني من R ← 0V\n'
      + '• جهاز V على V (DC) على المقاومة R.\n'
      + 'قِس التيار في المقاومات 33 Ω و 100 Ω و 220 Ω عند الجهود اللي في الجدول 8.2.1. أول مقاومة: 33 Ω — الجهد لازم ما يعدّيش +8 V، وإلا هتعدّي أقصى قدرة مسموحة 2 W.',
    en: 'Set up the experiment according to the circuit 8.2.1:\n'
      + '→ DC output (0…14 V) → meter I on mA → resistor R\n'
      + '→ other terminal of R → 0V\n'
      + '• Meter V on V (DC) across R.\n'
      + 'Measure the currents through the resistors 33 Ω, 100 Ω and 220 Ω at the voltages of table 8.2.1. First 33 Ω — at the 33 Ω resistor the voltage must be limited to +8 V, otherwise the maximum permissible power loss of 2 W will be exceeded.',
  } : {
    ar: `غيّر المقاومة لـ ${r} Ω وكرّر القياسات عند جهود الجدول 8.2.1 (لحد ${MAX[r]} V).`,
    en: `Change the resistor to ${r} Ω and repeat the measurements at the voltages of table 8.2.1 (up to ${MAX[r]} V).`,
  },
  cases: VOLTS.map((v, k) => ({ when: { dc: v }, readings: v <= MAX[r] ? cell(r, k) : null })),
});

const steps = [
  rStep('33', true),
  rStep('100', false),
  rStep('220', false),
  {
    expect: null,
    text: {
      ar: 'سجّل التيارات المقاسة في الجدول 8.2.1 مع القدرة المحسوبة بالقانون P = V · I.\n'
        + 'بعدين احسب التيارات لمقاومات 2 W عند جهود الجدول 8.2.2 بالقانون I = P / V (V = 2، 2.5، 3، 4، 6، 8، 10، 12، 14 V).',
      en: 'Enter the measured currents together with the power values subsequently calculated with the formula P = V · I in table 8.2.1.\n'
        + 'To plot the power hyperboles for 2 W resistors, the corresponding currents for the voltages specified in table 8.2.2 must first be calculated with the formula I = P / V (V = 2, 2.5, 3, 4, 6, 8, 10, 12, 14 V).',
    },
  },
];

function Schematic() {
  return (
    <Fig label="Fig. 8.2.1" h={200}>
      <Src label="V = 0…14 V" y2={170} />
      <W d="M44 40 H75 M105 40 H300 V85 M300 125 V170 H44 M220 40 V90 M220 120 V170" />
      <M x={90} y={40} kind="mA" />
      <M x={220} y={105} kind="V" />
      <R x={300} y={105} label="R" lx={279} ly={110} />
      <Txt x={314} y={92} size={10}>33Ω</Txt><Txt x={314} y={106} size={10}>100Ω</Txt><Txt x={314} y={120} size={10}>220Ω</Txt>
      <Dot x={220} y={40} /><Dot x={220} y={170} />
    </Fig>
  );
}

export default {
  id: 10,
  title: { ar: 'القدرة الكهربية (P) والشغل (W)', en: 'Electrical Power (P) and Work (W)' },
  manualRef: 'Manual §8.2 — Fig. 8.2.1, Tab. 8.2.1, 8.2.2',
  smoke: true, // a resistor above 2 W smokes on the board (warning only; the meters keep measuring)
  objective: {
    ar: 'تحديد القدرة المتحوّلة في المقاومات الأومية (فقد القدرة) بقياس الجهد والتيار، وبعدين إيجاد منحنيات القدرة (hyperbolas) للمقاومات اللي أقصى قدرة ليها 2 W. القوانين: P = V·I = I²·R = V²/R، و W = P·t.',
    en: 'Determine the power converted into ohmic resistances (power loss) by measuring the voltage and current. Then find the power hyperboles for ohmic resistors in which a maximum power of 2 W may be converted. P = V·I = I²·R = V²/R, W = P·t.',
  },
  components: ['Resistors 33 Ω, 100 Ω, 220 Ω (2 W)', 'DC supply 0…14 V', 'Bridge plugs', 'Test leads'],
  instruments: ['2 × PeakTech 3695 multimeter (mA DC, V DC)'],
  circuit,
  steps,
  Schematic,
};
