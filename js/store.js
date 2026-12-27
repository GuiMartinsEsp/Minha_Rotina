// Dados do app: ficam no aparelho (localStorage) e viram um único arquivo na sincronização.
// Os nomes das chaves e o formato do snapshot são lidos também pelos widgets: não mude sem migrar.
const KEYS = {
  tasks: 'rotina.tasks', habits: 'rotina.habits', shop: 'rotina.shop', bdays: 'rotina.bdays',
  anchors: 'rotina.anchors', fumo: 'rotina.fumo',
  recipes: 'rotina.recipes', foods: 'rotina.foods', foodcfg: 'rotina.foodcfg', mealplans: 'rotina.mealplans', freezer: 'rotina.freezer', pantry: 'rotina.pantry',
};
const DEFAULTS = {
  tasks: [], habits: [], shop: [], bdays: [],
  anchors: { wake: 420, sleep: 1380 }, fumo: { cpd: '', price: '', plan: {}, why: '' },
  recipes: [], foods: [], mealplans: [], freezer: [], pantry: [], foodcfg: { people: 1, cook: 'dom', meals: ['cafe', 'almoco', 'lanche', 'jantar'] },
};
const SAVED_AT = 'rotina.savedAt';

export const readLocal = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
};
/** Sem espaço ou em aba privada o app segue funcionando só com a memória. */
export const writeLocal = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
};

export const data = Object.fromEntries(Object.entries(KEYS).map(([name, key]) => [name, readLocal(key, DEFAULTS[name])]));

const changeListeners = new Set();
const editListeners = new Set();
/** Qualquer mudança nos dados, inclusive as que chegam de outro aparelho. */
export const onDataChange = fn => changeListeners.add(fn);
/** Só mudanças feitas neste aparelho, que precisam ser enviadas. */
export const onLocalEdit = fn => editListeners.add(fn);
const notify = listeners => listeners.forEach(fn => fn());

export const savedAt = () => readLocal(SAVED_AT, 0);

const commit = (...names) => {
  names.forEach(name => writeLocal(KEYS[name], data[name]));
  writeLocal(SAVED_AT, Date.now());
  notify(changeListeners);
  notify(editListeners);
};

export const find = (collection, id) => data[collection].find(x => x.id === id);

export const putAll = (collection, items) => {
  const updatedAt = Date.now();
  const incoming = new Map(items.map(x => [x.id, { ...x, updatedAt }]));
  const kept = data[collection].map(x => {
    const next = incoming.get(x.id);
    incoming.delete(x.id);
    return next || x;
  });
  data[collection] = [...kept, ...incoming.values()];
  commit(collection);
};
export const put = (collection, item) => putAll(collection, [item]);

export const removeAll = (collection, ids) => {
  data[collection] = data[collection].filter(x => !ids.includes(x.id));
  commit(collection);
};
export const remove = (collection, id) => removeAll(collection, [id]);

/** Para os blocos únicos (anchors, fumo e foodcfg). */
export const setBlock = (name, value) => { data[name] = value; commit(name); };

export const snapshot = () => ({ savedAt: savedAt(), ...data });

// Coleções que este aparelho nunca gravou, porque a versão anterior do app não as conhecia.
const neverSaved = Object.keys(KEYS).filter(name => localStorage.getItem(KEYS[name]) === null);
/** Traz só essas coleções, mesmo quando o resto já está em dia: a versão antiga leu o arquivo e as ignorou. */
export const adoptNew = remote => {
  const names = neverSaved.splice(0).filter(name => name in remote && localStorage.getItem(KEYS[name]) === null);
  names.forEach(name => { data[name] = remote[name]; writeLocal(KEYS[name], data[name]); });
  if (names.length) notify(changeListeners);
};

/** Troca tudo pelos dados vindos da sincronização, sem marcar como edição local. */
export const adopt = remote => {
  for (const name of Object.keys(KEYS)) {
    if (!(name in remote)) continue; // gravado por uma versão antiga do app: mantém o que há aqui
    const isList = Array.isArray(DEFAULTS[name]);
    if (isList) data[name] = Array.isArray(remote[name]) ? remote[name] : [];
    else if (remote[name]) data[name] = remote[name];
    writeLocal(KEYS[name], data[name]);
  }
  writeLocal(SAVED_AT, remote.savedAt || Date.now());
  notify(changeListeners);
};
