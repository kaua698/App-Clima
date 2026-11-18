# Céu Editorial — aplicar a nova identidade no app

Data: 2026-11-18 · Status: aguardando aprovação

## Intenção

O app hoje tem a identidade "Edição": capa de jornal, papel e tinta, ferrugem, quase sem ícones. O Kauã aprovou uma nova direção visual, **Céu Editorial**: tons claros de azul e branco, cards de vidro, mais animações e a manchete gerada mantida como peça central. A proposta foi prototipada e aprovada no Claude Design:
https://claude.ai/artifact/7GTKfC6fC8RqpTKXMvvY6B

O pedido agora é aplicar essa identidade ao app de verdade, "nas proporções corretas": tamanhos que se ajustem a cada celular, em vez dos 390 px fixos do protótipo.

## Objetivos

- Trocar toda a apresentação visual das 4 abas (Capa, 48 horas, Arquivo e Cidades) e dos estados (carregando, erro, sem local, sem conexão) pela identidade Céu Editorial.
- Céu animado de fundo, reagindo à condição real (`ConditionKind`) e ao dia/noite (`current.isDay`).
- Vidro real (blur) em iOS e Android, com 4 níveis de opacidade.
- Sistema de movimento do protótipo, adaptado para Reanimated 4.
- Layout proporcional de celulares pequenos (320 px) a grandes (430 px), e conteúdo centralizado em tablet.

## Fora do escopo

- APIs, `services/`, `hooks/weather-context.tsx`, `utils/edition.ts`, `utils/format.ts`, cálculos, armazenamento e tipos: nada muda. Só a camada de apresentação (`app/`, `components/`, `constants/theme.ts`, fontes e assets de UI).
- Nenhuma tela, dado ou função nova.
- Ícone do app, splash e nome: ficam como estão (o app ainda não tem nome).

## O que não pode acontecer (anti-objetivos)

- Perder qualquer conteúdo ou função que existe hoje (ver "Inventário a preservar").
- Texto ilegível sobre o céu ou sobre partículas.
- Queda visível de fluidez em Android intermediário por causa de blur ou partículas.
- Animação que segure a pessoa: nenhum conteúdo pode levar mais de ~700 ms para ficar legível.

## Restrições

- Expo SDK 57, React Native 0.86, Reanimated 4.5 (API `.set()`), React Compiler ligado. Consultar https://docs.expo.dev/versions/v57.0.0/ (o `AGENTS.md` aponta para a v54 por engano).
- `expo-blur` (~57.0.3) no Android exige `BlurTargetView` + `blurTarget` + `blurMethod`. Sem isso, o Android mostra só um fundo semitransparente. `borderRadius` só funciona com `overflow: 'hidden'`. Usar `'dimezisBlurViewSdk31Plus'`: blur no Android 12+ e fallback translúcido abaixo disso.
- O app roda também na web (`output: static`); o blur precisa degradar sem quebrar.
- Instalação: `npx expo install expo-blur @expo-google-fonts/outfit @expo-google-fonts/figtree`.

## Abordagens consideradas

1. **Reescrever a apresentação sobre a mesma lógica (escolhida).** Novo `constants/theme.ts`, nova pasta `components/sky/` com componentes novos, e as telas reescritas usando os mesmos hooks e utils. Troca de visual limpa, sem tocar em dados.
2. **Reestilizar os componentes `edition/` existentes.** Menos arquivos novos, mas a estrutura deles (fios, colunas, mono) não combina com cards de vidro; acabaria virando reescrita com nomes antigos.
3. **Tema alternável (Edição ou Céu).** Mantém as duas identidades, mas dobra o trabalho e a manutenção. O pedido foi trocar, não escolher.

## Decisões de design

### Tema e cores

