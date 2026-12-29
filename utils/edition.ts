import { describeCode, isWet } from '@/constants/weather-codes';
import type { Forecast, HourlyPoint } from '@/types/weather';

import { clockLabel, hourLabel, round, weekdayLabel } from './format';

// Textos "de jornal" montados com regras simples a partir da previsão

function periodOf(time: string) {
  const h = Number(time.slice(11, 13));
  if (h < 6) return 'de madrugada';
  if (h < 12) return 'de manhã';
  if (h < 18) return 'à tarde';
  return 'à noite';
}

function isStorm(code: number) {
  return describeCode(code).kind === 'storm';
}

function isRainHour(h: HourlyPoint) {
  const { kind } = describeCode(h.code);
  return isWet(kind) || (kind !== 'snow' && h.precipitationProbability >= 50);
}

// Pela intensidade prevista, não pela chance: 90% de chance pode ser de chuva fraca
function isHeavyRain(code: number) {
  return [65, 67, 82].includes(code) || isStorm(code);
}

const HEADLINE_CONDITION: Record<string, string> = {
  clear: 'Céu limpo',
  partly: 'Sol entre nuvens',
  cloudy: 'Céu fechado',
  fog: 'Neblina',
  drizzle: 'Garoa',
  rain: 'Chuva',
  storm: 'Trovoada',
  snow: 'Neve',
};

export type Edition = { headline: string; deck: string };

export function buildEdition(forecast: Forecast): Edition {
  const { current, daily, hourly } = forecast;
  const today = daily[0];
  const next12 = hourly.slice(0, 12);
  const kind = describeCode(current.code).kind;
  const condition = HEADLINE_CONDITION[kind] ?? 'Tempo variável';
  const max = round(today?.max ?? current.temperature);
  const min = round(today?.min ?? current.temperature);

  // Manchete
  let headline: string;
  const storm = next12.find((h) => isStorm(h.code));
  const rain = next12.slice(1).find((h) => isRainHour(h));
  const nowWet = isWet(kind);

  if (kind === 'storm' || storm) {
    headline = kind === 'storm' ? 'Trovoada agora: fique em local coberto' : `Trovoada à vista ${periodOf(storm!.time)}`;
  } else if (nowWet) {
    const stop = next12.slice(1).find((h) => !isRainHour(h));
    headline = stop ? `Chuva agora, trégua por volta das ${hourLabel(stop.time)}` : 'Dia de chuva do começo ao fim';
  } else if (rain) {
    headline = `${condition}, ${isHeavyRain(rain.code) ? 'chuva forte' : 'chuva'} ${periodOf(rain.time)}`;
  } else if (max >= 32 && current.isDay) {
    headline = `Calor de ${max}° pede sombra e água`;
  } else if (current.isDay && (today?.uvMax ?? 0) >= 8) {
    headline = `${condition} e sol forte: UV ${round(today!.uvMax)} no meio do dia`;
  } else if (max <= 18) {
    headline = `Dia frio, máxima de só ${max}°`;
  } else {
    headline = `${condition} e máxima de ${max}°`;
  }

  // Linha fina
  const sentences: string[] = [];
  const peak = hourly.slice(0, 24).reduce<HourlyPoint | null>((best, h) => (!best || h.temperature > best.temperature ? h : best), null);
  if (peak && peak !== hourly[0]) {
    const when = peak.time.slice(0, 10) === current.time.slice(0, 10) ? '' : 'amanhã ';
    sentences.push(`A temperatura sobe até ${round(peak.temperature)}° ${when}às ${hourLabel(peak.time)}, com sensação de ${round(current.apparentTemperature)}° agora.`);
  } else {
    sentences.push(`Agora faz ${round(current.temperature)}°, com sensação de ${round(current.apparentTemperature)}°.`);
  }

  if (rain && !nowWet) {
    sentences.push(`Chance de chuva de ${rain.precipitationProbability}% a partir das ${hourLabel(rain.time)}.`);
  }

  if (forecast.yesterdayMax != null && today) {
    const diff = round(today.max - forecast.yesterdayMax);
    if (diff >= 2) sentences.push(`Dia ${diff}° mais quente que ontem.`);
    else if (diff <= -2) sentences.push(`Dia ${Math.abs(diff)}° mais fresco que ontem.`);
  }

  sentences.push(`Mínima de ${min}°.`);

  return { headline, deck: sentences.join(' ') };
}

export type TimelineEvent = {
  time: string;
  label: string;
  temperature: number | null;
  title: string;
  detail: string;
  accent?: boolean;
};

