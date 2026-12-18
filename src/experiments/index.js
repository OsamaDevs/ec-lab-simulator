// The 12 experiments of CE2511 (titles from the manual's list of lab experiments, p. 6).
// Each built experiment lives in its own file (exp01.jsx, exp02.jsx, ...).
import exp01 from './exp01.jsx';
import exp02 from './exp02.jsx';
import exp03 from './exp03.jsx';
import exp04 from './exp04.jsx';
import exp05 from './exp05.jsx';
import exp06 from './exp06.jsx';
import exp07 from './exp07.jsx';
import exp08 from './exp08.jsx';
import exp09 from './exp09.jsx';
import exp10 from './exp10.jsx';
import exp11 from './exp11.jsx';
import exp12 from './exp12.jsx';

export const EXPERIMENTS = [
  { id: 1, title: { ar: 'الدائرة الكهربائية (Q, E, I, V, R)', en: 'Electrical Circuit (Q, E, I, V, R)' }, data: exp01 },
  { id: 2, title: { ar: 'قانون أوم والمقاومات وأكواد الألوان', en: "Ohm's Law, Resistor & Colour Codes" }, data: exp02 },
  { id: 3, title: { ar: 'دائرة خطأ الجهد ودائرة خطأ التيار', en: 'Voltage Error Circuit & Current Error Circuit' }, data: exp03 },
  { id: 4, title: { ar: 'المقاومات الكهربائية — المقاومات الخطية', en: 'Electrical Resistors — Linear Resistors' }, data: exp04 },
  { id: 5, title: { ar: 'المقاومات الكهربائية — NTC (Thermistor)', en: 'Electrical Resistors — NTC (Thermistor)' }, data: exp05 },
  { id: 6, title: { ar: 'الدوائر الشبكية: توصيل المقاومات على التوالي والتوازي', en: 'Network Circuits: Series & Parallel Circuiting of Resistors' }, data: exp06 },
  { id: 7, title: { ar: 'التوصيل المختلط توالي وتوازي', en: 'Mixed Series & Parallel Circuiting' }, data: exp07 },
  { id: 8, title: { ar: 'مقسّم الجهد بدون حمل ومع حمل', en: 'Unloaded & Loaded Voltage Divider' }, data: exp08 },
  { id: 9, title: { ar: 'مصدر الجهد المكافئ', en: 'Equivalent Voltage Source' }, data: exp09 },
  { id: 10, title: { ar: 'القدرة الكهربائية (P) والشغل (W)', en: 'Electrical Power (P) and Work (W)' }, data: exp10 },
  { id: 11, title: { ar: 'كفاءة القدرة الكهربائية', en: 'Efficiency of Electrical Power' }, data: exp11 },
  { id: 12, title: { ar: 'دوائر الرنين (RLC)', en: 'Resonance Circuits (RLC Circuits)' }, data: exp12 },
];
