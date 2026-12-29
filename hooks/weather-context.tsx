import * as Location from 'expo-location';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { fetchAirQuality, fetchForecast, fetchIpLocation, herePlaceId, WeatherError } from '@/services/open-meteo';
import { storage } from '@/services/storage';
import type { Place, WeatherBundle } from '@/types/weather';

type Status = 'loading' | 'ready' | 'error' | 'needs-place';

type WeatherContextValue = {
  place: Place | null;
  bundle: WeatherBundle | null;
  status: Status;
  error: string | null;
  // true quando a tela mostra dados guardados porque a atualização falhou
  stale: boolean;
  refreshing: boolean;
  locating: boolean;
  locationDenied: boolean;
  // true quando a localização veio do IP da rede e não do GPS
  approximate: boolean;
  favorites: Place[];
  selectPlace: (place: Place) => void;
  locateMe: () => Promise<boolean>;
  refresh: () => Promise<void>;
  toggleFavorite: (place: Place) => void;
  isFavorite: (id: string) => boolean;
};

const WeatherContext = createContext<WeatherContextValue | null>(null);

// Atualiza sozinho ao voltar para o app se os dados tiverem mais de 15 minutos
const STALE_AFTER_MS = 15 * 60 * 1000;
const LOCATION_TIMEOUT_MS = 10000;
// Posição guardada pelo aparelho só vale se for recente: a antiga pode ser de outra cidade
const LAST_POSITION_MAX_AGE_MS = 10 * 60 * 1000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error('timeout')), ms)),
  ]);
}

type Located = { place: Place | null; approximate: boolean; denied: boolean };

async function resolveGps(): Promise<Place | null> {
  const perm = await Location.requestForegroundPermissionsAsync();
  if (perm.status !== 'granted') return null;

  const last = await Location.getLastKnownPositionAsync({ maxAge: LAST_POSITION_MAX_AGE_MS }).catch(() => null);
  const pos =
    last ??
    (await withTimeout(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }), LOCATION_TIMEOUT_MS));

  const { latitude, longitude } = pos.coords;
  let name = 'Minha localização';
  let admin1: string | undefined;

  try {
    // Não existe na versão web; lá fica "Minha localização"
    const [address] = await Location.reverseGeocodeAsync({ latitude, longitude });
    name = address?.city ?? address?.subregion ?? address?.district ?? name;
    admin1 = address?.region ?? undefined;
  } catch {}

  return { id: herePlaceId(latitude, longitude), name, admin1, latitude, longitude, isCurrent: true };
}

// GPS primeiro; se estiver negado, desligado ou travar, usa o IP da rede (aproximado)
async function resolveCurrentPlace(): Promise<Located> {
  let denied = false;
  try {
    const gps = await resolveGps();
    if (gps) return { place: gps, approximate: false, denied };
    denied = true;
  } catch {}

  const byIp = await fetchIpLocation().catch(() => null);
  return { place: byIp, approximate: true, denied };
}

