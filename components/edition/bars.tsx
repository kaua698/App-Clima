import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { fonts, heatColor } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import type { DailyPoint, HistoryDay, HourlyPoint } from '@/types/weather';
import { hourLabel, round, weekdayLabel } from '@/utils/format';

import { Rule } from './rule';

function useGrow(delay: number, key: string | number) {
  const reduceMotion = useReducedMotion();
  const grow = useSharedValue(reduceMotion ? 1 : 0);
  useEffect(() => {
    if (reduceMotion) return;
    grow.set(0);
    grow.set(withDelay(delay, withTiming(1, { duration: 650, easing: Easing.out(Easing.cubic) })));
  }, [delay, grow, key, reduceMotion]);
  return grow;
}

function VerticalBar({ ratio, color, delay, keyValue }: { ratio: number; color: string; delay: number; keyValue: string }) {
  const grow = useGrow(delay, keyValue);
  const style = useAnimatedStyle(() => ({ transform: [{ scaleY: grow.value }] }));
  return <Animated.View style={[{ flex: 1, height: `${Math.max(6, ratio * 100)}%`, backgroundColor: color, transformOrigin: 'bottom' }, style]} />;
}

// Faixa de 48 barras de temperatura que crescem uma depois da outra
export function TempStrip({ hours }: { hours: HourlyPoint[] }) {
  const palette = usePalette();
  if (hours.length === 0) return null;

  const temps = hours.map((h) => h.temperature);
  const min = Math.min(...temps);
  const max = Math.max(...temps);
  const span = Math.max(1, max - min);
  const marks = [0, 12, 24, 36, hours.length - 1].filter((v, i, a) => v < hours.length && a.indexOf(v) === i);

  return (
    <View accessibilityLabel={`Temperatura nas próximas ${hours.length} horas, de ${round(min)} a ${round(max)} graus`}>
      <View style={styles.strip}>
        {hours.map((h, i) => (
          <VerticalBar
            key={h.time}
            keyValue={hours[0].time}
            ratio={0.25 + ((h.temperature - min) / span) * 0.75}
            color={heatColor(palette, h.temperature, min, max)}
            delay={i * 14}
          />
        ))}
      </View>
      <View style={styles.marks}>
        {marks.map((i) => (
          <Text key={i} style={[styles.mark, { color: palette.muted }]}>
            {i === 0 ? 'AGORA' : hourLabel(hours[i].time).toUpperCase()}
          </Text>
        ))}
      </View>
    </View>
  );
}

function HorizontalBar({ left, width, color, delay, keyValue }: { left: number; width: number; color: string; delay: number; keyValue: string }) {
  const grow = useGrow(delay, keyValue);
  const style = useAnimatedStyle(() => ({ transform: [{ scaleX: grow.value }] }));
  return (
    <Animated.View
      style={[{ position: 'absolute', top: 0, bottom: 0, left: `${left}%`, width: `${width}%`, backgroundColor: color, transformOrigin: 'left center' }, style]}
    />
  );
}

// Tabela dos próximos dias com a faixa de mínima e máxima
export function DaysTable({ days, todayDate }: { days: DailyPoint[]; todayDate: string }) {
  const palette = usePalette();
  if (days.length === 0) return null;
  const weekMin = Math.min(...days.map((d) => d.min));
  const weekMax = Math.max(...days.map((d) => d.max));
  const span = Math.max(1, weekMax - weekMin);

  return (
    <View>
      {days.map((d, i) => (
        <View key={d.date}>
          <View style={styles.dayRow} accessible accessibilityLabel={`${weekdayLabel(d.date, todayDate, true)}: mínima ${round(d.min)}, máxima ${round(d.max)}, chuva ${d.precipitationProbabilityMax}%`}>
            <Text style={[styles.dayName, { color: i === 0 ? palette.accent : palette.ink }]}>
              {weekdayLabel(d.date, todayDate).toUpperCase()}
            </Text>
            <Text style={[styles.dayRain, { color: d.precipitationProbabilityMax >= 50 ? palette.accent : palette.muted }]}>
              {d.precipitationProbabilityMax}%
            </Text>
            <Text style={[styles.dayMin, { color: palette.muted }]}>{round(d.min)}°</Text>
            <View style={[styles.track, { backgroundColor: palette.rule }]}>
              <HorizontalBar
                keyValue={days[0].date}
                left={((d.min - weekMin) / span) * 100}
                width={Math.max(6, ((d.max - d.min) / span) * 100)}
                color={heatColor(palette, d.max, weekMin, weekMax)}
                delay={200 + i * 70}
              />
            </View>
            <Text style={[styles.dayMax, { color: palette.ink }]}>{round(d.max)}°</Text>
          </View>
          <Rule delay={i * 50} />
        </View>
      ))}
    </View>
  );
}

// Máximas do mesmo dia em anos anteriores, com hoje em destaque
export function HistoryBars({ history, todayMax }: { history: HistoryDay[]; todayMax: number }) {
  const palette = usePalette();
  const values = [...history.map((h) => h.max), todayMax];
  const min = Math.min(...values) - 2;
  const max = Math.max(...values);
  const ratio = (v: number) => 0.2 + ((v - min) / Math.max(1, max - min)) * 0.8;
  const rows = [...history.map((h) => ({ label: String(h.year), value: h.max, today: false })), { label: 'HOJE', value: todayMax, today: true }];

  return (
    <View style={{ gap: 12 }}>
      {rows.map((r, i) => (
        <View key={r.label} style={styles.historyRow}>
          <Text style={[styles.historyLabel, { color: r.today ? palette.accent : palette.muted }]}>{r.label}</Text>
          <View style={[styles.historyTrack, { backgroundColor: palette.rule }]}>
            <HorizontalBar keyValue={r.label} left={0} width={ratio(r.value) * 100} color={r.today ? palette.accent : palette.barCool} delay={150 + i * 90} />
          </View>
          <Text style={[styles.historyValue, { color: r.today ? palette.accent : palette.ink }]}>{round(r.value)}°</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { height: 84, flexDirection: 'row', alignItems: 'flex-end', gap: 2 },
  marks: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 6 },
  mark: { fontFamily: fonts.mono, fontSize: 10 },
  dayRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 50 },
  dayName: { width: 48, fontFamily: fonts.monoMedium, fontSize: 12 },
  dayRain: { width: 36, fontFamily: fonts.mono, fontSize: 11, textAlign: 'right' },
  dayMin: { width: 30, fontFamily: fonts.number, fontSize: 18, textAlign: 'right' },
  track: { flex: 1, height: 8 },
  dayMax: { width: 34, fontFamily: fonts.numberHeavy, fontSize: 20 },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  historyLabel: { width: 44, fontFamily: fonts.monoMedium, fontSize: 12 },
  historyTrack: { flex: 1, height: 22 },
  historyValue: { width: 40, fontFamily: fonts.numberHeavy, fontSize: 20, textAlign: 'right' },
});
