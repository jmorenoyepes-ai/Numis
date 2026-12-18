import { BANKS, type Bank } from '@numis/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { EnvelopeSimple, LockKey, ShieldCheck } from 'phosphor-react-native';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  confirmBankCode,
  requestBankCode,
  validateBankForm,
  type FormErrors,
} from '@/features/bank/service';
import { usePockets } from '@/features/transactions/hooks';
import { ApiError } from '@/lib/api';
import { useTheme } from '@/theme';
import {
  Button,
  Card,
  Chip,
  ScreenHeader,
  SegmentedControl,
  TerracotaBackdrop,
  Text,
  TextField,
} from '@/ui';

/*
 * Conectar un bolsillo de banco (HU-92, RF-BANK-01..03). Functional screen by L, for D to
 * restyle. Simulated: nothing is read from the bank and Numis never asks for its password.
 */

type Step =
  | { kind: 'form' }
  | { kind: 'code'; linkId: string; emailHint: string }
  | { kind: 'done'; label: string };

const errorText = (e: unknown) =>
  e instanceof ApiError ? e.message : 'Algo salió mal. Intenta de nuevo.';

export default function ConnectBankScreen() {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const { bolsillo } = useLocalSearchParams<{ bolsillo?: string }>();
  const { pockets } = usePockets({ includeArchived: false });
  const pocket = pockets?.find((p) => p.id === bolsillo);

  const [step, setStep] = useState<Step>({ kind: 'form' });
  const [bank, setBank] = useState<Bank | null>(() =>
    (BANKS as readonly string[]).includes(pocket?.name ?? '') ? (pocket?.name as Bank) : null,
  );
  const [accountType, setAccountType] = useState<'savings' | 'checking'>('savings');
  const [accountNumber, setAccountNumber] = useState('');
  const [holder, setHolder] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const close = () =>
    router.canGoBack() ? router.back() : router.replace('/(app)/ajustes/bolsillos' as never);

  const sendCode = async () => {
    const found = validateBankForm({ bank, accountType, accountNumber, holder });
    setErrors(found);
    if (Object.keys(found).length > 0 || !bank || !bolsillo) return;
    setBusy(true);
    setMessage(null);
    try {
      const started = await requestBankCode({
        pocketId: bolsillo,
        bank,
        accountType,
        accountNumber,
        holder,
      });
      setCode('');
      setStep({ kind: 'code', linkId: started.linkId, emailHint: started.emailHint });
    } catch (e) {
      setMessage(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const verify = async (linkId: string) => {
    if (!/^\d{6}$/.test(code)) {
      setMessage('El código tiene 6 números');
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const result = await confirmBankCode(linkId, code);
      setStep({ kind: 'done', label: `${result.bank_name} ${result.account_mask}` });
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
          <ScreenHeader title="Conectar tu banco" onBack={close} />

          {step.kind === 'form' ? (
            <>
              <Card style={{ gap: spacing.sm }}>
                <View style={[styles.row, { gap: spacing.sm }]}>
                  <LockKey size={20} weight="duotone" color={colors.primary} />
                  <Text variant="label">Numis nunca te pide la clave de tu banco</Text>
                </View>
                <Text variant="caption" color="inkMuted">
                  Conexión simulada: no leemos tus movimientos. Guardamos solo los últimos 4 dígitos
                  de tu cuenta
                  {pocket ? ` para el bolsillo «${pocket.name}»` : ''}.
                </Text>
              </Card>

              <View style={{ gap: spacing.sm }}>
                <Text variant="label" color="inkMuted">
                  Banco
                </Text>
                <View style={[styles.wrap, { gap: spacing.xs }]}>
                  {BANKS.map((b) => (
                    <Chip key={b} label={b} selected={bank === b} onPress={() => setBank(b)} />
                  ))}
                </View>
                {errors.bank ? (
                  <Text variant="caption" color="danger">
                    {errors.bank}
                  </Text>
                ) : null}
              </View>

              <SegmentedControl
                options={[
                  { value: 'savings', label: 'Ahorros' },
                  { value: 'checking', label: 'Corriente' },
                ]}
                value={accountType}
                onChange={setAccountType}
              />
              <TextField
                label="Número de cuenta"
                placeholder="Ej. 123 456 7890"
                keyboardType="number-pad"
                maxLength={24}
                value={accountNumber}
                onChangeText={setAccountNumber}
                error={errors.accountNumber}
                helperText="Solo guardamos los últimos 4 dígitos"
              />
              <TextField
                label="Titular de la cuenta"
                placeholder="Nombre como aparece en el banco"
                autoCapitalize="words"
                maxLength={60}
                value={holder}
                onChangeText={setHolder}
                error={errors.holder}
              />
              {message ? (
                <Text variant="caption" color="danger">
                  {message}
                </Text>
              ) : null}
              <Button
                label="Enviarme el código"
                onPress={sendCode}
                loading={busy}
                disabled={!bolsillo}
              />
              <Button label="Ahora no" variant="ghost" onPress={close} />
            </>
          ) : step.kind === 'code' ? (
            <>
              <Card style={{ gap: spacing.sm, alignItems: 'center' }}>
                <EnvelopeSimple size={32} weight="duotone" color={colors.primary} />
                <Text variant="heading" style={{ textAlign: 'center' }}>
                  Revisa tu correo
                </Text>
                <Text variant="body" color="inkMuted" style={{ textAlign: 'center' }}>
                  Te enviamos un código de 6 números a {step.emailHint}. Vence en 10 minutos.
                </Text>
              </Card>
              <TextField
                label="Código de verificación"
                placeholder="000000"
                keyboardType="number-pad"
                textContentType="oneTimeCode"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                onChangeText={(t) => setCode(t.replace(/\D/g, ''))}
                error={message ?? undefined}
                autoFocus
              />
              <Button
                label="Confirmar conexión"
                onPress={() => verify(step.linkId)}
                loading={busy}
                disabled={code.length !== 6}
              />
              <Button
                label="Enviar otro código"
                variant="secondary"
                onPress={sendCode}
                disabled={busy}
              />
              <Button
                label="Cambiar los datos"
                variant="ghost"
                onPress={() => (setMessage(null), setStep({ kind: 'form' }))}
              />
            </>
          ) : (
            <>
              <Card style={{ gap: spacing.sm, alignItems: 'center' }}>
                <ShieldCheck size={40} weight="duotone" color={colors.income} />
                <Text variant="heading" style={{ textAlign: 'center' }}>
                  ¡Cuenta conectada!
                </Text>
                <Text variant="body" color="inkMuted" style={{ textAlign: 'center' }} tabularNums>
                  {step.label}
                </Text>
                <Text variant="caption" color="inkMuted" style={{ textAlign: 'center' }}>
                  Conexión simulada. Tus movimientos los sigues registrando tú en Numis.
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
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
});
