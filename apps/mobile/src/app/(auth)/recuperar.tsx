import { router } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';

import { AuthShell } from '@/features/auth/AuthShell';
import { useAuthActions } from '@/features/auth/useAuthActions';
import { es } from '@/i18n/es';
import { useTheme } from '@/theme';
import { Button, Card, Text, TextField, friendlyErrorMessage } from '@/ui';

export default function RecoverScreen() {
  const { spacing } = useTheme();
  const { recover } = useAuthActions();

  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    setError(undefined);
    setSubmitting(true);
    const result = await recover(email.trim());
    setSubmitting(false);

    if (!result.ok) {
      setError(friendlyErrorMessage(result.message));
      return;
    }
    setSent(true);
  };

  return (
    <AuthShell title={es.auth.recover.title} subtitle={es.auth.recover.subtitle}>
      <Card style={{ gap: spacing.md }}>
        {sent ? (
          <Text variant="body" color="income">
            {es.auth.recover.sentMessage}
          </Text>
        ) : (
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
        )}
      </Card>

      <View style={{ gap: spacing.sm }}>
        {!sent ? (
          <Button
            label={submitting ? es.common.loading : es.auth.recover.submit}
            variant="primary"
            disabled={submitting}
            onPress={() => void handleSubmit()}
          />
        ) : null}
        <Button
          label={es.auth.recover.backToLogin}
          variant={sent ? 'primary' : 'ghost'}
          onPress={() => router.replace('/(auth)/login' as never)}
        />
      </View>
    </AuthShell>
  );
}
