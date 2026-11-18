import { useWindowDimensions } from 'react-native';

export type LayoutScale = { s: number; gutter: number; contentWidth: number; compact: boolean; tiny: boolean };

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

// O desenho foi feito em 390 px; tamanhos de exibição acompanham a largura real do celular
export function layoutScale(width: number): LayoutScale {
  const s = Math.round(clamp(width / 390, 0.85, 1.12) * 1000) / 1000;
  const gutter = clamp(Math.round(width * 0.041), 14, 24);
  return { s, gutter, contentWidth: Math.min(width, 560) - 2 * gutter, compact: width < 360, tiny: width < 340 };
}

export function useLayoutScale(): LayoutScale {
  const { width } = useWindowDimensions();
  return layoutScale(width);
}
