'use client';

import type { Category } from '@numis/shared';
import React, { useState } from 'react';

import type { NumisData } from './useNumisData';

const COLOR_SWATCHES = ['#C85A32', '#2E7D32', '#1F6F8B', '#8E44AD', '#B9770E', '#5D6D7E'];

interface Props {
  data: NumisData;
  categories: Category[];
}

export function WebCategoriesSection({ data, categories }: Props) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [name, setName] = useState('');
  const [kind, setKind] = useState<'expense' | 'income'>('expense');
  const [color, setColor] = useState(COLOR_SWATCHES[0]);

  const resetForm = () => {
    setFormOpen(false);
    setEditingId(undefined);
    setName('');
    setKind('expense');
    setColor(COLOR_SWATCHES[0]);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const ok = await data.saveCategory({
      id: editingId,
      name: name.trim(),
      kind,
      color,
    });
    if (ok) resetForm();
  };

  return (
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
          Categorías
        </h2>
        <button
          type="button"
          className="btn btn-primary"
          style={{ padding: '8px 14px', fontSize: 13 }}
          onClick={() => {
            if (formOpen && !editingId) setFormOpen(false);
            else {
              resetForm();
              setFormOpen(true);
            }
          }}
        >
          {formOpen && !editingId ? 'Cerrar' : '+ Nueva categoría'}
        </button>
      </div>

      {formOpen ? (
        <form
          onSubmit={handleSave}
          style={{
            background: 'var(--surface-2)',
            borderRadius: 16,
            padding: 16,
            display: 'grid',
            gap: 10,
          }}
        >
          <div style={{ fontWeight: 600, fontSize: 14 }}>
            {editingId ? 'Editar categoría' : 'Nueva categoría'}
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(170px, 100%), 1fr))',
              gap: 10,
            }}
          >
            <input
              className="input"
              placeholder="Nombre (ej. Transporte)"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <select
              className="input"
              value={kind}
              onChange={(e) => setKind(e.target.value as 'expense' | 'income')}
            >
              <option value="expense">Gasto</option>
              <option value="income">Ingreso</option>
            </select>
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
                  onClick={() => setColor(c)}
                  aria-label={`Color categoría ${c}`}
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 11,
                    background: c,
                    border: color === c ? '2px solid var(--ink)' : '2px solid transparent',
                    cursor: 'pointer',
                  }}
                />
              ))}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              {editingId ? (
                <button type="button" onClick={resetForm} className="btn btn-secondary">
                  Cancelar
                </button>
              ) : null}
              <button type="submit" className="btn btn-primary">
                {editingId ? 'Guardar cambios' : 'Crear categoría'}
              </button>
            </div>
          </div>
        </form>
      ) : null}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(220px, 100%), 1fr))',
          gap: 12,
        }}
      >
        {categories.map((c) => (
          <div
            key={c.id}
            style={{
              background: 'var(--surface-2)',
              borderRadius: 16,
              padding: 14,
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 1fr)',
              gap: 8,
              opacity: c.archived_at ? 0.6 : 1,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{c.name}</div>
                <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                  {c.kind === 'income' ? 'Ingreso' : 'Gasto'}
                  {c.archived_at ? ' · Archivada' : ''}
                </div>
              </div>
              <span
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: 7,
                  background: c.color,
                }}
              />
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className="btn btn-ghost"
                style={{ padding: '4px 8px', fontSize: 12 }}
                onClick={() => {
                  setFormOpen(true);
                  setEditingId(c.id);
                  setName(c.name);
                  setKind(c.kind);
                  setColor(c.color);
                }}
              >
                Editar
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                style={{ padding: '4px 8px', fontSize: 12 }}
                onClick={() => void data.toggleArchiveCategory(c.id)}
              >
                {c.archived_at ? 'Restaurar' : 'Archivar'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
