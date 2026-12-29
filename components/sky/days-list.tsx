import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { motion } from '@/constants/motion';
import { colors, fonts } from '@/constants/theme';
import { describeCode } from '@/constants/weather-codes';
import type { DailyPoint } from '@/types/weather';
import { clockLabel, round, uvLevel, weekdayLabel } from '@/utils/format';
import { useLayoutScale } from '@/utils/layout';

import { Expand } from './expand';
import { Chevron } from './facts-card';
import { Glass } from './glass';
import { Tap } from './tap';
import { SectionTitle } from './ui';
import { WeatherIcon } from './weather-icon';

function RangeBar({ left, width, delay }: { left: number; width: number; delay: number }) {
  const reduced = useReducedMotion();
  const grow = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (reduced) return;
    grow.set(0);
    grow.set(withDelay(delay, withTiming(1, { duration: 1000, easing: motion.gentle })));
  }, [left, width, delay, reduced, grow]);
  const style = useAnimatedStyle(() => ({ transform: [{ scaleX: grow.value }] }));
  return (
    <View style={styles.track}>
      <Animated.View style={[styles.fill, { left: `${left}%`, width: `${width}%`, transformOrigin: 'left center' }, style]}>
        <LinearGradient colors={[colors.blueLight, colors.blue]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} />
      </Animated.View>
    </View>
  );
}

function Cell({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.cell}>
      <Text style={styles.cellLabel}>{label}</Text>
      <Text style={styles.cellValue}>{value}</Text>
    </View>
  );
}

// Próximos dias: linhas que abrem para mostrar sol, UV, chuva acumulada e vento
export function DaysList({ days, todayDate }: { days: DailyPoint[]; todayDate: string }) {
  const { tiny } = useLayoutScale();
  const [open, setOpen] = useState<string | null>(null);
  if (days.length === 0) return null;
  const weekMin = Math.min(...days.map((d) => d.min));
  const weekMax = Math.max(...days.map((d) => d.max));
  const span = Math.max(1, weekMax - weekMin);

  return (
    <Glass level={3} style={styles.card}>
      <SectionTitle title="Próximos dias" right="Chuva · mín · máx" />
      {days.map((d, i) => {
        const kind = describeCode(d.code).kind;
        const isOpen = open === d.date;
        const rain = d.precipitationProbabilityMax;
        const name = weekdayLabel(d.date, todayDate);
        return (
          <View key={d.date} style={styles.day}>
            <Tap
              onPress={() => setOpen(isOpen ? null : d.date)}
              haptic="selection"
              accessibilityState={{ expanded: isOpen }}
              accessibilityLabel={`${weekdayLabel(d.date, todayDate, true)}: ${describeCode(d.code).label}, mínima de ${round(d.min)} e máxima de ${round(d.max)} graus, ${rain}% de chance de chuva`}
              style={styles.row}
            >
              <Text style={styles.name} maxFontSizeMultiplier={1.2} numberOfLines={1}>{name}</Text>
              <WeatherIcon kind={kind} />
              <Text style={[styles.rain, rain >= 50 && { color: colors.blue }]} maxFontSizeMultiplier={1.2} numberOfLines={1}>{rain}%</Text>
              <Text style={styles.min} maxFontSizeMultiplier={1.2} numberOfLines={1}>{round(d.min)}°</Text>
              {tiny ? <View style={styles.flex} /> : <RangeBar left={((d.min - weekMin) / span) * 100} width={((d.max - d.min) / span) * 100} delay={520 + i * 60} />}
              <Text style={styles.max} maxFontSizeMultiplier={1.2} numberOfLines={1}>{round(d.max)}°</Text>
              <Chevron open={isOpen} color={colors.label} size={14} />
            </Tap>
            <Expand open={isOpen}>
              <View style={styles.detail}>
                <Cell label="NASCER E PÔR" value={`${clockLabel(d.sunrise)} · ${clockLabel(d.sunset)}`} />
                <Cell label="UV MÁX." value={`${round(d.uvMax)} · ${uvLevel(d.uvMax).label.toLowerCase()}`} />
                <Cell label="CHUVA" value={d.precipitationSum >= 0.1 ? `${d.precipitationSum.toFixed(1).replace('.', ',')} mm` : 'Sem chuva'} />
                <Cell label="VENTO MÁX." value={`${round(d.windMax)} km/h`} />
              </View>
            </Expand>
          </View>
        );
      })}
    </Glass>
  );
}

const styles = StyleSheet.create({
  card: { paddingHorizontal: 18, paddingBottom: 4 },
  day: { borderTopWidth: 1, borderTopColor: 'rgba(12,35,64,0.08)' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 54 },
  name: { minWidth: 42, fontFamily: fonts.bodyBold, fontSize: 15, color: colors.ink },
  rain: { minWidth: 38, textAlign: 'right', fontFamily: fonts.bodyHeavy, fontSize: 12.5, color: colors.label },
  min: { minWidth: 30, textAlign: 'right', fontFamily: fonts.display400, fontSize: 16, color: colors.label },
  max: { minWidth: 30, fontFamily: fonts.display500, fontSize: 16, color: colors.ink },
  flex: { flex: 1 },
  track: { flex: 1, height: 6, borderRadius: 99, backgroundColor: 'rgba(12,35,64,0.08)', overflow: 'hidden' },
  fill: { position: 'absolute', top: 0, bottom: 0, borderRadius: 99, overflow: 'hidden' },
  detail: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 14, paddingTop: 2 },
  cell: { flexGrow: 1, flexBasis: '46%', padding: 10, borderRadius: 16, backgroundColor: 'rgba(26,95,204,0.07)', gap: 3 },
  cellLabel: { fontFamily: fonts.bodyHeavy, fontSize: 10.5, letterSpacing: 1.2, color: colors.label },
  cellValue: { fontFamily: fonts.display500, fontSize: 17, color: colors.ink },
});
