import test from 'node:test';
import assert from 'node:assert/strict';
import { parseQuickEntry } from '../js/domain/quick-entry.js';

const MONDAY = '2026-12-21';
const cases = [
  ['Viagem para Goiânia, dia 12, com duração de 12 horas', ['Viagem para Goiânia', '2027-01-12', 480, 720]],
  ['Viagem para Goiânia dia 12 dura 12 horas', ['Viagem para Goiânia', '2027-01-12', 480, 720]],
  ['Viagem para Goiânia, dia 12, das 6 horas até as 18 horas', ['Viagem para Goiânia', '2027-01-12', 360, 720]],
  ['reunião na quinta às 9:30 por 1h30', ['Reunião', '2026-12-24', 570, 90]],
  ['academia segunda das 7h às 8h', ['Academia', '2026-12-28', 420, 60]],
  ['dentista amanhã 14h', ['Dentista', '2026-12-22', 840, null]],
  ['consulta 3 de janeiro', ['Consulta', '2027-01-03', null, null]],
  ['comprar presente', ['Comprar presente', null, null, null]],
];
for (const [text, [title, day, start, dur]] of cases) {
  test(text, () => assert.deepEqual(parseQuickEntry(text, MONDAY), { title, day, start, dur }));
}
