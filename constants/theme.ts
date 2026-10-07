// Proposta C · Edição — o clima como capa de jornal.
// Escuro: preto quente com ferrugem. Claro: papel com tinta.

export type Palette = {
  scheme: 'dark' | 'light';
  paper: string;
  paperRaised: string;
  ink: string;
  inkSoft: string;
  muted: string;
  rule: string;
  accent: string;
  onAccent: string;
  barCool: string;
  barWarm: string;
  good: string;
  warn: string;
};

export const darkPalette: Palette = {
  scheme: 'dark',
  paper: '#12100E',
  paperRaised: '#1C1916',
  ink: '#F2ECE3',
  inkSoft: '#CFC4B4',
  muted: '#A39887',
  rule: '#2E2924',
  accent: '#E5622D',
  onAccent: '#12100E',
  barCool: '#8E7A66',
  barWarm: '#C9734A',
  good: '#9DB27C',
  warn: '#E8B04A',
};

export const lightPalette: Palette = {
  scheme: 'light',
  paper: '#EFEAE0',
  paperRaised: '#F7F3EC',
  ink: '#1A1612',
  inkSoft: '#4A4136',
  muted: '#6B6052',
  rule: '#D3CBBD',
  accent: '#B4461A',
  onAccent: '#F7F3EC',
  barCool: '#A8998A',
  barWarm: '#C98A65',
  good: '#4E6B2C',
  warn: '#8A5A00',
};

export const fonts = {
  // Números e manchetes: Barlow Condensed (condensada, do peso médio ao black)
  numberLight: 'BarlowCondensed_600SemiBold',
  number: 'BarlowCondensed_700Bold',
  numberHeavy: 'BarlowCondensed_800ExtraBold',
  numberBlack: 'BarlowCondensed_900Black',
  // Texto corrido
  body: 'Archivo_400Regular',
  bodyMedium: 'Archivo_500Medium',
  bodyBold: 'Archivo_700Bold',
  // Rótulos, datas e abas
  mono: 'IBMPlexMono_400Regular',
  monoMedium: 'IBMPlexMono_500Medium',
};

// A fonte da temperatura fica mais pesada quanto mais quente estiver
export function heatFont(temperature: number) {
  if (temperature >= 30) return fonts.numberBlack;
  if (temperature >= 24) return fonts.numberHeavy;
  if (temperature >= 16) return fonts.number;
  return fonts.numberLight;
}

// Barras de temperatura: tons de terra no frio, ferrugem no calor
export function heatColor(palette: Palette, temperature: number, min: number, max: number) {
  const t = (temperature - min) / Math.max(1, max - min);
  if (t > 0.75) return palette.accent;
  if (t > 0.45) return palette.barWarm;
  return palette.barCool;
}
