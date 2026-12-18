// Experiment 3 — Voltage Error Circuit & Current Error Circuit
// Procedure / circuits: lab manual §3.2 (Fig. 3.2.1 current error circuit, Fig. 3.2.2 voltage error
// circuit, Tab. 3.2.1, Tab. 3.2.2). Readings: the solved lab, pp. 17–18.
//   The manual asks for 22 Ω and 10 kΩ; the solved lab also recorded a 100 kΩ row, kept here.
//   For 100 kΩ the "R measured" column holds the nominal 100 kΩ (no ohmmeter reading was written).
// (see the note in exp01.jsx: meters come from the circuit engine; readings here are for checking it)
import { Fig, W, M, R, Src, Txt, Dot } from '../lab/schem.jsx';

const modules = [
  { id: 'R', type: 'resistor', name: 'R', label: 'R', options: ['22', '10k', '100k'], unit: 'Ω' },
];
const meters = [
  { id: 'm1', title: 'I' },
  { id: 'm2', title: 'V / Ω' },
];
const base = (nets, meterModes, solution) => ({ modules, meters, nets, meterModes, solution });

const circuits = {
  // the multimeter on Ω straight across the resistor (no supply)
  ohm: base(
    [['m2.V', 'R.a'], ['R.b', 'm2.COM']],
    { m2: { dial: 'OHM', ac: false } },
    {
      placements: { R: { row: 4, col: 6, dir: 'h' } },
      wires: [
        { a: 'm2:V', b: 'g:4:5', color: 'red' },
        { a: 'm2:COM', b: 'g:4:9', color: 'black' },
      ],
      bridges: ['h:4:5', 'h:4:8'],
      meters: { m2: { dial: 'OHM', ac: false } },
      values: { R: '22' },
    },
  ),
  // Fig. 3.2.1 current error circuit: the voltmeter is across R only (for low-ohmic loads)
  ce: base(
    [['psu.0-25V', 'm1.mA'], ['m1.COM', 'R.a', 'm2.V'], ['R.b', 'm2.COM', 'psu.0V']],
    { m1: { dial: 'MA', ac: false }, m2: { dial: 'V', ac: false } },
    {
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
      dc: 5,
      values: { R: '22' },
    },
  ),
  // Fig. 3.2.2 voltage error circuit: the voltmeter is across the supply, i.e. across ammeter + R
  // (for high-ohmic loads)
  ve: base(
    [['psu.0-25V', 'm1.mA', 'm2.V'], ['m1.COM', 'R.a'], ['R.b', 'm2.COM', 'psu.0V']],
    { m1: { dial: 'MA', ac: false }, m2: { dial: 'V', ac: false } },
    {
      placements: { R: { row: 4, col: 6, dir: 'h' } },
      wires: [
        { a: 'out:0-25V', b: 'm1:mA', color: 'red' },
        { a: 'm2:V', b: 'out:0-25V', color: 'red' },
        { a: 'm1:COM', b: 'g:4:5', color: 'black' },
        { a: 'm2:COM', b: 'g:4:9', color: 'black' },
        { a: 'g:5:9', b: 'out:0V', color: 'blue' },
      ],
      bridges: ['h:4:5', 'h:4:8', 'v:4:9'],
      meters: { m1: { dial: 'MA', ac: false }, m2: { dial: 'V', ac: false } },
      dc: 5,
      values: { R: '22' },
    },
  ),
};

const rec = (value, unit, ref) => ({ value, unit, source: 'solved-lab', ref: `Solved lab ${ref}`, estimated: false });

