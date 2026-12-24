// Janelas da aba Nutri: trocar refeição, editar ingrediente e escolher o que comprar.
import { addDays, formatDate, today } from '../domain/dates.js';
import { groupFields, GROUPS, isMainMeal, mealName, mergeIntoShopping, shoppingFor } from '../domain/meals.js';
import { groupByCategory } from '../domain/groceries.js';
import { searchRecipes, typeForMeal } from '../domain/recipes.js';
import { byName, fold, plural } from '../domain/text.js';
import { data, put, putAll } from '../store.js';
import { $, esc, onAction } from './dom.js';
import { currentPlan, foodIndex, foods, isPlanSaved, savePlan, settings } from './food-state.js';
import { chips } from './pickers.js';
import { closeSheet, openSheet } from './sheet.js';
import { toast } from './toast.js';
import { updateView } from './view-state.js';

/* ---- refeição ---- */
const MAX_RECIPES = 6;
let meal = null;
/** A receita escolhida e as que servem para a refeição; com busca, vale qualquer tipo. */
const drawRecipes = () => {
  const query = $('mdFind').value.trim();
  const chosen = data.recipes.filter(x => meal.parts.includes(x.id));
  const others = searchRecipes(data.recipes, query, query ? '' : typeForMeal(meal.meal)).filter(x => !chosen.includes(x) && (query || x.items?.length));
  $('mdRecipeBox').hidden = !data.recipes.length;
  $('mdRecipes').innerHTML = chips('recipe', [...chosen, ...others.slice(0, MAX_RECIPES)].map(x => [x.id, x.name]), id => meal.parts.includes(id));
  const hidden = others.length - MAX_RECIPES;
  $('mdMore').textContent = hidden > 0 ? `Mais ${hidden}. Busque pelo nome ou por um ingrediente.` : query && !others.length ? 'Nenhuma receita com isso.' : '';
};
const drawMeal = () => {
  drawRecipes();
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
  $('mdFind').value = '';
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
/** A receita é o prato inteiro: troca o que estava, e os ingredientes marcados depois são acompanhamento. */
const toggleRecipe = id => { meal.parts = meal.parts.includes(id) ? meal.parts.filter(x => x !== id) : [id]; $('mdFind').value = ''; drawMeal(); };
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
/** O que o cardápio pede. Na semana que já começou, só de hoje em diante. */
const neededItems = () => {
  const plan = currentPlan();
  const running = plan.week <= today() && today() <= addDays(plan.week, 6);
  return shoppingFor({ ...plan, meals: plan.meals.filter(m => !running || m.day >= today()) }, foodIndex(), settings());
};
/** Sem contar o que vem sem quantidade: sal, azeite e temperos costumam já estar em casa. */
export const missingItems = () => { const listed = new Set(data.shop.map(x => fold(x.name))); return neededItems().filter(x => x.qty && !listed.has(fold(x.name))); };
export const openMealShopping = () => {
  needed = neededItems();
  const group = (name, items, checked) => (items.length ? `<h4>${name}</h4>${items.map(x =>
    `<label class="need"><input type="checkbox" value="${needed.indexOf(x)}"${checked ? ' checked' : ''}><span>${esc(x.name)}</span><small>${esc(x.qty)}</small></label>`).join('')}` : '');
  $('msList').innerHTML = groupByCategory(needed.filter(x => x.qty)).map(g => group(g.name, g.items, true)).join('') + group('Confira se tem em casa', needed.filter(x => !x.qty).sort(byName), false)
    || '<p class="empty">Nenhum ingrediente no cardápio.</p>';
  openSheet('mealShopDlg');
};
const sendToShopping = e => {
  e.preventDefault();
  const chosen = [...document.querySelectorAll('#msList input:checked')].map(x => needed[Number(x.value)]);
  closeSheet('mealShopDlg');
  const { items, kept } = mergeIntoShopping(chosen, data.shop);
  if (!isPlanSaved()) savePlan(currentPlan()); // a lista é deste cardápio: ele deixa de ser só sugestão
  if (items.length) putAll('shop', items);
  updateView({ tab: 'compras' });
  scrollTo({ top: 0 });
  toast(`${plural(items.length, 'item', 'itens')} em Compras${kept ? `. ${plural(kept, 'já estava', 'já estavam')} na lista` : ''}`);
};

export const setUpFoodSheets = () => {
  $('mdForm').addEventListener('submit', saveMeal);
  onAction($('mdParts'), { part: togglePart });
  onAction($('mdRecipes'), { recipe: toggleRecipe });
  $('mdFind').addEventListener('input', drawRecipes);
  $('fgForm').addEventListener('submit', saveFood);
  $('fgDel').onclick = removeFood;
  onAction($('fgGroup'), { group: key => { food = { ...food, ...groupFields(key, $('fgName').value) }; fillFood(); } });
  $('msForm').addEventListener('submit', sendToShopping);
};
