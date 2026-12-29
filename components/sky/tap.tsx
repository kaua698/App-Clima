import React from 'react';
import { Pressable, type GestureResponderEvent, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { motion } from '@/constants/motion';
import { selectionFeedback, tapFeedback } from '@/utils/haptics';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type TapProps = Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle>; haptic?: 'tap' | 'selection' };

// Toque com resposta imediata: afunda para 97,5% e volta devagar, com vibração leve
export function Tap({ style, haptic, onPress, onPressIn, onPressOut, children, ...rest }: TapProps) {
  const scale = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <AnimatedPressable
      accessibilityRole="button"
      {...rest}
      onPressIn={(e) => {
        scale.set(withTiming(0.975, { duration: 200, easing: motion.gentle }));
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scale.set(withTiming(1, { duration: 320, easing: motion.gentle }));
        onPressOut?.(e);
      }}
      onPress={(e: GestureResponderEvent) => {
        if (haptic === 'tap') tapFeedback();
        if (haptic === 'selection') selectionFeedback();
        onPress?.(e);
      }}
      style={[style, anim]}
    >
      {children}
    </AnimatedPressable>
  );
}
