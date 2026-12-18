import { SUGGESTED_QUESTIONS } from '@numis/shared';
import { router } from 'expo-router';
import { PaperPlaneRight } from 'phosphor-react-native';
import React, { useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAssistant } from '@/features/assistant/hooks';
import { useTheme } from '@/theme';
import { Card, Chip, ScreenHeader, TerracotaBackdrop, Text } from '@/ui';

/*
 * "Pregúntale a Numis" (HU-90, RF-ASK-01/02). Functional screen by L, for D to restyle.
 * Rules, not AI: free, instant and offline. Answers come from SQLite (features/assistant).
 */

interface Message {
  id: number;
  from: 'me' | 'numis';
  text: string;
}

const WELCOME: Message = {
  id: 0,
  from: 'numis',
  text: 'Hola 👋 Pregúntame por tus gastos, ingresos, metas o cuánto puedes gastar hoy. Respondo al instante y sin internet.',
};

export default function AssistantScreen() {
  const { colors, spacing, radii } = useTheme();
  const insets = useSafeAreaInsets();
  const { ready, ask } = useAssistant();
  const [messages, setMessages] = useState<Message[]>([WELCOME]);
  const [suggestions, setSuggestions] = useState<string[]>(SUGGESTED_QUESTIONS.slice(0, 4));
  const [draft, setDraft] = useState('');
  const scroll = useRef<ScrollViewInstance>(null);
  const nextId = useRef(1);

  // When the keyboard opens, keep the last answer and the text field in sight.
  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidShow', () =>
      scroll.current?.scrollToEnd({ animated: true }),
    );
    return () => sub.remove();
  }, []);

  const send = (question: string) => {
    const text = question.trim();
    if (!text || !ready) return;
    const answer = ask(text);
    if (!answer) return;
    const me = { id: nextId.current++, from: 'me' as const, text };
    const reply = { id: nextId.current++, from: 'numis' as const, text: answer.text };
    // Keep the conversation short: it is a quick question, not a chat history.
    setMessages((prev) => [...prev, me, reply].slice(-30));
    setSuggestions(
      answer.suggestions.length > 0 ? answer.suggestions : SUGGESTED_QUESTIONS.slice(0, 4),
    );
    setDraft('');
    requestAnimationFrame(() => scroll.current?.scrollToEnd({ animated: true }));
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <TerracotaBackdrop />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={{ paddingTop: insets.top + spacing.lg, paddingHorizontal: spacing.screen }}>
          <ScreenHeader title="Pregúntale a Numis" onBack={() => router.back()} />
          <Text variant="caption" color="inkMuted">
            Sin IA y sin internet: responde con tus propios datos.
          </Text>
        </View>

        <ScrollView
          ref={scroll}
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: spacing.screen, gap: spacing.sm }}
          keyboardShouldPersistTaps="handled"
        >
          {messages.map((m) =>
            m.from === 'me' ? (
              <View
                key={m.id}
                style={[
                  styles.mine,
                  {
                    backgroundColor: colors.primary,
                    borderRadius: radii.card,
                    padding: spacing.md,
                  },
                ]}
              >
                <Text variant="body" style={{ color: colors.onPrimary }}>
                  {m.text}
                </Text>
              </View>
            ) : (
              <Card key={m.id} style={styles.theirs}>
                <Text variant="body" tabularNums>
                  {m.text}
                </Text>
              </Card>
            ),
          )}
        </ScrollView>

        <View
          style={{
            paddingHorizontal: spacing.screen,
            paddingBottom: insets.bottom + spacing.md,
            gap: spacing.sm,
          }}
        >
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ gap: spacing.xs }}
          >
            {suggestions.map((s) => (
              <Chip key={s} label={s} onPress={() => send(s)} />
            ))}
          </ScrollView>
          <View
            style={[
              styles.inputRow,
              {
                backgroundColor: colors.surface,
                borderRadius: radii.chip,
                borderColor: colors.border,
              },
            ]}
          >
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Escribe tu pregunta…"
              placeholderTextColor={colors.inkMuted}
              onSubmitEditing={() => send(draft)}
              returnKeyType="send"
              maxLength={120}
              accessibilityLabel="Tu pregunta"
              style={[styles.input, { color: colors.ink }]}
            />
            <Pressable
              onPress={() => send(draft)}
              disabled={!draft.trim()}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Preguntar"
              style={({ pressed }) => ({
                opacity: !draft.trim() ? 0.4 : pressed ? 0.7 : 1,
                transform: [{ scale: pressed ? 0.96 : 1 }],
              })}
            >
              <PaperPlaneRight size={22} weight="fill" color={colors.primary} />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  mine: { alignSelf: 'flex-end', maxWidth: '85%' },
  theirs: { alignSelf: 'flex-start', maxWidth: '92%' },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    borderWidth: StyleSheet.hairlineWidth,
    minHeight: 48,
    gap: 8,
  },
  input: { flex: 1, fontSize: 16, paddingVertical: 10 },
});
