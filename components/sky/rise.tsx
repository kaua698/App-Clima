import React, { type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { FadeIn, FadeInDown, useReducedMotion } from 'react-native-reanimated';

import { motion } from '@/constants/motion';

// Entrada em cascata dos cards: sobe 18 px e aparece (Assentar, 620 ms)
export function Rise({ delay = 0, style, children }: { delay?: number; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const reduced = useReducedMotion();
  const entering = reduced
    ? FadeIn.duration(200)
    : FadeInDown.delay(delay).duration(620).easing(motion.settle).withInitialValues({ opacity: 0, transform: [{ translateY: 18 }] });

  return (
    <Animated.View entering={entering} style={style}>
      {children}
    </Animated.View>
  );
}
