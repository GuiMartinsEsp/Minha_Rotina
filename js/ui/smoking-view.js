import { cleanRecord, findSmokingHabit, streakOf } from '../domain/habits.js';
import { EVIDENCE, MILESTONES, PLAN_STEPS, savingsFor, SOURCES } from '../domain/smoking.js';
import { plural } from '../domain/text.js';
import { data, setBlock } from '../store.js';
import { $, esc, onAction } from './dom.js';
import { registerSlip } from './habits-view.js';
import { icon } from './icons.js';
import { toast } from './toast.js';
import { view } from './view-state.js';

const CRAVING_MS = 5 * 60000;
const BAR_MAX = 16;
let cravingEnds = 0;
let clockTimer;

const money = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

const counterCard = habit => {
  const days = habit ? streakOf(habit) : 0;
  const detail = habit ? `Recorde: ${plural(cleanRecord(habit), 'dia', 'dias')}` : 'Crie um hábito de abandonar com o ícone de cigarro para contar';
  return `<section class="card"><div class="fhero"><b>${days}</b><p><strong>${days === 1 ? 'dia' : 'dias'} sem fumar</strong>${detail}</p></div>
    <button type="button" class="btn" data-craving>${icon('flame')}Estou com vontade agora</button>
    ${habit ? `<button type="button" class="btn quiet" data-slip="${esc(habit.id)}">Tive um deslize hoje</button>` : ''}</section>`;
};
const cravingCard = () => `<section class="card sos" id="craving"${cravingEnds > Date.now() ? '' : ' hidden'}><h3>Segure firme por 5 minutos</h3><div class="clock" id="cravingClock" role="timer">5:00</div>
  <p>A vontade forte costuma durar poucos minutos e passa mesmo sem fumar.</p>
  <ol><li><b>Adie:</b> diga a si mesmo "agora não, daqui a 5 minutos eu vejo".</li><li><b>Respire fundo:</b> puxe o ar devagar pelo nariz e solte pela boca, 5 vezes.</li><li><b>Beba água</b> gelada, aos poucos.</li><li><b>Mude de atividade:</b> levante, caminhe, escove os dentes, mande mensagem para alguém.</li></ol>
  <button type="button" class="btn" data-craving-over>Passou</button></section>`;
