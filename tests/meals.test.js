import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cookingBatch, cookingSteps, defaultWeek, formatQty, guessGroup, indexFoods, mergeFoods, mergeIntoShopping, parseFoods, shoppingFor, storageFor, suggestWeek,
} from '../js/domain/meals.js';

const WEEK = '2026-12-28';
const settings = { people: 2, cook: 'dom', meals: ['cafe', 'almoco', 'lanche', 'jantar'] };
const foods = mergeFoods([]);
const index = indexFoods(foods);

test('a semana sugerida tem quatro refeições por dia e só usa o que está marcado', () => {
  const plan = suggestWeek(WEEK, foods, settings);
  assert.equal(plan.meals.length, 28);
  assert.ok(plan.meals.every(m => m.parts.length && m.parts.every(id => index.get(id).on)));
});
test('sem nenhum ingrediente marcado a sugestão fica vazia, sem erro', () => {
  const none = foods.map(x => ({ ...x, on: false }));
  const plan = suggestWeek(WEEK, none, settings);
  assert.ok(plan.meals.every(m => m.parts.length === 0));
  assert.deepEqual(cookingSteps(cookingBatch(plan, indexFoods(none), settings)), []);
});
test('três dias de geladeira contados do dia de cozinhar, o resto no freezer', () => {
  assert.equal(storageFor('2026-12-30', WEEK, settings), 'geladeira');
  assert.equal(storageFor('2026-12-31', WEEK, settings), 'freezer');
  assert.equal(storageFor('2026-12-30', WEEK, { ...settings, cook: 'sab' }), 'freezer');
});
test('marmitas contam as pessoas e deixam de fora o que é feito na hora ou fora de casa', () => {
  const plan = { week: WEEK, meals: [
    { day: WEEK, meal: 'almoco', parts: ['frango', 'arroz', 'alface'] },
    { day: '2027-01-01', meal: 'almoco', parts: ['frango', 'arroz'] },
    { day: '2027-01-02', meal: 'almoco', parts: ['frango'], custom: 'na mãe' }] };
  const batch = cookingBatch(plan, index, settings);
  assert.deepEqual([batch.fridge, batch.freezer], [2, 2]);
  assert.deepEqual(batch.foods.map(x => [x.food.id, x.portions, x.qty]), [['frango', 4, '600 g'], ['arroz', 4, '250 g']]);
  assert.deepEqual(shoppingFor(plan, index, settings).map(x => x.name), ['Peito de frango', 'Arroz', 'Alface']);
});
test('ingredientes digitados: conhecidos são marcados e novos ganham grupo', () => {
  const { items, unsure } = parseFoods('cuscuz, jiló e pitaya', []);
  assert.deepEqual(items.map(x => [x.name, x.group, x.on]), [['Cuscuz', 'carb', true], ['Jiló', 'verd', true], ['Pitaya', 'prot', true]]);
  assert.deepEqual(unsure.map(x => x.name), ['Pitaya']);
  assert.equal(guessGroup('Ovos'), 'prot');
});
test('compras: atualiza o que veio do plano e preserva o que foi escrito à mão', () => {
  const shop = [{ id: 'a', name: 'arroz', qty: '5 kg', done: false }, { id: 'b', name: 'Feijão', qty: '1 kg', done: false, src: 'comida' }];
  const { items, kept } = mergeIntoShopping([{ name: 'Arroz', qty: '1 kg' }, { name: 'Feijão', qty: '2 kg' }], shop);
  assert.equal(kept, 1);
  assert.deepEqual(items.map(x => [x.id, x.qty]), [['b', '2 kg']]);
});
test('quantidades arredondadas para comprar', () => {
  assert.equal(formatQty(1420, 'g'), '1,5 kg');
  assert.equal(formatQty(1.4, 'pé'), '2 pés');
  assert.equal(formatQty(null, 'g'), '');
});
test('abre na semana atual só se ela já tem cardápio', () => {
  assert.equal(defaultWeek([], '2026-12-22'), WEEK);
  assert.equal(defaultWeek([{ id: '2026-12-21' }], '2026-12-22'), '2026-12-21');
});
