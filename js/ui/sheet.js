// Comportamento comum das janelas que sobem de baixo.
import { $ } from './dom.js';

export const openSheet = id => { const el = $(id); if (!el.open) el.showModal(); el.scrollTop = 0; };
export const closeSheet = id => $(id).close();

/** No celular o teclado só ajuda em cadastro novo; em edição ele taparia a janela. */
export const focusSoon = id => setTimeout(() => $(id).focus(), 50);

export const setUpSheets = () => document.querySelectorAll('dialog').forEach(dialog => {
  dialog.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => dialog.close()));
  if (!('light' in dialog.dataset)) return; // sem campos para perder: tocar fora também fecha
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
});
