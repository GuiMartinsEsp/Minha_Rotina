import { addDays, formatDate, inlineDate, longDate, relativeDetail, relativeName, today, weekOf, WEEKDAYS, parseYmd } from '../domain/dates.js';
import { birthdaysOn, birthdayTitle } from '../domain/calendar.js';
import { inboxTasks, isOurDay } from '../domain/day-plan.js';
import { cookingDay } from '../domain/meals.js';
import { currentDay, currentWeek, goToMealDay, settings } from './food-state.js';
import { plural } from '../domain/text.js';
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
  nutri: () => ['Nutri', {
    cardapio: () => `${relativeName(currentDay())}, ${relativeDetail(currentDay()).replace(/^\S+, /, '')}`,
    receitas: () => plural(data.recipes.length, 'receita guardada', 'receitas guardadas'),
    casa: () => 'Receitas com o que você tem',
    preparo: () => `Cozinhar ${inlineDate(cookingDay(currentWeek(), settings()))}`,
    ajustes: () => 'Ingredientes e ajustes',
  }[view.foodTab]()],
};

/** As abas com a faixa de dias no topo: de qual dia é e para onde ela leva. */
const strip = () => {
  if (view.tab === 'rotina') return { day: view.day, go: goToDay };
  return view.tab === 'nutri' && view.foodTab === 'cardapio' ? { day: currentDay(), go: goToMealDay } : null;
};

const dayButton = day => {
  const isRoutine = view.tab === 'rotina'; // bolinhas de tarefa e aniversário só na Rotina
  const pending = isRoutine ? data.tasks.filter(t => t.day === day && !t.done) : [];
  const birthdays = isRoutine ? birthdaysOn(data.bdays, day) : [];
  // aniversário por último, para ficar por cima quando as bolinhas se sobrepõem
  const dots = pending.map(t => `<i${isOurDay(t) ? ' class="heart"' : ''} style="--c:${esc(t.color)}"></i>`).join('') + '<i class="bd"></i>'.repeat(birthdays.length);
  const selected = day === strip().day;
  const label = longDate(day) + (pending.length ? ', com pendências' : '') + birthdays.map(b => `, ${birthdayTitle(b)}`).join('');
  return `<button type="button" class="d${selected ? ' sel' : ''}${day === today() ? ' tod' : ''}" data-day="${day}" aria-label="${esc(label)}"${selected ? ' aria-current="date"' : ''}>
    <span>${WEEKDAYS[parseYmd(day).getDay()]}</span><b>${parseYmd(day).getDate()}</b>${isRoutine ? `<span class="evs">${dots}</span>` : ''}</button>`;
};

export const renderHeader = () => {
  const isRoutine = view.tab === 'rotina';
  const [title, subtitle] = headings[view.tab]();
  const days = strip();
  const canReturn = !!days && days.day !== today();
  $('title').textContent = title;
  $('title').disabled = !canReturn;
  if (canReturn) $('title').setAttribute('aria-label', `${title}, voltar para hoje`); else $('title').removeAttribute('aria-label');
  $('subtitle').textContent = subtitle;
  for (const id of ['btnSearch', 'btnInbox']) $(id).hidden = !isRoutine;
  $('weekBar').hidden = !days;
  $('btnToday').hidden = !canReturn;
  if (!days) return;
  $('days').innerHTML = weekOf(days.day).map(dayButton).join('');
  $('weekBar').setAttribute('aria-label', `Semana de ${formatDate(weekOf(days.day)[0], { day: 'numeric', month: 'long' })}`);
  if (!isRoutine) return;
  const waiting = inboxTasks(data.tasks).filter(t => !t.done).length;
  $('inboxN').hidden = !waiting;
  $('inboxN').textContent = waiting;
};

export const setUpHeader = () => {
  const moveWeek = n => strip().go(addDays(strip().day, 7 * n));
  onAction($('days'), { day: day => strip().go(day) });
  $('prevW').onclick = () => moveWeek(-1);
  $('nextW').onclick = () => moveWeek(1);
  $('btnToday').onclick = () => strip().go(today());
  // o nome e a data inteiros servem de botão
  $('heading').onclick = () => { if (!$('title').disabled) strip().go(today()); };
  onSwipe($('weekBar'), moveWeek);
};
