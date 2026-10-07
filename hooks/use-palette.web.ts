import { useSyncExternalStore } from 'react';

import { darkPalette, lightPalette, type Palette } from '@/constants/theme';

// Na web a página é pré-renderizada sem saber o tema do sistema.
// useSyncExternalStore troca para o tema real logo após carregar, em todos os componentes.
const QUERY = '(prefers-color-scheme: dark)';

function subscribe(onChange: () => void) {
  const media = window.matchMedia(QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

const getSnapshot = () => (window.matchMedia(QUERY).matches ? 'dark' : 'light');
const getServerSnapshot = () => 'dark';

export function usePalette(): Palette {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot) === 'light' ? lightPalette : darkPalette;
}
