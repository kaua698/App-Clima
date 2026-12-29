import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';

import { motion } from '@/constants/motion';
import { colors, fonts } from '@/constants/theme';
import type { TimelineEvent } from '@/utils/edition';
import { round } from '@/utils/format';

import { Glass } from './glass';
import { Rise } from './rise';
import { SectionTitle } from './ui';

function Dot({ accent }: { accent?: boolean }) {
  const reduced = useReducedMotion();
  const ping = useSharedValue(0);
  useEffect(() => {
    // Eventos de destaque emitem dois pulsos
    if (accent && !reduced) ping.set(withDelay(900, withRepeat(withTiming(1, { duration: 2000, easing: motion.gentle }), 2, false)));
  }, [accent, reduced, ping]);
  const ring = useAnimatedStyle(() => ({ opacity: ping.value > 0 && ping.value < 1 ? 0.5 * (1 - ping.value) : 0, transform: [{ scale: 1 + ping.value * 0.9 }] }));
  return (
    <View style={styles.dotBox}>
      {accent ? <Animated.View style={[styles.ring, ring]} /> : null}
      <View style={[styles.dot, accent && styles.dotAccent]} />
    </View>
  );
}

// "O que muda": linha do tempo que se desenha de cima para baixo
export function Timeline({ events }: { events: TimelineEvent[] }) {
  const reduced = useReducedMotion();
  const line = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (!reduced) line.set(withDelay(200, withTiming(1, { duration: 1500, easing: motion.gentle })));
  }, [reduced, line]);
  const lineStyle = useAnimatedStyle(() => ({ transform: [{ scaleY: line.value }] }));

  return (
    <Glass level={3} style={styles.card}>
      <SectionTitle title="O que muda" right={`${events.length} momentos`} />
      <View>
        <Animated.View style={[styles.line, lineStyle]} />
        {events.map((e, i) => (
          <Rise key={e.time} delay={260 + i * 70}>
            <View style={styles.item} accessible accessibilityLabel={`${e.label}: ${e.title}. ${e.detail}${e.temperature != null ? `. ${round(e.temperature)} graus` : ''}`}>
              <Dot accent={e.accent} />
              <Text style={styles.when}>{e.label}</Text>
              <View style={styles.body}>
                <Text style={styles.title}>{e.title}</Text>
                <Text style={styles.detail}>{e.detail}</Text>
              </View>
              <Text style={styles.temp}>{e.temperature != null ? `${round(e.temperature)}°` : '—'}</Text>
            </View>
          </Rise>
        ))}
      </View>
    </Glass>
  );
}

const styles = StyleSheet.create({
  card: { paddingHorizontal: 18, paddingBottom: 8 },
  line: { position: 'absolute', left: 7, top: 20, bottom: 24, width: 2, borderRadius: 2, backgroundColor: 'rgba(26,95,204,0.35)', transformOrigin: 'top' },
  item: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 11 },
  dotBox: { width: 16, height: 16, marginTop: 1, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: 16, height: 16, borderRadius: 8, backgroundColor: colors.blue },
  dot: { width: 16, height: 16, borderRadius: 8, backgroundColor: colors.white, borderWidth: 2, borderColor: 'rgba(26,95,204,0.45)' },
  dotAccent: { backgroundColor: colors.blue, borderColor: colors.blue },
  when: { width: 76, paddingTop: 2, fontFamily: fonts.bodyHeavy, fontSize: 11, letterSpacing: 1, color: colors.label },
  body: { flex: 1, gap: 2 },
  title: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.ink },
  detail: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.ink2 },
  temp: { fontFamily: fonts.display500, fontSize: 18, color: colors.ink },
});
