// Monta o dia: itens de dia inteiro, linha do tempo com espaços livres e o que está acontecendo agora.
import { today, nowMinutes } from './dates.js';

const MIN_GAP = 15;

export const createTask = fields => ({
  id: crypto.randomUUID(), title: '', day: null, allDay: false, start: 480, dur: 30,
  color: '#557234', icon: 'check', area: 'pessoal', done: false, notes: '', subs: [],
  createdAt: Date.now(), ...fields,
});

/** Próximo horário redondo para uma tarefa nova. */
export const suggestedStart = (now = nowMinutes()) => Math.min(1380, Math.ceil(now / 15) * 15 + 15);

export const endOf = task => task.start + task.dur;
/** "Nosso dia" aparece como coração na faixa da semana. */
export const isOurDay = task => /nosso dia/i.test(task.title);
export const overdueTasks = (tasks, ref = today()) => tasks.filter(t => t.day && t.day < ref && !t.done);
export const inboxTasks = tasks => tasks.filter(t => !t.day)
  .sort((a, b) => a.done - b.done || (b.createdAt || 0) - (a.createdAt || 0));

const buildTimeline = (timed, anchors, now) => {
  const items = [];
  let cursor = anchors.wake;
  let nowPlaced = now == null;

  const placeNow = () => { items.push({ kind: 'now', time: now }); nowPlaced = true; };
  const addGap = until => {
    if (!nowPlaced && now < cursor) placeNow();
    if (!nowPlaced && now < until) {
      placeNow();
      const from = Math.max(cursor, Math.ceil(now / 5) * 5);
      if (until - from >= MIN_GAP) items.push({ kind: 'gap', time: from, length: until - from });
      return;
    }
    if (until - cursor < MIN_GAP) return;
    items.push({ kind: 'gap', time: cursor, length: until - cursor, past: now != null && until <= now });
  };

  for (const task of timed) {
    addGap(task.start);
    const live = now != null && now >= task.start && now < endOf(task);
    if (live) nowPlaced = true; // a própria tarefa em destaque já marca o agora
    items.push({ kind: 'task', time: task.start, task, live });
    cursor = Math.max(cursor, endOf(task));
  }
  addGap(anchors.sleep);
  if (!nowPlaced) placeNow();
  return items;
};

export const planDay = ({ tasks, day, anchors, now = null }) => {
  const list = tasks.filter(t => t.day === day);
  const timed = list.filter(t => !t.allDay).sort((a, b) => a.start - b.start);

  let busy = 0;
  let cursor = anchors.wake;
  for (const t of timed) {
    const from = Math.max(t.start, cursor);
    busy += Math.max(from, endOf(t)) - from;
    cursor = Math.max(cursor, endOf(t));
  }
  const open = timed.filter(t => !t.done);
  return {
    total: list.length,
    done: list.filter(t => t.done).length,
    allDay: list.filter(t => t.allDay),
    timed,
    busy,
    free: Math.max(0, anchors.sleep - anchors.wake - busy),
    current: now == null ? null : open.filter(t => now >= t.start && now < endOf(t)).at(-1) || null,
    next: now == null ? null : open.find(t => t.start > now) || null,
    timeline: buildTimeline(timed, anchors, now),
  };
};
