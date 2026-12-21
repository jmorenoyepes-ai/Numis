'use client';

import { formatCOP, goalStatus, MAX_AMOUNT, type Goal, type Pocket } from '@numis/shared';
import React, { useState } from 'react';

import { FitAmount } from './panel/FitAmount';
import { parseAmountInput } from './panel/panelData';

import type { NumisData } from './useNumisData';

const POCKET_KINDS: readonly { value: Pocket['kind']; label: string }[] = [
  { value: 'cash', label: 'Efectivo' },
  { value: 'bank', label: 'Cuenta bancaria' },
  { value: 'digital_wallet', label: 'Billetera digital' },
  { value: 'other', label: 'Otro' },
];

const COLOR_SWATCHES = ['#C85A32', '#2E7D32', '#1F6F8B', '#8E44AD', '#B9770E', '#5D6D7E'];

interface Props {
  data: NumisData;
  goals: Goal[];
  pockets: Pocket[];
  savedMap: Map<string, number>;
  balances: Map<string, number>;
  pocketFilter: string | undefined;
  setPocketFilter: (id: string | undefined) => void;
  hidden: boolean;
  refNow: Date;
}

export function WebGoalsPocketsSection({
  data,
  goals,
  pockets,
  savedMap,
  balances,
  pocketFilter,
  setPocketFilter,
  hidden,
  refNow,
}: Props) {
  const mask = (formatted: string) => (hidden ? '$ ••••••' : formatted);

  // Goal form state
  const [goalFormOpen, setGoalFormOpen] = useState(false);
  const [editingGoalId, setEditingGoalId] = useState<string | undefined>(undefined);
  const [goalName, setGoalName] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalDeadline, setGoalDeadline] = useState('');
  const [goalPurpose, setGoalPurpose] = useState('');
  const [goalColor, setGoalColor] = useState(COLOR_SWATCHES[0]);

  // Goal deposit / withdrawal inline state
  const [moveGoalId, setMoveGoalId] = useState<string | null>(null);
  const [moveKind, setMoveKind] = useState<'goal_deposit' | 'goal_withdrawal'>('goal_deposit');
  const [moveAmount, setMoveAmount] = useState('');
  const [movePocketId, setMovePocketId] = useState('');

  // Pocket form state
  const [pocketFormOpen, setPocketFormOpen] = useState(false);
  const [editingPocketId, setEditingPocketId] = useState<string | undefined>(undefined);
  const [pocketName, setPocketName] = useState('');
  const [pocketKind, setPocketKind] = useState<Pocket['kind']>('cash');
  const [pocketInitial, setPocketInitial] = useState('');
  const [pocketIncludeTotal, setPocketIncludeTotal] = useState(true);
  const [pocketColor, setPocketColor] = useState(COLOR_SWATCHES[1]);

  const activePockets = pockets.filter((p) => !p.archived_at);
  const selectedMovePocket = activePockets.some((p) => p.id === movePocketId)
    ? movePocketId
    : (activePockets[0]?.id ?? '');

  const resetGoalForm = () => {
    setGoalFormOpen(false);
    setEditingGoalId(undefined);
    setGoalName('');
    setGoalTarget('');
    setGoalDeadline('');
    setGoalPurpose('');
    setGoalColor(COLOR_SWATCHES[0]);
  };

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetAmount = parseAmountInput(goalTarget, MAX_AMOUNT);
    if (!goalName.trim() || targetAmount === null) return;
    const ok = await data.saveGoal({
      id: editingGoalId,
      name: goalName.trim(),
      target_amount: targetAmount,
      deadline: goalDeadline.trim() || null,
      purpose: goalPurpose.trim() || null,
      color: goalColor,
    });
    if (ok) resetGoalForm();
  };

  const handleGoalMove = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseAmountInput(moveAmount, MAX_AMOUNT);
    if (!moveGoalId || !selectedMovePocket || amount === null) return;
    const ok = await data.addMovement({
      type: moveKind,
      amount,
      pocketId: selectedMovePocket,
      goalId: moveGoalId,
      categoryId: null,
      note: moveKind === 'goal_deposit' ? 'Aporte a meta' : 'Retiro de meta',
    });
    if (ok) {
      setMoveGoalId(null);
      setMoveAmount('');
    }
  };

  const resetPocketForm = () => {
    setPocketFormOpen(false);
    setEditingPocketId(undefined);
    setPocketName('');
    setPocketKind('cash');
    setPocketInitial('');
    setPocketIncludeTotal(true);
    setPocketColor(COLOR_SWATCHES[1]);
  };

  const handleSavePocket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pocketName.trim()) return;
    // Vacío = saldo inicial 0; más de MAX_AMOUNT no se manda (el servidor lo rechazaría).
    const initial = pocketInitial.replaceAll(/\D/g, '')
      ? parseAmountInput(pocketInitial, MAX_AMOUNT)
      : 0;
    if (initial === null) return;
    const ok = await data.savePocket({
      id: editingPocketId,
      name: pocketName.trim(),
      kind: pocketKind,
      initial_balance: initial,
      include_in_total: pocketIncludeTotal,
      color: pocketColor,
    });
    if (ok) resetPocketForm();
  };

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      {/* Metas */}
      <div className="card anim-fade-up" style={{ display: 'grid', gap: 16 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <h2 className="font-display" style={{ margin: 0, fontSize: 22 }}>
            Metas de ahorro
          </h2>
          <button
            type="button"
            className="btn btn-primary"
            style={{ padding: '8px 14px', fontSize: 13 }}
            onClick={() => {
              if (goalFormOpen && !editingGoalId) setGoalFormOpen(false);
              else {
                resetGoalForm();
                setGoalFormOpen(true);
              }
            }}
          >
            {goalFormOpen && !editingGoalId ? 'Cerrar' : '+ Nueva meta'}
          </button>
        </div>

        {goalFormOpen ? (
          <form
            onSubmit={handleSaveGoal}
            style={{
              background: 'var(--surface-2)',
              borderRadius: 16,
              padding: 16,
              display: 'grid',
              gap: 10,
            }}
          >
            <div style={{ fontWeight: 600, fontSize: 14 }}>
              {editingGoalId ? 'Editar meta' : 'Nueva meta'}
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(160px, 100%), 1fr))',
                gap: 10,
              }}
            >
              <input
                className="input"
                placeholder="Nombre (ej. Viaje)"
                value={goalName}
                onChange={(e) => setGoalName(e.target.value)}
              />
              <input
                className="input"
                placeholder="Meta en pesos (ej. 1200000)"
                value={goalTarget}
                onChange={(e) => setGoalTarget(e.target.value)}
              />
              <input
                className="input"
                type="date"
                aria-label="Fecha límite"
                value={goalDeadline}
                onChange={(e) => setGoalDeadline(e.target.value)}
              />
              <input
                className="input"
                placeholder="Para qué es (opcional)"
                value={goalPurpose}
                onChange={(e) => setGoalPurpose(e.target.value)}
              />
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>Color:</span>
                {COLOR_SWATCHES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setGoalColor(c)}
                    aria-label={`Color ${c}`}
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: 11,
                      background: c,
                      border: goalColor === c ? '2px solid var(--ink)' : '2px solid transparent',
                      cursor: 'pointer',
                    }}
                  />
                ))}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {editingGoalId ? (
                  <button type="button" onClick={resetGoalForm} className="btn btn-secondary">
                    Cancelar
                  </button>
                ) : null}
                <button type="submit" className="btn btn-primary">
                  {editingGoalId ? 'Guardar cambios' : 'Crear meta'}
                </button>
              </div>
            </div>
          </form>
        ) : null}

        <div style={{ display: 'grid', gap: 12 }}>
          {goals.length === 0 ? (
            <div style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
              Todavía no tienes metas. Crea una con &quot;+ Nueva meta&quot; y ve cuánto ahorrar
              cada semana.
            </div>
          ) : null}
          {goals.map((goal) => {
            const saved = savedMap.get(goal.id) ?? 0;
            const status = goalStatus(
              {
                targetAmount: goal.target_amount,
                saved,
                deadline: goal.deadline,
                archivedAt: goal.archived_at,
              },
              refNow,
            );
            const pct = Math.min(100, Math.round((saved / goal.target_amount) * 100));
            const isMoving = moveGoalId === goal.id;

            return (
              <div
                key={goal.id}
                style={{
                  background: 'var(--surface-2)',
                  borderRadius: 16,
                  padding: 16,
                  display: 'grid',
                  gridTemplateColumns: 'minmax(0, 1fr)',
                  gap: 10,
                  opacity: goal.archived_at ? 0.65 : 1,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                    <span style={{ fontWeight: 600 }}>{goal.name}</span>
                    {goal.purpose ? (
                      <span style={{ fontSize: 12, color: 'var(--ink-muted)', marginLeft: 8 }}>
                        · {goal.purpose}
                      </span>
                    ) : null}
                  </div>
                  <span
                    className="pill"
                    style={{ background: 'var(--income-soft)', color: 'var(--income)' }}
                  >
                    {goal.archived_at
                      ? 'Archivada'
                      : status === 'completed'
                        ? 'Cumplida'
                        : saved > 0 && pct === 0
                          ? '< 1%'
                          : `${pct}%`}
                  </span>
                </div>

                <div
                  style={{
                    height: 10,
                    borderRadius: 999,
                    background: 'var(--border)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    className="anim-progress"
                    style={{
                      width: `${pct}%`,
                      height: '100%',
                      borderRadius: 999,
                      background: goal.color,
                    }}
                  />
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 8,
                  }}
                >
                  <div className="tabular-nums" style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
                    {hidden
                      ? '•••••• de ••••••'
                      : `${formatCOP(saved)} de ${formatCOP(goal.target_amount)}`}
                    {goal.deadline ? ` · Límite ${goal.deadline}` : ''}
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {!goal.archived_at ? (
                      <>
                        <button
                          type="button"
                          className="btn btn-primary"
                          style={{ padding: '6px 10px', fontSize: 12 }}
                          onClick={() => {
                            setMoveGoalId(isMoving && moveKind === 'goal_deposit' ? null : goal.id);
                            setMoveKind('goal_deposit');
                          }}
                        >
                          Aportar
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ padding: '6px 10px', fontSize: 12 }}
                          onClick={() => {
                            setMoveGoalId(
                              isMoving && moveKind === 'goal_withdrawal' ? null : goal.id,
                            );
                            setMoveKind('goal_withdrawal');
                          }}
                        >
                          Retirar
                        </button>
                      </>
                    ) : null}
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ padding: '6px 10px', fontSize: 12 }}
                      onClick={() => {
                        setGoalFormOpen(true);
                        setEditingGoalId(goal.id);
                        setGoalName(goal.name);
                        setGoalTarget(String(goal.target_amount));
                        setGoalDeadline(goal.deadline ?? '');
                        setGoalPurpose(goal.purpose ?? '');
                        setGoalColor(goal.color);
                      }}
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ padding: '6px 10px', fontSize: 12 }}
                      onClick={() => void data.toggleArchiveGoal(goal.id)}
                    >
                      {goal.archived_at ? 'Restaurar' : 'Archivar'}
                    </button>
                  </div>
                </div>

                {isMoving ? (
                  <form
                    onSubmit={handleGoalMove}
                    style={{
                      display: 'flex',
                      gap: 8,
                      flexWrap: 'wrap',
                      paddingTop: 6,
                      borderTop: '1px solid var(--border)',
                    }}
                  >
                    <input
                      className="input"
                      style={{ maxWidth: 160 }}
                      placeholder="Monto en pesos"
                      value={moveAmount}
                      onChange={(e) => setMoveAmount(e.target.value)}
                    />
                    <select
                      className="input"
                      style={{ maxWidth: 200 }}
                      value={selectedMovePocket}
                      onChange={(e) => setMovePocketId(e.target.value)}
                    >
                      {activePockets.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      className="btn btn-primary"
                      style={{ padding: '8px 14px' }}
                    >
                      {moveKind === 'goal_deposit' ? 'Confirmar aporte' : 'Confirmar retiro'}
                    </button>
                  </form>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      {/* Bolsillos */}
      <div className="card anim-fade-up" style={{ display: 'grid', gap: 16 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <h2 className="font-display" style={{ margin: 0, fontSize: 22 }}>
            Bolsillos
          </h2>
          <button
            type="button"
            className="btn btn-primary"
            style={{ padding: '8px 14px', fontSize: 13 }}
            onClick={() => {
              if (pocketFormOpen && !editingPocketId) setPocketFormOpen(false);
              else {
                resetPocketForm();
                setPocketFormOpen(true);
              }
            }}
          >
            {pocketFormOpen && !editingPocketId ? 'Cerrar' : '+ Nuevo bolsillo'}
          </button>
        </div>

        {pocketFormOpen ? (
          <form
            onSubmit={handleSavePocket}
            style={{
              background: 'var(--surface-2)',
              borderRadius: 16,
              padding: 16,
              display: 'grid',
              gap: 10,
            }}
          >
            <div style={{ fontWeight: 600, fontSize: 14 }}>
              {editingPocketId ? 'Editar bolsillo' : 'Nuevo bolsillo'}
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(160px, 100%), 1fr))',
                gap: 10,
              }}
            >
              <input
                className="input"
                placeholder="Nombre (ej. Nequi)"
                value={pocketName}
                onChange={(e) => setPocketName(e.target.value)}
              />
              <select
                className="input"
                value={pocketKind}
                onChange={(e) => setPocketKind(e.target.value as Pocket['kind'])}
              >
                {POCKET_KINDS.map((k) => (
                  <option key={k.value} value={k.value}>
                    {k.label}
                  </option>
                ))}
              </select>
              <input
                className="input"
                placeholder="Saldo inicial (ej. 50000)"
                value={pocketInitial}
                onChange={(e) => setPocketInitial(e.target.value)}
              />
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                <input
                  type="checkbox"
                  checked={pocketIncludeTotal}
                  onChange={(e) => setPocketIncludeTotal(e.target.checked)}
                />
                Sumar al saldo total
              </label>
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>Color:</span>
                {COLOR_SWATCHES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setPocketColor(c)}
                    aria-label={`Color bolsillo ${c}`}
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: 11,
                      background: c,
                      border: pocketColor === c ? '2px solid var(--ink)' : '2px solid transparent',
                      cursor: 'pointer',
                    }}
                  />
                ))}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {editingPocketId ? (
                  <button type="button" onClick={resetPocketForm} className="btn btn-secondary">
                    Cancelar
                  </button>
                ) : null}
                <button type="submit" className="btn btn-primary">
                  {editingPocketId ? 'Guardar cambios' : 'Crear bolsillo'}
                </button>
              </div>
            </div>
          </form>
        ) : null}

        {pockets.length === 0 ? (
          <div style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
            Todavía no tienes bolsillos. Crea uno (Nequi, efectivo, tu banco…) para empezar a
            anotar.
          </div>
        ) : null}
        <div className="stats-3">
          {pockets.map((p) => {
            const bal = balances.get(p.id) ?? 0;
            const active = pocketFilter === p.id;
            const kindLabel = POCKET_KINDS.find((k) => k.value === p.kind)?.label ?? 'Otro';
            return (
              <div
                key={p.id}
                className="card fit-host"
                style={{
                  borderColor: active ? 'var(--primary)' : 'var(--border)',
                  opacity: p.archived_at ? 0.65 : 1,
                  display: 'grid',
                  gridTemplateColumns: 'minmax(0, 1fr)',
                  gap: 8,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 6,
                    flexWrap: 'wrap',
                  }}
                >
                  <span style={{ fontSize: 12, color: 'var(--ink-muted)', fontWeight: 600 }}>
                    {kindLabel}
                  </span>
                  {p.bank_name && p.account_mask ? (
                    <span
                      className="pill"
                      style={{
                        background: 'var(--income-soft)',
                        color: 'var(--income)',
                        fontSize: 11,
                      }}
                    >
                      {p.bank_name} {p.account_mask}
                    </span>
                  ) : p.archived_at ? (
                    <span style={{ fontSize: 11, color: 'var(--ink-muted)' }}>Archivado</span>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => setPocketFilter(active ? undefined : p.id)}
                  aria-pressed={active}
                  title={active ? 'Quitar filtro' : `Ver solo ${p.name}`}
                  style={{
                    minWidth: 0,
                    textAlign: 'left',
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    cursor: 'pointer',
                    color: 'inherit',
                  }}
                >
                  <div style={{ fontWeight: 600, fontSize: 16, overflowWrap: 'anywhere' }}>
                    {p.name}
                  </div>
                  <FitAmount
                    text={mask(formatCOP(bal))}
                    size={22}
                    className="font-display"
                    style={{ marginTop: 4 }}
                  />
                </button>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ padding: '4px 8px', fontSize: 12 }}
                    onClick={() => {
                      setPocketFormOpen(true);
                      setEditingPocketId(p.id);
                      setPocketName(p.name);
                      setPocketKind(p.kind);
                      setPocketInitial(String(p.initial_balance));
                      setPocketIncludeTotal(p.include_in_total);
                      setPocketColor(p.color);
                    }}
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ padding: '4px 8px', fontSize: 12 }}
                    onClick={() => void data.toggleArchivePocket(p.id)}
                  >
                    {p.archived_at ? 'Restaurar' : 'Archivar'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
