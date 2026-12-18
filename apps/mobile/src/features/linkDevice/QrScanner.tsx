import { CameraView, useCameraPermissions } from 'expo-camera';
import React, { useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';
import { Button, Text } from '@/ui';

/*
 * Camera that reads the web QR (HU-93). Imported only when expo-camera is in the build
 * (see hasCameraScanner), so an older APK without it never crashes.
 */

export interface QrScannerProps {
  /** Called once per scan with the QR text; `paused` stops further reads meanwhile. */
  onScan: (text: string) => void;
  paused: boolean;
}

export function QrScanner({ onScan, paused }: QrScannerProps) {
  const { colors, radii, spacing } = useTheme();
  const [permission, requestPermission] = useCameraPermissions();
  const last = useRef<string | null>(null);

  if (!permission)
    return (
      <View style={[styles.box, { borderRadius: radii.card, backgroundColor: colors.surface }]} />
    );

  if (!permission.granted) {
    return (
      <View
        style={[
          styles.box,
          styles.center,
          {
            borderRadius: radii.card,
            backgroundColor: colors.surface,
            padding: spacing.lg,
            gap: spacing.md,
          },
        ]}
      >
        <Text variant="body" color="inkMuted" style={{ textAlign: 'center' }}>
          {permission.canAskAgain
            ? 'Para leer el código QR, Numis necesita usar la cámara.'
            : 'La cámara está bloqueada para Numis. Actívala en los ajustes del celular o escribe el código.'}
        </Text>
        {permission.canAskAgain ? (
          <Button label="Permitir cámara" onPress={() => void requestPermission()} />
        ) : null}
      </View>
    );
  }

  return (
    <View style={[styles.box, { borderRadius: radii.card, overflow: 'hidden' }]}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={
          paused
            ? undefined
            : ({ data }) => {
                // The camera reports the same QR many times per second: only the first counts.
                if (data === last.current) return;
                last.current = data;
                onScan(data);
              }
        }
      />
      <View pointerEvents="none" style={[styles.frame, { borderColor: colors.primary }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: '100%', aspectRatio: 1, maxHeight: 360, alignSelf: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  frame: {
    position: 'absolute',
    top: '18%',
    left: '18%',
    right: '18%',
    bottom: '18%',
    borderWidth: 3,
    borderRadius: 20,
    opacity: 0.85,
  },
});
