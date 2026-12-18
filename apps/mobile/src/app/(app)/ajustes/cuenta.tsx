import { router } from 'expo-router';
import { Trash } from 'phosphor-react-native';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuthActions } from '@/features/auth/useAuthActions';
import { useSession } from '@/features/auth/useSession';
import { useTheme } from '@/theme';
import {
  Button,
  Card,
  ConfirmSheet,
  ScreenHeader,
  TerracotaBackdrop,
  Text,
  TextField,
} from '@/ui';

export default function AccountScreen() {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const profile = useSession((s) => s.profile);
  const account = useAuthActions();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordNotice, setPasswordNotice] = useState<string | null>(null);

  const [usernameConfirm, setUsernameConfirm] = useState('');
  const [deleteSheetOpen, setDeleteSheetOpen] = useState(false);
  const [deleteNotice, setDeleteNotice] = useState<string | null>(null);

  const passwordValid = newPassword.length >= 8 && newPassword === confirmPassword;
  const expectedUsername = profile?.username ?? '';
  const canDelete =
    expectedUsername.length > 0 && usernameConfirm.trim() === expectedUsername;

  const handlePasswordChange = async () => {
    if (!currentPassword || !passwordValid) return;
    const res = await account.changePassword({ currentPassword, newPassword });
    if (res.ok) {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    }
    setPasswordNotice(res.ok ? 'Listo, cambiaste tu contraseña.' : res.message);
  };

  const handleDeleteAccount = async () => {
    setDeleteSheetOpen(false);
    // On success the session closes and the app goes back to the welcome screen.
    const res = await account.deleteAccount(usernameConfirm);
    if (!res.ok) setDeleteNotice(res.message);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <TerracotaBackdrop />
      {/* The password and delete fields must stay visible over the keyboard. */}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={{
          paddingTop: insets.top + spacing.lg,
          paddingBottom: insets.bottom + spacing.xxl,
          paddingHorizontal: spacing.screen,
          gap: spacing.lg,
        }}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader title="Cuenta" onBack={() => router.back()} />

        {/* Change password */}
        <Card style={{ gap: spacing.md }}>
          <Text variant="heading">Cambiar contraseña</Text>
          <TextField
            label="Contraseña actual"
            secureTextEntry
            value={currentPassword}
            onChangeText={setCurrentPassword}
          />
          <TextField
            label="Nueva contraseña"
            secureTextEntry
            value={newPassword}
            onChangeText={setNewPassword}
          />
          <Text variant="micro" color="inkMuted">
            Mínimo 8 caracteres
          </Text>
          <TextField
            label="Confirmar nueva contraseña"
            secureTextEntry
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            error={
              confirmPassword.length > 0 && newPassword !== confirmPassword
                ? 'Las contraseñas no coinciden'
                : undefined
            }
          />
          {passwordNotice ? (
            <Text variant="caption" color="inkMuted">
              {passwordNotice}
            </Text>
          ) : null}
          <Button
            label="Actualizar contraseña"
            variant="primary"
            disabled={!currentPassword || !passwordValid}
            onPress={() => void handlePasswordChange()}
          />
        </Card>

        {/* Delete account */}
        <Card style={{ gap: spacing.md }}>
          <Text variant="heading" color="danger">
            Eliminar cuenta
          </Text>
          <Text variant="body" color="inkMuted">
            Esta acción borrará todos tus movimientos, metas y bolsillos de forma permanente. Para continuar, escribe tu usuario ({expectedUsername ? `@${expectedUsername}` : 'usuario'}).
          </Text>
          <TextField
            label="Escribe tu usuario para confirmar"
            placeholder={expectedUsername || 'tu_usuario'}
            autoCapitalize="none"
            value={usernameConfirm}
            onChangeText={setUsernameConfirm}
          />
          {deleteNotice ? (
            <Text variant="caption" color="inkMuted">
              {deleteNotice}
            </Text>
          ) : null}
          <Button
            label="Eliminar mi cuenta"
            variant="destructive"
            disabled={!canDelete}
            onPress={() => setDeleteSheetOpen(true)}
            icon={<Trash size={18} color={colors.onPrimary} />}
          />
        </Card>
      </ScrollView>
      </KeyboardAvoidingView>

      <ConfirmSheet
        visible={deleteSheetOpen}
        title="¿Eliminar cuenta definitivamente?"
        description="No podremos recuperar tus movimientos ni tus metas después de confirmar."
        confirmLabel="Sí, eliminar cuenta"
        destructive
        onConfirm={() => void handleDeleteAccount()}
        onCancel={() => setDeleteSheetOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
