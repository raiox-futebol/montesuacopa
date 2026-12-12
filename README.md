# Monte sua Copa – Copa do Mundo Feminina 2027

Site estático do **Raio-X Futebol de Mulheres** (@raiox_futebol). Calcula o preço dos ingressos (inteira) jogo a jogo, por categoria e quantidade (até 10 por jogo), e mostra a rota de cada seleção. O site não calcula desconto nenhum: o total é a soma dos preços inteiros.

## Estrutura

```
index.html          página
styles.css          estilos
app.js              lógica da calculadora
data/precos.json    PREÇOS (o arquivo que você vai editar com mais frequência)
data/jogos.json     calendário, estádios e confrontos
assets/mapas/*.png  mapas de categorias de cada estádio
assets/capas/*.jpg  capas dos posts do Instagram na faixa do Raio-X
```

## Como atualizar os preços

Edite `data/precos.json`. Cada estádio (pela UF) tem as fases com `[Cat. 1, Cat. 2, Cat. 3]`, inteira, em reais:

```json
"SP": { "semifinal": [180, 130, null] }
```

- `null` = categoria ainda sem preço (o botão fica desativado).
- Fase ausente (por exemplo, `final`) = o jogo aparece como "Preço não divulgado".
- `estimados` = categorias com valor ainda estimado, sem comprovante (ícone amarelo na tabela por fase). Exemplo: `"estimados": { "RJ": { "quartas": [1, 2] } }`. Quando o comprovante chegar, corrija o preço e tire a categoria daqui.
- A tabela "Preço por jogo, por fase" é montada a partir deste arquivo; não precisa editá-la à mão.
- `notas` = texto curto acima dos valores de uma fase na tabela por fase. Exemplo: `"notas": { "RJ": { "brasil": "(abertura)" } }`.
- `avisos_estadio` = aviso vermelho (texto com HTML) logo abaixo de um estádio. Hoje só SP (semifinal M61, Cat. 3 sem comprovante). Quando o comprovante chegar, preencha o preço e apague o aviso.
- Fases: `grupos`, `brasil` (jogos do Brasil na fase de grupos), `oitavas`, `quartas`, `semifinal`, `final`, `terceiro`.

## Depois do sorteio (11/12)

1. Em `data/selecoes.json`, troque `grupo` e `posicao` (1 a 4) de cada seleção pelos reais, incluindo as 3 vagas da repescagem (PO1–PO3). Hoje o arquivo tem só o Brasil (A1) e as outras vagas como "A definir"; a versão com grupos fictícios, usada para testes, está em `data/selecoes_ficticio.json`.
2. Os confrontos e horários vêm do calendário oficial da FIFA (11/12/2026), em `data/jogos.json`: cada jogo de grupo tem `selecoes` (as duas chaves de `data/selecoes.json`, na ordem oficial) e todos têm `hora`. Se a FIFA mudar algum jogo, edite ali.
3. O calendário (`data/jogos.json`) não muda.

## Publicar no Vercel

1. Suba esta pasta para um repositório no GitHub.
2. Em vercel.com: **Add New → Project**, escolha o repositório, deixe **Framework Preset = Other** e clique em **Deploy**.
3. Cada commit na branch principal publica uma nova versão.

