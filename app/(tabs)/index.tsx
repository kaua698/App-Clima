import { LinearGradient } from 'expo-linear-gradient';
import * as Sharing from 'expo-sharing';
import { useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { captureRef } from 'react-native-view-shot';

import { DaysList } from '@/components/sky/days-list';
import { FactsCard, type Fact } from '@/components/sky/facts-card';
import { Glass, GlassFallbackContext } from '@/components/sky/glass';
import { Headline } from '@/components/sky/headline';
import { Notice } from '@/components/sky/notice';
import { Rise } from '@/components/sky/rise';
import { SectionsRow } from '@/components/sky/sections-row';
import { Skeleton } from '@/components/sky/skeleton';
import { useSky } from '@/components/sky/sky-context';
import { SkyScreen } from '@/components/sky/sky-screen';
import { StatTiles } from '@/components/sky/stat-tiles';
import { setTabDirection } from '@/components/sky/tab-direction';
import { TempHero } from '@/components/sky/temp-hero';
import { Kicker, PillButton, type } from '@/components/sky/ui';
import { DARK_VEIL } from '@/constants/sky';
import { colors, fonts } from '@/constants/theme';
import { describeCode } from '@/constants/weather-codes';
import { useWeather } from '@/hooks/weather-context';
import type { Place } from '@/types/weather';
import { aqiLevel, clockLabel, mastheadDate, round, savedLabel, updatedLabel, uvLevel, windDirectionLabel } from '@/utils/format';
import { buildEdition } from '@/utils/edition';
import { selectionFeedback } from '@/utils/haptics';
import { useLayoutScale } from '@/utils/layout';
import { getMoonPhase } from '@/utils/moon';

const HERE: Place = { id: 'current', name: 'Aqui', latitude: 0, longitude: 0, isCurrent: true };

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

export default function CoverScreen() {
  const router = useRouter();
  const { s } = useLayoutScale();
  const { scene, topInk, topInkSoft } = useSky();
  const { bundle, place, status, error, stale, refreshing, refresh, favorites, selectPlace, locateMe, locationDenied, locating, approximate } =
    useWeather();
  const capaRef = useRef<View>(null);
  const [sharing, setSharing] = useState(false);

  // Seções = sua localização + favoritas. Arrastar a capa para o lado troca de seção.
  const sections = [HERE, ...favorites];
  const activeIndex = place ? (place.isCurrent ? 0 : sections.findIndex((x) => x.id === place.id)) : -1;

  const pick = (target: Place, direction: 1 | -1) => {
    setTabDirection(direction);
    selectPlace(target);
  };

  const turnPage = (direction: 1 | -1) => {
    if (sections.length < 2) return;
    const next = sections[(Math.max(0, activeIndex) + direction + sections.length) % sections.length];
    selectionFeedback();
    pick(next, direction);
  };

  const swipe = Gesture.Pan()
    .runOnJS(true)
    .activeOffsetX([-30, 30])
    .failOffsetY([-14, 14])
    .onEnd((e) => {
      if (e.translationX < -70) turnPage(1);
      else if (e.translationX > 70) turnPage(-1);
    });

  // A captura leva o céu junto e usa o vidro sem desfoque (o blur nativo não entra no print)
  const shareCover = async () => {
    if (!capaRef.current) return;
    try {
      setSharing(true);
      await nextFrame();
      await nextFrame();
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

  if (status === 'needs-place' || (status === 'error' && !bundle)) {
    const needsPlace = status === 'needs-place';
    return (
      <SkyScreen>
        <Masthead right="EDIÇÃO ESPECIAL" color={topInk} />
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
      </SkyScreen>
    );
  }

  if (!bundle || !place) {
    return (
      <SkyScreen>
        <Masthead color={topInk} />
        <CoverSkeleton />
      </SkyScreen>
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
  const editionLabel = `EDIÇÃO DAS ${Number(current.time.slice(11, 13))}H`;
  // Linha da cidade sem repetir nomes ("SÃO PAULO · SÃO PAULO")
  const placeParts = [place.admin1 !== place.name ? place.admin1 : null];
  const placeLine = [...placeParts, place.isCurrent ? (approximate ? 'LOCAL APROXIMADO' : 'SUA LOCALIZAÇÃO') : null].filter(Boolean).join(' · ').toUpperCase();
  const cityName = place.isCurrent && place.name === 'Minha localização' ? 'Minha localização' : place.name;

  const mainFacts: Fact[] = [
    { label: 'Umidade', value: `${round(current.humidity)}%`, note: current.humidity >= 70 ? (current.temperature >= 24 ? 'ABAFADO' : 'ÚMIDO') : current.humidity <= 35 ? 'AR SECO' : 'CONFORTÁVEL' },
    { label: 'Vento', value: `${round(current.windSpeed)} km/h ${windDirectionLabel(current.windDirection)}`, note: `RAJADAS DE ${round(current.windGusts)} KM/H` },
    { label: 'Índice UV agora', value: String(round(uvNow)), note: uvLevel(uvNow).label.toUpperCase(), accent: uvNow >= 8 },
  ];
  if (air?.usAqi != null && aqi) {
    mainFacts.push({
      label: 'Qualidade do ar',
      value: String(round(air.usAqi)),
      note: `${aqi.label.toUpperCase()}${air.pm25 != null ? ` · PM2.5 ${round(air.pm25)}` : ''}`,
      accent: aqi.tone === 'bad',
    });
  }
  const moreFacts: Fact[] = [
    { label: 'Pressão', value: `${round(current.pressure)} hPa`, note: `NUVENS EM ${round(current.cloudCover)}% DO CÉU` },
    ...(today ? [{ label: 'Nascer e pôr do sol', value: `${clockLabel(today.sunrise)} · ${clockLabel(today.sunset)}` }] : []),
    { label: 'Lua', value: moon.name, note: `${moon.illumination}% ILUMINADA` },
  ];

  return (
    <SkyScreen refreshing={refreshing} onRefresh={refresh}>
      <GestureDetector gesture={swipe}>
        <GlassFallbackContext.Provider value={sharing}>
          <View ref={capaRef} collapsable={false} style={styles.capa}>
            {sharing ? <LinearGradient colors={scene.gradient} style={StyleSheet.absoluteFill} /> : null}
            {sharing && scene.topInkLight ? <LinearGradient colors={DARK_VEIL.colors} locations={DARK_VEIL.locations} style={StyleSheet.absoluteFill} /> : null}
            <Rise delay={0}>
              <Masthead right={editionLabel} color={topInk} />
            </Rise>
            <Rise delay={50}>
              <Text style={[styles.city, { color: topInk, fontSize: Math.round(30 * s) }]} maxFontSizeMultiplier={1.3} accessibilityRole="header">
                {cityName}
              </Text>
              <Text style={[styles.meta, { color: topInkSoft }]}>{[placeLine, mastheadDate(current.time)].filter(Boolean).join(' · ')}</Text>
            </Rise>

            {favorites.length > 0 && !sharing ? (
              <Rise delay={90}>
                <SectionsRow sections={sections} activeIndex={activeIndex} onPick={(target) => pick(target, sections.indexOf(target) > activeIndex ? 1 : -1)} />
              </Rise>
            ) : null}

            {stale ? (
              <Glass level={3} style={styles.banner}>
                <WifiOff />
                <Text style={styles.bannerText}>NÃO FOI POSSÍVEL ATUALIZAR · EDIÇÃO DE {savedLabel(bundle.fetchedAt)}</Text>
              </Glass>
            ) : null}

            <Animated.View key={place.id} style={styles.stack}>
              <Rise delay={130} style={styles.hero}>
                <Kicker color={topInk}>{condition}</Kicker>
                <TempHero value={round(current.temperature)} s={s} color={topInk} />
                <Text style={[styles.heroSub, { color: topInk }]}>
                  Sensação de {round(current.apparentTemperature)}°{today ? ` · mín. ${round(today.min)}° · máx. ${round(today.max)}°` : ''}
                </Text>
              </Rise>
              <Rise delay={200}>
                <Glass level={1} sheen style={styles.headlineCard}>
                  <Kicker color={colors.blue}>{`Manchete · ${editionLabel.toLowerCase()}`}</Kicker>
                  <Headline text={edition.headline} />
                  <Text style={type.body}>{edition.deck}</Text>
                </Glass>
              </Rise>
              <Rise delay={260}>
                <StatTiles
                  rainPct={today?.precipitationProbabilityMax ?? 0}
                  uvMax={round(uvToday)}
                  windKmh={round(current.windSpeed)}
                  windDeg={current.windDirection}
                />
              </Rise>
            </Animated.View>
          </View>
        </GlassFallbackContext.Provider>
      </GestureDetector>

      <Rise delay={300}>
        {sections.length > 1 ? <Text style={[styles.hint, { color: topInkSoft }]}>← ARRASTE A CAPA PARA TROCAR DE CIDADE →</Text> : null}
        {stale ? null : <Text style={[styles.hint, { color: topInkSoft }]}>ATUALIZADO ÀS {updatedLabel(bundle.fetchedAt)} · PUXE PARA ATUALIZAR</Text>}
      </Rise>

      {Platform.OS !== 'web' ? (
        <Rise delay={340}>
          <PillButton label={sharing ? 'Preparando…' : 'Compartilhar a capa'} variant="ghost" onPress={shareCover} disabled={sharing} icon={<ShareIcon />} />
        </Rise>
      ) : null}

      <Animated.View key={`${place.id}-details`} style={styles.stack}>
        <Rise delay={380}>
          <FactsCard main={mainFacts} more={moreFacts} />
        </Rise>
        <Rise delay={430}>
          <DaysList days={daily} todayDate={current.time} />
        </Rise>
      </Animated.View>
    </SkyScreen>
  );
}

function Masthead({ right, color }: { right?: string; color: string }) {
  return (
    <View style={styles.masthead}>
      <Text style={[styles.wordmark, { color }]} accessibilityRole="header">
        Nublo
      </Text>
      {right ? (
        <View style={styles.pill}>
          <Text style={styles.pillText}>{right}</Text>
        </View>
      ) : null}
    </View>
  );
}

function CoverSkeleton() {
  return (
    <View style={styles.stack} accessible accessibilityRole="progressbar" accessibilityLabel="Carregando a previsão">
      <Skeleton width={200} height={32} />
      <Skeleton width={150} height={14} />
      <Skeleton width={220} height={128} radius={24} />
      <Glass level={1} style={styles.headlineCard}>
        <Kicker color={colors.blue}>A edição de agora está sendo impressa</Kicker>
        <Skeleton width="92%" height={22} />
        <Skeleton width="70%" height={22} />
        <Skeleton width="100%" height={14} />
      </Glass>
      <View style={styles.skelRow}>
        <Skeleton width="31%" height={110} radius={22} />
        <Skeleton width="31%" height={110} radius={22} />
        <Skeleton width="31%" height={110} radius={22} />
      </View>
    </View>
  );
}

function ShareIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24">
      <Path d="M12 3v12M7.5 7.5L12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" stroke={colors.ink} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

function WifiOff() {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24">
      <Path
        d="M2 8.8a15 15 0 0 1 4.2-2.5M9.9 5.2A15 15 0 0 1 22 8.8M5 12.5a10 10 0 0 1 3.3-2M12.7 10a10 10 0 0 1 6.3 2.5M8.5 16.4a5 5 0 0 1 7 0M12 20h.01M3 3l18 18"
        stroke={colors.ink}
        strokeWidth={2}
        strokeLinecap="round"
        fill="none"
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  capa: { gap: 14 },
  stack: { gap: 14 },
  masthead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  wordmark: { fontFamily: fonts.display600, fontSize: 18 },
  pill: { minHeight: 36, paddingHorizontal: 14, borderRadius: 999, justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.34)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.62)' },
  pillText: { fontFamily: fonts.bodyHeavy, fontSize: 11, letterSpacing: 1.3, color: colors.ink },
  city: { fontFamily: fonts.display500, letterSpacing: -0.6 },
  meta: { fontFamily: fonts.bodyBold, fontSize: 11.5, letterSpacing: 1.4, marginTop: 5 },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 12 },
  bannerText: { flex: 1, fontFamily: fonts.bodyHeavy, fontSize: 11, letterSpacing: 1.2, color: colors.ink },
  hero: { paddingTop: 12, paddingHorizontal: 2 },
  heroSub: { fontFamily: fonts.bodySemi, fontSize: 15 },
  headlineCard: { padding: 20, gap: 10 },
  hint: { fontFamily: fonts.bodyHeavy, fontSize: 10, letterSpacing: 1.2, textAlign: 'center', marginTop: 4 },
  skelRow: { flexDirection: 'row', justifyContent: 'space-between' },
});
