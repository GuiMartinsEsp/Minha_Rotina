# Minha rotina

App pessoal de rotina (PWA): linha do tempo do dia, hábitos, lista de compras, aba Nutri (cardápio da semana, receitas, o que dá para fazer com o que tem em casa e marmitas congeladas), aniversários e feriados nacionais. Abra pelo GitHub Pages e use "Adicionar à Tela de Início" no iPhone.

Os dados não ficam neste repositório: cada aparelho sincroniza com um repositório privado separado, usando uma chave de acesso guardada só no aparelho.

## Como o código está dividido

Não há etapa de build: o navegador carrega os módulos direto.

- `js/domain/`: regras sem tela nem internet (datas, linha do tempo do dia, hábitos, compras, receitas, cardápio e congelamento, registro rápido). É a parte coberta por testes.
- `js/store.js`: os dados no aparelho. As chaves e o formato também são lidos pelos widgets.
- `js/sync.js` e `js/github-file.js`: sincronização com o repositório privado.
- `js/ui/`: uma tela ou janela por arquivo.
- `css/`: `base.css` tem as cores, tamanhos e peças comuns; os outros seguem as telas.
- `widget/`: scripts do Scriptable para a Tela de Início.

## Antes de publicar

```
npm run release   # atualiza a versão em sw.js; sem isso os aparelhos continuam na versão antiga
npm test
```
