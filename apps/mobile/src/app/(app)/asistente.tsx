import { SUGGESTED_QUESTIONS } from '@numis/shared';
import { router } from 'expo-router';
import { ChatCircleDots, PaperPlaneRight } from 'phosphor-react-native';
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
  text: 'Hola. Pregúntame por tus gastos, ingresos, metas o cuánto puedes gastar hoy. Respondo al instante con tus propios datos.',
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
        <View style={{ paddingTop: insets.top + spacing.lg, paddingHorizontal: spacing.screen, gap: spacing.xs }}>
          <ScreenHeader title="Pregúntale a Numis" onBack={() => router.back()} />
          <View
            style={[
              styles.subtitlePill,
              {
                backgroundColor: colors.surface2,
                borderColor: colors.border,
                borderRadius: radii.chip,
              },
            ]}
          >
            <ChatCircleDots size={15} weight="duotone" color={colors.primary} />
            <Text variant="caption" color="inkMuted">
              Respuestas al instante con tus propios movimientos
            </Text>
          </View>
        </View>

        <ScrollView
          ref={scroll}
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: spacing.screen, gap: spacing.md }}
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
                    borderBottomRightRadius: 6,
                    paddingHorizontal: spacing.md,
                    paddingVertical: spacing.sm + 4,
                  },
                ]}
              >
                <Text variant="body" style={{ color: colors.onPrimary }}>
                  {m.text}
                </Text>
              </View>
            ) : (
              <View key={m.id} style={[styles.theirsRow, { gap: spacing.xs }]}>
                <View
                  style={[
                    styles.avatar,
                    {
                      backgroundColor: colors.surface2,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <ChatCircleDots size={16} weight="duotone" color={colors.primary} />
                </View>
                <Card
                  style={[
                    styles.theirs,
                    {
                      borderTopLeftRadius: 6,
                      paddingHorizontal: spacing.md,
                      paddingVertical: spacing.sm + 4,
                    },
                  ]}
                >
                  <Text variant="body" tabularNums>
                    {m.text}
                  </Text>
                </Card>
              </View>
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
                width: 34,
                height: 34,
                borderRadius: 17,
                backgroundColor: draft.trim() ? colors.primary : colors.surface2,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: !draft.trim() ? 0.55 : pressed ? 0.8 : 1,
                transform: [{ scale: pressed ? 0.95 : 1 }],
              })}
            >
              <PaperPlaneRight
                size={16}
                weight="fill"
                color={draft.trim() ? colors.onPrimary : colors.inkMuted}
              />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  subtitlePill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: StyleSheet.hairlineWidth,
  },
  mine: { alignSelf: 'flex-end', maxWidth: '82%' },
  theirsRow: { flexDirection: 'row', alignItems: 'flex-start', maxWidth: '92%' },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  theirs: { flex: 1 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 14,
    paddingRight: 8,
    borderWidth: StyleSheet.hairlineWidth,
    minHeight: 48,
    gap: 8,
  },
  input: { flex: 1, fontSize: 16, paddingVertical: 10 },
});
