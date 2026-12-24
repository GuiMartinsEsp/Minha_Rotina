import { onDataChange } from './store.js';
import { today } from './domain/dates.js';
import { watchForUpdates } from './updates.js';
import { $ } from './ui/dom.js';
import { renderDay, setUpDayView } from './ui/day-view.js';
import { renderDock, setUpDock } from './ui/dock.js';
import { setUpFoodSheets } from './ui/food-sheets.js';
import { renderFood, setUpFoodView } from './ui/food-view.js';
import { setUpHabitSheet } from './ui/habit-sheet.js';
import { renderHabits, setUpHabitsView } from './ui/habits-view.js';
import { renderHeader, setUpHeader } from './ui/header.js';
import { renderInbox, setUpInbox } from './ui/inbox-sheet.js';
import { setUpItemSheet } from './ui/item-sheet.js';
import { renderRecipes, setUpRecipes } from './ui/recipes-view.js';
import { renderSearch, setUpSearch } from './ui/search-sheet.js';
import { setUpSheets } from './ui/sheet.js';
import { renderShopping, setUpShoppingView } from './ui/shopping-view.js';
import { renderSmoking, setUpSmokingView } from './ui/smoking-view.js';
import { setUpSync } from './ui/sync-sheet.js';
import { setUpTaskSheet } from './ui/task-sheet.js';
import { onViewChange, updateView, view } from './ui/view-state.js';

const SCREENS = { rotina: 'vRot', habitos: 'vHab', compras: 'vShop', nutri: 'vFood' };
const MINUTE = 60000;

const render = () => {
  renderHeader();
  renderDock();
  for (const [tab, id] of Object.entries(SCREENS)) $(id).hidden = tab !== view.tab;
  renderDay();
  renderHabits();
  renderSmoking();
  renderShopping();
  renderFood();
  renderRecipes();
  renderInbox();
  renderSearch();
};

/** Se o app ficou aberto de um dia para o outro em "Hoje", acompanha a virada. */
let lastToday = today();
const followClock = () => {
  const now = today();
  if (now === lastToday) { if (view.day === now) renderDay(); return; }
  const wasToday = view.day === lastToday;
  lastToday = now;
  if (wasToday) updateView({ day: now }); else render();
};

[setUpSheets, setUpHeader, setUpDayView, setUpTaskSheet, setUpInbox, setUpSearch, setUpHabitsView, setUpHabitSheet,
  setUpSmokingView, setUpShoppingView, setUpItemSheet, setUpFoodView, setUpFoodSheets, setUpRecipes, setUpDock].forEach(setUp => setUp());
onDataChange(render);
onViewChange(render);
render();
setUpSync();
setInterval(followClock, MINUTE);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') followClock(); });
watchForUpdates();
