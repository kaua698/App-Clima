import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Keyboard, Platform, StyleSheet, Text, TextInput, View, type TextStyle } from 'react-native';
import Animated, { FadeOut, LinearTransition } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { Glass } from '@/components/sky/glass';
import { Rise } from '@/components/sky/rise';
import { useSky } from '@/components/sky/sky-context';
import { SkyScreen } from '@/components/sky/sky-screen';
import { setTabDirection } from '@/components/sky/tab-direction';
import { Tap } from '@/components/sky/tap';
import { Kicker, SectionTitle, type } from '@/components/sky/ui';
import { WeatherIcon } from '@/components/sky/weather-icon';
import { colors, fonts } from '@/constants/theme';
import { describeCode } from '@/constants/weather-codes';
import { useWeather } from '@/hooks/weather-context';
import { fetchCurrentMany, searchCities } from '@/services/open-meteo';
import type { CityResult, CurrentSnapshot, Place } from '@/types/weather';
import { placeSubtitle, round } from '@/utils/format';
import { selectionFeedback, tapFeedback } from '@/utils/haptics';
import { useLayoutScale } from '@/utils/layout';

const DEBOUNCE_MS = 350;

// Tira a borda de foco do navegador na versão web (o card de vidro já marca o campo)
const WEB_NO_OUTLINE = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as unknown as TextStyle) : null;

