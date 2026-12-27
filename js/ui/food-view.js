// Aba Nutri: cardápio do dia, preparo da semana e ajustes. As receitas ficam em recipes-view.js e o que tem em casa, em pantry-view.js.
import { addDays, formatDate, inlineDate, mondayOf, today } from '../domain/dates.js';
import {
  batchParts, COOK_DAYS, cookingBatch, cookingDay, cookingSteps, FREEZER_DAYS, GROUPS, joinNames, mealName, MEALS, mealTitle, parseFoods,
  parseMealEntry, partsOf, storageFor, suggestWeek,
} from '../domain/meals.js';
import { parseGroceries } from '../domain/groceries.js';
import { fold, plural } from '../domain/text.js';
import { data, find, put, putAll, remove, removeAll, setBlock } from '../store.js';
import { $, esc, onAction } from './dom.js';
import { missingItems, openFood, openMeal, openMealShopping } from './food-sheets.js';
import { currentDay, currentPlan, currentWeek, foodIndex, foods, goToMealDay, isPlanSaved, moveWeek, savePlan, settings } from './food-state.js';
import { onSwipe } from './gestures.js';
import { icon } from './icons.js';
import { addPantry, buyMissing, clearPantry, dropPantry, pantryScreen } from './pantry-view.js';
import { chips } from './pickers.js';
import { editRecipe, openRecipe } from './recipes-view.js';
import { toast } from './toast.js';
import { updateView, view } from './view-state.js';

const MAX_PEOPLE = 8;
const shortDay = s => formatDate(s, { day: 'numeric', month: 'short' }).replace('.', '');
const placeTag = place => `<span class="tag ${place}">${place === 'freezer' ? 'Freezer' : 'Geladeira'}</span>`;
const heading = (title, action = '') => `<div class="grp-h"><h2>${title}</h2>${action}</div>`;

const weekBar = () => {
  const week = currentWeek();
  const thisWeek = mondayOf(today());
  const name = { [thisWeek]: 'Esta semana', [addDays(thisWeek, 7)]: 'Próxima semana' }[week] || 'Semana';
  return `<div class="fweek"><button type="button" class="nav" data-move-week="-1" aria-label="Semana anterior">${icon('prev')}</button>
    <b>${name}<small>${shortDay(week)} a ${shortDay(addDays(week, 6))}</small></b>
    <button type="button" class="nav" data-move-week="1" aria-label="Próxima semana">${icon('next')}</button></div>`;
};

/** Lembra de passar para a geladeira o que será comido amanhã. */
const thawNotice = index => {
  const tomorrow = addDays(today(), 1);
  const plan = find('mealplans', mondayOf(tomorrow));
  const meals = (plan?.meals || []).filter(m => m.day === tomorrow && storageFor(m.day, plan.week, settings()) === 'freezer' && batchParts(m, index, settings()).length);
  if (!meals.length) return '';
  return `<div class="card thaw"><b>Passe do freezer para a geladeira hoje</b>${meals.map(m =>
    `<p>${mealName(m.meal)} de amanhã: ${esc(joinNames(batchParts(m, index, settings())))}</p>`).join('')}</div>`;
};
/* ---- cardápio ---- */
const MEAL_ICONS = { cafe: 'coffee', almoco: 'pot', lanche: 'apple', jantar: 'moon' };
/** De onde a refeição sai: marmita pronta, com o que falta fazer na hora. */
const mealNote = (plan, meal, index) => {
  const ready = batchParts(meal, index, settings());
  if (!ready.length) return '';
  const fresh = partsOf(meal, index).filter(x => !x.freezes);
  return `Marmita ${storageFor(meal.day, plan.week, settings()) === 'freezer' ? 'do freezer' : 'da geladeira'}${fresh.length ? `. Na hora: ${joinNames(fresh).toLowerCase()}` : ''}`;
};
const dish = (plan, i, index) => {
  const meal = plan.meals[i];
  const recipe = !meal.custom && partsOf(meal, index).find(x => x.recipe);
  const note = mealNote(plan, meal, index);
  return `<div class="dish m-${meal.meal}"><span class="pill">${icon(MEAL_ICONS[meal.meal])}</span>
    <button type="button" class="what" data-open-meal="${i}"><small>${mealName(meal.meal)}</small><b>${esc(mealTitle(meal, index))}</b>${note ? `<small>${esc(note)}</small>` : ''}</button>
    ${recipe ? `<button type="button" class="see" data-open-recipe="${esc(recipe.id)}" aria-label="Ver a receita: ${esc(recipe.name)}">${icon('book')}</button>` : ''}</div>`;
};
const linkRow = (action, iconName, title, detail) =>
  `<button type="button" class="adb" ${action}><span class="pill">${icon(iconName)}</span><span class="adt">${title}<small>${detail}</small></span><span class="chev">${icon('next')}</span></button>`;
