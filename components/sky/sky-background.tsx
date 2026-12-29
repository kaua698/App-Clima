import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import { AppState, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

import { motion } from '@/constants/motion';
import { DARK_VEIL, rnd, SKY_GRADIENTS, SKY_KINDS, SKY_STOPS, type CloudSlot, type SkyScene } from '@/constants/sky';
import type { ConditionKind } from '@/types/weather';

import { useSky } from './sky-context';

const TAU = Math.PI * 2;

// Céu animado: gradientes em camadas + sol/lua/estrelas + nuvens + chuva/neve + névoa + clarão.
// Um único relógio (useFrameCallback) move tudo o que é contínuo; trocas de condição usam withTiming.
export function SkyBackground() {
  const { scene, kind } = useSky();
  const { width, height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const time = useSharedValue(0);
  const clock = useFrameCallback((frame) => {
    time.value += frame.timeSincePreviousFrame ?? 0;
  }, false);

  // Para tudo com o app em segundo plano ou com movimento reduzido
  useEffect(() => {
    clock.setActive(!reduced && AppState.currentState === 'active');
    const sub = AppState.addEventListener('change', (state) => clock.setActive(!reduced && state === 'active'));
    return () => sub.remove();
  }, [clock, reduced]);

  const change = reduced ? 0 : motion.sky;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {SKY_KINDS.map((k) => (
        <SkyLayer key={k} kind={k} active={k === kind} duration={change} />
      ))}
      <Fade visible={scene.topInkLight} duration={reduced ? 0 : 1800}>
        <LinearGradient colors={DARK_VEIL.colors} locations={DARK_VEIL.locations} style={StyleSheet.absoluteFill} />
      </Fade>
      <Stars visible={scene.stars} time={time} width={width} height={height} />
      <Sun mode={scene.sun} time={time} width={width} duration={change} />
      <Moon visible={scene.moon} width={width} duration={change} />
      {scene.clouds.map((slot, i) => (
        <Cloud key={i} index={i} slot={slot} time={time} width={width} height={height} duration={reduced ? 0 : 2200} />
      ))}
      <Fog visible={scene.fog} time={time} width={width} height={height} />
      <Precip scene={scene} time={time} width={width} height={height} reduced={reduced} />
      <Flash visible={scene.flash && !reduced} time={time} />
    </View>
  );
}

function Fade({ visible, duration, max = 1, children }: { visible: boolean; duration: number; max?: number; children: React.ReactNode }) {
  const opacity = useSharedValue(visible ? max : 0);
  useEffect(() => {
    opacity.set(withTiming(visible ? max : 0, { duration, easing: motion.atmos }));
  }, [visible, duration, max, opacity]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Animated.View style={[StyleSheet.absoluteFill, style]}>{children}</Animated.View>;
}

// A camada inativa sai da árvore depois do fade (menos sobreposição dentro do alvo do blur)
function SkyLayer({ kind, active, duration }: { kind: ConditionKind; active: boolean; duration: number }) {
  const [mounted, setMounted] = useState(active);
  if (active && !mounted) setMounted(true);
  useEffect(() => {
    if (active) return;
    const t = setTimeout(() => setMounted(false), duration + 150);
    return () => clearTimeout(t);
  }, [active, duration]);
  if (!mounted) return null;
  return (
    <Fade visible={active} duration={duration}>
      <LinearGradient colors={SKY_GRADIENTS[kind]} locations={SKY_STOPS} style={StyleSheet.absoluteFill} />
    </Fade>
  );
}

function Sun({ mode, time, width, duration }: { mode: SkyScene['sun']; time: SharedValue<number>; width: number; duration: number }) {
  const size = width * 0.64;
  const opacity = useSharedValue(mode ? (mode === 'fog' ? 0.5 : 1) : 0);
  const shift = useSharedValue(mode === 'partly' ? 1 : 0);
  useEffect(() => {
    opacity.set(withTiming(mode ? (mode === 'fog' ? 0.5 : 1) : 0, { duration, easing: motion.atmos }));
    if (mode) shift.set(withTiming(mode === 'partly' ? 1 : 0, { duration: duration * 1.3, easing: motion.atmos }));
  }, [mode, duration, opacity, shift]);
  const style = useAnimatedStyle(() => {
    // Halo que respira: escala 1 → 1,06 em 7 s; no parcial, sol menor e mais alto
    const pulse = 1 + 0.03 * (1 - Math.cos((TAU * time.value) / 7000));
    const scale = (0.82 + 0.18 * opacity.value) * (1 - 0.16 * shift.value) * pulse;
    return {
      opacity: opacity.value,
      transform: [{ translateX: -size * 0.08 * shift.value }, { translateY: -size * 0.02 * shift.value }, { scale }],
    };
  });
  return (
    <Animated.View style={[{ position: 'absolute', width: size, height: size, right: -width * 0.16, top: width * 0.03 }, style]}>
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id="sunHalo" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity={1} />
            <Stop offset="0.21" stopColor="#FFFFFF" stopOpacity={1} />
            <Stop offset="0.3" stopColor="#FFFAE8" stopOpacity={0.95} />
            <Stop offset="0.51" stopColor="#FFF0CD" stopOpacity={0.45} />
            <Stop offset="0.93" stopColor="#FFF0CD" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={size / 2} fill="url(#sunHalo)" />
      </Svg>
    </Animated.View>
  );
}

function Moon({ visible, width, duration }: { visible: boolean; width: number; duration: number }) {
  const size = width * 0.16;
  const show = useSharedValue(visible ? 1 : 0);
  useEffect(() => {
    show.set(withTiming(visible ? 1 : 0, { duration, easing: motion.gentle }));
  }, [visible, duration, show]);
  const style = useAnimatedStyle(() => ({ opacity: show.value, transform: [{ translateY: 12 * (1 - show.value) }] }));
  return (
    <Animated.View
      style={[
        styles.moon,
        { width: size, height: size, borderRadius: size / 2, right: width * 0.13, top: width * 0.2 },
        style,
      ]}
    />
  );
}

function Stars({ visible, time, width, height }: { visible: boolean; time: SharedValue<number>; width: number; height: number }) {
  if (!visible) return null;
  return (
    <>
      {Array.from({ length: 26 }, (_, i) => (
        <Star key={i} x={rnd(i, 7) * width} y={rnd(i, 8) * height * 0.5} phase={rnd(i, 9)} size={1.2 + rnd(i, 10) * 1.6} time={time} />
      ))}
    </>
  );
}

function Star({ x, y, phase, size, time }: { x: number; y: number; phase: number; size: number; time: SharedValue<number> }) {
  const style = useAnimatedStyle(() => ({ opacity: 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(TAU * (time.value / 4500 + phase))) }));
  return <Animated.View style={[styles.star, { left: x, top: y, width: size, height: size, borderRadius: size }, style]} />;
}

function Cloud({
  index,
  slot,
  time,
  width,
  height,
  duration,
}: {
  index: number;
  slot: CloudSlot;
  time: SharedValue<number>;
  width: number;
  height: number;
  duration: number;
}) {
  const left = useSharedValue((slot.left / 100) * width);
  const top = useSharedValue((slot.top / 100) * height);
  const w = useSharedValue((slot.width / 100) * width);
  const opacity = useSharedValue(slot.opacity);
  const color = useSharedValue(slot.color);
  useEffect(() => {
    const move = { duration, easing: motion.atmos };
    left.set(withTiming((slot.left / 100) * width, move));
    top.set(withTiming((slot.top / 100) * height, move));
    w.set(withTiming((slot.width / 100) * width, move));
    opacity.set(withTiming(slot.opacity, { duration: duration * 0.75 }));
    color.set(withTiming(slot.color, { duration: duration * 0.75 }));
  }, [slot, width, height, duration, left, top, w, opacity, color]);

  const period = (22 + index * 4) * 1000;
  const box = useAnimatedStyle(() => ({
    left: left.value,
    top: top.value,
    width: w.value,
    height: w.value / 2.8,
    opacity: opacity.value,
    // Vaivém lateral lento, cada nuvem no seu tempo
    transform: [{ translateX: Math.sin((TAU * time.value) / period + index) * 0.07 * w.value }],
  }));
  const fill = useAnimatedStyle(() => ({ backgroundColor: color.value }));
  const puffA = useAnimatedStyle(() => ({
    backgroundColor: color.value,
    width: w.value * 0.44,
    height: w.value * 0.44,
    borderRadius: w.value,
    left: w.value * 0.15,
    bottom: (w.value / 2.8) * 0.3,
  }));
  const puffB = useAnimatedStyle(() => ({
    backgroundColor: color.value,
    width: w.value * 0.34,
    height: w.value * 0.34,
    borderRadius: w.value,
    left: w.value * 0.46,
    bottom: (w.value / 2.8) * 0.24,
  }));

  return (
    <Animated.View style={[styles.cloud, box]}>
      <Animated.View style={[styles.puff, puffA]} />
      <Animated.View style={[styles.puff, puffB]} />
      <Animated.View style={[StyleSheet.absoluteFill, styles.cloudBase, fill]} />
    </Animated.View>
  );
}

function Fog({ visible, time, width, height }: { visible: boolean; time: SharedValue<number>; width: number; height: number }) {
  const bands = [
    { top: 0.18, period: 26000, phase: 0, alpha: 1 },
    { top: 0.42, period: 21000, phase: 1.7, alpha: 0.8 },
    { top: 0.64, period: 29000, phase: 3.1, alpha: 1 },
    { top: 0.82, period: 23000, phase: 0.9, alpha: 0.7 },
  ];
  return (
    <Fade visible={visible} duration={1600}>
      {bands.map((b, i) => (
        <FogBand key={i} {...b} time={time} width={width} height={height} />
      ))}
    </Fade>
  );
}

function FogBand({ top, period, phase, alpha, time, width, height }: { top: number; period: number; phase: number; alpha: number; time: SharedValue<number>; width: number; height: number }) {
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: Math.sin((TAU * time.value) / period + phase) * 0.09 * width * 1.6 }] }));
  return (
    <Animated.View style={[{ position: 'absolute', left: -width * 0.3, width: width * 1.6, top: top * height, height: height * 0.24, opacity: alpha }, style]}>
      <LinearGradient
        colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.88)', 'rgba(255,255,255,0)']}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
    </Animated.View>
  );
}

