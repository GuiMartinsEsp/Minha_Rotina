import test from 'node:test';
import assert from 'node:assert/strict';
import { addSlip, cleanRecord, createHabit, monthRate, streakOf, toggleDay } from '../js/domain/habits.js';

const REF = '2026-12-22'; // terça
const habit = fields => createHabit({ start: '2026-12-01', ...fields });

test('abandonar: dias limpos desde o início ou o último deslize', () => {
  const sober = habit({ type: 'quit', start: '2026-08-05' });
  assert.equal(streakOf(sober, REF), 140);
  const slipped = addSlip(sober, '2026-12-20');
  assert.equal(streakOf(slipped, REF), 2);
  assert.equal(cleanRecord(slipped, REF), 137);
  assert.equal(streakOf(addSlip(sober, REF), REF), 0);
});
test('diário: hoje ainda em branco não quebra a sequência', () => {
  const h = habit({ log: { '2026-12-20': 1, '2026-12-21': true } });
  assert.equal(streakOf(h, REF), 2);
  assert.equal(streakOf(toggleDay(h, REF), REF), 3);
});
test('diário: dias fora da agenda são pulados', () => {
  const h = habit({ days: [1, 3, 5], log: { '2026-12-16': 1, '2026-12-18': 1, '2026-12-21': 1 } });
  assert.equal(streakOf(h, REF), 3);
});
test('semanal: conta semanas com a meta cumprida', () => {
  const h = habit({ freq: 'week', times: 2, log: { '2026-12-08': 1, '2026-12-09': 1, '2026-12-15': 1, '2026-12-17': 1 } });
  assert.equal(streakOf(h, REF), 2);
});
test('marcar usa a meta do dia e desmarcar limpa o registro', () => {
  const h = toggleDay(habit({ goal: 30 }), REF);
  assert.equal(h.log[REF], 30);
  assert.deepEqual(toggleDay(h, REF).log, {});
});
test('porcentagem só olha para depois do início', () => {
  assert.equal(monthRate(habit({ start: '2026-12-21', log: { '2026-12-21': 1 } }), REF), 50);
});
