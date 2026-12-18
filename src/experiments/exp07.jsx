// Experiment 7 — Mixed Series & Parallel Circuiting
// Procedure / circuit: lab manual §4.9.2 (Fig. 4.9.2.1, Tab. 4.9.2.1, Tab. 4.9.2.2).
// Readings: the solved lab's tables for this experiment are EMPTY (p. 28), so nothing is recorded here.
// The meters are computed by the circuit engine (src/lab/engine.js) from the actual wiring.
//   R1 = 22 Ω + R2 = 100 Ω in series with R3 = 330 Ω ∥ R4 = 680 Ω, V = 10 V.
import { autoSolution } from '../lab/autoSolution.js';
import { Fig, W, M, R, Src, Txt, Dot } from '../lab/schem.jsx';

const modules = [
  { id: 'R1', type: 'resistor', name: 'R1', label: '22Ω' },
  { id: 'R2', type: 'resistor', name: 'R2', label: '100Ω' },
  { id: 'R3', type: 'resistor', name: 'R3', label: '330Ω' },
  { id: 'R4', type: 'resistor', name: 'R4', label: '680Ω' },
];
const meters = [{ id: 'm1', title: 'I' }, { id: 'm2', title: 'V' }];
const MA = { dial: 'MA', ac: false };
const VDC = { dial: 'V', ac: false };

// A-B: total current (supply → R1); C-D: R3 branch (I1); E-F: R4 branch (I2)
function nets(ammeterAt, vAcross) {
  const out = [];
  if (ammeterAt === 'AB') out.push(['psu.0-25V', 'm1.mA'], ['m1.COM', 'R1.a']); else out.push(['psu.0-25V', 'R1.a']);
  out.push(['R1.b', 'R2.a']);
  const node = ['R2.b'];
  if (ammeterAt === 'CD') { node.push('m1.mA'); out.push(['m1.COM', 'R3.a']); } else node.push('R3.a');
  if (ammeterAt === 'EF') { node.push('m1.mA'); out.push(['m1.COM', 'R4.a']); } else node.push('R4.a');
  out.push(node, ['R3.b', 'R4.b', 'psu.0V']);
  if (vAcross) {
    const [p, n] = { R1: ['R1.a', 'R1.b'], R2: ['R2.a', 'R2.b'], R3: ['R3.a', 'R3.b'], R4: ['R4.a', 'R4.b'] }[vAcross];
    return out.map((net) => [...net, ...(net.includes(p) ? ['m2.V'] : []), ...(net.includes(n) ? ['m2.COM'] : [])]);
  }
  return out;
}
const make = (ammeterAt, vAcross) => {
  const n = nets(ammeterAt, vAcross);
  const meterModes = vAcross ? { m1: MA, m2: VDC } : { m1: MA };
  return { modules, meters, nets: n, meterModes, solution: autoSolution({ modules, nets: n, meterModes, dc: 10 }) };
};
const circuits = {
  AB: make('AB'), CD: make('CD'), EF: make('EF'),
  vR1: make('AB', 'R1'), vR2: make('AB', 'R2'), vR3: make('AB', 'R3'), vR4: make('AB', 'R4'),
};

const ON10 = { mains: true, dc: 10 };
const NEED10 = { ar: ['مصدر DC على 10 V'], en: ['DC supply on 10 V'] };

const vStep = (k, ar, en) => ({
  circuit: `v${k}`, expect: ON10, need: NEED10, text: { ar, en },
});

