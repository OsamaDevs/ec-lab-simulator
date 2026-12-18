import { METER_W, METER_H, METER_JACKS, JACK_Y, DIAL, DIAL_POSITIONS } from './meterLayout.js';

// 7-segment glyphs: segments a b c d e f g
const SEG = {
  '0': 'abcdef', '1': 'bc', '2': 'abdeg', '3': 'abcdg', '4': 'bcfg', '5': 'acdfg',
  '6': 'acdefg', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg', '-': 'g', ' ': '',
  'O': 'abcdef', 'L': 'def', 'F': 'aefg',
};

function Digit({ x, y, ch, w = 22, h = 40, on = '#1d2320' }) {
  const t = 4; // stroke thickness
  const segs = {
    a: [x + t, y, x + w - t, y],
    b: [x + w, y + t, x + w, y + h / 2 - t],
    c: [x + w, y + h / 2 + t, x + w, y + h - t],
    d: [x + t, y + h, x + w - t, y + h],
    e: [x, y + h / 2 + t, x, y + h - t],
    f: [x, y + t, x, y + h / 2 - t],
    g: [x + t, y + h / 2, x + w - t, y + h / 2],
  };
  const lit = SEG[ch] ?? '';
  const skew = `skewX(-8) translate(${(y + h) * 0.14} 0)`;
  return (
    <g transform={skew}>
      {Object.entries(segs).map(([k, [x1, y1, x2, y2]]) => (
        <line key={k} x1={x1} y1={y1} x2={x2} y2={y2} stroke={lit.includes(k) ? on : 'rgba(0,0,0,0.05)'}
          strokeWidth={t} strokeLinecap="round" />
      ))}
    </g>
  );
}

// The circuit engine already picks the range like the 4000-count PeakTech 3695 (engine.js →
// formatReading), so the text arrives with the right number of decimals (14.97 V, 065.3 mA, 5.120 kΩ).
const autorange = (text) => text;

// "0.99" -> 00.99, "65.3" -> 065.3, "1.257" -> 1.257: four digits and the decimal point position
export function layoutDigits(text) {
  if (text == null) return null;
  if (text === 'OL') return { chars: [' ', 'O', 'L', ' '], dot: -1 };
  if (text === '----') return { chars: ['-', '-', '-', '-'], dot: -1 };
  const neg = text.startsWith('-');
  let [i, f = ''] = autorange(neg ? text.slice(1) : text).split('.');
  i = i.replace(/^0+/, '');
  if (i.length + f.length > 4) f = f.slice(0, Math.max(0, 4 - i.length));
  i = i.padStart(4 - f.length, '0');
  return { chars: (i + f).slice(0, 4).split(''), dot: f.length ? i.length - 1 : -1, neg };
}

// layer 'body' draws the meter; layer 'dial' draws only the dial labels and the mode chip, so the
// scene can put them on top of the test leads (wires never hide the ranges). No layer = both.
export function modeText(mode) {
  if (!mode || mode.dial === 'OFF') return 'OFF';
  const p = DIAL_POSITIONS.find((d) => d.id === mode.dial);
  const label = mode.dial === 'OHM' ? 'Ω' : p?.label ?? mode.dial;
  return mode.dial === 'OHM' ? label : `${label} ${mode.ac ? 'AC' : 'DC'}`;
}

// ---- small printed symbols of the PeakTech 3695 front (drawn, so they look the same on every device) ----
const INK = '#1b1f23';
const BLUE = '#1f5bb5';
// ≂ (AC/DC): a tilde over a straight line
function AcDc({ x, y, c = INK }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke={c} strokeWidth="1.6" fill="none" strokeLinecap="round">
      <path d="M-6 -2 q3 -3.5 6 0 t6 0" />
      <line x1="-6" y1="2.5" x2="6" y2="2.5" />
    </g>
  );
}
// ⊣⊢ capacitor
function Cap({ x, y, c = INK }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke={c} strokeWidth="1.6" fill="none">
      <path d="M-7 0 H-2 M2 0 H7 M-2 -5 V5 M2 -5 V5" />
    </g>
  );
}
// ▷| diode
function Diode({ x, y, c = INK }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke={c} strokeWidth="1.4">
      <path d="M-8 0 H-4 M3 0 H7" fill="none" />
      <path d="M-4 -4 L2.5 0 L-4 4 Z" fill={c} />
      <path d="M3 -4.5 V4.5" fill="none" />
    </g>
  );
}
// ·))) continuity beeper
function Beep({ x, y, c = INK }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke={c} strokeWidth="1.3" fill="none" strokeLinecap="round">
      <circle cx="-4" cy="0" r="1.2" fill={c} stroke="none" />
      <path d="M-1 -3 a4 4 0 0 1 0 6 M2 -5 a7 7 0 0 1 0 10 M5 -7 a10 10 0 0 1 0 14" />
    </g>
  );
}
const T = ({ x, y, size = 14, c = INK, children, w = 'bold' }) => (
  <text x={x} y={y} fontSize={size} textAnchor="middle" fontWeight={w} fill={c} fontFamily="Arial">{children}</text>
);

