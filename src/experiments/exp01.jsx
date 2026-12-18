// Experiment 1 — Electrical Circuit (Q, E, I, V, R)
// Source of the procedure / circuit: lab manual §1.2 (printed page 11, Fig. 1.2.1, Tab. 1.2.1).
// The solved lab has NO readings for this experiment (Tab. 1.2.1 is empty), so readings come from
// the user's lab videos where the meter is visible.
// The meters are computed by the circuit engine (src/lab/engine.js) from the actual wiring. The recorded
// readings below are NOT shown on the meters: scripts/compare.mjs uses them to check the engine.
//
// Reading fields:
//   value      — the string shown on the meter, exactly as recorded
//   unit       — display unit
//   source     — 'solved-lab' | 'video'
//   ref        — where the value came from

const circuit = {
  modules: [
    // Components start in the tray; the student places them. Any electrically equivalent
    // position/orientation is accepted (only the connections are checked).
    { id: 'S', type: 'switch', name: 'S', label: 'Switch' },
    { id: 'H', type: 'lamp', name: 'H', label: '15V' },
  ],
  meters: [
    { id: 'm1', title: 'I₁' },
    { id: 'm2', title: 'I₂' },
  ],
  // Correct electrical nets (what must be connected to what).
  nets: [
    ['psu.+15V', 'S.a'],
    ['S.b', 'm1.mA'],
    ['m1.COM', 'H.a'],
    ['H.b', 'm2.mA'],
    ['m2.COM', 'psu.0V'],
  ],
  meterModes: {
    m1: { dial: 'MA', ac: false },
    m2: { dial: 'MA', ac: false },
  },
  // One correct layout on the board (used by "Show solution").
  solution: {
    placements: {
      S: { row: 4, col: 2, dir: 'h' },
      H: { row: 4, col: 8, dir: 'h' },
    },
    wires: [
      { a: 'out:+15V', b: 'g:4:1', color: 'red' },
      { a: 'g:4:5', b: 'm1:mA', color: 'red' },
      { a: 'm1:COM', b: 'g:4:7', color: 'black' },
      { a: 'g:4:11', b: 'm2:mA', color: 'red' },
      { a: 'm2:COM', b: 'out:0V', color: 'blue' },
    ],
    bridges: ['h:4:1', 'h:4:4', 'h:4:7', 'h:4:10'],
    meters: { m1: { dial: 'MA', ac: false }, m2: { dial: 'MA', ac: false } },
  },
};

const mA = (value, source, ref) => ({ value, unit: 'mA', source, ref });

const steps = [
  {
    text: {
      ar: 'ركّب الدائرة البسيطة حسب المخطط 1.2.1:\n'
        + '→ مخرج +15V ← السويتش S\n'
        + '→ السويتش S ← جهاز القياس الأول على mA (I₁)\n'
        + '→ جهاز القياس الأول (I₁) ← اللمبة H\n'
        + '→ اللمبة H ← جهاز القياس الثاني على mA (I₂)\n'
        + '→ جهاز القياس الثاني (I₂) ← 0V\n'
        + '• اربط كل موديول بالثقب الكبير المجاور له بوصلة بيضاء صغيرة.\n'
        + '• اضبط الجهازين على mA (DC): السلك الداخل في µA/mA والخارج من COM.',
      en: 'Assemble the simple electrical circuit as shown in circuit diagram 1.2.1:\n'
        + '→ +15V output → switch S\n'
        + '→ switch S → first meter on mA (I₁)\n'
        + '→ first meter (I₁) → lamp H\n'
        + '→ lamp H → second meter on mA (I₂)\n'
        + '→ second meter (I₂) → 0V\n'
        + '• Join each module to the neighbouring big socket with a small white bridge plug.\n'
        + '• Set both meters to mA (DC): current in at µA/mA, out at COM.',
    },
    expect: null,
    readings: null,
  },
  {
    text: {
      ar: 'طبّق 15 V DC على الدائرة (شغّل MAINS) واقفل السويتش (دائرة مغلقة). قِس هل يمر تيار وما قيمته في I₁ و I₂، ولاحظ هل اللمبة مضيئة. سجّل القيم وحالة اللمبة في الجدول 1.2.1.',
      en: 'Apply 15 V DC to the circuit (switch MAINS on) and close the switch (closed circuit). Measure whether current flows and its value at I₁ and I₂, and note whether the lamp is alight. Enter the values and the lamp state in table 1.2.1.',
    },
    expect: { mains: true, switches: { S: 'closed' } },
    readings: {
      m1: mA('65.3', 'video', 'Exp 1 (Continued 3).mp4 @ 0:15 — meter shows 065.3 mA'),
      // second measuring point: the meter shows −065.1 at 0:48 (leads reversed for a moment) and 065.1 mA at 0:56
      m2: mA('65.1', 'video', 'Exp 1 (Continued 3).mp4 @ 0:48–0:56 — meter shows 065.1 mA'),
    },
  },
  {
    text: {
      ar: 'افتح السويتش (دائرة مفتوحة) مع بقاء الجهد 15 V. قِس I₁ و I₂ ولاحظ حالة اللمبة، وسجّلها في الجدول 1.2.1.',
      en: 'Open the switch (broken circuit) with 15 V still applied. Measure I₁ and I₂, note the lamp state and enter them in table 1.2.1.',
    },
    expect: { mains: true, switches: { S: 'open' } },
    readings: {
      m1: mA('0.00', 'video', 'Exp 1 (Continued 2).mp4 — switch off → meter reads zero'),
    },
  },
  {
    text: {
      ar: 'تحقّق هل يستمر مرور التيار عند فصل مصدر الجهد (أطفئ MAINS) والسويتش مغلق.',
      en: 'Then check whether current still flows when the power source is disconnected (MAINS off) and the switch is closed.',
    },
    expect: { mains: false, switches: { S: 'closed' } },
    readings: null,
  },
];

