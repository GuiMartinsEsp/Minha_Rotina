// Roda os scripts do Scriptable com o iPhone simulado e confere os textos que aparecem.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const AsyncFunction = (async () => {}).constructor;
/** Aceita qualquer propriedade ou chamada, para cores, fontes e símbolos. */
const anything = () => new Proxy(function () {}, { get: (_, key) => key === 'then' ? undefined : anything(), apply: anything, construct: anything });

const render = async (file, { now, tasks, family = 'medium' }) => {
  const texts = [];
  const stack = () => ({
    addText: s => { texts.push(s); return {}; }, addDate: () => ({ applyTimerStyle() {} }), addImage: () => ({}), addStack: stack,
    addSpacer() {}, layoutVertically() {}, layoutHorizontally() {}, centerAlignContent() {}, topAlignContent() {}, setPadding() {},
  });
  const at = new Date(now);
  class FakeDate extends Date {
    constructor(...args) { super(...(args.length ? args : [at.getTime()])); }
    static now() { return at.getTime(); }
  }
  const globals = {
    Date: FakeDate, ListWidget: function () { return stack(); }, Color: anything(), Font: anything(), SFSymbol: anything(), Size: anything(),
    Keychain: { contains: () => true, get: () => 'chave' }, config: { widgetFamily: family, runsInWidget: true },
    FileManager: { local: () => ({ joinPath: () => '', documentsDirectory: () => '', writeString() {}, fileExists: () => false }) },
    Request: function () { return { response: { statusCode: 200 }, loadJSON: async () => ({ tasks, anchors: { wake: 420, sleep: 1380 } }) }; },
    Script: { setWidget() {}, complete() {} },
  };
  const code = readFileSync(new URL(`../widget/${file}`, import.meta.url), 'utf8');
  await new AsyncFunction(...Object.keys(globals), code)(...Object.values(globals));
  return texts;
};

const task = (title, day, fields = {}) => ({ title, day, allDay: false, start: 540, dur: 60, done: false, icon: 'check', color: '#557234', ...fields });
const day = '2026-12-22';

test('dia inteiro mostra só o que falta fazer', async () => {
  const tasks = [task('Feita', day, { allDay: true, done: true }), task('Falta', day, { allDay: true })];
  assert.deepEqual(await render('dia-inteiro.js', { now: `${day}T22:48`, tasks }), ['1', 'Hoje', 'Falta']);
  assert.deepEqual(await render('dia-inteiro.js', { now: `${day}T22:48`, tasks: tasks.slice(0, 1) }), ['0', 'Hoje', 'Tudo feito por hoje']);
});

test('programação busca a próxima tarefa em outro dia', async () => {
  const tasks = [task('Longe', '2026-12-31'), task('Perto', '2026-12-25'), task('Feita', '2026-12-23', { done: true }), task('Sem data', null)];
  assert.deepEqual(await render('programacao.js', { now: `${day}T22:48`, tasks }),
    ['Ter., 22 de Dez', 'Sex., 25 de Dez · 09:00–10:00', 'Perto', 'Qui., 31 de Dez · 09:00–10:00', 'Longe']);
  assert.deepEqual(await render('programacao.js', { now: `${day}T23:30`, tasks, family: 'small' }),
    ['Ter., 22 de Dez', '25 Dez 09:00', 'Perto', '31 Dez 09:00', 'Longe']);
});

test('programação mostra a próxima tarefa junto com a que está acontecendo', async () => {
  const tasks = [task('Agora', day), task('Dia todo', '2026-12-23', { allDay: true, start: 0 }), task('Cedo', '2026-12-23', { start: 360 })];
  assert.deepEqual(await render('programacao.js', { now: `${day}T09:30`, tasks }),
    ['Ter., 22 de Dez', 'faltam ', 'Agora', 'Amanhã · 06:00–07:00', 'Cedo']);
});

test('programação de hoje vem primeiro e ignora o que já foi feito', async () => {
  const tasks = [task('Feita', day, { start: 700, done: true }), task('Dentista', day, { start: 840 }), task('Depois', '2026-12-25')];
  assert.deepEqual(await render('programacao.js', { now: `${day}T09:30`, tasks }),
    ['Ter., 22 de Dez', '14:00–15:00 (1h)', 'Dentista', 'Sex., 25 de Dez · 09:00–10:00', 'Depois']);
});
