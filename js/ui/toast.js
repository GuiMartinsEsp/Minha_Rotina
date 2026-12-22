import { $, esc } from './dom.js';

const DURATION = 4500;
let timer;

const hide = () => {
  const el = $('toast');
  if (el.matches(':popover-open')) el.hidePopover();
};

/** Como popover, o aviso aparece também por cima de uma janela aberta. */
export const toast = (message, undo) => {
  const el = $('toast');
  hide();
  el.innerHTML = `<span>${esc(message)}</span>${undo ? '<button type="button">Desfazer</button>' : ''}`;
  if (undo) el.querySelector('button').onclick = () => { hide(); undo(); };
  el.showPopover();
  clearTimeout(timer);
  timer = setTimeout(hide, DURATION);
};
