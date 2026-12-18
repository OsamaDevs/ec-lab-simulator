// Experiment 5 — Electrical Resistors: NTC Resistor (Thermistor)
// Procedure / circuit: lab manual §4.3.2 (Fig. 4.3.2.1, Tab. 4.3.2.1). Readings: the solved lab, p. 23,
// and the lab video "Exp 5 NTC.mp4".
//   The manual puts the voltmeter across the NTC; in the lab (video 1:29–1:46, 2:50–3:00) it was across the
//   supply output and read the set voltage (05.00 V, 28.90 V). The simulator follows the lab.
//   Currents of Tab. 4.3.2.1 are from the solved lab (identical to the table on the tablet in the video, 1:52).
//   Self-heating (video 3:04–3:10): at 28.9 V the current creeps up 08.51 → 08.53 → 08.56 mA. It is its own
//   step and is not mixed with the table's 28 V row (6.47 mA).
//   NTC alone on the ohmmeter (video 0:24): 05.12 kΩ at 23.7 °C room temperature.
//   The plotting step (diagram 4.3.2.2) is left out.
// (see the note in exp01.jsx: meters come from the circuit engine; readings here are for checking it)
import { Fig, W, M, R, Src, Txt, Dot } from '../lab/schem.jsx';

const modules = [
  { id: 'R1', type: 'resistor', name: 'R', label: '220Ω' },
  { id: 'NTC', type: 'ntc', name: 'NTC', label: 'R25≈6kΩ' },
];
const meters = [{ id: 'm1', title: 'I' }, { id: 'm2', title: 'V / Ω' }];
const MA = { dial: 'MA', ac: false };
const VDC = { dial: 'V', ac: false };
const OHM = { dial: 'OHM', ac: false };

const circuits = {
  // the NTC alone on the ohmmeter (no supply)
  ohm: {
    modules, meters,
    nets: [['m2.V', 'NTC.a'], ['NTC.b', 'm2.COM']],
    meterModes: { m2: OHM },
    solution: {
      placements: { NTC: { row: 4, col: 6, dir: 'h' } },
      wires: [
        { a: 'm2:V', b: 'g:5:6', color: 'red' },
        { a: 'm2:COM', b: 'g:5:8', color: 'black' },
      ],
      bridges: ['v:4:6', 'v:4:8'],
      meters: { m2: OHM },
    },
  },
  // Fig. 4.3.2.1 as wired in the lab: voltmeter on the supply output
  main: {
    modules, meters,
    nets: [
      ['psu.0-25V', 'R1.a', 'm2.V'],
      ['R1.b', 'm1.mA'],
      ['m1.COM', 'NTC.a'],
      ['NTC.b', 'm2.COM', 'psu.0V'],
    ],
    meterModes: { m1: MA, m2: VDC },
    solution: {
      // parts in one row, every wire from the socket under a pin (row 5), so no wire crosses a part
      placements: { R1: { row: 4, col: 2, dir: 'h' }, NTC: { row: 4, col: 6, dir: 'h' } },
      wires: [
        { a: 'out:0-25V', b: 'g:5:2', color: 'red' },
        { a: 'g:5:2', b: 'm2:V', color: 'red' },
        { a: 'g:5:4', b: 'm1:mA', color: 'red' },
        { a: 'm1:COM', b: 'g:5:6', color: 'black' },
        { a: 'g:5:8', b: 'm2:COM', color: 'black' },
        { a: 'g:5:8', b: 'out:0V', color: 'blue' },
      ],
      bridges: ['v:4:2', 'v:4:4', 'v:4:6', 'v:4:8'],
      meters: { m1: MA, m2: VDC },
      dc: 5,
    },
  },
};

const VOLTS = [5, 10, 15, 20, 25, 28];
const I_MA = ['1', '2', '3.06', '4.06', '5.06', '6.47'];
// the voltmeter on the supply shows the set voltage; the lab's meter read it exactly (05.00 V in the video)
const vSet = (v, ref) => ({ value: v.toFixed(2), unit: 'V', source: 'video', estimated: false, ref });