- Tema único claro. O céu segue o dia/noite real (`current.isDay`), e não mais o modo escuro do sistema. *(Decisão minha: a identidade aprovada é clara; o "escuro" vira o céu noturno.)*
- Tokens (iguais ao protótipo): tinta `#0C2340`, tinta 2 `#3B5675`, rótulo `#536C8A`, azul de ação `#1A5FCC`, azul claro `#8EC5FF`, céu base `#DCEBFA`, névoa `#F3F8FE`, noite `#0E2246`.
- Gradientes de céu por condição: os 8 do protótipo (por exemplo, limpo `#4F9BEA → #8DC3F6 → #CFE6FC → #F2F8FF`), feitos com `expo-linear-gradient` (já instalado).
- Texto do topo (cidade, temperatura e títulos sobre o céu) fica branco em trovoada e à noite; nos outros casos, tinta. Os cards continuam brancos sempre.
- `usePalette` e `Palette` são substituídos por um módulo de tokens fixo. A barra de status fica `light` à noite e em trovoada, `dark` no resto.
- `SystemUI.setBackgroundColorAsync` e o fundo do tema de navegação passam a usar o céu base `#DCEBFA`; as cenas das abas ficam com fundo transparente para o céu aparecer. *(Decisão minha.)*
- A splash continua escura no modo escuro do sistema (está fora do escopo), então pode haver um corte da splash escura para o céu claro. Ajustar a splash fica para depois.

### Tipografia

- Outfit (200, 300, 400, 500, 600) para números, manchete e títulos. Figtree (400, 500, 600, 700, 800) para texto e rótulos.
- O peso da temperatura muda com o calor (a ideia do `heatFont` atual): < 16° ExtraLight 200, < 24° Light 300, < 30° Regular 400, ≥ 30° Medium 500. Como as fontes são estáticas no RN, a troca de peso é instantânea, sem interpolação.
- Remover o carregamento de Barlow Condensed, Archivo e IBM Plex Mono. Desinstalar os pacotes fica como passo de limpeza no fim.

### Proporções (o pedido do Kauã)

- Base de desenho: largura 390. `useLayoutScale()` lê `useWindowDimensions()` e devolve:
  - `s = clamp(largura / 390, 0.85, 1.12)` para tamanhos de exibição: temperatura (150 × s), número do Arquivo, título h1, leitura do gráfico, raios grandes e alturas de gráfico.
  - Margem lateral: `clamp(largura × 0.041, 14, 24)`.
  - Largura máxima de conteúdo de 560 px, centralizada (tablet e web).
- Texto corrido e rótulos não escalam com a largura; respeitam a escala de fonte do sistema (`allowFontScaling`). Os números de exibição usam `maxFontSizeMultiplier={1.2}` para não estourar.
- Em telas menores que 360 px, a grade de indicadores (chuva, UV, vento) continua com 3 colunas, mas com padding e tamanhos reduzidos pelo `s`. A linha do dia esconde a barra de faixa abaixo de 340 px.
- Barra de abas: altura 66 × s, distância do fundo `max(insets.bottom, 12) + 8`. O conteúdo ganha padding inferior igual à altura da barra mais 24, para nada ficar escondido atrás dela.
- Topo: `insets.top + 12` (como hoje).

### Estrutura

