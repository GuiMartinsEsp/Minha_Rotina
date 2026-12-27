// Receitas da aba Nutri: a lista com busca, a receita aberta, o editor e "Pôr no cardápio".
import { formatDate, weekOf, WEEKDAYS, parseYmd } from '../domain/dates.js';
import { mealName, MEALS } from '../domain/meals.js';
import { ingredientLine, itemAmount, parseIngredient, parseLines, searchRecipes, TYPES, typeForMeal, typeOf } from '../domain/recipes.js';
import { plural } from '../domain/text.js';
import { data, find, put, remove } from '../store.js';
import { $, esc, onAction } from './dom.js';
import { currentDay, currentPlan, savePlan } from './food-state.js';
import { icon } from './icons.js';
import { chips } from './pickers.js';
import { closeSheet, openSheet } from './sheet.js';
import { toast } from './toast.js';
import { updateView, view } from './view-state.js';

const TYPE_ICONS = { prato: 'pot', cafe: 'coffee', lanche: 'apple', acomp: 'leaf', doce: 'cake', bebida: 'glass', dica: 'book' };
const typeName = key => Object.fromEntries(TYPES)[key];
export const typePill = key => `<span class="pill k-${key}">${icon(TYPE_ICONS[key])}</span>`;

/* ---- lista ---- */
const describe = x => {
  const { items = [], steps = [] } = x;
  if (!items.length && !steps.length) return 'Só o link do post';
  return [x.minutes && `${x.minutes} min`, x.serves && `rende ${x.serves}`, plural(items.length, 'ingrediente', 'ingredientes')].filter(Boolean).join(', ');
};
export const recipeRow = (x, detail = describe(x)) => `<button type="button" class="rec" data-open-recipe="${esc(x.id)}">${typePill(typeOf(x))}<span>${esc(x.name)}<small>${detail}</small></span></button>`;
const emptyBook = `<div class="blank">${icon('book')}<b>Nenhuma receita ainda</b><p>Mande o print ou a legenda do Instagram na conversa com o Claude, ou toque no + aqui embaixo para escrever uma.</p></div>`;
let type = '';

export const renderRecipes = () => {
  const visible = view.tab === 'nutri' && view.foodTab === 'receitas';
  $('rcBook').hidden = !visible;
  if (!visible) return;
  $('rcFind').hidden = !data.recipes.length;
  $('rcTypes').innerHTML = chips('type', [['', 'Todas'], ...TYPES.filter(([key]) => data.recipes.some(x => typeOf(x) === key))], key => key === type);
  const found = searchRecipes(data.recipes, $('rcQ').value, type);
  $('rcList').innerHTML = !data.recipes.length ? emptyBook
    : TYPES.map(([key, name]) => [name, found.filter(x => typeOf(x) === key)]).filter(([, list]) => list.length)
      .map(([name, list]) => `<h2>${name}<span>${list.length}</span></h2><div class="recs">${list.map(x => recipeRow(x)).join('')}</div>`).join('')
      || '<p class="empty hint">Nada com essas palavras. A busca olha o nome e os ingredientes.</p>';
};

/* ---- receita aberta ---- */
let open = null;
let portions = 0; // porções ou, sem rendimento informado, quantas receitas
const LINK = /^https:\/\//;
const drawPortions = () => {
  const times = open.serves ? portions / open.serves : portions;
  $('rvN').textContent = open.serves ? plural(portions, 'porção', 'porções') : plural(portions, 'receita', 'receitas');
  let part = '';
  $('rvItems').innerHTML = (open.items || []).map(x => {
    const heading = (x.part || '') !== part ? `<li class="part">${esc(x.part || 'Também')}</li>` : '';
    part = x.part || '';
    return `${heading}<li><span>${esc(x.name)}</span><b>${esc(itemAmount(x, times))}</b></li>`;
  }).join('');
};
export const openRecipe = id => {
  open = find('recipes', id);
  if (!open) return;
  portions = open.serves || 1;
  const { items = [], steps = [] } = open;
  $('rvT').textContent = open.name;
  $('rvMeta').innerHTML = `${typePill(typeOf(open))}<span>${typeName(typeOf(open))}<small>${[open.minutes && `${open.minutes} min`, open.serves ? `rende ${open.serves}` : items.length && 'rendimento não informado'].filter(Boolean).join(', ')}</small></span>
    ${LINK.test(open.link || '') ? `<a href="${esc(open.link)}" target="_blank" rel="noopener">Ver ${esc(open.author || 'a origem')}</a>` : ''}`;
  $('rvItemsBox').hidden = !items.length;
  $('rvStepsBox').hidden = !steps.length;
  $('rvSteps').innerHTML = steps.map(x => `<li>${esc(x)}</li>`).join('');
  $('rvNotes').textContent = open.notes || '';
  $('rvPlan').hidden = !items.length;
  drawPortions();
  openSheet('recDlg');
};
const changePortions = n => { portions = Math.max(1, portions + n); drawPortions(); };

