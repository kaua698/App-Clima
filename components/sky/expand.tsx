import React, { useEffect, useState, type ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { motion } from '@/constants/motion';

// Abre e fecha conteúdo animando a altura medida (520 ms, curva gentle)
export function Expand({ open, children }: { open: boolean; children: ReactNode }) {
  const reduced = useReducedMotion();
  const [height, setHeight] = useState(0);
  const progress = useSharedValue(open ? 1 : 0);

  useEffect(() => {
    progress.set(withTiming(open ? 1 : 0, { duration: reduced ? 0 : 520, easing: motion.gentle }));
  }, [open, reduced, progress]);

  const box = useAnimatedStyle(() => ({ height: height * progress.value }));
  const inner = useAnimatedStyle(() => ({ opacity: progress.value, transform: [{ translateY: -6 * (1 - progress.value) }] }));

  return (
    <Animated.View style={[styles.box, box]} {...(Platform.OS === 'web' ? {} : { accessibilityElementsHidden: !open, importantForAccessibility: open ? ('auto' as const) : ('no-hide-descendants' as const) })}>
      <Animated.View style={[styles.inner, inner]} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
        <View>{children}</View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  box: { overflow: 'hidden' },
  inner: { position: 'absolute', left: 0, right: 0, top: 0 },
});
