import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';

import { motion } from '@/constants/motion';
import { colors, fonts } from '@/constants/theme';
import type { HourlyPoint } from '@/types/weather';
import { buildCurve } from '@/utils/chart';
import { hourLabel, round, weekdayLabel } from '@/utils/format';
import { selectionFeedback } from '@/utils/haptics';

import { Glass } from './glass';
import { type } from './ui';

function whenLabel(hours: HourlyPoint[], i: number) {
  if (i === 0) return 'AGORA';
  const t = hours[i].time;
  const first = hours[0].time.slice(0, 10);
  if (t.slice(0, 10) === first) return hourLabel(t).toUpperCase();
  const firstDay = hours.findIndex((h) => h.time.slice(0, 10) !== first);
  const secondDay = hours.findIndex((h, k) => k > firstDay && h.time.slice(0, 10) !== hours[firstDay].time.slice(0, 10));
  const prefix = secondDay !== -1 && i >= secondDay ? weekdayLabel(t, hours[0].time).toUpperCase() : 'AMANHÃ';
  return `${prefix} ${hourLabel(t).toUpperCase()}`;
}

function RainBar({ pct, index, active }: { pct: number; index: number; active: boolean }) {
  const reduced = useReducedMotion();
  const grow = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (!reduced) grow.set(withDelay(420 + index * 12, withTiming(1, { duration: 900, easing: motion.gentle })));
  }, [index, reduced, grow]);
  const style = useAnimatedStyle(() => ({ transform: [{ scaleY: grow.value }] }));
  return (
    <Animated.View
      style={[
        styles.rainBar,
        { height: `${Math.max(6, pct)}%`, backgroundColor: active ? colors.ink : pct >= 50 ? colors.blue : '#9CCBFF' },
        style,
      ]}
    />
  );
}