// Fig. 1.2.1 redrawn (V instead of the manual's U, as used in the lab).
function Schematic() {
  return (
    <svg viewBox="0 0 340 200" className="schematic" role="img" aria-label="Fig. 1.2.1">
      <g stroke="#1b2a3a" strokeWidth="2" fill="none">
        <path d="M40 40 H110 M150 40 H185 M215 40 H290 V85 M290 115 V160 H215 M185 160 H40" />
        <circle cx="40" cy="40" r="4" fill="#fff" />
        <circle cx="40" cy="160" r="4" fill="#fff" />
        <path d="M110 40 L146 26" />
        <circle cx="200" cy="40" r="15" fill="#fff" />
        <circle cx="200" cy="160" r="15" fill="#fff" />
        <circle cx="290" cy="100" r="15" fill="#fff" />
        <path d="M279 89 L301 111 M279 111 L301 89" />
        <path d="M40 50 V150" />
        <path d="M35 140 L40 150 L45 140" fill="#1b2a3a" />
      </g>
      <g fontFamily="Arial" fontSize="13" fill="#1b2a3a">
        <text x="28" y="44" textAnchor="end">+</text>
        <text x="28" y="164" textAnchor="end">−</text>
        <text x="48" y="104">V = 15 V</text>
        <text x="122" y="20">S</text>
        <text x="200" y="45" textAnchor="middle" fontSize="11">mA</text>
        <text x="200" y="165" textAnchor="middle" fontSize="11">mA</text>
        <text x="236" y="30">I₁ →</text>
        <text x="228" y="186">← I₂</text>
        <text x="314" y="104">H</text>
      </g>
    </svg>
  );
}

export default {
  id: 1,
  title: { ar: 'الدائرة الكهربائية (Q, E, I, V, R)', en: 'Electrical Circuit (Q, E, I, V, R)' },
  manualRef: 'Manual §1.2 — p. 11, Fig. 1.2.1, Tab. 1.2.1',
  objective: {
    ar: 'تركيب دائرة كهربائية بسيطة، ثم التحقق بالقياس هل للتيار نفس القيمة في كل نقاط الدائرة، وكيف يتصرف التيار عند فتح الدائرة أو فصل مصدر الجهد.',
    en: 'Assemble a simple electrical circuit and determine, by measuring, whether the current has the same value at all points in the circuit and how the current behaves when the circuit is broken or the power source is disconnected.',
  },
  components: ['Lamp H (15V)', 'Switch S', 'DC supply 15 V (+15V / 0V)', 'Bridge plugs', 'Test leads'],
  instruments: ['2 × PeakTech 3695 multimeter (mA DC)'],
  circuit,
  steps,
  Schematic,
};
