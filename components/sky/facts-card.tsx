import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { motion } from '@/constants/motion';
import { colors, fonts } from '@/constants/theme';

import { Expand } from './expand';
import { Glass } from './glass';
import { Tap } from './tap';
import { SectionTitle } from './ui';

export type Fact = { label: string; value: string; note?: string; accent?: boolean };

export function Chevron({ open, color = colors.blue, size = 16 }: { open: boolean; color?: string; size?: number }) {
  const turn = useSharedValue(open ? 1 : 0);
  useEffect(() => {
    turn.set(withSpring(open ? 1 : 0, motion.springSoft));
  }, [open, turn]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value * 180}deg` }] }));
  return (
    <Animated.View style={style}>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path d="M6 9l6 6 6-6" stroke={color} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </Svg>
    </Animated.View>
  );
}

function FactRow({ fact }: { fact: Fact }) {
  return (
    <View style={styles.row} accessible accessibilityLabel={`${fact.label}: ${fact.value}${fact.note ? `, ${fact.note.toLowerCase()}` : ''}`}>
      <Text style={styles.label}>{fact.label}</Text>
      <View style={styles.right}>
        <Text style={styles.value}>{fact.value}</Text>
        {fact.note ? <Text style={[styles.note, fact.accent && { color: colors.blue }]}>{fact.note}</Text> : null}
      </View>
    </View>
  );
}

// "Hoje em números": quatro fatos à vista e o resto em "Ver tudo"
export function FactsCard({ main, more }: { main: Fact[]; more: Fact[] }) {
  const [open, setOpen] = useState(false);
  return (
    <Glass level={3} style={styles.card}>
      <View style={styles.head}>
        <SectionTitle title="Hoje em números" style={styles.title} />
        <Tap onPress={() => setOpen((o) => !o)} haptic="selection" accessibilityState={{ expanded: open }} style={styles.toggle}>
          <Text style={styles.toggleText}>{open ? 'Recolher' : 'Ver tudo'}</Text>
          <Chevron open={open} />
        </Tap>
      </View>
      {main.map((f) => (
        <FactRow key={f.label} fact={f} />
      ))}
      <Expand open={open}>
        {more.map((f) => (
          <FactRow key={f.label} fact={f} />
        ))}
      </Expand>
    </Glass>
  );
}

const styles = StyleSheet.create({
  card: { paddingHorizontal: 18, paddingBottom: 6 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { flex: 1 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, paddingTop: 8, paddingLeft: 8 },
  toggleText: { fontFamily: fonts.bodyHeavy, fontSize: 13, color: colors.blue },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingVertical: 12, borderTopWidth: 1, borderTopColor: 'rgba(12,35,64,0.08)' },
  label: { fontFamily: fonts.body, fontSize: 15, color: colors.ink2, flexShrink: 1 },
  right: { alignItems: 'flex-end', gap: 2, flexShrink: 1 },
  value: { fontFamily: fonts.display500, fontSize: 17, color: colors.ink, textAlign: 'right' },
  note: { fontFamily: fonts.bodyHeavy, fontSize: 10.5, letterSpacing: 1.2, color: colors.label, textAlign: 'right' },
});
