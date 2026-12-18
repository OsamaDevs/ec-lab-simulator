// Connectivity analysis: turns wires + bridge plugs + placed components into electrical nets and
// compares them with the experiment's correct nets. Only connectivity counts, so any electrically
// equivalent layout on the grid (any holes, any orientation) is accepted — like in the real lab.
import { bridgeNodes, modulePins, OUTPUTS, AC_SOCKETS, outNode } from './boardLayout.js';
import { METER_JACKS } from './meterLayout.js';

class UF {
  constructor() { this.p = new Map(); }
  find(a) {
    if (!this.p.has(a)) this.p.set(a, a);
    let r = a;
    while (this.p.get(r) !== r) r = this.p.get(r);
    let x = a;
    while (this.p.get(x) !== r) { const n = this.p.get(x); this.p.set(x, r); x = n; }
    return r;
  }
  union(a, b) { const ra = this.find(a), rb = this.find(b); if (ra !== rb) this.p.set(ra, rb); }
}

// Every named terminal of the bench -> the board node it sits on.
// placements: { moduleId: {row, col, dir} } — a module without a placement is still in the
// components tray, so its pins touch nothing (unique "tray:" nodes).
// flips: Set of module ids whose two pins are read the other way round (non-polar parts
// such as resistors, lamps and switches work either way, so both readings are tried).
export function terminalMap(circuit, placements = {}, flips = new Set()) {
  const t = new Map();
  for (const m of circuit.modules) {
    const p = placements[m.id];
    const pins = modulePins({ ...m, ...(p ?? { row: 0, col: 0, dir: 'h' }) });
    if (p) {
      const byPin = Object.fromEntries(pins.map((x) => [x.pin, x.node]));
      const [na, nb] = flips.has(m.id) ? [byPin.b, byPin.a] : [byPin.a, byPin.b];
      t.set(`${m.id}.a`, na);
      t.set(`${m.id}.b`, nb);
      if (byPin.w) t.set(`${m.id}.w`, byPin.w);
    } else for (const { pin } of pins) t.set(`${m.id}.${pin}`, `tray:${m.id}.${pin}`);
  }
  for (const o of OUTPUTS) t.set(`psu.${o.id}`, outNode(o.id));
  for (const a of AC_SOCKETS) t.set(`psu.${a.id}`, outNode(a.id));
  // a voltmeter listed in circuit.reversibleMeters may be read with its V and COM leads swapped
  // (a reversed voltmeter just shows a negative value, e.g. Exp 9's V12)
  const SWAP = { V: 'COM', COM: 'V' };
  for (const meter of circuit.meters) {
    for (const j of METER_JACKS) {
      const phys = flips.has(meter.id) && SWAP[j.id] ? SWAP[j.id] : j.id;
      t.set(`${meter.id}.${j.id}`, `${meter.id}:${phys}`);
    }
  }
  return t;
}

function buildUF(wires, bridges) {
  const uf = new UF();
  uf.union(outNode('+15V'), 'rail'); // the +15V output feeds the top rail
  for (const w of wires) uf.union(w.a, w.b);
  for (const b of bridges) { const [x, y] = bridgeNodes(b); uf.union(x, y); }
  return uf;
}

// Number of terminal pairs that are joined although they belong to different correct nets.
function conflictScore(uf, terms, solOf) {
  const groups = new Map();
  for (const [term, node] of terms) {
    const r = uf.find(node);
    if (!groups.has(r)) groups.set(r, []);
    groups.get(r).push(term);
  }
  let score = 0;
  const bad = [];
  for (const g of groups.values()) {
    if (g.length < 2) continue;
    const ids = new Map();
    for (const term of g) {
      const s = solOf.has(term) ? solOf.get(term) : `solo:${term}`;
      ids.set(s, (ids.get(s) || 0) + 1);
    }
    if (ids.size > 1) {
      const counts = [...ids.values()];
      const total = counts.reduce((a, b) => a + b, 0);
      score += (total * total - counts.reduce((a, b) => a + b * b, 0)) / 2;
      bad.push(g);
    }
  }
  return { score, bad };
}

function missingPairs(circuit, uf, terms) {
  const out = [];
  for (const net of circuit.nets) {
    for (let i = 1; i < net.length; i++) {
      if (uf.find(terms.get(net[0])) !== uf.find(terms.get(net[i]))) out.push([net[0], net[i]]);
    }
  }
  return out;
}

// Which jacks each meter must use (from the correct nets), e.g. { m1: ['mA', 'COM'] }.
export function requiredJacks(circuit) {
  const out = {};
  for (const net of circuit.nets) for (const term of net) {
    const [owner, pin] = term.split('.');
    if (circuit.meters.some((m) => m.id === owner)) (out[owner] ??= new Set()).add(pin);
  }
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, [...v]]));
}

// Supply outputs that share the same potential, so joining them is not a short.
const SAME_POTENTIAL = [['0V', 'N', '5V-']]; // the 5VDC − socket is taken as the common 0 V
const samePotential = (a, b) => SAME_POTENTIAL.some((p) => p.includes(a) && p.includes(b));

