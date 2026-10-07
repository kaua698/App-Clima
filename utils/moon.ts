// Fase da lua calculada localmente (sem API), a partir de uma lua nova conhecida.
const SYNODIC_MONTH = 29.530588853;
const KNOWN_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);

export type MoonPhase = {
  // 0 = lua nova, 0.5 = lua cheia
  fraction: number;
  illumination: number;
  name: string;
};

export function getMoonPhase(date = new Date()): MoonPhase {
  const days = (date.getTime() - KNOWN_NEW_MOON) / 86400000;
  const fraction = (((days / SYNODIC_MONTH) % 1) + 1) % 1;
  const illumination = Math.round(((1 - Math.cos(2 * Math.PI * fraction)) / 2) * 100);

  let name: string;
  if (fraction < 0.03 || fraction > 0.97) name = 'Lua nova';
  else if (fraction < 0.22) name = 'Lua crescente';
  else if (fraction < 0.28) name = 'Quarto crescente';
  else if (fraction < 0.47) name = 'Crescente gibosa';
  else if (fraction < 0.53) name = 'Lua cheia';
  else if (fraction < 0.72) name = 'Minguante gibosa';
  else if (fraction < 0.78) name = 'Quarto minguante';
  else name = 'Lua minguante';

  return { fraction, illumination, name };
}
