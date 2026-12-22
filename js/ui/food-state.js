// Leitura e gravação do plano alimentar, usadas pela tela e pelas janelas.
import { addDays, today } from '../domain/dates.js';
import { defaultWeek, indexFoods, mealTitle, mergeFoods, suggestWeek } from '../domain/meals.js';
import { data, find, put } from '../store.js';
import { updateView, view } from './view-state.js';

export const foods = () => mergeFoods(data.foods);
export const foodIndex = () => indexFoods(foods());
export const settings = () => data.foodcfg;
export const currentWeek = () => view.foodWeek || defaultWeek(data.mealplans, today());
export const moveWeek = n => updateView({ foodWeek: addDays(currentWeek(), 7 * n) });

export const isPlanSaved = () => !!find('mealplans', currentWeek());
/** O cardápio salvo ou, se não houver, uma sugestão que ainda não foi gravada. */
export const currentPlan = () => find('mealplans', currentWeek()) || suggestWeek(currentWeek(), foods(), settings());
export const savePlan = plan => {
  const index = foodIndex();
  const { people } = settings();
  put('mealplans', { ...plan, meals: plan.meals.map(m => ({ ...m, serves: people, title: mealTitle(m, index) })) });
};
