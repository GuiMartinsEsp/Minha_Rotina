// Pedaços de formulário repetidos nos editores de tarefa, hábito e item.
import { esc } from './dom.js';
import { COLOR_CHOICES, ICON_CHOICES, icon } from './icons.js';

/** options: [[valor, texto], …]; o valor escolhido chega em data-<name>. */
export const chips = (name, options, isOn) => options.map(([value, label]) =>
  `<button type="button" data-${name}="${esc(value)}" aria-pressed="${isOn(value)}">${esc(label)}</button>`).join('');

export const colorSwatches = selected => (COLOR_CHOICES.includes(selected) ? COLOR_CHOICES : [selected, ...COLOR_CHOICES]).map(c =>
  `<button type="button" class="swatch" style="--c:${esc(c)}" data-color="${esc(c)}" aria-pressed="${c === selected}" aria-label="Cor ${esc(c)}">${c === selected ? icon('check') : ''}</button>`).join('');

export const iconGrid = selected => ICON_CHOICES.map(name =>
  `<button type="button" data-icon="${name}" aria-pressed="${name === selected}" aria-label="Ícone ${name}">${icon(name)}</button>`).join('');

export const checkButton = (action, id, label) =>
  `<button type="button" class="chk" data-${action}="${esc(id)}" aria-label="${esc(label)}"><i>${icon('check')}</i></button>`;

export const revealSelected = container => container.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
