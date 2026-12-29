import { useIsFocused } from 'expo-router';
import React, { useEffect, useRef, useState, type ReactNode, type Ref } from 'react';
import { ActivityIndicator, PanResponder, Platform, RefreshControl, StyleSheet, Text, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { motion } from '@/constants/motion';
import { colors, fonts } from '@/constants/theme';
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

const IS_WEB = Platform.OS === 'web';
// Quanto puxar (px) para soltar e atualizar
const PULL_TRIGGER = 70;

// Moldura de toda tela: margens proporcionais, largura máxima de 560 px,
// espaço para a barra de abas, entrada pelo lado da aba escolhida e "puxar para atualizar"
export function SkyScreen({ children, refreshing, onRefresh, scrollRef, keyboardShouldPersistTaps }: Props) {
  const insets = useSafeAreaInsets();
  const { gutter } = useLayoutScale();
  const tabBar = useTabBarSpace();
  const focused = useIsFocused();
  const reduced = useReducedMotion();
  const opacity = useSharedValue(1);
  const x = useSharedValue(0);

  // Troca de aba em crossfade: a tela que sai some em 200 ms indo um pouco para o lado oposto,
  // a que entra chega de 16 px do lado da aba escolhida, com desaceleração longa.
  useEffect(() => {
    const d = getTabDirection();
    if (!focused) {
      opacity.set(withTiming(0, { duration: 200, easing: Easing.out(Easing.quad) }));
      x.set(reduced ? 0 : withTiming(-10 * d, { duration: 260, easing: motion.gentle }));
      return;
    }
    opacity.set(0);
    x.set(reduced ? 0 : 16 * d);
    opacity.set(withDelay(reduced ? 0 : 60, withTiming(1, { duration: reduced ? 200 : 420, easing: motion.gentle })));
    if (!reduced) x.set(withTiming(0, { duration: motion.screen, easing: motion.gentle }));
  }, [focused, reduced, opacity, x]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateX: x.value }],
  }));

  // Web: o React Native não tem "puxar para atualizar" no navegador, então o gesto é feito aqui
  // com PanResponder (funciona com mouse e toque). No celular fica o RefreshControl nativo.
  const scrollY = useRef(0);
  const pullRef = useRef(0);
  const [pull, setPull] = useState(0);
  const refreshRef = useRef({ refreshing, onRefresh });
  useEffect(() => {
    refreshRef.current = { refreshing, onRefresh };
  }, [refreshing, onRefresh]);
  // Os refs só são lidos dentro dos callbacks do gesto (eventos), nunca durante a renderização
  // eslint-disable-next-line react-hooks/refs
  const [responder] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, g) => scrollY.current <= 0 && g.dy > 8 && Math.abs(g.dx) < Math.abs(g.dy),
      onPanResponderMove: (_, g) => {
        const next = Math.max(0, Math.min(120, g.dy * 0.6));
        pullRef.current = next;
        setPull(next);
      },
      onPanResponderRelease: () => {
        const { refreshing: busy, onRefresh: run } = refreshRef.current;
        if (pullRef.current >= PULL_TRIGGER && !busy) run?.();
        pullRef.current = 0;
        setPull(0);
      },
      onPanResponderTerminate: () => {
        pullRef.current = 0;
        setPull(0);
      },
    }),
  );
  const webPull = IS_WEB && onRefresh ? responder.panHandlers : {};

  const showPill = IS_WEB && (pull > 4 || !!refreshing);
  const ready = pull >= PULL_TRIGGER;

  const scroll = (
    <ScrollView
      ref={scrollRef}
      style={styles.flex}
      keyboardShouldPersistTaps={keyboardShouldPersistTaps}
      showsVerticalScrollIndicator={false}
      scrollEventThrottle={16}
      onScroll={(e: NativeSyntheticEvent<NativeScrollEvent>) => {
        scrollY.current = e.nativeEvent.contentOffset.y;
      }}
      contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: gutter, paddingBottom: tabBar.total + 24, alignItems: 'center' }}
      refreshControl={
        onRefresh && !IS_WEB ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.ink} colors={[colors.blue]} /> : undefined
      }
    >
      <View style={[styles.content, { maxWidth: 560 - 2 * gutter, transform: [{ translateY: pull * 0.5 }] }]}>{children}</View>
    </ScrollView>
  );

  return (
    <Animated.View style={[styles.flex, style]} pointerEvents={focused ? 'auto' : 'none'}>
      <View style={styles.flex} {...webPull}>
        {scroll}
      </View>
      {showPill ? (
        <View pointerEvents="none" style={[styles.pillWrap, { top: insets.top + 8 + Math.min(pull, 90) * 0.4 }]}>
          <View style={styles.pill}>
            {refreshing ? <ActivityIndicator size="small" color={colors.blue} /> : null}
            <Text style={styles.pillText}>{refreshing ? 'ATUALIZANDO' : ready ? 'SOLTE PARA ATUALIZAR' : 'PUXE PARA ATUALIZAR'}</Text>
          </View>
        </View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: 'transparent' },
  content: { width: '100%', gap: 14 },
  pillWrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.95)',
  },
  pillText: { fontFamily: fonts.bodyHeavy, fontSize: 11, letterSpacing: 1.3, color: colors.ink },
});
