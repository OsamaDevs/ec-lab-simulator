// Experiment 8 — Unloaded & Loaded Voltage Divider
// Procedure / circuits: lab manual §4.10.2 (Fig. 4.10.2.1, Tab. 4.10.2.1) and §4.11.2 (Fig. 4.11.2.1,
// Tab. 4.11.2.1). Readings: the solved lab, pp. 31–34.
//   The potentiometer P (1 kΩ) has three terminals: A = start position (0), E = end position (10),
//   S = wiper. Its position 0…10 (angle of rotation α) is chosen in the picker.
//   Tab. 4.10.2.1 U1 at position 0 is written "10.8" in the solved lab; the meter in "Exp 8 Potentiometer.mp4"
//   reads 10.08 V at 1:03–1:09 (a 0 was dropped in the handwriting), so 10.08 is used.
//   Transcription notes: Tab. 4.11.2.1 position 0 was recorded in mV; R3 = 680 Ω at position 1 reads "0.572 V" (small handwriting).
//   The plotting steps (diagrams 4.10.2.2 / 4.11.2.2) are left out.
import { autoSolution } from '../lab/autoSolution.js';
import { Fig, W, M, R, Src, Txt, Dot } from '../lab/schem.jsx';

// The experiment has two separate parts, picked at the top of the page (exp.parts):
//   8a — unloaded divider (P only, meters V1 and V2) · 8b — loaded divider (P + R3, meter V3).
const POS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'];
const POT = { id: 'P', type: 'pot', name: 'P', label: '1kΩ', options: POS, labelFor: (v) => `1kΩ  α=${v}` };
const R3 = { id: 'R3', type: 'resistor', name: 'R3', label: 'R3', options: ['1k', '680', '330'], unit: 'Ω' };
const unloadedModules = [POT];
const loadedModules = [POT, R3];
const unloadedMeters = [{ id: 'm1', title: 'V1' }, { id: 'm2', title: 'V2' }];
const loadedMeters = [{ id: 'm2', title: 'V3' }];
const VDC = { dial: 'V', ac: false };

// P.a = A (start, 0) · P.w = S (wiper) · P.b = E (end, 10)
const unloadedNets = [
  ['psu.0-25V', 'P.b', 'm1.V'],
  ['P.w', 'm1.COM', 'm2.V'],
  ['P.a', 'm2.COM', 'psu.0V'],
];
const loadedNets = [
  ['psu.0-25V', 'P.b'],
  ['P.w', 'R3.a', 'm2.V'],
  ['P.a', 'R3.b', 'm2.COM', 'psu.0V'],
];
const circuits = {
  unloaded: {
    modules: unloadedModules, meters: unloadedMeters, nets: unloadedNets, meterModes: { m1: VDC, m2: VDC },
    solution: autoSolution({ modules: unloadedModules, nets: unloadedNets, meterModes: { m1: VDC, m2: VDC }, dc: 10, values: { P: '5' } }),
  },
  loaded: {
    modules: loadedModules, meters: loadedMeters, nets: loadedNets, meterModes: { m2: VDC },
    solution: autoSolution({ modules: loadedModules, nets: loadedNets, meterModes: { m2: VDC }, dc: 5, values: { P: '5', R3: '1k' } }),
  },
};

// Tab. 4.10.2.1 (solved lab p. 32), U = 10 V
const U1 = ['10.08', '9.17', '8.12', '7.07', '6.17', '5.06', '4.00', '3.027', '1.98', '0.977', '0'];
const U2 = ['0', '0.914', '1.96', '3.013', '3.926', '5.02', '6.07', '7.06', '8.10', '9.11', '10.08'];
// Tab. 4.11.2.1 (solved lab p. 34), U = 5 V; position 0 in mV
const U3 = {
  '1k': ['0.1', '0.67', '1.101', '1.415', '1.857', '2.224', '2.618', '3.055', '3.573', '4.39', '5.03'],
  680: ['0.1', '0.572', '1.023', '1.304', '1.7', '2.039', '2.407', '2.839', '3.362', '4.25', '5.02'],
  330: ['0.1', '0.531', '0.824', '1.031', '1.321', '1.59', '1.89', '2.288', '2.802', '3.84', '5.02'],
};
const rec = (value, unit, ref) => ({ value, unit, source: 'solved-lab', estimated: false, ref: `Solved lab ${ref}` });

