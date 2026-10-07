import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, FadeInDown, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { fonts } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';

import { EditionButton } from './blocks';

type Action = { label: string; onPress: () => void };

// Aviso em formato de "nota da redação" (sem localização, erro de rede…)
export function Notice({ kicker, title, message, primary, secondary }: {
  kicker: string;
  title: string;
  message: string;
  primary?: Action;
  secondary?: Action;
}) {
  const palette = usePalette();

  return (
    <Animated.View entering={FadeInDown.duration(400)} style={styles.wrap}>
      <Text style={[styles.kicker, { color: palette.accent }]}>{kicker}</Text>
      <Text style={[styles.title, { color: palette.ink }]}>{title}</Text>
      <Text style={[styles.message, { color: palette.inkSoft }]}>{message}</Text>
      <View style={styles.actions}>
        {primary ? <EditionButton label={primary.label} onPress={primary.onPress} /> : null}
        {secondary ? <EditionButton label={secondary.label} variant="outline" onPress={secondary.onPress} /> : null}
      </View>
    </Animated.View>
  );
}

// Carregando: "a edição está sendo impressa", com uma barra que corre
export function Printing() {
  const palette = usePalette();
  const run = useSharedValue(0);

  useEffect(() => {
    run.set(withRepeat(withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.quad) }), -1, true));
  }, [run]);

  const bar = useAnimatedStyle(() => ({ transform: [{ scaleX: 0.15 + run.value * 0.85 }] }));

  return (
    <View style={styles.wrap} accessibilityLabel="Carregando a previsão">
      <Text style={[styles.kicker, { color: palette.muted }]}>UM MOMENTO</Text>
      <Text style={[styles.title, { color: palette.ink }]}>A edição de agora está sendo impressa</Text>
      <View style={[styles.track, { backgroundColor: palette.rule }]}>
        <Animated.View style={[styles.bar, { backgroundColor: palette.accent }, bar]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingVertical: 36, gap: 12 },
  kicker: { fontFamily: fonts.monoMedium, fontSize: 12, letterSpacing: 1 },
  title: { fontFamily: fonts.numberHeavy, fontSize: 38, lineHeight: 40 },
  message: { fontFamily: fonts.body, fontSize: 15, lineHeight: 23 },
  actions: { gap: 10, marginTop: 12 },
  track: { height: 3, marginTop: 12 },
  bar: { height: 3, width: '100%', transformOrigin: 'left center' },
});
