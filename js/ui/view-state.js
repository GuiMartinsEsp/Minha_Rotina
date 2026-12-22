// O que está na tela agora (não é sincronizado): aba, dia escolhido e seções abertas.
import { today } from '../domain/dates.js';

const TABS = ['rotina', 'habitos', 'compras', 'comida'];
const HABITS_TAB_KEY = 'ui.hseg';
const tabFromHash = () => (TABS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'rotina');

export const view = {
  tab: tabFromHash(),
  day: today(),
  allDayOpen: false,
  allDayDoneOpen: false,
  foodTab: 'semana',
  foodWeek: null, // null: a semana que o app sugere
  habitsTab: localStorage.getItem(HABITS_TAB_KEY) === 'fumo' ? 'fumo' : 'lista',
};

let onChange = () => {};
export const onViewChange = fn => { onChange = fn; };

export const updateView = patch => {
  Object.assign(view, patch);
  if (patch.habitsTab) localStorage.setItem(HABITS_TAB_KEY, patch.habitsTab);
  if (patch.tab && location.hash.slice(1) !== patch.tab) location.hash = patch.tab;
  onChange();
};

/** Troca de dia com um leve deslize para o lado certo. */
export const goToDay = (day, patch = {}) => {
  if (day !== view.day) document.documentElement.dataset.slide = day > view.day ? 'next' : 'prev';
  updateView({ day, tab: 'rotina', ...patch });
};

addEventListener('hashchange', () => { if (tabFromHash() !== view.tab) updateView({ tab: tabFromHash() }); });
