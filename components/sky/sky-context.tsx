import React, { createContext, useContext, useMemo, useRef, type ReactNode, type RefObject } from 'react';
import type { View } from 'react-native';

import { skyScene, type SkyScene } from '@/constants/sky';
import { colors } from '@/constants/theme';
import { describeCode } from '@/constants/weather-codes';
import { useWeather } from '@/hooks/weather-context';
import type { ConditionKind } from '@/types/weather';

type SkyValue = {
  scene: SkyScene;
  kind: ConditionKind;
  isDay: boolean;
  // Alvo do blur no Android: os cards de vidro desfocam o céu que está aqui dentro
  blurTarget: RefObject<View | null>;
  // Cor do texto que fica direto sobre o céu (topo das telas)
  topInk: string;
  topInkSoft: string;
};

const SkyContext = createContext<SkyValue | null>(null);

export function SkyProvider({ children }: { children: ReactNode }) {
  const { bundle } = useWeather();
  const blurTarget = useRef<View>(null);
  const current = bundle?.forecast.current;
  // Sem previsão ainda: céu parcialmente nublado de dia
  const kind: ConditionKind = current ? describeCode(current.code).kind : 'partly';
  const isDay = current ? current.isDay : true;

  const value = useMemo<SkyValue>(() => {
    const scene = skyScene(kind, isDay);
    return {
      scene,
      kind,
      isDay,
      blurTarget,
      topInk: scene.topInkLight ? colors.white : colors.ink,
      topInkSoft: scene.topInkLight ? 'rgba(255,255,255,0.88)' : '#2E4A6B',
    };
  }, [kind, isDay]);

  return <SkyContext.Provider value={value}>{children}</SkyContext.Provider>;
}

export function useSky(): SkyValue {
  const value = useContext(SkyContext);
  if (!value) throw new Error('useSky precisa estar dentro de SkyProvider');
  return value;
}
