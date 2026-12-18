import { accountLast4, emailHint, maskAccount } from '@numis/shared';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/supabase', () => ({ accessToken: async () => null }));
vi.mock('@/sync/useSync', () => ({ useSync: { getState: () => ({ syncNow: async () => undefined }) } }));
vi.mock('@/lib/env', () => ({ appEnv: () => ({ apiUrl: 'http://localhost' }) }));

const { connectionLabel, validateBankForm } = await import('./service');

describe('formulario del banco (HU-92)', () => {
  it('pide banco, número de cuenta y titular; nunca una clave', () => {
    expect(validateBankForm({ bank: null, accountType: 'savings', accountNumber: '12', holder: 'Al' })).toEqual({
      bank: 'Elige tu banco',
      accountNumber: 'Escribe el número de cuenta (de 6 a 20 dígitos)',
      holder: 'Escribe el nombre del titular',
    });
    expect(validateBankForm({ bank: 'Bancolombia', accountType: 'checking', accountNumber: '123-456 7890', holder: 'Carolina' })).toEqual({});
  });

  it('del número solo salen los últimos 4 dígitos', () => {
    expect(accountLast4('123-456 7890')).toBe('7890');
    expect(accountLast4('12ab5678')).toBeNull();
    expect(maskAccount('7890')).toBe('•••• 7890');
    expect(emailHint('carolina@gmail.com')).toBe('ca•••@gmail.com');
  });

  it('muestra "Conectado" solo cuando el servidor confirmó', () => {
    expect(connectionLabel({ bank_name: null, account_mask: null, linked_at: null })).toBeNull();
    expect(connectionLabel({ bank_name: 'Bancolombia', account_mask: '•••• 1234', linked_at: '2026-12-18T15:00:00.000Z' })).toBe(
      'Conectado · Bancolombia •••• 1234',
    );
  });
});