const loadedStep = (r, first) => ({
  circuit: 'loaded',
  expect: { mains: true, dc: 5, values: { R3: r } },
  need: { ar: ['مصدر DC على 5 V', `R3 = ${r} Ω`, 'P على أي وضع من 0 لـ 10'], en: ['DC supply on 5 V', `R3 = ${r} Ω`, 'P on any position 0 to 10'] },
  text: first ? {
    ar: 'مقسّم الجهد مع حمل — ركّب الدائرة 4.11.2.1 وطبّق 5 V DC:\n'
      + '→ مخرج DC ← الطرف E من P (وضع 10)\n'
      + '→ الطرف A من P (وضع 0) ← 0V\n'
      + '→ الطرف S (المنزلق) ← الحمل R3 ← 0V\n'
      + '• جهاز V3 على V (DC) على R3 (بين S و A).\n'
      + 'قِس الجهد V3 عند كل أوضاع البوتنشيوميتر في الجدول 4.11.2.1 (0 لـ 10)، أول حمل R3 = 1 kΩ.',
    en: 'Loaded voltage divider — set up the experiment in accordance with circuit 4.11.2.1 and apply a DC voltage of 5 V:\n'
      + '→ DC output → terminal E of P (position 10)\n'
      + '→ terminal A of P (position 0) → 0V\n'
      + '→ terminal S (wiper) → load R3 → 0V\n'
      + '• Meter V3 on V (DC) across R3 (between S and A).\n'
      + 'Measure the voltage V3 for each of the potentiometer positions listed in table 4.11.2.1 (0 to 10), first with the load R3 = 1 kΩ.',
  } : {
    ar: `غيّر الحمل لـ R3 = ${r} Ω وكرّر القياسات عند كل أوضاع البوتنشيوميتر.`,
    en: `Change the load to R3 = ${r} Ω and repeat the measurements for every potentiometer position.`,
  },
  cases: POS.map((p, k) => ({
    when: { values: { P: p } },
    readings: { m2: rec(U3[r][k], k === 0 ? 'mV' : 'V', `Tab. 4.11.2.1 — R3 = ${r} Ω, position ${p}${r === '680' && k === 1 ? ' (handwriting small)' : ''}`) },
  })),
});

const unloadedSteps = [
  {
    circuit: 'unloaded',
    expect: { mains: true, dc: 10 },
    need: { ar: ['مصدر DC على 10 V', 'P على أي وضع من 0 لـ 10'], en: ['DC supply on 10 V', 'P on any position 0 to 10'] },
    text: {
      ar: 'مقسّم الجهد بدون حمل — ركّب الدائرة 4.10.2.1 وطبّق 10 V DC:\n'
        + '→ مخرج DC ← الطرف E من البوتنشيوميتر P 1 kΩ (وضع 10)\n'
        + '→ الطرف A من P (وضع 0) ← 0V\n'
        + '• جهاز V1 على V (DC) بين E و S، وجهاز V2 على V (DC) بين S و A.\n'
        + 'قِس الجهدين V1 و V2 عند كل وضع للبوتنشيوميتر في الجدول 4.10.2.1 (0 لـ 10). كل وضع بيقابل زاوية دوران α.',
      en: 'Unloaded voltage divider — set up the experiment according to circuit 4.10.2.1 and apply 10 V DC:\n'
        + '→ DC output → terminal E of potentiometer P 1 kΩ (position 10)\n'
        + '→ terminal A of P (position 0) → 0V\n'
        + '• Meter V1 on V (DC) between E and S, meter V2 on V (DC) between S and A.\n'
        + 'Measure the voltages V1 and V2 at each of the potentiometer positions specified in table 4.10.2.1 (0 to 10). The individual positions correspond to a specific angle (α).',
    },
    cases: POS.map((p, k) => ({
      when: { values: { P: p } },
      readings: {
        m1: rec(U1[k], 'V', `Tab. 4.10.2.1 — U1, position ${p}${k === 0 ? ' (meter in the video: 10.08 V)' : ''}`),
        m2: rec(U2[k], 'V', `Tab. 4.10.2.1 — U2, position ${p}`),
      },
    })),
  },
];
const loadedSteps = [
  loadedStep('1k', true),
  loadedStep('680', false),
  loadedStep('330', false),
  {
    circuit: 'loaded',
    expect: { dc: 5, values: { P: '5', R3: '330' } }, // "Show solution" sets the case being calculated
    text: {
      ar: 'احسب الجهد V3 على حمل R3 = 330 Ω عند وضع البوتنشيوميتر 5 (المنزلق في النص)، وقارنه بالقيمة المقاسة.',
      en: 'Calculate the voltage V3 on a load of R3 = 330 Ω at potentiometer setting 5 (centre position of the wiper), and compare it with the measured value.',
    },
  },
];

