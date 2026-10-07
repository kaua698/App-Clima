import React, { useEffect } from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { usePalette } from '@/hooks/use-palette';

type Props = {
  thick?: boolean;
  delay?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
};

// Fio de separação que se desenha da esquerda para a direita
export function Rule({ thick = false, delay = 0, color, style }: Props) {
  const palette = usePalette();
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    if (reduceMotion) return;
    progress.set(withDelay(delay, withTiming(1, { duration: 650, easing: Easing.out(Easing.cubic) })));
  }, [delay, progress, reduceMotion]);

  const animated = useAnimatedStyle(() => ({ transform: [{ scaleX: progress.value }] }));

  return (
    <Animated.View
      style={[
        { height: thick ? 2 : 1, backgroundColor: color ?? (thick ? palette.ink : palette.rule), transformOrigin: 'left center' },
        animated,
        style,
      ]}
    />
  );
}

// Fio vertical entre colunas
export function VRule() {
  const palette = usePalette();
  return <Animated.View style={{ width: 1, alignSelf: 'stretch', backgroundColor: palette.rule }} />;
}