const dayScreen = () => {
  const plan = currentPlan();
  const index = foodIndex();
  const dishes = MEALS.filter(([key]) => settings().meals.includes(key))
    .map(([key]) => plan.meals.findIndex(m => m.day === currentDay() && m.meal === key)).filter(i => i >= 0);
  const missing = missingItems().length;
  const { people } = settings();
  return `${thawNotice(index)}<div class="dishes">${dishes.map(i => dish(plan, i, index)).join('')}</div>
  ${isPlanSaved() ? '' : '<button type="button" class="wide" data-keep-plan>Usar esta semana</button><p class="empty hint">Por enquanto é só uma sugestão. Toque num prato para trocar.</p>'}
  <h2>Semana de ${shortDay(plan.week)} a ${shortDay(addDays(plan.week, 6))}</h2>
  ${linkRow('data-shop-plan', 'cart', 'Lista de compras', missing ? `${plural(missing, 'item falta', 'itens faltam')} na lista` : 'Tudo já está em Compras')}
  ${linkRow('data-redo-plan', 'swap', 'Montar outra semana', 'Troca os pratos dos sete dias')}
  ${linkRow('data-food-tab="ajustes"', 'tune', 'Ingredientes e ajustes', `${plural(people, 'pessoa', 'pessoas')}, cozinhar no ${Object.fromEntries(COOK_DAYS)[settings().cook].toLowerCase()}`)}`;
};

/* ---- preparo ---- */
const stockRow = x => {
  const limit = addDays(x.frozenAt, FREEZER_DAYS);
  return `<div class="fline"><span>${esc(x.name)}<small${limit < addDays(today(), 7) ? ' class="soon"' : ''}>Use até ${shortDay(limit)}</small></span>
    <button type="button" class="step" data-use-frozen="${esc(x.id)}" aria-label="Usei uma: ${esc(x.name)}">−</button><b>${Number(x.count)}</b>
    <button type="button" class="step" data-add-frozen="${esc(x.id)}" aria-label="Mais uma: ${esc(x.name)}">+</button></div>`;
};
/** Seção que abre e fecha; `openFolds` lembra quais estão abertas quando a tela é redesenhada. */
const openFolds = new Set(['fold-steps']);
const foldBox = (id, title, detail, body) =>
  `<details class="prep" id="${id}"${openFolds.has(id) ? ' open' : ''}><summary><span class="adt">${title}<small>${detail}</small></span><span class="chev">${icon('down')}</span></summary>${body}</details>`;
const batchSection = () => {
  const plan = currentPlan();
  const batch = cookingBatch(plan, foodIndex(), settings());
  if (!batch.foods.length) return '<p class="empty hint">Marque carnes, acompanhamentos ou legumes em Ingredientes e ajustes para montar as marmitas.</p>';
  const done = plan.done || {};
  const store = plan.stocked
    ? '<p class="empty hint">As marmitas desta semana já entraram no estoque, abaixo.</p>'
    : `<button type="button" class="wide" data-stock-batch>Já congelei: guardar ${batch.freezer} no freezer</button>`;
  const { fridge, freezer } = batch;
  return `<div class="fnum"><div><b>${fridge}</b>${fridge === 1 ? 'marmita' : 'marmitas'} na geladeira, para os primeiros dias</div><div class="freezer"><b>${freezer}</b>no freezer, para o resto da semana</div></div>
  <p class="empty hint">Cozinhe tudo de uma vez: ${formatDate(cookingDay(plan.week, settings()), { weekday: 'long' })}, ${inlineDate(cookingDay(plan.week, settings()))}.${isPlanSaved() ? '' : ' Este ainda é o cardápio sugerido.'}</p>
  ${foldBox('fold-qty', 'Quanto cozinhar', 'Peso cru', batch.foods.map(x => `<div class="fline"><span>${esc(x.food.name)}<small>${plural(x.portions, 'porção', 'porções')}</small></span><b>${esc(x.qty)}</b></div>`).join(''))}
  ${foldBox('fold-steps', 'Passo a passo', `${Object.values(done).filter(Boolean).length} de ${cookingSteps(batch).length} feitos`, cookingSteps(batch).map(([key, text]) => `<button type="button" class="fstep${done[key] ? ' done' : ''}" data-toggle-step="${key}" aria-pressed="${!!done[key]}"><span class="chk"><i>${icon('check')}</i></span><span class="nm">${esc(text)}</span></button>`).join(''))}
  ${foldBox('fold-boxes', 'Marmitas para montar', plural(fridge + freezer, 'pote', 'potes'), batch.boxes.map(b => `<div class="fline"><span>${b.count}x ${esc(b.name)}</span>${placeTag(b.place)}</div>`).join(''))}
  ${freezer ? store : ''}`;
};
const RULES = `<details class="card rules"><summary>Regras para congelar sem erro</summary>
  <p>Comida pronta vai para a geladeira em até 2 horas depois do fogo, em potes rasos. Na geladeira, coma em até 3 dias. No freezer, o app conta 60 dias.</p>
  <p>Descongele na geladeira, de um dia para o outro, ou no micro-ondas. Esquente até sair vapor no meio. Não congele de novo o que já descongelou.</p>
  <p>Não congele ovo cozido nem salada crua. Batata inglesa vai melhor como purê, e macarrão, um pouco antes do ponto.</p>
  <p>Fontes: <a href="https://www.mayoclinic.org/healthy-lifestyle/nutrition-and-healthy-eating/expert-answers/food-safety/faq-20058500" target="_blank" rel="noopener">Mayo Clinic</a> e <a href="https://prefeitura.pbh.gov.br/sites/default/files/estrutura-de-governo/smasac/2024/susan_babh_congelamento_2024-1.pdf" target="_blank" rel="noopener">Banco de Alimentos de Belo Horizonte</a>.</p></details>`;
