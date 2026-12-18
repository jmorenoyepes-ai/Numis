import { formatCOP } from '@numis/shared';
import { router } from 'expo-router';
import { Archive, ArrowsLeftRight, PencilSimple, Plus, Trash, Wallet } from 'phosphor-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { connectionLabel } from '@/features/bank/service';
import { useQuickAddModal } from '@/features/transactions/QuickAddContext';
import { usePockets } from '@/features/transactions/hooks';
import { es } from '@/i18n/es';
import { useTheme } from '@/theme';
import {
  AmountField,
  Button,
  Card,
  Chip,
  ConfirmSheet,
  EmptyState,
  ListRow,
  ScreenHeader,
  Sheet,
  Skeleton,
  TerracotaBackdrop,
  Text,
  TextField,
  friendlyErrorMessage,
  usePrivacy,
} from '@/ui';

type PocketKind = 'bank' | 'digital_wallet' | 'cash' | 'other';

const KINDS: readonly { value: PocketKind; label: string }[] = [
  { value: 'bank', label: 'Banco' },
  { value: 'digital_wallet', label: 'Billetera digital' },
  { value: 'cash', label: 'Efectivo' },
  { value: 'other', label: 'Otro' },
];

const KIND_ICON: Record<PocketKind, string> = {
  bank: 'Bank',
  digital_wallet: 'DeviceMobile',
  cash: 'Wallet',
  other: 'Wallet',
};

