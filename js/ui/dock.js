// Barra de baixo: um campo de registro que muda com a aba e a navegação.
import { inlineDate, toClock } from '../domain/dates.js';
import { createTask, endOf, suggestedStart } from '../domain/day-plan.js';
import { parseQuickEntry } from '../domain/quick-entry.js';
import { put, remove } from '../store.js';
import { $, onAction } from './dom.js';
import { foodCapture } from './food-view.js';
import { openHabit } from './habit-sheet.js';
import { addGroceries } from './shopping-view.js';
import { openTask } from './task-sheet.js';
import { toast } from './toast.js';
import { goToDay, updateView, view } from './view-state.js';

const describe = task => {
  if (!task.day) return `${task.title} na caixa de entrada`;
  const time = task.allDay ? '' : `, ${toClock(task.start)} às ${toClock(endOf(task))}`;
  return `${task.title}: ${inlineDate(task.day)}${time}`;
};
const captureTask = text => {
  const { title, day, start, dur } = parseQuickEntry(text);
  const task = createTask({ title: title || text, day, allDay: start == null, start: start ?? 480, dur: dur || 30 });
  put('tasks', task);
  if (day && view.tab === 'rotina') goToDay(day, task.allDay ? { allDayOpen: true } : {});
  toast(describe(task), () => remove('tasks', task.id));
};

const newTask = () => openTask(createTask({ day: view.day, start: suggestedStart() }), { isNew: true });
const CONTEXTS = {
  rotina: { placeholder: 'Ex.: dentista sexta 14h', capture: captureTask, create: newTask, createLabel: 'Nova tarefa' },
  habitos: { placeholder: 'Ex.: dentista sexta 14h', capture: captureTask, create: () => openHabit(null), createLabel: 'Novo hábito' },
  compras: { placeholder: 'Ex.: 2 kg de arroz, leite', capture: addGroceries, label: 'Adicionar à lista de compras' },
};
const currentContext = () => (view.tab === 'nutri' ? foodCapture() : CONTEXTS[view.tab]);

export const renderDock = () => {
  const context = currentContext();
  const canCreate = context.create && !(view.tab === 'habitos' && view.habitsTab === 'fumo');
  $('btnNew').hidden = !canCreate;
  if (canCreate) $('btnNew').setAttribute('aria-label', context.createLabel);
  $('capIn').placeholder = context.placeholder;
  $('capIn').setAttribute('aria-label', context.label || 'Registrar uma tarefa');
  document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === view.tab));
};

const submit = e => {
  e.preventDefault();
  const text = $('capIn').value.trim();
  if (!text) { $('capIn').focus(); return; }
  $('capIn').value = '';
  currentContext().capture(text);
  if (!['compras', 'nutri'].includes(view.tab)) $('capIn').blur(); // em compras e nutri a pessoa costuma digitar vários seguidos
};

export const setUpDock = () => {
  $('cap').addEventListener('submit', submit);
  $('btnNew').onclick = () => currentContext().create();
  onAction($('tabs'), { tab: tab => { updateView({ tab }); scrollTo({ top: 0 }); } });
};