- `app/(tabs)/_layout.tsx`: um `<SkyBackground>` único atrás das cenas (cenas com fundo transparente), envolvido em `BlurTargetView`. O ref vai por contexto (`SkyContext`) para todos os `Glass`. Assim o céu não é recriado a cada aba e faz crossfade quando a condição muda.
- Novos componentes em `components/sky/`:
  - `sky-background.tsx`: 8 gradientes em camadas, véu noturno, sol, lua, estrelas, nuvens, precipitação, névoa e clarão.
  - `glass.tsx`: `<Glass level={1|2|3|4}>` com BlurView, tint/overlay branco por nível, borda e brilho no topo; reflexo de entrada no nível 1.
  - `weather-icon.tsx`: os 8 ícones de traço do protótipo em `react-native-svg` (já instalado), com variante noturna para limpo e parcial.
  - `temp-hero.tsx`: número grande que conta até o novo valor, com peso pelo calor.
  - `headline.tsx`: manchete palavra por palavra com fade e subida (sem desfoque, que não é barato no RN).
  - `stat-tiles.tsx`: anel de chuva, régua de UV e bússola do vento.
  - `days-list.tsx`: linhas expansíveis com faixa mín–máx.
  - `facts-card.tsx`: "Hoje em números" com "Ver tudo".
  - `chart-48h.tsx`: curva em SVG com área, barras de chuva e cursor arrastável (gesture-handler).
  - `timeline.tsx`, `hour-grid.tsx`, `history-bars.tsx`, `tab-bar.tsx` (pílula de vidro), `notice.tsx` e `skeleton.tsx`.
- `components/edition/` é removido quando as telas não o usarem mais.

### Vidro (4 níveis)

| Nível | Uso | Branco por cima do blur | Intensidade (iOS) | Raio |
|---|---|---|---|---|
| 1 Destaque | manchete, gráfico 48 h, barras do Arquivo, busca, aviso | gradiente 72→40% | 40 | 28 |
| 2 Indicador | chuva/UV/vento, hora a hora, "Minha localização" | 48% | 30 | 22 |
| 3 Lista | próximos dias, hoje em números, linha do tempo, tabelas, seções | 76% | 25 | 24 |
| 4 Pílula | seções da Capa, pílula de edição | 30% | 20 | 999 |

- Borda de 1 px branca (82/66/90/58%) e sombra azulada suave (só no iOS; no Android, `elevation` baixa ou nenhuma, porque sombra em view translúcida fica feia).
- Fallback (Android < 12, web sem suporte ou modo econômico): sem blur e com o branco 10–15 pontos mais opaco, para manter o contraste.

### Céu animado

Tudo em Reanimated, só com transform e opacity, rodando na UI thread:

- **Sol:** pulso 1→1,06 em 7 s; raios girando (120 s por volta).
- **Lua e estrelas:** à noite; estrelas piscam.
- **Nuvens:** 6, sempre montadas. Por condição mudam posição, largura, cor e opacidade (1,6 s), com vaivém lateral de 22–42 s.
- **Precipitação:**
  - garoa: 18 traços;
  - chuva: 30 traços inclinados 9°;
  - trovoada: 36 traços, mais o clarão a cada 9 s;
  - neve: 26 flocos com balanço.
- **Névoa:** 4 faixas.
- **Troca de condição:** crossfade de 1,2 s.

As animações contínuas pausam quando o app vai para segundo plano (`AppState`). A ideia é usar `useFrameCallback` ou `withRepeat` cancelado.

### Movimento da interface

Conforme a página "Sistema de movimento" do canvas:

- **Curvas:**
  - Assentar: `Easing.bezier(.2,.8,.2,1)`;
  - Mola: `withSpring({ damping: 14, stiffness: 180 })`;
  - Atmosfera: `Easing.bezier(.65,0,.35,1)`.
- **Durações:** toque 160 ms, tela 460 ms, dados até 700 ms, céu 1,2–1,6 s.
- **Entradas:** cards entram em cascata (subir 18 px e escala .985, com 40–80 ms entre eles), via `entering` com delay.
- **Abas:** fade e deslizamento de 28 px do lado da aba. A animação `fade` do navegador vira um wrapper com `useIsFocused`.
- **Troca de seção:** o conteúdo entra pelo lado da seção, a temperatura conta (700 ms) e o céu faz crossfade.
- **Expansão:** cards abrem com altura animada (`measure` + `withTiming`) e as linhas aparecem em cascata.
- **Gráficos:**
  - a linha se desenha via `strokeDashoffset` animado;
  - as barras de chuva e do Arquivo crescem com `scaleY`;
  - o anel e a agulha usam mola.