const steps = [
  {
    circuit: 'AB', expect: ON10, need: NEED10,
    text: {
      ar: 'ركّب التجربة حسب الدائرة 4.9.2.1 وطبّق 10 V DC على الدخل:\n'
        + '→ مخرج DC (A) ← جهاز I على mA (B) ← R1 (22 Ω)\n'
        + '→ R1 ← R2 (100 Ω)\n'
        + '→ R2 ← R3 (330 Ω) و R4 (680 Ω) على التوازي\n'
        + '→ الطرف التاني من R3 و R4 ← 0V\n'
        + 'افصل الدائرة عند نقط القياس A-B و C-D و E-F وقِس التيار كل مرة. أول نقطة: A-B (التيار الكلّي I_tot).',
      en: 'Set up the experiment according to circuit 4.9.2.1 and apply 10 V DC to the input:\n'
        + '→ DC output (A) → meter I on mA (B) → R1 (22 Ω)\n'
        + '→ R1 → R2 (100 Ω)\n'
        + '→ R2 → R3 (330 Ω) and R4 (680 Ω) in parallel\n'
        + '→ other terminal of R3 and R4 → 0V\n'
        + 'Disconnect the circuit at test points A-B, C-D and E-F and measure the current each time. First point: A-B (total current I_tot).',
    },
  },
  {
    circuit: 'CD', expect: ON10, need: NEED10,
    text: {
      ar: 'رجّع A-B، وحط جهاز I في فرع R3 (بين C و D) لقياس I₁:\n→ R2 ← جهاز I ← R3',
      en: 'Reconnect A-B and put meter I in the R3 branch (between C and D) to measure I₁:\n→ R2 → meter I → R3',
    },
  },
  {
    circuit: 'EF', expect: ON10, need: NEED10,
    text: {
      ar: 'رجّع C-D، وحط جهاز I في فرع R4 (بين E و F) لقياس I₂:\n→ R2 ← جهاز I ← R4',
      en: 'Reconnect C-D and put meter I in the R4 branch (between E and F) to measure I₂:\n→ R2 → meter I → R4',
    },
  },
  vStep('R1',
    'رجّع جهاز I بين A و B. قِس الجهود الجزئية بجهاز V على V (DC)، أولها على R1.',
    'Put meter I back between A and B. Then measure the partial voltages with meter V on V (DC), first across R1.'),
  vStep('R2', 'انقل جهاز V على R2.', 'Move meter V across R2.'),
  vStep('R3', 'انقل جهاز V على R3.', 'Move meter V across R3.'),
  vStep('R4',
    'انقل جهاز V على R4. سجّل القيم في الجدولين 4.9.2.1 و 4.9.2.2، واتأكد من الجهود الجزئية بالحساب.',
    'Move meter V across R4. Enter the measured values in tables 4.9.2.1 and 4.9.2.2 and check the partial voltages by calculation.'),
];

const LABEL = { AB: 'mA: A-B (I_tot)', CD: 'mA: C-D (I₁)', EF: 'mA: E-F (I₂)', vR1: 'V: R1', vR2: 'V: R2', vR3: 'V: R3', vR4: 'V: R4' };

function Schematic({ which = 'AB' }) {
  return (
    <Fig label="Fig. 4.9.2.1" h={220}>
      <Src label="V = 10 V" y2={180} />
      <W d="M44 40 H75 M105 40 H170 M210 40 H240 M280 40 H310 V110 M310 110 H290 M310 110 V160 H290 M250 110 H150 V180 H44 M250 160 H150" />
      <M x={90} y={40} kind="mA" />
      <R x={190} y={40} dir="h" label="R1 22Ω" ly={66} />
      <R x={260} y={40} dir="h" label="R2 100Ω" ly={66} />
      <R x={270} y={110} dir="h" label="R3 330Ω" ly={98} />
      <R x={270} y={160} dir="h" label="R4 680Ω" ly={148} />
      <Dot x={150} y={160} /><Dot x={310} y={110} />
      <Txt x={60} y={30} size={11}>A</Txt><Txt x={112} y={30} size={11}>B</Txt>
      <Txt x={296} y={128} size={11}>C D</Txt><Txt x={296} y={178} size={11}>E F</Txt>
      <Txt x={170} y={212} size={12} anchor="middle">{LABEL[which]}</Txt>
    </Fig>
  );
}

export default {
  id: 7,
  title: { ar: 'التوصيل المختلط توالي وتوازي', en: 'Mixed Series & Parallel Circuiting' },
  manualRef: 'Manual §4.9.2 — Fig. 4.9.2.1, Tab. 4.9.2.1, 4.9.2.2',
  objective: {
    ar: 'تحديد المقاومة الكلية في دائرة مختلطة بقياس التيار والجهد، والتأكد من النتيجة بالحساب: R12 = R1 + R2 و R34 = R3·R4 / (R3 + R4).',
    en: 'Determine the total resistance in a mixed circuit by measuring the current and voltage. Check the resulting resistance by calculation: R12 = R1 + R2 and R34 = R3·R4 / (R3 + R4).',
  },
  components: ['Resistors R1 = 22 Ω, R2 = 100 Ω, R3 = 330 Ω, R4 = 680 Ω', 'DC supply set to 10 V', 'Bridge plugs', 'Test leads'],
  instruments: ['2 × PeakTech 3695 multimeter (mA DC, V DC)'],
  circuit: circuits.AB,
  circuits,
  steps,
  Schematic,
};
