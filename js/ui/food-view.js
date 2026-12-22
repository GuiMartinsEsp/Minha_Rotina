import { addDays, formatDate, inlineDate, mondayOf, today } from '../domain/dates.js';
import {
  batchParts, COOK_DAYS, cookingBatch, cookingDay, cookingSteps, FREEZER_DAYS, GROUPS, joinNames, mealName, MEALS, mealTitle, parseFoods,
  partsOf, storageFor, suggestWeek,
} from '../domain/meals.js';
import { parseGroceries } from '../domain/groceries.js';
import { plural } from '../domain/text.js';
import { data, find, put, putAll, remove, removeAll, setBlock } from '../store.js';
import { $, esc, onAction } from './dom.js';
import { openFood, openMeal, openMealShopping } from './food-sheets.js';
import { currentPlan, currentWeek, foodIndex, foods, isPlanSaved, moveWeek, savePlan, settings } from './food-state.js';
import { icon } from './icons.js';
import { chips } from './pickers.js';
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

/* ---- semana ---- */
const mealRow = (plan, i, index) => {
  const meal = plan.meals[i];
  const ready = batchParts(meal, index, settings());
  const fresh = ready.length ? partsOf(meal, index).filter(x => !x.freezes) : [];
  return `<button type="button" class="meal" data-open-meal="${i}"><span class="when">${mealName(meal.meal)}</span>
    <span class="what">${esc(mealTitle(meal, index))}${fresh.length ? `<small>Na hora: ${esc(joinNames(fresh).toLowerCase())}</small>` : ''}</span>
    ${ready.length ? placeTag(storageFor(meal.day, plan.week, settings())) : ''}</button>`;
};
const dayCard = (plan, day, index) => {
  const rows = settings().meals.length && MEALS.filter(([key]) => settings().meals.includes(key))
    .map(([key]) => plan.meals.findIndex(m => m.day === day && m.meal === key)).filter(i => i >= 0);
  const weekday = formatDate(day, { weekday: 'long' }).replace(/^./, c => c.toUpperCase());
  return `<h2${day === today() ? ' class="now-day"' : ''}>${weekday}, ${shortDay(day)}</h2><div class="grp">${rows.map(i => mealRow(plan, i, index)).join('')}</div>`;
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
const weekScreen = () => {
  const plan = currentPlan();
  const index = foodIndex();
  const actions = isPlanSaved()
    ? '<div class="fbtns"><button type="button" class="wide" data-shop-plan>Montar compras</button><button type="button" class="wide quiet" data-redo-plan>Refazer cardápio</button></div>'
    : '<p class="empty hint">Sugestão feita com os ingredientes marcados. Toque numa refeição para trocar.</p><button type="button" class="wide" data-keep-plan>Usar este cardápio</button>';
  return thawNotice(index) + weekBar() + actions + Array.from({ length: 7 }, (_, i) => dayCard(plan, addDays(plan.week, i), index)).join('');
};

/* ---- congelar ---- */
const stockRow = x => {
  const limit = addDays(x.frozenAt, FREEZER_DAYS);
  return `<div class="fline"><span>${esc(x.name)}<small${limit < addDays(today(), 7) ? ' class="soon"' : ''}>Use até ${shortDay(limit)}</small></span>
    <button type="button" class="step" data-use-frozen="${esc(x.id)}" aria-label="Usei uma: ${esc(x.name)}">−</button><b>${Number(x.count)}</b>
    <button type="button" class="step" data-add-frozen="${esc(x.id)}" aria-label="Mais uma: ${esc(x.name)}">+</button></div>`;
};
const batchSection = () => {
  const plan = currentPlan();
  const batch = cookingBatch(plan, foodIndex(), settings());
  if (!batch.foods.length) return '<p class="empty hint">Marque carnes, acompanhamentos ou legumes em Ingredientes para montar as marmitas.</p>';
  const done = plan.done || {};
  const store = plan.stocked
    ? '<p class="empty hint">As marmitas desta semana já entraram no estoque, abaixo.</p>'
    : `<button type="button" class="wide" data-stock-batch>Já congelei: guardar ${batch.freezer} no freezer</button>`;
  return `<p class="empty hint">Cozinhar uma vez: ${formatDate(cookingDay(plan.week, settings()), { weekday: 'long' })}, ${inlineDate(cookingDay(plan.week, settings()))}.${isPlanSaved() ? '' : ' Este ainda é o cardápio sugerido.'}</p>
  <div class="fnum"><div><b>${batch.fridge}</b>na geladeira, para os primeiros dias</div><div class="freezer"><b>${batch.freezer}</b>no freezer, para o resto da semana</div></div>
  ${heading('Quanto cozinhar (peso cru)')}<div class="grp">${batch.foods.map(x => `<div class="fline"><span>${esc(x.food.name)}<small>${plural(x.portions, 'porção', 'porções')}</small></span><b>${esc(x.qty)}</b></div>`).join('')}</div>
  ${heading('Passo a passo')}<div class="grp">${cookingSteps(batch).map(([key, text]) => `<button type="button" class="fstep${done[key] ? ' done' : ''}" data-toggle-step="${key}" aria-pressed="${!!done[key]}"><span class="chk"><i>${icon('check')}</i></span><span class="nm">${esc(text)}</span></button>`).join('')}</div>
  ${heading('Marmitas para montar')}<div class="grp">${batch.boxes.map(b => `<div class="fline"><span>${b.count}x ${esc(b.name)}</span>${placeTag(b.place)}</div>`).join('')}</div>
  ${batch.freezer ? store : ''}`;
};
const RULES = `<details class="card rules"><summary>Regras para congelar sem erro</summary>
  <p>Comida pronta vai para a geladeira em até 2 horas depois do fogo, em potes rasos. Na geladeira, coma em até 3 dias. No freezer, o app conta 60 dias.</p>
  <p>Descongele na geladeira, de um dia para o outro, ou no micro-ondas. Esquente até sair vapor no meio. Não congele de novo o que já descongelou.</p>
  <p>Não congele ovo cozido nem salada crua. Batata inglesa vai melhor como purê, e macarrão, um pouco antes do ponto.</p>
  <p>Fontes: <a href="https://www.mayoclinic.org/healthy-lifestyle/nutrition-and-healthy-eating/expert-answers/food-safety/faq-20058500" target="_blank" rel="noopener">Mayo Clinic</a> e <a href="https://prefeitura.pbh.gov.br/sites/default/files/estrutura-de-governo/smasac/2024/susan_babh_congelamento_2024-1.pdf" target="_blank" rel="noopener">Banco de Alimentos de Belo Horizonte</a>.</p></details>`;
const freezerScreen = () => {
  const stock = [...data.freezer].sort((a, b) => a.frozenAt.localeCompare(b.frozenAt));
  return weekBar() + batchSection() + heading('No freezer agora')
    + (stock.length ? `<div class="grp">${stock.map(stockRow).join('')}</div>` : '<p class="empty">Nada guardado ainda. Para anotar algo já pronto, escreva aqui embaixo: "4 feijão".</p>') + RULES;
};

/* ---- ingredientes ---- */
let editing = false; // com "Mudar quantidades" ligado, tocar abre o ingrediente em vez de marcar
const ingredientsScreen = () => {
  const all = foods();
  const { people, cook, meals } = settings();
  return `<p class="empty hint">${editing ? 'Toque no ingrediente que quer mudar.' : 'O que está verde entra no plano. Desmarque o que você não come. Para pôr outros, escreva aqui embaixo, separados por vírgula.'}</p>
  <div class="fbtns"><button type="button" class="wide quiet" data-edit-foods>${editing ? 'Pronto' : 'Mudar quantidades'}</button><button type="button" class="wide quiet" data-clear-foods>Desmarcar tudo</button></div>
  ${GROUPS.map(([key, name]) => `<h2>${name}</h2><div class="opts foods">${chips('food', all.filter(x => x.group === key).map(x => [x.id, x.name]), id => all.some(x => x.id === id && x.on))}</div>`).join('')}
  <h2>Sua rotina</h2><div class="card stack">
   <div class="fset"><span>Pessoas que comem</span><span class="fcount"><button type="button" class="step" data-people="-1" aria-label="Menos uma pessoa">−</button><b>${people}</b><button type="button" class="step" data-people="1" aria-label="Mais uma pessoa">+</button></span></div>
   <div class="fset"><span>Dia de cozinhar</span><span class="opts">${chips('cook', COOK_DAYS, key => key === cook)}</span></div>
   <div class="fset"><span>Refeições no plano</span><span class="opts">${chips('meal', MEALS, key => meals.includes(key))}</span></div></div>
  ${isPlanSaved() ? '<p class="empty hint">Mudou os ingredientes? Em Semana, toque em Refazer cardápio.</p>' : '<button type="button" class="wide" data-food-tab="semana">Ver o cardápio da semana</button>'}`;
};

const SCREENS = { semana: weekScreen, congelar: freezerScreen, ingredientes: ingredientsScreen };
export const renderFood = () => {
  if (view.tab !== 'comida') return;
  document.querySelectorAll('#fdSeg button').forEach(b => b.setAttribute('aria-selected', b.dataset.foodTab === view.foodTab));
  $('fdMain').innerHTML = SCREENS[view.foodTab]();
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
  savePlan({ ...suggestWeek(old.week, foods(), settings()), ...(old.stocked && { stocked: true }) });
  toast('Cardápio refeito', () => put('mealplans', old));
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
  if (view.foodTab !== 'ingredientes') updateView({ foodTab: 'ingredientes' });
  if (unsure.length) openFood(unsure[0]);
  toast(unsure.length ? `Confira o grupo: ${unsure[0].name}` : `${items.length === 1 ? items[0].name : `${items.length} ingredientes`} no plano`);
};
const addFrozen = text => {
  const items = parseGroceries(text).map(x => ({ id: crypto.randomUUID(), name: x.name, count: Math.max(1, parseInt(x.qty, 10) || 1), frozenAt: today(), createdAt: Date.now() }));
  putAll('freezer', items);
  toast('Guardado no freezer', () => removeAll('freezer', items.map(x => x.id)));
};
/** O campo de baixo anota no freezer quando a pessoa está em Congelar; nas outras partes, inclui ingredientes. */
export const foodCapture = {
  get placeholder() { return view.foodTab === 'congelar' ? 'No freezer: ex. 4 feijão' : 'Ex.: frango, cuscuz, jiló'; },
  get label() { return view.foodTab === 'congelar' ? 'Anotar no freezer' : 'Adicionar ingredientes'; },
  capture: text => (view.foodTab === 'congelar' ? addFrozen(text) : addFoods(text)),
};

export const setUpFoodView = () => onAction($('vFood'), {
  foodTab: foodTab => { editing = false; updateView({ foodTab }); scrollTo({ top: 0 }); },
  moveWeek: n => moveWeek(Number(n)),
  openMeal: i => openMeal(Number(i)),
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
  people: n => saveSettings({ people: Math.min(MAX_PEOPLE, Math.max(1, settings().people + Number(n))) }),
  cook: cook => saveSettings({ cook }),
  meal: toggleMeal,
});
