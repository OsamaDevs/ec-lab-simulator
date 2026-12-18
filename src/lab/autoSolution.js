// Builds one correct board layout ("Show solution") straight from a circuit's nets, for experiments
// with many circuit variants (e.g. the ammeter moved to another test point).
//
// Layout: the components stand side by side in one row (row 2, horizontal, 3 columns apart). Every pin
// is joined by a white bridge plug to the socket straight BELOW it (row 3), and all wires start there.
// Wires hang downwards from their sockets and meter leads arrive from below, so no wire ever crosses a
// component, its name or its value.

const ROW = 2;

export function autoSolution({ modules, nets, meterModes, dc, values, switches }) {
  const placements = {};
  const bridges = [];
  const socketOf = {};
  // only the components this circuit uses go on the board
  const used = modules.filter((m) => nets.some((n) => n.some((t) => t.startsWith(`${m.id}.`))));
  used.forEach((m, k) => {
    const col = 1 + 3 * k;
    placements[m.id] = { row: ROW, col, dir: 'h' };
    const pins = { a: col, b: col + 2, ...(m.type === 'pot' ? { w: col + 1 } : {}) };
    for (const [pin, c] of Object.entries(pins)) {
      socketOf[`${m.id}.${pin}`] = `g:${ROW + 1}:${c}`;
      bridges.push(`v:${ROW}:${c}`);
    }
  });
  const nodeOf = (term) => {
    const [owner, pin] = term.split('.');
    if (owner === 'psu') return `out:${pin}`;
    if (socketOf[term]) return socketOf[term];
    return `${owner}:${pin}`; // meter jack
  };
  const rank = (term) => (term.startsWith('psu.') ? 0 : socketOf[term] ? 2 : 1);
  const wires = [];
  for (const net of nets) {
    const ordered = [...net].sort((x, y) => rank(x) - rank(y));
    const hot = net.some((t) => /^psu\.(\+15V|0-25V|L1|0-20Vpp|0-2Vpp|5V\+)$/.test(t));
    const cold = net.some((t) => /^psu\.(0V|N|5V-)$/.test(t));
    const color = hot ? 'red' : cold ? 'blue' : 'black';
    for (let i = 1; i < ordered.length; i++) {
      wires.push({ a: nodeOf(ordered[i - 1]), b: nodeOf(ordered[i]), color });
    }
  }
  const sol = { placements, wires, bridges, meters: structuredClone(meterModes ?? {}) };
  if (dc !== undefined) sol.dc = dc;
  if (values) sol.values = values;
  if (switches) sol.switches = switches;
  return sol;
}
