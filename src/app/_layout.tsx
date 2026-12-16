import { ThemeProvider } from 'expo-router';
import { Stack } from 'expo-router/stack';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';
import { PaperProvider } from 'react-native-paper';

import { themes } from '@/lib/theme';
import { useHydrated } from '@/store/store';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const scheme = useColorScheme();
  const hydrated = useHydrated();
  const theme = scheme === 'dark' ? themes.dark : themes.light;

  useEffect(() => {
    if (hydrated) SplashScreen.hideAsync();
  }, [hydrated]);

  if (!hydrated) return null;

  return (
    <PaperProvider theme={theme.paper}>
      <ThemeProvider value={theme.navigation}>
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        <Stack screenOptions={{ contentStyle: { backgroundColor: theme.paper.colors.background } }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="trip/new" options={{ title: 'New trip' }} />
          <Stack.Screen name="trip/[id]" options={{ title: 'Trip' }} />
          <Stack.Screen name="trip/answers/[id]" options={{ title: 'Change answers' }} />
          <Stack.Screen name="trip/add/[id]" options={{ title: 'Add to trip', presentation: 'modal' }} />
          <Stack.Screen name="group/[id]" options={{ title: 'Group' }} />
          <Stack.Screen name="item/[id]" options={{ title: 'Item' }} />
          <Stack.Screen name="question/[id]" options={{ title: 'Question' }} />
        </Stack>
      </ThemeProvider>
    </PaperProvider>
  );
}
