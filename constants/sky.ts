import type { ConditionKind } from '@/types/weather';

// Cena do céu para cada condição: o fundo animado lê só isto

export type CloudSlot = { left: number; top: number; width: number; opacity: number; color: string };

export type SkyScene = {
  gradient: [string, string, string, string];
  clouds: CloudSlot[];
  precip: { type: 'drizzle' | 'rain' | 'storm' | 'snow'; count: number; minDuration: number; spread: number } | null;
  sun: 'full' | 'partly' | 'fog' | null;
  moon: boolean;
  stars: boolean;
  fog: boolean;
  flash: boolean;
  topInkLight: boolean;
};

export const SKY_KINDS: ConditionKind[] = ['clear', 'partly', 'cloudy', 'fog', 'drizzle', 'rain', 'storm', 'snow'];

export const SKY_GRADIENTS: Record<ConditionKind, [string, string, string, string]> = {
  clear: ['#4F9BEA', '#8DC3F6', '#CFE6FC', '#F2F8FF'],
  partly: ['#6AA7E6', '#A2CBF3', '#D9EBFB', '#F5F9FE'],
  cloudy: ['#8EA6C0', '#B6C7D9', '#DCE5EE', '#F3F6F9'],
  fog: ['#B3C3D2', '#CFDAE4', '#E7EDF3', '#F6F8FA'],
  drizzle: ['#7F9BBB', '#A9BED4', '#D3DEE9', '#EEF2F7'],
  rain: ['#5F7FA5', '#93AAC6', '#C6D4E3', '#E7EDF4'],
  storm: ['#3F5677', '#6F87A8', '#AFC0D4', '#E1E8F0'],
  snow: ['#A9C2DC', '#CCDCEC', '#E9F0F7', '#FBFCFE'],
};

// Véu escuro de noite e na tempestade: fica escuro até embaixo para o texto branco
// sobre o céu continuar legível em qualquer altura da tela
export const DARK_VEIL: { colors: [string, string, string, string]; locations: [number, number, number, number] } = {
  colors: ['#0E2246', '#22427A', 'rgba(34,60,104,0.78)', 'rgba(20,40,78,0.7)'],
  locations: [0, 0.36, 0.7, 1],
};

// Paradas dos gradientes (fração da altura)
export const SKY_STOPS: [number, number, number, number] = [0, 0.4, 0.74, 1];

// [left %, top %, largura %, opacidade, cor]
type Raw = [number, number, number, number, string];
const W = '#FFFFFF';
const CLOUDS: Record<ConditionKind, Raw[]> = {
  clear: [[-20, 12, 40, 0, W], [60, 8, 34, 0, W], [20, 26, 44, 0, W], [70, 30, 30, 0, W], [-10, 38, 36, 0, W], [40, 4, 30, 0, W]],
  partly: [[-12, 15, 46, 0.92, W], [52, 24, 38, 0.85, W], [14, 36, 30, 0.6, W], [78, 40, 26, 0, W], [-10, 44, 30, 0, W], [40, 2, 26, 0, W]],
  cloudy: [[-14, 6, 52, 0.95, '#F4F7FA'], [44, 10, 60, 0.92, '#E9EEF4'], [6, 22, 56, 0.9, W], [58, 28, 50, 0.85, '#F1F5F9'], [-18, 36, 48, 0.7, W], [30, 0, 46, 0.8, '#E3EAF2']],
  fog: [[-14, 10, 50, 0.5, W], [50, 16, 52, 0.4, W], [10, 30, 50, 0, W], [60, 34, 40, 0, W], [-10, 40, 40, 0, W], [30, 2, 40, 0, W]],
  drizzle: [[-16, 6, 54, 0.95, '#DFE7EF'], [44, 9, 58, 0.92, '#D4DEE9'], [8, 21, 54, 0.88, '#E8EEF4'], [60, 25, 46, 0.8, '#DCE4ED'], [-16, 33, 42, 0.6, '#E8EEF4'], [30, 0, 44, 0.8, '#CFDAE6']],
  rain: [[-16, 5, 56, 0.96, '#C9D5E2'], [42, 8, 62, 0.94, '#BBC9D9'], [6, 19, 58, 0.9, '#D2DCE7'], [58, 23, 50, 0.85, '#C3CFDD'], [-18, 31, 46, 0.7, '#D2DCE7'], [28, 0, 48, 0.85, '#B4C3D4']],
  storm: [[-16, 4, 58, 0.97, '#9DAEC4'], [42, 7, 64, 0.95, '#8EA1B9'], [6, 18, 60, 0.92, '#A7B6CA'], [58, 22, 52, 0.88, '#97A9BF'], [-18, 30, 48, 0.75, '#A7B6CA'], [28, 0, 50, 0.9, '#8597B0']],
  snow: [[-14, 8, 50, 0.92, W], [46, 12, 54, 0.9, '#F4F7FB'], [10, 24, 48, 0.8, W], [62, 30, 40, 0.6, '#F4F7FB'], [-10, 38, 36, 0, W], [32, 2, 40, 0.7, '#EEF3F8']],
};

// [quantidade, duração mínima (s), variação (s)]
const PRECIP: Partial<Record<ConditionKind, [number, number, number]>> = {
  drizzle: [18, 1.1, 0.5],
  rain: [30, 0.55, 0.3],
  storm: [36, 0.45, 0.25],
  snow: [26, 7, 5],
};

const SUN: Partial<Record<ConditionKind, 'full' | 'partly' | 'fog'>> = { clear: 'full', partly: 'partly', fog: 'fog' };

export function skyScene(kind: ConditionKind, isDay: boolean): SkyScene {
  const sunny = SUN[kind] ?? null;
  const p = PRECIP[kind];
  return {
    gradient: SKY_GRADIENTS[kind],
    clouds: CLOUDS[kind].map(([left, top, width, opacity, color]) => ({
      left,
      top,
      width,
      opacity: isDay ? opacity : Math.round(opacity * 0.75 * 100) / 100,
      color: !isDay && opacity > 0 ? '#9FB3CF' : color,
    })),
    precip: p ? { type: kind as 'drizzle' | 'rain' | 'storm' | 'snow', count: p[0], minDuration: p[1], spread: p[2] } : null,
    sun: isDay ? sunny : null,
    moon: !isDay && sunny != null,
    stars: !isDay && (kind === 'clear' || kind === 'partly'),
    fog: kind === 'fog',
    flash: kind === 'storm',
    topInkLight: !isDay || kind === 'storm',
  };
}

// Pseudoaleatório determinístico: as partículas ficam sempre no mesmo lugar
export function rnd(i: number, seed: number) {
  const x = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
  return x - Math.floor(x);
}
