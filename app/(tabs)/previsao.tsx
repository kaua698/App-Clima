import { useRouter } from 'expo-router';
import React from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TempStrip } from '@/components/edition/bars';
import { Credit, SectionHeader } from '@/components/edition/blocks';
import { Masthead } from '@/components/edition/masthead';
import { Notice, Printing } from '@/components/edition/notice';
import { Rule } from '@/components/edition/rule';
import { fonts } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { useWeather } from '@/hooks/weather-context';
import { hourLabel, round } from '@/utils/format';
import { buildTimeline } from '@/utils/edition';

export default function HoursScreen() {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { bundle, place, status, refreshing, refresh } = useWeather();
  const container = { paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: 28 };

  if (!bundle || !place) {
    return (
      <ScrollView style={{ backgroundColor: palette.paper }} contentContainerStyle={container}>
        <Masthead title="48 horas" />
        {status === 'loading' ? (
          <Printing />
        ) : (
          <Notice
            kicker="NOTA DA REDAÇÃO"
            title="Sem previsão ainda"
            message="Escolha uma cidade ou use sua localização para ver as próximas 48 horas."
            primary={{ label: 'Escolher cidade', onPress: () => router.navigate('/cidades') }}
          />
        )}
      </ScrollView>
    );
  }

  const { forecast } = bundle;
  const events = buildTimeline(forecast);
  const hours = forecast.hourly;

  return (
    <ScrollView
      style={{ backgroundColor: palette.paper }}
      contentContainerStyle={container}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={palette.ink} colors={[palette.accent]} />}
    >
      <Masthead title="48 horas" right={place.name.toUpperCase()} />

      <View style={{ marginTop: 18 }}>
        <TempStrip hours={hours} />
      </View>
      <Rule style={{ marginTop: 10 }} />

      <SectionHeader label="O que muda" right={`${events.length} MOMENTOS`} />
      {events.map((event, i) => (
        <Animated.View key={event.time} entering={FadeInDown.delay(120 + i * 70).duration(380)}>
          <View style={styles.event}>
            <View style={styles.eventLeft}>
              <Text style={[styles.eventLabel, { color: palette.accent }]}>{event.label}</Text>
              <Text style={[styles.eventTemp, { color: palette.ink }]}>{event.temperature != null ? `${round(event.temperature)}°` : '—'}</Text>
            </View>
            <View style={styles.eventBody}>
              <Text style={[styles.eventTitle, { color: palette.ink }]}>{event.title}</Text>
              <Text style={[styles.eventDetail, { color: palette.muted }]}>{event.detail}</Text>
            </View>
          </View>
          <Rule delay={i * 40} />
        </Animated.View>
      ))}

      <SectionHeader label="Hora a hora" right="TEMP · CHUVA" />
      <View style={styles.grid}>
        {hours.slice(0, 24).map((h, i) => (
          <View key={h.time} style={[styles.cell, { borderColor: palette.rule }]}>
            <Text style={[styles.cellHour, { color: i === 0 ? palette.accent : palette.muted }]}>{i === 0 ? 'AGORA' : hourLabel(h.time).toUpperCase()}</Text>
            <Text style={[styles.cellTemp, { color: palette.ink }]}>{round(h.temperature)}°</Text>
            <Text style={[styles.cellRain, { color: h.precipitationProbability >= 50 ? palette.accent : palette.muted }]}>
              {h.precipitationProbability}%
            </Text>
          </View>
        ))}
      </View>

      <Credit />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  event: { flexDirection: 'row', gap: 14, paddingVertical: 14 },
  eventLeft: { width: 82 },
  eventLabel: { fontFamily: fonts.monoMedium, fontSize: 11, letterSpacing: 0.4 },
  eventTemp: { fontFamily: fonts.numberBlack, fontSize: 42, lineHeight: 44 },
  eventBody: { flex: 1, gap: 4, paddingTop: 2 },
  eventTitle: { fontFamily: fonts.numberHeavy, fontSize: 22, lineHeight: 24 },
  eventDetail: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 },
  cell: { width: '25%', paddingVertical: 10, paddingHorizontal: 6, borderBottomWidth: 1, gap: 2 },
  cellHour: { fontFamily: fonts.mono, fontSize: 10 },
  cellTemp: { fontFamily: fonts.numberHeavy, fontSize: 24 },
  cellRain: { fontFamily: fonts.mono, fontSize: 10 },
});
