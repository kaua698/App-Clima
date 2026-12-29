import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Chart48h } from '@/components/sky/chart-48h';
import { HourGrid } from '@/components/sky/hour-grid';
import { Notice } from '@/components/sky/notice';
import { Rise } from '@/components/sky/rise';
import { Skeleton } from '@/components/sky/skeleton';
import { useSky } from '@/components/sky/sky-context';
import { SkyScreen } from '@/components/sky/sky-screen';
import { Timeline } from '@/components/sky/timeline';
import { Kicker } from '@/components/sky/ui';
import { fonts } from '@/constants/theme';
import { useWeather } from '@/hooks/weather-context';
import { buildTimeline } from '@/utils/edition';
import { useLayoutScale } from '@/utils/layout';

export default function HoursScreen() {
  const router = useRouter();
  const { s } = useLayoutScale();
  const { topInk } = useSky();
  const { bundle, place, status, refreshing, refresh } = useWeather();

  const header = (
    <Rise delay={0}>
      <Kicker color={topInk}>{place ? `Próximas 48 horas · ${place.name}` : 'Próximas 48 horas'}</Kicker>
      <Text style={[styles.h1, { color: topInk, fontSize: Math.round(46 * s), lineHeight: Math.round(50 * s) }]} maxFontSizeMultiplier={1.2} accessibilityRole="header">
        48 horas
      </Text>
    </Rise>
  );

  if (!bundle || !place) {
    return (
      <SkyScreen>
        {header}
        {status === 'loading' ? (
          <View style={styles.stack} accessible accessibilityRole="progressbar" accessibilityLabel="Carregando a previsão">
            <Skeleton width="100%" height={260} radius={28} />
            <Skeleton width="100%" height={320} radius={24} />
          </View>
        ) : (
          <Notice
            kicker="NOTA DA REDAÇÃO"
            title="Sem previsão ainda"
            message="Escolha uma cidade ou use sua localização para ver as próximas 48 horas."
            primary={{ label: 'Escolher cidade', onPress: () => router.navigate('/cidades') }}
          />
        )}
      </SkyScreen>
    );
  }

  const { forecast } = bundle;
  const events = buildTimeline(forecast);
  const hours = forecast.hourly;

  return (
    <SkyScreen refreshing={refreshing} onRefresh={refresh}>
      {header}
      <View key={place.id} style={styles.stack}>
        <Rise delay={80}>
          <Chart48h hours={hours} s={s} />
        </Rise>
        <Rise delay={160}>
          <Timeline events={events} />
        </Rise>
        <Rise delay={240}>
          <HourGrid hours={hours} />
        </Rise>
      </View>
    </SkyScreen>
  );
}

const styles = StyleSheet.create({
  h1: { fontFamily: fonts.display500, letterSpacing: -1.8, marginTop: 6 },
  stack: { gap: 14 },
});
