// Electrical parameters of everything on the bench, used by the circuit engine (engine.js).
// Every number says where it comes from. "fit" means it was fitted to the user's solved-lab
// readings (see scripts/compare.mjs); "assumed" means no source gave it, so a typical value is used.

export const PARAMS = {
  // ---- PeakTech 3695 multimeter ----
  meter: {
    vIn: 10e6, // Ω, voltmeter input resistance (the user's spec: 10 MΩ)
    // mA range shunt + fuse + test leads. fit: Exp 3 voltage-error circuit (4.23 V / 175.6 mA − 22.2 Ω = 1.9 Ω)
    // and Exp 9 (load rows: 1.1–1.4 Ω) → 1.5 Ω
    rmA: 1.5,
    ruA: 100, // Ω, µA range shunt — assumed (no reading on the µA range in any source)
    r10A: 0.01, // Ω, 10 A range — assumed
    fuseMA: 0.4, // A, fuse of the µA/mA jack — assumed (typical F 400 mA)
    fuse10A: 10, // A
    ohmTest: 1e-6, // A, test current of the ohmmeter (small, so the NTC/lamp are not heated)
    errMax: 0.02, // ±2 % random reading error (the user's spec)
  },

  // ---- supply panel outputs (label on the board: voltage / current limit) ----
  supply: {
    '+15V': { v: 15, limit: 0.8, rs: 0.05 },
    '-15V': { v: -15, limit: 0.8, rs: 0.05 },
    '0-25V': { limit: 0.3, rs: 0.05, max: 30 }, // voltage = the set value on the display
    '5V+': { v: 5, limit: 0.1, rs: 0.05 }, // 5VDC/0,1A; its − socket is taken as the common 0 V — assumed
    '0-20Vpp': { limit: 0.1, rs: 1 }, // function generator, set in V rms; output resistance assumed 1 Ω
    '0-2Vpp': { limit: 0.1, rs: 1, scale: 0.1 }, // the same generator divided by 10
    AC: { v: 24, f: 50, limit: 1, rs: 0.1 }, // 24V~ sockets, floating; limit assumed 1 A
  },

  switchOn: 0.2, // Ω, closed switch S. Video Exp 1 (Continued 4) @ 0:16–0:20: 0.013 V across S at 65.3 mA

  resistorPower: 2, // W, every plug-in resistor. Manual §8.2: 33 Ω limited to 8 V "max. power loss 2 W"
  potPower: 1, // W, potentiometer 1 kΩ — assumed
  potEnd: 0.02, // Ω, residual resistance at the ends of the pot. fit: Exp 8 loaded, position 0 reads 0.1 mV

  // Lamp H (15 V). Only one point is known: 65.3 mA at 14.91 V across the lamp
  // (video Exp 1 Continued 3 @ 0:15 and Continued 4 @ 0:31) → R_hot = 228 Ω.
  // Model R(V) = Rcold · (1 + √(|V| / v1)): tungsten-like, R grows with the voltage.
  // Rcold assumed = R_hot / 10 (typical for tungsten); v1 chosen so R(14.91 V) = 228 Ω.
  lamp: { rCold: 22.8, v1: 0.184, vRated: 15 },

  // LED (not used by any experiment yet; the Exp 1 videos show an LED module but no LED reading).
  // Piecewise model: off below vf, then vf + I·rs. Typical green LED — assumed.
  led: { vf: 2.0, rs: 15, iMax: 0.03 },

  // NTC thermistor. R(T) = R0 · exp(B · (1/T − 1/T0)); self-heating T = Ta + P / delta.
  // R0 = 5.12 kΩ at T0 = 23.7 °C: video Exp 5 @ 0:24 (ohmmeter + room thermometer).
  // B and delta fitted to the solved lab's Tab. 4.3.2.1 currents and the video's 8.51 mA at 28.9 V
  // (the table has no temperatures, so B and delta cannot be separated: B is fixed at a typical 3600 K
  // and delta fitted). The manual's "R25 ≈ 6 kΩ" is the nominal value; the lab's part measured 5.12 kΩ.
  ntc: { r0: 5120, t0: 23.7, b: 3600, delta: 0.0268, ta: 23.7, iMax: 0.15 },

  capacitor: { c: 0.47e-6 }, // F, Exp 12 part label 0.47 µF
  // Coil 100 mH (part label). Winding resistance fitted to Exp 12 series readings (U_L, U_C, U_R).
  inductor: { l: 0.1, r: 15 },

  generator: { vrms: 3, f: 1000 }, // default setting = Exp 12 (3 V rms, 1 kHz)
};

// "100Ω", "10k", "1k", "0.47µF" → number (Ω or F)
export function parseValue(s) {
  if (s == null) return NaN;
  const m = String(s).replace(',', '.').match(/([\d.]+)\s*([kMmµu]?)/);
  if (!m) return NaN;
  const mult = { k: 1e3, M: 1e6, m: 1e-3, µ: 1e-6, u: 1e-6, '': 1 }[m[2]];
  return parseFloat(m[1]) * mult;
}
