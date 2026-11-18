import { useIsFocused } from 'expo-router';
import React, { useEffect, type ReactNode, type Ref } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { motion } from '@/constants/motion';
import { colors } from '@/constants/theme';
import { useLayoutScale } from '@/utils/layout';

import { getTabDirection } from './tab-direction';

// Altura total ocupada pela barra de abas flutuante (barra + distância do fundo)
export function useTabBarSpace() {
  const insets = useSafeAreaInsets();
  const { s } = useLayoutScale();
  const height = Math.round(66 * s);
  const bottom = Math.max(insets.bottom, 12) + 8;
  return { height, bottom, total: height + bottom };
}

type Props = {
  children: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  scrollRef?: Ref<ScrollView>;
  keyboardShouldPersistTaps?: 'always' | 'handled' | 'never';
};

// Moldura de toda tela: margens proporcionais, largura máxima de 560 px,
// espaço para a barra de abas e entrada pelo lado da aba escolhida
export function SkyScreen({ children, refreshing, onRefresh, scrollRef, keyboardShouldPersistTaps }: Props) {
  const insets = useSafeAreaInsets();
  const { gutter } = useLayoutScale();
  const tabBar = useTabBarSpace();
  const focused = useIsFocused();
  const reduced = useReducedMotion();
  const enter = useSharedValue(1);
  const dir = useSharedValue(1);

  useEffect(() => {
    if (!focused) return;
    dir.set(getTabDirection());
    enter.set(0);
    enter.set(withTiming(1, { duration: reduced ? 200 : motion.screen, easing: motion.settle }));
  }, [focused, reduced, dir, enter]);

  const style = useAnimatedStyle(() => ({
    opacity: enter.value,
    transform: [{ translateX: reduced ? 0 : 28 * dir.value * (1 - enter.value) }],
  }));

  return (
    <Animated.View style={[styles.flex, style]}>
      <ScrollView
        ref={scrollRef}
        style={styles.flex}
        keyboardShouldPersistTaps={keyboardShouldPersistTaps}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: gutter, paddingBottom: tabBar.total + 24, alignItems: 'center' }}
        refreshControl={
          onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.ink} colors={[colors.blue]} /> : undefined
        }
      >
        <View style={[styles.content, { maxWidth: 560 - 2 * gutter }]}>{children}</View>
      </ScrollView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: 'transparent' },
  content: { width: '100%', gap: 14 },
});
