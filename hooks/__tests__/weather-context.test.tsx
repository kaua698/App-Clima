import * as Location from 'expo-location';
import React from 'react';
import { act, create } from 'react-test-renderer';

import { useWeather, WeatherProvider } from '@/hooks/weather-context';
import { storage } from '@/services/storage';

jest.mock('expo-location', () => ({
  Accuracy: { Balanced: 3 },
  requestForegroundPermissionsAsync: jest.fn(),
  getLastKnownPositionAsync: jest.fn(),
  reverseGeocodeAsync: jest.fn(async () => [{ city: 'Recife' }]),
}));
jest.mock('@/services/open-meteo', () => ({
  WeatherError: class extends Error {},
  fetchForecast: jest.fn(async () => ({})),
  fetchAirQuality: jest.fn(async () => null),
  fetchIpLocation: jest.fn(async () => null),
  herePlaceId: () => 'current:-8.1,-34.9',
}));
jest.mock('@/services/storage', () => ({
  storage: {
    getFavorites: jest.fn(async () => []),
    getSelected: jest.fn(async () => null),
    getCache: jest.fn(async () => null),
    getHere: jest.fn(async () => null),
    setHere: jest.fn(),
    setCache: jest.fn(),
    setSelected: jest.fn(),
    setFavorites: jest.fn(),
  },
}));

const olinda = { id: '1', name: 'Olinda', latitude: -8, longitude: -34.8 };

test.each([
  ['encontra a posição', { status: 'granted' }],
  ['é negado', { status: 'denied' }],
])('cidade escolhida fica quando o GPS lento %s', async (_, permission) => {
  jest.mocked(storage.setSelected).mockClear();
  let answer: (p: unknown) => void = () => {};
  jest.mocked(Location.requestForegroundPermissionsAsync).mockReturnValue(new Promise((r) => (answer = r)) as never);
  jest.mocked(Location.getLastKnownPositionAsync).mockResolvedValue({ coords: { latitude: -8.05, longitude: -34.9 } } as never);

  let ctx!: ReturnType<typeof useWeather>;
  const Probe = () => {
    ctx = useWeather();
    return null;
  };
  await act(async () => {
    create(<WeatherProvider><Probe /></WeatherProvider>);
  });
  expect(ctx.locating).toBe(true);
  await act(async () => ctx.selectPlace(olinda));
  await act(async () => answer(permission));

  expect(ctx.place?.name).toBe('Olinda');
  expect(ctx.locating).toBe(false);
  expect(storage.setSelected).toHaveBeenCalledTimes(1);
});

test('sem GPS e sem internet, abre a última localização', async () => {
  const last = { id: 'current:-8.1,-34.9', name: 'Recife', latitude: -8.05, longitude: -34.9, isCurrent: true };
  jest.mocked(Location.requestForegroundPermissionsAsync).mockResolvedValue({ status: 'denied' } as never);
  jest.mocked(storage.getHere).mockResolvedValueOnce(last);

  let ctx!: ReturnType<typeof useWeather>;
  const Probe = () => {
    ctx = useWeather();
    return null;
  };
  await act(async () => {
    create(<WeatherProvider><Probe /></WeatherProvider>);
  });

  expect(ctx.place?.name).toBe('Recife');
  expect(ctx.locationDenied).toBe(true);
});
