// PeakTech 3695 "Multitester 5 in 1" — the only meter in the lab videos.
// Local geometry of one meter drawing, plus where meters sit on the bench table.

export const METER_W = 270;
export const METER_H = 470;
export const TABLE_Y = 845; // top of the bench table (below the board)

// Jacks along the bottom, left to right as on the real meter. As on the PeakTech 3695 they sit on a
// shallow arc: the outer two (10A, VΩHz) a little higher than the inner two (µA/mA, COM).
export const METER_JACKS = [
  { id: '10A', label: '10A', x: 48, y: 420 },
  { id: 'mA', label: 'TEMP\nµA/mA', x: 106, y: 434 },
  { id: 'COM', label: 'COM', x: 164, y: 434 },
  { id: 'V', label: 'VΩHz', x: 222, y: 420 },
];
export const JACK_Y = 434;

// Rotary dial positions (angle in degrees, 0 = pointing right, clockwise).
export const DIAL = { cx: 135, cy: 318, r: 56 };
export const DIAL_POSITIONS = [
  { id: 'OHM', label: '⊣⊢ ▷| Ω', angle: -152 },
  { id: 'V', label: 'V', angle: -116 },
  { id: 'OFF', label: 'OFF', angle: -88 },
  { id: 'HZ', label: 'Hz Duty', angle: -44 },
  { id: 'TEMP', label: 'TEMP', angle: -18 },
  { id: 'DB', label: 'dB', angle: 0 },
  { id: 'LUX', label: 'Lux', angle: 20 },
  { id: 'X10LUX', label: 'x10Lux', angle: 40 },
  { id: 'A', label: 'A', angle: 140 },
  { id: 'MA', label: 'mA', angle: 164 },
  { id: 'UA', label: 'µA', angle: 188 },
];

export const METERS_CX = 1130;

export function meterOrigin(index, count) {
  const gap = 40;
  const total = count * METER_W + (count - 1) * gap;
  // meters stand on the table to the right of the components tray
  const x0 = METERS_CX - total / 2;
  return { x: x0 + index * (METER_W + gap), y: TABLE_Y + 25 };
}

export function jackPos(index, count, jackId) {
  const o = meterOrigin(index, count);
  const j = METER_JACKS.find((x) => x.id === jackId);
  return { x: o.x + j.x, y: o.y + (j.y ?? JACK_Y) };
}
