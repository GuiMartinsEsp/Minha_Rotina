// Lista de compras: categorias, categoria automática e leitura de "2 kg de arroz, leite".
import { byName, fold } from './text.js';

export const CATEGORIES = [
  ['horti', 'Hortifrúti'], ['merc', 'Mercearia'], ['acou', 'Carnes'], ['lat', 'Frios e laticínios'], ['pad', 'Padaria'],
  ['bebi', 'Bebidas'], ['limp', 'Limpeza'], ['hig', 'Higiene'], ['bebe', 'Bebê'], ['farm', 'Farmácia'], ['out', 'Outros'],
];
const CATEGORY_NAMES = Object.fromEntries(CATEGORIES);
export const categoryName = key => CATEGORY_NAMES[key] || CATEGORY_NAMES.out;

const PHRASES = {
  'leite condensado': 'merc', 'creme de leite': 'merc', 'agua sanitaria': 'limp', 'papel toalha': 'limp', 'saco de lixo': 'limp',
  'pasta de dente': 'hig', 'creme dental': 'hig', 'papel higienico': 'hig', 'fio dental': 'hig', 'lenco umedecido': 'bebe', 'cheiro verde': 'horti', 'pao de queijo': 'lat', 'cheiro-verde': 'horti', 'cream cheese': 'lat', 'doce de leite': 'merc', 'leite de coco': 'merc', 'leite em po': 'merc',
  'pasta de amendoim': 'merc', 'farinha de rosca': 'merc', 'pimenta de cheiro': 'horti', 'dedo-de-moca': 'horti', 'massa de pastel': 'lat', 'agua tonica': 'bebi', 'em po': 'merc', 'batata palha': 'merc', 'creme de ricota': 'lat', 'creme azedo': 'lat',
};
const WORDS = Object.entries({
  horti: 'banana maca tomate alface cebola alho batata cenoura fruta limao laranja mamao abacate verdura legume pimentao abobrinha uva morango couve brocolis melancia manga pera mandioca chuchu repolho beterraba pepino abobora coentro salsinha salsa cebolinha hortela manjericao alecrim tomilho endro louro cogumelo gengibre abacaxi acelga quiabo jabuticaba framboesa amora ameixa rucula espinafre kale berinjela jerimum capim maracuja tomatinho erva rama chalota cheiro',
  merc: 'arroz feijao macarrao acucar oleo cafe farinha molho biscoito bolacha aveia azeite tempero fuba condensado achocolatado granola milho ervilha atum sardinha extrato vinagre ketchup maionese mostarda gelatina fermento sal pimenta paprica oregano cominho colorau curcuma acafrao canela cravo chimichurri shoyu polvilho flocao cuscuz tapioca amido maisena chocolate cacau nescau nutella pacoca amendoim castanha noz tamara mel glucose baunilha azeitona lentilha grao soja panko cereal chia linhaca gergelim tahine misso coco massa espaguete penne fettuccine rigatoni passata pesto kitkat caldo chantilly pudim batatinha semolina bicarbonato adocante whey proteina xarope levedura tempero especiaria amendoa pistache cereal cereais flocos essencia lemon curry rosca creme',
  acou: 'carne frango peixe linguica bacon patinho alcatra costela peito coxa moida file picanha acem musculo salsicha calabresa sobrecoxa lombo maminha entrecote fraldinha acem coracao pepperoni salmao porco chourico bife',
  lat: 'leite queijo iogurte manteiga requeijao presunto mussarela mucarela ovo margarina parmesao cheddar provolone gorgonzola ricota cottage camembert stracchino gema nata tofu',
  pad: 'pao bolo torrada rosca baguete tortilla rap10 ciabatta',
  limp: 'detergente sabao amaciante sanitaria desinfetante esponja vassoura multiuso alcool',
  hig: 'shampoo xampu condicionador sabonete escova desodorante absorvente cotonete',
  bebe: 'fralda lenco umedecido pomada mamadeira chupeta',
  farm: 'remedio dipirona vitamina curativo termometro soro',
  bebi: 'agua suco refrigerante refri cerveja vinho cha vodca gin cachaca',
}).map(([key, words]) => [key, words.split(' ')]);

export const guessCategory = name => {
  const text = fold(name);
  const phrase = Object.keys(PHRASES).find(p => text.includes(p));
  if (phrase) return PHRASES[phrase];
  const words = text.split(/[\s-]+/).map(w => w.replace(/(?:o|a)es$/, 'ao')); // limões, pães
  for (const w of words) { // a primeira palavra conhecida decide: "molho de tomate" é mercearia
    const hit = WORDS.find(([, list]) => list.some(x => w === x || w === `${x}s` || w === `${x}es`));
    if (hit) return hit[0];
  }
  return 'out';
};

const UNIT = '(?:kg|quilos?|g|gramas?|ml|l|litros?|pct|pacotes?|cx|caixas?|latas?|garrafas?|d[uú]zias?|un|unidades?)';
const QTY_FIRST = new RegExp(`^(\\d+(?:[.,]\\d+)?)\\s*(${UNIT}(?=\\s))?\\s*(?:de\\s+)?(.+)$`, 'i');
const QTY_LAST = new RegExp(`^(.+?)\\s+(\\d+(?:[.,]\\d+)?\\s*${UNIT}?)$`, 'i');
const capitalize = s => s.replace(/^./, c => c.toUpperCase());

const parseEntry = text => {
  const first = QTY_FIRST.exec(text);
  if (first) return { name: capitalize(first[3]), qty: [first[1], first[2]].filter(Boolean).join(' ') };
  const last = QTY_LAST.exec(text);
  if (last) return { name: capitalize(last[1]), qty: last[2] };
  return { name: capitalize(text), qty: '' };
};

/** "comprar 2 kg de arroz, leite e banana" vira três itens, cada um com quantidade e categoria. */
export const parseGroceries = text => text
  .replace(/^\s*comprar\s+/i, '')
  .split(/\s*(?:;|\n|,(?!\d)|\s+e\s+)\s*/i)
  .map(part => part.trim())
  .filter(Boolean)
  .map(parseEntry)
  .map(item => ({ ...item, cat: guessCategory(item.name) }));

const createItem = fields => ({ id: crypto.randomUUID(), done: false, createdAt: Date.now(), ...fields });
export const createGroceries = text => parseGroceries(text).map(createItem);

export const groupByCategory = items => CATEGORIES
  .map(([key, name]) => ({ key, name, items: items.filter(x => (CATEGORY_NAMES[x.cat] ? x.cat : 'out') === key).sort(byName) }))
  .filter(group => group.items.length);

export const listAsMessage = items => ['*Lista de compras*', ...groupByCategory(items).map(g =>
  `\n*${g.name}*\n${g.items.map(x => `- ${x.name}${x.qty ? ` (${x.qty})` : ''}`).join('\n')}`)].join('\n');
