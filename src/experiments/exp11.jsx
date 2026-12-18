// Experiment 11 — Efficiency of Electrical Power
// Procedure / circuit: lab manual §9.2 (Fig. 9.2.1). Readings: the solved lab, p. 43.
//   R1 = R2 = 22 Ω simulate the losses on a line; RL = 220 Ω is the load; U = 15 V.
//   Fig. 9.2.1 draws an ammeter and a voltmeter on each side. The bench has two multimeters, so the
//   input side (terminals 1-2, P_in) and the output side (terminals 3-4, P_out) are measured one after the other.
//   The solved lab writes P_in = 0.84 "mW" and P_out = 0.704 "mW"; 56.4 mA × 14.94 V = 0.84 W, so the unit is W.
import { autoSolution } from '../lab/autoSolution.js';
import { Fig, W, M, R, Src, Txt, Dot } from '../lab/schem.jsx';

const modules = [
  { id: 'R1', type: 'resistor', name: 'R1', label: '22Ω' },
  { id: 'R2', type: 'resistor', name: 'R2', label: '22Ω' },
  { id: 'RL', type: 'resistor', name: 'RL', label: '220Ω' },
];
const meters = [{ id: 'm1', title: 'I' }, { id: 'm2', title: 'V' }];
const MA = { dial: 'MA', ac: false };
const VDC = { dial: 'V', ac: false };
const meterModes = { m1: MA, m2: VDC };

// R1: terminal 1 (a) → terminal 3 (b) · R2: terminal 4 (a) → terminal 2 (b)
const NETS = {
  in: [['psu.0-25V', 'm1.mA'], ['m1.COM', 'R1.a', 'm2.V'], ['R1.b', 'RL.a'], ['RL.b', 'R2.a'], ['R2.b', 'm2.COM', 'psu.0V']],
  out: [['psu.0-25V', 'R1.a'], ['R1.b', 'm1.mA'], ['m1.COM', 'RL.a', 'm2.V'], ['RL.b', 'R2.a', 'm2.COM'], ['R2.b', 'psu.0V']],
};
const circuits = Object.fromEntries(Object.entries(NETS).map(([k, nets]) => [k, {
  modules, meters, nets, meterModes, solution: autoSolution({ modules, nets, meterModes, dc: 15 }),
}]));

const rec = (value, unit, ref) => ({ value, unit, source: 'solved-lab', estimated: false, ref: `Solved lab p. 43 — ${ref}` });
const ON15 = { mains: true, dc: 15 };
const NEED15 = { ar: ['مصدر DC على 15 V'], en: ['DC supply on 15 V'] };