export default function CitiesScreen() {
  const router = useRouter();
  const { s } = useLayoutScale();
  const { topInk } = useSky();
  const { place, favorites, selectPlace, toggleFavorite, isFavorite, locateMe, locating, locationDenied } = useWeather();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CityResult[]>([]);
  const [searched, setSearched] = useState('');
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
        setSearched(term);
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
    setTabDirection(-1);
    selectPlace(target);
    router.navigate('/');
  };

  const openCurrent = async () => {
    Keyboard.dismiss();
    tapFeedback();
    const ok = await locateMe();
    if (ok) {
      setTabDirection(-1);
      router.navigate('/');
    }
  };

  return (
    <SkyScreen keyboardShouldPersistTaps="handled">
      <Rise delay={0} style={styles.header}>
        <Text style={[styles.h1, { color: topInk, fontSize: Math.round(46 * s), lineHeight: Math.round(50 * s) }]} maxFontSizeMultiplier={1.2} accessibilityRole="header">
          Cidades
        </Text>
        <View style={styles.count}>
          <Text style={styles.countText}>{`${favorites.length} ${favorites.length === 1 ? 'SEÇÃO' : 'SEÇÕES'}`}</Text>
        </View>
      </Rise>

      <Rise delay={60}>
        <Glass level={1} style={styles.search}>
          <Svg width={20} height={20} viewBox="0 0 24 24">
            <Circle cx={11} cy={11} r={7} stroke={colors.blue} strokeWidth={2.2} fill="none" />
            <Path d="M20 20l-3.5-3.5" stroke={colors.blue} strokeWidth={2.2} strokeLinecap="round" />
          </Svg>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Digite uma cidade…"
            placeholderTextColor={colors.ink2}
            style={[styles.input, WEB_NO_OUTLINE]}
            autoCorrect={false}
            returnKeyType="search"
            accessibilityLabel="Buscar cidade"
          />
          {searching && showResults ? <ActivityIndicator size="small" color={colors.blue} /> : null}
          {query.length > 0 && !(searching && showResults) ? (
            <Tap onPress={() => setQuery('')} accessibilityLabel="Limpar busca" hitSlop={6} style={styles.clear}>
              <Svg width={18} height={18} viewBox="0 0 24 24">
                <Path d="M6 6l12 12M18 6L6 18" stroke={colors.label} strokeWidth={2.2} strokeLinecap="round" />
              </Svg>
            </Tap>
          ) : null}
        </Glass>
      </Rise>

      {showResults ? (
        <Glass level={3} style={styles.list}>
          {searchError ? <Text style={[styles.empty, { color: colors.blue }]}>{searchError}</Text> : null}
          {searched === term && !searchError && results.length === 0 ? <Text style={styles.empty}>Nenhuma cidade encontrada para “{term}”.</Text> : null}
          {results.map((city, i) => {
            const fav = isFavorite(city.id);
            return (
              <Rise key={city.id} delay={i * 40}>
                <View style={[styles.row, i > 0 && styles.divider]}>
                  <Tap onPress={() => open(city)} accessibilityLabel={`Ver clima de ${city.name}`} style={styles.rowMain}>
                    <Text style={styles.cityName}>{city.name}</Text>
                    <Text style={styles.sub} numberOfLines={1}>
                      {placeSubtitle(city.admin1, city.country)}
                    </Text>
                  </Tap>
                  <Tap
                    onPress={() => {
                      selectionFeedback();
                      toggleFavorite(city);
                    }}
                    accessibilityLabel={fav ? `Remover ${city.name} das favoritas` : `Salvar ${city.name} nas favoritas`}
                    style={[styles.save, fav && styles.saved]}
                  >
                    <Text style={[styles.saveText, fav && { color: colors.white }]}>{fav ? 'SALVA' : 'SALVAR'}</Text>
                  </Tap>
                </View>
              </Rise>
            );
          })}
        </Glass>
      ) : (
        <>
          <Rise delay={120}>
            <Tap
              onPress={openCurrent}
              accessibilityLabel={`Usar minha localização. ${place?.isCurrent ? 'Você está lendo esta edição' : 'GPS do celular'}. ${locationDenied ? 'Permita a localização nas configurações do celular' : 'A edição de onde você está agora'}`}
            >
              <Glass level={2} style={styles.here}>
                <View style={styles.target}>
                  <Svg width={20} height={20} viewBox="0 0 24 24">
                    <Path d="M12 2v3M12 19v3M2 12h3M19 12h3" stroke={colors.white} strokeWidth={2} strokeLinecap="round" />
                    <Circle cx={12} cy={12} r={6} stroke={colors.white} strokeWidth={2} fill="none" />
                    <Circle cx={12} cy={12} r={1.6} fill={colors.white} />
                  </Svg>
                </View>
                <View style={styles.flex}>
                  <Kicker color={colors.blue}>{place?.isCurrent ? 'VOCÊ ESTÁ LENDO' : 'GPS DO CELULAR'}</Kicker>
                  <Text style={styles.cityName}>Minha localização</Text>
                  <Text style={styles.small}>{locationDenied ? 'Permita a localização nas configurações do celular' : 'A edição de onde você está agora'}</Text>
                </View>
                {locating ? <ActivityIndicator color={colors.blue} /> : null}
              </Glass>
            </Tap>
          </Rise>

          <Rise delay={180}>
            <Glass level={3} style={styles.list}>
              <SectionTitle title="Suas seções" right="Temperatura agora" />
              {favorites.length === 0 ? (
                <Text style={[type.body, styles.emptyLeft]}>
                  Busque uma cidade e toque em SALVAR. Cada cidade salva vira uma seção da capa: é só arrastar a capa para o lado para trocar.
                </Text>
              ) : (
                favorites.map((fav, i) => {
                  const snap = temps[fav.id];
                  const active = place?.id === fav.id;
                  return (
                    <Animated.View key={fav.id} exiting={FadeOut.duration(160)} layout={LinearTransition.duration(220)}>
                      <View style={[styles.row, styles.divider]}>
                        <Text style={[styles.number, active && { color: colors.blue }]}>{String(i + 1).padStart(2, '0')}</Text>
                        <Tap onPress={() => open(fav)} accessibilityLabel={`Ver clima de ${fav.name}`} style={styles.rowMain}>
                          <Text style={styles.cityName}>{fav.name}</Text>
                          <Text style={styles.sub} numberOfLines={1}>
                            {snap ? describeCode(snap.code).label : placeSubtitle(fav.admin1, fav.country)}
                          </Text>
                        </Tap>
                        {snap ? <WeatherIcon kind={describeCode(snap.code).kind} night={!snap.isDay} /> : null}
                        <Text style={styles.favTemp}>{snap ? `${round(snap.temperature)}°` : '—'}</Text>
                        <Tap
                          onPress={() => {
                            selectionFeedback();
                            toggleFavorite(fav);
                          }}
                          accessibilityLabel={`Remover ${fav.name} das favoritas`}
                          style={styles.remove}
                        >
                          <Svg width={16} height={16} viewBox="0 0 24 24">
                            <Path d="M6 6l12 12M18 6L6 18" stroke={colors.label} strokeWidth={2.2} strokeLinecap="round" />
                          </Svg>
                        </Tap>
                      </View>
                    </Animated.View>
                  );
                })
              )}
            </Glass>
          </Rise>
        </>
      )}
    </SkyScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  header: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 },
  h1: { fontFamily: fonts.display500, letterSpacing: -1.8 },
  count: { minHeight: 36, paddingHorizontal: 14, borderRadius: 999, justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.34)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.62)', marginBottom: 6 },
  countText: { fontFamily: fonts.bodyHeavy, fontSize: 11, letterSpacing: 1.3, color: colors.ink },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 60, paddingLeft: 18, paddingRight: 8, borderRadius: 22 },
  input: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 18, color: colors.ink, paddingVertical: 14 },
  clear: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  list: { paddingHorizontal: 16, paddingBottom: 4 },
  empty: { fontFamily: fonts.body, fontSize: 14, color: colors.ink2, paddingVertical: 18, textAlign: 'center' },
  emptyLeft: { paddingVertical: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 64 },
  divider: { borderTopWidth: 1, borderTopColor: 'rgba(12,35,64,0.08)' },
  rowMain: { flex: 1, paddingVertical: 10, gap: 2 },
  cityName: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.ink },
  sub: { fontFamily: fonts.bodySemi, fontSize: 12.5, color: colors.label },
  small: { fontFamily: fonts.body, fontSize: 13, color: colors.ink2 },
  save: { minHeight: 40, paddingHorizontal: 14, borderRadius: 999, justifyContent: 'center', borderWidth: 1.5, borderColor: colors.blue },
  saved: { backgroundColor: colors.blue },
  saveText: { fontFamily: fonts.bodyHeavy, fontSize: 11, letterSpacing: 1.3, color: colors.blue },
  here: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
  target: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center' },
  number: { width: 24, fontFamily: fonts.display500, fontSize: 15, color: colors.label },
  favTemp: { minWidth: 40, textAlign: 'right', fontFamily: fonts.display500, fontSize: 20, color: colors.ink },
  remove: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
});
