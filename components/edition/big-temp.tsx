import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';

import { fonts, heatFont } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';

type Props = { value: number; size?: number };

// Temperatura gigante: o número sobe de baixo para cima, como numa prensa.
// A espessura da fonte acompanha o calor (mais quente = mais pesada).
export function BigTemp({ value, size = 236 }: Props) {
  const palette = usePalette();
  const reduceMotion = useReducedMotion();
  const height = Math.round(size * 0.8);
  const offset = useSharedValue(reduceMotion ? 0 : height);

  useEffect(() => {
    if (reduceMotion) return;
    offset.set(height);
    offset.set(withDelay(120, withSpring(0, { damping: 16, stiffness: 120 })));
  }, [value, height, offset, reduceMotion]);

  const style = useAnimatedStyle(() => ({ transform: [{ translateY: offset.value }] }));

  return (
    <View style={styles.row} accessible accessibilityLabel={`${value} graus`}>
      <View style={{ height, overflow: 'hidden' }}>
        <Animated.View style={style}>
          <Text
            style={[
              styles.number,
              { color: palette.ink, fontSize: size, lineHeight: size, marginTop: -size * 0.1, fontFamily: heatFont(value) },
            ]}
          >
            {value}
          </Text>
        </Animated.View>
      </View>
      <Text style={[styles.degree, { color: palette.accent, fontSize: size * 0.28 }]}>°</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  number: { letterSpacing: -4, includeFontPadding: false },
  degree: { fontFamily: fonts.numberBlack, marginLeft: 2 },
});
