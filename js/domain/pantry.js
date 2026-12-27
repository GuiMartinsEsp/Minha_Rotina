// O que tem em casa e as receitas que dá para fazer com isso.
// Formato guardado: { id, name, cat }. A comparação ignora acento, plural e o preparo escrito na receita.
import { guessCategory, parseGroceries } from './groceries.js';
import { shoppingName, shoppingNames, typeOf } from './recipes.js';
import { byName, fold, singular } from './text.js';

// Sempre à mão: não contam nem como "tem" nem como "falta".
const BASICS = /^(?:sal|flor de sal|agua(?! de coco)|gelo|oleos?|azeites?|pimentas?(?! de cheiro)|paprica|oregano|cominho|louro|tomilho|endro|coentro|salsinha|salsa|cebolinhas?|cheiro.verde|alecrim|gergelim|sementes de gergelim|noz.moscada|acafrao|curcuma|colorau|cravos?|canela|paus de canela|temperos?|outros temperos|ervas|outras ervas|especiarias|chimichurri|flocos de (?:pimenta|salsinha)|(?:alho|cebola) em po)(?![a-z])/;

// Aplicados ao nome já sem acento, no singular e sem hífen. Nomes diferentes para a mesma compra, e palavras que juntas são outra coisa ("leite condensado" não é leite).
const ALIASES = [
  [/\b(?:mucarela|mozarela|mozzarella)\b/g, 'mussarela'], [/\b(?:macaxeira|aipim)\b/g, 'mandioca'], [/\b(?:jerimum|cabotia)\b/g, 'abobora'],
  [/\bgoma de tapioca\b/g, 'tapioca'], [/\brap10\b/g, 'tortilla'], [/\btomatinho\b/g, 'tomate'],
  [/\b(?:gema|clara)(?: de ovo)?\b/g, 'ovo'], [/\bmolho (?:de soja|shoyu)\b/g, 'shoyu'], [/^(?:maisena|maizena)$/g, 'amido de milho'],
  [/\b(?:extrato|essencia) de baunilha\b/g, 'baunilha'], [/^farinha$/g, 'farinha de trigo'], [/\bfile mignon\b/g, 'carne mignon'], [/\bfile de\b/g, ''],
  [/^((?:sobre)?coxa|peito|asa)\b(?: de frango)?/g, 'frango $1'],
  [/^(?:bife|miolo) d[eao] /g, ''], [/^(patinho|acem|alcatra|maminha|fraldinha|entrecote|picanha|musculo|costela|coxao)\b/g, 'carne $1'],
  [/^(?:carne|lombo|file) (?:de porco|suin[oa])/g, 'porco'], [/^(tilapia|salmao|bacalhau|merluza)\b/g, 'peixe $1'],
  [/^(mussarela|parmesao|cheddar|provolone|gorgonzola|cottage|camembert|pecorino|coalho|brie|gouda)\b/g, 'queijo $1'],
  [/^(espaguete|penne|fettuccine|rigatoni|talharim|parafuso)\b/g, 'macarrao $1'],
  [/\bleite (?:condensado|de coco|em po|vegetal)|\bcouve flor|\bbatata (?:doce|palha)|\balho poro|\bbanana da terra|\bmanteiga de (?:cacau|amendoim|girassol)|\bpimenta de cheiro|\btomate seco/g, m => m.replaceAll(' ', '')],
];
const FILLER = new Set('de da do das dos com sem em e a o ao tipo para light fresco fresca integral desnatado natural cremoso maduro madura moida moido inglesa taiti tahiti bovina refinado uht lata extra desossada enlatado gordura'.split(' '));

/** "Peito de frango picado" vira ['frango', 'peito']: primeiro o que a coisa é, depois o que a distingue. */
const keyOf = name => {
  const words = fold(name).split(/[^a-z0-9]+/).filter(Boolean).map(singular).join(' ');
  const text = ALIASES.reduce((s, [pattern, to]) => s.replace(pattern, to), words);
  return [...new Set(text.split(' ').filter(w => w && !FILLER.has(w)))];
};
/** "Queijo" serve para mussarela e vice-versa; mussarela não serve para parmesão. */
const sameFood = (a, b) => a.length > 0 && a[0] === b[0] && (a.every(w => b.includes(w)) || b.every(w => a.includes(w)));