/* ---- pôr no cardápio ---- */
let slot = null;
const drawSlot = () => {
  $('rpDays').innerHTML = chips('day', weekOf(currentDay()).map(d => [d, `${WEEKDAYS[parseYmd(d).getDay()]} ${parseYmd(d).getDate()}`]), d => d === slot.day);
  $('rpMeals').innerHTML = chips('meal', MEALS, key => key === slot.meal);
};
const openSlot = () => {
  slot = { day: currentDay(), meal: MEALS.map(([key]) => key).find(key => typeForMeal(key) === typeOf(open)) || 'lanche' };
  drawSlot();
  closeSheet('recDlg');
  openSheet('recPlanDlg');
};
const saveSlot = e => {
  e.preventDefault();
  const plan = currentPlan();
  closeSheet('recPlanDlg');
  savePlan({ ...plan, meals: plan.meals.map(m => (m.day === slot.day && m.meal === slot.meal ? { day: m.day, meal: m.meal, parts: [open.id] } : m)) });
  updateView({ foodDay: slot.day, foodTab: 'cardapio' });
  toast(`${open.name}: ${mealName(slot.meal).toLowerCase()} de ${formatDate(slot.day, { weekday: 'long' })}`, () => put('mealplans', plan));
};

/* ---- editor ---- */
let draft = null;
const drawTypes = () => { $('reType').innerHTML = chips('type', TYPES, key => key === draft.type); };
export const editRecipe = (recipe, name = '') => {
  draft = { id: crypto.randomUUID(), createdAt: Date.now(), items: [], steps: [], ...recipe, type: recipe ? typeOf(recipe) : type || 'prato' };
  $('reT').textContent = recipe ? 'Editar receita' : 'Nova receita';
  $('reName').value = recipe?.name || name;
  $('reServes').value = draft.serves || '';
  $('reMinutes').value = draft.minutes || '';
  $('reItems').value = draft.items.map(ingredientLine).join('\n');
  $('reSteps').value = draft.steps.join('\n');
  $('reLink').value = draft.link || '';
  $('reNotes').value = draft.notes || '';
  $('reFreezes').checked = !!draft.freezes;
  $('reDel').hidden = !recipe;
  drawTypes();
  openSheet('recEditDlg');
};
const saveRecipe = e => {
  e.preventDefault();
  const name = $('reName').value.trim();
  if (!name) { $('reName').focus(); return; }
  const kept = new Map(draft.items.map(x => [ingredientLine(x), x])); // linha que não mudou continua como estava
  put('recipes', {
    ...draft, name,
    serves: parseInt($('reServes').value, 10) || null, minutes: parseInt($('reMinutes').value, 10) || null,
    items: parseLines($('reItems').value).map(line => kept.get(line) || parseIngredient(line)), steps: parseLines($('reSteps').value),
    link: $('reLink').value.trim(), notes: $('reNotes').value.trim(), freezes: $('reFreezes').checked,
  });
  closeSheet('recEditDlg');
  toast('Receita salva');
};
const removeRecipe = () => {
  const original = find('recipes', draft.id);
  closeSheet('recEditDlg');
  remove('recipes', original.id);
  toast('Receita excluída', () => put('recipes', original));
};

export const setUpRecipes = () => {
  $('rcQ').addEventListener('input', renderRecipes);
  onAction($('rcBook'), { type: key => { type = key; renderRecipes(); }, openRecipe });
  onAction($('recDlg'), { portions: n => changePortions(Number(n)) });
  $('rvPlan').onclick = openSlot;
  $('rvEdit').onclick = () => { closeSheet('recDlg'); editRecipe(open); };
  $('rpForm').addEventListener('submit', saveSlot);
  onAction($('rpForm'), { day: day => { slot.day = day; drawSlot(); }, meal: meal => { slot.meal = meal; drawSlot(); } });
  $('reForm').addEventListener('submit', saveRecipe);
  $('reDel').onclick = removeRecipe;
  onAction($('reType'), { type: key => { draft.type = key; drawTypes(); } });
};
