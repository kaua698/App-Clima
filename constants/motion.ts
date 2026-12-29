import { Easing } from 'react-native-reanimated';

// Sistema de movimento do Céu Editorial
export const motion = {
  // Começa rápido e pousa devagar: entradas, telas, gráficos, expansão
  settle: Easing.bezier(0.2, 0.8, 0.2, 1),
  // Simétrica e calma: céu, nuvens, linha do gráfico
  atmos: Easing.bezier(0.65, 0, 0.35, 1),
  // Desaceleração longa e macia: troca de telas e entradas
  gentle: Easing.bezier(0.22, 1, 0.36, 1),
  // Passa um pouco do alvo e volta: agulha do vento, ponto do UV
  spring: { damping: 14, stiffness: 180 },
  // Mola amortecida, quase sem passar do alvo: indicador e ícones das abas
  springSoft: { damping: 22, stiffness: 160, mass: 1 },
  tap: 160,
  screen: 560,
  data: 700,
  sky: 1600,
} as const;
