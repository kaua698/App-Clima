import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import { describeCode } from '@/constants/weather-codes';
import type { HourlyPoint } from '@/types/weather';
import { hourLabel, round } from '@/utils/format';

import { Glass } from './glass';
import { SectionTitle } from './ui';
import { WeatherIcon } from './weather-icon';

// Hora a hora: um card de vidro só, com as 24 horas lado a lado numa faixa que rola na horizontal.
// A hora atual ganha uma pílula azul; as outras ficam soltas, sem card próprio.
export function HourGrid({ hours }: { hours: HourlyPoint[] }) {
  return (
    <Glass level={3} style={styles.card}>
      <SectionTitle title="Hora a hora" right="Temp · chuva" style={styles.title} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
        {hours.slice(0, 24).map((h, i) => {
          const now = i === 0;
          const rainHi = h.precipitationProbability >= 50;
          return (
            <View
              key={h.time}
              style={[styles.col, now && styles.now]}
              accessible
              accessibilityLabel={`${now ? 'Agora' : hourLabel(h.time)}: ${round(h.temperature)} graus, ${h.precipitationProbability}% de chance de chuva`}
            >
              <Text style={[styles.hour, now && styles.onBlue]}>{now ? 'AGORA' : hourLabel(h.time).toUpperCase()}</Text>
              <WeatherIcon kind={describeCode(h.code).kind} night={!h.isDay} color={now ? colors.white : colors.ink} />
              <Text style={[styles.temp, now && styles.onBlue]}>{round(h.temperature)}°</Text>
              <Text style={[styles.rain, rainHi && { color: colors.blue }, now && styles.onBlue]}>{h.precipitationProbability}%</Text>
            </View>
          );
        })}
      </ScrollView>
    </Glass>
  );
}

const styles = StyleSheet.create({
  card: { paddingTop: 4, paddingBottom: 14 },
  title: { paddingHorizontal: 18 },
  strip: { paddingHorizontal: 10, gap: 2 },
  col: { width: 58, alignItems: 'center', gap: 8, paddingVertical: 12, borderRadius: 999 },
  now: { backgroundColor: colors.blue },
  hour: { fontFamily: fonts.bodyHeavy, fontSize: 10.5, letterSpacing: 0.8, color: colors.label },
  temp: { fontFamily: fonts.display500, fontSize: 19, color: colors.ink },
  rain: { fontFamily: fonts.bodyHeavy, fontSize: 11.5, color: colors.label },
  onBlue: { color: colors.white },
});
