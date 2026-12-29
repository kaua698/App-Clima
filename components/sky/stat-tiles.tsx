import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { motion } from '@/constants/motion';
import { colors, fonts } from '@/constants/theme';
import { uvLevel } from '@/utils/format';
import { useLayoutScale } from '@/utils/layout';

import { Glass } from './glass';
import { type } from './ui';

const RING = 2 * Math.PI * 20;

type TileProps = { label: string; a11y: string; visual: React.ReactNode; value: string | number; unit?: string; visualHeight: number; pad: number };

// Card simétrico: rótulo em cima, visual no meio (mesma altura nos três) e valor embaixo, tudo centralizado
function Tile({ label, a11y, visual, value, unit, visualHeight, pad }: TileProps) {
  return (
    <Glass level={2} style={[styles.tile, { padding: pad }]} accessible accessibilityLabel={a11y}>
      <Text style={[type.label, styles.centerText]} maxFontSizeMultiplier={1.2}>
        {label}
      </Text>
      <View style={[styles.visual, { height: visualHeight }]}>{visual}</View>
      {/* O número fica no centro exato; a unidade fica pendurada à direita sem deslocá-lo */}
      <View style={styles.valueRow}>
        <View>
          <Text style={styles.big} maxFontSizeMultiplier={1.2} numberOfLines={1}>
            {value}
          </Text>
          {unit ? (
            <Text style={styles.unit} maxFontSizeMultiplier={1.2}>
              {unit}
            </Text>
          ) : null}
        </View>
      </View>
    </Glass>
  );
}

// Chuva (anel), UV máx. (régua) e vento (bússola), em três cards de vidro nível 2
export function StatTiles({ rainPct, uvMax, windKmh, windDeg }: { rainPct: number; uvMax: number; windKmh: number; windDeg: number }) {
  const { compact } = useLayoutScale();
  const pad = compact ? 10 : 12;
  const visualHeight = compact ? 48 : 56;
  return (
    <View style={styles.row}>
      <Tile
        label="CHUVA"
        a11y={`Chuva: ${rainPct}% de chance hoje`}
        visual={<RainRing pct={rainPct} size={visualHeight} />}
        value={rainPct}
        unit="%"
        visualHeight={visualHeight}
        pad={pad}
      />
      <Tile
        label="UV MÁX."
        a11y={`UV máximo ${uvMax}, ${uvLevel(uvMax).label}`}
        visual={
          <View style={styles.uvBox}>
            <UvRuler uv={uvMax} />
            <Text style={[styles.mini, styles.centerText]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
              {uvLevel(uvMax).label}
            </Text>
          </View>
        }
        value={uvMax}
        visualHeight={visualHeight}
        pad={pad}
      />
      <Tile
        label="VENTO"
        a11y={`Vento de ${windKmh} quilômetros por hora`}
        visual={<Compass deg={windDeg} size={visualHeight - 4} />}
        value={windKmh}
        unit="km/h"
        visualHeight={visualHeight}
        pad={pad}
      />
    </View>
  );
}

// O anel enche com requestAnimationFrame (props de SVG animadas não atualizam na web)
function RainRing({ pct, size }: { pct: number; size: number }) {
  const reduced = useReducedMotion();
  const [fill, setFill] = useState(0);
  useEffect(() => {
    if (reduced) return;
    let frame = 0;
    const t0 = performance.now() + 400;
    const step = (now: number) => {
      const q = Math.max(0, Math.min(1, (now - t0) / 1300));
      setFill((1 - Math.pow(1 - q, 5)) * (pct / 100));
      if (q < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [pct, reduced]);
  const shown = reduced ? pct / 100 : fill;
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 48 48" style={{ transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={24} cy={24} r={20} stroke="rgba(26,95,204,0.14)" strokeWidth={5} fill="none" />
        <Circle cx={24} cy={24} r={20} stroke={colors.blue} strokeWidth={5} fill="none" strokeLinecap="round" strokeDasharray={RING} strokeDashoffset={RING * (1 - shown)} />
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.center]}>
        <Svg width={size * 0.36} height={size * 0.36} viewBox="0 0 24 24">
          <Path d="M12 3.5c3.2 4 5.5 7.1 5.5 10a5.5 5.5 0 0 1-11 0c0-2.9 2.3-6 5.5-10z" stroke={colors.blue} strokeWidth={1.8} strokeLinejoin="round" fill="none" />
        </Svg>
      </View>
    </View>
  );
}

function UvRuler({ uv }: { uv: number }) {
  const reduced = useReducedMotion();
  const [w, setW] = useState(0);
  const pos = useSharedValue(0);
  useEffect(() => {
    const target = (Math.min(uv, 12) / 12) * w;
    pos.set(reduced ? target : withDelay(450, withTiming(target, { duration: 1100, easing: motion.gentle })));
  }, [uv, w, reduced, pos]);
  const dot = useAnimatedStyle(() => ({ transform: [{ translateX: pos.value - 6 }] }));
  return (
    <View style={styles.ruler} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      <LinearGradient colors={['#A9D6FF', '#3C8CF0', '#1A4FA8', colors.ink]} locations={[0, 0.45, 0.75, 1]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={styles.rulerTrack} />
      <Animated.View style={[styles.uvDot, dot]} />
    </View>
  );
}

function Compass({ deg, size }: { deg: number; size: number }) {
  const reduced = useReducedMotion();
  // A seta aponta para onde o vento vai (direção de origem + 180°)
  const target = deg + 180;
  const rot = useSharedValue(reduced ? target : -120);
  useEffect(() => {
    rot.set(reduced ? target : withDelay(450, withTiming(target, { duration: 1100, easing: motion.gentle })));
  }, [target, reduced, rot]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${rot.value}deg` }] }));
  return (
    <View style={[styles.compass, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={styles.north}>N</Text>
      <Animated.View style={style}>
        <Svg width={22} height={22} viewBox="0 0 24 24">
          <Path d="M12 3v18M12 21l-4-4M12 21l4-4" stroke={colors.blue} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10 },
  tile: { flex: 1, alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 132 },
  centerText: { textAlign: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  visual: { alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  uvBox: { alignSelf: 'stretch', gap: 8, paddingHorizontal: 2 },
  valueRow: { alignSelf: 'stretch', alignItems: 'center' },
  big: { fontFamily: fonts.display500, fontSize: 28, lineHeight: 30, color: colors.ink, letterSpacing: -0.5, textAlign: 'center' },
  // Largura própria: senão herda a largura do número e corta ("km…")
  unit: { position: 'absolute', left: '100%', bottom: 4, marginLeft: 3, width: 48, fontFamily: fonts.bodySemi, fontSize: 12, lineHeight: 16, color: colors.label },
  mini: { fontFamily: fonts.bodyBold, fontSize: 12, color: colors.ink2 },
  ruler: { alignSelf: 'stretch', height: 12, justifyContent: 'center' },
  rulerTrack: { height: 6, borderRadius: 99 },
  uvDot: { position: 'absolute', left: 0, width: 12, height: 12, borderRadius: 6, backgroundColor: colors.white, borderWidth: 2, borderColor: colors.blue },
  compass: { borderWidth: 1.5, borderColor: 'rgba(26,95,204,0.24)', alignItems: 'center', justifyContent: 'center' },
  north: { position: 'absolute', top: 1, fontFamily: fonts.bodyHeavy, fontSize: 8, color: colors.label },
});