// Curva de temperatura das 48 h com área, barras de chuva e cursor que segue o dedo
export function Chart48h({ hours, s }: { hours: HourlyPoint[]; s: number }) {
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const height = Math.round(140 * s);
  const [progress, setProgress] = useState(0);

  const temps = hours.map((h) => h.temperature);
  const curve = buildCurve(temps, Math.max(1, width), height);

  // A linha se desenha uma vez por previsão (1,9 s, ease in-out seno), com requestAnimationFrame
  // para funcionar igual no celular e na web
  const startKey = width > 0 ? hours[0]?.time : null;
  useEffect(() => {
    if (!startKey || reduced) return;
    let frame = 0;
    const t0 = performance.now() + 250;
    const step = (now: number) => {
      const q = Math.max(0, Math.min(1, (now - t0) / 1900));
      // ease in-out suave (seno)
      setProgress(-(Math.cos(Math.PI * q) - 1) / 2);
      if (q < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [startKey, reduced]);

  const drawn = reduced ? 1 : progress;
  const lineReveal = { width: Math.max(0, width * drawn + 4) };
  const areaStyle = { opacity: Math.max(0, Math.min(1, (drawn - 0.4) / 0.6)) };

  const pick = (x: number) => {
    if (!width || hours.length < 2) return;
    const i = Math.max(0, Math.min(hours.length - 1, Math.round((x / width) * (hours.length - 1))));
    if (i !== index) {
      selectionFeedback();
      setIndex(i);
    }
  };
  const gesture = Gesture.Simultaneous(
    // Só vira arrasto do cursor se o dedo andar na horizontal; na vertical a tela rola e atualiza
    Gesture.Pan()
      .runOnJS(true)
      .activeOffsetX([-6, 6])
      .failOffsetY([-10, 10])
      .onBegin((e) => pick(e.x))
      .onUpdate((e) => pick(e.x)),
    Gesture.Tap()
      .runOnJS(true)
      .onEnd((e) => pick(e.x)),
  );

  if (hours.length === 0) return null;

  const point = hours[index] ?? hours[0];
  const firstDate = hours[0]?.time.slice(0, 10);
  const midnight = hours.findIndex((h) => h.time.slice(0, 10) !== firstDate);
  const marks = [0, 12, 24, 36, hours.length - 1].filter((v, i, a) => v < hours.length && a.indexOf(v) === i);
  const dot = curve.points[index] ?? { x: 0, y: 0 };
  const min = Math.min(...temps);
  const max = Math.max(...temps);

  return (
    <Glass level={1} sheen style={styles.card}>
      <View style={styles.readout}>
        <View>
          <Text style={type.label}>{whenLabel(hours, index)}</Text>
          <Text style={[styles.temp, { fontSize: Math.round(54 * s), lineHeight: Math.round(58 * s) }]} maxFontSizeMultiplier={1.2}>
            {round(point.temperature)}°
          </Text>
        </View>
        <View style={styles.right}>
          <Text style={type.label}>CHUVA</Text>
          <Text style={styles.rain} maxFontSizeMultiplier={1.2}>
            {point.precipitationProbability}%
          </Text>
        </View>
      </View>

      <GestureDetector gesture={gesture}>
        <View
          style={{ height, marginTop: 12 }}
          onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
          accessible
          accessibilityLabel={`Temperatura nas próximas ${hours.length} horas, de ${round(min)} a ${round(max)} graus. Arraste para ver cada hora.`}
        >
          {width > 0 ? (
            <>
              <Animated.View style={[StyleSheet.absoluteFill, areaStyle]}>
                <Svg width={width} height={height}>
                  <Defs>
                    <SvgGradient id="area48" x1="0" y1="0" x2="0" y2="1">
                      <Stop offset="0" stopColor="#2F7BEA" stopOpacity={0.32} />
                      <Stop offset="1" stopColor="#2F7BEA" stopOpacity={0} />
                    </SvgGradient>
                  </Defs>
                  <Path d={curve.area} fill="url(#area48)" />
                </Svg>
              </Animated.View>
              {/* A linha se revela da esquerda para a direita (caixa que corta e cresce) */}
              <Animated.View style={[styles.reveal, { height }, lineReveal]}>
                <Svg width={width} height={height}>
                  <Path d={curve.line} fill="none" stroke={colors.blue} strokeWidth={2.4} strokeLinecap="round" />
                </Svg>
              </Animated.View>
              {midnight > 0 ? (
                <View style={[styles.midnight, { left: curve.points[midnight].x }]}>
                  <Text style={styles.midnightText}>AMANHÃ</Text>
                </View>
              ) : null}
              <View pointerEvents="none" style={[styles.cursor, { left: dot.x }]}>
                <View style={[styles.cursorDot, { top: dot.y - 7 }]} />
              </View>
            </>
          ) : null}
        </View>
      </GestureDetector>

      <View style={styles.bars}>
        {hours.map((h, i) => (
          <RainBar key={h.time} pct={h.precipitationProbability} index={i} active={i === index} />
        ))}
      </View>
      <View style={styles.axis}>
        {marks.map((i) => (
          <Text key={i} style={styles.axisText}>
            {i === 0 ? 'AGORA' : hourLabel(hours[i].time).toUpperCase()}
          </Text>
        ))}
      </View>
    </Glass>
  );
}

const styles = StyleSheet.create({
  card: { padding: 18, paddingBottom: 16 },
  reveal: { position: 'absolute', left: 0, top: 0, overflow: 'hidden' },
  readout: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  temp: { fontFamily: fonts.display300, color: colors.ink, letterSpacing: -2, marginTop: 2 },
  right: { alignItems: 'flex-end' },
  rain: { fontFamily: fonts.display400, fontSize: 28, color: colors.blue, marginTop: 4 },
  midnight: { position: 'absolute', top: 0, bottom: 0, borderLeftWidth: 1, borderLeftColor: 'rgba(12,35,64,0.14)' },
  midnightText: { position: 'absolute', top: 0, left: 6, fontFamily: fonts.bodyHeavy, fontSize: 9.5, letterSpacing: 1.1, color: colors.label },
  cursor: { position: 'absolute', top: 0, bottom: 0, width: 0, borderLeftWidth: 1.5, borderLeftColor: 'rgba(26,95,204,0.5)', borderStyle: 'dashed' },
  cursorDot: { position: 'absolute', left: -8, width: 14, height: 14, borderRadius: 7, backgroundColor: colors.white, borderWidth: 3, borderColor: colors.blue },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 1.5, height: 34, marginTop: 10 },
  rainBar: { flex: 1, borderTopLeftRadius: 2, borderTopRightRadius: 2, transformOrigin: 'bottom' },
  axis: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  axisText: { fontFamily: fonts.bodyHeavy, fontSize: 10.5, letterSpacing: 1.2, color: colors.label },
});
