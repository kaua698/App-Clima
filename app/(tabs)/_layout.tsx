import { Tabs } from 'expo-router/js-tabs';
import React from 'react';

import { TabBar } from '@/components/edition/tab-bar';
import { usePalette } from '@/hooks/use-palette';

export default function TabLayout() {
  const palette = usePalette();

  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{
        headerShown: false,
        animation: 'fade',
        sceneStyle: { backgroundColor: palette.paper },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Capa' }} />
      <Tabs.Screen name="previsao" options={{ title: '48 horas' }} />
      <Tabs.Screen name="arquivo" options={{ title: 'Arquivo' }} />
      <Tabs.Screen name="cidades" options={{ title: 'Cidades' }} />
    </Tabs>
  );
}