const steps = [
  {
    circuit: 'ohm',
    text: {
      ar: 'قبل التجربة: قِس مقاومة NTC لوحدها بالأوميتر، من غير مصدر:\n'
        + '→ مدخل VΩHz في جهاز القياس ← طرف NTC\n'
        + '→ الطرف التاني من NTC ← COM\n'
        + '• الجهاز على Ω. في المعمل قرأ 05.12 kΩ على درجة حرارة الغرفة 23.7 °C.',
      en: 'Before the experiment: measure the NTC on its own with the ohmmeter (no supply):\n'
        + '→ meter input VΩHz → NTC terminal\n'
        + '→ other NTC terminal → COM\n'
        + '• Meter on Ω. In the lab it read 05.12 kΩ at a room temperature of 23.7 °C.',
    },
    expect: {},
    readings: {
      m2: { value: '5.12', unit: 'kΩ', source: 'video', estimated: false, ref: 'Exp 5 NTC.mp4 @ 0:24 — 05.12 kΩ, room 23.7 °C' },
    },
  },
  {
    circuit: 'main',
    text: {
      ar: 'ركّب التجربة حسب الدائرة 4.3.2.1:\n'
        + '→ مخرج DC ← المقاومة R (220 Ω)\n'
        + '→ المقاومة R ← جهاز I على mA\n'
        + '→ جهاز I ← مقاومة NTC\n'
        + '→ مقاومة NTC ← 0V\n'
        + '• جهاز V على V DC على المصدر، يعني بين مخرج DC و 0V.\n'
        + 'ملاحظة: المانيوال بيحط جهاز V على الـ NTC، بس في المعمل اتقاس على المصدر، فبيقرا الجهد اللي انت ضابطه.',
      en: 'Set up the experiment according to circuit 4.3.2.1:\n'
        + '→ DC output → resistor R (220 Ω)\n'
        + '→ resistor R → meter I on mA\n'
        + '→ meter I → NTC resistor\n'
        + '→ NTC resistor → 0V\n'
        + '• Meter V on V (DC) across the supply: between the DC output and 0V.\n'
        + 'Note: the manual puts meter V across the NTC, but in the lab it was measured on the supply, so it reads the voltage you set.',
    },
    expect: null,
  },
  {
    circuit: 'main',
    text: {
      ar: 'شغّل MAINS وقِس التيار في مقاومة NTC عند الجهود اللي في الجدول 4.3.2.1:\n'
        + '• 5 V، 10 V، 15 V، 20 V، 25 V، 28 V.\n'
        + 'كل قياس بعد حوالي 30 ثانية من تغيير الجهد، عشان المقاومة توصل لحالة حرارية ثابتة.\n'
        + '• تنبيه: التيار في مقاومة NTC لازم ما يزيدش عن 150 mA.',
      en: 'Switch MAINS on and measure the current through the NTC resistor at the voltages specified in table 4.3.2.1:\n'
        + '• 5 V, 10 V, 15 V, 20 V, 25 V, 28 V.\n'
        + 'Make the individual measurements at intervals of approximately 30 seconds so that a thermally stable state is achieved after every voltage change.\n'
        + '• Attention: the current through the NTC resistor must not exceed 150 mA.',
    },
    expect: { mains: true },
    need: { ar: ['مصدر DC على 5، 10، 15، 20، 25 أو 28 V (اضغط مطوّل على + للسرعة)'], en: ['DC supply on 5, 10, 15, 20, 25 or 28 V (hold + to go faster)'] },
    cases: VOLTS.map((v, k) => ({
      when: { dc: v },
      readings: {
        m1: { value: I_MA[k], unit: 'mA', source: 'solved-lab', estimated: false, ref: `Solved lab Tab. 4.3.2.1 — ${v} V` },
        m2: vSet(v, v === 5 ? 'Exp 5 NTC.mp4 @ 1:40 — 05.00 V on the supply' : 'Voltmeter on the supply: the set voltage'),
      },
    })),
  },
  {
    circuit: 'main',
    text: {
      ar: 'سخونة الـ NTC، يعني التسخين الذاتي. القيم دي من فيديو المعمل، مش من الجدول:\n'
        + '• اضبط المصدر على 28.9 V. عشان تغيّر بخطوات 0.1 V، اضغط على شاشة المصدر.\n'
        + '• التيار بيطلع ببطء من 8.51 لـ 8.53 لـ 8.56 mA، لأن الـ NTC بيسخن ومقاومته بتقل.\n'
        + 'القيم دي مش صف 28 V في الجدول 4.3.2.1، اللي فيه 6.47 mA. الجهد هنا 28.9 V، والـ NTC كان شغّال وقت أطول.',
      en: 'NTC self-heating — values from the lab video, not from the table:\n'
        + '• Set the supply to 28.9 V (tap the supply display to change in 0.1 V steps).\n'
        + '• The current creeps up slowly: 8.51 → 8.53 → 8.56 mA, as the NTC warms up and its resistance falls.\n'
        + 'These are not the 28 V row of table 4.3.2.1 (6.47 mA): the voltage here is 28.9 V and the NTC had been running longer.',
    },
    expect: { mains: true, dc: 28.9 },
    need: { ar: ['مصدر DC على 28.9 V'], en: ['DC supply on 28.9 V'] },
    readings: {
      m1: { value: '8.51', unit: 'mA', source: 'video', estimated: false, ref: 'Exp 5 NTC.mp4 @ 3:04–3:10 — 08.51 → 08.53 → 08.56 mA' },
      m2: vSet(28.9, 'Exp 5 NTC.mp4 @ 3:00 — 28.90 V on the supply'),
    },
  },
  {
    circuit: 'main',
    expect: null,
    text: {
      ar: 'احسب قيم المقاومة R = V / I من التيارات المقاسة والجهود اللي في الجدول 4.3.2.1، وسجّلها في الجدول.',
      en: 'The resistance values required for the curve R = f(ϑ) can be calculated from the measured current values and the voltage values specified in table 4.3.2.1. Enter all the measured values in the table 4.3.2.1.',
    },
  },
];

