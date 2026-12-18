// Experiment 2 — Ohm's Law, Resistor & Colour Codes
// Procedure / circuit: lab manual §2.2 (Fig. 2.2.1, Fig. 2.2.2, Tab. 2.2.1, Tab. 2.2.2).
// Readings: the solved lab (Solved ELECTRICAL CIRCUIT LAB.pdf, pp. 13–14).
//   Only the currents were recorded (the voltmeter across R was not written down).
// The meters are computed by the circuit engine (src/lab/engine.js) from the actual wiring. The recorded
// readings below are NOT shown on the meters: scripts/compare.mjs uses them to check the engine.
// The plotting steps of the manual (diagrams 2.2.3 / 2.2.4) are left out on purpose.

const R_OPTIONS = ['100', '220', '330', '470', '680', '1000'];

const circuit = {
  modules: [
    { id: 'R', type: 'resistor', name: 'R', label: 'R', options: R_OPTIONS, unit: 'Ω' },
  ],
  meters: [
    { id: 'm1', title: 'I' },
    { id: 'm2', title: 'V' },
  ],
  nets: [
    ['psu.0-25V', 'm1.mA'],
    ['m1.COM', 'R.a', 'm2.V'],
    ['R.b', 'm2.COM', 'psu.0V'],
  ],
  meterModes: {
    m1: { dial: 'MA', ac: false },
    m2: { dial: 'V', ac: false },
  },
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
    dc: 4,
    values: { R: '100' },
  },
};

const SOLVED = 'Solved lab';
const I = (value, ref) => ({ value, unit: 'mA', source: 'solved-lab', ref: `${SOLVED} ${ref}`, estimated: false });

// Tab. 2.2.1 (solved lab p. 13): I [mA] against V at R = 100 Ω and R = 330 Ω
const T1_V = [0, 2, 4, 6, 8, 10, 12];
const T1 = {
  100: ['0', '20', '40', '59.5', '80.1', '99.5', '118.8'],
  330: ['0.11', '6.72', '12.29', '18.58', '24.86', '30.6', '36.86'],
};
// Tab. 2.2.2 (solved lab p. 14): I [mA] against R at V = 12 V, 8 V, 4 V
const T2 = {
  12: ['116.8', '54.6', '36.9', '25.66', '17.9', '12.04'],
  8: ['78', '36.72', '24.95', '17.02', '11.86', '8.06'],
  4: ['39', '18.6', '12.53', '8.72', '5.99', '4.07'],
};

const table1Cases = (r) => T1_V.map((v, k) => ({
  when: { dc: v, values: { R: String(r) } },
  readings: { m1: I(T1[r][k], `Tab. 2.2.1 — ${r} Ω, ${v} V`) },
}));
const table2Cases = Object.entries(T2).flatMap(([v, row]) => R_OPTIONS.map((r, k) => ({
  when: { dc: Number(v), values: { R: r } },
  readings: { m1: I(row[k], `Tab. 2.2.2 — ${v} V, ${r} Ω`) },
})));

