// Text of the circuit engine's warnings (engine.js → {key, data}), Arabic and English.
const n = (x, d = 2) => Number(x).toFixed(d);
const OUT = { '+15V': '+15V/0,8A', '-15V': '-15V/0,8A', '0-25V': '0...25V/0,3A', '5V+': '5VDC/0,1A', '0-20Vpp': '0...20Vpp/0,1A', '0-2Vpp': '0...2Vpp/0,1A', AC: '24V~' };

export function warningText({ key, data }, lang) {
  const ar = lang === 'ar';
  const out = OUT[data.out] ?? data.out;
  switch (key) {
    case 'overload':
      return ar
        ? `⚠ حمل زيادة على مخرج ${out}: التيار وصل لحده (${n(data.limit * 1000, 0)} mA)، فالجهد نزل من ${n(data.v, 1)} V لـ ${n(data.vNow, 2)} V. قلّل الحمل أو اطفي MAINS.`
        : `⚠ Overload on the ${out} output: the current reached its limit (${n(data.limit * 1000, 0)} mA), so the voltage dropped from ${n(data.v, 1)} V to ${n(data.vNow, 2)} V. Reduce the load or switch MAINS off.`;
    case 'power':
      return ar
        ? `⚠ المقاومة ${data.id}${data.r ? ` (${data.r} Ω)` : ''} بتستهلك ${n(data.p, 2)} W، أكتر من القدرة المسموحة ${data.pmax} W. قلّل الجهد قبل ما تسخن وتتلف.`
        : `⚠ Resistor ${data.id}${data.r ? ` (${data.r} Ω)` : ''} dissipates ${n(data.p, 2)} W, more than its permissible ${data.pmax} W. Lower the voltage before it overheats.`;
    case 'ntcCurrent':
      return ar ? `⚠ التيار في الـ NTC ${n(data.i * 1000, 0)} mA، والمانيوال بيقول ما يعدّيش 150 mA.` : `⚠ The NTC current is ${n(data.i * 1000, 0)} mA; the manual says it must not exceed 150 mA.`;
    case 'lampVolt':
      return ar ? `⚠ الجهد على اللمبة ${n(data.v, 1)} V، أعلى من جهدها المقنّن 15 V.` : `⚠ The lamp has ${n(data.v, 1)} V across it, above its rated 15 V.`;
    case 'ledCurrent':
      return ar ? `⚠ تيار الـ LED ${n(data.i * 1000, 0)} mA، أعلى من المسموح.` : `⚠ The LED current is ${n(data.i * 1000, 0)} mA, above its limit.`;
    case 'fuse10A':
      return ar ? '⚠ التيار في مدخل 10A أعلى من 10 A.' : '⚠ The current in the 10A input is above 10 A.';
    case 'ohmLive':
      return ar
        ? '⚠ الأوميتر متوصّل على دائرة فيها جهد. افصل المصدر (أو اطفي MAINS) قبل قياس المقاومة.'
        : '⚠ The ohmmeter is connected to a live circuit. Disconnect the supply (or switch MAINS off) before measuring resistance.';
    case 'notSimulated':
      return ar ? `مخرج ${data.out} (تيار متردد 3 فاز) مش متمثّل في المحاكي، ومفيش جهد عليه.` : `The ${data.out} output (three-phase AC) is not simulated; it carries no voltage here.`;
    default:
      return key;
  }
}
