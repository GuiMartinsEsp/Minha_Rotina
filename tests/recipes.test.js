import test from 'node:test';
import assert from 'node:assert/strict';
import { ingredientLine, itemAmount, parseIngredient, recipeAsFood, searchRecipes, shoppingName } from '../js/domain/recipes.js';
import { cookingBatch, indexFoods, mealTitle, mergeFoods, parseMealEntry, shoppingFor, suggestWeek } from '../js/domain/meals.js';

const WEEK = '2026-12-28';
const settings = { people: 2, cook: 'dom', meals: ['cafe', 'almoco', 'lanche', 'jantar'] };
const foods = mergeFoods([]);
const recipe = (id, extra = {}) => ({ id, name: `Receita ${id}`, type: 'prato', serves: 4, items: ['1 kg de frango', '2 ovos', '1 cebola'].map(parseIngredient), steps: ['Cozinhe'], ...extra });

test('lê as quantidades do jeito que vêm nas receitas', () => {
  const read = text => { const { qty, unit, name } = parseIngredient(text); return [qty, unit, name]; };
  assert.deepEqual(read('500 g de peito de frango'), [500, 'g', 'Peito de frango']);
  assert.deepEqual(read('500g de frango'), [500, 'g', 'Frango']);
  assert.deepEqual(read('- 1 e 1/2 xícara (chá) de leite'), [1.5, 'xícara', 'Leite']);
  assert.deepEqual(read('½ colher de chá de sal'), [0.5, 'colher de chá', 'Sal']);
  assert.deepEqual(read('2 colheres (sopa) de azeite'), [2, 'colher de sopa', 'Azeite']);
  assert.deepEqual(read('3 dentes de alho'), [3, 'dente', 'Alho']);
  assert.deepEqual(read('2 ovos'), [2, '', 'Ovos']);
  assert.deepEqual(read('2 limões'), [2, '', 'Limões']);
  assert.deepEqual(read('Sal a gosto'), [null, '', 'Sal a gosto']);
  assert.deepEqual(read('meio quilo de polvilho doce'), [0.5, 'kg', 'Polvilho doce']);
  assert.deepEqual(read('1/3 de xícara de azeite'), [1 / 3, 'xícara', 'Azeite']);
  assert.deepEqual(read('200-250g de farinha'), [250, 'g', 'Farinha (de 200 a 250)']);
  assert.equal(parseIngredient('Massa: 2 xícaras de farinha').part, 'Massa');
});
test('abrir e salvar no editor não muda a receita', () => {
  for (const line of ['500 g de peito de frango', '1 e ½ xícara de leite', 'Massa: 2 xícaras de farinha', '⅓ xícara de aveia', '2 ovos', '2 colheres de sopa de azeite', '1,2 kg de abóbora', 'Sal a gosto']) {
    const item = parseIngredient(line);
    assert.equal(ingredientLine(item), line);
    assert.deepEqual([parseIngredient(ingredientLine(item)).unit, parseIngredient(ingredientLine(item)).name], [item.unit, item.name]);
  }
  assert.equal(itemAmount({ qty: 1, unit: 'xícara' }, 0.5), '½ xícara');
});
test('nome para o mercado, sem o preparo', () => {
  const names = { 'Cebola picadinha (opcional)': 'Cebola', 'Suco de 1/2 limão': 'Limão', 'Azeite ou óleo para finalizar': 'Azeite', 'Água fervente': '', 'Carne em cubos': 'Carne', 'Sal a gosto': 'Sal', 'Água tônica para completar': 'Água tônica' };
  for (const [name, expected] of Object.entries(names)) assert.equal(shoppingName(name), expected);
});
test('a sugestão põe até 3 pratos na semana: no jantar e, no dia seguinte, no almoço', () => {
  for (let n = 0; n <= 5; n += 1) {
    const recipes = Array.from({ length: n }, (_, i) => recipe(`r${i}`));
    const { meals } = suggestWeek(WEEK, foods, settings, recipes);
    assert.equal(meals.length, 28);
    assert.ok(meals.every(m => m.parts.length));
    const used = key => meals.filter(m => m.meal === key && m.parts[0]?.match(/^r\d/)).map(m => m.parts[0]);
    assert.equal(new Set(used('jantar')).size, Math.min(3, n));
    assert.deepEqual(used('almoco'), used('jantar'));
    assert.deepEqual([...used('cafe'), ...used('lanche')], []);
  }
});
test('montar outra semana troca os pratos, e receita sem preparo fica de fora', () => {
  const recipes = [...Array.from({ length: 6 }, (_, i) => recipe(`r${i}`)), recipe('link', { steps: [] })];
  const dinners = turn => suggestWeek(WEEK, foods, settings, recipes, turn).meals.filter(m => m.meal === 'jantar').map(m => m.parts[0]).filter(id => id.startsWith('r'));
  assert.equal(new Set([...dinners(0), ...dinners(1)]).size, 6);
  assert.ok(![0, 1, 2, 3].some(t => suggestWeek(WEEK, foods, settings, recipes, t).meals.some(m => m.parts.includes('link'))));
});
test('busca no nome, nos ingredientes e nas observações, sem depender de acento', () => {
  const recipes = [recipe('a', { name: 'Sopa', items: [{ name: 'Abóbora' }] }), recipe('b', { name: 'Bolo', type: 'doce', notes: 'Fica melhor no café da manhã.' })];
  assert.deepEqual(searchRecipes(recipes, 'abobora').map(x => x.id), ['a']);
  assert.deepEqual(searchRecipes(recipes, 'manha').map(x => x.id), ['b']);
  assert.deepEqual(searchRecipes(recipes, '', 'doce').map(x => x.id), ['b']);
});
test('compras: abre a receita, ajusta as porções e soma com o resto do cardápio', () => {
  const items = ['1 kg de peito de frango', '4 ovos', '2 colheres de sopa de azeite', 'Sal a gosto'].map(parseIngredient);
  const index = indexFoods([...foods, recipeAsFood(recipe('x', { items }))]);
  const plan = { week: WEEK, meals: [{ day: WEEK, meal: 'almoco', parts: ['x', 'arroz'] }, { day: WEEK, meal: 'jantar', parts: ['frango', 'ovo'] }] };
  assert.equal(mealTitle(plan.meals[0], index), 'Receita x, arroz');
  assert.deepEqual(shoppingFor(plan, index, settings).map(x => [x.name, x.qty]),
    [['Peito de frango', '800 g'], ['Ovos', '6 un'], ['Azeite', ''], ['Sal', ''], ['Arroz', '150 g']]);
  const unknown = indexFoods([recipeAsFood(recipe('x', { serves: null, items }))]);
  const twice = { week: WEEK, meals: ['almoco', 'jantar'].map(meal => ({ day: WEEK, meal, parts: ['x'] })) };
  assert.equal(shoppingFor(twice, unknown, settings)[0].qty, '1 kg'); // sem rendimento informado, uma receita só
});
test('receita que congela vira marmita; a que não congela é feita na hora; a apagada some do prato', () => {
  const plan = { week: WEEK, meals: [{ day: WEEK, meal: 'almoco', parts: ['a'] }, { day: WEEK, meal: 'jantar', parts: ['b'] }] };
  const batch = cookingBatch(plan, indexFoods([recipeAsFood(recipe('a', { freezes: true })), recipeAsFood(recipe('b'))]), settings);
  assert.deepEqual(batch.boxes.map(b => [b.name, b.count]), [['Receita a', 2]]);
  assert.equal(mealTitle(plan.meals[0], indexFoods(foods)), 'Escolher');
});
test('refeição escrita no campo de baixo', () => {
  assert.deepEqual(parseMealEntry('jantar omelete de queijo'), { meal: 'jantar', what: 'Omelete de queijo' });
  assert.deepEqual(parseMealEntry('Café da manhã: tapioca'), { meal: 'cafe', what: 'Tapioca' });
  assert.equal(parseMealEntry('pizza'), null);
});