// How each dial position is printed on the real meter (photo of the lab's PeakTech 3695):
// stacked "µA / ≂", "mA / ≂", "A / ≂", "V / ≂"; the Ω position with the diode and beeper above and the
// capacitor beside Ω; OFF in a blue box; Hz over Duty; Lux and x10Lux in blue. w/h: size of the label.
const DIAL_ART = {
  OHM: { w: 46, h: 34, draw: (c) => (<><Diode x={-9} y={-7} c={c} /><Beep x={10} y={-7} c={c} /><Cap x={-9} y={8} c={c} /><T x={9} y={13} c={c}>Ω</T></>) },
  V: { w: 26, h: 34, draw: (c) => (<><T x={0} y={-1} size={15} c={c}>V</T><AcDc x={0} y={8} c={c} /></>) },
  OFF: { w: 38, h: 22, draw: (c, active) => (<><rect x={-17} y={-9} width="34" height="18" rx="3" fill="none" stroke={active ? c : BLUE} strokeWidth="1.6" /><T x={0} y={5} size={12} c={active ? c : BLUE}>OFF</T></>) },
  HZ: { w: 40, h: 32, draw: (c) => (<><T x={0} y={-2} size={13} c={c}>Hz</T><T x={0} y={12} size={13} c={c}>Duty</T></>) },
  TEMP: { w: 46, h: 22, draw: (c) => <T x={0} y={5} size={13} c={c}>TEMP</T> },
  DB: { w: 30, h: 22, draw: (c) => <T x={0} y={5} size={13} c={c}>dB</T> },
  LUX: { w: 34, h: 22, draw: (c, active) => <T x={0} y={5} size={13} c={active ? c : BLUE}>Lux</T> },
  X10LUX: { w: 48, h: 20, draw: (c, active) => <T x={0} y={4.5} size={12} c={active ? c : BLUE}>x10Lux</T> },
  A: { w: 26, h: 34, draw: (c) => (<><T x={0} y={-1} size={15} c={c}>A</T><AcDc x={0} y={8} c={c} /></>) },
  MA: { w: 32, h: 34, draw: (c) => (<><T x={0} y={-1} size={15} c={c}>mA</T><AcDc x={0} y={8} c={c} /></>) },
  UA: { w: 30, h: 34, draw: (c) => (<><T x={0} y={-1} size={15} c={c}>µA</T><AcDc x={0} y={8} c={c} /></>) },
};

function DialLabels({ mode, onDial }) {
  return DIAL_POSITIONS.map((p) => {
    const art = DIAL_ART[p.id];
    const a = (p.angle * Math.PI) / 180;
    // distance from the dial centre: the label's own size along the ray, so no label touches the dial
    const rr = DIAL.r + 8 + Math.abs(Math.cos(a)) * art.w / 2 + Math.abs(Math.sin(a)) * art.h / 2;
    const lx = DIAL.cx + Math.cos(a) * rr;
    const ly = DIAL.cy + Math.sin(a) * rr;
    const active = p.id === mode.dial;
    return (
      <g key={p.id} className="clickable dial-label" onClick={() => onDial(p.id)} transform={`translate(${lx} ${ly})`}>
        {/* light backing keeps every label readable when a test lead passes behind it */}
        <rect x={-art.w / 2} y={-art.h / 2} width={art.w} height={art.h} rx="8"
          fill={active ? '#c62828' : 'rgba(246,246,242,0.9)'} stroke={active ? '#8e0000' : 'none'} />
        {art.draw(active ? '#fff' : INK, active)}
      </g>
    );
  });
}

