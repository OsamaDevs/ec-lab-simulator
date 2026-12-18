import { useEffect, useRef } from 'react';
import {
  GRID, BOARD, RAIL_Y, RAIL_TAP_COLS, OUT_X, OUTPUTS, AC_SOCKETS,
  socketPos, outputPos, bridgePos, allBridgeSlots, sock, outNode,
} from './boardLayout.js';

const BLUE = '#24539e';
const FREQS = [50, 100, 200, 300, 500, 700, 1000, 1500, 2000, 3000, 5000, 7000, 10000];
const LINE = '#f4f6fa';
const F = 'Arial, Helvetica, sans-serif';

function Knob({ x, y, r = 17, label, ticks = 11, angle = -40 }) {
  const rad = (angle * Math.PI) / 180;
  return (
    <g>
      {Array.from({ length: ticks }, (_, i) => {
        const a = ((-225 + (270 / (ticks - 1)) * i) * Math.PI) / 180;
        return <line key={i} x1={x + Math.cos(a) * (r + 3)} y1={y + Math.sin(a) * (r + 3)}
          x2={x + Math.cos(a) * (r + 8)} y2={y + Math.sin(a) * (r + 8)} stroke={LINE} strokeWidth="2" />;
      })}
      <circle cx={x} cy={y} r={r} fill="#15181c" />
      <circle cx={x - 4} cy={y + 3} r={r * 0.62} fill="#e7dcc3" />
      <line x1={x} y1={y} x2={x + Math.cos(rad) * r} y2={y + Math.sin(rad) * r} stroke="#15181c" strokeWidth="3" />
      {label && <text x={x} y={y + r + 22} fontSize="10" textAnchor="middle" fill={LINE} fontFamily={F}>{label}</text>}
    </g>
  );
}

// − / + of the DC 0...30V supply: one step per press, repeating while held (mouse or touch)
function DcButton({ sym, cx, d, onStep, y = 274, size = 34 }) {
  const timer = useRef(null);
  const stop = () => { clearTimeout(timer.current); clearInterval(timer.current); timer.current = null; };
  useEffect(() => stop, []);
  const start = (e) => {
    e.stopPropagation();
    onStep?.(d);
    stop();
    timer.current = setTimeout(() => { timer.current = setInterval(() => onStep?.(d), 110); }, 450);
  };
  return (
    <g className="clickable dc-btn" data-dc={d} onPointerDown={start} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}>
      <rect x={cx - size / 2} y={y} width={size} height={size} rx="6" fill="#e9edf2" stroke="#9aa6b2" />
      <text x={cx} y={y + size * 0.7} fontSize={size * 0.7} fontWeight="bold" textAnchor="middle" fill="#1a3f7a" fontFamily={F}>{sym}</text>
    </g>
  );
}

function Socket({ x, y, node, cls }) {
  return (
    <g>
      <circle cx={x} cy={y} r="12" fill="#b88b55" />
      <circle cx={x} cy={y} r="9.5" fill="#2a2420" />
      <circle cx={x} cy={y} r="5" fill="#070707" />
      <circle cx={x} cy={y} r="16" fill="transparent" data-node={node} className={`port ${cls ?? ''}`} />
    </g>
  );
}

function Box({ x, y, w, h, children }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill="none" stroke={LINE} strokeWidth="2.5" />
      {children}
    </g>
  );
}

const T = (p) => <text fill={LINE} fontFamily={F} fontSize="11" {...p} />;

