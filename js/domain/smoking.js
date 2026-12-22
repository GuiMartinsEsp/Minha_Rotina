// Conteúdo e contas da aba Parar de fumar. As fontes de cada número estão em SOURCES.
export const MILESTONES = [
  { days: 1 / 72, when: '20 minutos', what: 'A frequência cardíaca e a pressão arterial caem.' },
  { days: 0.5, when: '12 horas', what: 'O monóxido de carbono no sangue volta ao normal.' },
  { days: 14, when: '2 semanas', what: 'A circulação melhora e o pulmão começa a funcionar melhor (de 2 a 12 semanas).' },
  { days: 30, when: '1 mês', what: 'A tosse e a falta de ar começam a diminuir (de 1 a 9 meses).' },
  { days: 365, when: '1 ano', what: 'O risco de doença do coração cai para cerca da metade do de quem fuma.' },
  { days: 1825, when: '5 anos', what: 'O risco de AVC vai chegando ao de quem não fuma (de 5 a 15 anos).' },
  { days: 3650, when: '10 anos', what: 'O risco de câncer de pulmão cai para cerca da metade.' },
  { days: 5475, when: '15 anos', what: 'O risco de doença do coração fica igual ao de quem nunca fumou.' },
];
export const PLAN_STEPS = [
  ['motivos', 'Escrever meus motivos para parar'],
  ['gatilhos', 'Saber meus gatilhos (café, álcool, estresse, depois de comer)'],
  ['ubs', 'Procurar a UBS para o grupo e os remédios grátis'],
  ['medico', 'Conversar com um médico sobre remédio'],
  ['casa', 'Tirar cigarros, isqueiros e cinzeiros de casa e do carro'],
  ['avisar', 'Contar para pessoas próximas e pedir apoio'],
  ['plano', 'Combinar o que fazer na hora da vontade'],
];
/** Pessoas em cada 100 ainda sem fumar após 6 meses; `bar` é o meio da faixa. */
export const EVIDENCE = [
  { name: 'Sem remédio', label: '6', bar: 6, baseline: true },
  { name: 'Adesivo sozinho', label: '8', bar: 8 },
  { name: 'Bupropiona', label: '9', bar: 9 },
  { name: 'Goma ou pastilha sozinha', label: '9', bar: 9 },
  { name: 'Adesivo + goma juntos', label: '~14', bar: 14 },
  { name: 'Vareniclina', label: '12 a 16', bar: 14 },
  { name: 'Citisina', label: '10 a 18', bar: 14 },
];
export const SOURCES = [
  ['https://www.who.int/news-room/q-a-detail/health-benefits-of-smoking-cessation', 'OMS: benefícios de parar de fumar'],
  ['https://www.cochrane.org/CD015226/TOBACCO_how-effective-are-medications-and-e-cigarettes-quitting-smoking-and-what-works-best', 'Cochrane (2023): remédios e cigarro eletrônico para parar de fumar'],
  ['https://pubmed.ncbi.nlm.nih.gov/27009521/', 'Cochrane: remédio junto com apoio comportamental'],
  ['https://www.gov.br/saude/pt-br/assuntos/pcdt/arquivos/2020/pcdt_tabagismo.pdf', 'Ministério da Saúde: protocolo clínico do tabagismo (PCDT)'],
  ['https://ninho.inca.gov.br/jspui/bitstream/123456789/7139/1/tire-duvidas-pnct-2014.pdf', 'INCA: tire dúvidas sobre o programa do SUS'],
  ['https://site.cff.org.br/noticia/Noticias-gerais/08/06/2026/sus-amplia-oferta-de-tratamento-para-quem-deseja-parar-de-fumar-e-fortalece-papel-dos-farmaceuticos', 'CFF (2026): SUS amplia a oferta de tratamento'],
];

const CIGARETTES_PER_PACK = 20;
const toNumber = v => parseFloat(String(v ?? '').replace(',', '.')) || 0;

/** null enquanto faltar cigarros por dia ou preço do maço. */
export const savingsFor = ({ cpd, price }, days) => {
  const perDay = toNumber(cpd), pack = toNumber(price);
  if (!perDay || !pack) return null;
  const cigarettes = Math.round(days * perDay);
  return { cigarettes, money: (cigarettes / CIGARETTES_PER_PACK) * pack, perYear: (perDay * 365 / CIGARETTES_PER_PACK) * pack };
};
