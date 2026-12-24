// Plano alimentar: ingredientes, cardápio da semana e o que vai para a geladeira ou o freezer.
// Nada aqui lê a tela nem o armazenamento: tudo recebe os ingredientes, o cardápio e as preferências.
import { addDays, mondayOf, parseYmd } from './dates.js';
import { guessCategory } from './groceries.js';
import { isComplete, pluralUnit, shoppingNames, typeForMeal, typeOf } from './recipes.js';
import { fold } from './text.js';

export const GROUPS = [
  ['prot', 'Carnes e proteínas'], ['carb', 'Arroz, massas e raízes'], ['leg', 'Feijões e grãos'], ['verd', 'Legumes para cozinhar'],
  ['sal', 'Salada crua'], ['fruta', 'Frutas'], ['cafe', 'Café da manhã e lanche'],
];
export const MEALS = [['cafe', 'Café'], ['almoco', 'Almoço'], ['lanche', 'Lanche'], ['jantar', 'Jantar']];
export const mealName = key => Object.fromEntries(MEALS)[key];
export const COOK_DAYS = [['sab', 'Sábado'], ['dom', 'Domingo']];
export const FRIDGE_DAYS = 3;
export const FREEZER_DAYS = 60;

const FREEZABLE_GROUPS = ['prot', 'carb', 'leg', 'verd'];
const GROUP_DEFAULTS = { prot: [150, 'g'], carb: [80, 'g'], leg: [40, 'g'], verd: [100, 'g'], sal: [80, 'g'], fruta: [1, 'un'], cafe: [1, 'un'] };
const GROUP_CATEGORY = { prot: 'acou', carb: 'merc', leg: 'merc', verd: 'horti', sal: 'horti', fruta: 'horti' };

