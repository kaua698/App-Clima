import { BlurTargetView } from 'expo-blur';
import { Tabs } from 'expo-router/js-tabs';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { TabBar } from '@/components/edition/tab-bar';
import { SkyBackground } from '@/components/sky/sky-background';
import { SkyProvider, useSky } from '@/components/sky/sky-context';
import { colors } from '@/constants/theme';

export default function TabLayout() {
  return (
    <SkyProvider>
      <SkyShell />
    </SkyProvider>
  );
}

// Um céu só, atrás de todas as abas. Ele fica dentro do BlurTargetView para os cards de vidro
// desfocarem; as cenas vêm depois do alvo, como pede o expo-blur no Android.
function SkyShell() {
  const { blurTarget, scene } = useSky();

  return (
    <View style={styles.root}>
      <BlurTargetView ref={blurTarget} style={StyleSheet.absoluteFill}>
        <SkyBackground />
      </BlurTargetView>
      <Tabs
        tabBar={(props) => <TabBar {...props} />}
        screenOptions={{
          headerShown: false,
          animation: 'none',
          sceneStyle: { backgroundColor: 'transparent' },
        }}
      >
        <Tabs.Screen name="index" options={{ title: 'Capa' }} />
        <Tabs.Screen name="previsao" options={{ title: '48 horas' }} />
        <Tabs.Screen name="arquivo" options={{ title: 'Arquivo' }} />
        <Tabs.Screen name="cidades" options={{ title: 'Cidades' }} />
      </Tabs>
      <StatusBar style={scene.topInkLight ? 'light' : 'dark'} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.skyBase },
});
