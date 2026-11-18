import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import { useLayoutScale } from '@/utils/layout';

import { Glass } from './glass';
import { Rise } from './rise';
import { Kicker, PillButton, type } from './ui';

type Action = { label: string; onPress: () => void };

// Aviso em card de vidro (sem localização, erro de rede, arquivo fechado…)
export function Notice({ kicker, title, message, primary, secondary }: { kicker: string; title: string; message: string; primary?: Action; secondary?: Action }) {
  const { s } = useLayoutScale();
  return (
    <Rise delay={120}>
      <Glass level={1} sheen style={styles.card}>
        <Kicker color={colors.blue}>{kicker}</Kicker>
        <Text style={[styles.title, { fontSize: Math.round(27 * s), lineHeight: Math.round(31 * s) }]} maxFontSizeMultiplier={1.2}>
          {title}
        </Text>
        <Text style={type.body}>{message}</Text>
        <View style={styles.actions}>
          {primary ? <PillButton label={primary.label} onPress={primary.onPress} /> : null}
          {secondary ? <PillButton label={secondary.label} onPress={secondary.onPress} variant="ghost" /> : null}
        </View>
      </Glass>
    </Rise>
  );
}

const styles = StyleSheet.create({
  card: { padding: 22, gap: 12, marginTop: 24 },
  title: { fontFamily: fonts.display500, color: colors.ink, letterSpacing: -0.5 },
  actions: { gap: 10, marginTop: 6 },
});
