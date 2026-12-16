import { router } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';

import { AuthShell } from '@/features/auth/AuthShell';
import { useAuthActions } from '@/features/auth/useAuthActions';
import { es } from '@/i18n/es';
import { useTheme } from '@/theme';
import { Button, Card, NumisLogo, Text, TextField, Toast, friendlyErrorMessage } from '@/ui';

export default function LoginScreen() {
  const { spacing } = useTheme();
  const { login } = useAuthActions();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState<string | undefined>();
  const [submitting, setSubmitting] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const handleSubmit = async () => {
    setFormError(undefined);
    setSubmitting(true);
    const result = await login({ identifier: identifier.trim(), password });
    setSubmitting(false);

    if (!result.ok) {
      setFormError(friendlyErrorMessage(result.message));
      return;
    }
    setToastMsg(es.auth.login.successToast);
  };

  return (
    <AuthShell title={es.auth.login.title} subtitle={es.auth.login.subtitle}>
      <NumisLogo size={52} />
      <Card style={{ gap: spacing.md }}>
        <TextField
          label={es.auth.login.identifierLabel}
          placeholder={es.auth.login.identifierPlaceholder}
          value={identifier}
          onChangeText={setIdentifier}
          autoCapitalize="none"
          autoCorrect={false}
          textContentType="username"
        />

        <TextField
          label={es.auth.login.passwordLabel}
          placeholder={es.auth.login.passwordPlaceholder}
          value={password}
          onChangeText={setPassword}
          isPassword
          textContentType="password"
        />

        {formError ? (
          <Text variant="caption" color="danger">
            {formError}
          </Text>
        ) : null}
      </Card>

      <View style={{ gap: spacing.sm }}>
        <Button
          label={submitting ? es.common.loading : es.auth.login.submit}
          variant="primary"
          disabled={submitting}
          onPress={() => void handleSubmit()}
        />
        <Button
          label={es.auth.login.forgotLink}
          variant="ghost"
          onPress={() => router.push('/(auth)/recuperar' as never)}
        />
        <Button
          label={es.auth.login.noAccountLink}
          variant="secondary"
          onPress={() => router.replace('/(auth)/registro' as never)}
        />
      </View>

      <Toast
        visible={toastMsg !== null}
        message={toastMsg ?? ''}
        onDismiss={() => setToastMsg(null)}
      />
    </AuthShell>
  );
}
