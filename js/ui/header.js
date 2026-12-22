import { addDays, formatDate, inlineDate, longDate, relativeDetail, relativeName, today, weekOf, WEEKDAYS, parseYmd } from '../domain/dates.js';
import { birthdaysOn, birthdayTitle } from '../domain/calendar.js';
import { inboxTasks } from '../domain/day-plan.js';
import { currentWeek, isPlanSaved } from './food-state.js';
import { data } from '../store.js';
import { $, esc, onAction } from './dom.js';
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
  const pending = data.tasks.filter(t => t.day === day && !t.done);
  const birthdays = birthdaysOn(data.bdays, day);
  // aniversário por último, para ficar por cima quando as bolinhas se sobrepõem
  const dots = pending.map(t => `<i style="--c:${esc(t.color)}"></i>`).join('') + '<i class="bd"></i>'.repeat(birthdays.length);
  const selected = day === view.day;
  const label = longDate(day) + (pending.length ? ', com pendências' : '') + birthdays.map(b => `, ${birthdayTitle(b)}`).join('');
  return `<button type="button" class="d${selected ? ' sel' : ''}${day === today() ? ' tod' : ''}" data-day="${day}" aria-label="${esc(label)}"${selected ? ' aria-current="date"' : ''}>
    <span>${WEEKDAYS[parseYmd(day).getDay()]}</span><b>${parseYmd(day).getDate()}</b><span class="evs">${dots}</span></button>`;
};

export const renderHeader = () => {
  const isRoutine = view.tab === 'rotina';
  const [title, subtitle] = headings[view.tab]();
  const canReturn = isRoutine && view.day !== today();
  $('title').textContent = title;
  $('title').disabled = !canReturn;
  if (canReturn) $('title').setAttribute('aria-label', `${title}, voltar para hoje`); else $('title').removeAttribute('aria-label');
  $('subtitle').textContent = subtitle;
  for (const id of ['weekBar', 'btnSearch', 'btnInbox']) $(id).hidden = !isRoutine;
  $('btnToday').hidden = !canReturn;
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
  // o nome e a data inteiros servem de botão
  $('heading').onclick = () => { if (!$('title').disabled) goToDay(today()); };
  onSwipe($('weekBar'), moveWeek);
};
