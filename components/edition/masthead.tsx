import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { fonts } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';

import { Rule } from './rule';

type Props = {
  title: string;
  right?: string;
  left?: string;
  date?: string;
};

// Cabeçalho de jornal: título condensado, fio grosso e a linha de cidade e data
export function Masthead({ title, right, left, date }: Props) {
  const palette = usePalette();

  return (
    <View>
      <View style={styles.top}>
        <Text style={[styles.title, { color: palette.ink }]} accessibilityRole="header">
          {title}
        </Text>
        {right ? <Text style={[styles.mono, { color: palette.muted }]}>{right}</Text> : null}
      </View>
      <Rule thick />
      {left || date ? (
        <>
          <View style={styles.sub}>
            <Text style={[styles.mono, styles.flex, { color: palette.muted }]} numberOfLines={1}>
              {left}
            </Text>
            <Text style={[styles.mono, { color: palette.muted }]}>{date}</Text>
          </View>
          <Rule delay={120} />
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingBottom: 6 },
  title: { fontFamily: fonts.numberBlack, fontSize: 30, letterSpacing: 0.4, textTransform: 'uppercase' },
  sub: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 8 },
  mono: { fontFamily: fonts.mono, fontSize: 11, letterSpacing: 0.4 },
  flex: { flex: 1 },
});
