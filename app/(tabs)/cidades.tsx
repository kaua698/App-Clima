import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Keyboard, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextStyle } from 'react-native';
import Animated, { FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Credit, SectionHeader } from '@/components/edition/blocks';
import { Masthead } from '@/components/edition/masthead';
import { Rule } from '@/components/edition/rule';
import { fonts } from '@/constants/theme';
import { describeCode } from '@/constants/weather-codes';
import { usePalette } from '@/hooks/use-palette';
import { useWeather } from '@/hooks/weather-context';
import { fetchCurrentMany, searchCities } from '@/services/open-meteo';
import type { CityResult, CurrentSnapshot, Place } from '@/types/weather';
import { placeSubtitle, round } from '@/utils/format';
import { selectionFeedback, tapFeedback } from '@/utils/haptics';

const DEBOUNCE_MS = 350;

// Tira a borda de foco do navegador na versão web (o campo já tem o fio embaixo)
const WEB_NO_OUTLINE = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as unknown as TextStyle) : null;

export default function CitiesScreen() {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { place, favorites, selectPlace, toggleFavorite, isFavorite, locateMe, locating, locationDenied } = useWeather();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CityResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [temps, setTemps] = useState<Record<string, CurrentSnapshot>>({});

  const term = query.trim();
  const showResults = term.length >= 2;

  // Busca com espera de 350 ms após parar de digitar; cancela a busca anterior
  useEffect(() => {
    if (term.length < 2) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const found = await searchCities(term, controller.signal);
        setResults(found);
        setSearchError(null);
      } catch {
        if (!controller.signal.aborted) setSearchError('Não foi possível buscar agora. Verifique sua internet.');
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, DEBOUNCE_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [term]);

  // Temperatura atual das favoritas, atualizada sempre que a aba abre
  useFocusEffect(
    useCallback(() => {
      const controller = new AbortController();
      fetchCurrentMany(favorites, controller.signal)
        .then(setTemps)
        .catch(() => {});
      return () => controller.abort();
    }, [favorites]),
  );

  const open = (target: Place) => {
    Keyboard.dismiss();
    tapFeedback();
    selectPlace(target);
    router.navigate('/');
  };

  const openCurrent = async () => {
    Keyboard.dismiss();
    tapFeedback();
    const ok = await locateMe();
    if (ok) router.navigate('/');
  };

  return (
    <ScrollView
      style={{ backgroundColor: palette.paper }}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: 28 }}
      showsVerticalScrollIndicator={false}
    >
      <Masthead title="Cidades" right={`${favorites.length} ${favorites.length === 1 ? 'SEÇÃO' : 'SEÇÕES'}`} />

      <View style={styles.searchBox}>
        <Text style={[styles.mono, { color: palette.muted }]}>BUSCAR CIDADE</Text>
        <View style={styles.searchRow}>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Digite um nome…"
            placeholderTextColor={palette.muted}
            style={[styles.input, { color: palette.ink }, WEB_NO_OUTLINE]}
            autoCorrect={false}
            returnKeyType="search"
            accessibilityLabel="Buscar cidade"
          />
          {searching && showResults ? <ActivityIndicator size="small" color={palette.accent} /> : null}
          {query.length > 0 && !(searching && showResults) ? (
            <Pressable onPress={() => setQuery('')} accessibilityRole="button" accessibilityLabel="Limpar busca" hitSlop={10}>
              <Text style={[styles.mono, { color: palette.ink }]}>LIMPAR</Text>
            </Pressable>
          ) : null}
        </View>
        <Rule thick />
      </View>

      {showResults ? (
        <View style={{ marginTop: 8 }}>
          {searchError ? <Text style={[styles.empty, { color: palette.accent }]}>{searchError}</Text> : null}
          {!searching && !searchError && results.length === 0 ? (
            <Text style={[styles.empty, { color: palette.muted }]}>Nenhuma cidade encontrada para “{term}”.</Text>
          ) : null}
          {results.map((city, i) => {
            const fav = isFavorite(city.id);
            return (
              <Animated.View key={city.id} entering={FadeInDown.delay(i * 40).duration(320)}>
                <View style={styles.row}>
                  <Pressable onPress={() => open(city)} style={styles.rowMain} accessibilityRole="button" accessibilityLabel={`Ver clima de ${city.name}`}>
                    <Text style={[styles.cityName, { color: palette.ink }]}>{city.name}</Text>
                    <Text style={[styles.mono, { color: palette.muted }]} numberOfLines={1}>
                      {placeSubtitle(city.admin1, city.country).toUpperCase()}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      selectionFeedback();
                      toggleFavorite(city);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={fav ? `Remover ${city.name} das favoritas` : `Salvar ${city.name} nas favoritas`}
                    style={[styles.tag, fav ? { backgroundColor: palette.accent } : { borderWidth: 1.5, borderColor: palette.ink }]}
                  >
                    <Text style={[styles.tagText, { color: fav ? palette.onAccent : palette.ink }]}>{fav ? 'SALVA' : 'SALVAR'}</Text>
                  </Pressable>
                </View>
                <Rule />
              </Animated.View>
            );
          })}
        </View>
      ) : (
        <>
          <Pressable onPress={openCurrent} accessibilityRole="button" style={styles.here}>
            <View style={styles.flex}>
              <Text style={[styles.mono, { color: palette.accent }]}>{place?.isCurrent ? 'VOCÊ ESTÁ LENDO' : 'GPS DO CELULAR'}</Text>
              <Text style={[styles.cityName, { color: palette.ink }]}>Minha localização</Text>
              <Text style={[styles.small, { color: palette.muted }]}>
                {locationDenied ? 'Permita a localização nas configurações do celular' : 'A edição de onde você está agora'}
              </Text>
            </View>
            {locating ? <ActivityIndicator color={palette.accent} /> : <Text style={[styles.arrow, { color: palette.ink }]}>→</Text>}
          </Pressable>
          <Rule />

          <SectionHeader label="Suas seções" right="TEMPERATURA AGORA" />
          {favorites.length === 0 ? (
            <Text style={[styles.emptyLeft, { color: palette.muted }]}>
              Busque uma cidade e toque em SALVAR. Cada cidade salva vira uma seção da capa: é só arrastar a capa para o lado para trocar.
            </Text>
          ) : (
            favorites.map((fav, i) => {
              const snap = temps[fav.id];
              const active = place?.id === fav.id;
              return (
                <Animated.View
                  key={fav.id}
                  entering={FadeInDown.delay(80 + i * 50).duration(320)}
                  exiting={FadeOut.duration(160)}
                  layout={LinearTransition.duration(220)}
                >
                  <View style={styles.row}>
                    <Text style={[styles.number, { color: active ? palette.accent : palette.muted }]}>{String(i + 1).padStart(2, '0')}</Text>
                    <Pressable onPress={() => open(fav)} style={styles.rowMain} accessibilityRole="button" accessibilityLabel={`Ver clima de ${fav.name}`}>
                      <Text style={[styles.cityName, { color: palette.ink }]}>{fav.name}</Text>
                      <Text style={[styles.mono, { color: palette.muted }]} numberOfLines={1}>
                        {(snap ? describeCode(snap.code).label : placeSubtitle(fav.admin1, fav.country)).toUpperCase()}
                      </Text>
                    </Pressable>
                    <Text style={[styles.favTemp, { color: palette.ink }]}>{snap ? `${round(snap.temperature)}°` : '—'}</Text>
                    <Pressable
                      onPress={() => {
                        selectionFeedback();
                        toggleFavorite(fav);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`Remover ${fav.name} das favoritas`}
                      hitSlop={8}
                      style={styles.remove}
                    >
                      <Text style={[styles.removeText, { color: palette.muted }]}>×</Text>
                    </Pressable>
                  </View>
                  <Rule />
                </Animated.View>
              );
            })
          )}
        </>
      )}

      <Credit />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  mono: { fontFamily: fonts.mono, fontSize: 11, letterSpacing: 0.5 },
  small: { fontFamily: fonts.body, fontSize: 13 },
  searchBox: { marginTop: 22, gap: 4 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  input: { flex: 1, fontFamily: fonts.numberHeavy, fontSize: 34, paddingVertical: 6 },
  empty: { fontFamily: fonts.body, fontSize: 14, paddingVertical: 18, textAlign: 'center' },
  emptyLeft: { fontFamily: fonts.body, fontSize: 15, lineHeight: 23, paddingVertical: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64 },
  rowMain: { flex: 1, paddingVertical: 10, gap: 2 },
  cityName: { fontFamily: fonts.numberHeavy, fontSize: 26, lineHeight: 28 },
  tag: { paddingHorizontal: 12, height: 34, justifyContent: 'center' },
  tagText: { fontFamily: fonts.monoMedium, fontSize: 11, letterSpacing: 0.8 },
  here: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 16, marginTop: 14 },
  arrow: { fontFamily: fonts.numberHeavy, fontSize: 30 },
  number: { width: 26, fontFamily: fonts.monoMedium, fontSize: 12 },
  favTemp: { fontFamily: fonts.numberBlack, fontSize: 34 },
  remove: { width: 36, height: 44, alignItems: 'center', justifyContent: 'center' },
  removeText: { fontFamily: fonts.number, fontSize: 28 },
});
