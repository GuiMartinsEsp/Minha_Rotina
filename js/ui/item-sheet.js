import { CATEGORIES } from '../domain/groceries.js';
import { put, remove } from '../store.js';
import { $, onAction } from './dom.js';
import { chips } from './pickers.js';
import { closeSheet, openSheet } from './sheet.js';
import { toast } from './toast.js';

let draft = null;
const draw = () => { $('iCats').innerHTML = chips('cat', CATEGORIES, key => key === draft.cat); };

export const openItem = item => {
  if (!item) return;
  draft = { ...item };
  $('iName').value = item.name;
  $('iQty').value = item.qty || '';
  draw();
  openSheet('itemDlg');
};
const save = e => {
  e.preventDefault();
  const name = $('iName').value.trim();
  if (!name) { $('iName').focus(); return; }
  put('shop', { ...draft, name, qty: $('iQty').value.trim() });
  closeSheet('itemDlg');
};
const removeCurrent = original => {
  closeSheet('itemDlg');
  remove('shop', original.id);
  toast('Item excluído', () => put('shop', original));
};

export const setUpItemSheet = () => {
  $('iForm').addEventListener('submit', save);
  $('iDel').onclick = () => removeCurrent(draft);
  onAction($('iCats'), { cat: cat => { draft.cat = cat; draw(); } });
};
