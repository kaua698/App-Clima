// Céu Editorial — azul, branco e vidro sobre um céu que muda com o tempo.

export const colors = {
  ink: '#0C2340',
  ink2: '#3B5675',
  label: '#536C8A',
  blue: '#1A5FCC',
  blueLight: '#8EC5FF',
  skyBase: '#DCEBFA',
  mist: '#F3F8FE',
  night: '#0E2246',
  white: '#FFFFFF',
} as const;

export const fonts = {
  // Números, manchete e títulos: Outfit
  display200: 'Outfit_200ExtraLight',
  display300: 'Outfit_300Light',
  display400: 'Outfit_400Regular',
  display500: 'Outfit_500Medium',
  display600: 'Outfit_600SemiBold',
  // Texto e rótulos: Figtree
  body: 'Figtree_400Regular',
  bodyMedium: 'Figtree_500Medium',
  bodySemi: 'Figtree_600SemiBold',
  bodyBold: 'Figtree_700Bold',
  bodyHeavy: 'Figtree_800ExtraBold',
  // Identidade antiga (Edição): sai junto com components/edition na migração
  numberLight: 'BarlowCondensed_600SemiBold',
  number: 'BarlowCondensed_700Bold',
  numberHeavy: 'BarlowCondensed_800ExtraBold',
  numberBlack: 'BarlowCondensed_900Black',
  mono: 'IBMPlexMono_400Regular',
  monoMedium: 'IBMPlexMono_500Medium',
};

// A temperatura fica mais pesada quanto mais quente estiver
export function heatFont(temperature: number) {
  if (temperature >= 30) return fonts.display500;
  if (temperature >= 24) return fonts.display400;
  if (temperature >= 16) return fonts.display300;
  return fonts.display200;
}

// Vidro em 4 níveis: 1 destaque, 2 indicador, 3 lista, 4 pílula
export type GlassLevel = 1 | 2 | 3 | 4;

export const glassSpec: Record<GlassLevel, { overlay: [string, string]; intensity: number; radius: number; border: string }> = {
  1: { overlay: ['rgba(255,255,255,0.72)', 'rgba(255,255,255,0.40)'], intensity: 40, radius: 28, border: 'rgba(255,255,255,0.82)' },
  2: { overlay: ['rgba(255,255,255,0.48)', 'rgba(255,255,255,0.48)'], intensity: 30, radius: 22, border: 'rgba(255,255,255,0.66)' },
  3: { overlay: ['rgba(255,255,255,0.76)', 'rgba(255,255,255,0.76)'], intensity: 25, radius: 24, border: 'rgba(255,255,255,0.90)' },
  4: { overlay: ['rgba(255,255,255,0.30)', 'rgba(255,255,255,0.30)'], intensity: 20, radius: 999, border: 'rgba(255,255,255,0.58)' },
};

function moreOpaque(rgba: string) {
  const a = Number(rgba.match(/([\d.]+)\)$/)![1]);
  const next = Math.min(0.92, Math.round((a + 0.12) * 100) / 100);
  return rgba.replace(/([\d.]+)\)$/, `${next})`);
}

// Sem blur (Android < 12, web), o branco sobe para o texto continuar legível
export function glassStyle(level: GlassLevel, blurAvailable: boolean) {
  const spec = glassSpec[level];
  const overlay: [string, string] = blurAvailable ? spec.overlay : [moreOpaque(spec.overlay[0]), moreOpaque(spec.overlay[1])];
  return { overlay, border: spec.border, radius: spec.radius };
}

// --- Identidade antiga (Edição): usada só pelas telas ainda não migradas ---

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

export function heatColor(palette: Palette, temperature: number, min: number, max: number) {
  const t = (temperature - min) / Math.max(1, max - min);
  if (t > 0.75) return palette.accent;
  if (t > 0.45) return palette.barWarm;
  return palette.barCool;
}