// id, nome, grupo, quantidade crua por pessoa, unidade, congela, categoria em Compras, já marcado, preparo
const CATALOG = [
  ['frango', 'Peito de frango', 'prot', 150, 'g', 1, 'acou', 1, 'cozinhe na pressão e desfie, ou asse em cubos'],
  ['sobrecoxa', 'Sobrecoxa de frango', 'prot', 220, 'g', 1, 'acou', 0, 'asse até dourar e soltar do osso'],
  ['moida', 'Carne moída', 'prot', 150, 'g', 1, 'acou', 1, 'refogue com cebola e alho até secar a água'],
  ['panela', 'Carne de panela', 'prot', 170, 'g', 1, 'acou', 1, 'cozinhe na pressão até desmanchar, com molho'],
  ['porco', 'Lombo de porco', 'prot', 160, 'g', 1, 'acou', 0, 'asse e fatie com o caldo'],
  ['peixe', 'Filé de peixe', 'prot', 170, 'g', 1, 'acou', 0, 'asse em papel-alumínio'],
  ['linguica', 'Linguiça', 'prot', 120, 'g', 1, 'acou', 0, 'asse e corte em rodelas'],
  ['ovo', 'Ovo', 'prot', 2, 'un', 0, 'lat', 1],
  ['atum', 'Atum em lata', 'prot', 0.5, 'lata', 0, 'merc', 0],
  ['arroz', 'Arroz', 'carb', 60, 'g', 1, 'merc', 1, 'cozinhe soltinho'],
  ['macarrao', 'Macarrão', 'carb', 80, 'g', 1, 'merc', 1, 'tire 2 min antes do ponto e misture um pouco de molho'],
  ['batatadoce', 'Batata-doce', 'carb', 180, 'g', 1, 'horti', 1, 'asse em cubos'],
  ['batata', 'Batata inglesa', 'carb', 200, 'g', 1, 'horti', 0, 'faça purê, que congela melhor'],
  ['mandioca', 'Mandioca', 'carb', 180, 'g', 1, 'horti', 0, 'cozinhe até ficar macia'],
  ['cuscuz', 'Cuscuz', 'carb', 60, 'g', 0, 'merc', 0],
  ['feijao', 'Feijão', 'leg', 40, 'g', 1, 'merc', 1, 'cozinhe na pressão e tempere; congele com caldo'],
  ['feijaopreto', 'Feijão-preto', 'leg', 40, 'g', 1, 'merc', 0, 'cozinhe na pressão e tempere; congele com caldo'],
  ['lentilha', 'Lentilha', 'leg', 40, 'g', 1, 'merc', 0, 'cozinhe até ficar macia, com caldo'],
  ['graodebico', 'Grão-de-bico', 'leg', 40, 'g', 1, 'merc', 0, 'cozinhe na pressão e congele com um pouco de caldo'],
  ['cenoura', 'Cenoura', 'verd', 80, 'g', 1, 'horti', 1, 'ferva 4 min'],
  ['brocolis', 'Brócolis', 'verd', 100, 'g', 1, 'horti', 1, 'ferva 1 min'],
  ['abobrinha', 'Abobrinha', 'verd', 100, 'g', 1, 'horti', 1, 'ferva 2 min'],
  ['abobora', 'Abóbora', 'verd', 100, 'g', 1, 'horti', 0, 'ferva 3 min'],
  ['vagem', 'Vagem', 'verd', 80, 'g', 1, 'horti', 0, 'ferva 1 min'],
  ['couveflor', 'Couve-flor', 'verd', 100, 'g', 1, 'horti', 0, 'ferva 1 min'],
  ['chuchu', 'Chuchu', 'verd', 100, 'g', 1, 'horti', 0, 'ferva 1 min'],
  ['beterraba', 'Beterraba', 'verd', 80, 'g', 1, 'horti', 0, 'ferva 3 min'],
  ['alface', 'Alface', 'sal', 0.2, 'pé', 0, 'horti', 1],
  ['tomate', 'Tomate', 'sal', 100, 'g', 0, 'horti', 1],
  ['pepino', 'Pepino', 'sal', 80, 'g', 0, 'horti', 0],
  ['repolho', 'Repolho', 'sal', 60, 'g', 0, 'horti', 0],
  ['banana', 'Banana', 'fruta', 1, 'un', 0, 'horti', 1],
  ['maca', 'Maçã', 'fruta', 1, 'un', 0, 'horti', 1],
  ['laranja', 'Laranja', 'fruta', 1, 'un', 0, 'horti', 0],
  ['mamao', 'Mamão', 'fruta', 0.25, 'un', 0, 'horti', 0],
  ['manga', 'Manga', 'fruta', 0.5, 'un', 0, 'horti', 0],
  ['pao', 'Pão', 'cafe', 1, 'un', 0, 'pad', 1],
  ['aveia', 'Aveia', 'cafe', 30, 'g', 0, 'merc', 1],
  ['queijo', 'Queijo', 'cafe', 30, 'g', 0, 'lat', 1],
  ['iogurte', 'Iogurte', 'cafe', 1, 'pote', 0, 'lat', 0],
  ['tapioca', 'Goma de tapioca', 'cafe', 50, 'g', 0, 'merc', 0],
  ['leite', 'Leite', 'cafe', 200, 'ml', 0, 'lat', 0],
].map(([id, name, group, qty, unit, freezes, cat, on, how = '']) => ({ id, name, group, qty, unit, freezes: !!freezes, cat, on: !!on, how }));

/** Só o que a pessoa mudou ou criou fica salvo; o resto vem do catálogo. */
export const mergeFoods = own => {
  const byId = new Map(own.map(x => [x.id, x]));
  const known = CATALOG.map(x => ({ ...x, ...byId.get(x.id) }));
  return [...known, ...own.filter(x => !CATALOG.some(c => c.id === x.id))].filter(x => !x.gone);
};
export const indexFoods = foods => new Map(foods.map(x => [x.id, x]));

const GROUP_WORDS = Object.entries({
  prot: 'frango carne peixe porco ovo linguica atum sardinha tilapia bife figado costela salsicha tofu patinho acem alcatra camarao presunto',
  carb: 'arroz macarrao massa batata mandioca macaxeira aipim cuscuz inhame cara nhoque polenta farofa quinoa espaguete',
  leg: 'feijao lentilha ervilha soja fava',
  verd: 'cenoura brocolis abobrinha abobora vagem couve chuchu beterraba berinjela quiabo espinafre jilo milho repolho pimentao cebola',
  sal: 'alface tomate pepino rucula agriao rabanete salada',
  fruta: 'banana maca laranja mamao manga uva melancia melao abacaxi morango pera goiaba abacate tangerina mexerica kiwi',
  cafe: 'pao aveia queijo iogurte tapioca leite granola biscoito bolo requeijao manteiga cafe torrada bolacha castanha amendoim',
}).map(([group, words]) => [group, words.split(' ')]);
export const guessGroup = name => {
  const words = fold(name).split(/[\s-]+/);
  return GROUP_WORDS.find(([, list]) => words.some(w => list.includes(w) || list.includes(w.replace(/s$/, ''))))?.[0] ?? null;
};

