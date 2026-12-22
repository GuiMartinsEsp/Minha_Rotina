import test from 'node:test';
import assert from 'node:assert/strict';
import { birthdaysOn, easterOf, holidayOn, nextBirthday } from '../js/domain/calendar.js';
import { mondayOf, relativeDetail, relativeName, shortDate, weekOf } from '../js/domain/dates.js';
import { formatDuration, parseDuration } from '../js/domain/duration.js';

test('Páscoa e feriados móveis', () => {
  assert.equal(easterOf(2027), '2027-03-28');
  assert.equal(holidayOn('2027-03-26').name, 'Sexta-feira Santa');
  assert.equal(holidayOn('2027-02-09').optional, true);
  assert.equal(holidayOn('2026-12-25').name, 'Natal');
  assert.equal(holidayOn('2026-12-22'), null);
});
test('aniversário de 29/02 cai em 28/02 fora do ano bissexto', () => {
  const b = { name: 'Ana', md: '02-29' };
  assert.equal(birthdaysOn([b], '2027-02-28').length, 1);
  assert.equal(birthdaysOn([b], '2028-02-28').length, 0);
  assert.equal(nextBirthday(b, '2027-03-01'), '2028-02-29');
});
test('semana começa na segunda', () => {
  assert.equal(mondayOf('2026-12-27'), '2026-12-21');
  assert.equal(weekOf('2026-12-31').at(-1), '2027-01-03');
});
test('nomes de dia', () => {
  assert.equal(relativeName('2026-12-22', '2026-12-22'), 'Hoje');
  assert.equal(relativeName('2026-12-24', '2026-12-22'), 'Quinta');
  assert.equal(shortDate('2026-12-18'), 'Sex., 18 de dez');
  assert.equal(relativeDetail('2026-12-23', '2026-12-22'), 'Qua., 23 de dez');
  assert.equal(relativeDetail('2026-12-25', '2026-12-22'), '25 de dezembro');
});
test('duração escrita de vários jeitos', () => {
  for (const [text, minutes] of [['4h30', 270], ['1:15', 75], ['1,5h', 90], ['90', 90], ['45 min', 45], ['2 h', 120], ['abc', null]]) assert.equal(parseDuration(text), minutes, text);
  assert.equal(formatDuration(65), '1h05');
  for (const m of [5, 60, 65, 285]) assert.equal(parseDuration(formatDuration(m)), m);
});
