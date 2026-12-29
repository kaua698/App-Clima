import type {
  AirQuality,
  HistoryDay,
  CityResult,
  CurrentSnapshot,
  DailyPoint,
  Forecast,
  HourlyPoint,
  Place,
} from '@/types/weather';

// Open-Meteo: gratuito para uso não comercial e sem chave de API.
// https://open-meteo.com — a atribuição (CC BY 4.0) fica no README.
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const AIR_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';
const GEO_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const ARCHIVE_URL = 'https://archive-api.open-meteo.com/v1/archive';

const TIMEOUT_MS = 12000;
// Horas a partir de agora (a tela "48 horas")
const HOURS = 48;

export class WeatherError extends Error {}

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  signal?.addEventListener('abort', () => controller.abort());

  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new WeatherError(`Serviço de clima respondeu ${res.status}`);
    return (await res.json()) as T;
  } catch (e) {
    if (e instanceof WeatherError) throw e;
    if (signal?.aborted) throw e;
    throw new WeatherError('Sem conexão com o serviço de clima. Verifique sua internet.');
  } finally {
    clearTimeout(timer);
  }
}

function qs(params: Record<string, string | number>) {
  return Object.entries(params)
    .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`)
    .join('&');
}

type ForecastResponse = {
  timezone: string;
  current: {
    time: string;
    temperature_2m: number;
    relative_humidity_2m: number;
    apparent_temperature: number;
    is_day: number;
    precipitation: number;
    weather_code: number;
    cloud_cover: number;
    pressure_msl: number;
    wind_speed_10m: number;
    wind_direction_10m: number;
    wind_gusts_10m: number;
  };
  hourly: {
    time: string[];
    temperature_2m: number[];
    weather_code: number[];
    precipitation_probability: (number | null)[];
    is_day: number[];
    uv_index: (number | null)[];
  };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    sunrise: string[];
    sunset: string[];
    uv_index_max: (number | null)[];
    precipitation_probability_max: (number | null)[];
    precipitation_sum: (number | null)[];
    wind_speed_10m_max: (number | null)[];
  };
};

export async function fetchForecast(place: Place, signal?: AbortSignal): Promise<Forecast> {
  const url = `${FORECAST_URL}?${qs({
    latitude: place.latitude,
    longitude: place.longitude,
    current:
      'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m',
    hourly: 'temperature_2m,weather_code,precipitation_probability,is_day,uv_index',
    daily:
      'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max,precipitation_sum,wind_speed_10m_max',
    timezone: 'auto',
    past_days: 1,
    forecast_days: 7,
    wind_speed_unit: 'kmh',
  })}`;

  const data = await getJson<ForecastResponse>(url, signal);
  if (!data?.current || !data.hourly?.time || !data.daily?.time) {
    throw new WeatherError('Resposta inesperada do serviço de clima.');
  }

  const c = data.current;
  const current = {
    time: c.time,
    temperature: c.temperature_2m,
    apparentTemperature: c.apparent_temperature,
    humidity: c.relative_humidity_2m,
    isDay: c.is_day === 1,
    code: c.weather_code,
    windSpeed: c.wind_speed_10m,
    windDirection: c.wind_direction_10m,
    windGusts: c.wind_gusts_10m,
    pressure: c.pressure_msl,
    precipitation: c.precipitation,
    cloudCover: c.cloud_cover,
  };

  // As horas vêm desde ontem (past_days=1). Começa na hora cheia atual.
  const h = data.hourly;
  const currentHour = c.time.slice(0, 13);
  let start = h.time.findIndex((t) => t.slice(0, 13) === currentHour);
  if (start < 0) start = h.time.findIndex((t) => t > c.time);
  if (start < 0) start = 0;

  const hourly: HourlyPoint[] = [];
  for (let i = start; i < Math.min(start + HOURS, h.time.length); i++) {
    hourly.push({
      time: h.time[i],
      temperature: h.temperature_2m[i],
      code: h.weather_code[i],
      precipitationProbability: h.precipitation_probability[i] ?? 0,
      isDay: h.is_day[i] === 1,
      uvIndex: h.uv_index[i] ?? 0,
    });
  }

  // A primeira hora é "Agora": usa os valores atuais para bater com o topo da tela
  if (hourly[0]) {
    hourly[0] = { ...hourly[0], temperature: current.temperature, code: current.code, isDay: current.isDay };
  }

  const d = data.daily;
  const today = c.time.slice(0, 10);
  const todayIndex = Math.max(0, d.time.indexOf(today));
  const daily: DailyPoint[] = [];
  for (let i = todayIndex; i < d.time.length; i++) {
    daily.push({
      date: d.time[i],
      code: d.weather_code[i],
      max: d.temperature_2m_max[i],
      min: d.temperature_2m_min[i],
      sunrise: d.sunrise[i],
      sunset: d.sunset[i],
      uvMax: d.uv_index_max[i] ?? 0,
      precipitationProbabilityMax: d.precipitation_probability_max[i] ?? 0,
      precipitationSum: d.precipitation_sum[i] ?? 0,
      windMax: d.wind_speed_10m_max[i] ?? 0,
    });
  }

  return {
    current,
    hourly,
    daily,
    yesterdayMax: todayIndex > 0 ? d.temperature_2m_max[todayIndex - 1] : null,
    timezone: data.timezone,
  };
}

type AirResponse = { current?: { us_aqi?: number | null; pm2_5?: number | null; pm10?: number | null } };

export async function fetchAirQuality(place: Place, signal?: AbortSignal): Promise<AirQuality | null> {
  const url = `${AIR_URL}?${qs({
    latitude: place.latitude,
    longitude: place.longitude,
    current: 'us_aqi,pm2_5,pm10',
    timezone: 'auto',
  })}`;

  try {
    const data = await getJson<AirResponse>(url, signal);
    if (!data?.current) return null;
    return {
      usAqi: data.current.us_aqi ?? null,
      pm25: data.current.pm2_5 ?? null,
      pm10: data.current.pm10 ?? null,
    };
  } catch {
    // A qualidade do ar é um extra: se falhar, o resto da tela continua
    return null;
  }
}

type GeoResponse = {
  results?: {
    id: number;
    name: string;
    latitude: number;
    longitude: number;
    country?: string;
    admin1?: string;
    population?: number;
  }[];
};

export async function searchCities(name: string, signal?: AbortSignal): Promise<CityResult[]> {
  const term = name.trim();
  if (term.length < 2) return [];

  const data = await getJson<GeoResponse>(
    `${GEO_URL}?${qs({ name: term, count: 10, language: 'pt', format: 'json' })}`,
    signal,
  );

  return (data.results ?? []).map((r) => ({
    id: String(r.id),
    name: r.name,
    admin1: r.admin1,
    country: r.country,
    latitude: r.latitude,
    longitude: r.longitude,
    population: r.population,
  }));
}

type ManyResponse = { current: { temperature_2m: number; weather_code: number; is_day: number } };

// Temperatura atual de várias cidades em uma única chamada (lista de favoritas)
export async function fetchCurrentMany(places: Place[], signal?: AbortSignal): Promise<Record<string, CurrentSnapshot>> {
  if (places.length === 0) return {};

  const url = `${FORECAST_URL}?${qs({
    latitude: places.map((p) => p.latitude).join(','),
    longitude: places.map((p) => p.longitude).join(','),
    current: 'temperature_2m,weather_code,is_day',
    timezone: 'auto',
  })}`;

  const data = await getJson<ManyResponse | ManyResponse[]>(url, signal);
  const list = Array.isArray(data) ? data : [data];

  const out: Record<string, CurrentSnapshot> = {};
  list.forEach((item, i) => {
    const place = places[i];
    if (!place || !item?.current) return;
    out[place.id] = {
      temperature: item.current.temperature_2m,
      code: item.current.weather_code,
      isDay: item.current.is_day === 1,
    };
  });
  return out;
}

type ArchiveResponse = {
  daily?: { time: string[]; temperature_2m_max: (number | null)[]; temperature_2m_min: (number | null)[]; precipitation_sum: (number | null)[] };
};

// O mesmo dia nos últimos anos, pela API de histórico do Open-Meteo (uma chamada por ano)
export async function fetchSameDayHistory(place: Place, date: string, years = 5, signal?: AbortSignal): Promise<HistoryDay[]> {
  const [y, m, d] = date.slice(0, 10).split('-').map(Number);

  const requests = Array.from({ length: years }, async (_, i) => {
    const year = y - years + i;
    const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    const day = m === 2 && d === 29 && !isLeap ? 28 : d;
    const iso = `${year}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const url = `${ARCHIVE_URL}?${qs({
      latitude: place.latitude,
      longitude: place.longitude,
      start_date: iso,
      end_date: iso,
      daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum',
      timezone: 'auto',
    })}`;

    const data = await getJson<ArchiveResponse>(url, signal);
    const max = data.daily?.temperature_2m_max?.[0];
    const min = data.daily?.temperature_2m_min?.[0];
    if (max == null || min == null) return null;
    return { year, max, min, rain: data.daily?.precipitation_sum?.[0] ?? 0 };
  });

  const settled = await Promise.allSettled(requests);
  const days = settled.flatMap((r) => (r.status === 'fulfilled' && r.value ? [r.value] : []));
  if (days.length === 0) throw new WeatherError('Não foi possível carregar o histórico agora.');
  return days;
}

