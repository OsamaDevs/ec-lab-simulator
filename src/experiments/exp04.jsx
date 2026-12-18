// Experiment 4 — Electrical Resistors: Linear Resistor
// Procedure / circuit: lab manual §4.2.2 (Fig. 4.2.2.1, Tab. 4.2.2.1). Readings: the solved lab, p. 20.
//   Only the currents are measured; P = V·I and R = V/I are calculated by the student (the solved lab's
//   P and R rows are its own calculations from these currents). The plotting step (diagram 4.2.2.2) is left out.
// The meters are computed by the circuit engine (src/lab/engine.js) from the actual wiring. The recorded
// readings below are NOT shown on the meters: scripts/compare.mjs uses them to check the engine.
import { Fig, W, M, R, Src, Txt, Dot } from '../lab/schem.jsx';

const circuit = {
  modules: [{ id: 'R', type: 'resistor', name: 'R', label: 'R', options: ['100', '330'], unit: 'Ω' }],
  meters: [{ id: 'm1', title: 'I' }, { id: 'm2', title: 'V' }],
  nets: [
    ['psu.0-25V', 'm1.mA'],
    ['m1.COM', 'R.a', 'm2.V'],
    ['R.b', 'm2.COM', 'psu.0V'],
  ],
  meterModes: { m1: { dial: 'MA', ac: false }, m2: { dial: 'V', ac: false } },
  solution: {
    placements: { R: { row: 4, col: 6, dir: 'h' } },
    wires: [
      { a: 'out:0-25V', b: 'm1:mA', color: 'red' },
      { a: 'm1:COM', b: 'g:4:5', color: 'black' },
      { a: 'g:5:5', b: 'm2:V', color: 'red' },
      { a: 'm2:COM', b: 'g:4:9', color: 'black' },
      { a: 'g:5:9', b: 'out:0V', color: 'blue' },
    ],
    bridges: ['h:4:5', 'v:4:5', 'h:4:8', 'v:4:9'],
    meters: { m1: { dial: 'MA', ac: false }, m2: { dial: 'V', ac: false } },
    dc: 1,
    values: { R: '100' },
  },
};

const VOLTS = [1, 2, 4, 6, 8, 10];
const T = {
  100: ['10.07', '20.18', '40', '60.2', '80.1', '99.7'],
  330: ['3.08', '6.15', '12.35', '18.46', '24.66', '30.86'],
};
const cases = (r) => VOLTS.map((v, k) => ({
  when: { dc: v, values: { R: String(r) } },
  readings: {
    m1: { value: T[r][k], unit: 'mA', source: 'solved-lab', estimated: false, ref: `Solved lab Tab. 4.2.2.1 — ${r} Ω, ${v} V` },
  },
}));

const steps = [
  {
    text: {
      ar: 'ركّب التجربة حسب الدائرة 4.2.2.1:\n'
        + '→ مخرج DC 0...25V ← جهاز I على mA\n'
        + '→ جهاز I ← المقاومة R\n'
        + '→ المقاومة R ← 0V\n'
        + '• جهاز V على V (DC) على التوازي مع R.',
      en: 'Set up the experiment according to circuit 4.2.2.1:\n'
        + '→ DC 0...25V output → meter I on mA\n'
        + '→ meter I → resistor R\n'
        + '→ resistor R → 0V\n'
        + '• Meter V on V (DC), in parallel with R.',
    },
    expect: null,
  },
  {
    text: {
      ar: 'R = 100 Ω: شغّل MAINS وقِس التيار عند الجهود اللي في الجدول 4.2.2.1:\n• 1 V، 2 V، 4 V، 6 V، 8 V، 10 V.',
      en: 'R = 100 Ω: switch MAINS on and measure the current through the resistor at the voltages specified in table 4.2.2.1:\n• 1 V, 2 V, 4 V, 6 V, 8 V, 10 V.',
    },
    expect: { mains: true, values: { R: '100' } },
    need: { ar: ['R = 100 Ω', 'مصدر DC على 1، 2، 4، 6، 8 أو 10 V'], en: ['R = 100 Ω', 'DC supply on 1, 2, 4, 6, 8 or 10 V'] },
    cases: cases(100),
  },
  {
    text: {
      ar: 'R = 330 Ω: غيّر المقاومة وكرّر القياسات عند نفس الجهود:\n• 1 V، 2 V، 4 V، 6 V، 8 V، 10 V.',
      en: 'R = 330 Ω: change the resistor and repeat the measurements at the same voltages:\n• 1 V, 2 V, 4 V, 6 V, 8 V, 10 V.',
    },
    expect: { mains: true, values: { R: '330' } },
    need: { ar: ['R = 330 Ω', 'مصدر DC على 1، 2، 4، 6، 8 أو 10 V'], en: ['R = 330 Ω', 'DC supply on 1, 2, 4, 6, 8 or 10 V'] },
    cases: cases(330),
  },
  {
    text: {
      ar: 'احسب القدرة المفقودة بالقانون P = V · I، والمقاومة بالقانون R = V / I، لكل قراءة في الجدول 4.2.2.1.\n'
        + 'احسب الجهد اللي عنده بتوصل القدرة المفقودة للحد الأقصى (2 W) بالقانون V = √(P · R):\n'
        + '• عند R = 100 Ω\n'
        + '• عند R = 330 Ω',
      en: 'Then calculate the power loss with the formula P = V · I and the resistance with the formula R = V / I for every reading in table 4.2.2.1.\n'
        + 'Calculate the voltage at which the maximum power loss (2 W) is reached with the formula V = √(P · R):\n'
        + '• at R = 100 Ω\n'
        + '• at R = 330 Ω',
    },
    expect: null,
  },
];

function Schematic() {
  return (
    <Fig label="Fig. 4.2.2.1">
      <Src label="V = 0 … 10 V" />
      <W d="M44 40 H140 M170 40 H300 V80 M300 120 V160 H44 M230 40 V85 M230 115 V160" />
      <M x={155} y={40} kind="mA" />
      <M x={230} y={100} kind="V" />
      <Dot x={230} y={40} /><Dot x={230} y={160} />
      <R x={300} y={100} label="R" />
      <path d="M262 34 L274 40 L262 46" fill="#1b2a3a" />
      <Txt x={262} y={28}>I</Txt>
      <Txt x={200} y={190} size={12}>R = 100 Ω / 330 Ω</Txt>
    </Fig>
  );
}

export default {
  id: 4,
  title: { ar: 'المقاومات الكهربائية — المقاومات الخطية', en: 'Electrical Resistors — Linear Resistors' },
  manualRef: 'Manual §4.2.2 — Fig. 4.2.2.1, Tab. 4.2.2.1',
  objective: {
    ar: 'رسم منحنى I = f(V) لمقاومتين. المقاومة تسمّى خطية لما التيار اللي بيعدّي فيها يتغيّر بنسبة ثابتة مع الجهد، يعني منحنى I = f(V) خط مستقيم.',
    en: 'The curves of two resistors should be plotted statically, I = f(V). A resistor is referred to as linear when the current flowing through it changes proportionally to the applied voltage, i.e. the curve of I = f(V) is a straight line.',
  },
  components: ['Resistors 100 Ω, 330 Ω', 'DC supply 0...25V', 'Bridge plugs', 'Test leads'],
  instruments: ['2 × PeakTech 3695 multimeter (mA DC, V DC)'],
  circuit,
  steps,
  Schematic,
};
