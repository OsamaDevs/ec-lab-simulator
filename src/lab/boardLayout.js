// Geometry of the lab's lower "PC ELECTRONIC BOARD" (Type 1017), taken from the lab video frames.
// Everything is in SVG units of the bench scene (see LabBench.jsx).
//
// Board anatomy (confirmed by the user):
//  - Each big 4 mm socket is electrically independent.
//  - Between two neighbouring big sockets (left/right or up/down) there are small 2 mm holes;
//    a small white bridge plug placed there joins the two big sockets.
//  - 4 mm wires plug into the big sockets, the supply outputs and the meter jacks.
//
// ESTIMATE: no frame shows the whole grid straight-on, so the socket count below was estimated
// from the clearest frame (Exp 5 NTC video, t = 1 s). Change GRID.cols / GRID.rows if needed.

export const GRID = {
  cols: 17, // ESTIMATE
  rows: 13, // ESTIMATE
  x0: 790,
  y0: 128,
  dx: 52,
  dy: 50,
};

export const BOARD = { x: 20, y: 20, w: 1700, h: 790 };

// The +15V line runs across the top of the grid (it is live, fed by the +15V/0,8A output).
// It has small 2 mm tap holes above every second column, so a bridge plug can join it to the
// top-row socket below.
export const RAIL_Y = 84;
export const RAIL_TAP_COLS = Array.from({ length: GRID.cols }, (_, c) => c).filter((c) => c % 2 === 0);

// Output sockets sit on the right edge of the left (supply) panel.
export const OUT_X = 712;

// Each output's printed line leads into one grid row; a bridge plug at the row's start joins them.
export const OUTPUTS = [
  { id: '+15V', label: '+15V/0,8A', rail: true },
  { id: '0V', label: '0V', row: 0 },
  { id: '-15V', label: '-15V/0,8A', row: 1 },
  { id: '0-25V', label: '0...25V/0,3A', row: 3 },
  { id: '0-2Vpp', label: '0...2Vpp/0,1A', row: 5 },
  { id: '0-20Vpp', label: '0...20Vpp/0,1A', row: 6 },
  { id: '5V+', label: '+', row: 7 },
  { id: '5V-', label: '−', row: 8 },
  { id: 'L1', label: 'L1', row: 9 },
  { id: 'L2', label: 'L2', row: 10 },
  { id: 'L3', label: 'L3', row: 11 },
  { id: 'N', label: 'N/0V⊥', row: 12 },
];

// Two 24 V~ sockets of the AC supply (top-left of the panel). They do not feed the grid.
export const AC_SOCKETS = [
  { id: 'AC1', x: 300, y: 66 },
  { id: 'AC2', x: 300, y: 104 },
];

export const sock = (r, c) => `g:${r}:${c}`;
export const outNode = (id) => `out:${id}`;

export function socketPos(r, c) {
  return { x: GRID.x0 + c * GRID.dx, y: GRID.y0 + r * GRID.dy };
}

export function outputPos(o) {
  if (o.rail) return { x: OUT_X, y: RAIL_Y };
  return { x: OUT_X, y: GRID.y0 + o.row * GRID.dy };
}

// ---- bridge slots (2 mm holes) ----
// h:r:c  joins g:r:c and g:r:c+1
// v:r:c  joins g:r:c and g:r+1:c
// o:ID   joins out:ID and g:row:0
// t:c    joins the +15V rail and g:0:c
export function bridgeNodes(id) {
  const p = id.split(':');
  if (p[0] === 'h') return [sock(+p[1], +p[2]), sock(+p[1], +p[2] + 1)];
  if (p[0] === 'v') return [sock(+p[1], +p[2]), sock(+p[1] + 1, +p[2])];
  if (p[0] === 'o') {
    const o = OUTPUTS.find((x) => x.id === p[1]);
    return [outNode(o.id), sock(o.row, 0)];
  }
  if (p[0] === 't') return ['rail', sock(0, +p[1])];
  throw new Error('bad bridge id ' + id);
}

