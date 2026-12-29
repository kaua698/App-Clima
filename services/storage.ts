import AsyncStorage from '@react-native-async-storage/async-storage';

import type { HistoryDay, Place, WeatherBundle } from '@/types/weather';

const KEYS = {
  favorites: 'appclima:favorites',
  selected: 'appclima:selected',
  here: 'appclima:here',
  history: (id: string, date: string) => `appclima:history:${id}:${date}`,
  cache: (id: string) => `appclima:cache:${id}`,
};

async function readJson<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

async function writeJson(key: string, value: unknown) {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Sem espaço ou armazenamento indisponível: o app segue sem cache
  }
}

export const storage = {
  getFavorites: async () => (await readJson<Place[]>(KEYS.favorites)) ?? [],
  setFavorites: (places: Place[]) => writeJson(KEYS.favorites, places),

  // Lugar escolhido por último (null = localização atual)
  getSelected: () => readJson<Place>(KEYS.selected),
  setSelected: (place: Place | null) =>
    place && !place.isCurrent ? writeJson(KEYS.selected, place) : AsyncStorage.removeItem(KEYS.selected).catch(() => {}),

  // Última localização encontrada, para abrir sem GPS e sem internet
  getHere: () => readJson<Place>(KEYS.here),
  setHere: (place: Place) => writeJson(KEYS.here, place),

  getCache: (placeId: string) => readJson<WeatherBundle>(KEYS.cache(placeId)),
  setCache: (bundle: WeatherBundle) => writeJson(KEYS.cache(bundle.place.id), bundle),

  // Histórico do mesmo dia (não muda com o tempo, então serve offline)
  getHistory: (placeId: string, date: string) => readJson<HistoryDay[]>(KEYS.history(placeId, date)),
  setHistory: (placeId: string, date: string, days: HistoryDay[]) => writeJson(KEYS.history(placeId, date), days),
};
