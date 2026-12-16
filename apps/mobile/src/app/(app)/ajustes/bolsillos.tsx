import { formatCOP } from '@numis/shared';
import { router } from 'expo-router';
import { Archive, ArrowLeft, ArrowsLeftRight, PencilSimple, Plus, Wallet } from 'phosphor-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useQuickAddModal } from '@/features/transactions/QuickAddContext';
import { usePockets } from '@/features/transactions/hooks';
import { es } from '@/i18n/es';
import { useTheme } from '@/theme';
import { Button, Card, Chip, Sheet, Skeleton, TerracotaBackdrop, Text, TextField } from '@/ui';

export default function PocketsScreen() {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const { pockets, create, update, archive, transfer, nameTaken } = usePockets({ includeArchived: true });
  const { showUndoToast } = useQuickAddModal();

  const [createOpen, setCreateOpen] = useState(false);
  const [editingPocketId, setEditingPocketId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [initialStr, setInitialStr] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);

  const [transferOpen, setTransferOpen] = useState(false);
  const [fromId, setFromId] = useState<string | null>(null);
  const [toId, setToId] = useState<string | null>(null);
  const [transferAmountStr, setTransferAmountStr] = useState('');
  const [transferError, setTransferError] = useState<string | null>(null);

  const activePockets = (pockets ?? []).filter((p) => !p.archived_at);
  const archivedPockets = (pockets ?? []).filter((p) => Boolean(p.archived_at));
  const duplicateName = name.trim().length > 0 && nameTaken(name.trim(), editingPocketId ?? undefined);

  const handleCreateOrUpdate = () => {
    if (!name.trim() || duplicateName) return;
    try {
      if (editingPocketId) {
        update(editingPocketId, { name: name.trim() });
      } else {
        create({
          name: name.trim(),
          kind: 'bank',
          icon: 'Wallet',
          color: '#B5562F',
          initial_balance: Number(initialStr.replaceAll(/\D/g, '')) || 0,
        });
      }
      setName('');
      setInitialStr('');
      setEditingPocketId(null);
      setCreateError(null);
      setCreateOpen(false);
    } catch (e) {
      setCreateError(e instanceof Error ? e.message : 'No se pudo guardar');
    }
  };

  const handleTransfer = () => {
    const f = fromId ?? activePockets[0]?.id;
    const t = toId ?? activePockets[1]?.id;
    const amount = Number(transferAmountStr.replaceAll(/\D/g, '')) || 0;
    if (!f || !t || f === t) {
      setTransferError(es.settings.pockets.samePocketError);
      return;
    }
    if (amount <= 0) return;
    try {
      const res = transfer({ fromPocketId: f, toPocketId: t, amount });
      setTransferAmountStr('');
      setTransferError(null);
      setTransferOpen(false);
      showUndoToast(res.message, () => undefined);
    } catch (e) {
      setTransferError(e instanceof Error ? e.message : 'No se pudo transferir');
    }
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
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          style={[styles.backBtn, { gap: spacing.xs }]}
        >
          <ArrowLeft size={20} color={colors.ink} />
          <Text variant="title">{es.settings.pockets.title}</Text>
        </Pressable>

        <View style={[styles.actionsRow, { gap: spacing.sm }]}>
          <Button
            label={es.settings.pockets.newBtn}
            variant="primary"
            onPress={() => {
              setEditingPocketId(null);
              setName('');
              setInitialStr('');
              setCreateOpen(true);
            }}
            icon={<Plus size={18} color={colors.onPrimary} />}
            style={styles.flexBtn}
          />
          {activePockets.length >= 2 ? (
            <Button
              label={es.settings.pockets.transferBtn}
              variant="secondary"
              onPress={() => {
                setFromId(activePockets[0]?.id ?? null);
                setToId(activePockets[1]?.id ?? null);
                setTransferOpen(true);
              }}
              icon={<ArrowsLeftRight size={18} color={colors.ink} />}
              style={styles.flexBtn}
            />
          ) : null}
        </View>

        {pockets === undefined ? (
          <Card style={{ gap: spacing.sm }}>
            <Skeleton height={48} />
            <Skeleton height={48} />
          </Card>
        ) : (
          <Card style={{ gap: spacing.sm }}>
            {activePockets.map((p) => (
              <View key={p.id} style={styles.row}>
                <View style={[styles.rowLeft, { gap: spacing.sm }]}>
                  <Wallet size={20} weight="duotone" color={colors.primary} />
                  <View>
                    <Text variant="label">{p.name}</Text>
                    <Text variant="caption" color="inkMuted" tabularNums>
                      {formatCOP(p.balance)}
                    </Text>
                  </View>
                </View>

                <View style={[styles.rowLeft, { gap: spacing.sm }]}>
                  <Pressable
                    onPress={() => {
                      setEditingPocketId(p.id);
                      setName(p.name);
                      setCreateError(null);
                      setCreateOpen(true);
                    }}
                    hitSlop={8}
                  >
                    <PencilSimple size={18} color={colors.inkMuted} />
                  </Pressable>
                  <Pressable onPress={() => archive(p.id, true)} hitSlop={8}>
                    <Archive size={18} color={colors.inkMuted} />
                  </Pressable>
                </View>
              </View>
            ))}

            {archivedPockets.map((p) => (
              <View key={p.id} style={[styles.row, { opacity: 0.6 }]}>
                <View style={[styles.rowLeft, { gap: spacing.sm }]}>
                  <Wallet size={20} weight="regular" color={colors.inkMuted} />
                  <View>
                    <Text variant="label">{p.name}</Text>
                    <Text variant="caption" color="inkMuted">
                      Archivado
                    </Text>
                  </View>
                </View>
                <Pressable onPress={() => archive(p.id, false)} hitSlop={8}>
                  <Text variant="caption" color="primary">
                    {es.settings.pockets.unarchiveBtn}
                  </Text>
                </Pressable>
              </View>
            ))}
          </Card>
        )}
      </ScrollView>

      {/* New / Edit Pocket Sheet */}
      <Sheet visible={createOpen} onClose={() => setCreateOpen(false)}>
        <View style={{ gap: spacing.md }}>
          <Text variant="heading">
            {editingPocketId ? 'Editar bolsillo' : es.settings.pockets.newBtn}
          </Text>
          <TextField
            label={es.settings.pockets.nameLabel}
            placeholder={es.settings.pockets.namePlaceholder}
            value={name}
            onChangeText={setName}
            error={duplicateName ? es.settings.pockets.nameTaken(name.trim()) : createError ?? undefined}
          />
          {!editingPocketId ? (
            <TextField
              label={es.settings.pockets.initialLabel}
              placeholder="0"
              keyboardType="number-pad"
              value={initialStr}
              onChangeText={(t) => setInitialStr(t.replaceAll(/\D/g, '').slice(0, 12))}
            />
          ) : null}
          <Button
            label={es.settings.pockets.saveBtn}
            variant="primary"
            disabled={!name.trim() || duplicateName}
            onPress={handleCreateOrUpdate}
          />
        </View>
      </Sheet>

      {/* Transfer Sheet */}
      <Sheet visible={transferOpen} onClose={() => setTransferOpen(false)}>
        <View style={{ gap: spacing.md }}>
          <Text variant="heading">{es.settings.pockets.transferTitle}</Text>
          <Text variant="label" color="inkMuted">
            {es.settings.pockets.fromLabel}
          </Text>
          <View style={[styles.chipsWrap, { gap: spacing.xs }]}>
            {activePockets.map((p) => (
              <Chip
                key={p.id}
                label={p.name}
                selected={p.id === fromId}
                onPress={() => {
                  setFromId(p.id);
                  setTransferError(null);
                }}
              />
            ))}
          </View>

          <Text variant="label" color="inkMuted">
            {es.settings.pockets.toLabel}
          </Text>
          <View style={[styles.chipsWrap, { gap: spacing.xs }]}>
            {activePockets.map((p) => (
              <Chip
                key={p.id}
                label={p.name}
                selected={p.id === toId}
                onPress={() => {
                  setToId(p.id);
                  setTransferError(null);
                }}
              />
            ))}
          </View>

          <TextField
            label={es.settings.pockets.amountLabel}
            placeholder="0"
            keyboardType="number-pad"
            value={transferAmountStr}
            onChangeText={(t) => setTransferAmountStr(t.replaceAll(/\D/g, '').slice(0, 12))}
            error={transferError ?? undefined}
          />

          <Button
            label={es.settings.pockets.confirmTransferBtn}
            variant="primary"
            disabled={(Number(transferAmountStr) || 0) <= 0}
            onPress={handleTransfer}
          />
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionsRow: {
    flexDirection: 'row',
  },
  flexBtn: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
});
