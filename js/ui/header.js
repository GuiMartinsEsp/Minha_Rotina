import { addDays, formatDate, inlineDate, longDate, relativeDetail, relativeName, today, weekOf, WEEKDAYS, parseYmd } from '../domain/dates.js';
import { inboxTasks } from '../domain/day-plan.js';
import { currentWeek, isPlanSaved } from './food-state.js';
import { data } from '../store.js';
import { $, onAction } from './dom.js';
import { onSwipe } from './gestures.js';
import { goToDay, view } from './view-state.js';

const headings = {
  rotina: () => [relativeName(view.day), relativeDetail(view.day)],
  habitos: () => ['Hábitos', longDate(today())],
  compras: () => {
    const total = data.shop.length;
    const inCart = data.shop.filter(x => x.done).length;
    return ['Compras', total ? `${total - inCart} para comprar${inCart ? `, ${inCart} no carrinho` : ''}` : 'Lista vazia'];
  },
  comida: () => ['Comida', `${isPlanSaved() ? 'Cardápio' : 'Sugestão'} de ${inlineDate(currentWeek())} a ${inlineDate(addDays(currentWeek(), 6))}`],
};

const dayButton = day => {
  const pending = data.tasks.some(t => t.day === day && !t.done);
  const selected = day === view.day;
  const label = longDate(day) + (pending ? ', com pendências' : '');
  return `<button type="button" class="d${selected ? ' sel' : ''}${day === today() ? ' tod' : ''}${pending ? ' has' : ''}" data-day="${day}" aria-label="${label}"${selected ? ' aria-current="date"' : ''}>
    <span>${WEEKDAYS[parseYmd(day).getDay()]}</span><b>${parseYmd(day).getDate()}</b><i></i></button>`;
};

export const renderHeader = () => {
  const isRoutine = view.tab === 'rotina';
  const [title, subtitle] = headings[view.tab]();
  $('title').textContent = title;
  $('subtitle').textContent = subtitle;
  for (const id of ['weekBar', 'btnSearch', 'btnInbox']) $(id).hidden = !isRoutine;
  $('btnToday').hidden = !isRoutine || view.day === today();
  if (!isRoutine) return;
  $('days').innerHTML = weekOf(view.day).map(dayButton).join('');
  $('weekBar').setAttribute('aria-label', `Semana de ${formatDate(weekOf(view.day)[0], { day: 'numeric', month: 'long' })}`);
  const waiting = inboxTasks(data.tasks).filter(t => !t.done).length;
  $('inboxN').hidden = !waiting;
  $('inboxN').textContent = waiting;
};

export const setUpHeader = () => {
  const moveWeek = n => goToDay(addDays(view.day, 7 * n));
  onAction($('days'), { day: day => goToDay(day) });
  $('prevW').onclick = () => moveWeek(-1);
  $('nextW').onclick = () => moveWeek(1);
  $('btnToday').onclick = () => goToDay(today());
  onSwipe($('weekBar'), moveWeek);
};