const steps = [
  {
    circuit: 'ohm',
    text: {
      ar: 'قِس القيمة الحقيقية للمقاومات المطلوبة (22 Ω و 10 kΩ) بالملتيميتر:\n'
        + '→ مدخل VΩHz في الجهاز ← طرف من R\n'
        + '→ مدخل COM في الجهاز ← الطرف التاني من R\n'
        + '• الجهاز على Ω، ومن غير مصدر جهد على المقاومة.\n'
        + '• اختار R من القائمة اللي فوق: 22 Ω، 10 kΩ، 100 kΩ.',
      en: 'First measure the exact resistance value of the specified resistors (22 Ω and 10 kΩ) with the multimeter:\n'
        + '→ meter VΩHz jack → one terminal of R\n'
        + '→ meter COM jack → the other terminal of R\n'
        + '• Meter on Ω, with no supply connected to the resistor.\n'
        + '• Choose R in the picker above: 22 Ω, 10 kΩ, 100 kΩ.',
    },
    expect: {},
    need: { ar: ['R = 22 Ω أو 10 kΩ أو 100 kΩ'], en: ['R = 22 Ω, 10 kΩ or 100 kΩ'] },
    cases: [
      { when: { values: { R: '22' } }, readings: { m2: rec('22.2', 'Ω', 'Tab. 3.2.1 — R measured') } },
      { when: { values: { R: '10k' } }, readings: { m2: rec('9.96', 'kΩ', 'Tab. 3.2.1 — R measured') } },
      { when: { values: { R: '100k' } }, readings: { m2: rec('100', 'kΩ', 'Tab. 3.2.1 — R measured (written as 100 kΩ)') } },
    ],
  },
  {
    circuit: 'ce',
    text: {
      ar: 'ركّب دائرة خطأ التيار حسب 3.2.1 (للمقاومات الصغيرة):\n'
        + '→ مخرج DC 0...25V ← جهاز I على mA\n'
        + '→ جهاز I ← المقاومة R\n'
        + '→ المقاومة R ← 0V\n'
        + '• جهاز V على V (DC) على التوازي مع R بس.\n'
        + 'قِس الجهد والتيار عند جهد دخل ثابت 5 V، عند R = 22 Ω و 10 kΩ، واحسب R = V / I.',
      en: 'Then assemble the current error circuit in accordance with 3.2.1 (for low-ohmic loads):\n'
        + '→ DC 0...25V output → meter I on mA\n'
        + '→ meter I → resistor R\n'
        + '→ resistor R → 0V\n'
        + '• Meter V on V (DC), in parallel with R only.\n'
        + 'Measure the voltage and current at a constant input voltage of 5 V at resistances 22 Ω and 10 kΩ respectively, and calculate R = V / I.',
    },
    expect: { mains: true, dc: 5 },
    need: { ar: ['مصدر DC على 5 V', 'R = 22 Ω أو 10 kΩ أو 100 kΩ'], en: ['DC supply on 5 V', 'R = 22 Ω, 10 kΩ or 100 kΩ'] },
    cases: [
      { when: { values: { R: '22' } }, readings: { m1: rec('175', 'mA', 'Tab. 3.2.1, 22 Ω'), m2: rec('3.86', 'V', 'Tab. 3.2.1, 22 Ω') } },
      { when: { values: { R: '10k' } }, readings: { m1: rec('0.56', 'mA', 'Tab. 3.2.1, 10 kΩ'), m2: rec('5.63', 'V', 'Tab. 3.2.1, 10 kΩ') } },
      { when: { values: { R: '100k' } }, readings: { m1: rec('0.05', 'mA', 'Tab. 3.2.1, 100 kΩ'), m2: rec('5.63', 'V', 'Tab. 3.2.1, 100 kΩ') } },
    ],
  },
  {
    circuit: 've',
    text: {
      ar: 'كرّر نفس القياسات على دائرة خطأ الجهد 3.2.2 (للمقاومات الكبيرة):\n'
        + '→ مخرج DC 0...25V ← جهاز I على mA\n'
        + '→ جهاز I ← المقاومة R\n'
        + '→ المقاومة R ← 0V\n'
        + '• جهاز V على V (DC) على التوازي مع المصدر (يعني على جهاز I و R مع بعض).\n'
        + 'سجّل القيم في الجدول 3.2.2 واحسب R = V / I.',
      en: 'Repeat these measurements on the voltage error circuit (3.2.2) (for high-ohmic loads):\n'
        + '→ DC 0...25V output → meter I on mA\n'
        + '→ meter I → resistor R\n'
        + '→ resistor R → 0V\n'
        + '• Meter V on V (DC), in parallel with the supply (across meter I and R together).\n'
        + 'Enter the values in table 3.2.2 and calculate R = V / I.',
    },
    expect: { mains: true, dc: 5 },
    need: { ar: ['مصدر DC على 5 V', 'R = 22 Ω أو 10 kΩ أو 100 kΩ'], en: ['DC supply on 5 V', 'R = 22 Ω, 10 kΩ or 100 kΩ'] },
    cases: [
      { when: { values: { R: '22' } }, readings: { m1: rec('175.6', 'mA', 'Tab. 3.2.2, 22 Ω'), m2: rec('4.23', 'V', 'Tab. 3.2.2, 22 Ω') } },
      { when: { values: { R: '10k' } }, readings: { m1: rec('0.56', 'mA', 'Tab. 3.2.2, 10 kΩ'), m2: rec('5.63', 'V', 'Tab. 3.2.2, 10 kΩ') } },
      { when: { values: { R: '100k' } }, readings: { m1: rec('0.05', 'mA', 'Tab. 3.2.2, 100 kΩ'), m2: rec('5.64', 'V', 'Tab. 3.2.2, 100 kΩ') } },
    ],
  },
];

