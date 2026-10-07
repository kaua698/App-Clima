import React from 'react';
import { Pressable, StyleSheet, Text, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { fonts } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { tapFeedback } from '@/utils/haptics';

import { Rule, VRule } from './rule';

// Blocos tipográficos reutilizados nas telas da edição

export function SectionHeader({ label, right, delay = 0 }: { label: string; right?: string; delay?: number }) {
  const palette = usePalette();
  return (
    <View style={styles.section}>
      <View style={styles.sectionRow}>
        <Text style={[styles.sectionLabel, { color: palette.ink }]}>{label}</Text>
        {right ? <Text style={[styles.mono, { color: palette.muted }]}>{right}</Text> : null}
      </View>
      <Rule thick delay={delay} />
    </View>
  );
}

export type Stat = { label: string; value: string; unit?: string; accent?: boolean };

// Três colunas separadas por fios verticais
export function StatColumns({ items, delay = 0 }: { items: Stat[]; delay?: number }) {
  const palette = usePalette();
  return (
    <View>
      <Rule delay={delay} />
      <View style={styles.columns}>
        {items.map((item, i) => (
          <React.Fragment key={item.label}>
            {i > 0 ? <VRule /> : null}
            <Animated.View entering={FadeIn.delay(delay + 150 + i * 90)} style={[styles.column, i > 0 && { paddingLeft: 12 }]}>
              <Text style={[styles.mono, { color: palette.muted }]}>{item.label}</Text>
              <Text style={[styles.stat, { color: item.accent ? palette.accent : palette.ink }]}>
                {item.value}
                {item.unit ? <Text style={[styles.unit, { color: palette.inkSoft }]}> {item.unit}</Text> : null}
              </Text>
            </Animated.View>
          </React.Fragment>
        ))}
      </View>
      <Rule delay={delay + 80} />
    </View>
  );
}

// Linha "rótulo ......... valor" de tabela de jornal
export function FactRow({ label, value, note, accent }: { label: string; value: string; note?: string; accent?: boolean }) {
  const palette = usePalette();
  return (
    <View>
      <View style={styles.fact}>
        <Text style={[styles.factLabel, { color: palette.inkSoft }]}>{label}</Text>
        <View style={styles.factRight}>
          <Text style={[styles.factValue, { color: accent ? palette.accent : palette.ink }]}>{value}</Text>
          {note ? <Text style={[styles.factNote, { color: palette.muted }]}>{note}</Text> : null}
        </View>
      </View>
      <Rule />
    </View>
  );
}

type ButtonProps = Omit<PressableProps, 'style'> & { label: string; variant?: 'solid' | 'outline'; style?: StyleProp<ViewStyle> };

// Botão retangular, sem cantos arredondados, com rótulo em mono
export function EditionButton({ label, variant = 'solid', style, onPress, ...rest }: ButtonProps) {
  const palette = usePalette();
  const solid = variant === 'solid';
  return (
    <Pressable
      {...rest}
      accessibilityRole="button"
      onPress={(e) => {
        tapFeedback();
        onPress?.(e);
      }}
      style={({ pressed }) => [
        styles.button,
        solid ? { backgroundColor: palette.accent } : { borderWidth: 1.5, borderColor: palette.ink },
        { opacity: pressed ? 0.75 : 1 },
        style,
      ]}
    >
      <Text style={[styles.buttonText, { color: solid ? palette.onAccent : palette.ink }]}>{label}</Text>
    </Pressable>
  );
}

export function Credit() {
  const palette = usePalette();
  return <Text style={[styles.credit, { color: palette.muted }]}>DADOS: OPEN-METEO.COM</Text>;
}

const styles = StyleSheet.create({
  section: { gap: 6, marginTop: 28, marginBottom: 2 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  sectionLabel: { fontFamily: fonts.numberBlack, fontSize: 20, textTransform: 'uppercase', letterSpacing: 0.4 },
  mono: { fontFamily: fonts.mono, fontSize: 11, letterSpacing: 0.4 },
  columns: { flexDirection: 'row' },
  column: { flex: 1, paddingVertical: 12, gap: 4 },
  stat: { fontFamily: fonts.numberHeavy, fontSize: 32 },
  unit: { fontFamily: fonts.bodyMedium, fontSize: 13 },
  fact: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, gap: 12 },
  factLabel: { fontFamily: fonts.body, fontSize: 15 },
  factRight: { alignItems: 'flex-end' },
  factValue: { fontFamily: fonts.numberHeavy, fontSize: 22 },
  factNote: { fontFamily: fonts.mono, fontSize: 10, marginTop: 1 },
  button: { minHeight: 50, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontFamily: fonts.monoMedium, fontSize: 13, letterSpacing: 1, textTransform: 'uppercase' },
  credit: { fontFamily: fonts.mono, fontSize: 10, letterSpacing: 0.6, textAlign: 'center', marginTop: 28 },
});
