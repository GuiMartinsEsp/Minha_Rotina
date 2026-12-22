import { addDays, nowMinutes, toClock, fromClock, today } from '../domain/dates.js';
import { createTask, endOf, overdueTasks, planDay } from '../domain/day-plan.js';
import { formatDuration } from '../domain/duration.js';
import { plural } from '../domain/text.js';
import { ageOn, birthdaysOn, birthdayTitle, holidayOn } from '../domain/calendar.js';
import { data, find, put, putAll, setBlock } from '../store.js';
import { $, esc, onAction, progressRing } from './dom.js';
import { onSwipe } from './gestures.js';
import { icon } from './icons.js';
import { checkButton } from './pickers.js';
import { closeSheet, openSheet } from './sheet.js';
import { openTask } from './task-sheet.js';
import { toast } from './toast.js';
import { goToDay, updateView, view } from './view-state.js';

const MIN_PILL = 46;
const MAX_PILL = 170;
const PX_PER_MINUTE = 1.1;

/* ---- resumo do topo ---- */
/** [título, detalhe]: hoje mostra a tarefa da vez; nos outros dias, o balanço. */
const summaryText = plan => {
  const { current, next, done, total } = plan;
  if (!total) return ['Dia livre', view.day < today() ? 'Nada ficou marcado neste dia' : 'Toque em + para planejar'];
  if (current) return [esc(current.title), `Agora, até ${toClock(endOf(current))}`];
  if (next) return [esc(next.title), `A seguir, às ${toClock(next.start)}`];
  if (done === total) return ['Tudo feito', plural(total, 'tarefa concluída', 'tarefas concluídas')];
  return [`${done} de ${total} feitas`, plan.timed.length ? `${formatDuration(plan.busy)} marcadas, ${formatDuration(plan.free)} livres` : 'Nenhum horário marcado'];
};
const summary = plan => {
  const [title, detail] = summaryText(plan);
  return `${progressRing(plan.total ? plan.done / plan.total : 0, plan.total ? `${plan.done}/${plan.total}` : '–')}<p><strong>${title}</strong><span>${detail}</span></p>`;
};

/* ---- avisos do dia ---- */
const notice = (kind, iconName, title, detail) =>
  `<div class="notice ${kind}"><span class="pill">${icon(iconName)}</span><span>${esc(title)}${detail ? `<small>${esc(detail)}</small>` : ''}</span></div>`;
const notices = () => {
  const holiday = holidayOn(view.day);
  const birthdays = birthdaysOn(data.bdays, view.day).map(b => {
    const age = ageOn(b, view.day);
    return notice('bday', 'cake', birthdayTitle(b), age > 0 ? `${age} anos` : '');
  });
  const late = view.day === today() ? overdueTasks(data.tasks).length : 0;
  return [
    holiday && notice('holiday', 'star', holiday.name, holiday.optional ? 'Ponto facultativo' : 'Feriado nacional'),
    ...birthdays,
    late && `<div class="notice late"><span>${plural(late, 'tarefa atrasada', 'tarefas atrasadas')}</span><button type="button" data-bring-late>Trazer para hoje</button></div>`,
  ].filter(Boolean).join('');
};

/* ---- dia inteiro ---- */
const allDayRow = t => `<div class="line${t.done ? ' done' : ''}" style="--c:${esc(t.color)}"><span class="pill">${icon(t.icon)}</span>
  <button type="button" class="t" data-edit="${esc(t.id)}">${esc(t.title)}</button>${checkButton('done', t.id, `${t.done ? 'Reabrir' : 'Concluir'} ${t.title}`)}</div>`;
/** Uma barra que abre e fecha; some quando não tem nada. */
const renderAllDayGroup = (bar, count, list, items, open) => {
  $(bar).hidden = !items.length;
  $(count).textContent = `${items.length}: ${items.map(t => t.title).join(', ')}`;
  $(bar).setAttribute('aria-expanded', open);
  $(list).hidden = !open || !items.length;
  $(list).innerHTML = items.map(allDayRow).join('');
};
const renderAllDay = items => {
  renderAllDayGroup('adH', 'adN', 'allday', items.filter(t => !t.done), view.allDayOpen);
  renderAllDayGroup('adDoneH', 'adDoneN', 'alldayDone', items.filter(t => t.done), view.allDayDoneOpen);
};

/* ---- linha do tempo ---- */
const anchorRow = (time, iconName, label) => `<div class="row anchor"><div class="tm">${toClock(time)}</div>
  <div class="rail"><button type="button" class="pill" data-anchor aria-label="Mudar a hora de acordar e dormir">${icon(iconName)}</button></div><div class="body"><span class="tt">${label}</span></div></div>`;
