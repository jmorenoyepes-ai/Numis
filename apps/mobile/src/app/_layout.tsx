import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { useFonts } from 'expo-font';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useState } from 'react';
import { AppState, Platform, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { getDb } from '@/db/client';
import { useSession } from '@/features/auth/useSession';
import { useLocalData } from '@/features/data/useLocalData';
import { startLock, useLock } from '@/features/lock/useLock';
import { useLocalNotifications } from '@/features/notifications/hooks';
import { usePrivacySettings } from '@/features/pocketMode/hooks';
import { useQuickActions, useWidgetSync } from '@/features/shortcuts/hooks';
import { useRecurringRunner } from '@/features/smart/hooks';
import { useOnboarding } from '@/features/transactions/hooks';
import { startSync } from '@/sync/useSync';
import { NetworkBanner, NumisLogo, TerracotaBackdrop } from '@/ui';
import { ThemeProvider, useTheme } from '@/theme';

void SplashScreen.preventAutoHideAsync();

function WebRootNavigator() {
  const { colors, isDark } = useTheme();

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
        }}
      />
    </>
  );
}

function NativeRootNavigator() {
  const { colors, isDark } = useTheme();
  const router = useRouter();
  const segments = useSegments();

  const sessionStatus = useSession((s) => s.status);
  const lockStatus = useLock((s) => s.status);
  const { needsSetup } = useOnboarding();
  const [obscured, setObscured] = useState(false);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      setObscured(nextState !== 'active');
    });
    return () => sub.remove();
  }, []);
  // Modo bolsillo (docs/08): with the app locked, shortcuts may open bolsillo/registro.
  const pocketMode = usePrivacySettings().pocketMode === true;

  // Always-on logic (docs/04): recurring movements, local notices and the icon's quick actions.
  const openUrl = useCallback((url: string) => router.push(url as never), [router]);
  useRecurringRunner();
  useLocalNotifications(openUrl);
  useQuickActions(openUrl);
  useWidgetSync();

  useEffect(() => {
    void useSession.getState().load();
  }, []);

  useEffect(() => {
    if (sessionStatus !== 'signed-in') return;
    let cancelled = false;
    let stopLock: (() => void) | undefined;
    let stopSync: (() => void) | undefined;

    void getDb().then((db) => {
      if (cancelled) return;
      void useLocalData.getState().open();
      stopLock = startLock(db);
      stopSync = startSync(db, () => useLocalData.getState().changed());
    });

    return () => {
      cancelled = true;
      stopLock?.();
      stopSync?.();
    };
  }, [sessionStatus]);

  useEffect(() => {
    const head = segments[0] as string | undefined;

    if (sessionStatus === 'loading') return;

    if (sessionStatus === 'signed-out') {
      if (head !== '(auth)') router.replace('/(auth)');
      return;
    }

    if (lockStatus === 'checking') return;

    if (lockStatus === 'locked') {
      if (head === 'bolsillo' && pocketMode) return;
      if (head !== 'bloqueo') router.replace('/bloqueo');
      return;
    }

    if (lockStatus === 'setup' || lockStatus === 'no-device-lock' || needsSetup === true) {
      if (head !== '(onboarding)') router.replace('/(onboarding)' as never);
      return;
    }

    if (needsSetup === false && head !== '(app)' && head !== 'bolsillo') {
      router.replace('/(app)' as never);
    }
  }, [sessionStatus, lockStatus, needsSetup, pocketMode, segments, router]);

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
        }}
      />
      {obscured ? (
        <View style={[styles.privacyCover, { backgroundColor: colors.bg }]}>
          <TerracotaBackdrop />
          <NumisLogo size={76} />
        </View>
      ) : null}
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      void SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <ThemeProvider>
          {Platform.OS === 'web' ? <WebRootNavigator /> : <NativeRootNavigator />}
          <NetworkBanner />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  privacyCover: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
  },
});
