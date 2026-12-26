// Receitas: leitura e escrita dos ingredientes ("1 e 1/2 xícara de leite") e o papel da receita no cardápio.
// Formato: { id, name, type, serves, minutes, items: [{ name, qty, unit, cat, part }], steps: [texto], link, author, notes, freezes }
// `serves` null quer dizer que a origem não informa o rendimento. `part` é a parte da receita ("Massa", "Molho").
import { guessCategory } from './groceries.js';
import { byName, fold } from './text.js';

export const TYPES = [
  ['prato', 'Pratos'], ['cafe', 'Café da manhã'], ['lanche', 'Lanches'], ['acomp', 'Acompanhamentos e molhos'], ['doce', 'Doces'], ['bebida', 'Bebidas'],
  ['dica', 'Dicas e links'],
];
export const typeOf = recipe => (TYPES.some(([key]) => key === recipe.type) ? recipe.type : 'prato');
export const typeForMeal = meal => ({ cafe: 'cafe', lanche: 'lanche' }[meal] || 'prato');

const FRACTIONS = [[0.25, '¼'], [1 / 3, '⅓'], [0.5, '½'], [2 / 3, '⅔'], [0.75, '¾']];
const fromGlyph = c => FRACTIONS.find(([, glyph]) => glyph === c)?.[0] || 0;

// como a pessoa escreve → como fica guardado
const UNITS = [
  [/^(?:kg|quilos?|kilos?)$/, 'kg'], [/^(?:g|gr|gramas?)$/, 'g'], [/^(?:l|litros?)$/, 'l'], [/^ml$/, 'ml'], [/^(?:un|unidades?)$/, 'un'],
  [/^colher(?:es)? (?:de |\()?(sopa|chá|sobremesa|café)\)?$/, m => `colher de ${m[1]}`], [/^colher(?:es)?$/, 'colher'],
  [/^x[ií]caras?(?: (?:de |\()chá\)?)?$/, 'xícara'],
  [/^copos? americanos?$/, 'copo americano'],
  [/^(copo|caneca|lata|caixinha|caixa|pacotinho|pacote|pote|dente|cabeça|fatia|folha|maço|raminho|ramo|pitada|punhado|fio|dose|peça|sachê|scoop)s?$/, m => m[1]],
];
const UNIT_WORDS = 'kg|quilos?|kilos?|gramas?|gr|g|litros?|ml|l|unidades?|un|colher(?:es)?(?: (?:de )?\\(?(?:sopa|chá|sobremesa|café)\\)?)?|x[ií]caras?(?: (?:de )?\\(?chá\\)?)?'
  + '|copos? americanos?|(?:copo|caneca|lata|caixinha|caixa|pacotinho|pacote|pote|dente|cabeça|fatia|folha|maço|raminho|ramo|pitada|punhado|fio|dose|peça|sachê|scoop)s?';
const AMOUNT = /^(?:(\d+)(?:\s+e)?\s+(\d+)\/(\d+)|(\d+)\/(\d+)|(\d+)?(?:\s+e)?\s*([¼⅓½⅔¾])|(\d+(?:[.,]\d+)?))\s*/;
const UNIT = new RegExp(`^(${UNIT_WORDS})(?=\\s|$)\\s*`, 'i');

const MEASURE_NOTE = /^(bem cheias?|cheias?|rasas?|generosas?) (?=de )/i; // "2 colheres bem cheias de aveia"
const RANGE = /^(\d+(?:[.,]\d+)?)\s*(?:-|–|a|ou)\s*(\d+(?:[.,]\d+)?)(?!\/)(?=\D)/i;
const PART = /^([A-ZÀ-Ú][^:\d]{2,40}):\s+(.+)$/;

const readAmount = m => {
  if (m[8]) return Number(m[8].replace(',', '.'));
  if (m[7]) return Number(m[6] || 0) + fromGlyph(m[7]);
  return m[5] ? m[4] / m[5] : Number(m[1]) + m[2] / m[3];
};
const readUnit = text => {
  const clean = text.toLowerCase().replace(/ \((.+)\)/, ' de $1');
  for (const [pattern, unit] of UNITS) {
    const m = pattern.exec(clean);
    if (m) return typeof unit === 'string' ? unit : unit(m);
  }
  return clean;
};
const capitalize = s => s.replace(/^./, c => c.toUpperCase());

const PREPARATION = /\s+(?:a gosto|à vontade|a vontade|para|em (?:cub|tir|rodel|pedaç|lascas|lâmin|raminhos)|(?:bem |já |finamente |grosseiramente )*(?:picad|ralad|cortad|descascad|cozid|pré-cozid|espremid|amassad|fatiad|batid|desfiad|escorrid|derretid|amolecid|tostad|torrad|triturad|peneirad|gelad|morn|quente|fervente|frit|cru\b|crua\b|em temperatura|por camada|de cerca de|pequen[oa]|médi[oa]|grandes?\b|inteir[oa]|bem madur|sem (?:pele|sementes|casca|as sementes)|de sua preferência|conforme|necessári|não informad)).*$/i;
/** O nome para procurar no mercado: "Cebola picada (opcional)" vira "Cebola", "Suco de 1/2 limão" vira "Limão". Água não se compra. */
export const shoppingName = name => {
  const clean = name.replace(/\s*\([^)]*\)?/g, '').split(/[,;—]| ou /)[0]
    .replace(/^(?:fatias?|ramos?|xablau|parte verde|(?:um )?pedaço(?: generoso)?|cubos|tiras|rodelas finas|(?:um )?pouco|(?:um )?pouquinho) d[eao]s? /i, '')
    .replace(/^(?:suco|caldo|raspas?|cascas?|gotas|folhas|talos?|floretes|polpa|um(?:a)? (?:fio|pouco|pouquinho|pitada|punhado)) (?:de |da |do )(?:meio |metade de um |\d+(?:\/\d+)? )?(?=lim|laranja|maracuj|hortel|manjeric|louro|repolho|alho|azeite|coentro|leite|óleo|sal)/i, '')
    .replace(PREPARATION, '').trim();
  return /^água(?!\s+(?:t[oô]nica|de coco|mineral|com gás))/i.test(clean) ? '' : capitalize(clean);
};

