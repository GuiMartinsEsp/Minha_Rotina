import { formatDate, fromClock, toClock } from '../domain/dates.js';
import { createTask, endOf } from '../domain/day-plan.js';
import { clampDuration, DURATION_PRESETS, formatDuration, isValidDuration, parseDuration } from '../domain/duration.js';
import { put, remove } from '../store.js';
import { $, esc, onAction } from './dom.js';
import { icon } from './icons.js';
import { chips, colorSwatches, iconGrid, revealSelected } from './pickers.js';
import { closeSheet, focusSoon, openSheet } from './sheet.js';
import { toast } from './toast.js';
import { view } from './view-state.js';

let draft = null;
let isNew = false;

const subtaskRow = (s, i) => `<div class="subr"><input type="checkbox" data-sub-done="${i}"${s.done ? ' checked' : ''} aria-label="Concluir ${esc(s.t)}"><span>${esc(s.t)}</span>
  <button type="button" data-sub-remove="${i}" aria-label="Remover ${esc(s.t)}">${icon('close')}</button></div>`;

const draw = () => {
  draft.start = fromClock($('fStart').value || '08:00');
  $('schedBox').hidden = !$('fSched').checked;
  $('startL').hidden = $('durBox').hidden = $('fAll').checked;
  if (document.activeElement !== $('fDur')) $('fDur').value = formatDuration(draft.dur);
  $('dEnd').textContent = `Termina às ${toClock(endOf(draft))}`;
  $('durs').innerHTML = chips('dur', DURATION_PRESETS.map(m => [m, formatDuration(m)]), m => m === draft.dur);
  $('cols').innerHTML = colorSwatches(draft.color);
  $('icons').style.setProperty('--c', draft.color);
  $('icons').innerHTML = iconGrid(draft.icon);
  $('subs').innerHTML = draft.subs.map(subtaskRow).join('');
};

export const openTask = (task, options = {}) => {
  if (!task) return;
  draft = { ...structuredClone(task), subs: structuredClone(task.subs || []) };
  isNew = !!options.isNew;
  $('shT').textContent = isNew ? 'Nova tarefa' : 'Editar tarefa';
  $('saveB').textContent = isNew ? 'Criar tarefa' : 'Salvar';
  $('delB').hidden = $('dupB').hidden = isNew;
  $('fTitle').value = draft.title;
  $('fNotes').value = draft.notes || '';
  $('fSub').value = '';
  $('fSched').checked = !!draft.day;
  $('fDay').value = draft.day || view.day;
  $('fAll').checked = !!draft.allDay;
  $('fStart').value = toClock(draft.start);
  draw();
  openSheet('sheet');
  [$('durs'), $('cols'), $('icons')].forEach(revealSelected);
  $('sheet').scrollTop = 0;
  if (isNew) focusSoon('fTitle');
};

const readForm = () => {
  const day = $('fSched').checked ? $('fDay').value || view.day : null;
  return { ...draft, title: $('fTitle').value.trim(), notes: $('fNotes').value.trim(), day, allDay: !!day && $('fAll').checked, start: fromClock($('fStart').value || '08:00') };
};

const addSubtask = () => {
  const text = $('fSub').value.trim();
  if (!text) return;
  draft.subs.push({ t: text, done: false });
  $('fSub').value = '';
  draw();
  $('fSub').focus();
};
const save = e => {
  e.preventDefault();
  addSubtask(); // texto digitado sem tocar em + também conta
  const task = readForm();
  if (!task.title) { $('fTitle').focus(); return; }
  put('tasks', task);
  closeSheet('sheet');
  if (isNew && task.day && task.day !== view.day) toast(`Agendada para ${formatDate(task.day, { day: 'numeric', month: 'long' })}`);
  if (!task.day) toast('Guardada na caixa de entrada');
};
const duplicate = () => {
  const { id, updatedAt, ...copy } = readForm();
  openTask(createTask({ ...copy, done: false, createdAt: Date.now(), subs: copy.subs.map(s => ({ ...s, done: false })) }), { isNew: true });
};
const removeCurrent = () => {
  const task = draft;
  closeSheet('sheet');
  remove('tasks', task.id);
  toast('Tarefa excluída', () => put('tasks', task));
};
const readDuration = () => {
  const minutes = parseDuration($('fDur').value);
  if (isValidDuration(minutes)) draft.dur = minutes; else toast('Escreva a duração como 4h30, 90 ou 1:15');
  $('fDur').blur();
  draw();
};
const edit = patch => { Object.assign(draft, patch); draw(); };

export const setUpTaskSheet = () => {
  $('form').addEventListener('submit', save);
  onAction($('sheet'), {
    dur: m => edit({ dur: +m }),
    durStep: step => edit({ dur: clampDuration(draft.dur + +step) }),
    color: color => edit({ color }),
    icon: name => edit({ icon: name }),
    subRemove: i => { draft.subs.splice(+i, 1); draw(); },
  });
  $('subs').addEventListener('change', e => { draft.subs[+e.target.dataset.subDone].done = e.target.checked; });
  for (const id of ['fSched', 'fAll', 'fStart']) $(id).addEventListener('change', draw);
  $('fDur').addEventListener('change', readDuration);
  $('fDur').addEventListener('focus', e => e.target.select());
  $('addSub').onclick = addSubtask;
  $('fSub').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addSubtask(); } });
  $('delB').onclick = removeCurrent;
  $('dupB').onclick = duplicate;
};
