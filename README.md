# APPCLIMA

**A previsão do tempo como a capa de um jornal.**

O APPCLIMA é um app mobile de clima feito com Expo e React Native. Cada abertura é uma "edição": temperatura gigante, uma manchete escrita a partir da previsão, colunas separadas por fios e quase nenhum ícone. A tipografia faz o trabalho: o número da temperatura fica mais pesado quanto mais quente estiver.

## Seções

| Aba | O que mostra |
|---|---|
| **Capa** | Temperatura, manchete e linha fina do dia, chuva, UV e vento, "Hoje em números" (umidade, vento, UV, qualidade do ar, pressão, sol e lua) e os próximos 7 dias |
| **48 horas** | Faixa de 48 barras de temperatura, "O que muda" (pico de calor, chuva chegando e parando, madrugada mais fresca, nascer e pôr do sol) e a grade hora a hora |
| **Arquivo** | O mesmo dia nos últimos 5 anos: hoje está mais quente ou mais fresco que a média? |
| **Cidades** | Busca de qualquer cidade e as cidades salvas, que viram seções da capa |

## Destaques

- **Manchete gerada:** o título e a linha fina são montados a partir da previsão ("Sol entre nuvens, chuva rápida à tarde")
- **Cidades como seções:** arraste a capa para o lado para trocar de cidade, como virar a página
- **Capa compartilhável:** gera uma imagem da capa e abre o compartilhamento do celular
- **Sem internet:** a última edição fica salva e aparece com um aviso
- **Tema escuro e claro**, seguindo o sistema

## Animações

Poucas, mas marcantes, feitas com **React Native Reanimated**:

- a temperatura sobe de baixo para cima, como numa prensa
- a manchete entra palavra por palavra
- os fios se desenham da esquerda para a direita
- as barras de temperatura e do histórico crescem uma depois da outra
- o traço da aba ativa desliza até a aba tocada
- respeita a opção "reduzir movimento" do celular

## Dados

Todos os dados vêm do **[Open-Meteo](https://open-meteo.com/)**, gratuito para uso não comercial e sem chave de API:

| API | Uso |
|---|---|
| Forecast | tempo atual, 48 horas e 7 dias |
| Historical (ERA5) | o mesmo dia nos anos anteriores |
| Air Quality | índice de qualidade do ar (US AQI) e PM2.5 |
| Geocoding | busca de cidades em português |

A fase da lua é calculada no próprio app.

## Tecnologias

- Expo SDK 57 · React Native 0.86 · TypeScript
- Expo Router (abas)
- React Native Reanimated · Gesture Handler
- expo-location · AsyncStorage · expo-haptics · react-native-view-shot · expo-sharing
- Fontes Barlow Condensed, Archivo e IBM Plex Mono

## Estrutura

```
app/
├── _layout.tsx           Fontes, tema e provedor do clima
└── (tabs)/
    ├── index.tsx         Capa
    ├── previsao.tsx      48 horas
    ├── arquivo.tsx       Arquivo (mesmo dia em anos anteriores)
    └── cidades.tsx       Busca e seções
components/edition/       Cabeçalho, manchete, temperatura, fios, barras, tabelas e abas
constants/                Cores, fontes e códigos de clima (WMO)
hooks/                    Estado do clima (localização, cidades, cache) e tema
services/                 Open-Meteo e armazenamento local
utils/                    Manchete e linha do tempo, formatação, fase da lua
```

## Como rodar

**Pré-requisitos:** Node.js 20.19 ou superior e o app **Expo Go** (SDK 57) no celular.

```bash
npm install
npx expo start
```

Escaneie o QR Code com o Expo Go. Não é preciso configurar chave nem `.env`.

## Autor

Feito por **Kauã Oliveira Matos Borba**: [GitHub](https://github.com/kaua698) · [LinkedIn](https://www.linkedin.com/in/kau%C3%A3-oliveira-9212153a9/)
