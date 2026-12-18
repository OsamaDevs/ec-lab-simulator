// Experiment 9 — Equivalent Voltage Source
// Procedure / circuit: lab manual §5.2 (Fig. 5.2.1, Tab. 5.2.1). Readings: the solved lab, p. 36.
//   The voltage-stabilised supply (Ri = 0 Ω) is biased with Ri = 22 Ω, giving terminals 1 and 2.
//   The plotting step (Fig. 5.2.2) is left out.
import { autoSolution } from '../lab/autoSolution.js';
import { Fig, W, M, R, Src, Txt, Dot } from '../lab/schem.jsx';

const modules = [
  { id: 'Ri', type: 'resistor', name: 'Ri', label: '22Ω' },
  { id: 'RL', type: 'resistor', name: 'RL', label: 'RL', options: ['100', '33'], unit: 'Ω' },
];
const meters = [{ id: 'm1', title: 'I' }, { id: 'm2', title: 'V12' }];
const MA = { dial: 'MA', ac: false };
const VDC = { dial: 'V', ac: false };

const NETS = {
  // no load: voltmeter on terminals 1 and 2, nothing else → V12 = V0
  noload: [['psu.0-25V', 'Ri.a'], ['Ri.b', 'm2.V'], ['m2.COM', 'psu.0V']],
  // short circuit: the ammeter alone between terminals 1 and 2 → Ik
  short: [['psu.0-25V', 'Ri.a'], ['Ri.b', 'm1.mA'], ['m1.COM', 'psu.0V']],
  // load: DC → Ri → ammeter (µA/mA in, COM out) → RL → 0V; voltmeter in parallel with RL
  load: [['psu.0-25V', 'Ri.a'], ['Ri.b', 'm1.mA'], ['m1.COM', 'RL.a', 'm2.V'], ['RL.b', 'm2.COM', 'psu.0V']],
};
const MODES = { noload: { m2: VDC }, short: { m1: MA }, load: { m1: MA, m2: VDC } };
const circuits = Object.fromEntries(Object.entries(NETS).map(([k, nets]) => [k, {
  modules, meters, nets, meterModes: MODES[k],
  reversibleMeters: ['m2'], // V12 is accepted either way round (reversed it reads negative)
  solution: autoSolution({ modules, nets, meterModes: MODES[k], dc: 5, values: k === 'load' ? { RL: '100' } : undefined }),
}]));

const rec = (value, unit, ref) => ({ value, unit, source: 'solved-lab', estimated: false, ref: `Solved lab Tab. 5.2.1 — ${ref}` });
const ON5 = { mains: true, dc: 5 };
const NEED5 = { ar: ['مصدر DC على 5 V'], en: ['DC supply on 5 V'] };

