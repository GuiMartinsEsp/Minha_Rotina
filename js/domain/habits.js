// Regras dos hábitos. type: "build" (construir) ou "quit" (abandonar); log: { "AAAA-MM-DD": quantidade }.
import { addDays, mondayOf, parseYmd, today, toYmd } from './dates.js';

export const SUGGESTIONS = [
  { name: 'Beber 2 L de água', icon: 'coffee', color: '#2e7d5b' },
  { name: 'Ler 20 minutos', icon: 'book', color: '#557234' },
  { name: 'Escrever 1 h da dissertação', icon: 'study', color: '#3f5623' },
  { name: 'Caminhar 30 minutos', icon: 'walk', color: '#4ea56b' },
  { name: 'Dormir antes das 23h', icon: 'moon', color: '#7f9c74' },
  { name: 'Alongar 10 minutos', icon: 'run', color: '#8fa83a' },
];
const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];

export const createHabit = fields => ({
  id: crypto.randomUUID(), name: '', type: 'build', freq: 'days', times: 1, icon: 'star', color: '#557234',
  days: [...EVERY_DAY], goal: null, unit: '', log: {}, start: today(), createdAt: Date.now(), ...fields,
});

export const isQuit = h => h.type === 'quit';
export const isWeekly = h => !isQuit(h) && h.freq === 'week';
export const habitDays = h => (h.days?.length ? h.days : EVERY_DAY);
export const startOf = h => h.start || (h.createdAt ? toYmd(new Date(h.createdAt)) : today());
export const amountOn = (h, day) => { const v = h.log?.[day]; return v === true ? 1 : +v || 0; };
const isDueOn = (h, day) => habitDays(h).includes(parseYmd(day).getDay());

export const weekCount = (h, monday) => {
  let count = 0;
  for (let i = 0; i < 7; i++) if (amountOn(h, addDays(monday, i)) > 0) count++;
  return count;
};

const cleanStreak = (h, ref) => {
  let n = 0;
  for (let d = ref; d >= startOf(h) && !amountOn(h, d); d = addDays(d, -1)) n++;
  return n;
};
const weeklyStreak = (h, ref) => {
  const target = h.times || 1;
  const first = mondayOf(startOf(h));
  let monday = mondayOf(ref);
  if (weekCount(h, monday) < target) monday = addDays(monday, -7);
  let n = 0;
  for (; monday >= first && weekCount(h, monday) >= target; monday = addDays(monday, -7)) n++;
  return n;
};
const dailyStreak = (h, ref) => {
  let n = 0;
  for (let d = amountOn(h, ref) ? ref : addDays(ref, -1); d >= startOf(h); d = addDays(d, -1)) {
    if (!isDueOn(h, d)) continue;
    if (!amountOn(h, d)) break;
    n++;
  }
  return n;
};
/** Dias limpos (abandonar), semanas (vezes por semana) ou dias seguidos (construir). */
export const streakOf = (h, ref = today()) => {
  if (isQuit(h)) return cleanStreak(h, ref);
  return isWeekly(h) ? weeklyStreak(h, ref) : dailyStreak(h, ref);
};

export const cleanRecord = (h, ref = today()) => {
  let best = 0, current = 0;
  for (let d = startOf(h); d <= ref; d = addDays(d, 1)) {
    current = amountOn(h, d) ? 0 : current + 1;
    best = Math.max(best, current);
  }
  return best;
};

export const monthRate = (h, ref = today()) => {
  let total = 0, ok = 0;
  for (let k = 0; k < 30; k++) {
    const d = addDays(ref, -k);
    if (d < startOf(h)) break;
    if (!isDueOn(h, d)) continue;
    total++;
    if (amountOn(h, d)) ok++;
  }
  return total ? Math.round((ok / total) * 100) : 0;
};

const withAmount = (h, day, amount) => {
  const log = { ...(h.log || {}) };
  if (amount > 0) log[day] = amount; else delete log[day];
  return { ...h, log };
};
export const toggleDay = (h, day) => withAmount(h, day, amountOn(h, day) ? 0 : isQuit(h) ? 1 : +h.goal || 1);
export const addSlip = (h, day = today()) => withAmount(h, day, amountOn(h, day) + 1);

export const sortHabits = habits => [...habits].sort((a, b) =>
  isQuit(b) - isQuit(a) || (a.order ?? a.createdAt ?? 0) - (b.order ?? b.createdAt ?? 0));
export const dueToday = (habits, ref = today()) => habits.filter(h => !isQuit(h) && !isWeekly(h) && isDueOn(h, ref));
export const findSmokingHabit = habits => habits.find(h => isQuit(h) && (h.icon === 'nosmoke' || /fum|tabag|cigarr/i.test(h.name)));
