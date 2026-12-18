// Runs every step of the solved lab through the circuit engine, using each step's correct wiring
// ("Show solution" layout) and settings, and compares the engine's reading with the recorded one.
import { EXPERIMENTS } from '../src/experiments/index.js';
import { simulate } from '../src/lab/engine.js';
import { PARAMS } from '../src/lab/params.js';

const UNIT = { mA: 1e-3, V: 1, mV: 1e-3, 'Ω': 1, kΩ: 1e3, µA: 1e-6, A: 1 };

export function runAll({ params = PARAMS, noError = false, seed = 1 } = {}) {
  const rows = [];
  for (const { id, data: exp } of EXPERIMENTS) {
    exp.steps.forEach((step, si) => {
      const circuit = exp.circuits?.[step.circuit] ?? exp.circuit;
      const sol = circuit.solution;
      const recs = step.cases
        ? step.cases.filter((c) => c.readings).map((c) => ({ when: c.when, readings: c.readings }))
        : step.readings ? [{ when: {}, readings: step.readings }] : [];
      for (const { when, readings } of recs) {
        const init = Object.fromEntries(circuit.modules.filter((m) => m.options).map((m) => [m.id, m.options[0]]));
        const meters = Object.fromEntries(circuit.meters.map((m) => [m.id, { dial: 'OFF', ac: false }]));
        Object.assign(meters, structuredClone(sol.meters ?? {}));
        const switches = { ...(sol.switches ?? {}), ...(step.expect?.switches ?? {}), ...(when.switches ?? {}) };
        const bench = {
          wires: sol.wires, bridges: sol.bridges, placements: sol.placements, switches, meters,
          mains: when.mains ?? step.expect?.mains ?? true,
          dc: when.dc ?? step.expect?.dc ?? sol.dc ?? 0,
          values: { ...init, ...(sol.values ?? {}), ...(step.expect?.values ?? {}), ...(when.values ?? {}) },
        };
        const res = simulate(circuit, bench, { params, noError, seed });
        for (const [mid, r] of Object.entries(readings)) {
          if (!r || r.estimated) continue;
          const mine = parseFloat(r.value) * UNIT[r.unit];
          const eng = res.readings[mid];
          const engV = eng?.value ?? NaN;
          const diff = mine === 0 ? (Math.abs(engV) < 1e-9 ? 0 : null) : ((engV - mine) / Math.abs(mine)) * 100;
          rows.push({
            exp: id, step: si + 1, meter: mid, title: circuit.meters.find((m) => m.id === mid)?.title,
            setting: JSON.stringify({ dc: bench.dc, ...bench.values }),
            mine: `${r.value} ${r.unit}`, mineV: mine,
            engine: eng ? `${eng.text} ${eng.unit}` : '—', engV, exact: eng?.exact,
            diff, warnings: res.warnings.map((w) => w.key).join(','), ref: r.ref, source: r.source,
          });
        }
      }
    });
  }
  return rows;
}
