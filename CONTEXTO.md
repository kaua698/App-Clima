# APPCLIMA — Contexto do projeto

Documento de referência para entender o projeto inteiro rapidamente (para quem chega no código ou para dar contexto a uma IA). O `README.md` é a vitrine; este arquivo é o mapa técnico.

---

## 1. O que é

App mobile de previsão do tempo feito com **Expo + React Native + TypeScript**, autor **Kauã Oliveira Matos Borba** ([github.com/kaua698](https://github.com/kaua698)).

O conceito visual é a **"Proposta C · Edição"**: cada abertura do app é a capa de um jornal. Temperatura gigante, uma manchete gerada a partir da previsão, colunas separadas por fios, quase nenhum ícone. A tipografia carrega a informação (o número da temperatura fica mais pesado quanto mais quente). Tema escuro "preto quente com ferrugem" e tema claro "papel com tinta", seguindo o sistema.

Todo o texto da interface é em **português do Brasil**, com vocabulário de jornal: *capa, edição, manchete, linha fina, seções, nota da redação, arquivo, impressa*.

---

## 2. Stack e versões

| Item | Versão / detalhe |
|---|---|
| Expo SDK | **57** (`expo ~57.0.27`) |
| React Native | 0.86.3 |
| React | 19.2.3 (React Compiler ligado em `app.json` → `experiments.reactCompiler`) |
| TypeScript | ~5.9, `strict: true`, alias `@/*` → raiz do projeto |
| Navegação | `expo-router` (rotas por arquivo), abas via `expo-router/js-tabs` com tab bar própria |
| Animação | `react-native-reanimated` 4.5 + `react-native-worklets` (API `.set()` nos shared values) |
| Gestos | `react-native-gesture-handler` (arrastar a capa) |
| Dados | Open-Meteo (sem chave de API) + reserva de localização por IP |
| Persistência | `@react-native-async-storage/async-storage` |
| Outros | `expo-location`, `expo-haptics`, `expo-sharing`, `react-native-view-shot`, `expo-splash-screen`, `expo-system-ui`, `expo-font` |
| Fontes | Barlow Condensed (600–900), Archivo (400/500/700), IBM Plex Mono (400/500) via `@expo-google-fonts/*` |
| Lint | `eslint-config-expo` (flat config) |
| Testes | nenhum configurado |

Dependências instaladas mas **não usadas** no código atual: `expo-linear-gradient`, `react-native-svg`, `@expo/vector-icons`, `expo-linking`, `expo-constants`.

---

## 3. Como rodar e gerar build

```bash
npm install
npx expo start            # QR code para o Expo Go (SDK 57)
npx expo start --tunnel   # celular em outra rede
npx expo start -c         # limpando cache do Metro
npm run lint
```

Build Android (EAS, projeto já vinculado — `projectId 34466515-e92b-4769-8849-a2c6a3edd7b7`):

```bash
eas login
eas build -p android --profile preview      # gera APK (distribuição interna)
eas build -p android --profile production   # gera AAB (Play Store)
```

- `eas.json` usa `appVersionSource: "local"` → a versão vem do `app.json`. **Aumentar `android.versionCode` a cada build** que for instalada por cima de outra.
- As pastas nativas `/android` e `/ios` são geradas no build e estão no `.gitignore` (fluxo *managed* / CNG).
- Identificadores: `com.kaua.appclima` (Android e iOS). Scheme de deep link: `appclima://`.

---

## 4. Estrutura de pastas

```
app/
├── _layout.tsx            Raiz: carrega fontes, segura a splash, aplica tema, GestureHandler,
│                          SafeArea, ThemeProvider e WeatherProvider; Stack sem header
└── (tabs)/
    ├── _layout.tsx        Define as 4 abas (Capa, 48 horas, Arquivo, Cidades) com TabBar própria
    ├── index.tsx          CAPA — tela principal
    ├── previsao.tsx       48 HORAS — faixa de barras, "O que muda", grade hora a hora
    ├── arquivo.tsx        ARQUIVO — mesmo dia nos últimos 5 anos
    └── cidades.tsx        CIDADES — busca e favoritas ("seções")

components/edition/        Componentes visuais do "jornal" (todos usam usePalette)
├── masthead.tsx           Cabeçalho: título condensado + fio grosso + linha cidade/data
├── headline.tsx           Manchete animada palavra por palavra
├── big-temp.tsx           Temperatura gigante que sobe "como numa prensa"; peso pela temperatura
├── blocks.tsx             SectionHeader, StatColumns, FactRow, EditionButton, Credit
├── bars.tsx               TempStrip (48 barras), DaysTable (7 dias), HistoryBars (arquivo)
├── rule.tsx               Rule (fio que se desenha) e VRule (fio vertical)
├── notice.tsx             Notice ("nota da redação": erros/estados vazios) e Printing (loading)
└── tab-bar.tsx            Barra de abas em mono com traço que desliza até a aba ativa

constants/
├── theme.ts               Paletas dark/light, mapa de fontes, heatFont(), heatColor()
└── weather-codes.ts       Códigos WMO → rótulo PT-BR + ConditionKind; isWet()

hooks/
├── weather-context.tsx    Estado global do clima (Context) — ver seção 6
├── use-palette.ts         Paleta pelo tema do sistema (nativo)
└── use-palette.web.ts     Versão web (useSyncExternalStore + matchMedia, evita flash no SSR)

services/
├── open-meteo.ts          Todas as chamadas HTTP (forecast, ar, geocoding, histórico, IP)
└── storage.ts             Wrapper do AsyncStorage com chaves "appclima:*"

types/weather.ts           Tipos de domínio (Place, Forecast, WeatherBundle, HistoryDay…)

utils/
├── edition.ts             Geração de texto: buildEdition() (manchete + linha fina) e buildTimeline()
├── format.ts              Datas/horas como texto, rótulos de UV, AQI, vento, luz do dia
├── haptics.ts             tapFeedback() e selectionFeedback() (no-op na web)
└── moon.ts                Fase da lua calculada localmente

assets/images/             Ícones, splash (clara e escura), favicon e logo-appclima.svg
```

Arquivos de configuração: `app.json`, `eas.json`, `tsconfig.json`, `eslint.config.js`, `.vscode/settings.json` (organiza imports e ordena membros ao salvar), `AGENTS.md` / `CLAUDE.md` (instruções para agentes de IA).

---

## 5. Arquitetura em uma imagem

```
            ┌──────────────────────────────────────────────┐
            │ app/_layout.tsx                              │
            │  fontes · splash · tema · WeatherProvider    │
            └───────────────┬──────────────────────────────┘
                            │ useWeather()
     ┌──────────────┬───────┴──────┬────────────────┐
   Capa          48 horas       Arquivo          Cidades
 (index)       (previsao)     (arquivo)        (cidades)
     │              │              │                │
 buildEdition  buildTimeline  fetchSameDayHistory  searchCities / fetchCurrentMany
     │              │              │  (direto na tela) (direto na tela)
     └──────┬───────┘              │                │
            ▼                      ▼                ▼
   hooks/weather-context ──► services/open-meteo ──► Open-Meteo APIs
            │                      ▲
            └──► services/storage (cache, favoritas, cidade escolhida, histórico)
```

Regra geral: **o estado compartilhado (cidade atual, previsão, favoritas) vive no `WeatherContext`**. Dados que só uma tela usa (histórico do Arquivo, resultados de busca, temperaturas das favoritas) são buscados **dentro da própria tela**.

---

## 6. Estado global — `hooks/weather-context.tsx`

`WeatherProvider` expõe via `useWeather()`:

| Campo | Significado |
|---|---|
| `place` | Lugar ativo (`Place`). `id: 'current'` + `isCurrent: true` = localização do aparelho |
| `bundle` | `WeatherBundle` = `{ place, forecast, air, fetchedAt }` |
| `status` | `'loading' \| 'ready' \| 'error' \| 'needs-place'` |
| `error` | Mensagem amigável em PT-BR |
| `stale` | `true` quando mostra dados do cache porque a atualização falhou |
| `refreshing` | Pull-to-refresh em andamento |
| `locating` / `locationDenied` | Estado da busca por localização |
| `approximate` | Localização veio do IP, não do GPS |
| `favorites` | Lista de `Place` salvas (as "seções") |
| `selectPlace(place)` | Troca de cidade (se `isCurrent`, chama `locateMe`) |
| `locateMe()` | GPS → reserva por IP; retorna `boolean` |
| `refresh()` | Recarrega o lugar atual |
| `toggleFavorite(place)` / `isFavorite(id)` | Salva/remove favorita |

**Ordem de inicialização:** carrega favoritas e cidade salva → se houver cidade salva, abre ela → senão tenta `locateMe()` → se falhar, abre a primeira favorita → senão `status = 'needs-place'`.

**Carregamento (`load`)**:
- modo `'switch'`: mostra o cache da cidade na hora (se houver) e busca dados novos por cima;
- modo `'refresh'`: mantém a tela e liga `refreshing`;
- `requestId` garante que só a resposta da **última** troca de cidade é aplicada (evita corrida);
- se a rede falhar e já houver dados da mesma cidade → `stale = true` em vez de erro.

**Atualização automática:** ao voltar para o app (`AppState` → `active`), recarrega se os dados tiverem mais de **15 min**.

**Localização:** `requestForegroundPermissionsAsync` → última posição conhecida ou `getCurrentPositionAsync` (timeout 10 s) → `reverseGeocodeAsync` para o nome da cidade. Se negado/travado → `fetchIpLocation()` (`ipwho.is`, depois `ipapi.co`).

---

## 7. Serviços — `services/open-meteo.ts`

Todas as chamadas passam por `getJson()`: timeout de **12 s**, suporte a `AbortSignal`, e converte falhas em `WeatherError` com mensagem em PT-BR.

| Função | Endpoint | Observações |
|---|---|---|
| `fetchForecast(place)` | `api.open-meteo.com/v1/forecast` | `past_days=1`, `forecast_days=7`, `timezone=auto`, vento em km/h. Corta o horário para começar **na hora atual** e pega **48 h**; a 1ª hora recebe os valores de `current`. `daily` começa em hoje (7 dias). `yesterdayMax` = máxima de ontem |
| `fetchAirQuality(place)` | `air-quality-api.open-meteo.com/v1/air-quality` | `us_aqi`, `pm2_5`, `pm10`. Falha silenciosa → `null` (é um extra) |
| `searchCities(name)` | `geocoding-api.open-meteo.com/v1/search` | mínimo 2 caracteres, 10 resultados, `language=pt` |
| `fetchCurrentMany(places)` | forecast com várias lat/lon separadas por vírgula | temperatura atual de todas as favoritas em **uma** chamada |
| `fetchSameDayHistory(place, date, 5)` | `archive-api.open-meteo.com/v1/archive` (ERA5) | uma chamada por ano, em paralelo (`allSettled`); trata 29/02 em ano não bissexto |
| `fetchIpLocation()` | `ipwho.is` → `ipapi.co` | reserva quando o GPS não funciona |

**Horários:** o Open-Meteo devolve horários já no fuso da cidade (`"2026-10-07T14:00"`). O app **trata como texto** (fatia com `slice`, compara strings) e **nunca converte fuso**. Manter esse padrão.

---

## 8. Armazenamento — `services/storage.ts`

| Chave | Conteúdo |
|---|---|
| `appclima:favorites` | `Place[]` favoritas |
| `appclima:selected` | Última cidade escolhida (removida quando o usuário volta para "minha localização") |
| `appclima:cache:<placeId>` | Último `WeatherBundle` da cidade (modo offline) |
| `appclima:history:<placeId>:<YYYY-MM-DD>` | Histórico do Arquivo (não muda, então é cache permanente) |

Leituras e escritas engolem erros: sem armazenamento o app continua funcionando.

---

## 9. Telas

### Capa — `app/(tabs)/index.tsx`
- `Masthead` "O Tempo" com "EDIÇÃO DAS 14H", cidade e data por extenso.
- Linha de **seções** (AQUI + favoritas) quando existe ao menos uma favorita.
- **Arrastar a capa para os lados** (pan com limiar de 70 px) troca de seção, como virar página.
- Herói: `BigTemp` + condição, sensação, mín · máx.
- `Headline` (manchete) + linha fina, ambas de `buildEdition()`.
- `StatColumns`: chuva %, UV máx., vento.
- Botão **Compartilhar a capa**: `captureRef` do bloco da capa → PNG → `expo-sharing` (escondido na web).
- "Hoje em números" (`FactRow`): umidade, vento + rajadas, UV agora, qualidade do ar, pressão + nuvens, nascer/pôr do sol, lua.
- "Próximos dias": `DaysTable`.
- Estados: `needs-place` / erro sem dados → `Notice`; carregando → `Printing`; dados antigos → aviso "SEM CONEXÃO · MOSTRANDO A EDIÇÃO DAS HH:MM".
- Pull-to-refresh.

### 48 horas — `app/(tabs)/previsao.tsx`
- `TempStrip`: 48 barras verticais coloridas por `heatColor`.
- "O que muda": eventos de `buildTimeline()` (máx. 10).
- "Hora a hora": grade de 24 células (4 colunas) com temperatura e % de chuva.

### Arquivo — `app/(tabs)/arquivo.tsx`
- Busca o mesmo dia dos últimos 5 anos (cache primeiro, depois API) a cada troca de cidade ou de dia; botão "Tentar de novo" incrementa `attempt`.
- Manchete: "Hoje está X,X° mais quente/fresco que a média deste dia".
- `HistoryBars` (anos + HOJE em destaque) e tabela ano a ano (mín · máx · chuva).

### Cidades — `app/(tabs)/cidades.tsx`
- Campo de busca grande (debounce de **350 ms**, cancela a busca anterior).
- Resultados com botão SALVAR/SALVA.
- "Minha localização" (GPS) e lista "Suas seções" com temperatura atual (`fetchCurrentMany` sempre que a aba ganha foco), número da seção e botão ×.
- Tocar numa cidade → `selectPlace` + volta para a Capa.

---

## 10. Lógica editorial — `utils/edition.ts`

### `buildEdition(forecast)` → `{ headline, deck }`
Manchete por prioridade (olhando as próximas 12 h):
1. Trovoada agora ou à vista → "Trovoada agora: fique em local coberto" / "Trovoada à vista à tarde"
2. Chovendo agora → "Chuva agora, trégua por volta das 16h" ou "Dia de chuva do começo ao fim"
3. Chuva chegando → "Sol entre nuvens, chuva rápida/forte à tarde" (forte se ≥ 70%)
4. Máxima ≥ 32° → "Calor de 33° pede sombra e água"
5. De dia e UV máx ≥ 8 → "Céu limpo e sol forte: UV 10 no meio do dia"
6. Máxima ≤ 18° → "Dia frio, máxima de só 16°"
7. Padrão → "Sol entre nuvens e máxima de 27°"

"Hora de chuva" = código WMO molhado **ou** probabilidade ≥ 50%. Períodos: madrugada < 6h, manhã < 12h, tarde < 18h, noite.

Linha fina: pico de temperatura nas próximas 24 h + sensação agora; chance de chuva; comparação com ontem (se diferença ≥ 2°); mínima.

### `buildTimeline(forecast)` → `TimelineEvent[]`
AGORA → início/fim de cada período de chuva ("A chuva chega", "Pancada forte", "Trovoada", "A chuva para") → pico de calor e hora mais fresca de cada dia → nascer ("Amanhecer bom para correr" se seco e ≤ 26°) e pôr do sol. Ordena por horário, remove eventos na mesma hora e limita a 10.

---

## 11. Design system

### Paletas (`constants/theme.ts`)

| Token | Escuro | Claro | Uso |
|---|---|---|---|
| `paper` | `#12100E` | `#EFEAE0` | Fundo |
| `paperRaised` | `#1C1916` | `#F7F3EC` | Superfície elevada |
| `ink` | `#F2ECE3` | `#1A1612` | Texto principal, fio grosso |
| `inkSoft` | `#CFC4B4` | `#4A4136` | Texto secundário |
| `muted` | `#A39887` | `#6B6052` | Rótulos mono, legendas |
| `rule` | `#2E2924` | `#D3CBBD` | Fios finos, trilhos de barra |
| `accent` | `#E5622D` | `#B4461A` | Ferrugem: destaque, aba ativa, alertas |
| `onAccent` | `#12100E` | `#F7F3EC` | Texto sobre accent |
| `barCool` / `barWarm` | `#8E7A66` / `#C9734A` | `#A8998A` / `#C98A65` | Barras de temperatura |
| `good` / `warn` | `#9DB27C` / `#E8B04A` | `#4E6B2C` / `#8A5A00` | Estados |

Sempre pegar cores via `usePalette()`; **nunca** escrever hex nas telas.

### Tipografia (`fonts`)
- **Barlow Condensed** — números e manchetes (`numberLight` 600 → `numberBlack` 900).
- **Archivo** — texto corrido (`body`, `bodyMedium`, `bodyBold`).
- **IBM Plex Mono** — rótulos, datas, abas, quase sempre em CAIXA ALTA com `letterSpacing` (`mono`, `monoMedium`).
- `heatFont(t)`: ≥ 30° Black, ≥ 24° ExtraBold, ≥ 16° Bold, abaixo SemiBold.
- `heatColor(palette, t, min, max)`: terço superior → `accent`, meio → `barWarm`, resto → `barCool`.

### Regras visuais
- Sem cantos arredondados (botões retangulares), sem sombras, quase sem ícones.
- Separação por **fios** (`Rule` 1 px, `Rule thick` 2 px na cor `ink`).
- Margem lateral de tela: `paddingHorizontal: 20`; topo: `insets.top + 12`.
- Toda tela termina com `<Credit />` ("DADOS: OPEN-METEO.COM").
- Estados vazios/erro sempre com `Notice` (kicker + título + mensagem + botões), loading com `Printing`.

---

## 12. Animações

Feitas com Reanimated 4, poucas e com propósito:

| Onde | Efeito |
|---|---|
| `BigTemp` | número sobe de baixo (spring) a cada troca de valor |
| `Headline` | palavras entram uma a uma (`FadeInDown`, 55 ms entre palavras) |
| `Rule` | fio cresce da esquerda (`scaleX`, 650 ms) |
| `bars.tsx` | barras crescem em sequência (`scaleY`/`scaleX` com delay por índice) |
| `TabBar` | traço sob a aba ativa desliza com spring |
| `Printing` | barra de carregamento vai e volta |
| Listas | `FadeInDown` com delay escalonado; favoritas com `FadeOut` + `LinearTransition` |

Convenções: usar `sharedValue.set(...)` (API nova); respeitar `useReducedMotion()` começando o valor já em 1 e pulando a animação; usar `transformOrigin` para crescer a partir de uma borda.

---

## 13. Web

O projeto também roda na web (`npx expo start --web`, `output: static`):
- `use-palette.web.ts` lê `prefers-color-scheme` sem quebrar a pré-renderização;
- haptics e compartilhamento da capa são desligados na web;
- `reverseGeocodeAsync` não existe na web → nome fica "Minha localização";
- `cidades.tsx` remove o contorno de foco do navegador no `TextInput`.

---

## 14. Identidade visual e assets

- Logo: **sol de ferrugem nascendo sobre o fio e as linhas de texto de uma capa de jornal**. Fonte vetorial em `assets/images/logo-appclima.svg`.
- `icon.png` (1024, fundo `#12100E`), ícone adaptativo Android (`android-icon-foreground/background/monochrome.png`), `splash-icon.png` (tema claro, fundo `#EFEAE0`), `splash-icon-dark.png` (tema escuro, fundo `#12100E`), `favicon.png`.
- O ícone personalizado só aparece no APK/AAB; no Expo Go aparece o ícone do Expo Go.

---

## 15. Configuração relevante (`app.json`)

- `userInterfaceStyle: automatic` (segue o sistema), `orientation: portrait`.
- Permissões Android: `ACCESS_COARSE_LOCATION`, `ACCESS_FINE_LOCATION`. Texto de permissão em PT-BR no plugin `expo-location` e no `infoPlist` do iOS.
- Plugins: `expo-router`, `expo-splash-screen` (claro/escuro), `expo-location`, `expo-sharing`.
- `experiments`: `typedRoutes` e `reactCompiler`.
- `predictiveBackGestureEnabled: false`.

---

## 16. Convenções de código

- Imports com alias `@/` (`@/hooks/...`, `@/components/edition/...`); dentro de `components/edition` usa caminho relativo (`./rule`).
- Arquivos em **kebab-case**; componentes exportados nomeados (`export function Masthead`), telas com `export default`.
- `StyleSheet.create` no fim de cada arquivo; cores aplicadas inline a partir da paleta.
- Comentários curtos em português explicando o *porquê*.
- Textos de interface direto no componente (sem i18n).
- Toda requisição aceita `AbortSignal` e é cancelada no cleanup do `useEffect`.
- Feedback tátil em toques: `tapFeedback()` (ação) e `selectionFeedback()` (troca de seleção).
- Acessibilidade: `accessibilityRole`, `accessibilityLabel` com frases completas ("Ver clima de Recife", "23 graus").

---

## 17. Pontos de atenção

- **`AGENTS.md` aponta para a documentação do SDK 54**, mas o projeto está no **SDK 57**. Ao consultar docs, usar `https://docs.expo.dev/versions/v57.0.0/`.
- `package.json` tem o script `reset-project` apontando para `./scripts/reset-project.js`, que não existe mais (sobra do template).
- O README diz que "todos os dados vêm do Open-Meteo", mas a reserva de localização usa `ipwho.is` e `ipapi.co`.
- O cache do Arquivo usa a chave `history:current:<data>` para a localização atual: se o usuário mudar de cidade no mesmo dia usando "minha localização", pode ver o histórico do lugar anterior. O mesmo vale para `cache:current` (é sobrescrito na próxima busca, então só afeta o primeiro instante).
- Não há testes automatizados; `utils/edition.ts` e `utils/format.ts` são funções puras e seriam os primeiros candidatos.
- Open-Meteo é gratuito apenas para **uso não comercial**.

---

## 18. Receitas rápidas

**Nova aba:** criar `app/(tabs)/nome.tsx` (export default) e registrar em `app/(tabs)/_layout.tsx` com `<Tabs.Screen name="nome" options={{ title: 'Título' }} />`. Usar `Masthead` no topo, `Notice`/`Printing` para estados e `Credit` no fim.

**Novo dado do Open-Meteo:** adicionar o campo em `types/weather.ts` → incluir a variável na query e no tipo de resposta em `fetchForecast` → mapear no objeto retornado. O cache antigo não terá o campo: tratar como opcional ou usar `??`.

**Nova regra de manchete:** editar a cadeia de `if/else` em `buildEdition()` respeitando a prioridade (trovoada > chuva > calor > UV > frio > padrão).

**Nova cor ou fonte:** adicionar ao tipo `Palette` e às **duas** paletas em `constants/theme.ts`; fontes novas precisam ser carregadas em `app/_layout.tsx` (`useFonts`) e registradas em `fonts`.
