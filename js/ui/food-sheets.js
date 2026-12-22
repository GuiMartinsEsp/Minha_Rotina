// Janelas da aba Comida: trocar refeição, editar ingrediente e escolher o que comprar.
import { formatDate } from '../domain/dates.js';
import { groupFields, GROUPS, isMainMeal, mealName, mergeIntoShopping, shoppingFor } from '../domain/meals.js';
import { plural } from '../domain/text.js';
import { data, put, putAll } from '../store.js';
import { $, esc, onAction } from './dom.js';
import { currentPlan, foodIndex, foods, savePlan, settings } from './food-state.js';
import { chips } from './pickers.js';
import { closeSheet, openSheet } from './sheet.js';
import { toast } from './toast.js';

/* ---- refeição ---- */
let meal = null;
const drawMeal = () => {
  const shown = isMainMeal(meal.meal) ? ['prot', 'carb', 'leg', 'verd', 'sal'] : ['cafe', 'fruta', 'prot'];
  const all = foods();
  $('mdParts').innerHTML = GROUPS.filter(([key]) => shown.includes(key)).map(([key, name]) => {
    const options = all.filter(x => x.group === key && (x.on || meal.parts.includes(x.id)));
    return options.length ? `<div><span class="lbl">${name}</span><div class="opts">${chips('part', options.map(x => [x.id, x.name]), id => meal.parts.includes(id))}</div></div>` : '';
  }).join('');
};
export const openMeal = i => {
  const plan = currentPlan();
  const { day, meal: key, parts = [], custom = '' } = plan.meals[i];
  meal = { plan, i, day, meal: key, parts: [...parts] };
  $('mdT').textContent = `${mealName(key)} de ${formatDate(day, { weekday: 'long' })}`;
  $('mdCustom').value = custom;
  drawMeal();
  openSheet('mealDlg');
};
const saveMeal = e => {
  e.preventDefault();
  const index = foodIndex();
  const order = GROUPS.map(([key]) => key);
  const parts = meal.parts.toSorted((a, b) => order.indexOf(index.get(a)?.group) - order.indexOf(index.get(b)?.group));
  const custom = $('mdCustom').value.trim();
  const next = { day: meal.day, meal: meal.meal, parts, ...(custom && { custom }) };
  closeSheet('mealDlg');
  savePlan({ ...meal.plan, meals: meal.plan.meals.map((m, i) => (i === meal.i ? next : m)) });
};
const togglePart = id => { meal.parts = meal.parts.includes(id) ? meal.parts.filter(x => x !== id) : [...meal.parts, id]; drawMeal(); };

/* ---- ingrediente ---- */
let food = null;
const drawGroup = () => { $('fgGroup').innerHTML = chips('group', GROUPS, key => key === food.group); };
const fillFood = () => {
  $('fgQty').value = food.qty ? String(food.qty).replace('.', ',') : '';
  $('fgUnit').value = food.unit || '';
  $('fgFreezes').checked = !!food.freezes;
  drawGroup();
};
export const openFood = item => {
  food = { ...item };
  $('fgName').value = item.name;
  fillFood();
  openSheet('foodDlg');
};
const saveFood = e => {
  e.preventDefault();
  const name = $('fgName').value.trim();
  if (!name) { $('fgName').focus(); return; }
  const qty = parseFloat($('fgQty').value.replace(',', '.'));
  closeSheet('foodDlg');
  put('foods', { ...food, name, qty: qty > 0 ? qty : null, unit: $('fgUnit').value.trim() || 'g', freezes: $('fgFreezes').checked });
};
const removeFood = () => {
  const original = food;
  closeSheet('foodDlg');
  put('foods', { ...original, on: false, gone: true });
  toast('Ingrediente excluído', () => put('foods', { ...original, gone: false }));
};

/* ---- compras ---- */
let needed = [];
export const openMealShopping = () => {
  needed = shoppingFor(currentPlan(), foodIndex(), settings());
  $('msList').innerHTML = needed.map((x, i) => `<label class="need"><input type="checkbox" value="${i}" checked><span>${esc(x.name)}</span><small>${esc(x.qty)}</small></label>`).join('')
    || '<p class="empty">Nenhum ingrediente no cardápio.</p>';
  openSheet('mealShopDlg');
};
const sendToShopping = e => {
  e.preventDefault();
  const chosen = [...document.querySelectorAll('#msList input:checked')].map(x => needed[Number(x.value)]);
  closeSheet('mealShopDlg');
  const { items, kept } = mergeIntoShopping(chosen, data.shop);
  if (items.length) putAll('shop', items);
  toast(`${plural(items.length, 'item', 'itens')} em Compras${kept ? `. ${plural(kept, 'já estava', 'já estavam')} na lista` : ''}`);
};

export const setUpFoodSheets = () => {
  $('mdForm').addEventListener('submit', saveMeal);
  onAction($('mdParts'), { part: togglePart });
  $('fgForm').addEventListener('submit', saveFood);
  $('fgDel').onclick = removeFood;
  onAction($('fgGroup'), { group: key => { food = { ...food, ...groupFields(key, $('fgName').value) }; fillFood(); } });
  $('msForm').addEventListener('submit', sendToShopping);
};
