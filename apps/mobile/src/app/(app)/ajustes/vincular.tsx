import { formatQrCode, type QrLinkClaimResponse } from '@numis/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { Desktop, QrCode, ShieldCheck, XCircle } from 'phosphor-react-native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  claimWebLogin,
  decideWebLogin,
  hasCameraScanner,
  readLinkInput,
} from '@/features/linkDevice/service';
import { ApiError } from '@/lib/api';
import { useTheme } from '@/theme';
import { Button, Card, ScreenHeader, TerracotaBackdrop, Text, TextField } from '@/ui';

/*
 * Vincular dispositivo (HU-93): open your Numis session on the web, like WhatsApp Web.
 * Scan the QR on numis web (or type its 6-digit code), check which browser asks, confirm.
 * Functional screen by L, for D to restyle.
 */

type ScannerModule = typeof import('@/features/linkDevice/QrScanner');
/* eslint-disable @typescript-eslint/no-require-imports -- only when expo-camera is in the build */
const Scanner = hasCameraScanner()
  ? (require('@/features/linkDevice/QrScanner') as ScannerModule).QrScanner
  : null;
/* eslint-enable @typescript-eslint/no-require-imports */

type Step =
  | { kind: 'scan' }
  | { kind: 'confirm'; claim: QrLinkClaimResponse }
  | { kind: 'done'; approved: boolean };

const errorText = (e: unknown) =>
  e instanceof ApiError ? e.message : 'No hay conexión. Revisa tu internet e intenta de nuevo.';