function Schematic({ which = 'unloaded' }) {
  const loaded = which === 'loaded';
  return (
    <Fig label={loaded ? 'Fig. 4.11.2.1' : 'Fig. 4.10.2.1'} h={210}>
      <Src label={loaded ? 'V = 5 V' : 'V = 10 V'} y2={170} />
      <W d="M44 40 H300 M44 170 H300 M170 40 V80 M170 120 V170 M182 100 H300" />
      <rect x="162" y="80" width="16" height="40" fill="#fff" />
      <path d="M150 128 L186 92" /><path d="M180 92 L186 92 L186 98" />
      <Txt x={140} y={84} size={12}>P 1kΩ</Txt>
      <Txt x={176} y={76} size={10}>10</Txt><Txt x={176} y={134} size={10}>0</Txt>
      <Txt x={306} y={44} size={12}>E</Txt><Txt x={306} y={104} size={12}>S</Txt><Txt x={306} y={174} size={12}>A</Txt>
      <Dot x={170} y={40} /><Dot x={170} y={170} />
      {loaded ? (
        <>
          <W d="M240 100 V115 M240 155 V170" />
          <R x={240} y={135} label="R3" lx={200} ly={150} />
          <Dot x={240} y={100} /><Dot x={240} y={170} />
          <Txt x={270} y={140} size={12}>V3</Txt>
        </>
      ) : (
        <>
          <Txt x={270} y={74} size={12}>V1</Txt><Txt x={270} y={140} size={12}>V2</Txt>
        </>
      )}
      <Txt x={170} y={200} size={11} anchor="middle">A = 0 · E = 10 · S = wiper</Txt>
    </Fig>
  );
}

export default {
  id: 8,
  title: { ar: 'مقسّم الجهد بدون حمل ومع حمل', en: 'Unloaded & Loaded Voltage Divider' },
  manualRef: 'Manual §4.10.2, §4.11.2 — Fig. 4.10.2.1, 4.11.2.1, Tab. 4.10.2.1, 4.11.2.1',
  objective: {
    ar: 'تركيب مقسّم جهد متغيّر ببوتنشيوميتر ورسم المنحنى V2 = f(α) بدون حمل، ثم المنحنى V3 = f(α) عند أحمال مختلفة (R3). الحمل R3 على التوازي مع جزء البوتنشيوميتر بيغيّر نسبة الجهود.',
    en: 'Set up a variable voltage divider with a potentiometer and plot the curve V2 = f(α); then assemble a variable loaded voltage divider and plot the characteristic curve V3 = f(α) at different loads (R3). The load R3 in parallel with part of the potentiometer changes the voltage ratio.',
  },
  components: ['Potentiometer P = 1 kΩ', 'Load resistors R3 = 330 Ω, 680 Ω, 1 kΩ', 'DC supply set to 10 V / 5 V', 'Bridge plugs', 'Test leads'],
  instruments: ['2 × PeakTech 3695 multimeter (V DC)'],
  circuit: circuits.unloaded,
  circuits,
  steps: [...unloadedSteps, ...loadedSteps], // all steps (used by scripts/compare.mjs)
  parts: [
    {
      key: 'a', title: { ar: '8أ — بدون حمل', en: '8a — Unloaded' }, circuit: circuits.unloaded, steps: unloadedSteps,
      // picking a load R3 here means the loaded divider: it opens part 8b with that R3
      jumpPicks: [{ id: 'R3', name: 'R3', options: R3.options, unit: 'Ω', toPart: 'b' }],
    },
    { key: 'b', title: { ar: '8ب — مع حمل (R3)', en: '8b — Loaded (R3)' }, circuit: circuits.loaded, steps: loadedSteps },
  ],
  Schematic,
};