const steps = [
  {
    circuit: 'noload', expect: ON5, need: NEED5,
    text: {
      ar: 'ركّب التجربة حسب الدائرة 5.2.1. المصدر مثبّت الجهد (Ri = 0 Ω)، فاتحط معاه مقاومة Ri = 22 Ω على التوالي:\n'
        + '→ مخرج DC (5 V) ← Ri (22 Ω) ← الطرف 1\n'
        + '→ الطرف 2 ← 0V\n'
        + 'لتحديد الجهد الابتدائي V0: قِس الجهد V12 بين الطرفين 1 و 2 والحمل مفصول (تشغيل بدون حمل، V0 = V12):\n'
        + '• جهاز V12 على V (DC): VΩHz ← الطرف 1، و COM ← الطرف 2.',
      en: 'Set up the experiment according to circuit 5.2.1. Since the power supply unit is voltage-stabilised (Ri = 0 Ω), it has been biased with a resistance of Ri = 22 Ω:\n'
        + '→ DC output (5 V) → Ri (22 Ω) → terminal 1\n'
        + '→ terminal 2 → 0V\n'
        + 'To determine the initial voltage V0, measure the terminal voltage V12 on terminals 1 and 2 with the load resistor disconnected (no-load operation, V0 = V12):\n'
        + '• Meter V12 on V (DC): VΩHz → terminal 1, COM → terminal 2.',
    },
    readings: { m2: rec('4.94', 'V', 'U0') },
  },
  {
    circuit: 'short', expect: ON5, need: NEED5,
    text: {
      ar: 'لقياس تيار القصر Ik: شيل جهاز V12، ووصّل جهاز I على mA بين الطرفين 1 و 2:\n→ الطرف 1 ← µA/mA، و COM ← الطرف 2',
      en: 'An ammeter must be connected between terminals 1 and 2 to measure the short-circuit current Ik:\n→ terminal 1 → µA/mA, COM → terminal 2',
    },
    readings: { m1: rec('171', 'mA', 'Ik') },
  },
  {
    circuit: 'load', expect: { ...ON5, values: { RL: '100' } },
    need: { ar: ['مصدر DC على 5 V', 'RL = 100 Ω'], en: ['DC supply on 5 V', 'RL = 100 Ω'] },
    text: {
      ar: 'قِس تيار الحمل IL والجهد V12 على حمل RL = 100 Ω:\n'
        + '→ مخرج DC (5 V) ← Ri (22 Ω)\n'
        + '→ Ri ← جهاز I على mA (يدخل µA/mA ويخرج من COM)\n'
        + '→ COM بتاع جهاز I ← RL\n'
        + '→ الطرف التاني من RL ← 0V\n'
        + '• جهاز V12 على V (DC) على التوازي مع RL: VΩHz ← ناحية جهاز I، و COM ← ناحية 0V.',
      en: 'Then the load current IL and the voltage V12 must be measured on the load RL = 100 Ω:\n'
        + '→ DC output (5 V) → Ri (22 Ω)\n'
        + '→ Ri → meter I on mA (in at µA/mA, out at COM)\n'
        + '→ COM of meter I → RL\n'
        + '→ other terminal of RL → 0V\n'
        + '• Meter V12 on V (DC) in parallel with RL: VΩHz → the meter-I side, COM → the 0V side.',
    },
    readings: { m1: rec('42.7', 'mA', 'RL 100 Ω, IL'), m2: rec('4.33', 'V', 'RL 100 Ω, U12') },
  },
  {
    circuit: 'load', expect: { ...ON5, values: { RL: '33' } },
    need: { ar: ['مصدر DC على 5 V', 'RL = 33 Ω'], en: ['DC supply on 5 V', 'RL = 33 Ω'] },
    text: {
      ar: 'غيّر الحمل لـ RL = 33 Ω وقِس IL و V12 تاني.',
      en: 'Change the load to RL = 33 Ω and measure IL and V12 again.',
    },
    readings: { m1: rec('86.8', 'mA', 'RL 33 Ω, IL'), m2: rec('2.958', 'V', 'RL 33 Ω, U12') },
  },
];

const LABEL = { noload: 'No load: V12 = V0', short: 'Short circuit: Ik', load: 'Load RL: IL, V12' };

function Schematic({ which = 'noload' }) {
  return (
    <Fig label="Fig. 5.2.1" h={210}>
      <Src label="V = 5 V" y2={170} />
      <W d="M44 40 H110 M150 40 H300 V85 M300 125 V170 H44" />
      <R x={130} y={40} dir="h" label="Ri 22 Ω" ly={66} />
      <Dot x={200} y={40} /><Dot x={200} y={170} />
      <Txt x={196} y={30} size={12}>1</Txt><Txt x={196} y={190} size={12}>2</Txt>
      <R x={300} y={105} label="RL" />
      <Txt x={314} y={128} size={10}>100/33Ω</Txt>
      <path d="M200 50 V158" strokeDasharray="4 3" />
      <Txt x={206} y={110} size={12}>V12</Txt>
      <Txt x={170} y={205} size={12} anchor="middle">{LABEL[which]}</Txt>
    </Fig>
  );
}

export default {
  id: 9,
  title: { ar: 'مصدر الجهد المكافئ', en: 'Equivalent Voltage Source' },
  manualRef: 'Manual §5.2 — Fig. 5.2.1, Tab. 5.2.1',
  objective: {
    ar: 'رسم منحنى مصدر جهد مكافئ وخطوط المقاومة لحملين (RL = 100 Ω و 33 Ω)، بقياس القيم المميزة: الجهد الابتدائي V0، تيار القصر Ik، تيار الحمل IL، وجهد الأطراف V12.',
    en: 'Plot the curve of an equivalent voltage source as well as the resistance straight lines of two load resistors (RL = 100 Ω and RL = 33 Ω). To do this, measure the characteristic values initial voltage V0, short-circuit current Ik, load current IL and terminal voltage V12.',
  },
  components: ['Internal resistance Ri = 22 Ω', 'Load resistors RL = 100 Ω, 33 Ω', 'DC supply set to 5 V', 'Bridge plugs', 'Test leads'],
  instruments: ['2 × PeakTech 3695 multimeter (mA DC, V DC)'],
  circuit: circuits.noload,
  circuits,
  steps,
  Schematic,
};
