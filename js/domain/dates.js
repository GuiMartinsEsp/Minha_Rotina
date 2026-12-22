// Datas são sempre texto "AAAA-MM-DD" no fuso do aparelho; horários são minutos desde a meia-noite.
export const WEEKDAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

const pad = n => String(n).padStart(2, '0');

export const toYmd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseYmd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const today = () => toYmd(new Date());
export const addDays = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate() + n); return toYmd(d); };
export const mondayOf = s => addDays(s, -((parseYmd(s).getDay() + 6) % 7));
export const weekOf = s => { const monday = mondayOf(s); return Array.from({ length: 7 }, (_, i) => addDays(monday, i)); };

export const nowMinutes = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
export const toClock = m => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;
export const fromClock = v => { const [h, m] = (v || '0:0').split(':').map(Number); return h * 60 + (m || 0); };

export const formatDate = (s, options) => parseYmd(s).toLocaleDateString('pt-BR', options);
const capitalize = s => s.replace(/^./, c => c.toUpperCase());
const noDots = s => s.replace(/\./g, '');

/** "Hoje", "Amanhã", "Ontem" ou o dia da semana ("Quinta"). */
export const relativeName = (s, ref = today()) => {
  if (s === ref) return 'Hoje';
  if (s === addDays(ref, 1)) return 'Amanhã';
  if (s === addDays(ref, -1)) return 'Ontem';
  return capitalize(formatDate(s, { weekday: 'long' }).replace('-feira', ''));
};
/** "Sex., 18 de dez" */
export const shortDate = s => `${capitalize(WEEKDAYS[parseYmd(s).getDay()])}., ${parseYmd(s).getDate()} de ${noDots(formatDate(s, { month: 'short' }))}`;
/** Complemento de relativeName, sem repetir o dia da semana: "Ter., 22 de dez" sob "Hoje", "25 de dezembro" sob "Sexta". */
export const relativeDetail = (s, ref = today()) =>
  (Math.abs(parseYmd(s) - parseYmd(ref)) < 1.5 * 86400000 ? shortDate(s) : formatDate(s, { day: 'numeric', month: 'long' }));
export const longDate = s => formatDate(s, { weekday: 'long', day: 'numeric', month: 'long' });
/** "hoje", "amanhã" ou "12 de jan", para usar no meio de uma frase. */
export const inlineDate = (s, ref = today()) => {
  if (s === ref) return 'hoje';
  if (s === addDays(ref, 1)) return 'amanhã';
  return noDots(formatDate(s, { day: 'numeric', month: 'short' }));
};
