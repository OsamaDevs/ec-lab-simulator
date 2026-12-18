// Circuit engine: computes what every multimeter shows from the ACTUAL wiring on the board.
//
// 1. The board (wires, bridge plugs, placed parts, supply outputs, meter jacks) is reduced to
//    electrical nodes (union–find).
// 2. Every part becomes an element between two nodes: resistor, pot (two resistors), closed switch,
//    lamp / NTC / LED (non-linear, solved by iteration), capacitor, coil, meters (voltmeter 10 MΩ,
//    ammeter shunt), supply outputs (voltage source with a current limit).
// 3. Modified nodal analysis, once for DC and once per AC frequency (phasors): the generator
//    (Exp 12) and the 24 V~ sockets.
// 4. Meters: reading = computed value × (1 + random error ≤ 2 %), the error fixed per circuit state,
//    shown like the 4000-count PeakTech 3695 (auto-range, OL above the top range).
import { bridgeNodes, outNode, OUTPUTS, AC_SOCKETS } from './boardLayout.js';
import { terminalMap } from './netlist.js';
import { PARAMS, parseValue } from './params.js';

const GMIN = 1e-12; // tiny conductance from every node to 0 V, so floating parts still solve
const OPEN = 1e12;
const GND = 'out:0V';

// ---------------- union–find ----------------
function makeUF() {
  const p = new Map();
  const find = (a) => {
    if (!p.has(a)) p.set(a, a);
    let r = a;
    while (p.get(r) !== r) r = p.get(r);
    while (p.get(a) !== r) { const n = p.get(a); p.set(a, r); a = n; }
    return r;
  };
  const union = (a, b) => { const x = find(a), y = find(b); if (x !== y) p.set(x, y); };
  return { find, union };
}

// ---------------- complex dense solver ----------------
function solveComplex(n, A, b) {
  // A: array of n rows, each [re[], im[]]; b: [re[], im[]]
  const ar = A.map((r) => r[0].slice()), ai = A.map((r) => r[1].slice());
  const br = b[0].slice(), bi = b[1].slice();
  for (let c = 0; c < n; c++) {
    let piv = c, best = -1;
    for (let r = c; r < n; r++) {
      const m = ar[r][c] ** 2 + ai[r][c] ** 2;
      if (m > best) { best = m; piv = r; }
    }
    if (best < 1e-300) continue;
    [ar[c], ar[piv]] = [ar[piv], ar[c]]; [ai[c], ai[piv]] = [ai[piv], ai[c]];
    [br[c], br[piv]] = [br[piv], br[c]]; [bi[c], bi[piv]] = [bi[piv], bi[c]];
    const pr = ar[c][c], pi = ai[c][c], pd = pr * pr + pi * pi;
    for (let r = c + 1; r < n; r++) {
      const xr = ar[r][c], xi = ai[r][c];
      if (xr === 0 && xi === 0) continue;
      const fr = (xr * pr + xi * pi) / pd, fi = (xi * pr - xr * pi) / pd; // f = x / p
      for (let k = c; k < n; k++) {
        ar[r][k] -= fr * ar[c][k] - fi * ai[c][k];
        ai[r][k] -= fr * ai[c][k] + fi * ar[c][k];
      }
      br[r] -= fr * br[c] - fi * bi[c];
      bi[r] -= fr * bi[c] + fi * br[c];
    }
  }
  const xr = new Array(n).fill(0), xi = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let sr = br[r], si = bi[r];
    for (let k = r + 1; k < n; k++) {
      sr -= ar[r][k] * xr[k] - ai[r][k] * xi[k];
      si -= ar[r][k] * xi[k] + ai[r][k] * xr[k];
    }
    const pr = ar[r][r], pi = ai[r][r], pd = pr * pr + pi * pi;
    if (pd < 1e-300) { xr[r] = 0; xi[r] = 0; continue; }
    xr[r] = (sr * pr + si * pi) / pd;
    xi[r] = (si * pr - sr * pi) / pd;
  }
  return [xr, xi];
}