const steps = [
  {
    circuit: 'in', expect: ON15, need: NEED15,
    text: {
      ar: 'ركّب التجربة حسب الدائرة 9.2.1. المقاومتين R1 و R2 (22 Ω) بيمثّلوا الفقد في الخط، و RL = 220 Ω هي الحمل:\n'
        + '→ مخرج DC (15 V) ← جهاز I على mA ← الطرف 1 ← R1 ← الطرف 3 ← RL\n'
        + '→ RL ← الطرف 4 ← R2 ← الطرف 2 ← 0V\n'
        + '• جهاز V على V (DC) بين الطرفين 1 و 2.\n'
        + 'قِس التيار والجهد عند دخل الخط (الطرفين 1 و 2) لإيجاد P_in.',
      en: 'Set up the experiment according to circuit 9.2.1. The two resistors R1 and R2 (22 Ω) simulate the losses on a line; RL = 220 Ω is the load:\n'
        + '→ DC output (15 V) → meter I on mA → terminal 1 → R1 → terminal 3 → RL\n'
        + '→ RL → terminal 4 → R2 → terminal 2 → 0V\n'
        + '• Meter V on V (DC) between terminals 1 and 2.\n'
        + 'The power P_in fed into the line at terminals 1 and 2 must be found by measuring current and voltage.',
    },
    readings: { m1: rec('56.4', 'mA', 'P_in, I'), m2: rec('14.94', 'V', 'P_in, U') },
  },
  {
    circuit: 'out', expect: ON15, need: NEED15,
    text: {
      ar: 'انقل الجهازين لخرج الخط (الطرفين 3 و 4) لإيجاد P_out:\n'
        + '→ الطرف 3 ← جهاز I على mA ← RL\n'
        + '• جهاز V على V (DC) بين الطرفين 3 و 4 (على RL).',
      en: 'Move both meters to the output of the line (terminals 3 and 4) to find the power P_out given off by the line:\n'
        + '→ terminal 3 → meter I on mA → RL\n'
        + '• Meter V on V (DC) between terminals 3 and 4 (across RL).',
    },
    readings: { m1: rec('56.4', 'mA', 'P_out, I'), m2: rec('12.49', 'V', 'P_out, U') },
  },
  {
    circuit: 'out',
    expect: null,
    text: {
      ar: 'حوّل القيم المقاسة لقدرة بالقانون P = V · I، وبعدين احسب معامل الكفاءة η = P_out / P_in.\n'
        + '• في الحل: P_in = 0.84 W، P_out = 0.704 W، η = 0.836 = 83.6 %.',
      en: 'Convert the measured current and voltage values into power values with the formula P = V · I, then calculate the efficiency factor with the formula η = P_out / P_in.\n'
        + '• Solved lab: P_in = 0.84 W, P_out = 0.704 W, η = 0.836 = 83.6 %.',
    },
  },
];

function Schematic({ which = 'in' }) {
  return (
    <Fig label="Fig. 9.2.1" h={210}>
      <Src label="V = 15 V" y2={170} />
      <W d="M44 40 H75 M105 40 H150 M190 40 H300 V85 M300 125 V170 H190 M150 170 H44" />
      {which === 'in' ? <M x={90} y={40} kind="mA" /> : <><W d="M75 40 H105" /><M x={240} y={40} kind="mA" /></>}
      <R x={170} y={40} dir="h" label="R1 22Ω" ly={66} />
      <R x={170} y={170} dir="h" label="R2 22Ω" ly={158} />
      <R x={300} y={105} label="RL" lx={312} ly={140} />
      <Txt x={314} y={110} size={10}>220Ω</Txt>
      <Dot x={128} y={40} /><Dot x={128} y={170} /><Dot x={205} y={40} /><Dot x={205} y={170} />
      <Txt x={124} y={30} size={12}>1</Txt><Txt x={124} y={190} size={12}>2</Txt>
      <Txt x={201} y={30} size={12}>3</Txt><Txt x={201} y={190} size={12}>4</Txt>
      <Txt x={170} y={206} size={12} anchor="middle">{which === 'in' ? 'P_in: V on 1-2' : 'P_out: V on 3-4'}</Txt>
    </Fig>
  );
}

export default {
  id: 11,
  title: { ar: 'كفاءة القدرة الكهربية', en: 'Efficiency of Electrical Power' },
  manualRef: 'Manual §9.2 — Fig. 9.2.1',
  objective: {
    ar: 'تحديد معامل الكفاءة لدائرة مقاومات بسيطة (الشكل 9.2.1) بقياس التيار والجهد. η = P_out / P_in، ودايمًا أقل من 1 (أقل من 100 %).',
    en: 'Determine the efficiency factor on a simple resistor circuit (fig 9.2.1) by measuring current and voltage. η = P_out / P_in, always < 1 or < 100 %.',
  },
  components: ['Line resistors R1 = R2 = 22 Ω', 'Load RL = 220 Ω', 'DC supply set to 15 V', 'Bridge plugs', 'Test leads'],
  instruments: ['2 × PeakTech 3695 multimeter (mA DC, V DC)'],
  circuit: circuits.in,
  circuits,
  steps,
  Schematic,
};
