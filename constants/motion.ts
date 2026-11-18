import { Easing } from 'react-native-reanimated';

// Sistema de movimento do Céu Editorial
export const motion = {
  // Começa rápido e pousa devagar: entradas, telas, gráficos, expansão
  settle: Easing.bezier(0.2, 0.8, 0.2, 1),
  // Simétrica e calma: céu, nuvens, linha do gráfico
  atmos: Easing.bezier(0.65, 0, 0.35, 1),
  // Passa um pouco do alvo e volta: indicador das abas, agulha, ponto do UV
  spring: { damping: 14, stiffness: 180 },
  tap: 160,
  screen: 460,
  data: 700,
  sky: 1200,
} as const;
