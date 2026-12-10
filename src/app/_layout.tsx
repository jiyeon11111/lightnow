import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { useFonts } from 'expo-font';

import { SheetHost } from '@/components/ln/sheet';
import { useT } from '@/lib/colors';
import { FONT_FILES } from '@/lib/fonts';
import { NotifySync } from '@/lib/notify';
import { useRemoteContent } from '@/lib/remote';
import { StoreProvider } from '@/lib/store';

export default function RootLayout() {
  const t = useT();
  const [loaded] = useFonts(FONT_FILES);
  useRemoteContent();
  if (!loaded) return null;
  return (
    <StoreProvider>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: t.bg },
          headerTintColor: t.text,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: t.bg },
          headerBackTitle: '뒤로',
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="posting/new" options={{ headerShown: false, presentation: 'modal' }} />
        <Stack.Screen name="posting/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="recap" options={{ headerShown: false, presentation: 'modal' }} />
        <Stack.Screen name="account" options={{ headerShown: false }} />
        <Stack.Screen name="school" options={{ headerShown: false }} />
        <Stack.Screen name="picks" options={{ headerShown: false }} />
        <Stack.Screen name="reveal" options={{ headerShown: false, presentation: "fullScreenModal", gestureEnabled: false }} />
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="explore" options={{ headerShown: false }} />
        <Stack.Screen name="admin" options={{ headerShown: false }} />
      </Stack>
      <SheetHost />
      <NotifySync />
    </StoreProvider>
  );
}