export const groupFields = (group, name) => {
  const [qty, unit] = GROUP_DEFAULTS[group];
  return { group, qty, unit, freezes: FREEZABLE_GROUPS.includes(group), cat: GROUP_CATEGORY[group] || guessCategory(name) };
};
const sameName = (a, b) => a === b || `${a}s` === b || a === `${b}s`;
/** "cuscuz, jiló e pitaya": marca os conhecidos e cria os novos. `unsure` são os que precisam de conferência do grupo. */
export const parseFoods = (text, own) => {
  const foods = mergeFoods(own);
  const unsure = [];
  const items = text.split(/\s*(?:[,;\n]|\s+e\s+)\s*/i).map(s => s.trim()).filter(Boolean).map(raw => {
    const known = [...foods, ...CATALOG].find(x => sameName(fold(x.name), fold(raw)) || x.id === fold(raw));
    if (known) return { ...known, on: true, gone: false };
    const group = guessGroup(raw);
    const name = raw.replace(/^./, c => c.toUpperCase());
    const item = { id: crypto.randomUUID(), name, ...groupFields(group || 'prot', name), on: true, how: '', createdAt: Date.now() };
    if (!group) unsure.push(item);
    return item;
  });
  return { items, unsure };
};

/* ---- cardápio ---- */
export const isMainMeal = meal => meal === 'almoco' || meal === 'jantar';
const FIRST_WEEK = '2026-01-05';
const daysBetween = (from, to) => Math.round((parseYmd(to) - parseYmd(from)) / 86400000);
const lower = s => s.charAt(0).toLowerCase() + s.slice(1);
export const joinNames = foods => foods.map((x, i) => (i ? lower(x.name) : x.name)).join(', ');
export const partsOf = (meal, index) => (meal.parts || []).map(id => index.get(id)).filter(Boolean);
export const mealTitle = (meal, index) => meal.custom || joinNames(partsOf(meal, index)) || 'Escolher';

// Receitas da semana, por refeição: { dia da semana: número da receita }. O prato do jantar volta no almoço seguinte.
const RECIPE_DAYS = { jantar: { 0: 0, 2: 1, 4: 2 }, almoco: { 1: 0, 3: 1, 5: 2 }, cafe: { 2: 0, 6: 1 }, lanche: { 3: 0, 5: 1 } };
const RECIPES_PER_WEEK = { prato: 3, cafe: 2, lanche: 2 };
/** Sugestão da semana: algumas receitas guardadas e, no resto, poucos pratos repetidos, para cozinhar uma vez só. Cada semana, e cada `turn` da mesma semana, começa em outro ponto. */
export const suggestWeek = (week, foods, settings, recipes = [], turn = 0) => {
  const chosen = foods.filter(x => x.on);
  const shift = Math.round(daysBetween(FIRST_WEEK, week) / 7) + turn;
  const group = key => chosen.filter(x => x.group === key);
  const rotate = (list, max) => list.map((_, i) => list[(((i + shift) % list.length) + list.length) % list.length]).slice(0, max);
  const at = (list, i) => list[i % list.length]?.id;

  const batchProteins = rotate(group('prot').filter(x => x.freezes), 3);
  const freshProteins = rotate(group('prot').filter(x => !x.freezes), 2);
  const vegetables = rotate(group('verd'), 3);
  const beans = rotate(group('leg'), 2);
  const carbs = group('carb');
  const rice = carbs.find(x => x.id === 'arroz') || carbs[0];
  const otherCarbs = rotate(carbs.filter(x => x !== rice), 2);
  const [salads, fruits, breakfast] = ['sal', 'fruta', 'cafe'].map(group);

  const recipeFor = (meal, day) => {
    const type = typeForMeal(meal);
    const list = recipes.filter(x => typeOf(x) === type && isComplete(x));
    const number = RECIPE_DAYS[meal][day];
    return number < list.length ? list[(((shift * RECIPES_PER_WEEK[type] + number) % list.length) + list.length) % list.length] : null;
  };

  const meals = Array.from({ length: 7 }, (_, i) => {
    const bean = at(beans, i > 3 ? 1 : 0);
    const cookedFresh = freshProteins.length > 0 && (i === 2 || i === 5 || !batchProteins.length);
    const dinnerCarb = otherCarbs.length && i % 2 === 0 ? at(otherCarbs, i / 2) : rice?.id;
    const parts = {
      cafe: [at(breakfast, i * 2), at(breakfast, i * 2 + 1), at(fruits, i)],
      almoco: [batchProteins.length ? at(batchProteins, i) : at(freshProteins, i), rice?.id, bean, at(vegetables, i), at(salads, i)],
      lanche: [at(fruits, i + 1), at(breakfast, i * 2 + 2)],
      jantar: [cookedFresh ? at(freshProteins, i) : at(batchProteins, i + 1), dinnerCarb, dinnerCarb === rice?.id ? bean : null, at(vegetables, i + 1)],
    };
    return MEALS.map(([meal]) => {
      const recipe = recipeFor(meal, i);
      return { day: addDays(week, i), meal, serves: settings.people, parts: recipe ? [recipe.id] : [...new Set(parts[meal].filter(Boolean))] };
    });
  }).flat();
  return { id: week, week, meals, turn, done: {}, createdAt: Date.now() };
};
/** Sem cardápio salvo para agora, o app já abre na semana que vem. */
export const defaultWeek = (plans, today) => {
  const current = mondayOf(today);
  return plans.some(p => p.id === current) ? current : addDays(current, 7);
};