export function WeatherProvider({ children }: { children: React.ReactNode }) {
  const [place, setPlace] = useState<Place | null>(null);
  const [bundle, setBundle] = useState<WeatherBundle | null>(null);
  const [status, setStatus] = useState<Status>('loading');
  const [error, setError] = useState<string | null>(null);
  const [stale, setStale] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationDenied, setLocationDenied] = useState(false);
  const [approximate, setApproximate] = useState(false);
  const [favorites, setFavorites] = useState<Place[]>([]);

  // Só a resposta da última troca de cidade é aplicada
  const requestId = useRef(0);
  // Muda a cada escolha da pessoa: um GPS lento não pode trocar a cidade escolhida depois
  const choiceId = useRef(0);
  const bundleRef = useRef<WeatherBundle | null>(null);
  useEffect(() => {
    bundleRef.current = bundle;
  }, [bundle]);

  const load = useCallback(async (target: Place, mode: 'switch' | 'refresh') => {
    const id = ++requestId.current;
    setPlace(target);
    setError(null);

    if (mode === 'switch') {
      const cached = await storage.getCache(target.id);
      if (id !== requestId.current) return;
      if (cached) {
        setBundle({ ...cached, place: target });
        setStatus('ready');
      } else {
        setBundle(null);
        setStatus('loading');
      }
    } else {
      setRefreshing(true);
    }

    try {
      const [forecast, air] = await Promise.all([fetchForecast(target), fetchAirQuality(target)]);
      if (id !== requestId.current) return;
      const next: WeatherBundle = { place: target, forecast, air, fetchedAt: Date.now() };
      setBundle(next);
      setStale(false);
      setStatus('ready');
      storage.setCache(next);
    } catch (e) {
      if (id !== requestId.current) return;
      const message = e instanceof WeatherError ? e.message : 'Não foi possível carregar o clima agora.';
      setError(message);
      if (bundleRef.current?.place.id === target.id) {
        setStale(true);
        setStatus('ready');
      } else {
        setStatus('error');
      }
    } finally {
      if (id === requestId.current) setRefreshing(false);
    }
  }, []);

  const locateMe = useCallback(async () => {
    const choice = ++choiceId.current;
    setLocating(true);
    try {
      const found = await resolveCurrentPlace();
      if (choice !== choiceId.current) return true;
      // Sem GPS e sem internet: abre a última localização, com a edição guardada
      const target = found.place ?? (await storage.getHere());
      if (choice !== choiceId.current) return true;
      setLocationDenied(!found.place && found.denied);
      if (!target) return false;
      if (found.place) storage.setHere(found.place);
      setApproximate(found.approximate);
      storage.setSelected(null);
      await load(target, 'switch');
      return true;
    } catch {
      return false;
    } finally {
      setLocating(false);
    }
  }, [load]);

  const selectPlace = useCallback(
    (target: Place) => {
      if (target.isCurrent) {
        locateMe();
        return;
      }
      choiceId.current++;
      storage.setSelected(target);
      load(target, 'switch');
    },
    [load, locateMe],
  );

  const refresh = useCallback(async () => {
    if (place) await load(place, 'refresh');
  }, [load, place]);

  const toggleFavorite = useCallback((target: Place) => {
    setFavorites((prev) => {
      const exists = prev.some((p) => p.id === target.id);
      const next = exists ? prev.filter((p) => p.id !== target.id) : [...prev, { ...target, isCurrent: false }];
      storage.setFavorites(next);
      return next;
    });
  }, []);

  const isFavorite = useCallback((id: string) => favorites.some((p) => p.id === id), [favorites]);

  // Início: última cidade escolhida, senão a localização, senão a primeira favorita
  useEffect(() => {
    (async () => {
      const [savedFavorites, saved] = await Promise.all([storage.getFavorites(), storage.getSelected()]);
      setFavorites(savedFavorites);

      if (saved) {
        load(saved, 'switch');
        return;
      }

      const ok = await locateMe();
      if (!ok) {
        if (savedFavorites[0]) load(savedFavorites[0], 'switch');
        else setStatus('needs-place');
      }
    })();
  }, [load, locateMe]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      const current = bundleRef.current;
      if (state === 'active' && current && Date.now() - current.fetchedAt > STALE_AFTER_MS) {
        load(current.place, 'refresh');
      }
    });
    return () => sub.remove();
  }, [load]);

  const value = useMemo(
    () => ({
      place,
      bundle,
      status,
      error,
      stale,
      refreshing,
      locating,
      locationDenied,
      approximate,
      favorites,
      selectPlace,
      locateMe,
      refresh,
      toggleFavorite,
      isFavorite,
    }),
    [place, bundle, status, error, stale, refreshing, locating, locationDenied, approximate, favorites, selectPlace, locateMe, refresh, toggleFavorite, isFavorite],
  );

  return <WeatherContext.Provider value={value}>{children}</WeatherContext.Provider>;
}

export function useWeather() {
  const ctx = useContext(WeatherContext);
  if (!ctx) throw new Error('useWeather precisa estar dentro de WeatherProvider');
  return ctx;
}
