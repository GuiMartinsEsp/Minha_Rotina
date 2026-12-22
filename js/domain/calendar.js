// Feriados nacionais (calculados para qualquer ano) e aniversários.
import { addDays, today } from './dates.js';
import { fold } from './text.js';

const FIXED_HOLIDAYS = {
  '01-01': 'Confraternização Universal', '04-21': 'Tiradentes', '05-01': 'Dia do Trabalho',
  '09-07': 'Independência do Brasil', '10-12': 'Nossa Senhora Aparecida', '11-02': 'Finados',
  '11-15': 'Proclamação da República', '11-20': 'Dia da Consciência Negra', '12-25': 'Natal',
};
const pad = n => String(n).padStart(2, '0');

/** Domingo de Páscoa pelo algoritmo de Meeus. */
export const easterOf = y => {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return `${y}-${pad(Math.floor(n / 31))}-${pad((n % 31) + 1)}`;
};

const holidaysByYear = new Map();
const holidaysOf = year => {
  if (holidaysByYear.has(year)) return holidaysByYear.get(year);
  const easter = easterOf(year);
  const list = {};
  for (const [md, name] of Object.entries(FIXED_HOLIDAYS)) list[`${year}-${md}`] = { name };
  list[addDays(easter, -48)] = { name: 'Carnaval', optional: true };
  list[addDays(easter, -47)] = { name: 'Carnaval', optional: true };
  list[addDays(easter, -2)] = { name: 'Sexta-feira Santa' };
  list[addDays(easter, 60)] = { name: 'Corpus Christi', optional: true };
  holidaysByYear.set(year, list);
  return list;
};
export const holidayOn = day => holidaysOf(+day.slice(0, 4))[day] || null;

const isLeap = y => y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
const dateInYear = (md, y) => `${y}-${md === '02-29' && !isLeap(y) ? '02-28' : md}`;

export const birthdaysOn = (bdays, day) => bdays
  .filter(b => dateInYear(b.md, +day.slice(0, 4)) === day)
  .sort((a, b) => a.name.localeCompare(b.name));
export const nextBirthday = (b, ref = today()) => {
  const year = +ref.slice(0, 4);
  const thisYear = dateInYear(b.md, year);
  return thisYear >= ref ? thisYear : dateInYear(b.md, year + 1);
};
export const ageOn = (b, day) => (b.year ? +day.slice(0, 4) - b.year : 0);
export const birthdayTitle = b => (b.self ? 'Seu aniversário' : `Aniversário de ${b.name}`);
export const matchesBirthday = (b, query) => fold(b.name).includes(query) || (query.length >= 4 && 'aniversario'.startsWith(query));