/* ---- dia de cozinhar ---- */
export const cookingDay = (week, settings) => addDays(week, settings.cook === 'sab' ? -2 : -1);
export const storageFor = (day, week, settings) => (daysBetween(cookingDay(week, settings), day) <= FRIDGE_DAYS ? 'geladeira' : 'freezer');
/** O que da refeição sai pronto do dia de cozinhar; o resto se faz na hora. */
export const batchParts = (meal, index, settings) =>
  (meal.custom || !isMainMeal(meal.meal) || !settings.meals.includes(meal.meal) ? [] : partsOf(meal, index).filter(x => x.freezes));

const MEAL_WORDS = { cafe: 'cafe', almoco: 'almoco', lanche: 'lanche', jantar: 'jantar', janta: 'jantar' };
/** "jantar omelete" ou "café da manhã: tapioca" vira a refeição e o prato; sem a refeição no começo, null. */
export const parseMealEntry = text => {
  const m = /^(\S+?):?\s+(?:da manhã:?\s+)?(.+)$/i.exec(text.trim());
  const meal = m && MEAL_WORDS[fold(m[1])];
  return meal ? { meal, what: m[2].replace(/^./, c => c.toUpperCase()) } : null;
};

const countFoods = foods => {
  const totals = new Map();
  for (const food of foods) totals.set(food.id, { food, times: (totals.get(food.id)?.times || 0) + 1 });
  return [...totals.values()];
};
export const formatQty = (amount, unit) => {
  if (!amount) return '';
  if (unit === 'g' || unit === 'ml') {
    if (amount < 1000) return `${amount < 50 ? Math.ceil(amount) : Math.ceil(amount / 50) * 50} ${unit}`;
    return `${(Math.ceil(amount / 100) / 10).toLocaleString('pt-BR')} ${unit === 'g' ? 'kg' : 'litros'}`;
  }
  const n = Math.ceil(amount - 1e-9);
  return `${n} ${pluralUnit(unit, n)}`;
};
const totalQty = ({ food, times }, people) => formatQty((food.qty || 0) * times * people, food.unit);

export const cookingBatch = (plan, index, settings) => {
  const boxes = new Map();
  const cooked = [];
  for (const meal of plan.meals) {
    const parts = batchParts(meal, index, settings);
    if (!parts.length) continue;
    cooked.push(...parts);
    const place = storageFor(meal.day, plan.week, settings);
    const key = `${place}:${parts.map(x => x.id).sort().join('+')}`;
    const box = boxes.get(key) || { name: joinNames(parts), place, count: 0 };
    box.count += settings.people;
    boxes.set(key, box);
  }
  const list = [...boxes.values()];
  const total = place => list.filter(b => b.place === place).reduce((sum, b) => sum + b.count, 0);
  return {
    boxes: list,
    fridge: total('geladeira'),
    freezer: total('freezer'),
    foods: countFoods(cooked).map(x => ({ food: x.food, portions: x.times * settings.people, qty: totalQty(x, settings.people) })),
  };
};

