import type { Forecast, HourlyPoint } from '@/types/weather';
import { buildEdition, buildTimeline } from '@/utils/edition';

// 29/12/2026 é terça; a janela de 48 horas vai até quinta
function forecast(rain: Partial<HourlyPoint>, at: number): Forecast {
  const hourly = Array.from({ length: 48 }, (_, i) => {
    const h = 14 + i;
    const time = `2026-12-${29 + Math.floor(h / 24)}T${String(h % 24).padStart(2, '0')}:00`;
    return { time, temperature: 25, code: 0, precipitationProbability: 0, isDay: true, uvIndex: 0, ...(i === at ? rain : {}) };
  });
  const daily = ['29', '30', '31'].map((d) => ({
    date: `2026-12-${d}`, code: 0, max: 28, min: 22, sunrise: `2026-12-${d}T05:00`, sunset: `2026-12-${d}T17:40`,
    uvMax: 5, precipitationProbabilityMax: 0, precipitationSum: 0, windMax: 10,
  }));
  const current = {
    time: '2026-12-29T14:00', temperature: 25, apparentTemperature: 26, humidity: 60, isDay: true, code: 0,
    windSpeed: 5, windDirection: 0, windGusts: 8, pressure: 1010, precipitation: 0, cloudCover: 0,
  };
  return { current, hourly, daily, yesterdayMax: null, timezone: 'America/Recife' };
}

test('chance alta de chuva fraca não vira chuva forte', () => {
  const f = forecast({ code: 61, precipitationProbability: 90 }, 4);
  expect(buildEdition(f).headline).toBe('Céu limpo, chuva à noite');
  expect(buildTimeline(f).some((e) => e.title === 'A chuva chega')).toBe(true);
});

test('código de chuva forte aparece como forte', () => {
  const f = forecast({ code: 65, precipitationProbability: 60 }, 4);
  expect(buildEdition(f).headline).toBe('Céu limpo, chuva forte à noite');
  expect(buildTimeline(f).some((e) => e.title === 'Pancada forte')).toBe(true);
});

test('depois de amanhã usa o dia da semana, não "amanhã"', () => {
  const labels = buildTimeline(forecast({}, 0)).map((e) => e.label);
  expect(labels).toContain('AMANHÃ 05:00');
  expect(labels).toContain('QUI 05:00');
});

test('pico e mínima só aparecem quando batem com os extremos do dia', () => {
  // A máxima de hoje (28°) já passou: 26° mais tarde não é o pico
  const passed = buildTimeline(forecast({ temperature: 26 }, 5));
  expect(passed.some((e) => e.title === 'Pico do calor')).toBe(false);
  const real = buildTimeline(forecast({ temperature: 28 }, 24));
  expect(real.some((e) => e.title === 'Pico do calor')).toBe(true);
});

test('chance alta com código de neve não vira chuva', () => {
  const f = forecast({ code: 73, precipitationProbability: 90 }, 4);
  expect(buildTimeline(f).some((e) => e.title === 'A chuva chega')).toBe(false);
});