> Para testar no computador, use um servidor local (por exemplo, `python3 -m http.server` dentro da pasta e abra http://localhost:8000). Abrindo o `index.html` direto do arquivo, o navegador bloqueia a leitura dos JSON.

## Versão 4 (ainda não publicada)

Feita para depois do sorteio de 11/12 e **não deve ir ao ar antes dele**: os grupos e as posições em `data/selecoes.json` são **fictícios** (teste), exceto o Brasil, que é o A1 oficial.

- Sem simulação de passaporte: só ingressos avulsos.
- Cada jogo tem um seletor de quantidade (1 a 10). O preço da linha, o resumo e o total são multiplicados pela quantidade. Valores sem centavos (R$ 1.650).
- Categoria: clicar marca o jogo; clicar de novo na mesma categoria desmarca (não há mais botão ×). Fundo translúcido na cor do setor; sólido quando marcado.
- Jogo sem preço: caixa "Preço não divulgado" ocupando as colunas de quantidade, categoria e preço.
- Quadro "Seleções classificadas": clicar numa seleção mostra a rota; clicar de novo, ou em "Ocultar rota" (na faixa do título), oculta. As 3 vagas da repescagem também são clicáveis (posição no lugar da bandeira). Abaixo dos grupos, os 3 confrontos sorteados da repescagem (`repescagem_chaves` em `data/selecoes.json`, sem clique): Repescagem 1 = Áustria x El Salvador, 2 = Venezuela x África do Sul, 3 = Haiti x Gana. Nos confrontos dos jogos, a vaga aparece abreviada ("Repesc. 1").
- Rota nos confrontos: o nome da seleção vira a tag dentro do texto do jogo. Azul-escuro na fase de grupos (certeza de jogo), azul-claro no mata-mata (possibilidade), no lugar de "1º Grupo X" ou "Venc. M..". Na final e no 3º lugar: "[Seleção] x Venc./Perd. da outra semi".
- Faixa vinho do Raio-X (de borda a borda) com as capas dos posts, no topo da página; a barra roxa e o aviso vermelho do topo saíram. O aviso da M61 (Cat. 3 sem comprovante) fica logo abaixo do estádio de São Paulo.
- Horário de cada jogo (calendário oficial, horário de Brasília) ao lado do código na lista de jogos.
- Possíveis confrontos no mata-mata (`possiveisHTML` no `app.js`), sempre visíveis numa linha própria embaixo do jogo, na largura toda da caixa; o "x" fica no meio e cada lado encosta nele: oitavas com as bandeiras das 4 seleções do grupo de cada lado; quartas só com as bandeiras, 4 por grupo (no celular, um grupo por linha de cada lado); semifinal, 3º lugar e final não mostram. Com uma seleção escolhida, a bandeira dela fica destacada. A final não mostra confronto ("Venc. M61 x Venc. M62" saiu); com seleção escolhida, continua "[Seleção] x Venc. da outra semi".
- Celular: o texto do confronto fica centralizado, com o "x" no meio da caixa.
- O "x" do confronto e da linha de bandeiras fica em negrito, cinza-escuro e um pouco maior.
- "Preço por jogo, por fase" com a faixa roxa de título, como "Seleções classificadas".
- Topo: caixas "1 Calcule custos" e "2 Acompanhe uma seleção" no lugar do aviso de pacotes e do aviso do sorteio.

## Celular (até 640 px)

Ajustes só para telas estreitas (bloco `@media (max-width: 640px)` no fim do `styles.css`; o desktop não muda):
- Faixa do Raio-X: título menor numa linha, texto quebrando, botões menores com a dica "Arraste para o lado" na mesma linha; capas embaixo, rolando para o lado.
- Seleções classificadas: título na 1ª linha; "29 de 32" à esquerda e "Ocultar rota" à direita na 2ª. Grupos e as 6 seleções da repescagem rolam juntos para o lado (página mais curta); as vagas da repescagem aparecem como "Repesc. 1/2/3".
- Rota da seleção em lista vertical (`#rota-mobile` no `index.html`, preenchida pelo `app.js`), no lugar do fluxograma.
- Cada jogo em 3 linhas: "M4 · Sexta · 25/06" e a fase à direita | confronto | quantidade, categorias e preço (ou "Preço não divulgado"). Dia da semana por extenso, sem "-feira". Cabeçalho Qtd./Categoria/Inteira escondido. Botões maiores.
- Estádios recolhidos: aparece só o título; tocar abre e fecha a seção inteira (com o aviso vermelho de SP junto). Com uma seleção escolhida, o título mostra quantos jogos da rota estão naquele estádio (ex.: "2 jogos da rota").
- Mapa do estádio recolhido em "Ver mapa do estádio", logo abaixo do nome do estádio, acima da lista de jogos.
- "Seu resumo" só com a altura do conteúdo, e barra fixa no rodapé com jogos, ingressos e total quando há jogo marcado.
- Aviso vermelho com letra menor e dica "Arraste para o lado" na tabela por fase e nas capas.

## Regulamento do sorteio (Draw Procedures, FIFA) — o que vale para o site

- Brasil = A1 (fixo). Os outros 7 cabeças do pote 1 ficam sempre na posição 1 do grupo sorteado.
- Posição no grupo por pote (Apêndice B):
  - pote 2: A3, B4, C2, D3, E4, F2, G3, H4
  - pote 3: A2, B3, C4, D2, E3, F4, G2, H3
  - pote 4 (inclui as 3 vagas da repescagem): A4, B2, C3, D4, E2, F3, G4, H2
- Mata-mata (Apêndice A) confere com `data/jogos.json`: M49 1A x 2B, M50 1C x 2D, M51 1B x 2A, M52 1D x 2C, M53 1E x 2F, M54 1G x 2H, M55 1F x 2E, M56 1H x 2G; quartas M57 (49-50), M58 (53-54), M59 (51-52), M60 (55-56); semis M61 (57-58), M62 (59-60).
- Estádios e jogos ficam como estão; após o sorteio a FIFA só confirma os horários.
- Ordem dos confrontos dentro do grupo: vem do calendário oficial (campo `selecoes` em `data/jogos.json`). Em todos os grupos, a posição 1 enfrenta a 2, a 3 e a 4, nessa ordem (rodada 1: 1 x 2 e 3 x 4; rodada 2: 1 x 3 e 2 x 4; rodada 3: 1 x 4 e 2 x 3).
- Dica da M61 (`dicas_estadio` em `data/precos.json`): caixa clara com borda azul logo abaixo do aviso vermelho de São Paulo, sugerindo simular com a Cat. 2.
