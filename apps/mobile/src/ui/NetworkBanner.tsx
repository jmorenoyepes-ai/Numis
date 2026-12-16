import { addNetworkStateListener, getNetworkStateAsync } from 'expo-network';
import { WifiHigh, WifiSlash } from 'phosphor-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme';
import { GlassSurface, Text } from './';

const AUTO_HIDE_MS = 2500;

/**
 * Fast, animated, one-shot pill when connectivity changes (offline <-> online).
 * Never blocks the UI and auto-dismisses after 2.5s.
 */
export function NetworkBanner() {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();

  const [notice, setNotice] = useState<'offline' | 'online' | null>(null);
  const prevOnlineRef = useRef<boolean | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const opacity = useSharedValue(0);
  const translateY = useSharedValue(-16);

  const showNotice = (next: 'offline' | 'online') => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setNotice(next);
    opacity.value = withTiming(1, { duration: reducedMotion ? 120 : 220 });
    translateY.value = withTiming(0, { duration: reducedMotion ? 120 : 220 });

    timerRef.current = setTimeout(() => {
      opacity.value = withTiming(0, { duration: reducedMotion ? 120 : 200 });
      translateY.value = withTiming(-16, { duration: reducedMotion ? 120 : 200 });
      setTimeout(() => setNotice(null), 220);
    }, AUTO_HIDE_MS);
  };

  const handleStateChange = (online: boolean) => {
    const prev = prevOnlineRef.current;
    prevOnlineRef.current = online;

    // First check: only notify if starting offline; if online, stay silent.
    if (prev === null) {
      if (!online) showNotice('offline');
      return;
    }

    if (prev !== online) {
      showNotice(online ? 'online' : 'offline');
    }
  };

  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const initialTimer = setTimeout(() => handleStateChange(window.navigator.onLine), 0);
      const onOnline = () => handleStateChange(true);
      const onOffline = () => handleStateChange(false);
      window.addEventListener('online', onOnline);
      window.addEventListener('offline', onOffline);
      return () => {
        clearTimeout(initialTimer);
        window.removeEventListener('online', onOnline);
        window.removeEventListener('offline', onOffline);
        if (timerRef.current) clearTimeout(timerRef.current);
      };
    }

    void getNetworkStateAsync().then((state) => {
      handleStateChange(Boolean(state.isConnected && state.isInternetReachable !== false));
    });

    const sub = addNetworkStateListener((state) => {
      handleStateChange(Boolean(state.isConnected && state.isInternetReachable !== false));
    });

    return () => {
      sub.remove();
      if (timerRef.current) clearTimeout(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  if (!notice) return null;

  const isOnline = notice === 'online';

  return (
    <View
      pointerEvents="none"
      style={[
        styles.wrapper,
        {
          top: insets.top + spacing.sm,
          paddingHorizontal: spacing.screen,
        },
      ]}
    >
      <Animated.View style={animStyle}>
        <GlassSurface borderRadius={999} style={styles.pill}>
          {isOnline ? (
            <WifiHigh size={15} weight="bold" color={colors.income} />
          ) : (
            <WifiSlash size={15} weight="bold" color={colors.warning} />
          )}
          <Text variant="caption" color={isOnline ? 'income' : 'ink'}>
            {isOnline
              ? 'Conectado de nuevo · todo listo'
              : 'Sin conexión · se guarda en tu celular'}
          </Text>
        </GlassSurface>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 100,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
});
