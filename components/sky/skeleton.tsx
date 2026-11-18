import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import { StyleSheet, View, type DimensionValue } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

// Bloco de carregamento com um brilho que varre (parado com movimento reduzido)
export function Skeleton({ width, height, radius = 12 }: { width: DimensionValue; height: number; radius?: number }) {
  const reduced = useReducedMotion();
  const [w, setW] = useState(0);
  const x = useSharedValue(0);
  useEffect(() => {
    if (!w || reduced) return;
    x.set(withRepeat(withTiming(1, { duration: 1300, easing: Easing.linear }), -1, false));
  }, [w, reduced, x]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: -w + x.value * 2 * w }] }));

  return (
    <View style={[styles.base, { width, height, borderRadius: radius }]} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {reduced ? null : (
        <Animated.View style={[StyleSheet.absoluteFill, style]}>
          <LinearGradient
            colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.75)', 'rgba(255,255,255,0)']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  base: { backgroundColor: 'rgba(255,255,255,0.4)', overflow: 'hidden' },
});
