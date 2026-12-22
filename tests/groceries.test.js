import test from 'node:test';
import assert from 'node:assert/strict';
import { guessCategory, listAsMessage, parseGroceries } from '../js/domain/groceries.js';

test('separa itens, quantidades e categorias', () => {
  assert.deepEqual(parseGroceries('comprar 2 kg de arroz, leite e 6 bananas'), [
    { name: 'Arroz', qty: '2 kg', cat: 'merc' }, { name: 'Leite', qty: '', cat: 'lat' }, { name: 'Bananas', qty: '6', cat: 'horti' }]);
});
test('vírgula decimal e quantidade no fim', () => {
  assert.deepEqual(parseGroceries('1,5 kg de carne moída; tomate 500 g'), [
    { name: 'Carne moída', qty: '1,5 kg', cat: 'acou' }, { name: 'Tomate', qty: '500 g', cat: 'horti' }]);
});
test('unidade só vale como palavra inteira', () => {
  assert.deepEqual(parseGroceries('3 limões'), [{ name: 'Limões', qty: '3', cat: 'horti' }]);
  assert.deepEqual(parseGroceries('2 pacotes de fralda')[0], { name: 'Fralda', qty: '2 pacotes', cat: 'bebe' });
});
test('expressões têm prioridade sobre palavras soltas', () => {
  assert.equal(guessCategory('Leite condensado'), 'merc');
  assert.equal(guessCategory('Papel higiênico'), 'hig');
  assert.equal(guessCategory('Pão de queijo'), 'lat');
});
test('mensagem agrupada para o WhatsApp', () => {
  assert.equal(listAsMessage([{ name: 'Arroz', qty: '2 kg', cat: 'merc' }]), '*Lista de compras*\n\n*Mercearia*\n- Arroz (2 kg)');
});
