import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HistoryBars } from '@/components/edition/bars';
import { Credit, FactRow, SectionHeader } from '@/components/edition/blocks';
import { Headline } from '@/components/edition/headline';
import { Masthead } from '@/components/edition/masthead';
import { Notice, Printing } from '@/components/edition/notice';
import { fonts } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { useWeather } from '@/hooks/weather-context';
import { fetchSameDayHistory } from '@/services/open-meteo';
import { storage } from '@/services/storage';
import type { HistoryDay } from '@/types/weather';
import { dayMonth, round } from '@/utils/format';

type Result = { key: string; days: HistoryDay[] | null; error: string | null };

function formatDiff(n: number) {
  return Math.abs(n).toFixed(1).replace('.', ',');
}

export default function ArchiveScreen() {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { bundle, place } = useWeather();
  const [result, setResult] = useState<Result | null>(null);
  const [attempt, setAttempt] = useState(0);

  const date = bundle?.forecast.current.time.slice(0, 10) ?? null;
  const key = place && date ? `${place.id}-${date}-${attempt}` : null;

  // Busca o mesmo dia dos últimos 5 anos sempre que a cidade ou o dia mudam
  useEffect(() => {
    if (!place || !date || !key) return;
    const controller = new AbortController();
    (async () => {
      const saved = await storage.getHistory(place.id, date);
      if (controller.signal.aborted) return;
      if (saved && saved.length > 0) {
        setResult({ key, days: saved, error: null });
        return;
      }
      try {
        const days = await fetchSameDayHistory(place, date, 5, controller.signal);
        storage.setHistory(place.id, date, days);
        setResult({ key, days, error: null });
      } catch (e) {
        if (!controller.signal.aborted) setResult({ key, days: null, error: (e as Error).message });
      }
    })();
    return () => controller.abort();
  }, [place, date, key]);

  const container = { paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: 28 };

  if (!bundle || !place || !date) {
    return (
      <ScrollView style={{ backgroundColor: palette.paper }} contentContainerStyle={container}>
        <Masthead title="Arquivo" />
        <Notice
          kicker="NOTA DA REDAÇÃO"
          title="Escolha uma cidade primeiro"
          message="O arquivo compara o dia de hoje com o mesmo dia dos últimos anos."
          primary={{ label: 'Escolher cidade', onPress: () => router.navigate('/cidades') }}
        />
      </ScrollView>
    );
  }

  const todayMax = bundle.forecast.daily[0]?.max ?? bundle.forecast.current.temperature;

  return (
    <ScrollView style={{ backgroundColor: palette.paper }} contentContainerStyle={container} showsVerticalScrollIndicator={false}>
      <Masthead title="Arquivo" right={dayMonth(date).toUpperCase()} left={place.name.toUpperCase()} date="ÚLTIMOS 5 ANOS" />

      {!result || result.key !== key ? (
        <Printing />
      ) : result.error || !result.days ? (
        <Notice
          kicker="ARQUIVO FECHADO"
          title="O histórico não abriu agora"
          message={result.error ?? 'Tente de novo em instantes.'}
          primary={{ label: 'Tentar de novo', onPress: () => setAttempt((n) => n + 1) }}
        />
      ) : (
        <ArchiveContent days={result.days} todayMax={todayMax} city={place.name} date={date} />
      )}

      <Credit />
    </ScrollView>
  );
}

function ArchiveContent({ days, todayMax, city, date }: { days: HistoryDay[]; todayMax: number; city: string; date: string }) {
  const palette = usePalette();
  const average = days.reduce((sum, d) => sum + d.max, 0) / days.length;
  const diff = todayMax - average;
  const hottest = days.reduce((a, b) => (b.max > a.max ? b : a));
  const rainiest = days.reduce((a, b) => (b.rain > a.rain ? b : a));

  const headline =
    Math.abs(diff) < 0.5
      ? 'Hoje está na média deste dia'
      : `Hoje está ${formatDiff(diff)}° mais ${diff > 0 ? 'quente' : 'fresco'} que a média deste dia`;

  return (
    <>
      <Animated.View style={{ marginTop: 18 }}>
        <Headline text={headline} />
      </Animated.View>
      <Animated.Text entering={FadeInDown.delay(500).duration(400)} style={[styles.deck, { color: palette.inkSoft }]}>
        Máximas de {dayMonth(date)} em {city} nos últimos {days.length} anos. O mais quente foi {hottest.year}, com {round(hottest.max)}°.
        {rainiest.rain >= 1 ? ` Em ${rainiest.year} choveu ${round(rainiest.rain)} mm.` : ''}
      </Animated.Text>

      <SectionHeader label="Máximas" right={`MÉDIA ${round(average)}°`} />
      <Animated.View entering={FadeInDown.delay(200).duration(380)} style={{ marginTop: 14 }}>
        <HistoryBars history={days} todayMax={todayMax} />
      </Animated.View>

      <SectionHeader label="Ano a ano" right="MÍN · MÁX" />
      {[...days].reverse().map((d) => (
        <FactRow
          key={d.year}
          label={String(d.year)}
          value={`${round(d.min)}° · ${round(d.max)}°`}
          note={d.rain >= 0.1 ? `CHUVA ${d.rain.toFixed(1).replace('.', ',')} MM` : 'SEM CHUVA'}
          accent={d.year === hottest.year}
        />
      ))}

      <Text style={[styles.note, { color: palette.muted }]}>Dados históricos de reanálise (ERA5), com resolução de alguns quilômetros.</Text>
    </>
  );
}

const styles = StyleSheet.create({
  deck: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, marginTop: 12 },
  note: { fontFamily: fonts.body, fontSize: 12, lineHeight: 18, marginTop: 14 },
});
