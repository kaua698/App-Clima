// Tipos usados em todo o app. Os horários vêm no fuso da cidade ("2026-10-07T14:00"),
// por isso são mantidos como texto e comparados como texto.

export type Place = {
  id: string;
  name: string;
  admin1?: string;
  country?: string;
  latitude: number;
  longitude: number;
  // true quando o lugar é a localização atual do aparelho
  isCurrent?: boolean;
};

export type ConditionKind = 'clear' | 'partly' | 'cloudy' | 'fog' | 'drizzle' | 'rain' | 'storm' | 'snow';

export type CurrentWeather = {
  time: string;
  temperature: number;
  apparentTemperature: number;
  humidity: number;
  isDay: boolean;
  code: number;
  windSpeed: number;
  windDirection: number;
  windGusts: number;
  pressure: number;
  precipitation: number;
  cloudCover: number;
};

export type HourlyPoint = {
  time: string;
  temperature: number;
  code: number;
  precipitationProbability: number;
  isDay: boolean;
  uvIndex: number;
};

export type DailyPoint = {
  date: string;
  code: number;
  max: number;
  min: number;
  sunrise: string;
  sunset: string;
  uvMax: number;
  precipitationProbabilityMax: number;
  precipitationSum: number;
  windMax: number;
};

export type Forecast = {
  current: CurrentWeather;
  // A partir da hora atual, 48 horas
  hourly: HourlyPoint[];
  // Hoje e os próximos 6 dias
  daily: DailyPoint[];
  // Máxima de ontem, para o resumo ("mais quente que ontem")
  yesterdayMax: number | null;
  timezone: string;
};

export type AirQuality = {
  usAqi: number | null;
  pm25: number | null;
  pm10: number | null;
};

export type WeatherBundle = {
  place: Place;
  forecast: Forecast;
  air: AirQuality | null;
  fetchedAt: number;
};

export type CityResult = Place & { population?: number };

export type CurrentSnapshot = { temperature: number; code: number; isDay: boolean };

// Mesmo dia do ano em anos anteriores (tela Arquivo)
export type HistoryDay = {
  year: number;
  max: number;
  min: number;
  rain: number;
};
