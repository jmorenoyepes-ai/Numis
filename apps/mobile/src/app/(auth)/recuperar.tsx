import { router } from 'expo-router';
import { CheckCircle } from 'phosphor-react-native';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AuthShell } from '@/features/auth/AuthShell';
import { useAuthActions } from '@/features/auth/useAuthActions';
import { es } from '@/i18n/es';
import { useTheme } from '@/theme';
import { Button, Card, ScreenHeader, Text, TextField, friendlyErrorMessage } from '@/ui';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RecoverScreen() {
  const { colors, spacing } = useTheme();
  const { recover } = useAuthActions();

  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const trimmedEmail = email.trim();
  const isValidEmail = EMAIL_REGEX.test(trimmedEmail);

  const handleSubmit = async () => {
    if (!isValidEmail) {
      setError('Escribe un correo electrónico válido');
      return;
    }
    setError(undefined);
    setSubmitting(true);
    const result = await recover(trimmedEmail);
    setSubmitting(false);

    if (!result.ok) {
      setError(friendlyErrorMessage(result.message));
      return;
    }
    setSent(true);
  };

  return (
    <AuthShell showBack={false}>
      <ScreenHeader
        title={es.auth.recover.title}
        onBack={() =>
          router.canGoBack() ? router.back() : router.replace('/(auth)/login' as never)
        }
      />
      <Text variant="body" color="inkMuted">
        {es.auth.recover.subtitle}
      </Text>

      <Card style={{ gap: spacing.md }}>
        <TextField
          label={es.auth.recover.emailLabel}
          placeholder={es.auth.recover.emailPlaceholder}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="emailAddress"
          error={error}
        />

        {sent ? (
          <View style={[styles.sentRow, { gap: spacing.xs }]}>
            <CheckCircle size={18} weight="duotone" color={colors.income} />
            <Text variant="body" color="income" style={styles.flexOne}>
              {es.auth.recover.sentMessage}
            </Text>
          </View>
        ) : null}
      </Card>

      <View style={{ gap: spacing.sm }}>
        <Button
          label={es.auth.recover.submit}
          variant="primary"
          size="lg"
          loading={submitting}
          disabled={!isValidEmail || sent}
          onPress={() => void handleSubmit()}
        />

        <Button
          label={es.auth.recover.backToLogin}
          variant="ghost"
          size="md"
          onPress={() => router.replace('/(auth)/login' as never)}
        />
      </View>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  sentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  flexOne: {
    flex: 1,
  },
});
