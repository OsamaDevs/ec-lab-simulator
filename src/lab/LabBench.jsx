import { useMemo, useRef, useState, useEffect, useCallback } from 'react';
import Board from './Board.jsx';
import Module, { MODULE_H } from './Modules.jsx';
import Multimeter, { modeText } from './Multimeter.jsx';
import { buildCards } from './checkCards.js';
import { analyze } from './netlist.js';
import { simulate } from './engine.js';
import { warningText } from './warnings.js';
import { PARAMS } from './params.js';
import {
  GRID, socketPos, outputPos, OUTPUTS, AC_SOCKETS, moduleCoveredSockets, moduleBlockedBridges, moduleFits,
} from './boardLayout.js';
import { meterOrigin, jackPos, TABLE_Y, METER_W, METER_H, METER_JACKS, DIAL_POSITIONS } from './meterLayout.js';

// phones / narrow screens: zoomable scene, tap-tap wiring, bottom toolbar
function useMedia(query) {
  const [hit, setHit] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setHit(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return hit;
}
// meter modes offered by the mobile picker (the dial labels are small on a phone)
const MODE_CHOICES = [
  { dial: 'OFF', ac: false }, { dial: 'V', ac: false }, { dial: 'V', ac: true }, { dial: 'MA', ac: false }, { dial: 'MA', ac: true },
  { dial: 'UA', ac: false }, { dial: 'UA', ac: true }, { dial: 'A', ac: false }, { dial: 'A', ac: true }, { dial: 'OHM', ac: false },
  ...DIAL_POSITIONS.filter((d) => !['OFF', 'V', 'MA', 'UA', 'A', 'OHM'].includes(d.id)).map((d) => ({ dial: d.id, ac: false })),
];
const modeKey = (m) => `${m.dial}|${m.ac ? 1 : 0}`;

const VIEW_W = 1740;
const VIEW_H = 1400;
const WIRE_COLORS = { red: '#d32f2f', blue: '#1e63d6', black: '#222', yellow: '#f2c200', green: '#2e9d3e' };
const COLOR_CYCLE = ['red', 'blue', 'yellow', 'green', 'black'];
const UNIT_FOR_DIAL = { V: 'V', MA: 'mA', UA: 'µA', A: 'A', OHM: 'kΩ' };

// components tray on the bench table, left of the meters
const TRAY = { x: 30, y: TABLE_Y + 20, w: 500, cols: 3, cellW: 160, cellH: 112, top: 44 };

let wireSeq = 1;
const newId = () => `w${wireSeq++}`;

const moduleLen = (m, dir) => (m.span ?? 2) * (dir === 'v' ? GRID.dy : GRID.dx);

export default function LabBench({ exp, stepIndex, t, lang, onJump }) {
  const { steps } = exp;
  // An experiment may have one correct circuit for every step (exp.circuit), or several
  // (exp.circuits, picked by step.circuit). All circuits of one experiment share the same
  // components and meters, so the student's work stays on the bench between steps.
  const circuit = exp.circuits?.[steps[stepIndex]?.circuit] ?? exp.circuit;
  const meterCount = circuit.meters.length;

  const initialMeters = () => Object.fromEntries(circuit.meters.map((m) => [m.id, { dial: 'OFF', ac: false }]));
  const initialSwitches = () => Object.fromEntries(circuit.modules.filter((m) => m.type === 'switch').map((m) => [m.id, 'open']));

  const [wires, setWires] = useState([]);
  const [bridges, setBridges] = useState(() => new Set());
  const [placements, setPlacements] = useState({});
  const [meters, setMeters] = useState(initialMeters);
  const [switches, setSwitches] = useState(initialSwitches);
  const [mains, setMains] = useState(false);
  // adjustable DC 0...25V output (volts) and chosen values of parts with options (e.g. R = 330 Ω)
  const initialValues = () => ({
    ...Object.fromEntries(circuit.modules.filter((m) => m.options).map((m) => [m.id, m.options[0]])),
    ...Object.fromEntries(Object.entries(exp.startValues ?? {}).filter(([id]) => circuit.modules.some((m) => m.id === id))),
  });
  const [dcSet, setDcSet] = useState(0);
  const [dcFine, setDcFine] = useState(false); // − / + step 1 V, or 0.1 V after tapping the display
  const [values, setValues] = useState(initialValues);
  const [gen, setGen] = useState(() => ({ ...PARAMS.generator })); // function generator: V rms, Hz
  const [fuses, setFuses] = useState({}); // meters whose mA fuse has blown
  const seedRef = useRef(Math.floor(Math.random() * 1e9)); // one random-error seed per page visit
  const [selected, setSelected] = useState(null); // {kind: 'wire'|'module', id}
  const [drag, setDrag] = useState(null);
  const [checkResult, setCheckResult] = useState(null);
  const [ver, setVer] = useState(0); // bumps on every edit, so an old check result is known to be stale
  const [notice, setNotice] = useState(null);
  const [undoClear, setUndoClear] = useState(null); // snapshot kept for a short time after "Clear board"
  const [focus, setFocus] = useState(null); // items to flash on the board after clicking a check card
  const [backup, setBackup] = useState(null); // set while the solution is shown
  const svgRef = useRef(null);
  const wrapRef = useRef(null);
  // ---- phone mode: zoom / pan (the viewBox follows `view`), tap-tap wiring and placing ----
  const mobile = useMedia('(max-width: 820px)');
  const [box, setBox] = useState({ w: 1, h: 1 });
  const [view, setView] = useState(null); // {x, y, w} in scene units; height follows the screen's aspect
  const [pendingNode, setPendingNode] = useState(null); // first tap of a tap-tap wire
  const [placing, setPlacing] = useState(null); // tray component chosen by a tap, waiting for a socket
  const [msgOpen, setMsgOpen] = useState(false);
  const pointers = useRef(new Map());
  const gesture = useRef(null);
  const lastClient = useRef(null);
  // While the solution is shown the student edits a COPY of it; their own work waits in `backup`.
  const inSolution = !!backup;
  const viewOnly = false; // the solution copy is editable (no lock)

  // reset everything when the experiment changes
  useEffect(() => {
    setWires([]); setBridges(new Set()); setPlacements({}); setMeters(initialMeters()); setSwitches(initialSwitches());
    setMains(false); setSelected(null); setCheckResult(null); setBackup(null); setNotice(null);
    setDcSet(0); setValues(initialValues()); setUndoClear(null); setFocus(null); setFuses({}); setGen({ ...PARAMS.generator });
    setPendingNode(null); setPlacing(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exp.id]);
  // a check result belongs to the circuit it was made against
  useEffect(() => { setCheckResult(null); }, [circuit]);

  useEffect(() => {
    if (!undoClear) return undefined;
    const id = setTimeout(() => setUndoClear(null), 12000);
    return () => clearTimeout(id);
  }, [undoClear]);
  useEffect(() => {
    if (!focus) return undefined;
    const first = svgRef.current?.querySelector('.flash, .flash-port, .flash-pin');
    if (mobile && first) {
      const r = first.getBoundingClientRect();
      const c = clientToSvg(r.left + r.width / 2, r.top + r.height / 2);
      setView((v) => {
        const w = Math.min(v?.w ?? VIEW_W, 900);
        return { x: c.x - w / 2, y: c.y - (w * aspect) / 2, w };
      });
    } else first?.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
    const id = setTimeout(() => setFocus(null), 3500);
    return () => clearTimeout(id);
  }, [focus]);

  useEffect(() => {
    if (!notice) return undefined;
    const id = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(id);
  }, [notice]);

  const modById = useMemo(() => Object.fromEntries(circuit.modules.map((m) => [m.id, m])), [circuit]);
  // a part with options shows its chosen value on the label (e.g. "330Ω")
  const withValue = (m) => (m && values[m.id] !== undefined
    ? { ...m, label: m.labelFor ? m.labelFor(values[m.id]) : `${values[m.id]}${m.unit ?? ''}` } : m);
  const placedMods = Object.entries(placements).map(([id, p]) => ({ ...withValue(modById[id]), ...p }));
  const occupied = new Set(placedMods.flatMap(moduleCoveredSockets));
  // bridge slots covered by a module body cannot take a bridge plug
  const blocked = new Set(placedMods.flatMap(moduleBlockedBridges));

  const meterIndex = useMemo(() => Object.fromEntries(circuit.meters.map((m, i) => [m.id, i])), [circuit]);

  const nodePos = useCallback((node) => {
    const p = node.split(':');
    if (p[0] === 'g') return socketPos(+p[1], +p[2]);
    if (p[0] === 'out') {
      const o = OUTPUTS.find((x) => x.id === p[1]);
      if (o) return outputPos(o);
      const a = AC_SOCKETS.find((x) => x.id === p[1]);
      return { x: a.x, y: a.y };
    }
    if (meterIndex[p[0]] !== undefined) return jackPos(meterIndex[p[0]], meterCount, p[1]);
    return { x: 0, y: 0 };
  }, [meterIndex, meterCount]);

  const state = { wires, bridges, meters, placements, switches };
  const analysis = useMemo(() => analyze(circuit, state), [circuit, wires, bridges, meters, placements, switches]); // eslint-disable-line

  // ---- readings: computed by the circuit engine from the actual wiring (independent of "Check") ----
  const sim = useMemo(() => simulate(circuit, {
    wires, bridges, placements, switches, meters, mains, dc: dcSet, values, gen, fuses,
  }, { seed: seedRef.current }), [circuit, wires, bridges, placements, switches, meters, mains, dcSet, values, gen, fuses]);
  const alertWarnings = sim.warnings.filter((w) => w.key !== 'fuseBlown');
  const hasAlerts = analysis.shorts.length > 0 || alertWarnings.length > 0 || Object.keys(fuses).length > 0;
  // parts above their permissible power (engine warning 'power') — they smoke while it lasts
  const overPower = new Set(sim.warnings.filter((w) => w.key === 'power').map((w) => w.data.id));
  // a fuse that the engine says blows stays blown until it is replaced
  useEffect(() => {
    if (sim.blowFuses.length) setFuses((f) => ({ ...f, ...Object.fromEntries(sim.blowFuses.map((id) => [id, true])) }));
  }, [sim]);
  const displayFor = (meterId) => {
    const mode = meters[meterId];
    if (mode.dial === 'OFF') return null;
    const r = sim.readings[meterId];
    return r ? { text: r.text, unit: r.unit } : null;
  };

  // ---- editing helpers ----
  const touch = () => setVer((v) => v + 1);
  const guard = () => { if (viewOnly) { setNotice(t.locked); return false; } return true; };

  const addWire = (a, b) => {
    if (a === b || !guard()) return;
    setWires((ws) => {
      if (ws.some((w) => (w.a === a && w.b === b) || (w.a === b && w.b === a))) return ws;
      const color = COLOR_CYCLE[ws.length % COLOR_CYCLE.length];
      return [...ws, { id: newId(), a, b, color }];
    });
    touch();
  };
  const toggleBridge = (id) => {
    if (blocked.has(id) || !guard()) return;
    setBridges((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
    touch();
  };

  // where a module could go: valid if it fits on the grid and covers no other module or wire end
  const candidate = (id, dir, row, col) => {
    const m = { ...modById[id], row, col, dir };
    if (!moduleFits(m)) return { ...m, valid: false };
    const covered = moduleCoveredSockets(m);
    const taken = new Set(placedMods.filter((p) => p.id !== id).flatMap(moduleCoveredSockets));
    wires.forEach((w) => { taken.add(w.a); taken.add(w.b); });
    return { ...m, valid: covered.every((n) => !taken.has(n)) };
  };
  const snapCandidate = (id, dir, ax, ay) =>
    candidate(id, dir, Math.round((ay - GRID.y0) / GRID.dy), Math.round((ax - GRID.x0) / GRID.dx));

  const placeModule = (c) => {
    setPlacements((p) => ({ ...p, [c.id]: { row: c.row, col: c.col, dir: c.dir } }));
    const under = new Set(moduleBlockedBridges(c));
    setBridges((s) => new Set([...s].filter((b) => !under.has(b))));
    setSelected({ kind: 'module', id: c.id });
    touch();
  };
  const returnToTray = (id) => {
    if (!guard()) return;
    setPlacements((p) => { const n = { ...p }; delete n[id]; return n; });
    setSelected(null);
    touch();
  };
  const rotateModule = (id) => {
    if (!guard()) return;
    const p = placements[id];
    const dir = p.dir === 'v' ? 'h' : 'v';
    // keep the middle of the module where it is if possible, otherwise keep pin "a"
    const tries = p.dir === 'v'
      ? [[p.row + 1, p.col - 1], [p.row, p.col]]
      : [[p.row - 1, p.col + 1], [p.row, p.col]];
    const c = tries.map(([r, col]) => candidate(id, dir, r, col)).find((x) => x.valid);
    if (c) placeModule(c); else setNotice(t.noRoom);
  };

  const deleteSelected = useCallback(() => {
    if (!selected) return;
    if (viewOnly) { setNotice(t.locked); return; }
    if (selected.kind === 'wire') {
      setWires((ws) => ws.filter((w) => w.id !== selected.id));
      setSelected(null);
      touch();
    } else returnToTray(selected.id);
  }, [selected, viewOnly]); // eslint-disable-line

  useEffect(() => {
    const onDocDown = (e) => {
      if (svgRef.current?.contains(e.target) || e.target.closest?.('.toolbar')) return;
      setSelected(null);
    };
    document.addEventListener('pointerdown', onDocDown);
    return () => document.removeEventListener('pointerdown', onDocDown);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') setSelected(null);
      if (e.key === 'Delete' || e.key === 'Backspace') deleteSelected();
      if ((e.key === 'r' || e.key === 'R') && selected?.kind === 'module') rotateModule(selected.id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // ---- tray ----
  const traySlot = (id) => {
    const i = circuit.modules.findIndex((m) => m.id === id);
    const cx = TRAY.x + 22 + (i % TRAY.cols) * TRAY.cellW;
    const cy = TRAY.y + TRAY.top + Math.floor(i / TRAY.cols) * TRAY.cellH + 58;
    return { x: cx + 18, y: cy };
  };
  const trayRows = Math.ceil(circuit.modules.length / TRAY.cols);
  const unplaced = circuit.modules.filter((m) => !placements[m.id]);

  // ---- pointer interaction ----
  function clientToSvg(x, y) {
    const svg = svgRef.current;
    const pt = svg.createSVGPoint();
    pt.x = x; pt.y = y;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  }
  const toSvg = (e) => clientToSvg(e.clientX, e.clientY);
  // the socket/jack under the pointer, even if a wire's wide hit area lies on top of it.
  // A finger is wide: on touch, the nearest socket within ~22 px of the touch point counts too.
  const nodeUnder = (e) => {
    for (const el of document.elementsFromPoint(e.clientX, e.clientY)) {
      const n = el.closest?.('[data-node]');
      if (n) return n;
      if (el.closest?.('[data-module]')) return null; // a component sits on top of whatever is below it
      if (el.closest?.('[data-slot], .ctl, [data-dc], [data-dc-fine], .mains, .dial-label')) return null; // a control was hit
      if (el === svgRef.current) break;
    }
    if (e.pointerType !== 'touch') return null;
    let best = null, bestD = 22;
    for (const el of svgRef.current.querySelectorAll('[data-node]')) {
      const r = el.getBoundingClientRect();
      const d = Math.hypot(r.left + r.width / 2 - e.clientX, r.top + r.height / 2 - e.clientY);
      if (d < bestD) { best = el; bestD = d; }
    }
    return best;
  };

  // ---- phone mode: view box, zoom buttons, pinch / pan ----
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([en]) => setBox({ w: en.contentRect.width || 1, h: en.contentRect.height || 1 }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const aspect = box.h / box.w;
  const REGIONS = {
    // the socket grid with the supply outputs beside it (the bigger part of the board, where the wiring happens)
    board: { x: 660, y: 50, w: GRID.x0 + (GRID.cols - 1) * GRID.dx + 40 - 660, h: GRID.y0 + (GRID.rows - 1) * GRID.dy + 40 - 50 },
    panel: { x: 10, y: 10, w: 1720, h: TABLE_Y - 10 },
    table: { x: 0, y: TABLE_Y - 10, w: VIEW_W, h: VIEW_H - TABLE_Y + 10 },
    all: { x: 0, y: 0, w: VIEW_W, h: VIEW_H },
  };
  const fitTo = (k) => {
    const r = REGIONS[k];
    const w = Math.max(r.w, r.h / aspect);
    setView({ x: r.x + r.w / 2 - w / 2, y: r.y + r.h / 2 - (w * aspect) / 2, w });
  };
  const clampW = (w) => Math.min(3000, Math.max(220, w));
  const zoomBy = (f) => setView((v) => {
    const cur = v ?? { x: 0, y: 0, w: VIEW_W };
    const w = clampW(cur.w / f);
    const cx = cur.x + cur.w / 2, cy = cur.y + (cur.w * aspect) / 2;
    return { x: cx - w / 2, y: cy - (w * aspect) / 2, w };
  });
  // first time on a phone: show the board
  useEffect(() => { if (mobile && !view && box.w > 1) fitTo('board'); /* eslint-disable-next-line */ }, [mobile, box.w]);
  const viewBox = mobile && view ? `${view.x} ${view.y} ${view.w} ${view.w * aspect}` : `0 0 ${VIEW_W} ${VIEW_H}`;

  const svgAtClient = (v, cx, cy) => {
    const r = svgRef.current.getBoundingClientRect();
    return { x: v.x + ((cx - r.left) * v.w) / r.width, y: v.y + ((cy - r.top) * v.w) / r.width };
  };
  const onDownCapture = (e) => {
    if (!mobile) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      // second finger: pinch-zoom / two-finger pan; whatever the first finger started is cancelled
      e.stopPropagation();
      e.preventDefault();
      setDrag(null);
      const [a, b] = [...pointers.current.values()];
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const v0 = view ?? { x: 0, y: 0, w: VIEW_W };
      gesture.current = { type: 'pinch', dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, anchor: svgAtClient(v0, mid.x, mid.y), v0 };
    }
  };
  const onMoveCapture = (e) => {
    if (!mobile) return;
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    lastClient.current = { x: e.clientX, y: e.clientY };
    const g = gesture.current;
    if (g?.type === 'pinch' && pointers.current.size >= 2) {
      e.stopPropagation();
      const [a, b] = [...pointers.current.values()];
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const w = clampW((g.v0.w * g.dist) / (Math.hypot(a.x - b.x, a.y - b.y) || 1));
      const r = svgRef.current.getBoundingClientRect();
      setView({ x: g.anchor.x - ((mid.x - r.left) * w) / r.width, y: g.anchor.y - ((mid.y - r.top) * w) / r.width, w });
    } else if (g?.type === 'pan') {
      e.stopPropagation();
      const r = svgRef.current.getBoundingClientRect();
      const k = g.v0.w / r.width;
      if (Math.hypot(e.clientX - g.start.x, e.clientY - g.start.y) > 6) g.moved = true;
      setView({ x: g.v0.x - (e.clientX - g.start.x) * k, y: g.v0.y - (e.clientY - g.start.y) * k, w: g.v0.w });
    }
  };
  const onUpCapture = (e) => {
    if (!mobile) return;
    pointers.current.delete(e.pointerId);
    const g = gesture.current;
    if (g?.type === 'pinch') { if (pointers.current.size === 0) gesture.current = null; e.stopPropagation(); return; }
    if (g?.type === 'pan') {
      gesture.current = null;
      if (g.moved) { e.stopPropagation(); return; }
    }
  };
  // edge auto-pan: holding a wire end or a component near the screen edge slides the view
  useEffect(() => {
    if (!mobile || !drag) return undefined;
    const id = setInterval(() => {
      const c = lastClient.current;
      const svg = svgRef.current;
      if (!c || !svg) return;
      const r = svg.getBoundingClientRect();
      const edge = 36;
      const dx = c.x < r.left + edge ? -1 : c.x > r.right - edge ? 1 : 0;
      const dy = c.y < r.top + edge ? -1 : c.y > r.bottom - edge ? 1 : 0;
      if (!dx && !dy) return;
      setView((v) => (v ? { ...v, x: v.x + dx * v.w * 0.02, y: v.y + dy * v.w * 0.02 } : v));
      setDrag((d) => (d ? { ...d, cur: clientToSvg(c.x, c.y) } : d));
    }, 40);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mobile, !!drag]);

  // tap on a board socket while a tray component is chosen: put pin "a" there (sideways, else upright)
  const placeAtSocket = (node) => {
    const m = /^g:(\d+):(\d+)$/.exec(node);
    if (!m) { setNotice(t.tapSocket); return; }
    const c = ['h', 'v'].map((dir) => candidate(placing, dir, +m[1], +m[2])).find((x) => x.valid);
    if (c && guard()) { placeModule(c); setPlacing(null); } else setNotice(t.noRoom);
  };

  const capture = (e) => { try { svgRef.current.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ } };
  const onPointerDown = (e) => {
    setMsgOpen(false); // working on the board folds the message list back to its strip
    const modEl = e.target.closest?.('[data-module]');
    const nodeEl = nodeUnder(e);
    const p = toSvg(e);
    // phone: a finger on empty space pans the view (a tap there still reaches bridge holes, switches, dials)
    if (mobile && e.pointerType === 'touch' && !modEl && !nodeEl && view) {
      gesture.current = { type: 'pan', start: { x: e.clientX, y: e.clientY }, v0: view, moved: false };
    }
    // selection: pressing a placed component selects it (only one at a time);
    // pressing anything else (socket, bridge hole, meter, board, empty space) clears it
    if (modEl && !nodeEl && modEl.getAttribute('data-origin') === 'board' && !viewOnly) {
      setSelected({ kind: 'module', id: modEl.getAttribute('data-module') });
    } else {
      setSelected(null);
    }
    if (modEl && !nodeEl) {
      e.preventDefault();
      const id = modEl.getAttribute('data-module');
      const origin = modEl.getAttribute('data-origin');
      const pin = origin === 'board' ? socketPos(placements[id].row, placements[id].col) : traySlot(id);
      setDrag({
        kind: 'module', id, origin, dir: placements[id]?.dir ?? 'h',
        offset: { x: p.x - pin.x, y: p.y - pin.y },
        toggle: e.target.closest('[data-toggle]')?.getAttribute('data-toggle'),
        start: p, cur: p, moved: false,
      });
      capture(e);
      return;
    }
    if (!nodeEl) return;
    e.preventDefault();
    setDrag({ kind: 'wire', from: nodeEl.getAttribute('data-node'), wire: nodeEl.getAttribute('data-wire'), start: p, cur: p, moved: false });
    capture(e);
  };
  const onPointerMove = (e) => {
    if (!drag) return;
    const cur = toSvg(e);
    const moved = drag.moved || Math.hypot(cur.x - drag.start.x, cur.y - drag.start.y) > 8;
    setDrag({ ...drag, cur, moved });
  };
  const onPointerUp = (e) => {
    if (!drag) return;
    const end = toSvg(e);
    const moved = drag.moved || Math.hypot(end.x - drag.start.x, end.y - drag.start.y) > 8;
    if (drag.kind === 'module') {
      if (!moved) {
        if (drag.toggle) setSwitches((s) => ({ ...s, [drag.toggle]: s[drag.toggle] === 'closed' ? 'open' : 'closed' }));
        // tap-tap placing: a tap on a tray component picks it; the next tap on a socket puts it there
        else if (e.pointerType === 'touch' && drag.origin === 'tray') { setPlacing((x) => (x === drag.id ? null : drag.id)); setPendingNode(null); }
      } else if (guard()) {
        const c = snapCandidate(drag.id, drag.dir, end.x - drag.offset.x, end.y - drag.offset.y);
        if (c.valid) placeModule(c);
        else if (end.y > TABLE_Y && drag.origin === 'board') returnToTray(drag.id);
        else if (end.y <= TABLE_Y) setNotice(t.noRoom);
      }
    } else {
      const target = nodeUnder(e)?.getAttribute('data-node');
      if (moved && target && target !== drag.from) { addWire(drag.from, target); setPendingNode(null); }
      else if (!moved) {
        if (placing) placeAtSocket(drag.from);
        // tap-tap wiring: first tap marks a socket, the second tap on another one adds the wire
        else if (pendingNode && pendingNode !== drag.from) { addWire(pendingNode, drag.from); setPendingNode(null); }
        else if (pendingNode === drag.from) setPendingNode(null);
        else if (drag.wire) { if (guard()) setSelected({ kind: 'wire', id: drag.wire }); }
        else if (e.pointerType === 'touch') setPendingNode(drag.from);
      }
    }
    setDrag(null);
  };

  // ---- solution ----
  // "Show solution": first press saves the student's work and loads the solution;
  // pressing it again while editing the solution copy resets it to the correct solution.
  const showSolution = () => {
    if (!backup) setBackup({ wires, bridges, meters, placements, switches, mains, dcSet, values });
    const sol = circuit.solution;
    setWires(sol.wires.map((w) => ({ ...w, id: newId() })));
    setBridges(new Set(sol.bridges));
    setPlacements(structuredClone(sol.placements));
    setMeters({ ...initialMeters(), ...structuredClone(sol.meters) });
    // the solution also takes the current step's settings (supply volts, part values, switches)
    const want = steps[stepIndex]?.expect ?? {};
    const dc = want.dc ?? sol.dc;
    if (dc !== undefined) setDcSet(dc);
    if (sol.values || want.values) setValues({ ...initialValues(), ...sol.values, ...want.values });
    if (sol.switches || want.switches) setSwitches({ ...initialSwitches(), ...sol.switches, ...want.switches });
    setSelected(null);
    setCheckResult(null);
    touch();
  };
  // "Back to my wiring": restores the student's own work exactly as they left it.
  const backToMine = () => {
    if (!backup) return;
    setWires(backup.wires); setBridges(backup.bridges); setMeters(backup.meters); setPlacements(backup.placements);
    setSwitches(backup.switches); setMains(backup.mains); setDcSet(backup.dcSet); setValues(backup.values);
    setBackup(null);
    setSelected(null);
    setCheckResult(null);
    touch();
  };
  const clearAll = () => {
    if (!guard()) return;
    setUndoClear({ wires, bridges, placements });
    setWires([]); setBridges(new Set()); setPlacements({}); setSelected(null); setCheckResult(null);
    touch();
  };
  const undoClearAll = () => {
    if (!undoClear) return;
    setWires(undoClear.wires); setBridges(undoClear.bridges); setPlacements(undoClear.placements);
    setUndoClear(null);
    touch();
  };
  const runCheck = () => { setCheckResult({ ...analysis, ver, meterModesNow: structuredClone(meters) }); setMsgOpen(true); };

  // ---- highlight classes after "Check" (only while the result is still current) ----
  const live = checkResult && checkResult.ver === ver ? checkResult : null;
  const fset = (k) => new Set(focus?.[k] ?? []);
  const fNodes = fset('nodes'), fPins = fset('pins'), fMods = fset('modules'), fWires = fset('wires');
  const fBridges = fset('bridges'), fMeters = fset('meters'), fTray = fset('tray');
  const portClass = (node) => (fNodes.has(node) ? 'flash-port' : '');
  const bridgeClass = (id) => [live?.wrongBridges.has(id) ? 'wrong' : '', fBridges.has(id) ? 'flash' : ''].join(' ');
  const pinClass = (term) => (fPins.has(term) ? 'flash-pin' : '');

  const cardData = live && !live.correct
    ? buildCards({ result: live, circuit, placements, lang, dialName: modeText })
    : null;

  const wirePath = (a, b) => {
    const sag = Math.min(160, 40 + Math.hypot(b.x - a.x, b.y - a.y) * 0.25);
    return `M${a.x} ${a.y} C${a.x} ${a.y + sag} ${b.x} ${b.y + sag} ${b.x} ${b.y}`;
  };
  // A test lead plugged into a meter leaves the jack downwards, runs up beside the meter and
  // only then goes to the board, so it never covers the dial or the display.
  const leadPath = (w) => {
    const isJack = (n) => meterIndex[n.split(':')[0]] !== undefined;
    if (isJack(w.a) === isJack(w.b)) return wirePath(nodePos(w.a), nodePos(w.b));
    const jackNode = isJack(w.a) ? w.a : w.b;
    const other = nodePos(isJack(w.a) ? w.b : w.a);
    const [mid, jid] = jackNode.split(':');
    const o = meterOrigin(meterIndex[mid], meterCount);
    const jx = METER_JACKS.find((j) => j.id === jid).x;
    const J = nodePos(jackNode);
    const left = jx < METER_W / 2;
    const lane = left ? (jx === 48 ? 16 : 26) : (jx === 222 ? 16 : 26);
    const sideX = left ? o.x - lane : o.x + METER_W + lane;
    const below = o.y + METER_H + 14;
    const top = o.y - 34;
    return `M${J.x} ${J.y} C${J.x} ${below} ${sideX} ${below} ${sideX} ${J.y - 40} L${sideX} ${top}`
      + ` C${sideX} ${top - 110} ${other.x} ${other.y + 140} ${other.x} ${other.y}`;
  };

  // ghost of the module being dragged
  let ghost = null;
  if (drag?.kind === 'module' && drag.moved && !viewOnly) {
    const ax = drag.cur.x - drag.offset.x, ay = drag.cur.y - drag.offset.y;
    const c = snapCandidate(drag.id, drag.dir, ax, ay);
    ghost = c.valid
      ? { at: socketPos(c.row, c.col), dir: c.dir, cls: 'ghost ok' }
      : { at: { x: ax, y: ay }, dir: drag.dir, cls: 'ghost bad' };
  }
  const selMod = selected?.kind === 'module' && placements[selected.id] ? selected.id : null;

  return (
    <div className="bench">
      <div className="toolbar">
        <button className="btn primary" onClick={runCheck}>{t.check}</button>
        <button className="btn secondary" onClick={showSolution}>{t.showSolution}</button>
        {inSolution && <button className="btn secondary" onClick={backToMine}>{t.hideSolution}</button>}
        {circuit.modules.filter((m) => m.options).map((m) => (
          <label key={m.id} className="pick">
            <bdi dir="ltr">{m.name} =</bdi>
            <select value={values[m.id]} onChange={(e) => { setValues((v) => ({ ...v, [m.id]: e.target.value })); touch(); }}>
              {m.options.map((o) => <option key={o} value={o}>{o} {m.unit ?? ''}</option>)}
            </select>
          </label>
        ))}
        {/* a value that belongs to another part of the experiment (e.g. R3 in 8a) opens that part */}
        {exp.jumpPicks?.map((j) => (
          <label key={j.id} className="pick">
            <bdi dir="ltr">{j.name} =</bdi>
            <select value="" onChange={(e) => e.target.value && onJump?.(j.toPart, { [j.id]: e.target.value })}>
              <option value="">—</option>
              {j.options.map((o) => <option key={o} value={o}>{o} {j.unit ?? ''}</option>)}
            </select>
          </label>
        ))}
        {mobile && circuit.meters.map((m) => (
          <label key={m.id} className="pick">
            <bdi dir="ltr">{m.title}:</bdi>
            <select value={modeKey(meters[m.id])} onChange={(e) => {
              if (!guard()) return;
              const [dial, ac] = e.target.value.split('|');
              setMeters((s) => ({ ...s, [m.id]: { dial, ac: ac === '1' } })); touch();
            }}>
              {MODE_CHOICES.map((c) => <option key={modeKey(c)} value={modeKey(c)}>{modeText(c)}</option>)}
            </select>
          </label>
        ))}
        <span className="toolbar-gap" />
        <button className="btn danger" onClick={deleteSelected} disabled={!selected}>{t.deleteWire}</button>
        <button className="btn danger" onClick={clearAll}>{t.clear}</button>
      </div>

      {/* fixed-height status area: messages never push the board down */}
      {/* the slot keeps a fixed small height; longer messages float over the top of the board,
          so the board never moves and there is no big empty gap when there is nothing to say */}
      <div className="status-slot">
      <div className="status-stack">
      {/* safety alerts (short, overload, power, fuse...) are always shown, never folded away */}
      {hasAlerts && (
        <div className="alerts" role="alert">
          {/* the other messages (e.g. the solution banner) fold under the alerts; ▾ opens them */}
          <button type="button" className="status-toggle" onClick={() => setMsgOpen((o) => !o)} aria-expanded={msgOpen}>
            {msgOpen ? '▴' : '▾'}
          </button>
          {analysis.shorts.length > 0 && (
            <div className="msg danger">
              <strong>⚠ {t.shortTitle}</strong>
              {analysis.shorts.map(([a, b]) => (
                <div key={a + b}><bdi dir="ltr">{a} ↔ {b}</bdi> {t.shortDirect}</div>
              ))}
              <div>{mains ? t.shortMainsOn : t.shortMainsOff}</div>
            </div>
          )}
          {alertWarnings.map((w) => (
            <div key={w.key + JSON.stringify(w.data)} className={`msg ${w.key === 'overload' || w.key.startsWith('fuse') || w.key === 'power' ? 'danger' : 'warn'}`}>
              {warningText(w, lang)}
            </div>
          ))}
          {Object.keys(fuses).length > 0 && (
            <div className="msg danger row">
              <span>{t.fuseBlown(Object.keys(fuses).map((id) => circuit.meters.find((m) => m.id === id)?.title ?? id).join(', '))}</span>
              <button className="btn secondary small" onClick={() => setFuses({})}>{t.replaceFuse}</button>
            </div>
          )}
        </div>
      )}
      <div className={`status ${!msgOpen ? 'collapsed' : ''} ${hasAlerts && !msgOpen ? 'under-alerts' : ''}`} aria-live="polite">
        {!hasAlerts && (
          <button type="button" className="status-toggle" onClick={() => setMsgOpen((o) => !o)} aria-expanded={msgOpen}>
            {msgOpen ? '▴' : '▾'}
          </button>
        )}
        {placing && <div className="msg info">{t.tapPlace(modById[placing]?.name ?? placing)}</div>}
        {pendingNode && !placing && <div className="msg info">{t.tapWire}</div>}
        {inSolution && <div className="msg info">{t.solutionMode}</div>}
        {undoClear && (
          <div className="msg warn row">
            <span>{t.cleared}</span>
            <button className="btn secondary small" onClick={undoClearAll}>{t.undo}</button>
          </div>
        )}
        {notice && <div className="msg warn">{notice}</div>}
        {checkResult && checkResult.ver !== ver && <div className="msg muted">{t.stale}</div>}
        {live?.correct && <div className="msg ok">{t.allCorrect}</div>}
        {cardData && (
          <div className="cards-list">
            <div className="cards-hint">{cardData.hint}</div>
            {cardData.cards.map((c) => (
              <button key={c.key} type="button" className={`card-msg ${c.kind}`} onClick={() => { setFocus({ ...c.focus, at: Date.now() }); setMsgOpen(false); }}>
                <strong>{c.title}</strong>
                {c.lines.map((line, k) => (
                  <span key={k} className="card-line">
                    {line.map((seg, n) => (typeof seg === 'string' ? seg : <bdi key={n} dir="ltr" className="tok">{seg.tok}</bdi>))}
                  </span>
                ))}
              </button>
            ))}
          </div>
        )}
        {!inSolution && !live && !notice && !undoClear && !placing && !pendingNode && analysis.shorts.length === 0 && !(checkResult && checkResult.ver !== ver) &&
          <div className="msg hint" title={mobile ? t.helpTouch : t.help}>{mobile ? t.helpTouch : t.help}</div>}
      </div>
      </div>

      </div>

      <div className={`scene-wrap ${mobile ? 'zoomable' : ''}`} ref={wrapRef}>
      {mobile && (
        <div className="view-ctl" dir="ltr">
          <button type="button" onClick={() => zoomBy(1.4)} aria-label="zoom in">＋</button>
          <button type="button" onClick={() => zoomBy(1 / 1.4)} aria-label="zoom out">−</button>
          <button type="button" onClick={() => fitTo('board')}>{t.viewBoard}</button>
          <button type="button" onClick={() => fitTo('panel')}>{t.viewSupply}</button>
          <button type="button" onClick={() => fitTo('table')}>{t.viewTable}</button>
          <button type="button" onClick={() => fitTo('all')}>{t.viewAll}</button>
        </div>
      )}
      <svg
        ref={svgRef}
        className={`scene ${viewOnly ? 'view-only' : ''}`}
        viewBox={viewBox}
        preserveAspectRatio={mobile ? 'xMidYMid slice' : 'xMidYMid meet'}
        dir="ltr"
        onPointerDownCapture={onDownCapture}
        onPointerMoveCapture={onMoveCapture}
        onPointerUpCapture={onUpCapture}
        onPointerCancelCapture={(e) => { pointers.current.delete(e.pointerId); gesture.current = null; }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => setDrag(null)}
      >
        <defs>
          <radialGradient id="lampGlow">
            <stop offset="0%" stopColor="#fffde7" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#9cff57" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#9cff57" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* bench table */}
        <rect x="0" y={TABLE_Y} width={VIEW_W} height={VIEW_H - TABLE_Y} fill="#e4e6e8" />

        <Board
          bridges={bridges}
          blocked={blocked}
          mains={mains}
          dcSet={dcSet}
          dcFine={dcFine} onDcFine={() => setDcFine((f) => !f)}
          gen={gen} onGen={setGen}
          onDcStep={(d) => { setDcSet((v) => Math.min(30, Math.max(0, Math.round((v + d * (dcFine ? 0.1 : 1)) * 10) / 10))); }}
          occupied={occupied}
          onToggleMains={() => { setMains((m) => !m); }}
          onToggleBridge={toggleBridge}
          bridgeClass={bridgeClass}
          portClass={portClass}
        />

        {/* components on the board */}
        {placedMods.map((m) => (
          <Module key={m.id} m={m} at={socketPos(m.row, m.col)} dir={m.dir} len={moduleLen(m, m.dir)}
            closed={switches[m.id] === 'closed'} lit={m.type === 'lamp' && (sim.lamps[m.id] ?? 0) > 0.15} pinClass={pinClass}
            state={[
              drag?.kind === 'module' && drag.id === m.id && drag.moved && !viewOnly ? 'lifting' : '',
              selMod === m.id ? 'selected' : '',
              live?.wrongModules.has(m.id) ? 'wrong' : '',
              fMods.has(m.id) ? 'flash' : '',
            ].join(' ')}
            moduleProps={{ 'data-module': m.id, 'data-origin': 'board' }} />
        ))}

        {/* light smoke rising from a resistor above its permissible power (experiments with exp.smoke);
            drawn above the part's body so it never hides the part, its pins or its wires */}
        {exp.smoke && placedMods.filter((m) => overPower.has(m.id)).map((m) => {
          const at = socketPos(m.row, m.col);
          const len = moduleLen(m, m.dir);
          const x = m.dir === 'v' ? at.x + MODULE_H / 2 + 34 : at.x + len / 2;
          const y = m.dir === 'v' ? at.y + len / 2 - 22 : at.y - MODULE_H / 2 - 24; // above the name label
          return (
            <g key={`smoke-${m.id}`} className="smoke" transform={`translate(${x} ${y})`} pointerEvents="none" aria-hidden="true">
              {[0, 1, 2, 3, 4, 5].map((k) => (
                <circle key={k} className={`puff p${k}`} cx={[-6, 4, -2, 7, -7, 2][k]} cy={0} r={8} />
              ))}
            </g>
          );
        })}

        {/* components tray (only this experiment's components) */}
        <g className="tray">
          <rect x={TRAY.x} y={TRAY.y} width={TRAY.w} height={TRAY.top + trayRows * TRAY.cellH + 10} rx="10"
            fill="#f7f8f9" stroke="#c3cad1" strokeWidth="2" />
          <text x={TRAY.x + 18} y={TRAY.y + 30} className="tray-title">{t.trayTitle}</text>
          {unplaced.length === 0 && (
            <text x={TRAY.x + TRAY.w / 2} y={TRAY.y + TRAY.top + 50} textAnchor="middle" className="tray-empty">{t.trayEmpty}</text>
          )}
          {unplaced.map((m) => (
            <Module key={m.id} m={withValue(m)} at={traySlot(m.id)} dir="h" len={moduleLen(m, 'h')}
              closed={switches[m.id] === 'closed'} lit={false}
              state={[drag?.kind === 'module' && drag.id === m.id && drag.moved && !viewOnly ? 'lifting' : '', fTray.has(m.id) ? 'flash' : ''].join(' ')}
              moduleProps={{ 'data-module': m.id, 'data-origin': 'tray' }} />
          ))}
        </g>

        {circuit.meters.map((m, i) => {
          const o = meterOrigin(i, meterCount);
          const d = displayFor(m.id);
          return (
            <g key={m.id}>
              <Multimeter
                id={m.id} x={o.x} y={o.y} title={m.title} layer="body"
                mode={meters[m.id]} display={d}
                error={live?.meterErrors.includes(m.id)} flash={fMeters.has(m.id)}
                onDial={(dial) => { if (!guard()) return; setMeters((s) => ({ ...s, [m.id]: { ...s[m.id], dial } })); touch(); }}
                onSelect={() => { if (!guard()) return; setMeters((s) => ({ ...s, [m.id]: { ...s[m.id], ac: !s[m.id].ac } })); touch(); }}
                jackClass={(j) => portClass(`${m.id}:${j}`)}
              />

            </g>
          );
        })}

        {/* wires (drawn last so they hang over the board and table) */}
        {wires.map((w) => {
          const a = nodePos(w.a), b = nodePos(w.b);
          const d = leadPath(w);
          const wrong = live?.wrongWires.has(w.id);
          const col = WIRE_COLORS[w.color] ?? w.color;
          const sel = selected?.kind === 'wire' && selected.id === w.id;
          return (
            <g key={w.id} className={`wire ${sel ? 'selected' : ''} ${wrong ? 'wrong' : ''} ${fWires.has(w.id) ? 'flash' : ''}`}>
              <path d={d} className="wire-hit"
                onPointerDown={(e) => {
                  if (nodeUnder(e)) return; // a socket under the wire takes priority
                  e.stopPropagation();
                  if (guard()) setSelected({ kind: 'wire', id: w.id });
                }} />
              <path d={d} className="wire-outline" />
              <path d={d} stroke={col} className="wire-core" />
              {[a, b].map((p, k) => (
                <g key={k}>
                  <circle cx={p.x} cy={p.y} r="12" fill={col} stroke="rgba(0,0,0,0.45)" strokeWidth="2" />
                  <circle cx={p.x} cy={p.y} r="5" fill="rgba(0,0,0,0.55)" />
                  <circle cx={p.x} cy={p.y} r="14" fill="transparent" data-node={k === 0 ? w.a : w.b} data-wire={w.id} className="port plug" />
                </g>
              ))}
            </g>
          );
        })}

        {/* meter dial labels + mode chips on top of the leads, so they are always readable and clickable */}
        {circuit.meters.map((m, i) => {
          const o = meterOrigin(i, meterCount);
          return (
            <Multimeter key={m.id} id={m.id} x={o.x} y={o.y} title={m.title} layer="dial" mode={meters[m.id]}
              onDial={(dial) => { setMeters((s) => ({ ...s, [m.id]: { ...s[m.id], dial } })); touch(); }} />
          );
        })}

        {/* rotate / back-to-tray controls for the selected component */}
        {selMod && !viewOnly && !drag && (() => {
          const p = placements[selMod];
          const a = socketPos(p.row, p.col);
          const len = moduleLen(modById[selMod], p.dir);
          const base = p.dir === 'v' ? { x: a.x - 62, y: a.y + len / 2 - 22 } : { x: a.x + len / 2 - 22, y: a.y + 52 };
          const btn = (dx, dy, label, title, fn) => (
            <g className="ctl" transform={`translate(${base.x + dx} ${base.y + dy})`}
              onPointerDown={(e) => { e.stopPropagation(); fn(); }}>
              <title>{title}</title>
              <circle r="17" fill="#fff" stroke="#24539e" strokeWidth="2" />
              <text y="6" textAnchor="middle" fontSize="18" fontWeight="bold" fill="#24539e">{label}</text>
            </g>
          );
          return p.dir === 'v'
            ? <g>{btn(0, 0, '⟳', t.rotate, () => rotateModule(selMod))}{btn(0, 44, '✕', t.toTray, () => returnToTray(selMod))}</g>
            : <g>{btn(0, 0, '⟳', t.rotate, () => rotateModule(selMod))}{btn(44, 0, '✕', t.toTray, () => returnToTray(selMod))}</g>;
        })()}

        {ghost && (
          <Module m={withValue(modById[drag.id])} at={ghost.at} dir={ghost.dir} len={moduleLen(modById[drag.id], ghost.dir)}
            closed={switches[drag.id] === 'closed'} lit={false} state={ghost.cls} />
        )}

        {drag?.kind === 'wire' && drag.moved && (
          <path d={wirePath(nodePos(drag.from), drag.cur)} className="wire-temp" />
        )}

        {/* tap-tap: the socket waiting for the second tap, and the component waiting for a socket */}
        {pendingNode && (() => { const q = nodePos(pendingNode); return <circle cx={q.x} cy={q.y} r="20" className="pending-node" />; })()}
        {placing && !placements[placing] && (() => {
          const q = traySlot(placing);
          return <rect x={q.x - 36} y={q.y - 46} width={moduleLen(modById[placing], 'h') + 72} height="92" rx="10" className="placing-box" />;
        })()}
      </svg>
      </div>
    </div>
  );
}