const gapRow = item => (item.past || view.day < today()
  ? '<div class="row gap past"><div class="tm"></div><div class="rail"></div></div>'
  : `<div class="row gap"><div class="tm"></div><div class="rail"></div><button type="button" data-add="${item.time}" aria-label="Encaixar tarefa às ${toClock(item.time)}">${icon('plus')}${formatDuration(item.length)} livres</button></div>`);
const nowRow = item => `<div class="row now" aria-label="Agora são ${toClock(item.time)}"><div class="tm">${toClock(item.time)}</div><div class="rail"><span class="dot"></span></div><span class="ln"></span></div>`;

const taskRow = ({ task: t, live }) => {
  const now = nowMinutes();
  // tarefa feita encolhe, para o que falta caber na tela
  const height = t.done ? MIN_PILL : Math.min(MAX_PILL, Math.max(MIN_PILL, t.dur * PX_PER_MINUTE));
  const showsLive = live && !t.done;
  const meta = showsLive ? `<b>Agora</b>, faltam ${formatDuration(endOf(t) - now)}` : `${formatDuration(t.dur)}, até ${toClock(endOf(t))}`;
  const subs = t.subs?.length ? `<span class="sb">${t.subs.filter(s => s.done).length} de ${t.subs.length} subtarefas</span>` : '';
  const elapsed = showsLive ? `<span class="pg" style="height:${(((now - t.start) / t.dur) * 100).toFixed(0)}%"></span>` : '';
  return `<div class="row task${t.done ? ' done' : ''}${showsLive ? ' live' : ''}" style="--c:${esc(t.color)}"><div class="tm">${toClock(t.start)}</div>
    <div class="rail"><span class="pill" style="height:${height}px">${elapsed}${icon(t.icon)}</span></div>
    <button type="button" class="body" data-edit="${esc(t.id)}"><span class="tt">${esc(t.title)}</span><small>${meta}</small>${subs}</button>${checkButton('done', t.id, `Concluir ${t.title}`)}</div>`;
};
const ROWS = {
  wake: item => anchorRow(item.time, 'sun', 'Bom dia!'),
  sleep: item => anchorRow(item.time, 'moon', 'Hora de descansar'),
  gap: gapRow, now: nowRow, task: taskRow,
};

export const renderDay = () => {
  const plan = planDay({ tasks: data.tasks, day: view.day, anchors: data.anchors, now: view.day === today() ? nowMinutes() : null });
  $('sum').innerHTML = summary(plan);
  $('notices').innerHTML = notices();
  renderAllDay(plan.allDay);
  $('timeline').innerHTML = plan.timeline.map(item => ROWS[item.kind](item)).join('');
};

/* ---- ações ---- */
export const toggleTask = id => { const t = find('tasks', id); if (t) put('tasks', { ...t, done: !t.done }); };

const bringOverdue = () => {
  const late = overdueTasks(data.tasks);
  putAll('tasks', late.map(t => ({ ...t, day: today() })));
  toast(late.length === 1 ? 'Tarefa trazida para hoje' : `${late.length} tarefas trazidas para hoje`, () => putAll('tasks', late));
};
const openAnchors = () => {
  $('aWake').value = toClock(data.anchors.wake);
  $('aSleep').value = toClock(data.anchors.sleep);
  openSheet('anch');
};
const saveAnchors = e => {
  e.preventDefault();
  const wake = fromClock($('aWake').value), sleep = fromClock($('aSleep').value);
  if (sleep <= wake) { toast('A hora de dormir precisa ser depois da de acordar'); return; }
  setBlock('anchors', { wake, sleep });
  closeSheet('anch');
};
const scrollToNow = () => document.querySelector('.row.live, .row.now')?.scrollIntoView({ behavior: 'smooth', block: 'center' });

export const setUpDayView = () => {
  $('sum').addEventListener('click', () => { if (view.day === today()) scrollToNow(); });
  onAction($('vRot'), {
    done: toggleTask,
    edit: id => openTask(find('tasks', id)),
    add: start => openTask(createTask({ day: view.day, start: +start }), { isNew: true }),
    anchor: openAnchors,
    toggleAllDay: key => updateView({ [key]: !view[key] }),
    bringLate: bringOverdue,
  });
  $('anForm').addEventListener('submit', saveAnchors);
  onSwipe($('vRot'), n => goToDay(addDays(view.day, n)));
  $('timeline').addEventListener('animationend', () => { delete document.documentElement.dataset.slide; });
};

