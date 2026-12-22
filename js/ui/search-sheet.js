import { ageOn, birthdayTitle, matchesBirthday, nextBirthday } from '../domain/calendar.js';
import { shortDate, toClock, today } from '../domain/dates.js';
import { endOf } from '../domain/day-plan.js';
import { fold, plural } from '../domain/text.js';
import { data, find } from '../store.js';
import { $, esc, onAction } from './dom.js';
import { icon } from './icons.js';
import { closeSheet, focusSoon, openSheet } from './sheet.js';
import { openTask } from './task-sheet.js';
import { goToDay } from './view-state.js';

const dayLabel = day => (day === today() ? 'Hoje' : shortDate(day));
const when = t => {
  if (!t.day) return 'Caixa de entrada';
  return t.allDay ? 'Dia inteiro' : `${toClock(t.start)} às ${toClock(endOf(t))}`;
};
const row = ({ action, value, color, iconName, title, detail, date, cls = '' }) =>
  `<button type="button" class="sr ${cls}" data-${action}="${esc(value)}" style="--c:${esc(color)}"><span class="pill">${icon(iconName)}</span><span class="w"><b>${esc(title)}</b><small>${esc(detail)}</small></span><span class="dt">${esc(date)}</span></button>`;
const taskRow = t => row({
  action: 'go', value: t.id, color: t.color, iconName: t.icon, title: t.title, detail: when(t) + (t.done ? ', feita' : ''),
  date: t.day ? dayLabel(t.day) : 'Sem data', cls: `${t.done ? 'done' : ''}${t.day && t.day < today() ? ' past' : ''}`,
});
const birthdayRow = ({ person, day }) => {
  const age = ageOn(person, day);
  return row({ action: 'go-day', value: day, color: '#d9a400', iconName: 'cake', title: birthdayTitle(person), detail: age > 0 ? `Faz ${age} anos` : 'Todo ano', date: dayLabel(day) });
};
const group = (title, rows) => (rows.length ? `<h4>${title}</h4>${rows.join('')}` : '');

const search = query => {
  const ref = today();
  const hits = data.tasks.filter(t => fold(t.title).includes(query) || fold(t.notes).includes(query));
  return {
    birthdays: data.bdays.filter(b => matchesBirthday(b, query)).map(person => ({ person, day: nextBirthday(person) })).sort((a, b) => a.day.localeCompare(b.day)),
    upcoming: hits.filter(t => t.day >= ref).sort((a, b) => a.day.localeCompare(b.day) || a.start - b.start),
    inbox: hits.filter(t => !t.day),
    past: hits.filter(t => t.day && t.day < ref).sort((a, b) => b.day.localeCompare(a.day)),
  };
};

export const renderSearch = () => {
  if (!$('search').open) return;
  const query = fold($('sq').value);
  if (!query) { $('sInfo').textContent = 'Procura em tarefas, notas e aniversários, em qualquer data.'; $('sList').innerHTML = ''; return; }
  const found = search(query);
  const total = Object.values(found).flat().length;
  $('sInfo').textContent = total ? plural(total, 'resultado', 'resultados') : 'Nada encontrado com esse nome.';
  $('sList').innerHTML = group('Aniversários', found.birthdays.map(birthdayRow)) + group('Próximas', found.upcoming.map(taskRow))
    + group('Caixa de entrada', found.inbox.map(taskRow)) + group('Anteriores', found.past.map(taskRow));
};

const showDay = (day, patch) => { closeSheet('search'); goToDay(day, patch); scrollTo({ top: 0, behavior: 'smooth' }); };
const openResult = id => {
  const t = find('tasks', id);
  if (!t) return;
  if (t.day) { showDay(t.day, t.allDay ? { [t.done ? 'allDayDoneOpen' : 'allDayOpen']: true } : {}); return; }
  closeSheet('search');
  openTask(t);
};

export const setUpSearch = () => {
  $('btnSearch').onclick = () => { $('sq').value = ''; openSheet('search'); renderSearch(); focusSoon('sq'); };
  $('sq').addEventListener('input', renderSearch);
  $('sq').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });
  onAction($('sList'), { go: openResult, goDay: day => showDay(day) });
};
