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
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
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
import { NetworkBanner, NumisLogo, TerracotaBackdrop, Text } from '@/ui';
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

    // numis://vincular (HU-93) redirects itself into Ajustes once the app is open and unlocked.
    if (needsSetup === false && head !== '(app)' && head !== 'bolsillo' && head !== 'vincular') {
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

function LaunchIntroOverlay() {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const [done, setDone] = useState(false);

  const overlayOpacity = useSharedValue(1);
  const coinOpacity = useSharedValue(0);
  const coinScale = useSharedValue(0.9);
  const textOpacity = useSharedValue(0);
  const textTranslateY = useSharedValue(10);

  useEffect(() => {
    if (reducedMotion) return;

    coinOpacity.value = withTiming(1, { duration: 500, easing: Easing.out(Easing.cubic) });
    coinScale.value = withSequence(
      withTiming(1.03, { duration: 600, easing: Easing.out(Easing.cubic) }),
      withTiming(1, { duration: 400, easing: Easing.out(Easing.quad) }),
    );
    textOpacity.value = withDelay(
      260,
      withTiming(1, { duration: 480, easing: Easing.out(Easing.cubic) }),
    );
    textTranslateY.value = withDelay(
      260,
      withTiming(0, { duration: 480, easing: Easing.out(Easing.cubic) }),
    );
    overlayOpacity.value = withDelay(
      1550,
      withTiming(0, { duration: 480, easing: Easing.out(Easing.cubic) }),
    );

    const timer = setTimeout(() => setDone(true), 2080);
    return () => clearTimeout(timer);
  }, [coinOpacity, coinScale, overlayOpacity, reducedMotion, textOpacity, textTranslateY]);

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
  }));

  const coinStyle = useAnimatedStyle(() => ({
    opacity: coinOpacity.value,
    transform: [{ scale: coinScale.value }],
  }));

  const textStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
    transform: [{ translateY: textTranslateY.value }],
  }));

  if (done || reducedMotion) return null;

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.privacyCover, { backgroundColor: colors.bg }, overlayStyle]}
    >
      <TerracotaBackdrop />
      <Animated.View style={[styles.introInner, coinStyle]}>
        <NumisLogo size={88} />
      </Animated.View>
      <Animated.View style={[styles.introInner, textStyle]}>
        <Text variant="title" style={{ marginTop: 14 }}>
          Numis
        </Text>
        <Text variant="caption" color="inkMuted" style={{ marginTop: 4 }}>
          Tus finanzas, claras
        </Text>
      </Animated.View>
    </Animated.View>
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
          <LaunchIntroOverlay />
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
  introInner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
