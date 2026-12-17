import { router } from 'expo-router';
import { DownloadSimple } from 'phosphor-react-native';
import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useMovements } from '@/features/transactions/hooks';
import { useTheme } from '@/theme';
import {
  Button,
  Card,
  Chip,
  DateField,
  ScreenHeader,
  TerracotaBackdrop,
  Text,
} from '@/ui';

type ExportRange = 'month' | 'last_month' | 'quarter' | 'custom';

function computeRange(
  range: ExportRange,
  fromCustom: string | null,
  toCustom: string | null,
): { from?: string; to?: string } {
  const now = new Date();
  if (range === 'month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    return { from: start.toISOString(), to: end.toISOString() };
  }
  if (range === 'last_month') {
    const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const end = new Date(now.getFullYear(), now.getMonth(), 1);
    return { from: start.toISOString(), to: end.toISOString() };
  }
  if (range === 'quarter') {
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const start = new Date(end);
    start.setDate(start.getDate() - 90);
    return { from: start.toISOString(), to: end.toISOString() };
  }
  if (range === 'custom' && fromCustom && toCustom) {
    return {
      from: `${fromCustom}T00:00:00.000Z`,
      to: `${toCustom}T23:59:59.999Z`,
    };
  }
  return {};
}

export default function ExportDataScreen() {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const [range, setRange] = useState<ExportRange>('month');
  const [fromDate, setFromDate] = useState<string | null>(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [toDate, setToDate] = useState<string | null>(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [notice, setNotice] = useState<string | null>(null);

  const bounds = useMemo(
    () => computeRange(range, fromDate, toDate),
    [range, fromDate, toDate],
  );
  const groups = useMovements(bounds);
  const movementCount = useMemo(
    () => (groups ? groups.reduce((acc, g) => acc + g.items.length, 0) : 0),
    [groups],
  );

  const handleExport = () => {
    setNotice(
      `Listos ${movementCount} movimientos para exportar. Falta conectar el generador CSV sin internet del equipo de datos [L].`,
    );
  };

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
        <ScreenHeader title="Exportar datos" onBack={() => router.back()} />

        <Card style={{ gap: spacing.sm }}>
          <Text variant="heading">Archivo CSV sin internet</Text>
          <Text variant="body" color="inkMuted">
            Elige el rango de fechas para descargar tus movimientos en formato CSV compatible con Excel o Google Sheets.
          </Text>
        </Card>

        <Card style={{ gap: spacing.md }}>
          <Text variant="label" color="inkMuted">
            Rango de fechas
          </Text>
          <View style={[styles.chipsWrap, { gap: spacing.xs }]}>
            {(
              [
                ['month', 'Este mes'],
                ['last_month', 'Mes pasado'],
                ['quarter', 'Últimos 90 días'],
                ['custom', 'Personalizado'],
              ] as const
            ).map(([key, label]) => (
              <Chip
                key={key}
                label={label}
                selected={range === key}
                onPress={() => setRange(key)}
              />
            ))}
          </View>

          {range === 'custom' ? (
            <View style={{ gap: spacing.sm }}>
              <DateField label="Desde" value={fromDate} onChange={setFromDate} />
              <DateField label="Hasta" value={toDate} onChange={setToDate} />
            </View>
          ) : null}

          <Text variant="caption" color="inkMuted" tabularNums>
            Movimientos incluidos en el rango: {movementCount}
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
          label="Exportar CSV"
          size="lg"
          variant="primary"
          onPress={handleExport}
          icon={<DownloadSimple size={18} color={colors.onPrimary} />}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
});
