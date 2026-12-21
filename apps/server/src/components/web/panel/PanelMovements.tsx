'use client';

import { formatCOP, MAX_AMOUNT, type Category, type Pocket, type Transaction } from '@numis/shared';
import React, { useMemo, useState } from 'react';

import type { NumisData } from '@/components/web/useNumisData';
import type { QuickKind } from './PanelOverview';
import { groupMovementsByDay, MOVEMENTS_PAGE, parseAmountInput } from './panelData';

interface PanelMovementsProps {
  data: Pick<NumisData, 'addMovement' | 'updateMovement' | 'deleteMovement'>;
  transactions: readonly Transaction[];
  /** Categorías sin archivar (para el formulario). */
  categories: readonly Category[];
  /** Bolsillos sin archivar (para el formulario). */
  pockets: readonly Pocket[];
  catById: ReadonlyMap<string, Category>;
  pocketById: ReadonlyMap<string, Pocket>;
  pocketFilter: string | undefined;
  hidden: boolean;
  now: Date;
  /** Tipo con que abre el formulario (botones "+ Gasto", "+ Ingreso" del resumen). */
  initialKind: QuickKind;
}

const ellipsis: React.CSSProperties = {
  minWidth: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
};

/** Pestaña "Movimientos" del panel (HU-72): anotar, editar, buscar y borrar. */
export function PanelMovements({
  data,
  transactions,
  categories,
  pockets,
  catById,
  pocketById,
  pocketFilter,
  hidden,
  now,
  initialKind,
}: PanelMovementsProps) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'expense' | 'income' | 'transfer'>('all');
  const [shown, setShown] = useState(MOVEMENTS_PAGE);

  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [newAmount, setNewAmount] = useState('');
  const [newNote, setNewNote] = useState('');
  const [newKind, setNewKind] = useState<QuickKind>(initialKind);
  const [newCategoryId, setNewCategoryId] = useState('');
  const [newPocketId, setNewPocketId] = useState('');
  const [newToPocketId, setNewToPocketId] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (pocketFilter && tx.pocket_id !== pocketFilter) return false;
      if (!q) return true;
      const cat = tx.category_id ? (catById.get(tx.category_id)?.name ?? '') : '';
      const pocket = pocketById.get(tx.pocket_id)?.name ?? '';
      return (
        (tx.note ?? '').toLowerCase().includes(q) ||
        cat.toLowerCase().includes(q) ||
        pocket.toLowerCase().includes(q)
      );
    });
  }, [transactions, typeFilter, pocketFilter, search, catById, pocketById]);

  // Miles de filas a la vez traban el navegador: se dibujan de a MOVEMENTS_PAGE.
  const groups = useMemo(
    () => groupMovementsByDay(filtered.slice(0, shown), now),
    [filtered, shown, now],
  );

  const formCategories = newKind === 'transfer' ? [] : categories.filter((c) => c.kind === newKind);
  const formCategoryId = formCategories.some((c) => c.id === newCategoryId)
    ? newCategoryId
    : (formCategories[0]?.id ?? '');
  const formPocketId = pockets.some((p) => p.id === newPocketId)
    ? newPocketId
    : (pockets[0]?.id ?? '');
  const formToPocketId = pockets.some((p) => p.id === newToPocketId && p.id !== formPocketId)
    ? newToPocketId
    : (pockets.find((p) => p.id !== formPocketId)?.id ?? '');

  const resetForm = () => {
    setEditingTx(null);
    setNewAmount('');
    setNewNote('');
    setFormError(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseAmountInput(newAmount, MAX_AMOUNT);
    if (amount === null) {
      setFormError(`Escribe un monto entre $ 1 y ${formatCOP(MAX_AMOUNT)}.`);
      return;
    }
    if (!formPocketId) {
      setFormError('Primero crea un bolsillo en "Metas y bolsillos".');
      return;
    }
    if (newKind === 'transfer' && (!formToPocketId || formToPocketId === formPocketId)) {
      setFormError('Para transferir necesitas dos bolsillos distintos.');
      return;
    }
    setFormError(null);
    const ok = editingTx
      ? await data.updateMovement({
          ...editingTx,
          type: newKind,
          amount,
          pocket_id: formPocketId,
          to_pocket_id: newKind === 'transfer' ? formToPocketId : null,
          category_id: newKind === 'transfer' ? null : formCategoryId || null,
          note: newNote.trim() || null,
        })
      : await data.addMovement({
          type: newKind,
          amount,
          pocketId: formPocketId,
          toPocketId: newKind === 'transfer' ? formToPocketId : null,
          categoryId: newKind === 'transfer' ? null : formCategoryId || null,
          note: newNote.trim() || null,
        });
    if (ok) resetForm();
  };

  const startEdit = (tx: Transaction) => {
    setEditingTx(tx);
    setNewKind(tx.type === 'income' ? 'income' : tx.type === 'transfer' ? 'transfer' : 'expense');
    setNewAmount(String(tx.amount));
    setNewPocketId(tx.pocket_id);
    setNewToPocketId(tx.to_pocket_id ?? '');
    setNewCategoryId(tx.category_id ?? '');
    setNewNote(tx.note ?? '');
    setFormError(null);
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 18 }}>
      <form
        onSubmit={handleSave}
        className="card anim-fade-up"
        style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 12 }}
      >
        <div
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}
        >
          <div style={{ fontWeight: 600, fontSize: 16 }}>
            {editingTx ? 'Editar movimiento' : 'Anotar movimiento'}
          </div>
          {editingTx ? (
            <button
              type="button"
              className="btn btn-ghost"
              style={{ padding: '4px 10px', fontSize: 12 }}
              onClick={resetForm}
            >
              Cancelar edición
            </button>
          ) : null}
        </div>
        {pockets.length === 0 ? (
          <div style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
            Para anotar movimientos primero crea un bolsillo en &quot;Metas y bolsillos&quot;.
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(150px, 100%), 1fr))',
              gap: 10,
            }}
          >
            <select
              className="input"
              aria-label="Tipo de movimiento"
              value={newKind}
              onChange={(e) => setNewKind(e.target.value as QuickKind)}
            >
              <option value="expense">Gasto</option>
              <option value="income">Ingreso</option>
              <option value="transfer">Transferencia</option>
            </select>
            <input
              className="input tabular-nums"
              aria-label="Monto en pesos"
              inputMode="numeric"
              maxLength={19}
              placeholder="Monto en pesos (ej. 25000)"
              value={newAmount}
              onChange={(e) => setNewAmount(e.target.value)}
            />
            {newKind === 'transfer' ? (
              <select
                className="input"
                aria-label="Bolsillo destino"
                value={formToPocketId}
                onChange={(e) => setNewToPocketId(e.target.value)}
              >
                {pockets
                  .filter((p) => p.id !== formPocketId)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      Hacia: {p.name}
                    </option>
                  ))}
              </select>
            ) : (
              <select
                className="input"
                aria-label="Categoría"
                value={formCategoryId}
                onChange={(e) => setNewCategoryId(e.target.value)}
              >
                {formCategories.length === 0 ? <option value="">Sin categoría</option> : null}
                {formCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}
            <select
              className="input"
              aria-label={newKind === 'transfer' ? 'Bolsillo origen' : 'Bolsillo'}
              value={formPocketId}
              onChange={(e) => setNewPocketId(e.target.value)}
            >
              {pockets.map((p) => (
                <option key={p.id} value={p.id}>
                  {newKind === 'transfer' ? `Desde: ${p.name}` : p.name}
                </option>
              ))}
            </select>
            <input
              className="input"
              aria-label="Nota"
              maxLength={140}
              placeholder="Nota opcional"
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
            />
            <button type="submit" className="btn btn-primary">
              {editingTx ? 'Guardar cambios' : 'Agregar'}
            </button>
          </div>
        )}
        {formError ? (
          <div role="alert" style={{ fontSize: 13, color: 'var(--danger)', fontWeight: 600 }}>
            {formError}
          </div>
        ) : null}
      </form>

      <div
        className="card anim-fade-up"
        style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 14 }}
      >
        <div
          style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'space-between' }}
        >
          <input
            className="input"
            style={{ maxWidth: 280, minWidth: 0, flex: '1 1 200px' }}
            aria-label="Buscar movimientos"
            placeholder="Buscar por nota, categoría o bolsillo..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setShown(MOVEMENTS_PAGE);
            }}
          />
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {(['all', 'expense', 'income', 'transfer'] as const).map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={typeFilter === t}
                onClick={() => {
                  setTypeFilter(t);
                  setShown(MOVEMENTS_PAGE);
                }}
                className={typeFilter === t ? 'btn btn-primary' : 'btn btn-secondary'}
                style={{ padding: '8px 14px', fontSize: 13 }}
              >
                {t === 'all'
                  ? 'Todos'
                  : t === 'expense'
                    ? 'Gastos'
                    : t === 'income'
                      ? 'Ingresos'
                      : 'Transferencias'}
              </button>
            ))}
          </div>
        </div>

        {groups.length === 0 ? (
          <div style={{ fontSize: 14, color: 'var(--ink-muted)', padding: '12px 0' }}>
            {transactions.length === 0
              ? 'Todavía no tienes movimientos. Anota el primero arriba.'
              : 'No hay movimientos que coincidan con tu búsqueda.'}
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 18 }}>
            {groups.map((group) => (
              <div
                key={group.day}
                style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 8 }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                    paddingBottom: 6,
                    borderBottom: '1px solid var(--border)',
                    fontSize: 12,
                    color: 'var(--ink-muted)',
                    fontWeight: 600,
                  }}
                >
                  <span>{group.label}</span>
                  <span className="tabular-nums">
                    {hidden
                      ? '••••'
                      : formatCOP(
                          Math.abs(group.net),
                          group.net > 0 ? 'plus' : group.net < 0 ? 'minus' : 'none',
                        )}
                  </span>
                </div>

                {group.items.map((tx) => {
                  const cat = tx.category_id ? catById.get(tx.category_id)?.name : undefined;
                  const pocket = pocketById.get(tx.pocket_id)?.name ?? 'Bolsillo';
                  const toPocket = tx.to_pocket_id
                    ? pocketById.get(tx.to_pocket_id)?.name
                    : undefined;
                  const sign =
                    tx.type === 'income' ? 'plus' : tx.type === 'expense' ? 'minus' : 'none';
                  const title =
                    tx.note ||
                    (tx.type === 'transfer'
                      ? `Transferencia a ${toPocket ?? 'bolsillo'}`
                      : tx.type === 'goal_deposit'
                        ? 'Aporte a meta'
                        : tx.type === 'goal_withdrawal'
                          ? 'Retiro de meta'
                          : cat || 'Movimiento');
                  const detail = `${cat ? `${cat} · ` : ''}${pocket}${toPocket ? ` → ${toPocket}` : ''}`;
                  return (
                    <div
                      key={tx.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '12px 14px',
                        borderRadius: 14,
                        background: 'var(--surface-2)',
                        gap: 10,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div style={{ minWidth: 0, flex: '1 1 220px' }}>
                        <div
                          title={title}
                          style={{
                            fontWeight: 600,
                            fontSize: 14,
                            overflowWrap: 'anywhere',
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                          }}
                        >
                          {title}
                        </div>
                        <div
                          title={detail}
                          style={{ fontSize: 12, color: 'var(--ink-muted)', ...ellipsis }}
                        >
                          {detail}
                        </div>
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          marginLeft: 'auto',
                        }}
                      >
                        <div
                          className="tabular-nums"
                          style={{
                            fontWeight: 600,
                            whiteSpace: 'nowrap',
                            color: tx.type === 'income' ? 'var(--income)' : 'var(--ink)',
                          }}
                        >
                          {hidden ? '••••••' : formatCOP(tx.amount, sign)}
                        </div>
                        {tx.type === 'expense' || tx.type === 'income' || tx.type === 'transfer' ? (
                          <button
                            type="button"
                            className="btn btn-ghost"
                            style={{ padding: '4px 8px', fontSize: 12 }}
                            aria-label={`Editar ${title}`}
                            onClick={() => startEdit(tx)}
                          >
                            Editar
                          </button>
                        ) : null}
                        <button
                          type="button"
                          className="btn btn-ghost"
                          style={{ padding: '4px 8px', fontSize: 12, color: 'var(--danger)' }}
                          aria-label={`Borrar ${title}`}
                          onClick={() => {
                            if (
                              window.confirm(
                                '¿Borrar este movimiento? Se borra también en tu celular.',
                              )
                            )
                              void data.deleteMovement(tx.id);
                          }}
                        >
                          Borrar
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
            {filtered.length > shown ? (
              <button
                type="button"
                className="btn btn-secondary"
                style={{ justifySelf: 'center' }}
                onClick={() => setShown((n) => n + MOVEMENTS_PAGE)}
              >
                Ver más ({(filtered.length - shown).toLocaleString('es-CO')} restantes)
              </button>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
