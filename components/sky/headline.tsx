import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import { useLayoutScale } from '@/utils/layout';

import { Rise } from './rise';

// Manchete que entra palavra por palavra (45 ms entre elas, 820 ms cada, subida curta)
export function Headline({ text, delay = 240, color = colors.ink }: { text: string; delay?: number; color?: string }) {
  const { s } = useLayoutScale();
  const size = Math.round(27 * s);

  return (
    <View style={styles.row} accessible accessibilityRole="header" accessibilityLabel={text}>
      {text.split(' ').map((word, i) => (
        <Rise key={`${text}-${i}`} delay={delay + i * 45} duration={820} distance={size * 0.28}>
          <Text style={[styles.word, { color, fontSize: size, lineHeight: Math.round(size * 1.13), marginRight: size * 0.24 }]} maxFontSizeMultiplier={1.3}>
            {word}
          </Text>
        </Rise>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap' },
  word: { fontFamily: fonts.display500, letterSpacing: -0.5 },
});
