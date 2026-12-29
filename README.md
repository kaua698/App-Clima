<img src="assets/images/logo-nublo.svg" width="88" alt="Ícone do Nublo: uma nuvem e o símbolo de grau">

# Nublo

**A previsão do tempo em uma manchete.** App de clima para Android e iOS, feito com Expo, React Native e TypeScript.

![Expo SDK 57](https://img.shields.io/badge/Expo-SDK_57-1f5fd1) ![React Native 0.86](https://img.shields.io/badge/React_Native-0.86-1f5fd1) ![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-1f5fd1)

| Capa | 48 horas | Arquivo | Cidades |
|:---:|:---:|:---:|:---:|
| <img src="docs/prints/capa.webp" width="200" alt="Capa com 30 graus em Recife e a manchete do dia"> | <img src="docs/prints/48h.webp" width="200" alt="Gráfico de 48 horas e lista do que muda"> | <img src="docs/prints/arquivo.webp" width="200" alt="Comparação de hoje com os últimos cinco anos"> | <img src="docs/prints/cidades.webp" width="200" alt="Busca e lista de cidades salvas"> |

<sub>Capturas da versão web do app, com dados reais do Open-Meteo.</sub>

## O que ele faz

- **Escreve a manchete do dia** a partir da previsão, como "Céu limpo, chuva rápida de madrugada"
- **Muda o céu** conforme a condição do tempo e a hora: sol, nuvens, chuva, noite
- **Mostra as próximas 48 horas** em um gráfico que você percorre com o dedo, com os momentos que importam: pico de calor, chuva chegando, pôr do sol
- **Compara hoje com os últimos 5 anos**: está mais quente ou mais fresco que a média deste dia?
- **Guarda suas cidades**: arraste a capa para o lado para trocar
- **Funciona sem internet** com a última edição salva, e avisa que ela é antiga
- **Compartilha a capa** como imagem

## Como rodar

Você precisa do Node.js 20.19 ou superior e do **Expo Go** (SDK 57) no celular. Não há chave de API nem `.env`.

```bash
git clone https://github.com/kaua698/App-Clima.git
cd App-Clima
npm install
npx expo start
```

Escaneie o QR Code com o Expo Go ou aperte `w` para abrir no navegador.

| Comando | Para quê |
|---|---|
| `npm test` | testes automatizados |
| `npx tsc --noEmit` | conferir os tipos |
| `npm run lint` | conferir o estilo do código |

## Como funciona

```
app/(tabs)/      As quatro telas: capa, 48 horas, arquivo e cidades
components/sky/  Céu animado, cards de vidro, gráfico e abas
hooks/           Estado do clima: cidade atual, favoritas, cache
services/        Chamadas de rede e armazenamento local
utils/           Manchete, linha do tempo, curva do gráfico, fase da lua
```

- **Troca rápida de cidade:** só a resposta da última escolha é aplicada, então uma resposta lenta não sobrescreve a cidade certa.
- **Localização com reserva:** usa o GPS. Se ele for negado ou demorar, usa a posição aproximada da rede.
- **Movimento reduzido:** as animações respeitam essa opção do celular.

O mapa técnico completo está em [CONTEXTO.md](CONTEXTO.md).

## Privacidade

Não há conta, anúncio nem rastreamento. Cidades e previsões ficam salvas só no aparelho.

Para buscar a previsão, o app envia as coordenadas do lugar ao [Open-Meteo](https://open-meteo.com/). Sem GPS, ele consulta o `ipwho.is` (ou o `ipapi.co`), que recebem o endereço IP da conexão.

## Dados

Clima, histórico, qualidade do ar e busca de cidades vêm do [Open-Meteo](https://open-meteo.com/), gratuito para uso não comercial. A fase da lua é calculada no próprio app.

## Autor

**Kauã Oliveira Matos Borba** · [Portfólio](https://portfolio-kaua-borba.vercel.app) · [GitHub](https://github.com/kaua698) · [LinkedIn](https://www.linkedin.com/in/kau%C3%A3-oliveira-9212153a9/)