// One linear solve at angular frequency w. Elements:
//   {kind:'Z', a, b, z:[re,im]}               impedance
//   {kind:'V', a, b, v:[re,im], rs, id}        voltage source (+ at a) with series resistance
//   {kind:'I', a, b, i:[re,im]}                current source pushing i from a through itself to b
// Returns node voltages (Map node → [re,im]) and source currents (delivered out of + terminal).
function linearSolve(nodes, elems) {
  const idx = new Map();
  nodes.forEach((nd) => { if (nd !== GND) idx.set(nd, idx.size); });
  const vs = elems.filter((e) => e.kind === 'V');
  const n = idx.size + vs.length;
  const A = Array.from({ length: n }, () => [new Array(n).fill(0), new Array(n).fill(0)]);
  const b = [new Array(n).fill(0), new Array(n).fill(0)];
  const at = (nd) => (nd === GND ? -1 : idx.get(nd));
  const addY = (p, q, yr, yi) => {
    const i = at(p), j = at(q);
    if (i >= 0) { A[i][0][i] += yr; A[i][1][i] += yi; }
    if (j >= 0) { A[j][0][j] += yr; A[j][1][j] += yi; }
    if (i >= 0 && j >= 0) { A[i][0][j] -= yr; A[i][1][j] -= yi; A[j][0][i] -= yr; A[j][1][i] -= yi; }
  };
  for (const [nd, i] of idx) { void nd; A[i][0][i] += GMIN; }
  for (const e of elems) {
    if (e.kind === 'Z') {
      const [zr, zi] = e.z, d = zr * zr + zi * zi;
      addY(e.a, e.b, zr / d, -zi / d);
    } else if (e.kind === 'I') {
      const i = at(e.a), j = at(e.b);
      if (i >= 0) { b[0][i] -= e.i[0]; b[1][i] -= e.i[1]; }
      if (j >= 0) { b[0][j] += e.i[0]; b[1][j] += e.i[1]; }
    }
  }
  vs.forEach((e, k) => {
    const r = idx.size + k, i = at(e.a), j = at(e.b);
    if (i >= 0) { A[i][0][r] += 1; A[r][0][i] += 1; }
    if (j >= 0) { A[j][0][r] -= 1; A[r][0][j] -= 1; }
    A[r][0][r] = -(e.rs ?? 0);
    b[0][r] = e.v[0]; b[1][r] = e.v[1];
  });
  const [xr, xi] = solveComplex(n, A, b);
  const V = new Map([[GND, [0, 0]]]);
  for (const [nd, i] of idx) V.set(nd, [xr[i], xi[i]]);
  const isrc = new Map();
  vs.forEach((e, k) => isrc.set(e.id, [-xr[idx.size + k], -xi[idx.size + k]]));
  return { V, isrc };
}

const cabs = ([r, i]) => Math.hypot(r, i);
const csub = (a, b) => [a[0] - b[0], a[1] - b[1]];