function Schematic({ which }) {
  if (which === 'ohm') {
    return (
      <Fig label="NTC — Ω" h={150}>
        <W d="M120 40 H300 V75 M300 115 V130 H120 V100 M120 70 V40" />
        <M x={120} y={85} kind="Ω" />
        <R x={300} y={95} label="NTC" />
        <path d="M288 117 L296 117 L314 71" />
        <Txt x={150} y={30}>05.12 kΩ @ 23.7 °C</Txt>
      </Fig>
    );
  }
  return (
    <Fig label="Fig. 4.3.2.1 (V on the supply, as in the lab)">
      <Src />
      <Txt x={118} y={104}>V = 0 … 30 V</Txt>
      <W d="M44 40 H125 M165 40 H195 M225 40 H300 V80 M300 120 V160 H44 M95 40 V85 M95 115 V160" />
      <R x={145} y={40} dir="h" label="R 220 Ω" ly={66} />
      <M x={210} y={40} kind="mA" />
      <M x={95} y={100} kind="V" />
      <Dot x={95} y={40} /><Dot x={95} y={160} />
      <R x={300} y={100} label="NTC" />
      <path d="M288 122 L296 122 L314 76" />
      <path d="M262 34 L274 40 L262 46" fill="#1b2a3a" />
      <Txt x={262} y={28}>I</Txt>
    </Fig>
  );
}

export default {
  id: 5,
  title: { ar: 'المقاومات الكهربائية — NTC (Thermistor)', en: 'Electrical Resistors — NTC (Thermistor)' },
  manualRef: 'Manual §4.3.2 — Fig. 4.3.2.1, Tab. 4.3.2.1',
  objective: {
    ar: 'رسم منحنيات مقاومة NTC: R = f(ϑ) و I = f(V)، مع تغيير المقاومة بالتسخين الذاتي (حمل أعلى). مقاومة NTC بتقل كل ما درجة الحرارة تزيد.',
    en: 'Plot the characteristic curves of an NTC resistor statically, R = f(ϑ) and I = f(V). Produce a change in the resistance by a self-warm up (higher load). The resistance of an NTC resistor decreases as the temperature increases.',
  },
  components: ['NTC resistor (R25 ≈ 6 kΩ)', 'Resistor 220 Ω', 'DC supply 0...30 V', 'Bridge plugs', 'Test leads'],
  instruments: ['2 × PeakTech 3695 multimeter (mA DC, V DC, Ω)'],
  circuit: circuits.main,
  circuits,
  steps,
  Schematic,
};
