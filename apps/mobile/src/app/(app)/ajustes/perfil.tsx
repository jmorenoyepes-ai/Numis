import { router } from 'expo-router';
import { UserCircle } from 'phosphor-react-native';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSession } from '@/features/auth/useSession';
import { useTheme } from '@/theme';
import {
  Button,
  Card,
  ScreenHeader,
  TerracotaBackdrop,
  Text,
  TextField,
} from '@/ui';

export default function ProfileScreen() {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const profile = useSession((s) => s.profile);

  const [displayName, setDisplayName] = useState(profile?.display_name ?? '');
  const [username, setUsername] = useState(profile?.username ?? '');
  const [notice, setNotice] = useState<string | null>(null);

  const initials = (displayName || profile?.display_name || 'N')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('');

  const handleSave = () => {
    setNotice(
      'Cambios guardados en vista previa. Falta conectar el guardado de perfil con el equipo de datos [L].',
    );
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <TerracotaBackdrop />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingTop: insets.top + spacing.lg,
          paddingBottom: insets.bottom + spacing.xxl,
          paddingHorizontal: spacing.screen,
          gap: spacing.lg,
        }}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader title="Perfil" onBack={() => router.back()} />

        <Card style={[styles.avatarCard, { gap: spacing.sm }]}>
          <View
            style={[
              styles.avatarCircle,
              { backgroundColor: profile?.avatar_color || colors.primarySoft },
            ]}
          >
            {initials ? (
              <Text variant="title" color="onPrimary">
                {initials}
              </Text>
            ) : (
              <UserCircle size={32} color={colors.onPrimary} />
            )}
          </View>
          <Text variant="caption" color="inkMuted">
            Tu avatar se sincroniza entre dispositivos
          </Text>
        </Card>

        <Card style={{ gap: spacing.md }}>
          <TextField
            label="Nombre"
            value={displayName}
            onChangeText={setDisplayName}
            placeholder="Tu nombre"
          />
          <TextField
            label="Usuario"
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
            placeholder="tu_usuario"
          />
          <TextField
            label="Correo electrónico (solo lectura)"
            value="Asociado a tu cuenta"
            editable={false}
          />
          <Text variant="micro" color="inkMuted">
            El correo de acceso se consulta desde la sesión [L].
          </Text>
        </Card>

        {notice ? (
          <Card style={{ backgroundColor: colors.surface2 }}>
            <Text variant="caption" color="inkMuted">
              {notice}
            </Text>
          </Card>
        ) : null}

        <Button
          label="Guardar cambios"
          size="lg"
          variant="primary"
          disabled={!displayName.trim() || !username.trim()}
          onPress={handleSave}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  avatarCard: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  avatarCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
