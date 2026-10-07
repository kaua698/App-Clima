import type { BottomTabBarProps } from 'expo-router/js-tabs';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { fonts } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { selectionFeedback } from '@/utils/haptics';

type Slot = { x: number; width: number };

// Abas como as seções de um jornal: texto em mono e um traço que desliza até a aba ativa
export function TabBar({ state, descriptors, navigation, insets }: BottomTabBarProps) {
  const palette = usePalette();
  const [slots, setSlots] = useState<Record<number, Slot>>({});
  const left = useSharedValue(0);
  const width = useSharedValue(0);

  const active = slots[state.index];
  useEffect(() => {
    if (!active) return;
    left.set(withSpring(active.x, { damping: 18, stiffness: 180 }));
    width.set(withSpring(active.width, { damping: 18, stiffness: 180 }));
  }, [active, left, width]);

  const underline = useAnimatedStyle(() => ({ transform: [{ translateX: left.value }], width: width.value }));

  return (
    <View style={[styles.wrap, { backgroundColor: palette.paper, paddingBottom: Math.max(insets.bottom, 10) }]}>
      <View style={[styles.topRule, { backgroundColor: palette.ink }]} />
      <View style={styles.row}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const options = descriptors[route.key].options;
          const label = (typeof options.title === 'string' ? options.title : route.name).toUpperCase();

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={options.title ?? route.name}
              onLayout={(e) => {
                const { x, width: w } = e.nativeEvent.layout;
                setSlots((prev) => (prev[index]?.x === x && prev[index]?.width === w ? prev : { ...prev, [index]: { x, width: w } }));
              }}
              onPress={() => {
                const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!focused && !event.defaultPrevented) {
                  selectionFeedback();
                  navigation.navigate(route.name, route.params);
                }
              }}
              style={styles.item}
            >
              <Text style={[styles.label, { color: focused ? palette.accent : palette.ink, fontFamily: focused ? fonts.monoMedium : fonts.mono }]}>
                {label}
              </Text>
            </Pressable>
          );
        })}
        <Animated.View pointerEvents="none" style={[styles.underline, { backgroundColor: palette.accent }, underline]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 20 },
  topRule: { height: 2 },
  row: { flexDirection: 'row', justifyContent: 'space-between', position: 'relative' },
  item: { paddingVertical: 14, paddingHorizontal: 2, minHeight: 48, justifyContent: 'center' },
  label: { fontSize: 12, letterSpacing: 0.8 },
  underline: { position: 'absolute', left: 0, bottom: 8, height: 2 },
});
