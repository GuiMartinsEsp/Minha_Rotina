/** Texto sem acentos e em minúsculas, para comparar e ordenar. */
export const fold = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
export const byName = (a, b) => fold(a.name).localeCompare(fold(b.name));
export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
