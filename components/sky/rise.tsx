import React, { useEffect, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { motion } from '@/constants/motion';

// Entrada em cascata: sobe `distance` px e aparece (curva gentle, 760 ms).
// Feito com shared values (não `entering`) para não mexer no layout na web.
export function Rise({
  delay = 0,
  distance = 12,
  duration = 760,
  style,
  children,
}: {
  delay?: number;
  distance?: number;
  duration?: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  const t = useSharedValue(0);

  useEffect(() => {
    t.set(reduced ? withTiming(1, { duration: 200 }) : withDelay(delay, withTiming(1, { duration, easing: motion.gentle })));
  }, [delay, duration, reduced, t]);

  const anim = useAnimatedStyle(() => ({
    opacity: t.value,
    transform: reduced ? [] : [{ translateY: distance * (1 - t.value) }],
  }));

  return <Animated.View style={[style, anim]}>{children}</Animated.View>;
}