export function bridgePos(id) {
  const p = id.split(':');
  if (p[0] === 'h') {
    const a = socketPos(+p[1], +p[2]);
    return { x: a.x + GRID.dx / 2, y: a.y, dir: 'h' };
  }
  if (p[0] === 'v') {
    const a = socketPos(+p[1], +p[2]);
    return { x: a.x, y: a.y + GRID.dy / 2, dir: 'v' };
  }
  if (p[0] === 'o') {
    const o = OUTPUTS.find((x) => x.id === p[1]);
    const y = GRID.y0 + o.row * GRID.dy;
    return { x: (OUT_X + GRID.x0) / 2, y, dir: 'h' };
  }
  if (p[0] === 't') {
    const a = socketPos(0, +p[1]);
    return { x: a.x, y: (RAIL_Y + a.y) / 2, dir: 'v' };
  }
  throw new Error('bad bridge id ' + id);
}

export function allBridgeSlots() {
  const ids = [];
  for (let r = 0; r < GRID.rows; r++)
    for (let c = 0; c < GRID.cols - 1; c++) ids.push(`h:${r}:${c}`);
  for (let r = 0; r < GRID.rows - 1; r++)
    for (let c = 0; c < GRID.cols; c++) ids.push(`v:${r}:${c}`);
  OUTPUTS.filter((o) => !o.rail).forEach((o) => ids.push(`o:${o.id}`));
  RAIL_TAP_COLS.forEach((c) => ids.push(`t:${c}`));
  return ids;
}

// A plug-in module occupies a line of sockets: pins at (row, col) and span sockets further on,
// to the right (dir 'h') or downwards (dir 'v'). The socket(s) between the pins are covered by
// the module body. Real modules on this board span 2 grid steps (one covered socket between pins).
const step = (m, k) => (m.dir === 'v' ? [m.row + k, m.col] : [m.row, m.col + k]);

export function moduleFits(m) {
  const span = m.span ?? 2;
  const [r2, c2] = step(m, span);
  return m.row >= 0 && m.col >= 0 && r2 < GRID.rows && c2 < GRID.cols;
}

export function moduleCoveredSockets(m) {
  const span = m.span ?? 2;
  const out = [];
  for (let k = 0; k <= span; k++) out.push(sock(...step(m, k)));
  return out;
}

export function moduleBlockedBridges(m) {
  const span = m.span ?? 2;
  const out = [];
  if (m.dir === 'v') {
    for (let k = 0; k < span; k++) out.push(`v:${m.row + k}:${m.col}`);
    // sockets hidden under the body cannot take sideways bridges either
    for (let k = 1; k < span; k++) {
      out.push(`h:${m.row + k}:${m.col}`);
      out.push(`h:${m.row + k}:${m.col - 1}`);
    }
  } else {
    for (let k = 0; k < span; k++) out.push(`h:${m.row}:${m.col + k}`);
    for (let k = 1; k < span; k++) {
      out.push(`v:${m.row}:${m.col + k}`);
      out.push(`v:${m.row - 1}:${m.col + k}`);
    }
  }
  // a potentiometer's wiper S is reached through the bridge holes beside it (above/below or left/right)
  if (m.type === 'pot') {
    const wiper = m.dir === 'v'
      ? [`h:${m.row + 1}:${m.col}`, `h:${m.row + 1}:${m.col - 1}`]
      : [`v:${m.row}:${m.col + 1}`, `v:${m.row - 1}:${m.col + 1}`];
    return out.filter((b) => !wiper.includes(b));
  }
  return out;
}

export function modulePins(m) {
  const span = m.span ?? 2;
  return [
    { pin: 'a', node: sock(m.row, m.col) },
    { pin: 'b', node: sock(...step(m, span)) },
    // a potentiometer's wiper S sits on the middle socket
    ...(m.type === 'pot' ? [{ pin: 'w', node: sock(...step(m, 1)) }] : []),
  ];
}
