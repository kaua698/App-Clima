import { useColorScheme } from 'react-native';

import { darkPalette, lightPalette, type Palette } from '@/constants/theme';

// Segue o tema do sistema (escuro é o padrão)
export function usePalette(): Palette {
  return useColorScheme() === 'light' ? lightPalette : darkPalette;
}