/** "500 g de frango", "2 a 3 ovos", "Massa: 2 xícaras de farinha", "sal a gosto". Sem quantidade no texto, `qty` fica null. */
export const parseIngredient = line => {
  const [, part, text] = PART.exec(line.trim()) || [null, '', line.trim()];
  let rest = text.replace(/^[-•*]\s*/, '').replace(/^mei[oa] /i, '1/2 ').replace(/^cerca de (?=\d)/i, '');
  const range = RANGE.exec(rest);
  if (range) rest = rest.slice(rest.indexOf(range[2], range[1].length)); // conta o maior; o intervalo fica escrito no nome
  let qty = null;
  let unit = '';
  let remark = range ? ` (de ${range[1]} a ${range[2]})` : '';
  const amount = AMOUNT.exec(rest);
  if (amount && rest.length > amount[0].length) {
    qty = readAmount(amount);
    rest = rest.slice(amount[0].length).replace(/^de (?=x[ií]cara|colher|copo)/i, '');
    const found = UNIT.exec(rest);
    if (found && rest.length > found[0].length) {
      unit = readUnit(found[1]);
      rest = rest.slice(found[0].length).replace(MEASURE_NOTE, (_, note) => { remark += ` (${note})`; return ''; }).replace(/^de\s+/i, '');
    }
  }
  const name = capitalize(rest) + remark;
  return { name, qty, unit, cat: guessCategory(shoppingName(name)), ...(part && { part }) };
};
export const parseLines = text => text.split('\n').map(s => s.trim()).filter(Boolean);

/** Sem quantidade, "sal, pimenta e orégano a gosto" são três compras. */
export const shoppingNames = (name, qty) => (qty ? [name] : name.replace(/\s*\([^)]*\)?/g, '').split(/,\s*| e /).filter(x => !/^(?:sem|com|em|de|já|bem|cortad|picad)/.test(x)))
  .map(shoppingName).filter(Boolean);

export const pluralUnit = (unit, amount) => {
  if (amount < 2 || ['g', 'kg', 'ml', 'l', 'un'].includes(unit)) return unit;
  return unit.replace(/^\S+/, word => (word.endsWith('r') ? `${word}es` : `${word}s`));
};
const formatAmount = (amount, unit) => {
  if (['g', 'ml'].includes(unit)) return String(Math.round(amount));
  const whole = Math.floor(amount + 0.04);
  const glyph = FRACTIONS.find(([value]) => Math.abs(amount - whole - value) < 0.04)?.[1];
  if (glyph) return whole ? `${whole} e ${glyph}` : glyph;
  return amount.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
};
/** A quantidade do jeito que se lê na cozinha: "1 e ½ xícara", "3". `times` ajusta as porções. */
export const itemAmount = (item, times = 1) => {
  if (!item.qty) return '';
  const amount = item.qty * times;
  return [formatAmount(amount, item.unit), item.unit && pluralUnit(item.unit, amount)].filter(Boolean).join(' ');
};
/** O contrário de parseIngredient, para abrir a receita no editor. */
export const ingredientLine = item => {
  const amount = itemAmount(item);
  const text = amount ? `${amount} ${item.unit ? 'de ' : ''}${item.name.charAt(0).toLowerCase()}${item.name.slice(1)}` : item.name;
  return item.part ? `${item.part}: ${text}` : text;
};

/** Procura no nome, nos ingredientes e nas observações: "abobora" acha tudo o que leva abóbora. Quem tem as palavras no nome vem antes. */
export const searchRecipes = (recipes, query, type = '') => {
  const words = fold(query).split(/\s+/).filter(Boolean);
  const inName = x => Number(words.every(w => fold(x.name).includes(w)));
  return recipes.filter(x => {
    const text = fold(`${x.name} ${(x.items || []).map(i => i.name).join(' ')} ${x.notes || ''}`);
    return (!type || typeOf(x) === type) && words.every(w => text.includes(w));
  }).sort((a, b) => inName(b) - inName(a) || byName(a, b));
};
/** Só entra na sugestão da semana a receita que dá para fazer: com preparo e com a maioria das quantidades. */
export const isComplete = ({ items = [], steps = [] }) => items.length > 2 && steps.length > 0 && items.filter(x => x.qty).length * 2 >= items.length;

/** No cardápio a receita ocupa o lugar de um ingrediente: o id dela entra em `parts`. */
export const recipeAsFood = recipe => ({
  id: recipe.id, name: recipe.name, group: 'receita', qty: null, unit: '', freezes: !!recipe.freezes, on: true, how: 'siga a receita', recipe,
});
