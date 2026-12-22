import { createTask, inboxTasks } from '../domain/day-plan.js';
import { data, find, put } from '../store.js';
import { toggleTask } from './day-view.js';
import { $, esc, onAction } from './dom.js';
import { icon } from './icons.js';
import { checkButton } from './pickers.js';
import { closeSheet, openSheet } from './sheet.js';
import { openTask } from './task-sheet.js';

const row = t => `<div class="line${t.done ? ' done' : ''}" style="--c:${esc(t.color)}"><span class="pill">${icon(t.icon)}</span>
  <button type="button" class="t" data-edit="${esc(t.id)}">${esc(t.title)}</button>${checkButton('done', t.id, `Concluir ${t.title}`)}</div>`;

export const renderInbox = () => {
  if (!$('inbox').open) return;
  $('ibList').innerHTML = inboxTasks(data.tasks).map(row).join('') || '<p class="empty">Tudo limpo por aqui.</p>';
};
const addNote = e => {
  e.preventDefault();
  const title = $('ibNew').value.trim();
  if (!title) return;
  $('ibNew').value = '';
  put('tasks', createTask({ title, dur: 15 }));
};

export const setUpInbox = () => {
  $('btnInbox').onclick = () => { openSheet('inbox'); renderInbox(); };
  $('ibForm').addEventListener('submit', addNote);
  onAction($('ibList'), { edit: id => { closeSheet('inbox'); openTask(find('tasks', id)); }, done: toggleTask });
};