const OHMS = { 22: 22, '10k': 10000, '100k': 100000 };

function Schematic({ which }) {
  if (which === 'ohm') {
    return (
      <Fig label="Ohmmeter across R" h={160}>
        <W d="M120 40 H240 V60 M240 100 V120 H120 M120 40 V65 M120 95 V120" />
        <M x={120} y={80} kind="Ω" />
        <R x={240} y={80} label="R" />
        <Txt x={20} y={84}>Ω-meter</Txt>
      </Fig>
    );
  }
  const ve = which === 've';
  return (
    <Fig label={ve ? 'Fig. 3.2.2 Voltage error circuit' : 'Fig. 3.2.1 Current error circuit'}>
      <Src label="V = 5 V" />
      {/* top: + → (V node) → mA → R ; bottom: R → − */}
      <W d={ve ? 'M44 40 H200 M230 40 H300 V80 M300 120 V160 H44' : 'M44 40 H140 M170 40 H300 V80 M300 120 V160 H44'} />
      <M x={ve ? 215 : 155} y={40} kind="mA" />
      <W d={ve ? 'M130 40 V85 M130 115 V160' : 'M230 40 V85 M230 115 V160'} />
      <M x={ve ? 130 : 230} y={100} kind="V" />
      <Dot x={ve ? 130 : 230} y={40} />
      <Dot x={ve ? 130 : 230} y={160} />
      <R x={300} y={100} label="R" />
      <path d="M262 34 L274 40 L262 46" fill="#1b2a3a" />
      <Txt x={262} y={28}>I</Txt>
    </Fig>
  );
}

export default {
  id: 3,
  title: { ar: 'دائرة خطأ الجهد ودائرة خطأ التيار', en: 'Voltage Error Circuit & Current Error Circuit' },
  manualRef: 'Manual §3.2 — Fig. 3.2.1, 3.2.2, Tab. 3.2.1, 3.2.2',
  objective: {
    ar: 'تحديد قيمة المقاومة بقياس الجهد والتيار على حمل كبير المقاومة وحمل صغير المقاومة، باستخدام دائرة خطأ الجهد ودائرة خطأ التيار. دائرة خطأ الجهد للأحمال الكبيرة، ودائرة خطأ التيار للأحمال الصغيرة.',
    en: 'Determine the resistance by measuring the voltage and current on a high-ohmic and a low-ohmic load, using the voltage error circuit and the current error circuit respectively. Use the voltage error circuit for high-ohmic loads and the current error circuit for low-ohmic loads.',
  },
  components: ['Resistors 22 Ω, 10 kΩ (and 100 kΩ in the solved lab)', 'DC supply 0...25V set to 5 V', 'Bridge plugs', 'Test leads'],
  instruments: ['2 × PeakTech 3695 multimeter (mA DC, V DC, Ω)'],
  circuit: circuits.ce,
  circuits,
  steps,
  Schematic,
};