- **Toque:** escala .96 em 160 ms e haptics como hoje (`tapFeedback` / `selectionFeedback`).
- **Movimento reduzido:** `useReducedMotion()` liga fades de 200 ms, deixa o céu estático (chuva parada a 55%), tira o clarão e mostra o número direto, seguindo a convenção atual do projeto.

### Inventário a preservar (conteúdo e funções que já existem)

- **Capa:**
  - masthead "O Tempo" com "EDIÇÃO DAS HH", cidade e linha de local ("SUA LOCALIZAÇÃO" / "LOCAL APROXIMADO") e data por extenso;
  - seções (AQUI + favoritas) com toque e arrastar para trocar (pan com limiar de 70 px);
  - temperatura, condição, sensação, mín e máx;
  - manchete e linha fina de `buildEdition()`;
  - indicadores de chuva %, UV máx. e vento;
  - dica "arraste a capa…";
  - "Atualizado às HH:MM · puxe para atualizar" ou o aviso de sem conexão;
  - pull-to-refresh real (`RefreshControl`);
  - Compartilhar a capa (`captureRef`, escondido na web);
  - Hoje em números com todos os 7 fatos e notas atuais;
  - Próximos dias (7);
  - Credit;
  - estados `needs-place` (com o texto de localização negada), erro, carregando e stale.
- **48 horas:**
  - as 48 h (hoje o `TempStrip`; vira a curva com barras de chuva);
  - "O que muda" de `buildTimeline()`;
  - "Hora a hora" com 24 células.
- **Arquivo:**
  - os 5 anos com cache;
  - "Tentar de novo";
  - a manchete "mais quente/fresco que a média" (ou "na média");
  - as barras com HOJE;
  - a tabela ano a ano (mín · máx · chuva).
- **Cidades:**
  - busca com debounce de 350 ms e erro de busca;
  - SALVAR/SALVA;
  - "Minha localização" ("VOCÊ ESTÁ LENDO" / "GPS DO CELULAR" / texto de negado);
  - "Suas seções" com temperatura atual, número e ×, mais a animação de saída;
  - o contador de seções;
  - tocar na cidade seleciona e volta para a Capa.
- **Geral:**
  - rótulos de acessibilidade em frases completas;
  - haptics;
  - web funcionando.

### Detalhes do protótipo que não entram (porque não existem no app)

- O protótipo mostrava a direção do vento só como seta. No app, a direção continua vindo de `windDirectionLabel()`; o detalhe dos dias expandidos usa só os campos de `DailyPoint` que existem (nascer/pôr, UV máx., chuva em mm, vento máx.).
- A "Lua 58%" do protótipo era exemplo; no app vem de `getMoonPhase()`.

## Riscos conhecidos

- `captureRef` pode não capturar o blur nativo. Nesse caso, a imagem compartilhada sai com o vidro sem desfoque. Se ficar feio, a captura renderiza o vidro no modo fallback (mais opaco) durante o print.
- Blur no Android abaixo do 12 fica translúcido (fallback). É aceitável e está documentado.
- Muitos `BlurView` na Capa (cerca de 8): medir a fluidez num Android real. Se pesar, os níveis 3 e 4 viram fallback sem blur.

## O que fica para quem implementar

- Divisão exata em componentes e nomes de props.
- Ajuste fino de intensidade e `blurReductionFactor` comparando iOS e Android.
- Como medir a altura para a expansão (`measure`, layout animations ou `LinearTransition`).
- Ordem de migração das telas.

## Como saber que deu certo

- `npm run lint` passa e o app abre no Expo Go (SDK 57) no Android e no iOS e na web.
- Conferir em larguras de 320, 360, 390 e 430 px e em tablet: nada cortado, temperatura proporcional, barra de abas sem cobrir conteúdo.
- Cada item do inventário continua presente e funcionando.
- Com "reduzir movimento" ligado: sem animações contínuas e sem clarão.