export const parsePantry = (text, pantry) => {
  const known = new Set(pantry.map(x => keyOf(x.name).join(' ')));
  return parseGroceries(text).filter(({ name }) => {
    const key = keyOf(name).join(' ');
    return key && !known.has(key) && known.add(key);
  }).map(({ name, cat }) => ({ id: crypto.randomUUID(), name, cat, createdAt: Date.now() }));
};

// Muita legenda de post lista só o molho. Se o nome diz "Salpicão de frango" e o frango não está na lista, ele conta como ingrediente.
const MAINS = [['frango', 'Frango'], ['carne', 'Carne'], ['macarrao', 'Macarrão'], ['arroz', 'Arroz'], ['atum', 'Atum'], ['peixe', 'Peixe'], ['camarao', 'Camarão'], ['calabresa', 'Calabresa'], ['linguica', 'Linguiça']];

/** O que a receita pede de verdade: sem básicos, sem opcionais e sem as observações que vieram na lista de ingredientes. */
const needsOf = recipe => {
  const needs = new Map();
  for (const { name, qty } of recipe.items || []) {
    if (/opcional/i.test(name)) continue;
    const names = shoppingNames(name, qty);
    const others = names.length === 1 ? name.replace(/\s*\([^)]*\)?/g, '').split(/ ou |\//).slice(1).map(shoppingName) : [];
    for (const label of names) {
      if (BASICS.test(fold(label)) || (!qty && guessCategory(label) === 'out')) continue;
      const options = [label, ...others].map(keyOf).filter(key => key.length);
      if (options.length) needs.set(options[0].join(' '), { label: label.replace(/^(?:de|ou) (.)/i, (_, c) => c.toUpperCase()), options });
    }
  }
  const title = fold(recipe.name).split(/[^a-z]+/).map(singular);
  const listed = [...needs.values()].flatMap(x => x.options.flat());
  for (const [word, label] of MAINS) if (title.includes(word) && !listed.includes(word)) needs.set(word, { label, options: [[word]] });
  return [...needs.values()];
};

/** O que falta e ainda não está em Compras. `needed` traz as quantidades da receita; o que já está na lista não muda. */
export const missingToBuy = (missing, needed, shop) => {
  const key = name => keyOf(name).join(' ');
  const listed = new Set(shop.filter(x => !x.done).map(x => key(x.name)));
  return missing.filter(name => !listed.has(key(name))).map(name => {
    const { qty = '', cat = guessCategory(name) } = needed.find(x => key(x.name) === key(name)) || {};
    return { id: crypto.randomUUID(), done: false, createdAt: Date.now(), name, qty, cat };
  });
};

const ALMOST = 2;
/** Três listas: o que dá para fazer, o que falta até 2 ingredientes e o que aproveita parte do que tem. */
export const recipesFromPantry = (recipes, pantry) => {
  const keys = pantry.map(x => keyOf(x.name));
  const matches = recipes.filter(x => typeOf(x) !== 'dica').map(recipe => {
    const needs = needsOf(recipe);
    const missing = needs.filter(need => !need.options.some(option => keys.some(key => sameFood(key, option)))).map(x => x.label);
    return { recipe, missing, have: needs.length - missing.length };
  }).filter(x => x.have > 0);
  const share = x => x.have / (x.have + x.missing.length);
  const sorted = (list, order) => list.sort((a, b) => order(a, b) || byName(a.recipe, b.recipe));
  return {
    ready: sorted(matches.filter(x => !x.missing.length), (a, b) => b.have - a.have),
    almost: sorted(matches.filter(x => x.missing.length && x.missing.length <= ALMOST), (a, b) => a.missing.length - b.missing.length || b.have - a.have),
    partial: sorted(matches.filter(x => x.missing.length > ALMOST), (a, b) => share(b) - share(a)),
  };
};
