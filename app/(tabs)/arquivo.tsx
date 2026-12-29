import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Glass } from '@/components/sky/glass';
import { HistoryBars } from '@/components/sky/history-bars';
import { Notice } from '@/components/sky/notice';
import { Rise } from '@/components/sky/rise';
import { Skeleton } from '@/components/sky/skeleton';
import { useSky } from '@/components/sky/sky-context';
import { SkyScreen } from '@/components/sky/sky-screen';
import { Kicker, SectionTitle, type } from '@/components/sky/ui';
import { colors, fonts } from '@/constants/theme';
import { useWeather } from '@/hooks/weather-context';
import { fetchSameDayHistory } from '@/services/open-meteo';
import { storage } from '@/services/storage';
import type { HistoryDay } from '@/types/weather';
import { dayMonth, round } from '@/utils/format';
import { useLayoutScale } from '@/utils/layout';

type Result = { key: string; days: HistoryDay[] | null; error: string | null };

function formatDiff(n: number) {
  return Math.abs(n).toFixed(1).replace('.', ',');
}

export default function ArchiveScreen() {
  const router = useRouter();
  const { topInk, topInkSoft } = useSky();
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
        if (controller.signal.aborted) return;
        // Com algum ano faltando, tenta de novo na próxima vez em vez de guardar o dia todo
        if (days.length === 5) storage.setHistory(place.id, date, days);
        setResult({ key, days, error: null });
      } catch (e) {
        if (!controller.signal.aborted) setResult({ key, days: null, error: (e as Error).message });
      }
    })();
    return () => controller.abort();
  }, [place, date, key]);

  if (!bundle || !place || !date) {
    return (
      <SkyScreen>
        <Rise delay={0}>
          <Kicker color={topInk}>Arquivo</Kicker>
        </Rise>
        <Notice
          kicker="NOTA DA REDAÇÃO"
          title="Escolha uma cidade primeiro"
          message="O arquivo compara o dia de hoje com o mesmo dia dos últimos anos."
          primary={{ label: 'Escolher cidade', onPress: () => router.navigate('/cidades') }}
        />
      </SkyScreen>
    );
  }

  const todayMax = bundle.forecast.daily[0]?.max ?? bundle.forecast.current.temperature;

  return (
    <SkyScreen>
      <Rise delay={0}>
        <Kicker color={topInk}>{`Arquivo · ${dayMonth(date)} · ${place.name}`}</Kicker>
        <Text style={[styles.sub, { color: topInkSoft }]}>ÚLTIMOS 5 ANOS</Text>
      </Rise>

      {!result || result.key !== key ? (
        <View style={styles.stack} accessible accessibilityRole="progressbar" accessibilityLabel="Abrindo o arquivo">
          <Skeleton width="90%" height={38} />
          <Skeleton width="60%" height={38} />
          <Skeleton width="100%" height={230} radius={28} />
        </View>
      ) : result.error || !result.days ? (
        <Notice
          kicker="ARQUIVO FECHADO"
          title="O histórico não abriu agora"
          message={result.error ?? 'Tente de novo em instantes.'}
          primary={{ label: 'Tentar de novo', onPress: () => setAttempt((n) => n + 1) }}
        />
      ) : (
        <ArchiveContent key={key} days={result.days} todayMax={todayMax} city={place.name} date={date} />
      )}
    </SkyScreen>
  );
}

function ArchiveContent({ days, todayMax, city, date }: { days: HistoryDay[]; todayMax: number; city: string; date: string }) {
  const { s } = useLayoutScale();
  const { topInk, scene } = useSky();
  const average = days.reduce((sum, d) => sum + d.max, 0) / days.length;
  const diff = todayMax - average;
  const hottest = days.reduce((a, b) => (b.max > a.max ? b : a));
  const rainiest = days.reduce((a, b) => (b.rain > a.rain ? b : a));
  const size = Math.round(38 * s);
  const highlight = scene.topInkLight ? colors.white : colors.blue;

  return (
    <View style={styles.stack}>
      <Rise delay={60}>
        <Text style={[styles.statement, { color: topInk, fontSize: size, lineHeight: Math.round(size * 1.08) }]} maxFontSizeMultiplier={1.2} accessibilityRole="header">
          {Math.abs(diff) < 0.5 ? (
            'Hoje está na média deste dia'
          ) : (
            <>
              Hoje está <Text style={[styles.highlight, { color: highlight }]}>{formatDiff(diff)}°</Text> mais {diff > 0 ? 'quente' : 'fresco'} que a média deste dia
            </>
          )}
        </Text>
        <Text style={[type.body, styles.deck, { color: scene.topInkLight ? 'rgba(255,255,255,0.9)' : colors.ink2 }]}>
          Máximas de {dayMonth(date)} em {city} nos últimos {days.length} anos. O mais quente foi {hottest.year}, com {round(hottest.max)}°.
          {rainiest.rain >= 1 ? ` Em ${rainiest.year} choveu ${round(rainiest.rain)} mm.` : ''}
        </Text>
      </Rise>

      <Rise delay={120}>
        <SectionTitle title="Máximas" right={`Média ${round(average)}°`} color={topInk} rightColor={scene.topInkLight ? 'rgba(255,255,255,0.88)' : colors.label} style={styles.inlineTitle} />
        <HistoryBars history={days} todayMax={todayMax} s={s} />
      </Rise>

      <Rise delay={200}>
        <Glass level={3} style={styles.table}>
          <SectionTitle title="Ano a ano" right="Mín · máx" />
          {[...days].reverse().map((d) => {
            const top = d.year === hottest.year;
            return (
              <View key={d.year} style={styles.row} accessible accessibilityLabel={`${d.year}: mínima de ${round(d.min)}, máxima de ${round(d.max)} graus`}>
                <Text style={[styles.year, top && { color: colors.blue }]}>{d.year}</Text>
                <View style={styles.right}>
                  <Text style={styles.value}>
                    {round(d.min)}° · {round(d.max)}°
                  </Text>
                  <Text style={[styles.note, top && { color: colors.blue }]}>{d.rain >= 0.1 ? `CHUVA ${d.rain.toFixed(1).replace('.', ',')} MM` : 'SEM CHUVA'}</Text>
                </View>
              </View>
            );
          })}
        </Glass>
      </Rise>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 14 },
  sub: { fontFamily: fonts.bodyHeavy, fontSize: 11, letterSpacing: 1.5, marginTop: 4 },
  statement: { fontFamily: fonts.display400, letterSpacing: -1.1, marginTop: 4 },
  highlight: { fontFamily: fonts.display600 },
  deck: { marginTop: 10 },
  inlineTitle: { paddingHorizontal: 4, paddingTop: 4, paddingBottom: 10 },
  table: { paddingHorizontal: 18, paddingBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, borderTopWidth: 1, borderTopColor: 'rgba(12,35,64,0.08)' },
  year: { fontFamily: fonts.display500, fontSize: 17, color: colors.ink },
  right: { alignItems: 'flex-end', gap: 2 },
  value: { fontFamily: fonts.display500, fontSize: 17, color: colors.ink },
  note: { fontFamily: fonts.bodyHeavy, fontSize: 10.5, letterSpacing: 1.2, color: colors.label },
});
