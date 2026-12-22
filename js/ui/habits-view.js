import { longDate, mondayOf, parseYmd, today, WEEKDAYS, weekOf } from '../domain/dates.js';
import {
  addSlip, amountOn, cleanRecord, createHabit, dueToday, habitDays, isQuit, isWeekly, monthRate, sortHabits,
  startOf, streakOf, SUGGESTIONS, toggleDay, weekCount,
} from '../domain/habits.js';
import { plural } from '../domain/text.js';
import { data, find, put } from '../store.js';
import { $, esc, onAction, progressRing } from './dom.js';
import { openHabit } from './habit-sheet.js';
import { icon } from './icons.js';
import { checkButton } from './pickers.js';
import { toast } from './toast.js';
import { updateView, view } from './view-state.js';

const listNames = names => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} e ${names.at(-1)}`);

const summary = habits => {
  const due = dueToday(habits);
  const missing = due.filter(h => !amountOn(h, today()));
  const done = due.length - missing.length;
  if (!habits.length) return `${progressRing(0, '–')}<p><strong>Nenhum hábito ainda</strong><span>Toque em + ou escolha uma sugestão</span></p>`;
  const ring = progressRing(due.length ? done / due.length : 0, due.length ? `${done}/${due.length}` : '–');
  if (!due.length) return `${ring}<p><strong>Dia livre</strong><span>Nenhum hábito marcado para hoje</span></p>`;
  if (!missing.length) return `${ring}<p><strong>Tudo feito por hoje</strong><span>${plural(done, 'hábito marcado', 'hábitos marcados')}</span></p>`;
  return `${ring}<p><strong>${missing.length === 1 ? 'Falta 1 hoje' : `Faltam ${missing.length} hoje`}</strong><span>${esc(listNames(missing.map(h => h.name)))}</span></p>`;
};

/* ---- abandonar: o número de dias é o que importa ---- */
const quitCard = h => {
  const days = streakOf(h), record = cleanRecord(h), slips = amountOn(h, today());
  const week = weekOf(today()).map(d => `<i class="${d > today() || d < startOf(h) ? '' : amountOn(h, d) ? 'slip' : 'ok'}"></i>`).join('');
  const detail = slips ? plural(slips, 'deslize hoje', 'deslizes hoje') : days >= record ? 'Seu recorde' : `Recorde: ${plural(record, 'dia', 'dias')}`;
  return `<div class="quit" style="--c:${esc(h.color)}"><button type="button" class="info" data-edit-habit="${esc(h.id)}">
    <span class="name"><span class="pill">${icon(h.icon)}</span>${esc(h.name)}</span><span class="count"><b>${days}</b> ${days === 1 ? 'dia' : 'dias'}</span><small>${detail}</small><span class="dots" aria-hidden="true">${week}</span></button>
    <button type="button" class="slip-btn" data-slip="${esc(h.id)}" aria-label="Registrar deslize hoje em ${esc(h.name)}">Tive um deslize</button></div>`;
};

/* ---- construir ---- */
const goalText = h => (+h.goal ? `${h.goal} ${h.unit || ''}`.trim() : '');
const buildDetail = h => {
  if (!isWeekly(h)) return [goalText(h), `${monthRate(h)}% em 30 dias`].filter(Boolean).join(', ');
  const target = h.times || 1, count = weekCount(h, mondayOf(today()));
  return count >= target ? 'Meta da semana feita' : `${count} de ${target} nesta semana`;
};
const dayCell = (h, day) => {
  const locked = day > today() || day < startOf(h);
  const off = !isWeekly(h) && !habitDays(h).includes(parseYmd(day).getDay());
  const cls = [amountOn(h, day) && 'on', off && 'off', day === today() && 'tod'].filter(Boolean).join(' ');
  return `<button type="button" class="${cls}" data-log="${esc(h.id)}|${day}"${locked ? ' disabled' : ''} aria-pressed="${!!amountOn(h, day)}" aria-label="${longDate(day)}"><span>${WEEKDAYS[parseYmd(day).getDay()]}</span><i>${icon('check')}</i></button>`;
};
const buildCard = h => {
  const streak = streakOf(h);
  const badge = streak ? `<span class="fire">${icon('flame')}${isWeekly(h) ? plural(streak, 'semana', 'semanas') : plural(streak, 'dia', 'dias')}</span>` : '';
  return `<div class="habit${amountOn(h, today()) ? ' done-today' : ''}" style="--c:${esc(h.color)}"><div class="top-line"><span class="pill">${icon(h.icon)}</span>
    <button type="button" class="info" data-edit-habit="${esc(h.id)}"><b>${esc(h.name)}</b><small>${esc(buildDetail(h))}${badge}</small></button>
    ${checkButton('log', `${h.id}|${today()}`, `Marcar ${h.name} hoje`)}</div><div class="wk">${weekOf(today()).map(d => dayCell(h, d)).join('')}</div></div>`;
};

const suggestions = habits => {
  if (habits.length >= 3) return '';
  const free = SUGGESTIONS.filter(s => !habits.some(h => h.name === s.name));
  return `<h2>Sugestões</h2><div class="opts">${free.map(s => `<button type="button" data-suggestion="${esc(s.name)}">+ ${esc(s.name)}</button>`).join('')}</div>`;
};

export const renderHabits = () => {
  document.querySelectorAll('#hSeg button').forEach(b => b.setAttribute('aria-selected', b.dataset.habitsTab === view.habitsTab));
  $('hMain').hidden = view.habitsTab !== 'lista';
  $('hFumo').hidden = view.habitsTab !== 'fumo';
  if (view.habitsTab !== 'lista') return;
  const habits = sortHabits(data.habits);
  const quit = habits.filter(isQuit), build = habits.filter(h => !isQuit(h));
  $('hSum').innerHTML = summary(habits);
  $('hList').innerHTML = (quit.length ? `<div class="quits">${quit.map(quitCard).join('')}</div>` : '') + build.map(buildCard).join('') + suggestions(habits);
};

/* ---- ações ---- */
export const registerSlip = id => {
  const before = find('habits', id);
  if (!before) return;
  put('habits', addSlip(before));
  toast('Deslize registrado. Amanhã é um novo dia.', () => put('habits', before));
};
const logDay = key => {
  const [id, day] = key.split('|');
  const habit = find('habits', id);
  if (habit) put('habits', toggleDay(habit, day));
};

export const setUpHabitsView = () => {
  onAction($('hSeg'), { habitsTab: habitsTab => updateView({ habitsTab }) });
  onAction($('hMain'), {
    editHabit: id => openHabit(find('habits', id)),
    log: logDay,
    slip: registerSlip,
    suggestion: name => put('habits', createHabit(SUGGESTIONS.find(s => s.name === name))),
  });
};
