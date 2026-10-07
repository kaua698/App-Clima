import React from 'react';
import { StyleSheet, View, type StyleProp, type TextStyle } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { fonts } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';

type Props = { text: string; delay?: number; style?: StyleProp<TextStyle> };

// Manchete que entra palavra por palavra
export function Headline({ text, delay = 0, style }: Props) {
  const palette = usePalette();
  const words = text.split(' ');

  return (
    <View style={styles.wrap} accessible accessibilityRole="header" accessibilityLabel={text}>
      {words.map((word, i) => (
        <Animated.Text
          key={`${word}-${i}`}
          entering={FadeInDown.delay(delay + i * 55).duration(380)}
          style={[styles.word, { color: palette.ink }, style]}
        >
          {word}
        </Animated.Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  word: { fontFamily: fonts.numberHeavy, fontSize: 38, lineHeight: 39, letterSpacing: -0.2, marginRight: 9 },
});