// ---------------- reading error, fixed per circuit state ----------------
function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rand01(seed) { // mulberry32, one draw
  let t = (seed + 0x6d2b79f5) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// ---------------- PeakTech 3695 display (4000 counts, auto-range) ----------------
// value in base units (V, A, Ω). Returns {text, unit} or OL.
export function formatReading(dial, value) {
  const a = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  const pick = (ranges) => {
    for (const [max, div, unit, dec] of ranges) {
      if (a < max * 1.0001) {
        const shown = a / div;
        const txt = shown.toFixed(dec);
        return { text: Number(txt) === 0 ? txt : sign + txt, unit };
      }
    }
    const [, div, unit] = ranges[ranges.length - 1];
    void div;
    return { text: 'OL', unit, ol: true };
  };
  if (dial === 'V') return pick([[0.4, 1e-3, 'mV', 1], [4, 1, 'V', 3], [40, 1, 'V', 2], [400, 1, 'V', 1], [1000, 1, 'V', 0]]);
  if (dial === 'MA') return pick([[0.04, 1e-3, 'mA', 2], [0.4, 1e-3, 'mA', 1]]);
  if (dial === 'UA') return pick([[400e-6, 1e-6, 'µA', 1], [4000e-6, 1e-6, 'µA', 0]]);
  if (dial === 'A') return pick([[4, 1, 'A', 3], [10, 1, 'A', 2]]);
  if (dial === 'OHM') return pick([[400, 1, 'Ω', 1], [4e3, 1e3, 'kΩ', 3], [40e3, 1e3, 'kΩ', 2], [400e3, 1e3, 'kΩ', 1], [4e6, 1e6, 'MΩ', 3], [40e6, 1e6, 'MΩ', 2]]);
  return null;
}

// ---------------- main entry ----------------
// circuit: experiment circuit {modules, meters}
// bench:   {wires, bridges (Set|array), placements, switches, meters {m1:{dial,ac}}, mains, dc,
//           values {R:'330'}, gen {vrms, f}, fuses {m1: true when blown}}
// opts:    {seed, noError, params}
export function simulate(circuit, bench, opts = {}) {
  const P = opts.params ?? PARAMS;
  const M = P.meter;
  const warnings = [];
  const warn = (key, data) => { if (!warnings.some((w) => w.key === key && JSON.stringify(w.data) === JSON.stringify(data))) warnings.push({ key, data }); };

  // ---- nodes ----
  const uf = makeUF();
  uf.union(outNode('+15V'), 'rail');
  uf.union(outNode('N'), GND);
  uf.union(outNode('5V-'), GND);
  for (const w of bench.wires) uf.union(w.a, w.b);
  for (const b of bench.bridges) { const [x, y] = bridgeNodes(b); uf.union(x, y); }
  const terms = terminalMap(circuit, bench.placements ?? {});
  const node = (raw) => {
    const r = uf.find(raw);
    return uf.find(GND) === r ? GND : r;
  };
  const T = (term) => node(terms.get(term));

  // ---- elements ----
  const elems = []; // {kind, a, b, ...}; kind: R | L | C | lamp | ntc | led | src | shunt | vmeter
  const valueOf = (m) => parseValue(bench.values?.[m.id] ?? m.value ?? m.label);
  for (const m of circuit.modules) {
    const placed = !!bench.placements?.[m.id];
    const a = T(`${m.id}.a`), b = T(`${m.id}.b`);
    const base = { id: m.id, a, b, placed };
    switch (m.type) {
      case 'resistor': elems.push({ ...base, kind: 'R', r: valueOf(m), pmax: P.resistorPower }); break;
      case 'pot': {
        const total = parseValue(m.label) || 1000;
        const alpha = Number(bench.values?.[m.id] ?? 0) / 10;
        const w = T(`${m.id}.w`);
        elems.push({ ...base, b: w, kind: 'R', r: Math.max(P.potEnd, alpha * total), pmax: P.potPower, part: 'pot' });
        elems.push({ ...base, a: w, kind: 'R', r: Math.max(P.potEnd, (1 - alpha) * total), pmax: P.potPower, part: 'pot', half: true });
        break;
      }
      case 'switch': if (bench.switches?.[m.id] === 'closed') elems.push({ ...base, kind: 'R', r: P.switchOn }); break;
      case 'lamp': elems.push({ ...base, kind: 'lamp' }); break;
      case 'ntc': elems.push({ ...base, kind: 'ntc' }); break;
      case 'led': elems.push({ ...base, kind: 'led' }); break;
      case 'capacitor': elems.push({ ...base, kind: 'C', c: parseValue(m.label) || P.capacitor.c }); break;
      case 'inductor': elems.push({ ...base, kind: 'L', l: parseValue(m.label) || P.inductor.l, rl: P.inductor.r }); break;
      default: break;
    }
  }

  // meters
  const fuses = bench.fuses ?? {};
  const meterIds = circuit.meters.map((m) => m.id);
  const jack = (mid, j) => node(`${mid}:${j}`);
  for (const mid of meterIds) {
    const mode = bench.meters?.[mid] ?? { dial: 'OFF' };
    if (mode.dial === 'MA' || mode.dial === 'UA') {
      if (!fuses[mid]) elems.push({ id: mid, kind: 'shunt', a: jack(mid, 'mA'), b: jack(mid, 'COM'), r: mode.dial === 'UA' ? M.ruA : M.rmA, fuse: M.fuseMA });
    }
    // the 10 A input always goes through its shunt
    elems.push({ id: `${mid}#10A`, meter: mid, kind: 'shunt', a: jack(mid, '10A'), b: jack(mid, 'COM'), r: M.r10A, fuse: M.fuse10A, big: true });
    if (mode.dial !== 'OHM') elems.push({ id: `${mid}#V`, kind: 'R', r: M.vIn, a: jack(mid, 'V'), b: jack(mid, 'COM'), meterInput: true });
  }

  // supply outputs (only with MAINS on)
  const gen = bench.gen ?? P.generator;
  const S = P.supply;
  const sources = [];
  if (bench.mains) {
    const add = (id, a, b, v, f, cfg) => sources.push({ id, a, b, v, f, rs: cfg.rs, limit: cfg.limit });
    add('+15V', node(outNode('+15V')), GND, S['+15V'].v, 0, S['+15V']);
    add('-15V', node(outNode('-15V')), GND, S['-15V'].v, 0, S['-15V']);
    add('0-25V', node(outNode('0-25V')), GND, Math.min(S['0-25V'].max, bench.dc ?? 0), 0, S['0-25V']);
    add('5V+', node(outNode('5V+')), GND, S['5V+'].v, 0, S['5V+']);
    add('0-20Vpp', node(outNode('0-20Vpp')), GND, gen.vrms, gen.f, S['0-20Vpp']);
    add('0-2Vpp', node(outNode('0-2Vpp')), GND, gen.vrms * S['0-2Vpp'].scale, gen.f, S['0-2Vpp']);
    add('AC', node(outNode(AC_SOCKETS[0].id)), node(outNode(AC_SOCKETS[1].id)), S.AC.v, S.AC.f, S.AC);
  }
  for (const o of ['L1', 'L2', 'L3']) {
    if (bench.wires.some((w) => w.a === outNode(o) || w.b === outNode(o)) || [...bench.bridges].includes(`o:${o}`)) warn('notSimulated', { out: o });
  }
  // a source whose terminals touch nothing is left out (keeps the system small)
  const touched = new Set();
  for (const e of elems) { touched.add(e.a); touched.add(e.b); }
  const activeSources = sources.filter((s) => touched.has(s.a) || touched.has(s.b));

  // ---- solve: DC + one AC solve per frequency, iterating the non-linear parts ----
  const freqs = [0, ...new Set(activeSources.filter((s) => s.f > 0).map((s) => s.f))];
  const allNodes = [...new Set([GND, ...elems.flatMap((e) => [e.a, e.b]), ...activeSources.flatMap((s) => [s.a, s.b])])];
  const nl = new Map(); // id → state: {r} for lamp/ntc, {on} for led
  for (const e of elems) {
    if (e.kind === 'lamp') nl.set(e.id, { r: P.lamp.rCold });
    if (e.kind === 'ntc') nl.set(e.id, { r: P.ntc.r0, t: P.ntc.ta });
    if (e.kind === 'led') nl.set(e.id, { on: false });
  }
  const limited = new Map(); // source id → {f: phasor current} when in current limit

  const stampAt = (w, srcs, ohmTest) => {
    const list = [];
    for (const e of elems) {
      switch (e.kind) {
        case 'R': case 'shunt': list.push({ kind: 'Z', a: e.a, b: e.b, z: [e.r, 0] }); break;
        case 'lamp': case 'ntc': list.push({ kind: 'Z', a: e.a, b: e.b, z: [nl.get(e.id).r, 0] }); break;
        case 'led': {
          const s = nl.get(e.id);
          if (s.on && w === 0) {
            // forward: vf in series with rs (as a Norton pair: rs ∥ current source vf/rs pushing b→a)
            list.push({ kind: 'Z', a: e.a, b: e.b, z: [P.led.rs, 0] });
            list.push({ kind: 'I', a: e.b, b: e.a, i: [P.led.vf / P.led.rs, 0] });
          } else list.push({ kind: 'Z', a: e.a, b: e.b, z: [s.on ? P.led.rs : 1e9, 0] });
          break;
        }
        case 'C': list.push({ kind: 'Z', a: e.a, b: e.b, z: w === 0 || ohmTest ? [OPEN, 0] : [0, -1 / (w * e.c)] }); break;
        case 'L': list.push({ kind: 'Z', a: e.a, b: e.b, z: [e.rl, w * e.l] }); break;
        default: break;
      }
    }
    for (const s of srcs) {
      const lim = limited.get(s.id);
      if (lim) list.push({ kind: 'I', a: s.b, b: s.a, i: lim }); // delivers lim out of +
      else list.push({ kind: 'V', id: s.id, a: s.a, b: s.b, v: [s.v, 0], rs: s.rs });
    }
    return list;
  };

  let sol = null;
  const runAll = () => {
    const out = {};
    for (const f of freqs) {
      const srcs = activeSources.filter((s) => (f === 0 ? s.f === 0 : s.f === f));
      out[f] = linearSolve(allNodes, stampAt(2 * Math.PI * f, srcs, false));
    }
    return out;
  };
  const vAcross = (res, e) => {
    // rms of all components (DC + every AC frequency); also the DC part on its own
    let s2 = 0;
    for (const f of freqs) s2 += cabs(csub(res[f].V.get(e.a) ?? [0, 0], res[f].V.get(e.b) ?? [0, 0])) ** 2;
    return Math.sqrt(s2);
  };
  for (let pass = 0; pass < 4; pass++) {
    for (let it = 0; it < 80; it++) {
      sol = runAll();
      let change = 0;
      for (const e of elems) {
        const st = nl.get(e.id);
        if (!st) continue;
        if (e.kind === 'lamp') {
          const v = vAcross(sol, e);
          const want = P.lamp.rCold * (1 + Math.sqrt(v / P.lamp.v1));
          const next = Math.sqrt(st.r * want); // damped
          change = Math.max(change, Math.abs(next - st.r) / st.r);
          st.r = next; st.v = v;
        } else if (e.kind === 'ntc') {
          const v = vAcross(sol, e);
          const p = (v * v) / st.r;
          const t = P.ntc.ta + p / P.ntc.delta;
          const want = P.ntc.r0 * Math.exp(P.ntc.b * (1 / (t + 273.15) - 1 / (P.ntc.t0 + 273.15)));
          const next = Math.sqrt(st.r * want);
          change = Math.max(change, Math.abs(next - st.r) / st.r);
          st.r = next; st.t = t; st.v = v;
        } else if (e.kind === 'led') {
          const d = csub(sol[0].V.get(e.a), sol[0].V.get(e.b))[0];
          const nextOn = st.on ? d - P.led.vf > 0 : d > P.led.vf;
          if (nextOn !== st.on) { st.on = nextOn; change = 1; }
        }
      }
      if (change < 1e-7) break;
    }
    // current limits of the supply outputs
    let newLimit = false;
    for (const s of activeSources) {
      if (limited.has(s.id)) continue;
      const i = sol[s.f]?.isrc.get(s.id);
      if (i && cabs(i) > s.limit) {
        const k = s.limit / cabs(i);
        limited.set(s.id, [i[0] * k, i[1] * k]);
        newLimit = true;
      }
    }
    if (!newLimit) break;
  }

  // supply currents and overloads
  const supplyI = {};
  for (const s of activeSources) {
    const lim = limited.get(s.id);
    supplyI[s.id] = lim ? cabs(lim) : cabs(sol[s.f]?.isrc.get(s.id) ?? [0, 0]);
    if (lim) {
      const vOut = cabs(csub(sol[s.f].V.get(s.a), sol[s.f].V.get(s.b)));
      warn('overload', { out: s.id, limit: s.limit, v: Math.abs(s.v), vNow: vOut });
    }
  }

  // ---- element currents, power, warnings ----
  const iThrough = (e) => {
    let s2 = 0, dc = 0;
    for (const f of freqs) {
      const v = csub(sol[f].V.get(e.a) ?? [0, 0], sol[f].V.get(e.b) ?? [0, 0]);
      const z = e.kind === 'lamp' || e.kind === 'ntc' ? [nl.get(e.id).r, 0]
        : e.kind === 'L' ? [e.rl, 2 * Math.PI * f * e.l]
          : e.kind === 'C' ? (f === 0 ? [OPEN, 0] : [0, -1 / (2 * Math.PI * f * e.c)]) : [e.r, 0];
      const d = z[0] * z[0] + z[1] * z[1];
      const i = [(v[0] * z[0] + v[1] * z[1]) / d, (v[1] * z[0] - v[0] * z[1]) / d];
      if (f === 0) dc = i[0];
      s2 += cabs(i) ** 2;
    }
    return { rms: Math.sqrt(s2), dc };
  };
  const partPower = {};
  for (const e of elems) {
    if (!e.placed || e.kind === 'shunt' || e.meterInput) continue;
    const { rms } = iThrough(e);
    const r = e.kind === 'lamp' || e.kind === 'ntc' ? nl.get(e.id).r : e.kind === 'L' ? e.rl : e.kind === 'C' ? 0 : e.r;
    const p = rms * rms * r;
    partPower[e.id] = (partPower[e.id] ?? 0) + p;
    if (e.kind === 'ntc' && rms > P.ntc.iMax) warn('ntcCurrent', { id: e.id, i: rms });
    if (e.kind === 'lamp' && nl.get(e.id).v > P.lamp.vRated * 1.1) warn('lampVolt', { id: e.id, v: nl.get(e.id).v });
    if (e.kind === 'led' && rms > P.led.iMax) warn('ledCurrent', { id: e.id, i: rms });
  }
  for (const e of elems) {
    if (e.kind === 'R' && e.pmax && e.placed && !e.half) {
      const p = partPower[e.id];
      if (p > e.pmax) warn('power', { id: e.id, p, pmax: e.pmax, r: e.part === 'pot' ? null : e.r });
    }
  }

  // ---- fuses: current through the mA input, or an ammeter straight across a supply ----
  const blowFuses = [];
  for (const e of elems) {
    if (e.kind !== 'shunt') continue;
    const { rms } = iThrough(e);
    const mid = e.meter ?? e.id;
    // "straight across a supply": the output is in current limit, the shunt carries (nearly) that limit,
    // AND the shunt takes (nearly) all of the output's voltage — i.e. nothing else is in series with it.
    // (A supply in current limit because of a load in series with the ammeter, e.g. 33 Ω at 11 V, is not a short.)
    const vShunt = vAcross(sol, e);
    const acrossSupply = activeSources.some((s) => {
      if (!limited.has(s.id) || rms <= 0.9 * s.limit) return false;
      const vOut = cabs(csub(sol[s.f].V.get(s.a) ?? [0, 0], sol[s.f].V.get(s.b) ?? [0, 0]));
      return vShunt >= 0.9 * vOut;
    });
    if (rms > e.fuse || (!e.big && acrossSupply)) {
      if (!e.big) blowFuses.push(mid);
      else warn('fuse10A', { meter: mid });
    }
  }

  // ---- meter readings ----
  const stateKey = canonicalKey(elems, activeSources, bench, nl);
  const readings = {};
  for (const mid of meterIds) {
    const mode = bench.meters?.[mid] ?? { dial: 'OFF' };
    if (mode.dial === 'OFF') { readings[mid] = null; continue; }
    if (fuses[mid] && (mode.dial === 'MA' || mode.dial === 'UA')) warn('fuseBlown', { meter: mid });
    let value = null; // base units
    if (mode.dial === 'V' || mode.dial === 'MA' || mode.dial === 'UA' || mode.dial === 'A') {
      const [p, q] = mode.dial === 'V' ? ['V', 'COM'] : mode.dial === 'A' ? ['10A', 'COM'] : ['mA', 'COM'];
      const sh = mode.dial === 'V' ? null : elems.find((e) => e.kind === 'shunt' && (mode.dial === 'A' ? e.id === `${mid}#10A` : e.id === mid));
      const comp = (f) => {
        const v = csub(sol[f].V.get(jack(mid, p)) ?? [0, 0], sol[f].V.get(jack(mid, q)) ?? [0, 0]);
        if (mode.dial === 'V') return v;
        return sh ? [v[0] / sh.r, v[1] / sh.r] : [0, 0];
      };
      if (mode.ac) {
        let s2 = 0;
        for (const f of freqs) if (f > 0) s2 += cabs(comp(f)) ** 2;
        value = Math.sqrt(s2);
      } else value = comp(0)[0];
    } else if (mode.dial === 'OHM') {
      value = ohmmeter(mid);
    } else {
      readings[mid] = { text: '----', unit: '', other: true };
      continue;
    }
    if (value === Infinity) { readings[mid] = { ...formatReading(mode.dial, 1e99), value: Infinity }; continue; }
    const e = opts.noError ? 0 : (rand01(hash(`${opts.seed ?? 0}|${mid}|${stateKey}`)) * 2 - 1) * M.errMax;
    const shown = value * (1 + e);
    readings[mid] = { ...formatReading(mode.dial, shown), value: shown, exact: value };
  }

  function ohmmeter(mid) {
    // live circuit? (an energised output reachable from the probes through parts)
    let vLive = 0;
    for (const f of freqs) vLive = Math.max(vLive, cabs(csub(sol[f].V.get(jack(mid, 'V')) ?? [0, 0], sol[f].V.get(jack(mid, 'COM')) ?? [0, 0])));
    if (vLive > 1e-3) { warn('ohmLive', { meter: mid }); return Infinity; }
    const probe = { kind: 'I', a: jack(mid, 'COM'), b: jack(mid, 'V'), i: [M.ohmTest, 0] };
    // cold non-linear parts for the tiny test current
    const saved = new Map([...nl].map(([k, v]) => [k, { ...v }]));
    for (const e of elems) {
      if (e.kind === 'lamp') nl.get(e.id).r = P.lamp.rCold;
      if (e.kind === 'ntc') nl.get(e.id).r = P.ntc.r0 * Math.exp(P.ntc.b * (1 / (P.ntc.ta + 273.15) - 1 / (P.ntc.t0 + 273.15)));
      if (e.kind === 'led') nl.get(e.id).on = false;
    }
    const list = [...stampAt(0, [], true), probe];
    for (const [k, v] of saved) nl.set(k, v);
    const nodes = [...new Set([...allNodes, jack(mid, 'V'), jack(mid, 'COM')])];
    const r = linearSolve(nodes, list);
    const v = csub(r.V.get(jack(mid, 'V')) ?? [0, 0], r.V.get(jack(mid, 'COM')) ?? [0, 0])[0];
    const ohms = v / M.ohmTest;
    return ohms > 40e6 ? Infinity : Math.max(0, ohms);
  }
  // lamps: brightness 0…1 from power (rated ≈ 15 V · 65 mA)
  const lamps = {};
  for (const e of elems) if (e.kind === 'lamp' && e.placed) lamps[e.id] = Math.min(1, (partPower[e.id] ?? 0) / (15 * 0.0653));
  const leds = {};
  for (const e of elems) if (e.kind === 'led' && e.placed) leds[e.id] = Math.min(1, iThrough(e).dc / 0.02);

  return { readings, warnings, blowFuses: [...new Set(blowFuses)], lamps, leds, supplyI, ntc: Object.fromEntries(elems.filter((e) => e.kind === 'ntc').map((e) => [e.id, nl.get(e.id)])) };
}

// Same circuit state → same key → same random error. Nodes are renamed by order of first use,
// so the key does not depend on which board holes were used.
function canonicalKey(elems, sources, bench, nl) {
  void nl;
  const name = new Map([[GND, 'G']]);
  const nm = (n) => { if (!name.has(n)) name.set(n, `n${name.size}`); return name.get(n); };
  const parts = [];
  const sorted = [...elems].sort((x, y) => String(x.id).localeCompare(String(y.id)));
  for (const e of sorted) parts.push(`${e.id}:${e.kind}:${e.r ?? ''}:${nm(e.a)}-${nm(e.b)}`);
  for (const s of sources) parts.push(`${s.id}:${s.v}:${s.f}:${nm(s.a)}-${nm(s.b)}`);
  parts.push(JSON.stringify(bench.meters ?? {}));
  return parts.join('|');
}

export { OUTPUTS };