export default function Multimeter({ id, x, y, title, mode, display, highlight, error, onDial, onSelect, jackClass, layer, flash }) {
  if (layer === 'dial') {
    const chip = modeText(mode);
    return (
      <g transform={`translate(${x} ${y})`} className="meter-dial-layer">
        <DialLabels mode={mode} onDial={onDial} />
        {title && (
          <text x="14" y="-10" fontSize="20" fontWeight="bold" fill="#203040" fontFamily="Arial">{title}</text>
        )}
        <g transform={`translate(${METER_W - 8} -26)`}>
          <rect x={-(chip.length * 9 + 20)} y="0" width={chip.length * 9 + 20} height="24" rx="12"
            fill={mode.dial === 'OFF' ? '#9aa3ab' : '#1d4f9c'} />
          <text x={-(chip.length * 9 + 20) / 2} y="17" fontSize="14" fontWeight="bold" textAnchor="middle"
            fill="#fff" fontFamily="Arial">{chip}</text>
        </g>
      </g>
    );
  }
  const on = mode.dial !== 'OFF';
  const lay = on && display ? layoutDigits(display.text) : null;
  const pos = DIAL_POSITIONS.find((p) => p.id === mode.dial) ?? DIAL_POSITIONS[2];
  const rad = (pos.angle * Math.PI) / 180;
  const ptr = { x: DIAL.cx + Math.cos(rad) * (DIAL.r - 14), y: DIAL.cy + Math.sin(rad) * (DIAL.r - 14) };
  const showDc = on && mode.dial !== 'OHM' && !['HZ', 'TEMP', 'DB', 'LUX', 'X10LUX'].includes(mode.dial);
  const HOLSTER = '#2d62b8';
  const CREAM = '#efe8d6';

  return (
    <g transform={`translate(${x} ${y})`} className={`meter ${error ? 'meter-error' : ''} ${flash ? 'flash' : ''}`} data-meter={id}
      data-reading={on && display ? `${display.text} ${display.unit ?? ''}` : ''}>
      {/* blue rubber holster */}
      <rect x="0" y="0" width={METER_W} height={METER_H} rx="46" fill={HOLSTER} />
      <rect x="5" y="5" width={METER_W - 10} height={METER_H - 10} rx="42" fill="none" stroke="#5b8bd6" strokeWidth="2" opacity="0.6" />
      {/* white body */}
      <rect x="16" y="14" width={METER_W - 32} height={METER_H - 26} rx="30" fill="#f5f5f1" stroke="#d6d8d6" />

      {/* LCD: DC top-left, Autorange top-right, big 7-segment digits, unit bottom-right */}
      <rect x="34" y="28" width="202" height="108" rx="10" fill="#e4e5e1" stroke="#c9ccca" />
      <rect x="42" y="35" width="186" height="94" rx="4" fill={on ? '#c8cdbf' : '#b3b8ab'} />
      {on && (
        <g>
          {showDc && (
            <text x="50" y="54" fontSize="12" fill="#1d2320" fontFamily="Arial" fontWeight="bold">{mode.ac ? 'AC' : 'DC'}</text>
          )}
          <text x="222" y="48" fontSize="10" fill="#1d2320" textAnchor="end" fontFamily="Arial" fontStyle="italic">Autorange</text>
          {lay && lay.neg && <line x1="52" y1="84" x2="64" y2="84" stroke="#1d2320" strokeWidth="4" />}
          {lay && lay.chars.map((ch, i) => (
            <g key={i}>
              <Digit x={72 + i * 34} y={56} ch={ch} w={22} h={50} />
              {lay.dot === i && <circle cx={72 + i * 34 + 30} cy={107} r="3.2" fill="#1d2320" />}
            </g>
          ))}
          <text x="222" y="124" fontSize="12" textAnchor="end" fill="#1d2320" fontFamily="Arial" fontWeight="bold">
            {display?.unit ?? ''}
          </text>
        </g>
      )}
      {/* brand band */}
      <rect x="34" y="140" width="202" height="22" rx="3" fill={HOLSTER} />
      <text x="46" y="156" fontSize="14" fill="#fff" fontStyle="italic" fontFamily="Arial" fontWeight="bold">PeakTech®</text>
      <text x="224" y="156" fontSize="14" fill="#fff" textAnchor="end" fontFamily="Arial" fontWeight="bold">3695</text>

      {/* buttons: cream REL / RANGE / SELECT / °C/°F, blue HOLD/B.L and Hz/Duty */}
      {['REL', 'RANGE', 'SELECT', '°C/°F'].map((b, i) => (
        <g key={b} className={b === 'SELECT' ? 'clickable' : ''} onClick={b === 'SELECT' ? onSelect : undefined}>
          <rect x={38 + i * 49} y="167" width="43" height="19" rx="4" fill={CREAM} stroke="#cbc2a8" />
          <text x={59.5 + i * 49} y="180" fontSize="8.5" textAnchor="middle" fill="#6f6754" fontFamily="Arial" fontWeight="bold">{b}</text>
        </g>
      ))}
      <rect x="38" y="191" width="43" height="19" rx="4" fill={HOLSTER} />
      <text x="59.5" y="204" fontSize="8" textAnchor="middle" fill="#fff" fontFamily="Arial" fontWeight="bold">HOLD/B.L</text>
      <rect x="87" y="191" width="43" height="19" rx="4" fill={HOLSTER} />
      <text x="108.5" y="204" fontSize="8" textAnchor="middle" fill="#fff" fontFamily="Arial" fontWeight="bold">Hz/Duty</text>
      <text x="140" y="201" fontSize="11" fill={BLUE} fontFamily="Arial" fontWeight="bold">MULTITESTER</text>
      <text x="140" y="213" fontSize="10" fill={BLUE} fontFamily="Arial" fontWeight="bold">5 in 1</text>

      {/* rotary dial: white knob with a raised bar and a red pointer dot */}
      {layer !== 'body' && <DialLabels mode={mode} onDial={onDial} />}
      <circle cx={DIAL.cx} cy={DIAL.cy} r={DIAL.r} fill="#ecedea" stroke="#c3c7c5" strokeWidth="2" />
      <g className="clickable" onClick={() => {
        const i = DIAL_POSITIONS.findIndex((p) => p.id === mode.dial);
        onDial(DIAL_POSITIONS[(i + 1) % DIAL_POSITIONS.length].id);
      }}>
        <circle cx={DIAL.cx} cy={DIAL.cy} r={DIAL.r - 7} fill="#fbfbf9" stroke="#e0e2e0" />
        <line x1={DIAL.cx - Math.cos(rad) * 42} y1={DIAL.cy - Math.sin(rad) * 42}
          x2={DIAL.cx + Math.cos(rad) * 42} y2={DIAL.cy + Math.sin(rad) * 42}
          stroke="#e2e4e2" strokeWidth="20" strokeLinecap="round" />
        <line x1={DIAL.cx - Math.cos(rad) * 42} y1={DIAL.cy - Math.sin(rad) * 42}
          x2={DIAL.cx + Math.cos(rad) * 42} y2={DIAL.cy + Math.sin(rad) * 42}
          stroke="#f7f7f5" strokeWidth="14" strokeLinecap="round" />
        <circle cx={ptr.x} cy={ptr.y} r="4" fill="#d32f2f" />
      </g>

      {/* input jacks with their printed names (no warning triangles) */}
      <text x="123" y="391" fontSize="8" fill={INK} fontFamily="Arial" fontWeight="bold">1000V CAT II</text>
      <text x="123" y="400" fontSize="8" fill={INK} fontFamily="Arial" fontWeight="bold">600V CAT III</text>
      <text x="186" y="440" fontSize="7.5" fill={INK} fontFamily="Arial" fontWeight="bold">MAX</text>
      <text x="186" y="449" fontSize="7.5" fill={INK} fontFamily="Arial" fontWeight="bold">750V~</text>
      <text x="186" y="458" fontSize="7.5" fill={INK} fontFamily="Arial" fontWeight="bold">1000V⎓</text>
      {METER_JACKS.map((j) => {
        const jy = j.y ?? JACK_Y;
        return (
          <g key={j.id}>
            {j.id === 'V' ? (
              <>
                <Cap x={j.x - 9} y={jy - 29} />
                <Diode x={j.x + 9} y={jy - 29} />
                <text x={j.x} y={jy - 17} fontSize="11" textAnchor="middle" fill={INK} fontFamily="Arial" fontWeight="bold">VΩHz</text>
              </>
            ) : j.label.split('\n').map((l, k, arr) => (
              <text key={k} x={j.x} y={jy - 19 - (arr.length - 1 - k) * 11} fontSize="11" textAnchor="middle"
                fill={INK} fontFamily="Arial" fontWeight="bold">{l}</text>
            ))}
            {/* socket: dark bezel, black hole */}
            <circle cx={j.x} cy={jy} r="15" fill="#2b2d2f" stroke="#8a8f93" strokeWidth="2" />
            <circle cx={j.x} cy={jy} r="10" fill="#3d4043" />
            <circle cx={j.x} cy={jy} r="6.5" fill="#0b0b0b" />
            <circle cx={j.x} cy={jy} r="20" fill="transparent" data-node={`${id}:${j.id}`}
              className={`port ${jackClass?.(j.id) ?? ''}`} />
          </g>
        );
      })}
      {/* label above the meter: which quantity it measures in this experiment */}
      {layer !== 'body' && title && (
        <text x={METER_W / 2} y="-8" textAnchor="middle" fontSize="18" fontWeight="bold" fill="#203040" fontFamily="Arial">{title}</text>
      )}
      {highlight && <rect x="-4" y="-4" width={METER_W + 8} height={METER_H + 8} rx="50" fill="none" stroke="#f9a825" strokeWidth="4" />}
    </g>
  );
}
