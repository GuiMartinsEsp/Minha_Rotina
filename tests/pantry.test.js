import test from 'node:test';
import assert from 'node:assert/strict';
import { missingToBuy, parsePantry, recipesFromPantry } from '../js/domain/pantry.js';
import { parseIngredient } from '../js/domain/recipes.js';

const recipe = (name, lines, type = 'prato') => ({ id: name, name, type, items: lines.map(parseIngredient) });
const search = (text, ...recipes) => recipesFromPantry(recipes, parsePantry(text, []));
const missing = (text, ...lines) => { const r = search(`sentinela, ${text}`, recipe('X', ['1 sentinela', ...lines])); return [...r.ready, ...r.almost, ...r.partial][0].missing; };

test('separa o que dá para fazer, o que falta pouco e o que só aproveita', () => {
  const r = search('frango, creme de leite, cebola',
    recipe('Pronto', ['500 g de peito de frango picado', '1 caixinha de creme de leite', 'Sal a gosto', '2 colheres de sopa de azeite', '1 ovo (opcional)']),
    recipe('Quase', ['1 cebola roxa', '3 dentes de alho']),
    recipe('Parte', ['1 cebola', '2 ovos', '1 xícara de leite', '100 g de bacon']),
    recipe('Nada', ['2 bananas']), recipe('Dica', ['1 cebola'], 'dica'));
  assert.deepEqual(r.ready.map(x => x.recipe.name), ['Pronto']);
  assert.deepEqual(r.almost.map(x => [x.recipe.name, x.missing]), [['Quase', ['Alho']]]);
  assert.deepEqual(r.partial.map(x => x.recipe.name), ['Parte']);
});
test('nome parecido não é o mesmo ingrediente', () => {
  for (const [have, line] of [['leite', '1 lata de leite condensado'], ['leite', '1 caixinha de creme de leite'], ['batata', '2 batatas-doces'], ['tomate', '1 xícara de molho de tomate'],
    ['farinha', '1 xícara de farinha de rosca'], ['parmesão', '100 g de muçarela'], ['queijo', '6 pães de queijo'], ['couve', '1 couve-flor'], ['milho', '2 colheres de sopa de amido de milho']]) {
    assert.equal(missing(have, line).length, 1, `${have} / ${line}`);
  }
});
test('nomes diferentes para o mesmo ingrediente', () => {
  for (const [have, line] of [['ovo', '3 ovos'], ['limão', 'Suco de 1/2 limão'], ['mussarela', '200 g de queijo muçarela'], ['queijo', '50 g de parmesão'], ['sobrecoxa', '1 kg de frango'], ['carne', '500 g de patinho moído'],
    ['macarrão', '500 g de espaguete'], ['farinha', '2 xícaras de farinha de trigo'], ['maisena', '1 colher de sopa de amido de milho'], ['margarina', '50 g de manteiga ou margarina'], ['leite integral', '1 xícara de leite']]) {
    assert.deepEqual(missing(have, line), [], `${have} / ${line}`);
  }
});
test('o frango do nome conta mesmo quando a lista da receita só traz o molho', () => {
  const salad = recipe('Salpicão de frango', ['200 ml de leite']);
  assert.deepEqual(search('leite', salad).almost[0].missing, ['Frango']);
  assert.equal(search('leite, frango', salad).ready.length, 1);
});
test('a lista não repete o que já está nela', () => {
  const pantry = parsePantry('2 kg de batata, ovos e leite', []);
  assert.deepEqual(pantry.map(x => x.name), ['Batata', 'Ovos', 'Leite']);
  assert.deepEqual(parsePantry('batatas, ovo, cenoura', pantry).map(x => x.name), ['Cenoura']);
});
test('o que falta vai para Compras com a quantidade, sem repetir nem mudar o que já está lá', () => {
  const shop = [{ name: 'Ovo', qty: '30', done: false }, { name: 'Alho', qty: '', done: true }];
  const items = missingToBuy(['Ovos', 'Alho', 'Muçarela'], [{ name: 'Muçarela', qty: '200 g', cat: 'lat' }], shop);
  assert.deepEqual(items.map(x => [x.name, x.qty, x.cat, x.done]), [['Alho', '', 'horti', false], ['Muçarela', '200 g', 'lat', false]]);
  assert.equal(shop[0].qty, '30');
});