const savingsCard = days => {
  const saved = savingsFor(data.fumo, days);
  const result = saved
    ? `<div class="fnum"><p><b>${saved.cigarettes.toLocaleString('pt-BR')}</b>cigarros a menos</p><p><b>${money(saved.money)}</b>economizados</p></div><p>Em um ano sem fumar são ${money(saved.perYear)}.</p>`
    : '<p>Preencha os dois campos para ver quanto você já economizou.</p>';
  return `<section class="card"><h3>O que você já ganhou</h3>${result}<div class="two"><label><span class="lbl">Cigarros por dia</span><input type="text" id="fCpd" inputmode="decimal" placeholder="Ex.: 10" value="${esc(data.fumo.cpd)}"></label>
    <label><span class="lbl">Preço do maço (R$)</span><input type="text" id="fPrice" inputmode="decimal" placeholder="Ex.: 12" value="${esc(data.fumo.price)}"></label></div></section>`;
};
const bodyCard = days => {
  const next = MILESTONES.findIndex(m => days < m.days);
  const items = MILESTONES.map((m, i) => `<li class="${days >= m.days ? 'ok' : i === next ? 'next' : ''}"><i>${days >= m.days ? icon('check') : ''}</i><span><b>${m.when}${i === next ? ' <em>próxima</em>' : ''}</b>${m.what}</span></li>`).join('');
  return `<section class="card"><h3>O que já melhorou no seu corpo</h3><p>Segundo a Organização Mundial da Saúde, depois do último cigarro:</p><ul class="miles">${items}</ul></section>`;
};
const planCard = () => {
  const done = PLAN_STEPS.filter(([key]) => data.fumo.plan?.[key]).length;
  const steps = PLAN_STEPS.map(([key, text]) => `<button type="button" data-plan-step="${key}" aria-pressed="${!!data.fumo.plan?.[key]}"><i>${icon('check')}</i>${text}</button>`).join('');
  return `<section class="card"><h3>Meu plano <small>${done} de ${PLAN_STEPS.length}</small></h3><p>Passos que o Ministério da Saúde e o INCA recomendam para aumentar as chances.</p><div class="plan">${steps}</div>
    <label><span class="lbl">Meus motivos para parar</span><textarea id="fWhy" placeholder="Ex.: ver meu filho crescer, voltar a correr, economizar">${esc(data.fumo.why || '')}</textarea></label></section>`;
};
const READING = [
  ['sus', 'De graça pelo SUS', () => `<p>O Programa Nacional de Controle do Tabagismo oferece, sem custo, <b>adesivo de nicotina</b> (7, 14 e 21 mg), <b>goma de nicotina</b> (2 mg) e <b>bupropiona</b> (150 mg), junto com acompanhamento em grupo ou individual.</p>
    <p><b>Como entrar:</b> vá à UBS mais perto de você e peça para participar do tratamento do tabagismo. Dúvidas pelo Disque Saúde <b>136</b>.</p>`],
  ['estudos', 'O que funciona, segundo os estudos', () => `<p>Uma revisão da Cochrane (2023) com mais de 300 estudos mostra quantas pessoas, de cada 100, continuavam sem fumar 6 meses depois:</p>
    <table class="ev">${EVIDENCE.map(e => `<tr><td>${e.name}<div class="bar${e.baseline ? ' base' : ''}" style="width:${((e.bar / BAR_MAX) * 100).toFixed(0)}%"></div></td><td>${e.label} em 100</td></tr>`).join('')}</table>
    <p>Usar <b>dois tipos de reposição juntos</b> (adesivo para o dia todo mais goma na hora da vontade) funciona parecido com a vareniclina, e os dois estão no SUS. Somar <b>acompanhamento</b> ao remédio aumenta ainda mais as chances.</p>
    <p>Vareniclina e citisina não estão no SUS e precisam de receita. O cigarro eletrônico teve resultado nos estudos, mas a venda é proibida no Brasil pela Anvisa. Qualquer remédio, só com orientação médica.</p>`],
  ['fontes', 'Fontes', () => `<ul class="src">${SOURCES.map(([url, name]) => `<li><a href="${url}" target="_blank" rel="noopener">${name}</a></li>`).join('')}</ul><p>Este conteúdo informa e não substitui uma consulta.</p>`],
];
const readingCards = opened => READING.map(([key, title, body]) =>
  `<details class="card" data-reading="${key}"${opened.has(key) ? ' open' : ''}><summary>${title}${icon('down')}</summary>${body()}</details>`).join('');

const tickClock = () => {
  const clock = $('cravingClock');
  clearTimeout(clockTimer);
  if (!clock || !cravingEnds) return;
  const left = Math.max(0, cravingEnds - Date.now());
  if (!left) { clock.textContent = 'Passou!'; cravingEnds = 0; return; }
  clock.textContent = `${Math.floor(left / 60000)}:${String(Math.floor(left / 1000) % 60).padStart(2, '0')}`;
  clockTimer = setTimeout(tickClock, 500);
};

export const renderSmoking = () => {
  if (view.tab !== 'habitos' || view.habitsTab !== 'fumo') return;
  const root = $('hFumo');
  if (root.contains(document.activeElement) && document.activeElement.matches('input, textarea')) return; // não apaga o que está sendo digitado
  const opened = new Set([...root.querySelectorAll('details[open]')].map(d => d.dataset.reading));
  const habit = findSmokingHabit(data.habits);
  const days = habit ? streakOf(habit) : 0;
  root.innerHTML = counterCard(habit) + cravingCard() + savingsCard(days) + planCard() + bodyCard(days) + readingCards(opened);
  tickClock();
};

const startCraving = () => {
  cravingEnds = Date.now() + CRAVING_MS;
  $('craving').hidden = false;
  tickClock();
  $('craving').scrollIntoView({ behavior: 'smooth', block: 'center' });
};
const endCraving = () => {
  cravingEnds = 0;
  $('craving').hidden = true;
  toast('Muito bem. Cada vontade vencida deixa a próxima mais fraca.');
};
const FIELDS = { fCpd: 'cpd', fPrice: 'price', fWhy: 'why' };

export const setUpSmokingView = () => {
  onAction($('hFumo'), {
    craving: startCraving,
    cravingOver: endCraving,
    slip: registerSlip,
    planStep: key => setBlock('fumo', { ...data.fumo, plan: { ...data.fumo.plan, [key]: !data.fumo.plan?.[key] } }),
  });
  $('hFumo').addEventListener('change', e => {
    const field = FIELDS[e.target.id];
    if (!field) return;
    if (field !== 'why') e.target.blur();
    setBlock('fumo', { ...data.fumo, [field]: e.target.value.trim() });
  });
};