// Live short-circuit detection: two supply outputs joined with no load between them.
// Wires, bridge plugs, closed switches and meters set to a current range (an ammeter is
// practically a wire) all count as zero resistance. Lamps, resistors and voltmeters are loads.
export function findShorts(circuit, state) {
  const uf = buildUF(state.wires, [...state.bridges]);
  const terms = terminalMap(circuit, state.placements);
  for (const m of circuit.modules) {
    if (m.type === 'switch' && state.switches?.[m.id] === 'closed' && state.placements?.[m.id]) {
      uf.union(terms.get(`${m.id}.a`), terms.get(`${m.id}.b`));
    }
  }
  for (const meter of circuit.meters) {
    const dial = state.meters?.[meter.id]?.dial;
    if (dial === 'MA' || dial === 'UA') uf.union(`${meter.id}:mA`, `${meter.id}:COM`);
    if (dial === 'A') uf.union(`${meter.id}:10A`, `${meter.id}:COM`);
  }
  const outs = OUTPUTS.map((o) => o.id);
  const pairs = [];
  for (let i = 0; i < outs.length; i++) {
    for (let j = i + 1; j < outs.length; j++) {
      if (samePotential(outs[i], outs[j])) continue;
      if (uf.find(outNode(outs[i])) === uf.find(outNode(outs[j]))) pairs.push([outs[i], outs[j]]);
    }
  }
  return pairs;
}

// circuit: { modules, meters, nets: [[terminal, ...], ...], meterModes: {m1: {dial, ac}} }
// state:   { wires: [{id,a,b}], bridges: Set, meters: {m1: {dial, ac}}, placements: {S: {row,col,dir}} }
export function analyze(circuit, state) {
  const placements = state.placements ?? {};
  const solOf = new Map();
  circuit.nets.forEach((net, i) => net.forEach((term) => solOf.set(term, i)));

  const bridges = [...state.bridges];
  const uf = buildUF(state.wires, bridges);

  // Non-polar parts (polar !== true) may be plugged in either way round: pick the reading of
  // their pins that matches the correct circuit best.
  const flippable = [
    ...circuit.modules.filter((m) => !m.polar && placements[m.id]).map((m) => m.id),
    ...(circuit.reversibleMeters ?? []),
  ];
  let flips = new Set();
  let best = Infinity;
  for (let mask = 0; mask < 1 << flippable.length; mask++) {
    const f = new Set(flippable.filter((_, i) => mask & (1 << i)));
    const t = terminalMap(circuit, placements, f);
    const cost = conflictScore(uf, t, solOf).score * 1000 + missingPairs(circuit, uf, t).length;
    if (cost < best) { best = cost; flips = f; }
  }
  const terms = terminalMap(circuit, placements, flips);
  const { score, bad } = conflictScore(uf, terms, solOf);
  const missing = missingPairs(circuit, uf, terms);
  const unplaced = circuit.modules.filter((m) => !placements[m.id]).map((m) => m.id);

  // Blame: an item is wrong if removing it lowers the conflicts without breaking a correct
  // connection. Wires and components are blamed before bridge plugs.
  const baseMissing = missing.length;
  const wrongWires = new Set();
  const wrongBridges = new Set();
  const wrongModules = new Set();
  if (score > 0) {
    const looseW = [], looseB = [];
    for (const w of state.wires) {
      const u = buildUF(state.wires.filter((x) => x !== w), bridges);
      if (conflictScore(u, terms, solOf).score < score) {
        if (missingPairs(circuit, u, terms).length <= baseMissing) wrongWires.add(w.id); else looseW.push(w.id);
      }
    }
    for (const m of circuit.modules) {
      if (!placements[m.id]) continue;
      const { [m.id]: _, ...rest } = placements;
      const t2 = terminalMap(circuit, rest, flips);
      if (conflictScore(uf, t2, solOf).score < score && missingPairs(circuit, uf, t2).length <= baseMissing) {
        wrongModules.add(m.id);
      }
    }
    for (const b of bridges) {
      const u = buildUF(state.wires, bridges.filter((x) => x !== b));
      if (conflictScore(u, terms, solOf).score < score) {
        if (missingPairs(circuit, u, terms).length <= baseMissing) wrongBridges.add(b); else looseB.push(b);
      }
    }
    if (wrongWires.size > 0 || wrongModules.size > 0) wrongBridges.clear();
    // nothing removable without breaking something: blame every item on the short
    if (wrongWires.size === 0 && wrongBridges.size === 0 && wrongModules.size === 0) {
      looseW.forEach((id) => wrongWires.add(id));
      if (wrongWires.size === 0) looseB.forEach((id) => wrongBridges.add(id));
    }
  }

  const sideTerms = (u, node) => {
    const r = u.find(node);
    return [...terms].filter(([, n]) => u.find(n) === r).map(([t]) => t);
  };
  const joins = {};
  for (const w of state.wires) {
    if (!wrongWires.has(w.id)) continue;
    const u = buildUF(state.wires.filter((x) => x !== w), bridges);
    joins[w.id] = [sideTerms(u, w.a), sideTerms(u, w.b)];
  }
  for (const b of wrongBridges) {
    const u = buildUF(state.wires, bridges.filter((x) => x !== b));
    const [x, y] = bridgeNodes(b);
    joins[b] = [sideTerms(u, x), sideTerms(u, y)];
  }
  for (const id of wrongModules) {
    joins[id] = [sideTerms(uf, terms.get(`${id}.a`)), sideTerms(uf, terms.get(`${id}.b`))];
  }

  const meterErrors = [];
  for (const [id, need] of Object.entries(circuit.meterModes || {})) {
    const have = state.meters[id];
    if (!have || have.dial !== need.dial || !!have.ac !== !!need.ac) meterErrors.push(id);
  }

  const shorts = findShorts(circuit, state);

  return {
    correct: score === 0 && missing.length === 0 && meterErrors.length === 0 && shorts.length === 0,
    wiringCorrect: score === 0 && missing.length === 0,
    conflicts: bad,
    shorts,
    missing,
    unplaced,
    wrongWires,
    wrongBridges,
    wrongModules,
    joins,
    flips,
    meterErrors,
  };
}