const prepScreen = () => {
  const stock = [...data.freezer].sort((a, b) => a.frozenAt.localeCompare(b.frozenAt));
  return weekBar() + batchSection() + heading('No freezer agora')
    + (stock.length ? `<div class="grp">${stock.map(stockRow).join('')}</div>` : '<p class="empty">Nada guardado ainda. Para anotar algo já pronto, escreva aqui embaixo: "4 feijão".</p>') + RULES;
};

/* ---- ajustes ---- */
let editing = false; // com "Mudar quantidades" ligado, tocar abre o ingrediente em vez de marcar
const settingsScreen = () => {
  const all = foods();
  const { people, cook, meals } = settings();
  return `<button type="button" class="link" data-food-tab="cardapio">${icon('prev')}Voltar ao cardápio</button>
  <div class="card stack">
   <div class="fset"><span>Pessoas que comem</span><span class="fcount"><button type="button" class="step" data-people="-1" aria-label="Menos uma pessoa">−</button><b>${people}</b><button type="button" class="step" data-people="1" aria-label="Mais uma pessoa">+</button></span></div>
   <div class="fset"><span>Dia de cozinhar</span><span class="opts">${chips('cook', COOK_DAYS, key => key === cook)}</span></div>
   <div class="fset"><span>Refeições no plano</span><span class="opts">${chips('meal', MEALS, key => meals.includes(key))}</span></div></div>
  <h2>Ingredientes que você come</h2>
  <p class="empty">${editing ? 'Toque no ingrediente que quer mudar.' : `O que está verde entra no cardápio. Para pôr outros, escreva aqui embaixo, separados por vírgula.${isPlanSaved() ? ' Depois, toque em Montar outra semana.' : ''}`}</p>
  <div class="fbtns"><button type="button" class="wide quiet" data-edit-foods>${editing ? 'Pronto' : 'Mudar quantidades'}</button><button type="button" class="wide quiet" data-clear-foods>Desmarcar tudo</button></div>
  ${GROUPS.map(([key, name]) => `<h2>${name}</h2><div class="opts foods">${chips('food', all.filter(x => x.group === key).map(x => [x.id, x.name]), id => all.some(x => x.id === id && x.on))}</div>`).join('')}`;
};

const SCREENS = { cardapio: dayScreen, casa: pantryScreen, preparo: prepScreen, ajustes: settingsScreen };
export const renderFood = () => {
  if (view.tab !== 'nutri') return;
  document.querySelectorAll('#fdSeg button').forEach(b => b.setAttribute('aria-selected', b.dataset.foodTab === view.foodTab));
  $('fdMain').innerHTML = SCREENS[view.foodTab]?.() ?? '';
};

