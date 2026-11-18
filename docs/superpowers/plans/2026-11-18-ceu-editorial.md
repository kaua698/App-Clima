# Céu Editorial Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Substituir a identidade visual "Edição" pela "Céu Editorial" (céu animado, vidro em 4 níveis, Outfit + Figtree, layout proporcional) nas 4 abas, sem tocar em dados, APIs ou lógica editorial.

**Architecture:** Um `SkyProvider` no layout das abas desenha um céu único (gradientes + nuvens + partículas em Reanimated) dentro de um `BlurTargetView`; todos os cards de vidro (`<Glass level>`) usam esse alvo via contexto. As telas são reescritas com componentes novos em `components/sky/`, consumindo os mesmos `useWeather()`, `buildEdition()`, `buildTimeline()` e `utils/format.ts`. Proporções saem de uma função pura `layoutScale(width)`.

**Tech Stack:** Expo SDK 57, React Native 0.86, expo-router (js-tabs), Reanimated 4.5 (`.set()`), react-native-gesture-handler, expo-blur ~57.0.3, expo-linear-gradient, react-native-svg, @expo-google-fonts/outfit e figtree, jest-expo.

**Spec:** `docs/superpowers/specs/2026-11-18-ceu-editorial-design.md` (protótipo de referência: https://claude.ai/artifact/7GTKfC6fC8RqpTKXMvvY6B)

## Global Constraints

- Docs de referência: https://docs.expo.dev/versions/v57.0.0/ (não v54).
- Não modificar: `services/`, `hooks/weather-context.tsx`, `utils/edition.ts`, `utils/format.ts`, `utils/moon.ts`, `types/`, `constants/weather-codes.ts`.
- Tokens: tinta `#0C2340`, tinta 2 `#3B5675`, rótulo `#536C8A`, azul `#1A5FCC`, azul claro `#8EC5FF`, céu base `#DCEBFA`, névoa `#F3F8FE`, noite `#0E2246`. Nunca hex nas telas: só via `colors`.
- Fontes: Outfit 200/300/400/500/600 (números, manchete, títulos); Figtree 400/500/600/700/800 (texto, rótulos).
- Blur Android: `blurMethod="dimezisBlurViewSdk31Plus"` + `blurTarget` de um `BlurTargetView`; `overflow: 'hidden'` para o raio.
- Curvas: Assentar `Easing.bezier(0.2,0.8,0.2,1)`, Atmosfera `Easing.bezier(0.65,0,0.35,1)`, Mola `{ damping: 14, stiffness: 180 }`. Durações: toque 160, tela 460, dados ≤ 700, céu 1200–1600 ms.
- Movimento reduzido (`useReducedMotion()`): fades de 200 ms, céu estático (precipitação parada a opacidade 0.55), sem clarão, número sem contagem.
- Só `transform`/`opacity` em animações contínuas; pausar com o app em segundo plano.
- Todo texto em PT-BR; rótulos de acessibilidade em frases completas; haptics via `tapFeedback()`/`selectionFeedback()` como hoje.
- Imports com `@/`; arquivos kebab-case; `StyleSheet.create` no fim; comentários curtos em português.
- Trabalho na branch `redesign/ceu-editorial`.

## Review Focus

1. **Largura de 320 px** (iPhone SE 1ª geração, Androids pequenos): nada cortado; temperatura, 3 indicadores e linha do dia cabem. Coberto pelos testes de `layoutScale` (Task 1) e pela checagem visual da Task 9.
2. **Fonte do sistema em 130%+**: rótulos quebram linha em vez de cortar; números de exibição limitados com `maxFontSizeMultiplier={1.2}`. Checagem visual na Task 9.
3. **Sem previsão ainda** (`bundle == null`: `loading`, `needs-place`, `error`): o céu usa a cena padrão (`partly`, dia) e não quebra. Teste `skyScene` com o padrão na Task 2.
4. **Android < 12 e web** sem blur real: o card fica legível com o fallback mais opaco. Teste `glassStyle(level, false)` na Task 3.
5. **Série de 48 h com temperatura constante ou menos de 2 pontos**: o gráfico não gera `NaN`. Testes de `buildCurve` na Task 6.

---

### Task 0: Branch, dependências e testes

**Files:**
- Modify: `package.json` (deps + script `"test": "jest"` + `"jest": { "preset": "jest-expo" }`)

- [ ] **Step 1:** Perguntar ao Kauã o que fazer com as mudanças não commitadas atuais (`git status`). Depois: `git checkout -b redesign/ceu-editorial`.
- [ ] **Step 2:** `npx expo install expo-blur @expo-google-fonts/outfit @expo-google-fonts/figtree jest-expo jest @types/jest`
- [ ] **Step 3:** Adicionar o script `test` e o preset `jest-expo` no `package.json`. Criar `utils/__tests__/smoke.test.ts` com `test('roda', () => expect(1).toBe(1))`.
- [ ] **Step 4:** `npm test` → PASS (1 teste). Apagar o smoke test.
- [ ] **Step 5:** Commit `chore: dependências do Céu Editorial e jest-expo`.

### Task 1: Tokens, fontes, movimento e proporções

**Files:**
- Rewrite: `constants/theme.ts`
- Create: `constants/motion.ts`, `utils/layout.ts`, `utils/__tests__/layout.test.ts`, `constants/__tests__/theme.test.ts`
- Modify: `app/_layout.tsx` (fontes, fundo `#DCEBFA`, StatusBar vem do céu na Task 2: aqui fica `dark`)

**Interfaces:**
- Produces:
  - `colors` (objeto `as const` com as chaves `ink, ink2, label, blue, blueLight, skyBase, mist, night, white`).
  - `fonts` com as chaves `display200 'Outfit_200ExtraLight'`, `display300 'Outfit_300Light'`, `display400 'Outfit_400Regular'`, `display500 'Outfit_500Medium'`, `display600 'Outfit_600SemiBold'`, `body 'Figtree_400Regular'`, `bodyMedium 'Figtree_500Medium'`, `bodySemi 'Figtree_600SemiBold'`, `bodyBold 'Figtree_700Bold'`, `bodyHeavy 'Figtree_800ExtraBold'`.
  - `heatFont(t: number): string`.
  - `type GlassLevel = 1 | 2 | 3 | 4`.
  - `glassSpec: Record<GlassLevel, { overlay: [string, string]; intensity: number; radius: number; border: string }>`.
  - `glassStyle(level: GlassLevel, blurAvailable: boolean): { overlay: [string, string]; border: string; radius: number }`.
  - `motion` em `constants/motion.ts`: `{ settle, atmos, spring, tap: 160, screen: 460, data: 700, sky: 1200 }`.
  - `layoutScale(width: number): { s: number; gutter: number; contentWidth: number; compact: boolean; tiny: boolean }` e `useLayoutScale()`, que retorna o mesmo a partir de `useWindowDimensions().width`.

- [ ] **Step 1: Testes que falham**

```ts
// utils/__tests__/layout.test.ts
import { layoutScale } from '@/utils/layout';
test('390 é a base', () => expect(layoutScale(390)).toMatchObject({ s: 1, gutter: 16, compact: false, tiny: false }));
test('320 limita escala e marca tiny', () => expect(layoutScale(320)).toMatchObject({ s: 0.85, gutter: 14, compact: true, tiny: true }));
test('430', () => expect(layoutScale(430).s).toBeCloseTo(1.103, 2));
test('tablet trava em 1.12 e conteúdo em 560', () => {
  const l = layoutScale(1024);
  expect(l.s).toBe(1.12);
  expect(l.gutter).toBe(24);
  expect(l.contentWidth).toBe(560 - 48);
});
```

```ts
// constants/__tests__/theme.test.ts
import { glassStyle, heatFont } from '@/constants/theme';
test.each([[10, 'Outfit_200ExtraLight'], [16, 'Outfit_300Light'], [24, 'Outfit_400Regular'], [30, 'Outfit_500Medium']])('heatFont(%d)', (t, f) => expect(heatFont(t)).toBe(f));
test('fallback sem blur fica mais opaco', () => {
  const alpha = (c: string) => Number(c.match(/[\d.]+\)$/)![0].slice(0, -1));
  expect(alpha(glassStyle(2, false).overlay[0])).toBeCloseTo(alpha(glassStyle(2, true).overlay[0]) + 0.12, 2);
});
```

- [ ] **Step 2:** `npm test` → FAIL (módulos não existem).
- [ ] **Step 3:** Implementar. `layoutScale`: `s = clamp(w/390, 0.85, 1.12)` arredondado a 3 casas; `gutter = clamp(round(w*0.041), 14, 24)`; `contentWidth = min(w, 560) - 2*gutter`; `compact = w < 360`; `tiny = w < 340`.
  - Valores de `glassSpec` (spec, tabela "Vidro"):
    - 1: overlay `['rgba(255,255,255,0.72)','rgba(255,255,255,0.40)']`, intensity 40, raio 28, borda `rgba(255,255,255,0.82)`;
    - 2: `['rgba(255,255,255,0.48)', igual]`, 30, 22, `0.66`;
    - 3: `0.76`, 25, 24, `0.90`;
    - 4: `0.30`, 20, 999, `0.58`.
  - Fallback: +0.12 de alpha em cada overlay, com teto de 0.92.
- [ ] **Step 4:** Em `app/_layout.tsx`: carregar as 10 fontes novas no lugar das antigas; `SystemUI.setBackgroundColorAsync(colors.skyBase)`; navTheme claro com `background: 'transparent'`; remover `usePalette`.
- [ ] **Step 5:** `npm test` → PASS. O `npx tsc --noEmit` vai falhar nas telas que usam a paleta antiga: esperado até a Task 8. A partir daqui, o comando de verificação por task é `npm test && npm run lint`.
- [ ] **Step 6:** Commit `feat: tokens, fontes e proporções do Céu Editorial`.

### Task 2: Céu animado e contexto

**Files:**
- Create: `constants/sky.ts`, `constants/__tests__/sky.test.ts`, `components/sky/sky-context.tsx`, `components/sky/sky-background.tsx`
- Modify: `app/(tabs)/_layout.tsx`

**Interfaces:**
- Consumes: `colors`, `motion`.
- Produces:
  - `type CloudSlot = { left: number; top: number; width: number; opacity: number; color: string }` (percentuais).
  - `type SkyScene = { gradient: [string, string, string, string]; clouds: CloudSlot[]; precip: { type: 'drizzle' | 'rain' | 'storm' | 'snow'; count: number; minDuration: number; spread: number } | null; sun: 'full' | 'partly' | 'fog' | null; moon: boolean; stars: boolean; fog: boolean; flash: boolean; topInkLight: boolean }`.
  - `skyScene(kind: ConditionKind, isDay: boolean): SkyScene`.
  - `SkyProvider({ children })`.
  - `useSky(): { scene: SkyScene; kind: ConditionKind; isDay: boolean; blurTarget: RefObject<View | null>; topInk: string; topInkSoft: string }`.
  - `SkyBackground()`.

- [ ] **Step 1: Testes que falham** (`constants/__tests__/sky.test.ts`)

```ts
import { skyScene } from '@/constants/sky';
test('sempre 6 nuvens', () => (['clear','partly','cloudy','fog','drizzle','rain','storm','snow'] as const).forEach(k => expect(skyScene(k, true).clouds).toHaveLength(6)));
test('limpo de dia', () => { const s = skyScene('clear', true); expect(s.sun).toBe('full'); expect(s.precip).toBeNull(); expect(s.clouds.every(c => c.opacity === 0)).toBe(true); expect(s.topInkLight).toBe(false); });
test('trovoada', () => { const s = skyScene('storm', true); expect(s.flash).toBe(true); expect(s.precip).toMatchObject({ type: 'storm', count: 36 }); expect(s.topInkLight).toBe(true); });
test('noite limpa', () => { const s = skyScene('clear', false); expect(s.sun).toBeNull(); expect(s.moon).toBe(true); expect(s.stars).toBe(true); expect(s.topInkLight).toBe(true); });
test('neblina', () => { const s = skyScene('fog', true); expect(s.fog).toBe(true); expect(s.sun).toBe('fog'); });
test('neve', () => expect(skyScene('snow', true).precip).toMatchObject({ type: 'snow', count: 26 }));
```

- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3: `constants/sky.ts`**
  - Copiar do `Ceu.dc.html` do protótipo: os 8 gradientes (`.ceu-sky-*`), `CEU_CLOUDS` e `CEU_PRECIP`.
  - Precipitação: garoa `{18, 1.1, 0.5}`, chuva `{30, 0.55, 0.3}`, trovoada `{36, 0.45, 0.25}`, neve `{26, 7, 5}` (em segundos).
  - À noite: opacidade das nuvens × 0.75 e cor `#9FB3CF`.
  - `sun` é `'full'` para clear, `'partly'` para partly e `'fog'` para fog; só de dia.
  - `moon` quando `!isDay` e a condição seria de sol.
  - `stars` quando `!isDay` e a condição é clear ou partly.
  - `topInkLight = !isDay || kind === 'storm'`.
- [ ] **Step 4: `sky-context.tsx`**
  - `SkyProvider` lê `useWeather().bundle`: `kind = describeCode(current.code).kind` e `isDay = current.isDay`. Sem bundle: `'partly'` e `true`.
  - Cria o `useRef<View>(null)` do alvo de blur.
  - `topInk`: `colors.white` quando `topInkLight`, senão `colors.ink`.
  - `topInkSoft`: `'rgba(255,255,255,0.88)'` ou `'#2E4A6B'`.
- [ ] **Step 5: `sky-background.tsx`** (`StyleSheet.absoluteFill`, `pointerEvents="none"`)
  - **Céu:** 8 `LinearGradient` empilhados, cada um com opacidade animada (1 no ativo) em `motion.sky` + Atmosfera. Véu noturno com gradiente `#0E2246 → #22427A → rgba(96,130,182,.55) → transparente`, opacidade 1 à noite.
  - **Sol:** halo com `radial` via SVG `RadialGradient` (react-native-svg), escala 1→1.06 em 7 s (`withRepeat`, reverse). Os raios ficam fora no RN; o halo basta. *(Decisão: os raios cônicos não existem no RN sem shader.)*
  - **Lua e estrelas:** lua é um círculo branco com sombra suave. Estrelas: 26 pontos de 2 px com posição determinística (`rnd(i, s)` igual ao protótipo) e opacidade 0.25↔1 em 4,5 s.
  - **Nuvens:** 6 `CloudShape` (3 views arredondadas, como o `::before/::after` do protótipo). `left`/`top`/`width` em `%` da tela convertidos para px via `useWindowDimensions`, animados com `withTiming(1600, atmos)`; cor e opacidade com 1200 ms. Vaivém `translateX ±7%` da largura da nuvem, 22 + i×4 s, `withRepeat(-1, true)`.
  - **Precipitação:** `count` colunas de altura da tela, cada uma com `translateY` de `-12%` a `100%` da altura, duração `minDuration + rnd*spread`, linear, `withRepeat`. O traço é uma view de 1.5 × 6.5% da altura (garoa: 1 × 2.4%; neve: círculo de 5 px com `translateX` oscilando ±8 px). Chuva e trovoada giram o contêiner 9°.
  - **Névoa:** 4 faixas com `LinearGradient` horizontal de transparente → branco 0.88 → transparente, `translateX ±9%`, 21–29 s.
  - **Clarão:** opacidade `0 → 0.7 → 0 → 0.4 → 0` dentro de um ciclo de 9 s (`withSequence` + `withDelay` em `withRepeat`).
  - **Movimento reduzido:** nenhum `withRepeat`; precipitação estática com opacidade 0.55; sem clarão.
  - **Segundo plano:** `AppState` diferente de `active` → `cancelAnimation` em todos os valores contínuos; recomeçam ao voltar.
- [ ] **Step 6: `app/(tabs)/_layout.tsx`**
  - `<SkyProvider>` envolvendo um `View flex:1` com, nesta ordem: `<BlurTargetView ref={blurTarget} style={absoluteFill}><SkyBackground/></BlurTargetView>` e depois `<Tabs ... sceneStyle={{ backgroundColor: 'transparent' }} animation="none">`. As cenas renderizam depois do alvo, como pede a doc.
  - `StatusBar` daqui: `light` quando `topInkLight`, senão `dark`. Remover a do root.
- [ ] **Step 7:** `npm test` → PASS. `npx expo start --web`: o céu aparece atrás da Capa antiga sem erro no console.
- [ ] **Step 8:** Commit `feat: céu animado por condição e dia/noite`.

### Task 3: Vidro, toque, ícones e moldura de tela

**Files:**
- Create: `components/sky/glass.tsx`, `components/sky/tap.tsx`, `components/sky/weather-icon.tsx`, `components/sky/sky-screen.tsx`, `components/sky/tab-direction.ts`, `components/sky/rise.tsx`, `components/sky/ui.tsx`, `components/sky/notice.tsx`, `components/sky/skeleton.tsx`, `components/sky/__tests__/blur.test.ts`

**Interfaces:**
- Consumes: `useSky().blurTarget`, `glassStyle`, `glassSpec`, `useLayoutScale`, `motion`.
- Produces:
  - `canBlur(os: string, version: number | string): boolean`: iOS true; Android quando `Number(version) >= 31`; web false.
  - `<Glass level={GlassLevel} style? sheen?: boolean>`: BlurView, ou overlay de fallback quando `!canBlur`. `sheen` faz uma faixa diagonal branca a 60% atravessar uma vez em 1500 ms, com 350 ms de atraso.
  - `<Tap onPress style? accessibilityLabel? accessibilityRole? haptic?: 'tap' | 'selection'>`: escala .96 em 160 ms.
  - `<WeatherIcon kind: ConditionKind night?: boolean size?: number color?: string>`: paths do `Icon.dc.html`.
  - `setTabDirection(d: 1 | -1)` e `getTabDirection(): 1 | -1`.
  - `<SkyScreen refreshing? onRefresh? children scrollProps?>`: ScrollView transparente com `paddingTop: insets.top + 12`, `paddingHorizontal: gutter`, conteúdo `maxWidth: 560` centralizado, `paddingBottom: tabBarHeight + 24` (`tabBarHeight = round(66*s) + max(insets.bottom, 12) + 8`). Ao ganhar foco, entra com fade e `translateX(28 * getTabDirection())` → 0 em `motion.screen` (Assentar).
  - `<Rise delay={ms} style?>`: `entering` customizado de `translateY 18` + `scale .985` + opacity 0 → identidade em 620 ms, Assentar. Com movimento reduzido, `FadeIn.duration(200)`.
  - `ui.tsx`: `Kicker`, `SectionTitle({ title, right? })`, `Credit()` ("DADOS: OPEN-METEO.COM"), `PillButton({ label, onPress, variant: 'primary' | 'ghost', icon? })` com altura 50.
  - `<Notice kicker title message primary? secondary?>` dentro de `Glass` nível 1.
  - `<Skeleton width height radius?>`: brilho que varre em 1,3 s; estático com movimento reduzido.

- [ ] **Step 1:** Teste que falha: `canBlur('ios', '17') === true`, `canBlur('android', 30) === false`, `canBlur('android', 31) === true`, `canBlur('web', 0) === false`.
- [ ] **Step 2:** `npm test` → FAIL. **Step 3:** Implementar os arquivos acima. No `BlurView`: `tint="light"`, `intensity={glassSpec[level].intensity}`, `blurMethod="dimezisBlurViewSdk31Plus"`, `blurTarget={blurTarget}`, `style={{ borderRadius, overflow: 'hidden', borderWidth: 1, borderColor }}`, com o overlay `LinearGradient` por cima. Sombra só no iOS: `shadowColor colors.ink`, opacidade .18, raio 24, y 12.
- [ ] **Step 4:** `npm test` → PASS. **Step 5:** Commit `feat: vidro, toque, ícones e moldura das telas`.

### Task 4: Barra de abas em pílula de vidro

**Files:** Rewrite `components/sky/tab-bar.tsx` (novo); `app/(tabs)/_layout.tsx` passa a usá-lo.

**Interfaces:** Consumes `Glass`, `Tap`, `setTabDirection`, `useLayoutScale`. Mantém a assinatura `TabBar(props: BottomTabBarProps)`.

- [ ] **Step 1: Implementar**
  - Pílula `Glass` nível 1 (sem sheen), posição absoluta, `left`/`right = gutter`, `bottom = max(insets.bottom, 12) + 8`, altura `round(66*s)`, padding 4.
  - 4 itens iguais com ícone SVG (traços do `Main.dc.html`: capa, curva, arquivo, pin) e título (`options.title`), Figtree 800, 11 px.
  - Indicador branco sólido, raio 999, com `translateX = index * slotWidth` em `withSpring(motion.spring)`.
  - Ícone ativo com escala 1.1 em mola; cores: ativo `colors.blue`, inativo `colors.label`.
  - No toque, antes de navegar: `setTabDirection(newIndex > state.index ? 1 : -1)`; `selectionFeedback()`.
  - Manter o `tabPress` emit e o `accessibilityRole="tab"`.
- [ ] **Step 2: Verificar** `npm run lint` sem erros novos; na web, trocar de aba desliza o indicador.
- [ ] **Step 3:** Commit `feat: barra de abas em vidro`.

### Task 5: Capa

**Files:**
- Create: `components/sky/temp-hero.tsx`, `components/sky/headline.tsx`, `components/sky/stat-tiles.tsx`, `components/sky/facts-card.tsx`, `components/sky/days-list.tsx`, `components/sky/sections-row.tsx`, `components/sky/expand.tsx`
- Rewrite: `app/(tabs)/index.tsx`

**Interfaces:**
- Produces:
  - `<TempHero value: number s: number color: string>`: Outfit `heatFont(value)`, `fontSize = round(150*s)`, `letterSpacing -0.07*fontSize`, `maxFontSizeMultiplier={1.2}`; "°" em Outfit 200 a 46%. Conta do valor anterior ao novo em `motion.data` (ease-out cúbico) com `useSharedValue` + `useAnimatedReaction` → `runOnJS(setShown)`; com movimento reduzido, troca direto.
  - `<Headline text delay?>`: palavras em `Animated.Text` inline com `entering` fade + subida de 0,45 em, 55 ms entre elas, começando em `delay` (240 por padrão). Outfit 500, `round(27*s)`.
  - `<StatTiles rainPct uvMax windKmh windDeg>`: 3 `Glass` nível 2 em linha (gap 10).
    - Anel SVG `r=20`, traço 5, `strokeDashoffset` animado de 125.66 até `125.66*(1-p)` em 1100 ms (Assentar, atraso 400).
    - Régua de UV com gradiente `#A9D6FF → #3C8CF0 → #1A4FA8 → #0C2340` e ponto em `min(uv,12)/12`, mola.
    - Bússola de 44 px com seta girando até `windDeg + 180`, mola, partindo de −120°; rótulo `uvLevel(uv).label`.
    - Com `compact`, padding 10 e anel de 48 px.
  - `<Expand open: boolean>`: mede o conteúdo com `onLayout`; anima a altura em 460 ms (Assentar); filhos com opacidade e `translateY -6 → 0`.
  - `<FactsCard main: Fact[] more: Fact[]>` com `type Fact = { label; value; note?; accent? }`: `Glass` nível 3, título "Hoje em números" e o botão "Ver tudo"/"Recolher" com chevron girando 180° (mola).
  - `<DaysList days: DailyPoint[] todayDate: string>`: `Glass` nível 3, título "Próximos dias" e à direita "CHUVA · MÍN · MÁX".
    - Linha `Tap` com `weekdayLabel`, `WeatherIcon`, chuva % (azul se ≥ 50), mín, faixa e máx.
    - Faixa com gradiente `#8EC5FF → #1A5FCC` e `scaleX` de 0→1 com atraso `520 + i*60`; escondida quando `tiny`.
    - Ao tocar, `Expand` abre 4 células: "Nascer e pôr" (`clockLabel` × 2), "UV máx." (`round(uvMax) · uvLevel`), "Chuva" (`precipitationSum ≥ 0.1 ? 'x,x mm' : 'Sem chuva'`) e "Vento máx." (`round(windMax) km/h`). Só uma aberta por vez.
    - `accessibilityLabel` completo, como no protótipo.
  - `<SectionsRow sections: Place[] activeIndex onPick(place)>`: pílulas `Glass` nível 4 em ScrollView horizontal; a ativa fica branca sólida com texto azul.
- [ ] **Step 1: Reescrever `index.tsx`** dentro de `SkyScreen` (com `refreshing`/`onRefresh` reais), mantendo cada item do inventário do spec na ordem:
  1. Cabeçalho: "O Tempo" (Outfit 600 18) + pílula nível 4 "EDIÇÃO DAS {h}H".
  2. `place.name` (Outfit 500 `round(30*s)`) + placeLine e `mastheadDate()` em `topInkSoft`.
  3. `SectionsRow` (se houver favoritas).
  4. Aviso stale (Glass nível 3: "SEM CONEXÃO · MOSTRANDO A EDIÇÃO DAS HH:MM").
  5. Bloco herói em `topInk`: condição em caixa alta, `TempHero`, "Sensação de X° · mín. X° · máx. X°".
  6. `Glass` nível 1 com sheen: kicker "MANCHETE · EDIÇÃO DAS {h}H", `Headline`, linha fina.
  7. `StatTiles`.
  8. Dica "← ARRASTE A CAPA PARA TROCAR DE CIDADE →" (se houver 2+ seções) e "ATUALIZADO ÀS HH:MM · PUXE PARA ATUALIZAR".
  9. "Compartilhar a capa" (`PillButton` ghost, escondido na web).
  10. `FactsCard`: os 4 primeiros fatos em `main` (umidade, vento com `windDirectionLabel`, UV agora, ar se existir) e o resto em `more` (pressão, sol, lua).
  11. `DaysList`.
  12. `Credit`.

  Detalhes:
  - Manter o mesmo `GestureDetector` de pan (limiar 70, `activeOffsetX ±30`, `failOffsetY ±14`) e o `captureRef` no bloco dos itens 1 a 7. `turnPage` chama `setTabDirection(direction)` antes de `selectPlace`.
  - O conteúdo dos itens 5 a 11 fica em `Animated.View key={place.id}` com `Rise` em cascata: 0, 50, 90, 130, 200, 260, 300, 340, 380, 420, 470 ms.
  - Estados: `needs-place` ou erro sem dados → `Notice` com os mesmos textos e botões de hoje. Sem bundle → esqueletos (cabeçalho, número, card com barra indeterminada e 3 indicadores).
- [ ] **Step 2: Verificar** `npm test && npm run lint`; na web, trocar de seção anima o número, o céu muda e "Ver tudo" e os dias expandem.
- [ ] **Step 3:** Commit `feat: Capa no Céu Editorial`.

### Task 6: 48 horas

**Files:**
- Create: `utils/chart.ts`, `utils/__tests__/chart.test.ts`, `components/sky/chart-48h.tsx`, `components/sky/timeline.tsx`, `components/sky/hour-grid.tsx`
- Rewrite: `app/(tabs)/previsao.tsx`

**Interfaces:**
- Produces: `buildCurve(values: number[], width: number, height: number, padTop = 14, padBottom = 14): { line: string; area: string; points: { x: number; y: number }[] }`.
  - Curva quadrática pelos pontos médios, como `lineD` no `Main.dc.html`.
  - A área fecha com `L{width},{height} L0,{height} Z`.
  - Com faixa zero, usa `span = 1`; com 1 ponto, `x = 0`.

- [ ] **Step 1: Testes que falham**

```ts
import { buildCurve } from '@/utils/chart';
const v = Array.from({ length: 48 }, (_, i) => 20 + (i % 10));
test('48 pontos nas pontas', () => { const c = buildCurve(v, 330, 140); expect(c.points).toHaveLength(48); expect(c.points[0].x).toBe(0); expect(c.points[47].x).toBe(330); });
test('mín embaixo, máx em cima', () => { const c = buildCurve([10, 20], 100, 140); expect(c.points[0].y).toBe(126); expect(c.points[1].y).toBe(14); });
test('formato do path', () => { const c = buildCurve(v, 330, 140); expect(c.line.startsWith('M0,')).toBe(true); expect(c.area.endsWith('Z')).toBe(true); });
test('constante sem NaN', () => expect(buildCurve([22, 22, 22], 300, 140).line).not.toMatch(/NaN/));
test('um ponto sem NaN', () => expect(buildCurve([22], 300, 140).line).not.toMatch(/NaN/));
```

- [ ] **Step 2:** `npm test` → FAIL. **Step 3:** Implementar `buildCurve`.
- [ ] **Step 4: Componentes**
  - `<Chart48h hours: HourlyPoint[] s>`: `Glass` nível 1 com sheen.
    - Leitura no topo: "AGORA" ou `hourLabel` em caixa alta, com "AMANHÃ " quando a data difere de `hours[0]`; temperatura em Outfit 300 `round(54*s)`; à direita, "Chuva" e % em azul.
    - SVG de altura `round(140*s)` medindo a largura com `onLayout`: área com gradiente azul de 32% a 0; linha `#1A5FCC` de 2.4 desenhada com `strokeDasharray = comprimento` e `strokeDashoffset` animado de comprimento → 0 em 1600 ms (Atmosfera). O comprimento vem da soma das distâncias entre `points`.
    - Linha de meia-noite com "AMANHÃ" no primeiro índice cuja data muda.
    - Cursor tracejado e ponto controlados por `Gesture.Pan().minDistance(0)` + `Gesture.Tap()`, no índice `round(x/width*(n-1))`, com `selectionFeedback()` quando o índice muda.
    - 48 barras de chuva (altura `max(6, p)%` de 34 px; azul claro, e `#1A5FCC` se ≥ 50; a atual em `colors.ink`) crescendo com `scaleY`, atraso `420 + i*12`.
    - Eixo AGORA, +12, +24, +36 e última, em Figtree 800 10.5.
    - `accessibilityLabel` igual ao do `TempStrip` atual.
  - `<Timeline events: TimelineEvent[]>`: `Glass` nível 3 com título "O que muda" e à direita "{n} MOMENTOS".
    - Linha vertical com `scaleY` de 0→1 em 1300 ms.
    - Cada evento: ponto (destaque: azul cheio com 2 pulsos), `label`, `title`, `detail` e temperatura (`'—'` se nula); `Rise` com atraso `260 + i*70`.
  - `<HourGrid hours: HourlyPoint[]>`: título "Hora a hora" com à direita "TEMP · CHUVA"; 24 células `Glass` nível 2 em 4 colunas (gap 8) com hora ("AGORA" na primeira), `WeatherIcon` (`describeCode(code).kind` e `night = !isDay`), temperatura e chuva %. A primeira célula fica azul sólida com texto branco.
- [ ] **Step 5: Reescrever `previsao.tsx`** com `SkyScreen` + refresh. Cabeçalho em `topInk`: kicker "PRÓXIMAS 48 HORAS · {CIDADE}" + "48 horas" em Outfit 500 `round(46*s)`. Mesmo estado vazio de hoje (`Notice` "Sem previsão ainda" / esqueleto ao carregar).
- [ ] **Step 6: Verificar** `npm test && npm run lint`; na web, arrastar no gráfico move o cursor.
- [ ] **Step 7:** Commit `feat: 48 horas no Céu Editorial`.

### Task 7: Arquivo

**Files:** Create `components/sky/history-bars.tsx`; Rewrite `app/(tabs)/arquivo.tsx` (só a apresentação: a lógica de `useEffect`, cache e `attempt` fica idêntica).

- [ ] **Step 1: `<HistoryBars history: HistoryDay[] todayMax: number s>`**
  - `Glass` nível 1 com 6 colunas: 5 anos e "HOJE".
  - Valor em cima (`x,x°` com vírgula; HOJE com `round`).
  - Barra de altura `pct * round(130*s)`, com `lo = min - 4` e `hi = max + 1`.
  - Anos: barra branca de vidro. HOJE: gradiente `#5AA2F5 → #1A5FCC`.
  - Crescem com mola (`scaleY`, atraso `200 + i*80`; HOJE em 640).
  - Linha tracejada da média com o selo "MÉDIA x,x°".
- [ ] **Step 2: Reescrever a tela** mantendo todo o conteúdo:
  - Cabeçalho em `topInk`: "ARQUIVO · {dayMonth} · {CIDADE}" e "ÚLTIMOS 5 ANOS".
  - Manchete com o mesmo texto de hoje, em Outfit 400 `round(38*s)`, com o número em 600 azul (branco se `topInkLight`).
  - A linha fina idêntica (ano mais quente e chuva).
  - Título "Máximas" com à direita "MÉDIA x°" e `HistoryBars`.
  - "Ano a ano" em `Glass` nível 3, com o ano mais quente em destaque azul e as notas "CHUVA x,x MM" ou "SEM CHUVA".
  - A nota ERA5, os estados (sem cidade, carregando, "ARQUIVO FECHADO" com "Tentar de novo") e `Credit`.
- [ ] **Step 3: Verificar** `npm test && npm run lint`. **Step 4:** Commit `feat: Arquivo no Céu Editorial`.

### Task 8: Cidades e limpeza

**Files:**
- Rewrite: `app/(tabs)/cidades.tsx` (lógica de busca, debounce, `useFocusEffect` e `open`/`openCurrent` idênticos)
- Delete: `components/edition/`, `hooks/use-palette.ts`, `hooks/use-palette.web.ts`
- Modify: `package.json` (desinstalar `@expo-google-fonts/archivo`, `barlow-condensed` e `ibm-plex-mono`), `CONTEXTO.md` (seções 2, 4, 11, 12 e 14)

- [ ] **Step 1: Reescrever `cidades.tsx`**
  - Cabeçalho "Cidades" (Outfit 500 `round(46*s)`) + pílula "{n} SEÇÃO/SEÇÕES".
  - Busca em `Glass` nível 1 (altura 60, ícone de lupa, `TextInput` Figtree 500 18, placeholder "Digite um nome…", `ActivityIndicator` azul durante a busca, botão × "Limpar busca"). Na web, manter o `WEB_NO_OUTLINE`.
  - Resultados em `Glass` nível 3 com `Rise` em cascata de 40 ms.
    - Cada resultado tem nome, `placeSubtitle` e o botão SALVAR/SALVA: contorno azul ou azul cheio, altura 40.
    - A lista mostra também o erro de busca e o "Nenhuma cidade encontrada para “{term}”."
  - "Minha localização" em `Glass` nível 2: círculo azul com mira, kicker "VOCÊ ESTÁ LENDO"/"GPS DO CELULAR", subtítulo com o texto de negado, e `ActivityIndicator` enquanto `locating`.
  - "Suas seções" (à direita "TEMPERATURA AGORA") em `Glass` nível 3, com:
    - número (azul se ativa);
    - nome e condição (ou subtítulo);
    - `WeatherIcon`;
    - temperatura (`—` sem dado);
    - botão × (40 px);
    - `exiting={FadeOut.duration(160)}` + `layout={LinearTransition.duration(220)}`;
    - estado vazio com o texto atual.
- [ ] **Step 2:** Apagar `components/edition/` e `use-palette*`; `npm uninstall` das 3 fontes antigas.
- [ ] **Step 3:** `npx tsc --noEmit` → 0 erros. `npm test && npm run lint` → PASS.
- [ ] **Step 4:** Atualizar o `CONTEXTO.md`: conceito, fontes, estrutura `components/sky/`, tokens, vidro, movimento e dependências.
- [ ] **Step 5:** Commit `feat: Cidades no Céu Editorial e remoção da identidade Edição`.

### Task 9: Verificação final das proporções

- [ ] **Step 1:** `npx expo start --web`. No navegador interno, larguras 320, 360, 390, 430 e 768 (`resize_window`), em Capa, 48 horas, Arquivo e Cidades. Conferir:
  - nada cortado ou sobreposto à barra de abas;
  - temperatura proporcional;
  - em 768 o conteúdo fica centralizado com 560 px.
- [ ] **Step 2:** Zoom de texto do navegador em 130%: rótulos quebram linha e os números não estouram.
- [ ] **Step 3:** Emular `prefers-reduced-motion: reduce`: céu parado e sem clarão.
- [ ] **Step 4:** Conferir o inventário do spec item por item e corrigir o que faltar.
- [ ] **Step 5:** Pedir ao Kauã para testar no Expo Go (Android e iOS): o blur nativo, a fluidez com ~8 BlurViews e a imagem do "Compartilhar a capa" (risco do spec: o `captureRef` pode não pegar o blur) só podem ser checados no aparelho. Se a imagem compartilhada ficar feia, os `Glass` renderizam em fallback enquanto `sharing` é true.
- [ ] **Step 6:** Commit das correções `fix: ajustes de proporção do Céu Editorial`.
