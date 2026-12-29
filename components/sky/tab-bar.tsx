import type { BottomTabBarProps } from 'expo-router/js-tabs';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { motion } from '@/constants/motion';
import { colors, fonts } from '@/constants/theme';
import { selectionFeedback } from '@/utils/haptics';
import { useLayoutScale } from '@/utils/layout';

import { Glass } from './glass';
import { useTabBarSpace } from './sky-screen';
import { setTabDirection } from './tab-direction';
import { Tap } from './tap';

function TabIcon({ name, color }: { name: string; color: string }) {
  const p = { stroke: color, strokeWidth: 1.9, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      {name === 'index' ? (
        <>
          <Path d="M4 5h12v14H6a2 2 0 0 1-2-2V5z" {...p} />
          <Path d="M16 9h4v8a2 2 0 0 1-4 0" {...p} />
          <Path d="M7.5 9h5M7.5 12.5h5M7.5 16h3" {...p} />
        </>
      ) : null}
      {name === 'previsao' ? (
        <>
          <Path d="M3 16c2.5 0 3.5-7 6-7s3 5 5.5 5S18 6 21 6" {...p} />
          <Path d="M3 20h18" {...p} />
        </>
      ) : null}
      {name === 'arquivo' ? (
        <>
          <Rect x={3.5} y={4.5} width={17} height={4.5} rx={1.2} {...p} />
          <Path d="M5 9v9.5a1.5 1.5 0 0 0 1.5 1.5h11a1.5 1.5 0 0 0 1.5-1.5V9" {...p} />
          <Path d="M10 13h4" {...p} />
        </>
      ) : null}
      {name === 'cidades' ? (
        <>
          <Path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" {...p} />
          <Circle cx={12} cy={10} r={2.4} {...p} />
        </>
      ) : null}
    </Svg>
  );
}

function TabItem({ name, label, focused, onPress }: { name: string; label: string; focused: boolean; onPress: () => void }) {
  const lift = useSharedValue(focused ? 1 : 0);
  useEffect(() => {
    lift.set(withSpring(focused ? 1 : 0, motion.springSoft));
  }, [focused, lift]);
  const icon = useAnimatedStyle(() => ({ transform: [{ translateY: -lift.value }, { scale: 1 + 0.1 * lift.value }] }));
  const color = focused ? colors.blue : colors.label;

  return (
    <Tap onPress={onPress} accessibilityRole="tab" accessibilityState={{ selected: focused }} accessibilityLabel={label} style={styles.item}>
      <Animated.View style={icon}>
        <TabIcon name={name} color={color} />
      </Animated.View>
      <Text style={[styles.label, { color }]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
        {label}
      </Text>
    </Tap>
  );
}

// Pílula de vidro flutuante com um indicador branco que desliza com mola até a aba ativa
export function TabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const { gutter } = useLayoutScale();
  const space = useTabBarSpace();
  const [slot, setSlot] = useState(0);
  const x = useSharedValue(0);

  useEffect(() => {
    x.set(withSpring(state.index * slot, motion.springSoft));
  }, [state.index, slot, x]);

  const indicator = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { left: gutter, right: gutter, bottom: space.bottom }]}>
      <Glass level={1} style={[styles.bar, { height: space.height }]}>
        <View style={styles.row} onLayout={(e) => setSlot(e.nativeEvent.layout.width / state.routes.length)}>
          {slot > 0 ? <Animated.View pointerEvents="none" style={[styles.indicator, { width: slot }, indicator]} /> : null}
          {state.routes.map((route, index) => {
            const focused = state.index === index;
            const options = descriptors[route.key].options;
            const label = typeof options.title === 'string' ? options.title : route.name;
            return (
              <TabItem
                key={route.key}
                name={route.name}
                label={label}
                focused={focused}
                onPress={() => {
                  const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                  if (!focused && !event.defaultPrevented) {
                    setTabDirection(index > state.index ? 1 : -1);
                    selectionFeedback();
                    navigation.navigate(route.name, route.params);
                  }
                }}
              />
            );
          })}
        </View>
      </Glass>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', alignItems: 'center' },
  bar: { width: '100%', maxWidth: 528, borderRadius: 999, padding: 4 },
  row: { flex: 1, flexDirection: 'row' },
  indicator: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: 999,
    backgroundColor: colors.white,
    shadowColor: colors.ink,
    shadowOpacity: 0.2,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2, borderRadius: 999 },
  label: { fontFamily: fonts.bodyHeavy, fontSize: 11, letterSpacing: 0.2 },
});
