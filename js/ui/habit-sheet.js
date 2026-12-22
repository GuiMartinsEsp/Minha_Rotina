import { addDays, longDate, mondayOf, parseYmd, today, WEEKDAYS, weekOf } from '../domain/dates.js';
import { amountOn, createHabit, habitDays, isQuit, startOf, toggleDay } from '../domain/habits.js';
import { put, remove } from '../store.js';
import { $, onAction } from './dom.js';
import { icon } from './icons.js';
import { chips, colorSwatches, iconGrid, revealSelected } from './pickers.js';
import { closeSheet, focusSoon, openSheet } from './sheet.js';
import { toast } from './toast.js';

const HISTORY_WEEKS = 12;
const MONDAY_FIRST = [1, 2, 3, 4, 5, 6, 0];
const TYPES = [['build', 'Construir'], ['quit', 'Abandonar']];
const FREQUENCIES = [['days', 'Dias da semana'], ['week', 'Vezes por semana']];

let draft = null;
let isNew = false;

const historyCell = day => {
  if (day > today()) return '<i class="future"></i>';
  if (day < startOf(draft)) return '<i class="before"></i>';
  const amount = amountOn(draft, day);
  if (isQuit(draft)) return `<i class="${amount ? 'slip' : 'clean'}"></i>`;
  return `<i class="${amount ? 'made' : ''}"></i>`;
};
const history = () => {
  const first = addDays(mondayOf(today()), -7 * (HISTORY_WEEKS - 1));
  return Array.from({ length: HISTORY_WEEKS * 7 }, (_, i) => historyCell(addDays(first, i))).join('');
};
const slipCell = day => {
  const locked = day > today() || day < startOf(draft), slips = amountOn(draft, day);
  return `<button type="button" class="${locked ? '' : slips ? 'slip' : 'on'}${day === today() ? ' tod' : ''}" data-slip-day="${day}"${locked ? ' disabled' : ''} aria-label="${longDate(day)}, ${slips ? 'com deslize' : 'sem deslize'}"><span>${WEEKDAYS[parseYmd(day).getDay()]}</span><i>${slips && !locked ? slips : icon('check')}</i></button>`;
};

const draw = () => {
  const quit = isQuit(draft), weekly = draft.freq === 'week';
  $('hType').innerHTML = chips('type', TYPES, v => v === draft.type);
  $('hBuild').hidden = quit;
  $('hFreq').innerHTML = chips('freq', FREQUENCIES, v => v === draft.freq);
  $('hDaysBox').hidden = weekly;
  $('hTimesBox').hidden = !weekly;
  $('hDays').innerHTML = chips('weekday', MONDAY_FIRST.map(n => [n, WEEKDAYS[n]]), n => draft.days.includes(n));
  $('hTimes').innerHTML = chips('times', [1, 2, 3, 4, 5, 6, 7].map(n => [n, `${n}x`]), n => n === (draft.times || 1));
  $('hWeekBox').hidden = isNew || !quit;
  $('hWeek').innerHTML = weekOf(today()).map(slipCell).join('');
  $('hHistBox').hidden = isNew;
  $('hHist').style.setProperty('--c', draft.color);
  $('hHist').innerHTML = isNew ? '' : history();
  $('hCols').innerHTML = colorSwatches(draft.color);
  $('hIcons').style.setProperty('--c', draft.color);
  $('hIcons').innerHTML = iconGrid(draft.icon);
};

export const openHabit = habit => {
  isNew = !habit;
  draft = structuredClone(habit || createHabit());
  draft.type ||= 'build';
  draft.freq ||= 'days';
  draft.days = [...habitDays(draft)];
  $('hdT').textContent = isNew ? 'Novo hábito' : 'Editar hábito';
  $('hSave').textContent = isNew ? 'Criar hábito' : 'Salvar';
  $('hDel').hidden = isNew;
  $('hName').value = draft.name;
  $('hGoal').value = draft.goal || '';
  $('hUnit').value = draft.unit || '';
  draw();
  openSheet('habDlg');
  [$('hCols'), $('hIcons')].forEach(revealSelected);
  $('habDlg').scrollTop = 0;
  if (isNew) focusSoon('hName');
};

const edit = patch => { Object.assign(draft, patch); draw(); };
const toggleWeekday = value => {
  const day = +value, others = draft.days.filter(d => d !== day);
  if (!others.length) return; // pelo menos um dia fica marcado
  edit({ days: draft.days.includes(day) ? others : [...others, day] });
};
const save = e => {
  e.preventDefault();
  const name = $('hName').value.trim();
  if (!name) { $('hName').focus(); return; }
  const goal = parseFloat($('hGoal').value.replace(',', '.'));
  put('habits', { ...draft, name, goal: goal > 0 ? goal : null, unit: $('hUnit').value.trim() });
  closeSheet('habDlg');
};
const removeCurrent = original => {
  closeSheet('habDlg');
  remove('habits', original.id);
  toast('Hábito excluído', () => put('habits', original));
};

export const setUpHabitSheet = () => {
  $('hForm').addEventListener('submit', save);
  $('hDel').onclick = () => removeCurrent(draft);
  onAction($('habDlg'), {
    type: type => edit({ type }),
    freq: freq => edit({ freq }),
    times: n => edit({ times: +n }),
    weekday: toggleWeekday,
    slipDay: day => { draft = toggleDay(draft, day); draw(); },
    color: color => edit({ color }),
    icon: name => edit({ icon: name }),
  });
};