// O id leva a posição (0,1° ≈ 11 km): cada região tem seu próprio cache e histórico
export const herePlaceId = (lat: number, lon: number) => `current:${lat.toFixed(1)},${lon.toFixed(1)}`;

// Localização aproximada pelo IP da rede (sem chave). Serve de reserva quando o GPS
// está negado, desligado ou demora: funciona em qualquer lugar com internet.
export async function fetchIpLocation(signal?: AbortSignal): Promise<Place | null> {
  type IpWho = { success?: boolean; latitude?: number; longitude?: number; city?: string; region?: string; country?: string };
  type IpApi = { latitude?: number; longitude?: number; city?: string; region?: string; country_name?: string; error?: boolean };

  const toPlace = (lat?: number, lon?: number, city?: string, region?: string, country?: string): Place | null =>
    typeof lat === 'number' && typeof lon === 'number'
      ? { id: herePlaceId(lat, lon), name: city || 'Minha localização', admin1: region, country, latitude: lat, longitude: lon, isCurrent: true }
      : null;

  try {
    const a = await getJson<IpWho>('https://ipwho.is/?fields=success,latitude,longitude,city,region,country', signal);
    if (a.success !== false) {
      const place = toPlace(a.latitude, a.longitude, a.city, a.region, a.country);
      if (place) return place;
    }
  } catch {}

  try {
    const b = await getJson<IpApi>('https://ipapi.co/json/', signal);
    if (!b.error) return toPlace(b.latitude, b.longitude, b.city, b.region, b.country_name);
  } catch {}

  return null;
}
