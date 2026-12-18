import { Redirect, useLocalSearchParams } from 'expo-router';
import React from 'react';

/**
 * numis://vincular?t=… — the web QR scanned with the phone's own camera (HU-93).
 * Opens Ajustes › Vincular dispositivo, which asks to confirm before anything happens.
 */
export default function LinkDeviceDeepLink() {
  const { t } = useLocalSearchParams<{ t?: string }>();
  return (
    <Redirect href={{ pathname: '/(app)/ajustes/vincular', params: t ? { t } : {} } as never} />
  );
}
