import { router } from 'expo-router';
import { ShieldCheck } from 'phosphor-react-native';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme';
import { Card, ScreenHeader, TerracotaBackdrop, Text } from '@/ui';

export default function PrivacyPolicyScreen() {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <TerracotaBackdrop />
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + spacing.lg,
          paddingBottom: insets.bottom + spacing.xxl,
          paddingHorizontal: spacing.screen,
          gap: spacing.lg,
        }}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader title="Privacidad y datos" onBack={() => router.back()} />

        <Card style={{ gap: spacing.sm }}>
          <View style={[styles.row, { gap: spacing.sm }]}>
            <ShieldCheck size={22} weight="duotone" color={colors.primary} />
            <Text variant="heading">Tratamiento de datos (Ley 1581)</Text>
          </View>
          <Text variant="body" color="inkMuted">
            Espacio reservado para la política oficial de tratamiento de datos personales de Numis (Ley 1581 de 2012). Solicitar el texto legal aprobado al equipo antes de publicar.
          </Text>
        </Card>

        <Card style={{ gap: spacing.sm }}>
          <Text variant="label" color="inkMuted">
            1. Responsable del tratamiento
          </Text>
          <Text variant="body" color="inkMuted">
            [Por definir con el equipo: razón social, correo de contacto y canal de peticiones.]
          </Text>
        </Card>

        <Card style={{ gap: spacing.sm }}>
          <Text variant="label" color="inkMuted">
            2. Finalidad y derechos del titular
          </Text>
          <Text variant="body" color="inkMuted">
            [Por definir con el equipo: detalle de acceso, rectificación, supresión y exportación de datos financieros.]
          </Text>
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
