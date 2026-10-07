import type { ConditionKind } from '@/types/weather';

// Códigos WMO usados pelo Open-Meteo, com o texto em português e o tipo de ícone/céu
const CODES: Record<number, { label: string; kind: ConditionKind }> = {
  0: { label: 'Céu limpo', kind: 'clear' },
  1: { label: 'Predominantemente limpo', kind: 'clear' },
  2: { label: 'Parcialmente nublado', kind: 'partly' },
  3: { label: 'Nublado', kind: 'cloudy' },
  45: { label: 'Neblina', kind: 'fog' },
  48: { label: 'Neblina com geada', kind: 'fog' },
  51: { label: 'Garoa fraca', kind: 'drizzle' },
  53: { label: 'Garoa', kind: 'drizzle' },
  55: { label: 'Garoa forte', kind: 'drizzle' },
  56: { label: 'Garoa congelante', kind: 'drizzle' },
  57: { label: 'Garoa congelante forte', kind: 'drizzle' },
  61: { label: 'Chuva fraca', kind: 'rain' },
  63: { label: 'Chuva moderada', kind: 'rain' },
  65: { label: 'Chuva forte', kind: 'rain' },
  66: { label: 'Chuva congelante', kind: 'rain' },
  67: { label: 'Chuva congelante forte', kind: 'rain' },
  71: { label: 'Neve fraca', kind: 'snow' },
  73: { label: 'Neve', kind: 'snow' },
  75: { label: 'Neve forte', kind: 'snow' },
  77: { label: 'Grãos de neve', kind: 'snow' },
  80: { label: 'Pancadas fracas', kind: 'rain' },
  81: { label: 'Pancadas de chuva', kind: 'rain' },
  82: { label: 'Pancadas fortes', kind: 'rain' },
  85: { label: 'Pancadas de neve', kind: 'snow' },
  86: { label: 'Pancadas fortes de neve', kind: 'snow' },
  95: { label: 'Trovoada', kind: 'storm' },
  96: { label: 'Trovoada com granizo', kind: 'storm' },
  99: { label: 'Trovoada forte com granizo', kind: 'storm' },
};

export function describeCode(code: number): { label: string; kind: ConditionKind } {
  return CODES[code] ?? { label: 'Tempo variável', kind: 'cloudy' };
}

export function isWet(kind: ConditionKind) {
  return kind === 'drizzle' || kind === 'rain' || kind === 'storm';
}
