import { GRID } from './boardLayout.js';

export const MODULE_H = 58;

// Plug-in modules as seen in the lab video: clear acrylic box, two brass 4 mm pins,
// a black label plate with the white circuit symbol and the value printed on it.

function Pin({ x, y, cls }) {
  return (
    <g className={cls}>
      <circle cx={x} cy={y} r="11" fill="#d8b45a" stroke="#8a6d2a" strokeWidth="2" />
      <circle cx={x} cy={y} r="4.5" fill="#9b7a32" />
    </g>
  );
}

function Symbol({ type, x, y, w, closed, lit }) {
  const s = '#fff';
  if (type === 'resistor') {
    return (
      <g stroke={s} strokeWidth="2.5" fill="none">
        <line x1={x - w / 2} y1={y} x2={x - 22} y2={y} />
        <rect x={x - 22} y={y - 8} width="44" height="16" />
        <line x1={x + 22} y1={y} x2={x + w / 2} y2={y} />
      </g>
    );
  }
  if (type === 'ntc' || type === 'pot') {
    // NTC: resistor with a slanted line (Fig. 4.3.1.1); pot: resistor with an arrow wiper
    return (
      <g stroke={s} strokeWidth="2.5" fill="none">
        <line x1={x - w / 2} y1={y} x2={x - 22} y2={y} />
        <rect x={x - 22} y={y - 8} width="44" height="16" />
        <line x1={x + 22} y1={y} x2={x + w / 2} y2={y} />
        {type === 'ntc'
          ? <path d={`M${x - 26} ${y + 13} L${x - 14} ${y + 13} L${x + 18} ${y - 15}`} />
          : <path d={`M${x - 20} ${y + 14} L${x + 18} ${y - 14} M${x + 10} ${y - 14} L${x + 18} ${y - 14} L${x + 18} ${y - 6}`} />}
      </g>
    );
  }
  if (type === 'capacitor') {
    return (
      <g stroke={s} strokeWidth="2.5" fill="none">
        <line x1={x - w / 2} y1={y} x2={x - 5} y2={y} />
        <line x1={x - 5} y1={y - 13} x2={x - 5} y2={y + 13} strokeWidth="3.5" />
        <line x1={x + 5} y1={y - 13} x2={x + 5} y2={y + 13} strokeWidth="3.5" />
        <line x1={x + 5} y1={y} x2={x + w / 2} y2={y} />
      </g>
    );
  }
  if (type === 'inductor') {
    return (
      <g stroke={s} strokeWidth="2.5" fill="none">
        <line x1={x - w / 2} y1={y} x2={x - 22} y2={y} />
        <rect x={x - 22} y={y - 8} width="44" height="16" fill={s} />
        <line x1={x + 22} y1={y} x2={x + w / 2} y2={y} />
      </g>
    );
  }
  if (type === 'lamp') {
    return (
      <g stroke={s} strokeWidth="2.5" fill="none">
        <line x1={x - w / 2} y1={y} x2={x - 12} y2={y} />
        <circle cx={x} cy={y} r="12" fill={lit ? '#fff59d' : 'none'} />
        <line x1={x - 8.5} y1={y - 8.5} x2={x + 8.5} y2={y + 8.5} stroke={lit ? '#5d4037' : s} />
        <line x1={x - 8.5} y1={y + 8.5} x2={x + 8.5} y2={y - 8.5} stroke={lit ? '#5d4037' : s} />
        <line x1={x + 12} y1={y} x2={x + w / 2} y2={y} />
      </g>
    );
  }
  if (type === 'switch') {
    return (
      <g stroke={s} strokeWidth="2.5" fill="none">
        <line x1={x - w / 2} y1={y + 4} x2={x - 14} y2={y + 4} />
        <circle cx={x - 14} cy={y + 4} r="2" fill={s} />
        {closed
          ? <line x1={x - 14} y1={y + 4} x2={x + 16} y2={y + 4} />
          : <line x1={x - 14} y1={y + 4} x2={x + 14} y2={y - 10} />}
        <circle cx={x + 16} cy={y + 4} r="2" fill={s} />
        <line x1={x + 16} y1={y + 4} x2={x + w / 2} y2={y + 4} />
        <line x1={x} y1={y - 6} x2={x} y2={y - 12} strokeDasharray="2 2" />
      </g>
    );
  }
  return null;
}

// at: pixel position of pin "a"; dir: 'h' (pin b to the right) or 'v' (pin b below);
// len: distance between the pins in pixels. The body is drawn horizontally and rotated for 'v'.
export default function Module({ m, at, dir = 'h', len, closed, lit, pinClass, state = '', moduleProps = {} }) {
  const w = len + 40;
  const h = MODULE_H;
  const cx = len / 2;
  const plateW = w - 46;
  const rot = dir === 'v' ? 90 : 0;
  // name label stays upright: above the module (h) or to its right (v)
  const nameAt = dir === 'v'
    ? { x: at.x + h / 2 + (m.type === 'switch' ? 34 : 10), y: at.y + len / 2 + 5, anchor: 'start' }
    : { x: at.x + cx, y: at.y - h / 2 - (m.type === 'switch' ? 26 : 8), anchor: 'middle' };
  return (
    <g className={`module ${state}`} {...moduleProps}>
      {lit && <circle cx={dir === 'v' ? at.x : at.x + cx} cy={dir === 'v' ? at.y + cx : at.y - 4} r="60" fill="url(#lampGlow)" />}
      <g transform={`translate(${at.x} ${at.y}) rotate(${rot})`}>
        {/* acrylic body */}
        <rect className="module-body" x={-20} y={-h / 2} width={w} height={h} rx="6" fill="rgba(225,235,240,0.55)"
          stroke="rgba(255,255,255,0.9)" strokeWidth="2" />
        <rect x={-14} y={-h / 2 + 4} width={w - 12} height="10" rx="3" fill="rgba(255,255,255,0.45)" />
        {/* black label plate */}
        <rect x={cx - plateW / 2} y={-8} width={plateW} height="34" rx="3" fill="#111" data-toggle={m.type === 'switch' ? m.id : undefined} />
        <g pointerEvents="none">
          <Symbol type={m.type} x={cx} y={4} w={plateW - 10} closed={closed} lit={lit} />
          <text x={cx} y={23} fontSize="9" textAnchor="middle" fill="#fff" fontFamily="Arial">{m.label}</text>
        </g>
        <Pin x={0} y={0} cls={pinClass?.(`${m.id}.a`)} />
        <Pin x={len} y={0} cls={pinClass?.(`${m.id}.b`)} />
        {m.type === 'pot' && <Pin x={len / 2} y={0} cls={pinClass?.(`${m.id}.w`)} />}
        {m.type === 'switch' && (
          <g data-toggle={m.id}>
            <rect x={cx - 22} y={-h / 2 - 28} width="44" height="34" fill="transparent" />
            <rect x={cx - 7} y={-h / 2 - 6} width="14" height="12" rx="3" fill="#888" />
            <line x1={cx} y1={-h / 2} x2={closed ? cx + 14 : cx - 14} y2={-h / 2 - 20}
              stroke="#c8ccd0" strokeWidth="5" strokeLinecap="round" />
          </g>
        )}
      </g>
      {m.name && (
        <text className="module-name" x={nameAt.x} y={nameAt.y} fontSize="15" fontWeight="bold" textAnchor={nameAt.anchor} pointerEvents="none"
          fill="#fff" fontFamily="Arial" stroke="#24539e" strokeWidth="0.5">{m.name}</text>
      )}
    </g>
  );
}

export { GRID };
