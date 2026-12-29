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

function moreOpaque(rgba: string, amount: number) {
  const a = Number(rgba.match(/([\d.]+)\)$/)![1]);
  const next = Math.min(0.92, Math.round((a + amount) * 100) / 100);
  return rgba.replace(/([\d.]+)\)$/, `${next})`);
}

// Sem blur (Android < 12, web), o branco sobe para o texto continuar legível.
// Com céu escuro (noite, tempestade) o vidro também clareia, para os cards continuarem brancos.
export function glassStyle(level: GlassLevel, blurAvailable: boolean, darkSky = false) {
  const spec = glassSpec[level];
  const amount = (blurAvailable ? 0 : 0.12) + (darkSky ? 0.18 : 0);
  const overlay: [string, string] = amount ? [moreOpaque(spec.overlay[0], amount), moreOpaque(spec.overlay[1], amount)] : spec.overlay;
  return { overlay, border: spec.border, radius: spec.radius };
}