const steps = [
  {
    text: {
      ar: 'ركّب الدائرة حسب المخطط 2.2.1:\n'
        + '→ مخرج DC 0...25V ← جهاز القياس I على mA\n'
        + '→ جهاز القياس I ← المقاومة R\n'
        + '→ المقاومة R ← 0V\n'
        + '• جهاز القياس V على V (DC) على التوازي مع المقاومة R.\n'
        + '• التيار يدخل جهاز I من µA/mA ويخرج من COM. الجهد يدخل جهاز V من VΩHz و COM.',
      en: 'Set up the experiment in accordance with fig. 2.2.1:\n'
        + '→ DC 0...25V output → meter I on mA\n'
        + '→ meter I → resistor R\n'
        + '→ resistor R → 0V\n'
        + '• Meter V on V (DC), in parallel with resistor R.\n'
        + '• Current enters meter I at µA/mA and leaves at COM. Meter V uses VΩHz and COM.',
    },
    expect: null,
  },
  {
    text: {
      ar: 'جدول 2.2.1 — R = 100 Ω:\n'
        + 'اختار R = 100 Ω، شغّل MAINS، واضبط مصدر DC 0...25V بزرار − و + على الجهود اللي في الجدول 2.2.1، وقِس التيار عند كل جهد:\n'
        + '• 0 V، 2 V، 4 V، 6 V، 8 V، 10 V، 12 V.',
      en: 'Table 2.2.1 — R = 100 Ω:\n'
        + 'Choose R = 100 Ω, switch MAINS on, set the DC 0...25V supply with − and + to the voltages in table 2.2.1 and measure the current at each one:\n'
        + '• 0 V, 2 V, 4 V, 6 V, 8 V, 10 V, 12 V.',
    },
    expect: { mains: true, values: { R: '100' } },
    need: { ar: ['R = 100 Ω', 'مصدر DC على 0، 2، 4، 6، 8، 10 أو 12 V'], en: ['R = 100 Ω', 'DC supply on 0, 2, 4, 6, 8, 10 or 12 V'] },
    cases: table1Cases(100),
  },
  {
    text: {
      ar: 'جدول 2.2.1 — R = 330 Ω:\n'
        + 'غيّر المقاومة لـ R = 330 Ω وكرّر نفس القياسات عند نفس الجهود:\n'
        + '• 0 V، 2 V، 4 V، 6 V، 8 V، 10 V، 12 V.',
      en: 'Table 2.2.1 — R = 330 Ω:\n'
        + 'Change the resistor to R = 330 Ω and repeat the measurements at the same voltages:\n'
        + '• 0 V, 2 V, 4 V, 6 V, 8 V, 10 V, 12 V.',
    },
    expect: { mains: true, values: { R: '330' } },
    need: { ar: ['R = 330 Ω', 'مصدر DC على 0، 2، 4، 6، 8، 10 أو 12 V'], en: ['R = 330 Ω', 'DC supply on 0, 2, 4, 6, 8, 10 or 12 V'] },
    cases: table1Cases(330),
  },
  {
    text: {
      ar: 'جدول 2.2.2 — ركّب الدائرة 2.2.2 (نفس التوصيل) لرسم I = f(R):\n'
        + 'قِس التيار عند الجهود الثابتة 4 V و 8 V و 12 V لكل مقاومة في الجدول 2.2.2:\n'
        + '• R = 100، 220، 330، 470، 680، 1000 Ω.',
      en: 'Table 2.2.2 — assemble circuit 2.2.2 (same wiring) for I = f(R):\n'
        + 'Measure the currents at the constant voltages 4 V, 8 V and 12 V for each resistance in table 2.2.2:\n'
        + '• R = 100, 220, 330, 470, 680, 1000 Ω.',
    },
    expect: { mains: true },
    need: { ar: ['مصدر DC على 4 أو 8 أو 12 V', 'R من الجدول'], en: ['DC supply on 4, 8 or 12 V', 'R from the table'] },
    cases: table2Cases,
  },
];

// Fig. 2.2.1 redrawn (V instead of the manual's U).
function Schematic() {
  return (
    <svg viewBox="0 0 340 200" className="schematic" role="img" aria-label="Fig. 2.2.1">
      <g stroke="#1b2a3a" strokeWidth="2" fill="none">
        <path d="M40 40 H140 M170 40 H300 V85 M300 125 V160 H40" />
        <path d="M220 40 V85 M220 115 V160" />
        <circle cx="40" cy="40" r="4" fill="#fff" />
        <circle cx="40" cy="160" r="4" fill="#fff" />
        <circle cx="155" cy="40" r="15" fill="#fff" />
        <circle cx="220" cy="100" r="15" fill="#fff" />
        <rect x="292" y="85" width="16" height="40" fill="#fff" />
        <path d="M40 50 V150" />
        <path d="M35 140 L40 150 L45 140" fill="#1b2a3a" />
        <path d="M250 34 L262 40 L250 46" fill="#1b2a3a" />
      </g>
      <g fontFamily="Arial" fontSize="13" fill="#1b2a3a">
        <text x="28" y="44" textAnchor="end">+</text>
        <text x="28" y="164" textAnchor="end">−</text>
        <text x="48" y="104">V = 0 … 12 V</text>
        <text x="155" y="45" textAnchor="middle" fontSize="11">mA</text>
        <text x="220" y="105" textAnchor="middle" fontSize="12">V</text>
        <text x="250" y="28">I</text>
        <text x="318" y="110">R</text>
      </g>
    </svg>
  );
}

export default {
  id: 2,
  title: { ar: 'قانون أوم والمقاومات وأكواد الألوان', en: "Ohm's Law, Resistor & Colour Codes" },
  manualRef: 'Manual §2.2 — Fig. 2.2.1, 2.2.2, Tab. 2.2.1, 2.2.2',
  objective: {
    ar: 'التحقق من قانون أوم: التيار I = f(V) عند مقاومة ثابتة R، والتيار I = f(R) عند جهد ثابت V. في الدائرة المغلقة التيار يتناسب طردياً مع الجهد عند ثبات المقاومة، وعكسياً مع المقاومة عند ثبات الجهد.',
    en: "Verify Ohm's law: the current I = f(V) at constant resistance R and I = f(R) at constant voltage V. In a closed circuit the current is proportional to the voltage at constant resistance, and inversely proportional to the resistance at constant voltage.",
  },
  components: ['Resistors 100 Ω, 220 Ω, 330 Ω, 470 Ω, 680 Ω, 1000 Ω', 'DC supply 0...25V', 'Bridge plugs', 'Test leads'],
  instruments: ['2 × PeakTech 3695 multimeter (mA DC, V DC)'],
  circuit,
  steps,
  Schematic,
};
