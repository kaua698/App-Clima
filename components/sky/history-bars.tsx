import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { motion } from '@/constants/motion';

import { colors, fonts } from '@/constants/theme';
import type { HistoryDay } from '@/types/weather';
import { round } from '@/utils/format';

import { Glass } from './glass';

const fmt = (n: number) => n.toFixed(1).replace('.', ',');

function Bar({ height, today, delay }: { height: number; today: boolean; delay: number }) {
  const reduced = useReducedMotion();
  const grow = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (!reduced) grow.set(withDelay(delay, withTiming(1, { duration: 1000, easing: motion.gentle })));
  }, [delay, reduced, grow]);
  const style = useAnimatedStyle(() => ({ transform: [{ scaleY: grow.value }] }));
  return (
    <Animated.View style={[styles.bar, today ? styles.barToday : styles.barYear, { height }, style]}>
      {today ? <LinearGradient colors={['#5AA2F5', colors.blue]} style={StyleSheet.absoluteFill} /> : null}
    </Animated.View>
  );
}

// Máximas do mesmo dia nos últimos anos + HOJE, com a linha da média
export function HistoryBars({ history, todayMax, s }: { history: HistoryDay[]; todayMax: number; s: number }) {
  const zone = Math.round(130 * s);
  const values = [...history.map((d) => d.max), todayMax];
  const lo = Math.min(...values) - 4;
  const hi = Math.max(...values) + 1;
  const pct = (v: number) => (v - lo) / Math.max(1, hi - lo);
  const average = history.reduce((sum, d) => sum + d.max, 0) / Math.max(1, history.length);
  const cols = [
    ...history.map((d, i) => ({ key: String(d.year), label: String(d.year), value: `${fmt(d.max)}°`, v: d.max, today: false, delay: 200 + i * 80 })),
    { key: 'hoje', label: 'HOJE', value: `${round(todayMax)}°`, v: todayMax, today: true, delay: 640 },
  ];

  return (
    <Glass level={1} sheen style={styles.card} accessible accessibilityLabel={`Máximas deste dia: ${cols.map((c) => `${c.label} ${c.value}`).join(', ')}. Média ${fmt(average)} graus.`}>
      <View style={[styles.bars, { height: zone + 26 }]}>
        <View pointerEvents="none" style={[styles.avg, { bottom: pct(average) * zone }]}>
          <Text style={styles.avgText}>MÉDIA {fmt(average)}°</Text>
        </View>
        {cols.map((c) => (
          <View key={c.key} style={styles.col}>
            <Text style={styles.value} maxFontSizeMultiplier={1.15} numberOfLines={1} adjustsFontSizeToFit>
              {c.value}
            </Text>
            <Bar height={Math.max(8, pct(c.v) * zone)} today={c.today} delay={c.delay} />
          </View>
        ))}
      </View>
      <View style={styles.years}>
        {cols.map((c) => (
          <Text key={c.key} style={[styles.year, c.today && { color: colors.blue }]} maxFontSizeMultiplier={1.15} numberOfLines={1} adjustsFontSizeToFit>
            {c.label}
          </Text>
        ))}
      </View>
    </Glass>
  );
}

const styles = StyleSheet.create({
  card: { paddingTop: 30, paddingHorizontal: 16, paddingBottom: 16 },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  col: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 6 },
  value: { fontFamily: fonts.display500, fontSize: 14, color: colors.ink },
  bar: { width: '100%', borderTopLeftRadius: 14, borderTopRightRadius: 14, borderBottomLeftRadius: 6, borderBottomRightRadius: 6, overflow: 'hidden', transformOrigin: 'bottom', borderWidth: 1 },
  barYear: { backgroundColor: 'rgba(255,255,255,0.85)', borderColor: 'rgba(255,255,255,0.95)' },
  barToday: { borderColor: 'rgba(255,255,255,0.6)' },
  avg: { position: 'absolute', left: -4, right: -4, borderTopWidth: 1.5, borderStyle: 'dashed', borderTopColor: 'rgba(12,35,64,0.4)', zIndex: 2 },
  avgText: { position: 'absolute', right: 0, top: -20, fontFamily: fonts.bodyHeavy, fontSize: 10, letterSpacing: 1, color: colors.ink, backgroundColor: 'rgba(255,255,255,0.85)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' },
  years: { flexDirection: 'row', gap: 10, marginTop: 8 },
  year: { flex: 1, textAlign: 'center', fontFamily: fonts.bodyHeavy, fontSize: 10.5, letterSpacing: 1, color: colors.label },
});