/* ---- ações ---- */
const saveSettings = patch => {
  const saved = isPlanSaved() && currentPlan();
  setBlock('foodcfg', { ...settings(), ...patch });
  if (saved && patch.people) savePlan(saved);
};
const toggleMeal = key => {
  const { meals } = settings();
  const next = meals.includes(key) ? meals.filter(x => x !== key) : [...meals, key];
  if (next.length) saveSettings({ meals: next });
};
const tapFood = id => {
  const food = foods().find(x => x.id === id);
  if (editing) openFood(food); else put('foods', { ...food, on: !food.on });
};
const clearFoods = () => {
  const marked = foods().filter(x => x.on);
  putAll('foods', marked.map(x => ({ ...x, on: false })));
  toast('Tudo desmarcado', () => putAll('foods', marked));
};
const redoPlan = () => {
  const old = currentPlan();
  savePlan({ ...suggestWeek(old.week, foods(), settings(), data.recipes, (old.turn || 0) + 1), ...(old.stocked && { stocked: true }) });
  toast('Semana nova montada', () => put('mealplans', old));
};
const stockBatch = () => {
  const plan = currentPlan();
  const boxes = cookingBatch(plan, foodIndex(), settings()).boxes.filter(b => b.place === 'freezer');
  putAll('freezer', boxes.map(b => ({ id: crypto.randomUUID(), name: b.name, count: b.count, frozenAt: today(), createdAt: Date.now() })));
  savePlan({ ...plan, stocked: true });
  toast('Marmitas guardadas no estoque');
};
const useFrozen = id => {
  const x = find('freezer', id);
  if (x.count > 1) { put('freezer', { ...x, count: x.count - 1 }); return; }
  remove('freezer', id);
  toast('Acabou essa', () => put('freezer', x));
};

const addFoods = text => {
  const { items, unsure } = parseFoods(text, data.foods);
  if (!items.length) return;
  putAll('foods', items);
  if (unsure.length) openFood(unsure[0]);
  toast(unsure.length ? `Confira o grupo: ${unsure[0].name}` : `${items.length === 1 ? items[0].name : `${items.length} ingredientes`} no plano`);
};
const addFrozen = text => {
  const items = parseGroceries(text).map(x => ({ id: crypto.randomUUID(), name: x.name, count: Math.max(1, parseInt(x.qty, 10) || 1), frozenAt: today(), createdAt: Date.now() }));
  putAll('freezer', items);
  toast('Guardado no freezer', () => removeAll('freezer', items.map(x => x.id)));
};
/** "jantar omelete" troca uma refeição do dia que está na tela; se o nome é de uma receita, entra a receita. */
const setMeal = text => {
  const entry = parseMealEntry(text);
  if (!entry) { toast('Comece pela refeição. Ex.: jantar omelete'); return; }
  const plan = currentPlan();
  const recipe = data.recipes.find(x => fold(x.name) === fold(entry.what));
  const next = { day: currentDay(), meal: entry.meal, parts: recipe ? [recipe.id] : [], ...(!recipe && { custom: entry.what }) };
  savePlan({ ...plan, meals: plan.meals.map(m => (m.day === next.day && m.meal === next.meal ? next : m)) });
  toast(`${mealName(entry.meal)}: ${entry.what}`, () => put('mealplans', plan));
};

/** O campo de baixo muda com a parte da aba. */
const CAPTURES = {
  cardapio: { placeholder: 'Ex.: jantar omelete', label: 'Trocar uma refeição do dia', capture: setMeal },
  receitas: { placeholder: 'Nome da receita nova', label: 'Escrever uma receita nova', capture: name => editRecipe(null, name), create: () => editRecipe(null), createLabel: 'Nova receita' },
  casa: { placeholder: 'Ex.: frango, batata, creme de leite', label: 'Adicionar o que tem em casa', capture: addPantry },
  preparo: { placeholder: 'No freezer: ex. 4 feijão', label: 'Anotar no freezer', capture: addFrozen },
  ajustes: { placeholder: 'Ex.: frango, cuscuz, jiló', label: 'Adicionar ingredientes', capture: addFoods },
};
export const foodCapture = () => CAPTURES[view.foodTab];

export const setUpFoodView = () => {
  onAction($('vFood'), {
    foodTab: foodTab => { editing = false; updateView({ foodTab }); scrollTo({ top: 0 }); },
    moveWeek: n => moveWeek(Number(n)),
    openMeal: i => openMeal(Number(i)),
    openRecipe,
    keepPlan: () => { savePlan(currentPlan()); toast('Cardápio salvo'); },
    redoPlan,
    shopPlan: openMealShopping,
    toggleStep: key => { const plan = currentPlan(); savePlan({ ...plan, done: { ...plan.done, [key]: !plan.done?.[key] } }); },
    stockBatch,
    useFrozen,
    addFrozen: id => { const x = find('freezer', id); put('freezer', { ...x, count: x.count + 1 }); },
    food: tapFood,
    editFoods: () => { editing = !editing; renderFood(); },
    clearFoods,
    dropPantry,
    buyMissing,
    clearPantry,
    people: n => saveSettings({ people: Math.min(MAX_PEOPLE, Math.max(1, settings().people + Number(n))) }),
    cook: cook => saveSettings({ cook }),
    meal: toggleMeal,
  });
  $('fdMain').addEventListener('toggle', e => { if (e.target.open) openFolds.add(e.target.id); else openFolds.delete(e.target.id); }, true);
  onSwipe($('fdMain'), n => { if (view.foodTab === 'cardapio') goToMealDay(addDays(currentDay(), n)); });
};
