import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { fonts, heatFont } from '@/constants/theme';

// Último valor mostrado: sobrevive à remontagem da troca de seção, para o número contar
let lastShown: number | null = null;

// Temperatura gigante: conta do valor anterior até o novo e fica mais pesada quanto mais quente
export function TempHero({ value, s, color }: { value: number; s: number; color: string }) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(lastShown ?? value);
  const last = useRef(lastShown ?? value);

  useEffect(() => {
    const start = last.current;
    if (reduced || start === value) {
      last.current = value;
      lastShown = value;
      return;
    }
    let frame = 0;
    const t0 = performance.now();
    const step = (now: number) => {
      const q = Math.min(1, (now - t0) / 900);
      const eased = 1 - Math.pow(1 - q, 4);
      const v = Math.round(start + (value - start) * eased);
      last.current = v;
      lastShown = v;
      setShown(v);
      if (q < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, reduced]);

  const display = reduced ? value : shown;
  const size = Math.round(150 * s);

  // "°" como expoente, colado ao número e alinhado ao topo dos algarismos
  return (
    <View style={styles.row} accessible accessibilityLabel={`${value} graus`}>
      <Text
        style={[styles.temp, { color, fontFamily: heatFont(display), fontSize: size, lineHeight: Math.round(size * 1.02), letterSpacing: -0.06 * size }]}
        maxFontSizeMultiplier={1.2}
      >
        {display}
      </Text>
      <Text style={[styles.deg, { color, fontSize: Math.round(size * 0.42), lineHeight: Math.round(size * 0.5), marginTop: Math.round(size * 0.1), marginLeft: Math.round(size * 0.03) }]} maxFontSizeMultiplier={1.2}>
        °
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', marginLeft: -6 },
  temp: { includeFontPadding: false, fontVariant: ['tabular-nums'] },
  deg: { fontFamily: fonts.display300, includeFontPadding: false },
});