const describeCooking = foods => foods.map(x => `${lower(x.name)} (${x.how || 'cozinhe como você costuma'})`).join('; ');
/** Passos [chave, texto]; a chave guarda o que já foi feito. */
export const cookingSteps = batch => {
  const foods = batch.foods.map(x => x.food);
  if (!foods.length) return [];
  const group = key => foods.filter(x => x.group === key);
  const soak = group('leg').filter(x => /feijao|grao/.test(fold(x.name)));
  const vegetables = group('verd');
  return [
    group('receita').length && ['receita', `Receitas: ${joinNames(group('receita'))}. Abra cada uma em Receitas.`],
    soak.length && ['molho', `Na véspera: ponha ${soak.map(x => lower(x.name)).join(' e ')} de molho.`],
    ...[['leg', 'Feijões e grãos'], ['prot', 'Carnes e proteínas'], ['carb', 'Acompanhamentos']]
      .map(([key, name]) => group(key).length && [key, `${name}: ${describeCooking(group(key))}.`]),
    vegetables.length && ['verd', `Legumes: ${describeCooking(vegetables)}. Depois, 2 min em água gelada e escorra bem.`],
    ['esfria', 'Divida em potes rasos para esfriar rápido. Tudo na geladeira ou no freezer em até 2 horas.'],
    ['pote', 'Monte as marmitas da lista abaixo, com um dedo de folga no pote. Escreva o nome e a data.'],
  ].filter(Boolean);
};

/* ---- compras ---- */
const PANTRY_UNITS = /^(?:colher|pitada|punhado|fio|dose|raminho|ramo|folha)/; // ninguém compra "2 colheres de azeite": vai só o nome
const LARGE_UNITS = { kg: ['g', 1000], l: ['ml', 1000] };
/** O que a semana pede: a receita abre em ingredientes, ajustados para quem vai comer. Sem rendimento informado, conta uma receita só. */
const needsOf = (foods, people) => {
  const wholeRecipes = new Set();
  return foods.flatMap(food => {
    const { recipe } = food;
    if (!recipe) return { name: food.name, qty: (food.qty || 0) * people, unit: food.unit, cat: food.cat };
    if (!recipe.serves && wholeRecipes.has(recipe.id)) return [];
    wholeRecipes.add(recipe.id);
    const times = recipe.serves ? people / recipe.serves : 1;
    return (recipe.items || []).flatMap(({ name, qty, unit }) => shoppingNames(name, qty)
      .map(item => ({ name: item, qty: (qty || 0) * times, unit, cat: guessCategory(item) })));
  });
};
const singular = name => fold(name).split(/\s+/).map(w => w.replace(/[oa]es$/, 'ao').replace(/s$/, '')).join(' ');

export const shoppingFor = (plan, index, settings) => {
  const needs = new Map();
  const wanted = plan.meals.filter(m => !m.custom && settings.meals.includes(m.meal)).flatMap(m => partsOf(m, index));
  for (const { name, qty, unit, cat } of needsOf(wanted, settings.people)) {
    const key = singular(name);
    const need = needs.get(key) || { name, cat: cat || guessCategory(name), totals: new Map() };
    needs.set(key, need);
    if (!qty || PANTRY_UNITS.test(unit)) continue;
    const [base, factor] = LARGE_UNITS[unit] || [unit || 'un', 1];
    need.totals.set(base, (need.totals.get(base) || 0) + qty * factor);
  }
  return [...needs.values()].map(({ name, cat, totals }) => ({ name, qty: [...totals].map(([unit, amount]) => formatQty(amount, unit)).join(' + '), cat }));
};

const FROM_PLAN = 'comida';
/** Junta com a lista atual: atualiza o que veio do plano e não mexe no que a pessoa escreveu. */
export const mergeIntoShopping = (needed, shop) => {
  const items = [];
  let kept = 0;
  for (const need of needed) {
    const existing = shop.find(x => !x.done && fold(x.name) === fold(need.name));
    if (existing && existing.src !== FROM_PLAN) { kept += 1; continue; }
    items.push(existing ? { ...existing, qty: need.qty } : { id: crypto.randomUUID(), done: false, createdAt: Date.now(), src: FROM_PLAN, ...need });
  }
  return { items, kept };
};