export default function LinkDeviceScreen() {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  // From the deep link numis://vincular?t=… (the phone's own camera app).
  const { t } = useLocalSearchParams<{ t?: string }>();

  const [step, setStep] = useState<Step>({ kind: 'scan' });
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const close = () =>
    router.canGoBack() ? router.back() : router.replace('/(app)/ajustes' as never);

  const claim = useCallback(async (text: string) => {
    const input = readLinkInput(text);
    if (!input) {
      setMessage(
        'Ese no es un código de Numis. Abre numis en el computador y escanea el QR que aparece ahí.',
      );
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      setStep({ kind: 'confirm', claim: await claimWebLogin(input) });
    } catch (e) {
      setMessage(errorText(e));
    } finally {
      setBusy(false);
    }
  }, []);

  // Opened from the phone's camera: go straight to the confirmation.
  const fromLink = useRef(false);
  useEffect(() => {
    if (t && !fromLink.current) {
      fromLink.current = true;
      void claim(`numis://vincular?t=${t}`);
    }
  }, [t, claim]);

  const decide = async (linkId: string, approve: boolean) => {
    setBusy(true);
    setMessage(null);
    try {
      const status = await decideWebLogin(linkId, approve);
      setStep({ kind: 'done', approved: status === 'approved' });
    } catch (e) {
      setMessage(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <TerracotaBackdrop />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={{
            paddingTop: insets.top + spacing.lg,
            paddingBottom: insets.bottom + spacing.xxl,
            paddingHorizontal: spacing.screen,
            gap: spacing.lg,
          }}
        >
          <ScreenHeader title="Vincular dispositivo" onBack={close} />

          {/* Step progress indicator */}
          <View style={[styles.stepRow, { gap: spacing.xs }]}>
            {(['Escanear', 'Confirmar', 'Listo'] as const).map((label, idx) => {
              const currentIdx = step.kind === 'scan' ? 0 : step.kind === 'confirm' ? 1 : 2;
              const active = idx <= currentIdx;
              return (
                <View key={label} style={{ flex: 1, gap: 4 }}>
                  <View
                    style={{
                      height: 4,
                      borderRadius: 999,
                      backgroundColor: active ? colors.primary : colors.border,
                    }}
                  />
                  <Text
                    variant="caption"
                    color={idx === currentIdx ? 'primary' : 'inkMuted'}
                    style={{ fontSize: 11 }}
                  >
                    {idx + 1}. {label}
                  </Text>
                </View>
              );
            })}
          </View>

          {step.kind === 'scan' ? (
            <>
              <Card
                style={{
                  gap: spacing.xs,
                  backgroundColor: colors.surface2,
                  borderColor: colors.border,
                }}
              >
                <View style={[styles.row, { gap: spacing.sm }]}>
                  <View
                    style={[
                      styles.iconBadge,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                    ]}
                  >
                    <QrCode size={18} weight="duotone" color={colors.primary} />
                  </View>
                  <Text variant="label" style={{ flex: 1 }}>
                    Abre la web de Numis en tu computador
                  </Text>
                </View>
                <Text variant="caption" color="inkMuted">
                  Escanea el código QR de la pantalla o escribe los 6 dígitos para confirmar tu
                  entrada antes de abrir sesión.
                </Text>
              </Card>

              {Scanner ? (
                <Scanner onScan={(text) => void claim(text)} paused={busy} />
              ) : (
                <Card style={{ gap: spacing.xs }}>
                  <Text variant="label">Escanéalo con la cámara del celular</Text>
                  <Text variant="caption" color="inkMuted">
                    Esta versión de la app no trae lector de QR. Abre la cámara de tu celular,
                    apunta al código y toca «Abrir con Numis». O escribe el código de abajo.
                  </Text>
                </Card>
              )}

              <TextField
                label="¿Sin cámara? Escribe el código de la web"
                placeholder="000 000"
                keyboardType="number-pad"
                maxLength={7}
                value={code}
                onChangeText={(text) => setCode(text.replace(/[^\d ]/g, ''))}
                error={message ?? undefined}
              />
              <Button
                label="Continuar"
                onPress={() => void claim(code)}
                loading={busy}
                disabled={code.replace(/\D/g, '').length !== 6}
              />
            </>
          ) : step.kind === 'confirm' ? (
            <>
              <Card style={{ gap: spacing.md, alignItems: 'center', paddingVertical: spacing.lg }}>
                <View
                  style={[
                    styles.heroBadge,
                    { backgroundColor: colors.surface2, borderColor: colors.border },
                  ]}
                >
                  <Desktop size={30} weight="duotone" color={colors.primary} />
                </View>
                <Text variant="heading" style={{ textAlign: 'center' }}>
                  ¿Iniciar sesión en {step.claim.browser}?
                </Text>
                <Text variant="body" color="inkMuted" style={{ textAlign: 'center' }}>
                  Revisa que la web muestre este mismo código:
                </Text>
                <View
                  style={{
                    paddingHorizontal: spacing.lg,
                    paddingVertical: spacing.sm,
                    borderRadius: 12,
                    backgroundColor: colors.surface2,
                    borderWidth: StyleSheet.hairlineWidth,
                    borderColor: colors.border,
                  }}
                >
                  <Text variant="title" tabularNums style={{ letterSpacing: 4 }}>
                    {formatQrCode(step.claim.code)}
                  </Text>
                </View>
                <Text variant="caption" color="inkMuted" style={{ textAlign: 'center' }}>
                  Quien use ese navegador verá tus movimientos, metas y bolsillos. Si no fuiste tú,
                  toca «No fui yo».
                </Text>
              </Card>
              {message ? (
                <Text variant="caption" color="danger">
                  {message}
                </Text>
              ) : null}
              <Button
                label="Sí, iniciar sesión"
                onPress={() => void decide(step.claim.linkId, true)}
                loading={busy}
              />
              <Button
                label="No fui yo"
                variant="ghost"
                onPress={() => void decide(step.claim.linkId, false)}
                disabled={busy}
              />
            </>
          ) : (
            <>
              <Card style={{ gap: spacing.sm, alignItems: 'center', paddingVertical: spacing.lg }}>
                <View
                  style={[
                    styles.heroBadge,
                    { backgroundColor: colors.surface2, borderColor: colors.border },
                  ]}
                >
                  {step.approved ? (
                    <ShieldCheck size={32} weight="duotone" color={colors.income} />
                  ) : (
                    <XCircle size={32} weight="duotone" color={colors.inkMuted} />
                  )}
                </View>
                <Text variant="heading" style={{ textAlign: 'center' }}>
                  {step.approved
                    ? '¡Listo! Ya puedes seguir en el computador'
                    : 'No se abrió la sesión'}
                </Text>
                <Text variant="body" color="inkMuted" style={{ textAlign: 'center' }}>
                  {step.approved
                    ? 'La web entra sola en unos segundos. Para salir allá, usa «Cerrar sesión» en el panel.'
                    : 'Nadie entró a tu cuenta. Si no reconoces ese intento, cambia tu contraseña en Ajustes › Cuenta.'}
                </Text>
              </Card>
              <Button label="Listo" onPress={close} />
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  stepRow: { flexDirection: 'row', alignItems: 'center' },
  iconBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroBadge: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