function Precip({ scene, time, width, height, reduced }: { scene: SkyScene; time: SharedValue<number>; width: number; height: number; reduced: boolean }) {
  // Mantém as partículas da condição anterior durante o fade de saída
  const [last, setLast] = useState(scene.precip);
  if (scene.precip && scene.precip !== last) setLast(scene.precip);
  useEffect(() => {
    if (scene.precip) return;
    const t = setTimeout(() => setLast(null), 1100);
    return () => clearTimeout(t);
  }, [scene.precip]);
  const p = scene.precip ?? last;
  const opacity = useSharedValue(scene.precip ? (reduced ? 0.55 : 1) : 0);
  useEffect(() => {
    opacity.set(withTiming(scene.precip ? (reduced ? 0.55 : 1) : 0, { duration: reduced ? 0 : 1000 }));
  }, [scene.precip, reduced, opacity]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
  if (!p) return null;
  const tilted = p.type === 'rain' || p.type === 'storm';
  return (
    <Animated.View
      style={[
        { position: 'absolute', left: -width * 0.1, width: width * 1.2, top: -height * 0.06, height: height * 1.06 },
        tilted && { transform: [{ rotate: '9deg' }] },
        style,
      ]}
    >
      {Array.from({ length: p.count }, (_, i) => (
        <Drop key={`${p.type}-${i}`} i={i} type={p.type} duration={(p.minDuration + rnd(i, 2) * p.spread) * 1000} time={time} width={width * 1.2} height={height * 1.06} />
      ))}
    </Animated.View>
  );
}

function Drop({ i, type, duration, time, width, height }: { i: number; type: 'drizzle' | 'rain' | 'storm' | 'snow'; duration: number; time: SharedValue<number>; width: number; height: number }) {
  const phase = rnd(i, 3);
  const alpha = 0.45 + rnd(i, 4) * 0.55;
  const snow = type === 'snow';
  const style = useAnimatedStyle(() => {
    const p = (time.value / duration + phase) % 1;
    return {
      transform: [
        { translateX: snow ? Math.sin(p * TAU * 2) * 8 : 0 },
        { translateY: -0.12 * height + p * 1.12 * height },
      ],
    };
  });
  const len = type === 'drizzle' ? 0.024 : 0.065;
  return (
    <Animated.View style={[{ position: 'absolute', top: 0, left: rnd(i, 1) * width, opacity: alpha }, style]}>
      {snow ? (
        <View style={styles.flake} />
      ) : (
        <LinearGradient
          colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.85)']}
          style={{ width: type === 'drizzle' ? 1 : 1.5, height: len * height }}
        />
      )}
    </Animated.View>
  );
}

