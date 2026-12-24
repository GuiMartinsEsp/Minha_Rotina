// Leitura e gravação do plano alimentar, usadas pela tela e pelas janelas.
import { addDays, mondayOf, today } from '../domain/dates.js';
import { defaultWeek, indexFoods, mealTitle, mergeFoods, suggestWeek } from '../domain/meals.js';
import { recipeAsFood } from '../domain/recipes.js';
import { data, find, put } from '../store.js';
import { updateView, view } from './view-state.js';

export const foods = () => mergeFoods(data.foods);
/** Ingredientes e receitas juntos: os dois podem ser parte de uma refeição. */
export const foodIndex = () => indexFoods([...foods(), ...data.recipes.map(recipeAsFood)]);
export const settings = () => data.foodcfg;

/** Hoje, se a semana já tem cardápio; senão, a segunda que vem, que ainda dá para planejar. */
export const currentDay = () => {
  if (view.foodDay) return view.foodDay;
  const week = defaultWeek(data.mealplans, today());
  return week === mondayOf(today()) ? today() : week;
};
export const currentWeek = () => mondayOf(currentDay());
export const goToMealDay = day => updateView({ foodDay: day });
export const moveWeek = n => goToMealDay(addDays(currentDay(), 7 * n));

export const isPlanSaved = () => !!find('mealplans', currentWeek());
/** O cardápio salvo ou, se não houver, uma sugestão que ainda não foi gravada. */
export const currentPlan = () => find('mealplans', currentWeek()) || suggestWeek(currentWeek(), foods(), settings(), data.recipes);
export const savePlan = plan => {
  const index = foodIndex();
  const { people } = settings();
  put('mealplans', { ...plan, meals: plan.meals.map(m => ({ ...m, serves: people, title: mealTitle(m, index) })) });
};