export default function Board({ gen, onGen, bridges, blocked, mains, dcSet = 0, dcFine = false, onDcFine, onDcStep, onToggleMains, onToggleBridge, bridgeClass, portClass, occupied }) {
  const slots = allBridgeSlots();
  return (
    <g className="board">
      {/* aluminium frame + blue foil */}
      <rect x={BOARD.x - 14} y={BOARD.y - 14} width={BOARD.w + 28} height={BOARD.h + 28} rx="6" fill="#c9ced3" />
      <rect x={BOARD.x} y={BOARD.y} width={BOARD.w} height={BOARD.h} fill={BLUE} />

      {/* ---------- left supply panel ---------- */}
      {/* mains inlet + rocker */}
      <T x="44" y="44" fontSize="9">100...240V~ 50/60Hz</T>
      <rect x="54" y="52" width="40" height="22" rx="4" fill="#1b1b1b" />
      <g className="clickable mains" onClick={onToggleMains} data-mains={mains ? 'on' : 'off'}>
        {mains && <rect x="52" y="78" width="44" height="60" rx="8" fill="#3ddc5a" opacity="0.35" />}
        <rect x="60" y="86" width="28" height="44" rx="4" fill="#111" />
        {/* rocker: lit green "I" when on, dark grey "0" when off */}
        <rect x="64" y={mains ? 90 : 108} width="20" height="18" rx="2" fill={mains ? '#3ddc5a' : '#4a4f55'} />
        <text x="74" y={mains ? 104 : 122} fontSize="12" fontWeight="bold" textAnchor="middle"
          fill={mains ? '#0b3d17' : '#c9ced3'} fontFamily="Arial">{mains ? 'I' : '0'}</text>
        <T x="74" y="146" fontSize="10" textAnchor="middle" fontWeight="bold">MAINS</T>
        <rect x="104" y="96" width="38" height="22" rx="4" fill={mains ? '#1e8e3e' : '#c62828'} />
        <text x="123" y="111" fontSize="11" fontWeight="bold" textAnchor="middle" fill="#fff" fontFamily="Arial">
          {mains ? 'ON' : 'OFF'}
        </text>
      </g>

      {/* AC supply */}
      <Box x={320} y={48} w={70} h={76}>
        <T x="355" y="68" textAnchor="middle" fontSize="12">24V~</T>
        <circle cx="355" cy="80" r="3.5" fill={mains ? '#7CFC00' : '#24539e'} stroke={LINE} />
        <T x="355" y="100" textAnchor="middle" fontSize="10">AC</T>
        <T x="355" y="113" textAnchor="middle" fontSize="10">SUPPLY</T>
      </Box>
      {/* DC supply */}
      <Box x={400} y={48} w={108} h={150}>
        <T x="438" y="96" fontSize="11">DC</T>
        <T x="438" y="110" fontSize="11">SUPPLY</T>
        <T x="502" y="88" textAnchor="end">+15V</T>
        <T x="502" y="132" textAnchor="end">0V</T>
        <T x="502" y="182" textAnchor="end">-15V</T>
      </Box>
      <line x1="508" y1={RAIL_Y} x2={OUT_X} y2={RAIL_Y} stroke={LINE} strokeWidth="2.5" />
      <line x1="508" y1={128} x2={OUT_X} y2={128} stroke={LINE} strokeWidth="2.5" />
      <line x1="508" y1={178} x2={OUT_X} y2={178} stroke={LINE} strokeWidth="2.5" />

      {/* DC 0...25V */}
      <Box x={412} y={222} w={176} h={100}>
        {/* knob position follows the set voltage (0 V = far left, 30 V = far right; the solved lab used up to 28 V) */}
        <Knob x={452} y={266} label="DC 0...25V" angle={-225 + (270 * dcSet) / 30} />
        <g className="dc-set">
          {/* tap the display: − / + switch between 1 V and 0.1 V steps */}
          <g className="clickable" data-dc-fine onPointerDown={(e) => { e.stopPropagation(); onDcFine?.(); }}>
            <rect x="492" y="236" width="86" height="30" rx="4" fill="#10161c" stroke={dcFine ? '#7CFC9A' : '#5c6670'} />
          </g>
          <text x="572" y="258" fontSize="18" textAnchor="end" pointerEvents="none" fill={mains ? '#7CFC9A' : '#4a5a50'} fontFamily="Consolas, monospace">
            {dcSet.toFixed(1)} V
          </text>
          <text x="535" y="318" fontSize="10" textAnchor="middle" fill="#dfe8f2" fontFamily={F} pointerEvents="none">
            {dcFine ? '± 0.1 V' : '± 1 V'}
          </text>
                    {[['−', 510, -1], ['+', 560, 1]].map(([sym, cx, d]) => (
            <DcButton key={sym} sym={sym} cx={cx} d={d} onStep={onDcStep} />
          ))}
        </g>
      </Box>
      <polyline points={`588,278 640,278 640,278 ${OUT_X},278`} fill="none" stroke={LINE} strokeWidth="2.5" />

      {/* DDS programmable waveform generator */}
      <Box x={44} y={168} w={356} h={330}>
        <Knob x={120} y={222} label="f COARSE" angle={-120} />
        <T x="62" y="210" fontSize="9">x1</T><T x="150" y="200" fontSize="9">x10 x100</T>
        <T x="160" y="230" fontSize="9">x1000</T><T x="150" y="252" fontSize="9">x10000</T>
        <T x="56" y="270" fontSize="9">1kHz/50Hz FIXED</T>
        <Knob x={120} y={330} label="f/Hz" angle={-30} />
        <Knob x={100} y={430} label="WAVEFORM" angle={200} />
        <Knob x={210} y={430} r={13} label="ZERO DRIFT" ticks={3} angle={-90} />
        <Knob x={315} y={420} label="≈0...20(2)Vpp max." angle={-225 + (270 * (gen?.vrms ?? 0)) / 7.07} />
        {gen && (
          <g className="gen-set">
            {/* generator setting: sine, amplitude in V rms (0…7.07 V rms = 0…20 Vpp) and frequency */}
            <rect x="212" y="186" width="174" height="60" rx="4" fill="#10161c" stroke="#5c6670" />
            <text x="378" y="208" fontSize="15" textAnchor="end" pointerEvents="none" fill={mains ? '#7CFC9A' : '#4a5a50'} fontFamily="Consolas, monospace">
              {gen.vrms.toFixed(2)} V rms ∿
            </text>
            <text x="378" y="236" fontSize="15" textAnchor="end" pointerEvents="none" fill={mains ? '#7CFC9A' : '#4a5a50'} fontFamily="Consolas, monospace">
              {gen.f >= 1000 ? `${(gen.f / 1000).toFixed(gen.f % 1000 ? 1 : 0)} kHz` : `${gen.f} Hz`}
            </text>
            <DcButton sym="−" cx={228} y={254} size={28} d={-1} onStep={() => onGen?.((g) => ({ ...g, vrms: Math.max(0, Math.round((g.vrms - 0.1) * 100) / 100) }))} />
            <DcButton sym="+" cx={262} y={254} size={28} d={1} onStep={() => onGen?.((g) => ({ ...g, vrms: Math.min(7.07, Math.round((g.vrms + 0.1) * 100) / 100) }))} />
            <T x="245" y="298" fontSize="9" textAnchor="middle">V rms</T>
            <DcButton sym="−" cx={318} y={254} size={28} d={-1} onStep={() => onGen?.((g) => ({ ...g, f: FREQS[Math.max(0, FREQS.indexOf(g.f) - 1)] ?? 1000 }))} />
            <DcButton sym="+" cx={352} y={254} size={28} d={1} onStep={() => onGen?.((g) => ({ ...g, f: FREQS[Math.min(FREQS.length - 1, FREQS.indexOf(g.f) + 1)] ?? 1000 }))} />
            <T x="335" y="298" fontSize="9" textAnchor="middle">f</T>
          </g>
        )}
        <T x="72" y="395" fontSize="14">∿ ⊓ ⋀</T>
        <rect x="236" y="472" width="164" height="26" fill={BLUE} stroke={LINE} strokeWidth="2" />
        <T x="318" y="483" fontSize="8.5" textAnchor="middle">DDS PROGRAMMABLE</T>
        <T x="318" y="494" fontSize="8.5" textAnchor="middle">WAVEFORM GENERATOR</T>
      </Box>
      <polyline points={`400,378 ${OUT_X},378`} fill="none" stroke={LINE} strokeWidth="2.5" />
      <polyline points={`400,428 ${OUT_X},428`} fill="none" stroke={LINE} strokeWidth="2.5" />

      {/* 5 VDC */}
      <Box x={600} y={452} w={74} h={96}>
        <T x="612" y="496" fontSize="10">5VDC</T>
        <T x="614" y="510" fontSize="10">0,1A</T>
        <T x="664" y="482" fontSize="12">+</T>
        <T x="664" y="534" fontSize="12">−</T>
      </Box>
      <line x1="674" y1="478" x2={OUT_X} y2="478" stroke={LINE} strokeWidth="2.5" />
      <line x1="674" y1="528" x2={OUT_X} y2="528" stroke={LINE} strokeWidth="2.5" />

      {/* 3-phase */}
      <Box x={410} y={560} w={180} h={178}>
        <T x="422" y="580" fontSize="10">G</T><T x="420" y="594" fontSize="10">(3~)</T>
        <T x="510" y="582" fontSize="11">7/12Veff</T>
        <g stroke={LINE} strokeWidth="2" fill="none">
          <path d="M500 650 l0 -40 M500 650 l-35 25 M500 650 l35 25" />
          <path d="M500 610 q6 6 0 12 q-6 6 0 12 M465 675 q8 0 10 -8 M535 675 q-8 0 -10 -8" />
        </g>
        <T x="446" y="640" fontSize="9">N(0V⊥)</T>
        <T x="506" y="610" fontSize="9">L1</T><T x="440" y="700" fontSize="9">L3</T><T x="540" y="700" fontSize="9">L2</T>
      </Box>
      {[578, 628, 678, 728].map((y) => <line key={y} x1="590" y1={y} x2={OUT_X} y2={y} stroke={LINE} strokeWidth="2.5" />)}

      {/* measuring inputs + USB */}
      <Box x={60} y={600} w={210} h={100}>
        <T x="165" y="620" textAnchor="middle" fontSize="10">MEASURING INPUTS</T>
        <T x="90" y="650" fontSize="11">⊣V₁⊢</T><T x="180" y="650" fontSize="11">⊣A₁⊢</T>
        <T x="90" y="680" fontSize="11">⊣V₂⊢</T><T x="180" y="680" fontSize="11">⊣A₂⊢</T>
      </Box>
      <rect x="300" y="660" width="34" height="34" fill="#cfd4d8" stroke="#888" />
      <rect x="308" y="668" width="18" height="18" fill="#555" />
      <T x="317" y="652" fontSize="10" textAnchor="middle">USB</T>

      {/* output labels + sockets */}
      {OUTPUTS.map((o) => {
        const p = outputPos(o);
        const led = !['N'].includes(o.id);
        return (
          <g key={o.id}>
            <T x={OUT_X - 18} y={p.y - 10} fontSize="10" textAnchor="end">{o.label}</T>
            {led && <circle cx={OUT_X - 24} cy={p.y + 1} r="3.5" fill={mains ? '#7CFC00' : '#1e3f78'} />}
            <Socket x={p.x} y={p.y} node={outNode(o.id)} cls={portClass(outNode(o.id))} />
          </g>
        );
      })}
      {AC_SOCKETS.map((a) => (
        <Socket key={a.id} x={a.x} y={a.y} node={outNode(a.id)} cls={portClass(outNode(a.id))} />
      ))}

      {/* output lines into grid rows */}
      {OUTPUTS.filter((o) => !o.rail).map((o) => {
        const y = GRID.y0 + o.row * GRID.dy;
        return <line key={o.id} x1={OUT_X + 12} y1={y} x2={GRID.x0 - 12} y2={y} stroke={LINE} strokeWidth="2.5" />;
      })}

      {/* +15V rail along the top of the grid */}
      <line x1={OUT_X + 12} y1={RAIL_Y} x2={GRID.x0 + (GRID.cols - 1) * GRID.dx + 30} y2={RAIL_Y} stroke={LINE} strokeWidth="3" />
      {RAIL_TAP_COLS.map((c) => {
        const p = socketPos(0, c);
        return <line key={c} x1={p.x} y1={RAIL_Y} x2={p.x} y2={RAIL_Y + 10} stroke={LINE} strokeWidth="3" />;
      })}

      {/* grid sockets */}
      {Array.from({ length: GRID.rows }, (_, r) =>
        Array.from({ length: GRID.cols }, (_, c) => {
          const p = socketPos(r, c);
          const n = sock(r, c);
          if (occupied.has(n)) return null;
          return <Socket key={n} x={p.x} y={p.y} node={n} cls={portClass(n)} />;
        }),
      )}

      {/* 2 mm bridge holes + bridge plugs */}
      {slots.map((id) => {
        if (blocked.has(id)) return null;
        const p = bridgePos(id);
        const has = bridges.has(id);
        const h = p.dir === 'h';
        return (
          <g key={id} data-slot={id} className={`slot clickable ${bridgeClass(id)}`} onClick={() => onToggleBridge(id)}>
            <rect x={p.x - (h ? 13 : 9)} y={p.y - (h ? 9 : 13)} width={h ? 26 : 18} height={h ? 18 : 26} fill="transparent" />
            {!has && (
              <>
                <circle cx={p.x - (h ? 6 : 0)} cy={p.y - (h ? 0 : 6)} r="2.4" fill="#0d1a2e" />
                <circle cx={p.x + (h ? 6 : 0)} cy={p.y + (h ? 0 : 6)} r="2.4" fill="#0d1a2e" />
              </>
            )}
            {has && (
              <rect className="bridge" x={p.x - (h ? 15 : 7)} y={p.y - (h ? 7 : 15)} width={h ? 30 : 14} height={h ? 14 : 30}
                rx="2.5" fill="#f5f5f0" stroke="#b9b9b0" strokeWidth="1.2" />
            )}
          </g>
        );
      })}

      <T x={1210} y={792} fontSize="12" textAnchor="middle" fontWeight="bold">PC ELECTRONIC BOARD</T>
      <T x={1690} y={792} fontSize="10" textAnchor="end">1017/USB</T>
    </g>
  );
}
