import React from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import type { Place } from '@/types/weather';
import { useLayoutScale } from '@/utils/layout';

import { Tap } from './tap';

// Seções da capa (AQUI + favoritas) em pílulas; a ativa fica branca sólida.
// As pílulas usam véu translúcido sem blur para não somar BlurViews na Capa.
export function SectionsRow({ sections, activeIndex, onPick }: { sections: Place[]; activeIndex: number; onPick: (p: Place) => void }) {
  const { gutter } = useLayoutScale();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -gutter }}
      contentContainerStyle={[styles.row, { paddingHorizontal: gutter }]}
      accessibilityLabel="Seções"
    >
      {sections.map((s, i) => {
        const active = i === activeIndex;
        return (
          <Tap
            key={s.id}
            onPress={() => !active && onPick(s)}
            haptic="selection"
            accessibilityState={{ selected: active }}
            accessibilityLabel={s.isCurrent ? 'Ver clima da sua localização' : `Ver clima de ${s.name}`}
            style={[styles.chip, active && styles.active]}
          >
            <Text style={[styles.text, active && { color: colors.blue }]}>{s.isCurrent ? 'Aqui' : s.name}</Text>
          </Tap>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: 8, paddingVertical: 2 },
  chip: { minHeight: 40, paddingHorizontal: 16, borderRadius: 999, justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.32)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)' },
  active: { backgroundColor: colors.white, borderColor: colors.white, shadowColor: colors.ink, shadowOpacity: 0.2, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  text: { fontFamily: fonts.bodySemi, fontSize: 14, color: colors.ink },
});
