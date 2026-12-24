import { categoryName, createGroceries, groupByCategory, listAsMessage } from '../domain/groceries.js';
import { byName, plural } from '../domain/text.js';
import { data, find, put, putAll, removeAll } from '../store.js';
import { $, esc, onAction } from './dom.js';
import { icon } from './icons.js';
import { openMealShopping } from './food-sheets.js';
import { openItem } from './item-sheet.js';
import { checkButton } from './pickers.js';
import { toast } from './toast.js';

const row = x => `<div class="it${x.done ? ' done' : ''}">${checkButton('buy', x.id, `${x.done ? 'Tirar do carrinho' : 'Pôr no carrinho'}: ${x.name}`)}
  <button type="button" class="nm" data-edit-item="${esc(x.id)}">${esc(x.name)}${x.qty ? `<small>${esc(x.qty)}</small>` : ''}</button></div>`;
const group = (title, items, action = '') => `<div class="grp-h"><h2>${title}</h2>${action}</div><div class="grp">${items.map(row).join('')}</div>`;

export const renderShopping = () => {
  const pending = data.shop.filter(x => !x.done);
  const inCart = data.shop.filter(x => x.done).sort(byName);
  const copy = `<button type="button" class="link" data-copy-list>${icon('copy')}Copiar lista</button>`;
  const empty = `<div class="blank">${icon('cart')}<b>Sua lista está vazia</b><p>Escreva aqui embaixo o que falta, tudo de uma vez se quiser: "2 kg de arroz, leite, banana". Cada item vai para a categoria certa.</p></div>
    <button type="button" class="wide" data-shop-plan>Montar com o cardápio da semana</button>`;
  $('shList').innerHTML = (data.shop.length ? '' : empty)
    + groupByCategory(pending).map((g, i) => group(g.name, g.items, i ? '' : copy)).join('')
    + (inCart.length ? group('No carrinho', inCart, '<button type="button" class="link" data-clear-cart>Limpar</button>') : '');
};

export const addGroceries = text => {
  const items = createGroceries(text);
  if (!items.length) return;
  putAll('shop', items);
  const message = items.length === 1 ? `${items[0].name} em ${categoryName(items[0].cat)}` : `${items.length} itens na lista`;
  toast(message, () => removeAll('shop', items.map(x => x.id)));
};
const clearCart = () => {
  const bought = data.shop.filter(x => x.done);
  removeAll('shop', bought.map(x => x.id));
  toast(plural(bought.length, 'item removido', 'itens removidos'), () => putAll('shop', bought));
};
const copyList = async () => {
  try {
    await navigator.clipboard.writeText(listAsMessage(data.shop.filter(x => !x.done)));
    toast('Lista copiada. É só colar no WhatsApp.');
  } catch { toast('Não consegui copiar neste aparelho.'); }
};

export const setUpShoppingView = () => onAction($('vShop'), {
  buy: id => { const x = find('shop', id); if (x) put('shop', { ...x, done: !x.done }); },
  editItem: id => openItem(find('shop', id)),
  copyList,
  clearCart,
  shopPlan: openMealShopping,
});