export default function PocketsScreen() {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const { pockets, create, update, archive, remove, canDelete, transfer, nameTaken } = usePockets({
    includeArchived: true,
  });
  const { showUndoToast } = useQuickAddModal();
  const hidden = usePrivacy((s) => s.hidden);

  const [createOpen, setCreateOpen] = useState(false);
  const [editingPocketId, setEditingPocketId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [initialBalance, setInitialBalance] = useState(0);
  // HU-92: the simulated bank form only opens for bank pockets.
  const [kind, setKind] = useState<PocketKind>('bank');
  const [createError, setCreateError] = useState<string | null>(null);

  const [transferOpen, setTransferOpen] = useState(false);
  const [fromId, setFromId] = useState<string | null>(null);
  const [toId, setToId] = useState<string | null>(null);
  const [transferAmount, setTransferAmount] = useState(0);
  const [transferError, setTransferError] = useState<string | null>(null);

  const [archiveTargetId, setArchiveTargetId] = useState<string | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const activePockets = (pockets ?? []).filter((p) => !p.archived_at);
  const archivedPockets = (pockets ?? []).filter((p) => Boolean(p.archived_at));
  const duplicateName =
    name.trim().length > 0 && nameTaken(name.trim(), editingPocketId ?? undefined);

  const handleCreateOrUpdate = () => {
    if (!name.trim() || duplicateName) return;
    try {
      let connectId: string | null = null;
      if (editingPocketId) {
        update(editingPocketId, { name: name.trim() });
      } else {
        const created = create({
          name: name.trim(),
          kind,
          icon: KIND_ICON[kind],
          color: '#B5562F',
          initial_balance: initialBalance,
        });
        if (kind === 'bank') connectId = created.id;
      }
      setName('');
      setInitialBalance(0);
      setEditingPocketId(null);
      setCreateError(null);
      setCreateOpen(false);
      // The pocket already exists offline; connecting it is optional ("Ahora no").
      if (connectId) router.push(`/(app)/ajustes/conectar-banco?bolsillo=${connectId}` as never);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'No se pudo guardar';
      setCreateError(friendlyErrorMessage(msg) ?? msg);
    }
  };

  const handleTransfer = () => {
    const f = fromId ?? activePockets[0]?.id;
    const t = toId ?? activePockets[1]?.id;
    if (!f || !t || f === t) {
      setTransferError(es.settings.pockets.samePocketError);
      return;
    }
    if (transferAmount <= 0) return;
    try {
      const res = transfer({ fromPocketId: f, toPocketId: t, amount: transferAmount });
      setTransferAmount(0);
      setTransferError(null);
      setTransferOpen(false);
      showUndoToast(res.message, () => undefined);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'No se pudo transferir';
      setTransferError(friendlyErrorMessage(msg) ?? msg);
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
        <ScreenHeader title={es.settings.pockets.title} onBack={() => router.back()} />

        <View style={[styles.actionsRow, { gap: spacing.sm }]}>
          <Button
            label={es.settings.pockets.newBtn}
            variant="primary"
            onPress={() => {
              setEditingPocketId(null);
              setName('');
              setInitialBalance(0);
              setKind('bank');
              setCreateError(null);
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
                setTransferAmount(0);
                setTransferError(null);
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
        ) : activePockets.length === 0 ? (
          <EmptyState
            icon={<Wallet size={28} color={colors.primary} />}
            title="Sin bolsillos activos"
            description="Crea tu primer bolsillo para organizar tu efectivo, cuentas o billeteras."
            actionLabel={es.settings.pockets.newBtn}
            onAction={() => setCreateOpen(true)}
          />
        ) : (
          <Card style={{ gap: spacing.xs, paddingVertical: spacing.xs }}>
            {activePockets.map((p) => (
              <ListRow
                key={p.id}
                left={<Wallet size={18} weight="duotone" color={colors.primary} />}
                title={p.name}
                subtitle={[hidden ? '••••••' : formatCOP(p.balance), connectionLabel(p)].filter(Boolean).join(' · ')}
                right={
                  <View style={[styles.rowLeft, { gap: spacing.sm }]}>
                    {p.kind === 'bank' && !p.linked_at ? (
                      <Pressable
                        onPress={() => router.push(`/(app)/ajustes/conectar-banco?bolsillo=${p.id}` as never)}
                        hitSlop={8}
                        accessibilityRole="button"
                        accessibilityLabel={`Conectar ${p.name} con tu banco`}
                      >
                        <Text variant="caption" color="primary">
                          Conectar
                        </Text>
                      </Pressable>
                    ) : null}
                    <Pressable
                      onPress={() => {
                        setEditingPocketId(p.id);
                        setName(p.name);
                        setCreateError(null);
                        setCreateOpen(true);
                      }}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel={`Editar ${p.name}`}
                    >
                      <PencilSimple size={16} color={colors.inkMuted} />
                    </Pressable>
                    {activePockets.length > 1 ? (
                      canDelete(p.id) ? (
                        <Pressable
                          onPress={() => setDeleteTargetId(p.id)}
                          hitSlop={8}
                          accessibilityRole="button"
                          accessibilityLabel={`Eliminar ${p.name}`}
                        >
                          <Trash size={16} color={colors.danger} />
                        </Pressable>
                      ) : (
                        <Pressable
                          onPress={() => setArchiveTargetId(p.id)}
                          hitSlop={8}
                          accessibilityRole="button"
                          accessibilityLabel={`Archivar ${p.name}`}
                        >
                          <Archive size={16} color={colors.inkMuted} />
                        </Pressable>
                      )
                    ) : null}
                  </View>
                }
              />
            ))}
          </Card>
        )}

        {archivedPockets.length > 0 ? (
          <Card style={{ gap: spacing.sm }}>
            <Text variant="label" color="inkMuted">
              Archivados
            </Text>
            {archivedPockets.map((p) => (
              <ListRow
                key={p.id}
                title={p.name}
                subtitle={hidden ? '••••••' : formatCOP(p.balance)}
                right={
                  <Pressable onPress={() => archive(p.id, false)} hitSlop={8}>
                    <Text variant="caption" color="primary">
                      Reactivar
                    </Text>
                  </Pressable>
                }
              />
            ))}
          </Card>
        ) : null}
      </ScrollView>

      <Sheet visible={createOpen} onClose={() => setCreateOpen(false)}>
        <View style={{ gap: spacing.md }}>
          <Text variant="heading">
            {editingPocketId ? 'Editar bolsillo' : 'Nuevo bolsillo'}
          </Text>
          <TextField
            label={es.settings.pockets.nameLabel}
            placeholder={es.settings.pockets.namePlaceholder}
            value={name}
            onChangeText={setName}
            error={
              duplicateName
                ? 'Ya existe un bolsillo con ese nombre'
                : createError ?? undefined
            }
          />
          {!editingPocketId ? (
            <View style={[styles.chipsWrap, { gap: spacing.xs }]}>
              {KINDS.map((k) => (
                <Chip key={k.value} label={k.label} selected={kind === k.value} onPress={() => setKind(k.value)} />
              ))}
            </View>
          ) : null}
          {!editingPocketId && kind === 'bank' ? (
            <Text variant="caption" color="inkMuted">
              Después podrás conectarlo con tu banco (simulado) con un código que te llega al correo.
            </Text>
          ) : null}
          {!editingPocketId ? (
            <AmountField
              label="Saldo inicial"
              value={initialBalance}
              onChangeValue={setInitialBalance}
            />
          ) : null}
          <Button
            label={es.settings.pockets.saveBtn}
            size="lg"
            variant="primary"
            disabled={!name.trim() || duplicateName}
            onPress={handleCreateOrUpdate}
          />
        </View>
      </Sheet>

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
                onPress={() => setFromId(p.id)}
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
                onPress={() => setToId(p.id)}
              />
            ))}
          </View>
          <AmountField
            label={es.settings.pockets.amountLabel}
            value={transferAmount}
            onChangeValue={setTransferAmount}
            error={transferError ?? undefined}
          />
          <Button
            label={es.settings.pockets.confirmTransferBtn}
            size="lg"
            variant="primary"
            disabled={transferAmount <= 0}
            onPress={handleTransfer}
          />
        </View>
      </Sheet>

      <ConfirmSheet
        visible={archiveTargetId !== null}
        title="¿Archivar bolsillo?"
        description="Este bolsillo tiene saldo o movimientos. Archívalo para guardar tu historia."
        confirmLabel="Archivar"
        destructive
        onConfirm={() => {
          if (archiveTargetId) {
            archive(archiveTargetId, true);
          }
          setArchiveTargetId(null);
        }}
        onCancel={() => setArchiveTargetId(null)}
      />

      <ConfirmSheet
        visible={deleteTargetId !== null}
        title="¿Eliminar bolsillo?"
        description="Este bolsillo nunca se usó y se eliminará permanentemente."
        confirmLabel="Eliminar"
        destructive
        onConfirm={() => {
          if (deleteTargetId) {
            try {
              remove(deleteTargetId);
            } catch {
              setArchiveTargetId(deleteTargetId);
            }
          }
          setDeleteTargetId(null);
        }}
        onCancel={() => setDeleteTargetId(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  actionsRow: {
    flexDirection: 'row',
  },
  flexBtn: {
    flex: 1,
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