// "48 horas em notícias": só os momentos que mudam alguma coisa
export function buildTimeline(forecast: Forecast): TimelineEvent[] {
  const { hourly, daily, current } = forecast;
  if (hourly.length === 0) return [];

  const events: TimelineEvent[] = [];
  const end = hourly[hourly.length - 1].time;
  const at = (time: string) => hourly.find((h) => h.time.slice(0, 13) === time.slice(0, 13));
  const today = current.time.slice(0, 10);
  const tomorrow = daily.find((d) => d.date > today)?.date;
  const dayLabel = (time: string) => {
    const day = time.slice(0, 10);
    if (day === today) return '';
    return day === tomorrow ? 'AMANHÃ ' : `${weekdayLabel(day, today).toUpperCase()} `;
  };

  events.push({
    time: hourly[0].time,
    label: 'AGORA',
    temperature: current.temperature,
    title: describeCode(current.code).label,
    detail: `Sensação de ${round(current.apparentTemperature)}° · umidade de ${round(current.humidity)}%`,
    accent: true,
  });

  // Chuva: começo e fim de cada período de chuva
  let raining = isRainHour(hourly[0]);
  for (let i = 1; i < hourly.length; i++) {
    const h = hourly[i];
    const wet = isRainHour(h);
    if (wet && !raining) {
      events.push({
        time: h.time,
        label: `${dayLabel(h.time)}${hourLabel(h.time).toUpperCase()}`,
        temperature: h.temperature,
        title: isStorm(h.code) ? 'Trovoada' : isHeavyRain(h.code) ? 'Pancada forte' : 'A chuva chega',
        detail: `${h.precipitationProbability}% de chance de chuva`,
        accent: true,
      });
    } else if (!wet && raining) {
      events.push({
        time: h.time,
        label: `${dayLabel(h.time)}${hourLabel(h.time).toUpperCase()}`,
        temperature: h.temperature,
        title: 'A chuva para',
        detail: describeCode(h.code).label,
      });
    }
    raining = wet;
  }

  // Pico de calor e menor temperatura de cada dia dentro da janela. Só entram se baterem com a
  // máxima e a mínima do dia: à noite, a hora mais quente que resta não é o pico.
  const byDay = new Map<string, HourlyPoint[]>();
  hourly.slice(1).forEach((h) => {
    const key = h.time.slice(0, 10);
    byDay.set(key, [...(byDay.get(key) ?? []), h]);
  });

  byDay.forEach((hours, day) => {
    const summary = daily.find((d) => d.date === day);
    if (!summary) return;
    const hot = hours.reduce((a, b) => (b.temperature > a.temperature ? b : a));
    const cold = hours.reduce((a, b) => (b.temperature < a.temperature ? b : a));
    if (hot.temperature >= current.temperature - 0.5 && round(hot.temperature) === round(summary.max)) {
      events.push({
        time: hot.time,
        label: `${dayLabel(hot.time)}${hourLabel(hot.time).toUpperCase()}`,
        temperature: hot.temperature,
        title: 'Pico do calor',
        detail: hot.uvIndex >= 6 ? `UV ${round(hot.uvIndex)} · procure sombra` : 'A hora mais quente do dia',
      });
    }
    if (cold !== hot && cold.temperature < current.temperature && round(cold.temperature) === round(summary.min)) {
      events.push({
        time: cold.time,
        label: `${dayLabel(cold.time)}${hourLabel(cold.time).toUpperCase()}`,
        temperature: cold.temperature,
        title: Number(cold.time.slice(11, 13)) < 9 ? 'A madrugada mais fresca' : 'A hora mais fresca',
        detail: 'Menor temperatura do dia',
      });
    }
  });

  // Nascer e pôr do sol dentro da janela
  daily.slice(0, 3).forEach((d) => {
    if (d.sunrise > hourly[0].time && d.sunrise <= end) {
      const h = at(d.sunrise);
      const goodRun = h && !isRainHour(h) && h.temperature <= 26;
      events.push({
        time: d.sunrise,
        label: `${dayLabel(d.sunrise)}${clockLabel(d.sunrise)}`,
        temperature: h?.temperature ?? null,
        title: goodRun ? 'Amanhecer bom para correr' : 'Amanhecer',
        detail: `O sol nasce às ${clockLabel(d.sunrise)}`,
      });
    }
    if (d.sunset > hourly[0].time && d.sunset <= end) {
      const h = at(d.sunset);
      events.push({
        time: d.sunset,
        label: `${dayLabel(d.sunset)}${clockLabel(d.sunset)}`,
        temperature: h?.temperature ?? null,
        title: 'Pôr do sol',
        detail: `O sol se põe às ${clockLabel(d.sunset)}`,
      });
    }
  });

  // Ordena e evita dois eventos na mesma hora
  const seen = new Set<string>();
  return events
    .sort((a, b) => (a.time < b.time ? -1 : a.time > b.time ? 1 : 0))
    .filter((e) => {
      const key = e.time.slice(0, 13);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 10);
}
