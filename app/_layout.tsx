import { useFonts } from '@expo-google-fonts/plus-jakarta-sans';
import { DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import 'react-native-reanimated';

import { FontFamily, appFontSources } from '@/constants/fonts';
import { ProduxThemeProvider, lightTheme } from '@/constants/theme';
import { SessionProvider } from '@/contexts/session-context';
import { AppConvexProvider } from '@/providers/convex-provider';
import { ModalProvider } from '@/providers/modal-provider';

SplashScreen.preventAutoHideAsync();

export const unstable_settings = {
  anchor: 'index',
};

// Always use the light navigation theme — dark mode is intentionally locked out
// until Produx implements full dark theme support.
const NAV_THEME = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: lightTheme.colors.brand.primary,
    background: lightTheme.colors.background.app,
    card: lightTheme.colors.background.card,
    text: lightTheme.colors.text.primary,
    border: lightTheme.colors.border.default,
    notification: lightTheme.colors.brand.accent,
  },
  fonts: {
    regular: { fontFamily: FontFamily.regular, fontWeight: '400' as const },
    medium: { fontFamily: FontFamily.medium, fontWeight: '500' as const },
    bold: { fontFamily: FontFamily.bold, fontWeight: '700' as const },
    heavy: { fontFamily: FontFamily.bold, fontWeight: '700' as const },
  },
};

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(appFontSources);

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <ProduxThemeProvider>
    <ThemeProvider value={NAV_THEME}>
      <AppConvexProvider>
        <SessionProvider>
          <ModalProvider>
            <Stack>
              <Stack.Screen name="index" options={{ headerShown: false }} />
              <Stack.Screen name="(auth)" options={{ headerShown: false }} />
              <Stack.Screen name="(app)" options={{ headerShown: false }} />
              <Stack.Screen name="(rentalhost)" options={{ headerShown: false }} />
              <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
            </Stack>
          </ModalProvider>
          <StatusBar style="dark" />
        </SessionProvider>
      </AppConvexProvider>
    </ThemeProvider>
    </ProduxThemeProvider>
  );
}
