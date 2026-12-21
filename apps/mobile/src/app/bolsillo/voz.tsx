import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { Microphone } from 'phosphor-react-native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { handEntryHref, parseVoiceParams, type VoiceOutcome } from '@/features/voice/service';
import { useVoiceRegister } from '@/features/voice/hooks';
import { listenOnce, speechSupported, type Listening } from '@/lib/speech';
import { useTheme } from '@/theme';
import { Button, Card, TerracotaBackdrop, Text, TextField } from '@/ui';

/*
 * "Registro por voz" (HU-80): opened by the widget's 🎤, the icon's "Registrar por voz" or a
 * `numis://bolsillo/voz?texto=…` link (Siri Shortcut). It lives under `bolsillo/`, so it follows
 * pocket mode's lock rules: it can write, it never shows a balance.
 * Functional screen by L (logic): D may restyle it.
 */

type Phase =
  | { kind: 'starting' }
  | { kind: 'listening'; partial: string }
  | { kind: 'typing' }
  | { kind: 'denied' }
  | { kind: 'done'; outcome: VoiceOutcome };

const AUTO_CLOSE_MS = 3500;

const MISSING_TEXT = {
  amount: 'No entendí el monto. Prueba con "gasté 20 mil en almuerzo".',
  category: 'Entendí el monto, pero no en qué fue. Di también la categoría o el producto.',
  pocket: 'Primero crea un bolsillo en la app.',
} as const;

export default function VoiceEntryScreen() {
  const params = useLocalSearchParams<{ from?: string; texto?: string }>();
  const { from, text: linkText } = parseVoiceParams(params);
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const { ready, register, undo } = useVoiceRegister();

  const [phase, setPhase] = useState<Phase>({ kind: 'starting' });
  const [typed, setTyped] = useState('');
  const listening = useRef<Listening | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const started = useRef(false);

  const close = useCallback(() => {
    // From the widget, go back to the home screen as if the app was never opened.
    if (from === 'widget' && Platform.OS === 'android') BackHandler.exitApp();
    else router.replace('/(app)' as never);
  }, [from]);

  const handleText = useCallback(
    (text: string) => {
      const outcome = register(text, from);
      setPhase({ kind: 'done', outcome });
      if (outcome.kind === 'saved') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        closeTimer.current = setTimeout(close, AUTO_CLOSE_MS);
      } else {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      }
    },
    [register, from, close],
  );

  const listen = useCallback(() => {
    if (!speechSupported()) {
      setPhase({ kind: 'typing' });
      return;
    }
    setPhase({ kind: 'listening', partial: '' });
    const session = listenOnce();
    listening.current = session;
    session.onPartial((partial) => setPhase({ kind: 'listening', partial }));
    void session.result.then((result) => {
      listening.current = null;
      if (result.status === 'heard') handleText(result.text);
      else if (result.status === 'denied') setPhase({ kind: 'denied' });
      else setPhase({ kind: 'typing' });
    });
  }, [handleText]);

  useEffect(() => {
    if (!ready || started.current) return;
    // Next tick: the screen paints first, then it listens (or saves the linked phrase).
    const id = setTimeout(() => {
      started.current = true;
      if (linkText) handleText(linkText);
      else listen();
    }, 0);
    return () => clearTimeout(id);
  }, [ready, linkText, handleText, listen]);

  useEffect(
    () => () => {
      listening.current?.stop();
      if (closeTimer.current) clearTimeout(closeTimer.current);
    },
    [],
  );

  const handleUndo = (id: string) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    undo(id);
    setPhase({ kind: 'typing' });
  };

  const submitTyped = () => {
    if (typed.trim()) handleText(typed);
  };

  return (
    // When typing instead of speaking, the field rises above the keyboard.
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <TerracotaBackdrop />
      <View
        style={[
          styles.content,
          {
            paddingTop: insets.top + spacing.xl,
            paddingBottom: insets.bottom + spacing.lg,
            paddingHorizontal: spacing.screen,
            gap: spacing.lg,
          },
        ]}
      >
        <Text variant="title" accessibilityRole="header">
          Registro por voz
        </Text>

        {phase.kind === 'starting' || phase.kind === 'listening' ? (
          <Card style={{ gap: spacing.md, alignItems: 'center' }}>
            <Microphone size={40} weight="duotone" color={colors.primary} />
            <Text variant="subtitle" accessibilityLiveRegion="polite">
              {phase.kind === 'listening' && phase.partial ? `«${phase.partial}»` : 'Te escucho…'}
            </Text>
            <Text variant="body" color="inkMuted" style={styles.center}>
              Di algo como «gasté 20 mil en almuerzo» o «me pagaron un palo».
            </Text>
            {phase.kind === 'listening' ? (
              <Button
                label="Ya terminé"
                variant="secondary"
                onPress={() => listening.current?.stop()}
              />
            ) : null}
          </Card>
        ) : null}

        {phase.kind === 'denied' ? (
          <Card style={{ gap: spacing.md }}>
            <Text variant="body">
              Numis necesita el micrófono para esto. Actívalo en los ajustes del celular, o escribe
              lo que gastaste.
            </Text>
            <Button label="Escribirlo" onPress={() => setPhase({ kind: 'typing' })} />
          </Card>
        ) : null}

        {phase.kind === 'typing' ? (
          <Card style={{ gap: spacing.md }}>
            <TextField
              label="¿Qué gastaste o recibiste?"
              helperText="Puedes tocar el micrófono del teclado y dictarlo."
              value={typed}
              onChangeText={setTyped}
              placeholder="gasté 20 mil en almuerzo"
              autoFocus
              returnKeyType="done"
              onSubmitEditing={submitTyped}
            />
            <Button label="Registrar" onPress={submitTyped} disabled={!typed.trim()} />
            {speechSupported() ? (
              <Button label="Decirlo otra vez" variant="ghost" onPress={listen} />
            ) : null}
          </Card>
        ) : null}

        {phase.kind === 'done' && phase.outcome.kind === 'saved' ? (
          <Card style={{ gap: spacing.md }}>
            <Text variant="subtitle" accessibilityLiveRegion="polite">
              {phase.outcome.message}
            </Text>
            {phase.outcome.draft.note ? (
              <Text variant="body" color="inkMuted" numberOfLines={3}>
                {phase.outcome.draft.note}
              </Text>
            ) : null}
            <View style={[styles.row, { gap: spacing.sm }]}>
              <Button
                label="Deshacer"
                variant="secondary"
                onPress={() =>
                  phase.outcome.kind === 'saved' && handleUndo(phase.outcome.transactionId)
                }
                style={styles.flex}
              />
              <Button label="Listo" onPress={close} style={styles.flex} />
            </View>
          </Card>
        ) : null}

        {phase.kind === 'done' && phase.outcome.kind === 'needs-input' ? (
          <Card style={{ gap: spacing.md }}>
            <Text variant="body" color="inkMuted">
              Entendí: «{phase.outcome.draft.heard}»
            </Text>
            <Text variant="body">{MISSING_TEXT[phase.outcome.missing]}</Text>
            {speechSupported() ? <Button label="Decirlo otra vez" onPress={listen} /> : null}
            <Button
              label="Completar a mano"
              variant="secondary"
              onPress={() => router.replace(handEntryHref(phase.outcome.draft) as never)}
            />
          </Card>
        ) : null}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1, justifyContent: 'center' },
  center: { textAlign: 'center' },
  row: { flexDirection: 'row' },
  flex: { flex: 1 },
});
