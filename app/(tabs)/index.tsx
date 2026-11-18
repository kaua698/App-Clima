import * as Sharing from 'expo-sharing';
import { useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import { Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';

import { BigTemp } from '@/components/edition/big-temp';
import { Credit, EditionButton, FactRow, SectionHeader, StatColumns } from '@/components/edition/blocks';
import { DaysTable } from '@/components/edition/bars';
import { Headline } from '@/components/edition/headline';
import { Masthead } from '@/components/edition/masthead';
import { Notice, Printing } from '@/components/edition/notice';
import { fonts } from '@/constants/theme';
import { describeCode } from '@/constants/weather-codes';
import { usePalette } from '@/hooks/use-palette';
import { useWeather } from '@/hooks/weather-context';
import type { Place } from '@/types/weather';
import { aqiLevel, clockLabel, mastheadDate, round, updatedLabel, uvLevel, windDirectionLabel } from '@/utils/format';
import { buildEdition } from '@/utils/edition';
import { selectionFeedback } from '@/utils/haptics';
import { getMoonPhase } from '@/utils/moon';

const HERE: Place = { id: 'current', name: 'Aqui', latitude: 0, longitude: 0, isCurrent: true };

export default function CoverScreen() {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { bundle, place, status, error, stale, refreshing, refresh, favorites, selectPlace, locateMe, locationDenied, locating, approximate } =
    useWeather();
  const capaRef = useRef<View>(null);
  const [sharing, setSharing] = useState(false);

  // Seções = sua localização + favoritas. Arrastar a capa para o lado troca de seção.
  const sections = [HERE, ...favorites];
  const activeIndex = place ? (place.isCurrent ? 0 : sections.findIndex((s) => s.id === place.id)) : -1;

  const turnPage = (direction: 1 | -1) => {
    if (sections.length < 2) return;
    const next = sections[(Math.max(0, activeIndex) + direction + sections.length) % sections.length];
    selectionFeedback();
    selectPlace(next);
  };

  const swipe = Gesture.Pan()
    .runOnJS(true)
    .activeOffsetX([-30, 30])
    .failOffsetY([-14, 14])
    .onEnd((e) => {
      if (e.translationX < -70) turnPage(1);
      else if (e.translationX > 70) turnPage(-1);
    });

  const shareCover = async () => {
    if (!capaRef.current) return;
    try {
      setSharing(true);
      const uri = await captureRef(capaRef, { format: 'png', quality: 1 });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Capa do tempo' });
      }
    } catch {
      // O usuário pode cancelar o compartilhamento; nada a fazer
    } finally {
      setSharing(false);
    }
  };

  const container = { paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: 28 };

  if (status === 'needs-place' || (status === 'error' && !bundle)) {
    const needsPlace = status === 'needs-place';
    return (
      <ScrollView style={{ backgroundColor: palette.paper }} contentContainerStyle={container}>
        <Masthead title="O Tempo" right="EDIÇÃO ESPECIAL" />
        <Notice
          kicker={needsPlace ? 'NOTA DA REDAÇÃO' : 'SEM SINAL'}
          title={needsPlace ? 'De onde é a sua edição?' : 'A edição não chegou'}
          message={
            needsPlace
              ? locationDenied
                ? 'A localização está desativada para o app. Escolha uma cidade ou permita a localização nas configurações do celular.'
                : 'Use a sua localização ou escolha uma cidade para receber a previsão.'
              : (error ?? 'Tente novamente em instantes.')
          }
          primary={
            needsPlace
              ? { label: locating ? 'Localizando…' : 'Usar minha localização', onPress: () => locateMe() }
              : { label: 'Tentar de novo', onPress: () => (place ? selectPlace(place) : locateMe()) }
          }
          secondary={{ label: 'Escolher cidade', onPress: () => router.navigate('/cidades') }}
        />
      </ScrollView>
    );
  }

  if (!bundle || !place) {
    return (
      <ScrollView style={{ backgroundColor: palette.paper }} contentContainerStyle={container}>
        <Masthead title="O Tempo" />
        <Printing />
      </ScrollView>
    );
  }

  const { forecast, air } = bundle;
  const { current, daily, hourly } = forecast;
  const today = daily[0];
  const edition = buildEdition(forecast);
  const condition = describeCode(current.code).label;
  const uvNow = hourly[0]?.uvIndex ?? 0;
  const uvToday = today?.uvMax ?? uvNow;
  const aqi = air?.usAqi != null ? aqiLevel(air.usAqi) : null;
  const moon = getMoonPhase();
  // Linha da cidade sem repetir nomes ("SÃO PAULO · SÃO PAULO")
  const placeParts = [place.isCurrent && place.name === 'Minha localização' ? null : place.name, place.admin1 !== place.name ? place.admin1 : null];
  const placeLine = [...placeParts, place.isCurrent ? (approximate ? 'LOCAL APROXIMADO' : 'SUA LOCALIZAÇÃO') : null].filter(Boolean).join(' · ').toUpperCase();

  return (
    <ScrollView
      style={{ backgroundColor: palette.paper }}
      contentContainerStyle={container}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={palette.ink} colors={[palette.accent]} />}
    >
      <GestureDetector gesture={swipe}>
        <View ref={capaRef} collapsable={false} style={{ backgroundColor: palette.paper }}>
          <Masthead title="O Tempo" right={`EDIÇÃO DAS ${Number(current.time.slice(11, 13))}H`} left={placeLine} date={mastheadDate(current.time)} />

          {favorites.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.sections}>
              {sections.map((s, i) => {
                const active = i === activeIndex;
                return (
                  <Pressable
                    key={s.id}
                    onPress={() => {
                      if (active) return;
                      selectionFeedback();
                      selectPlace(s);
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    hitSlop={6}
                  >
                    <Text
                      style={[
                        styles.section,
                        { color: active ? palette.accent : palette.inkSoft },
                        active && { textDecorationLine: 'underline', fontFamily: fonts.monoMedium },
                      ]}
                    >
                      {s.isCurrent ? 'AQUI' : s.name.toUpperCase()}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          ) : null}

          <Animated.View key={place.id} entering={FadeIn.duration(350)}>
            <View style={styles.hero}>
              <BigTemp value={round(current.temperature)} />
              <View style={styles.heroSide}>
                <Text style={[styles.kicker, { color: palette.accent }]}>{condition.toUpperCase()}</Text>
                <Text style={[styles.sideText, { color: palette.inkSoft }]}>Sensação {round(current.apparentTemperature)}°</Text>
                {today ? (
                  <Text style={[styles.sideText, { color: palette.inkSoft }]}>
                    {round(today.min)}° · {round(today.max)}°
                  </Text>
                ) : null}
              </View>
            </View>

            <Headline text={edition.headline} delay={250} />
            <Animated.Text entering={FadeInDown.delay(650).duration(400)} style={[styles.deck, { color: palette.inkSoft }]}>
              {edition.deck}
            </Animated.Text>

            <View style={{ marginTop: 18 }}>
              <StatColumns
                delay={500}
                items={[
                  { label: 'CHUVA', value: `${today?.precipitationProbabilityMax ?? 0}%`, accent: (today?.precipitationProbabilityMax ?? 0) >= 50 },
                  { label: 'UV MÁX.', value: String(round(uvToday)), accent: uvToday >= 8 },
                  { label: 'VENTO', value: String(round(current.windSpeed)), unit: 'km/h' },
                ]}
              />
            </View>
          </Animated.View>
        </View>
      </GestureDetector>

      {sections.length > 1 ? (
        <Text style={[styles.hint, { color: palette.muted }]}>← ARRASTE A CAPA PARA TROCAR DE CIDADE →</Text>
      ) : null}

      {stale ? (
        <Text style={[styles.stale, { color: palette.warn }]}>SEM CONEXÃO · MOSTRANDO A EDIÇÃO DAS {updatedLabel(bundle.fetchedAt)}</Text>
      ) : (
        <Text style={[styles.hint, { color: palette.muted }]}>ATUALIZADO ÀS {updatedLabel(bundle.fetchedAt)} · PUXE PARA ATUALIZAR</Text>
      )}

      {Platform.OS !== 'web' ? (
        <EditionButton
          label={sharing ? 'Preparando…' : 'Compartilhar a capa'}
          variant="outline"
          onPress={shareCover}
          disabled={sharing}
          style={{ marginTop: 16 }}
        />
      ) : null}

      <SectionHeader label="Hoje em números" />
      <FactRow label="Umidade" value={`${round(current.humidity)}%`} note={current.humidity >= 70 ? 'ABAFADO' : current.humidity <= 35 ? 'AR SECO' : 'CONFORTÁVEL'} />
      <FactRow
        label="Vento"
        value={`${round(current.windSpeed)} km/h ${windDirectionLabel(current.windDirection)}`}
        note={`RAJADAS DE ${round(current.windGusts)} KM/H`}
      />
      <FactRow label="Índice UV agora" value={String(round(uvNow))} note={uvLevel(uvNow).label.toUpperCase()} accent={uvNow >= 8} />
      {air?.usAqi != null && aqi ? (
        <FactRow
          label="Qualidade do ar"
          value={String(round(air.usAqi))}
          note={`${aqi.label.toUpperCase()}${air.pm25 != null ? ` · PM2.5 ${round(air.pm25)}` : ''}`}
          accent={aqi.tone === 'bad'}
        />
      ) : null}
      <FactRow label="Pressão" value={`${round(current.pressure)} hPa`} note={`NUVENS EM ${round(current.cloudCover)}% DO CÉU`} />
      {today ? <FactRow label="Nascer e pôr do sol" value={`${clockLabel(today.sunrise)} · ${clockLabel(today.sunset)}`} /> : null}
      <FactRow label="Lua" value={moon.name} note={`${moon.illumination}% ILUMINADA`} />

      <SectionHeader label="Próximos dias" right="CHUVA · MÍN · MÁX" />
      <DaysTable days={daily} todayDate={current.time} />

      <Credit />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  sections: { gap: 18, paddingVertical: 10 },
  section: { fontFamily: fonts.mono, fontSize: 12, letterSpacing: 0.6 },
  hero: { flexDirection: 'row', alignItems: 'flex-end', gap: 12, marginTop: 14 },
  heroSide: { flex: 1, paddingBottom: 18, gap: 4 },
  kicker: { fontFamily: fonts.monoMedium, fontSize: 12, letterSpacing: 0.6 },
  sideText: { fontFamily: fonts.bodyMedium, fontSize: 14 },
  deck: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, marginTop: 12 },
  hint: { fontFamily: fonts.mono, fontSize: 10, letterSpacing: 0.6, textAlign: 'center', marginTop: 12 },
  stale: { fontFamily: fonts.monoMedium, fontSize: 10, letterSpacing: 0.6, textAlign: 'center', marginTop: 12 },
});
