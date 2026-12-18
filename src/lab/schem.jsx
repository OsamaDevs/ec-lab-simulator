// Small drawing kit for the circuit diagrams in the side panel (redrawn from the manual's figures,
// with V for voltage instead of the manual's U).
export const INK = '#1b2a3a';

export function Fig({ label, children, h = 200 }) {
  return (
    <svg viewBox={`0 0 340 ${h}`} className="schematic" role="img" aria-label={label}>
      <g stroke={INK} strokeWidth="2" fill="none">{children}</g>
    </svg>
  );
}

export const W = ({ d }) => <path d={d} />;

export function Txt({ x, y, children, size = 13, anchor = 'start' }) {
  return <text x={x} y={y} fontSize={size} textAnchor={anchor} fill={INK} stroke="none" fontFamily="Arial">{children}</text>;
}

// meter circle: kind 'mA' | 'V' | 'A' | 'Ω'
export function M({ x, y, kind }) {
  return (
    <g>
      <circle cx={x} cy={y} r="15" fill="#fff" />
      <Txt x={x} y={y + 4} size={kind.length > 1 ? 11 : 12} anchor="middle">{kind}</Txt>
    </g>
  );
}

// resistor box, vertical (v) or horizontal (h), centred at x,y
export function R({ x, y, dir = 'v', label, lx, ly }) {
  const box = dir === 'v'
    ? <rect x={x - 8} y={y - 20} width="16" height="40" fill="#fff" />
    : <rect x={x - 20} y={y - 8} width="40" height="16" fill="#fff" />;
  return (
    <g>
      {box}
      {label && <Txt x={lx ?? (dir === 'v' ? x + 14 : x)} y={ly ?? (dir === 'v' ? y + 5 : y - 14)} anchor={dir === 'v' ? 'start' : 'middle'}>{label}</Txt>}
    </g>
  );
}

// supply terminals on the left: + at (x, y1), − at (x, y2), arrow and label between
export function Src({ x = 40, y1 = 40, y2 = 160, label }) {
  return (
    <g>
      <circle cx={x} cy={y1} r="4" fill="#fff" />
      <circle cx={x} cy={y2} r="4" fill="#fff" />
      <path d={`M${x} ${y1 + 10} V${y2 - 10}`} />
      <path d={`M${x - 5} ${y2 - 20} L${x} ${y2 - 10} L${x + 5} ${y2 - 20}`} fill={INK} />
      <Txt x={x - 12} y={y1 + 4} anchor="end">+</Txt>
      <Txt x={x - 12} y={y2 + 4} anchor="end">−</Txt>
      {label && <Txt x={x + 8} y={(y1 + y2) / 2 + 4}>{label}</Txt>}
    </g>
  );
}

export const Dot = ({ x, y }) => <circle cx={x} cy={y} r="3" fill={INK} />;
