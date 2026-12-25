import test from 'node:test';
import assert from 'node:assert/strict';
import { planDay, isOurDay, overdueTasks, suggestedStart } from '../js/domain/day-plan.js';

const DAY = '2026-12-22';
const anchors = { wake: 420, sleep: 1380 };
const task = (start, dur, extra = {}) => ({ id: `${start}`, day: DAY, start, dur, done: false, allDay: false, title: `t${start}`, ...extra });
const kinds = plan => plan.timeline.map(i => i.kind);

test('dia vazio tem só o espaço livre', () => {
  const plan = planDay({ tasks: [], day: DAY, anchors });
  assert.deepEqual(kinds(plan), ['gap']);
  assert.equal(plan.free, 960);
});
test('horários sobrepostos não contam duas vezes', () => {
  const plan = planDay({ tasks: [task(540, 120), task(600, 60)], day: DAY, anchors });
  assert.equal(plan.busy, 120);
  assert.deepEqual(kinds(plan), ['gap', 'task', 'task', 'gap']);
});
test('o agora divide o espaço livre e deixa só o que resta', () => {
  const plan = planDay({ tasks: [task(540, 60), task(720, 60)], day: DAY, anchors, now: 633 });
  assert.deepEqual(kinds(plan), ['gap', 'task', 'now', 'gap', 'task', 'gap']);
  const rest = plan.timeline[3];
  assert.deepEqual([rest.time, rest.length], [635, 85]);
  assert.equal(plan.timeline[0].past, true);
  assert.equal(plan.next.start, 720);
});
test('tarefa acontecendo agora substitui a linha do agora', () => {
  const plan = planDay({ tasks: [task(600, 60)], day: DAY, anchors, now: 620 });
  assert.ok(!kinds(plan).includes('now'));
  assert.equal(plan.current.start, 600);
});
test('o agora aparece uma única vez a qualquer hora do dia', () => {
  const tasks = [task(425, 30), task(600, 60), task(660, 30), task(700, 720)];
  for (let now = 0; now < 1440; now++) {
    const { timeline } = planDay({ tasks, day: DAY, anchors, now });
    const marks = timeline.filter(i => i.kind === 'now').length;
    const live = timeline.some(i => i.live);
    assert.equal(marks, live ? 0 : 1, `minuto ${now}`);
  }
});
test('dia inteiro e feitas entram na contagem', () => {
  const plan = planDay({ tasks: [task(0, 30, { allDay: true, done: true }), task(600, 60)], day: DAY, anchors });
  assert.deepEqual([plan.done, plan.total, plan.allDay.length, plan.timed.length], [1, 2, 1, 1]);
});
test('atrasadas são só as abertas de dias anteriores', () => {
  const tasks = [task(1, 1, { day: '2026-12-21' }), task(2, 1, { day: '2026-12-21', done: true }), task(3, 1), task(4, 1, { day: null })];
  assert.deepEqual(overdueTasks(tasks, DAY).map(t => t.start), [1]);
});
test('sugestão de horário não passa das 23h', () => {
  assert.equal(suggestedStart(620), 645);
  assert.equal(suggestedStart(1430), 1380);
});
test('"Nosso dia" é reconhecido em qualquer parte do título', () => {
  assert.deepEqual(['Todo como “Nosso dia” o dia todo', 'nosso dia', 'Dia de sol'].map(title => isOurDay({ title })), [true, true, false]);
});
