import React, { type ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';

import { colors, fonts } from '@/constants/theme';

import { Tap } from './tap';

// Rótulo em caixa alta (kicker), ex.: "MANCHETE", "PRÓXIMAS 48 HORAS"
export function Kicker({ children, color = colors.label, style }: { children: ReactNode; color?: string; style?: StyleProp<TextStyle> }) {
  return <Text style={[type.kicker, { color }, style]}>{typeof children === 'string' ? children.toUpperCase() : children}</Text>;
}

export function SectionTitle({ title, right, color = colors.ink, style }: { title: string; right?: string; color?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.sectionRow, style]}>
      <Text style={[type.section, { color }]} accessibilityRole="header">
        {title}
      </Text>
      {right ? <Text style={type.label}>{right.toUpperCase()}</Text> : null}
    </View>
  );
}

export function Credit() {
  return <Text style={[type.label, styles.credit]}>DADOS: OPEN-METEO.COM</Text>;
}

type PillProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'ghost';
  icon?: ReactNode;
  disabled?: boolean;
  accessibilityLabel?: string;
};

export function PillButton({ label, onPress, variant = 'primary', icon, disabled, accessibilityLabel }: PillProps) {
  const primary = variant === 'primary';
  return (
    <Tap
      onPress={onPress}
      haptic="tap"
      disabled={disabled}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled }}
      style={[styles.pill, primary ? styles.pillPrimary : styles.pillGhost, disabled && { opacity: 0.6 }]}
    >
      {icon}
      <Text style={[styles.pillText, { color: primary ? colors.white : colors.ink }]}>{label}</Text>
    </Tap>
  );
}

// Estilos de texto compartilhados
export const type = StyleSheet.create({
  kicker: { fontFamily: fonts.bodyHeavy, fontSize: 11, letterSpacing: 1.7 },
  label: { fontFamily: fonts.bodyHeavy, fontSize: 11, letterSpacing: 1.5, color: colors.label },
  section: { fontFamily: fonts.display600, fontSize: 19, letterSpacing: -0.2 },
  body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.ink2 },
  bodyStrong: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.ink },
  number: { fontFamily: fonts.display500, color: colors.ink },
});

const styles = StyleSheet.create({
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingTop: 14, paddingBottom: 6 },
  credit: { textAlign: 'center', color: colors.ink2, marginTop: 6 },
  pill: { minHeight: 50, borderRadius: 999, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 20 },
  pillPrimary: { backgroundColor: colors.blue },
  pillGhost: { backgroundColor: 'rgba(255,255,255,0.3)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.78)' },
  pillText: { fontFamily: fonts.bodyBold, fontSize: 15 },
});
