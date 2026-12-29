import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { Platform, StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { motion } from '@/constants/motion';
import { colors, glassSpec, glassStyle, type GlassLevel } from '@/constants/theme';

import { canBlur } from './blur-support';
import { useSky } from './sky-context';

const BLUR_OK = canBlur(Platform.OS, Platform.Version);

// Liga o vidro sem desfoque (ex.: durante a captura do "Compartilhar a capa")
export const GlassFallbackContext = createContext(false);

type GlassProps = ViewProps & { level: GlassLevel; sheen?: boolean; style?: StyleProp<ViewStyle> };

// Card de vidro: blur do céu + véu branco do nível + borda clara + brilho no topo
export function Glass({ level, sheen, style, children, ...rest }: GlassProps) {
  const { blurTarget, scene } = useSky();
  const fallback = useContext(GlassFallbackContext);
  const blur = BLUR_OK && !fallback;
  const g = glassStyle(level, blur, scene.topInkLight);
  const radius = g.radius;

  return (
    <View style={[{ borderRadius: radius }, level !== 4 && styles.shadow, style]} {...rest}>
      {/* zIndex -1: na web o véu cobriria filhos sem posição, como Svg e TextInput */}
      <View style={[StyleSheet.absoluteFill, { zIndex: -1, borderRadius: radius, overflow: 'hidden' }]} pointerEvents="none">
        {blur ? (
          <BlurView
            tint="light"
            intensity={glassSpec[level].intensity}
            blurMethod="dimezisBlurViewSdk31Plus"
            blurTarget={blurTarget}
            style={StyleSheet.absoluteFill}
          />
        ) : null}
        <LinearGradient colors={g.overlay} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        {level === 1 ? <View style={styles.topLight} /> : null}
        {sheen ? <Sheen /> : null}
        <View style={[StyleSheet.absoluteFill, { borderRadius: radius, borderWidth: 1, borderColor: g.border }]} />
      </View>
      {children}
    </View>
  );
}

// Reflexo que atravessa o card uma vez, quando ele aparece
function Sheen() {
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const x = useSharedValue(0);
  useEffect(() => {
    if (!width || reduced) return;
    x.set(0);
    x.set(withDelay(350, withTiming(1, { duration: 1900, easing: motion.gentle })));
  }, [width, reduced, x]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: -1.3 * width + x.value * 2.6 * width }] }));
  if (reduced) return null;
  return (
    <View style={StyleSheet.absoluteFill} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
      <Animated.View style={[StyleSheet.absoluteFill, style]}>
        <LinearGradient
          colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.42)', 'rgba(255,255,255,0)']}
          locations={[0.32, 0.46, 0.6]}
          start={{ x: 0, y: 0.2 }}
          end={{ x: 1, y: 0.8 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: Platform.select({
    ios: { shadowColor: colors.ink, shadowOpacity: 0.18, shadowRadius: 24, shadowOffset: { width: 0, height: 12 } },
    default: {},
  }) as ViewStyle,
  topLight: { position: 'absolute', left: 0, right: 0, top: 0, height: 1, backgroundColor: 'rgba(255,255,255,0.95)' },
});