function Flash({ visible, time }: { visible: boolean; time: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    if (!visible) return { opacity: 0 };
    // Dois pulsos curtos a cada 9 s
    const c = (time.value % 9000) / 9000;
    let o = 0;
    if (c >= 0.88 && c < 0.89) o = ((c - 0.88) / 0.01) * 0.7;
    else if (c >= 0.89 && c < 0.905) o = 0.7 * (1 - (c - 0.89) / 0.015);
    else if (c >= 0.905 && c < 0.92) o = ((c - 0.905) / 0.015) * 0.4;
    else if (c >= 0.92 && c < 0.94) o = 0.4 * (1 - (c - 0.92) / 0.02);
    return { opacity: o };
  });
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]}>
      <LinearGradient colors={['rgba(255,255,255,0.9)', 'rgba(255,255,255,0)']} start={{ x: 0.3, y: 0 }} end={{ x: 0.5, y: 0.7 }} style={StyleSheet.absoluteFill} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  moon: { position: 'absolute', backgroundColor: '#EEF3FB', shadowColor: '#D6E4FF', shadowOpacity: 0.6, shadowRadius: 30, shadowOffset: { width: 0, height: 0 } },
  star: { position: 'absolute', backgroundColor: '#FFFFFF' },
  cloud: { position: 'absolute' },
  cloudBase: { borderRadius: 999 },
  puff: { position: 'absolute' },
  flake: { width: 5, height: 5, borderRadius: 3, backgroundColor: '#FFFFFF' },
});
