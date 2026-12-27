// "Em casa", na aba Nutri: os ingredientes que a pessoa tem e as receitas que saem deles.
import { shoppingFor } from '../domain/meals.js';
import { missingToBuy, parsePantry, recipesFromPantry } from '../domain/pantry.js';
import { byName, plural } from '../domain/text.js';
import { data, find, put, putAll, remove, removeAll } from '../store.js';
import { esc } from './dom.js';
import { foodIndex } from './food-state.js';
import { icon } from './icons.js';
import { recipeRow } from './recipes-view.js';
import { toast } from './toast.js';

const MAX_PARTIAL = 15;
const MAX_NAMES = 4;
const missingText = names => `Falta: ${names.slice(0, MAX_NAMES).join(', ').toLowerCase()}${names.length > MAX_NAMES ? ` e mais ${names.length - MAX_NAMES}` : ''}`;
const withCart = ({ recipe, missing }) => {
  const listed = !missingToBuy(missing, [], data.shop).length;
  return `<div class="recbuy">${recipeRow(recipe, esc(missingText(missing)))}<button type="button" class="see" data-buy-missing="${esc(recipe.id)}"${listed ? ' disabled' : ''}
    aria-label="${listed ? 'Já está em Compras' : 'Pôr em Compras o que falta'}: ${esc(recipe.name)}">${icon(listed ? 'check' : 'cart')}</button></div>`;
};
const section = (title, list, draw) => (list.length
  ? `<h2 class="count">${title}<span>${list.length}</span></h2><div class="recs">${list.map(draw).join('')}</div>` : '');

const suggestions = () => {
  const { ready, almost, partial } = recipesFromPantry(data.recipes, data.pantry);
  return section('Dá para fazer agora', ready, x => recipeRow(x.recipe, 'Você tem tudo'))
    + section('Falta pouco', almost, withCart)
    + section('Aproveita o que você tem', partial.slice(0, MAX_PARTIAL), withCart)
    || '<p class="empty hint">Nenhuma receita guardada usa esses ingredientes.</p>';
};
export const pantryScreen = () => {
  if (!data.pantry.length) {
    return `<div class="blank">${icon('home')}<b>O que você tem em casa?</b><p>Escreva aqui embaixo, tudo de uma vez se quiser: "frango, batata, creme de leite". As receitas que dá para fazer aparecem aqui.</p></div>`;
  }
  const items = [...data.pantry].sort(byName);
  return `<div class="grp-h"><h2>${plural(items.length, 'ingrediente em casa', 'ingredientes em casa')}</h2><button type="button" class="link" data-clear-pantry>Limpar</button></div>
  <div class="opts foods pantry">${items.map(x => `<button type="button" data-drop-pantry="${esc(x.id)}" aria-label="Tirar ${esc(x.name)}">${esc(x.name)}${icon('close')}</button>`).join('')}</div>
  <p class="empty hint">Sal, óleo, azeite e temperos não entram na conta.</p>${suggestions()}`;
};

export const addPantry = text => {
  const items = parsePantry(text, data.pantry);
  if (!items.length) { toast('Isso já está na lista'); return; }
  putAll('pantry', items);
  toast(items.length === 1 ? `${items[0].name} em casa` : `${items.length} ingredientes em casa`, () => removeAll('pantry', items.map(x => x.id)));
};
export const dropPantry = id => {
  const item = find('pantry', id);
  remove('pantry', id);
  toast(`${item.name} saiu da lista`, () => put('pantry', item));
};
export const clearPantry = () => {
  const items = data.pantry;
  removeAll('pantry', items.map(x => x.id));
  toast('Lista limpa', () => putAll('pantry', items));
};
/** Manda para Compras o que falta para uma receita inteira. */
export const buyMissing = id => {
  const { almost, partial } = recipesFromPantry(data.recipes, data.pantry);
  const { recipe, missing } = [...almost, ...partial].find(x => x.recipe.id === id);
  const needed = shoppingFor({ meals: [{ meal: 'almoco', parts: [id] }] }, foodIndex(), { people: recipe.serves || 1, meals: ['almoco'] });
  const items = missingToBuy(missing, needed, data.shop);
  putAll('shop', items);
  toast(items.length === 1 ? `${items[0].name} em Compras` : `${items.length} itens em Compras`, () => removeAll('shop', items.map(x => x.id)));
};
