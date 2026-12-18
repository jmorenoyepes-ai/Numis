import { describe, expect, it, vi } from 'vitest';

vi.mock('expo', () => ({ requireOptionalNativeModule: () => null }));
vi.mock('@/lib/supabase', () => ({ accessToken: async () => 'token' }));
vi.mock('@/lib/env', () => ({ appEnv: () => ({ apiUrl: 'https://api.test/api/v1' }) }));

const { readLinkInput, hasCameraScanner } = await import('./service');

const TOKEN = 'AbCdEfGhIjKlMnOpQrStUvWxYz012-_9';

describe('vincular dispositivo (HU-93)', () => {
  it('entiende el QR de la web, el código escrito a mano y rechaza lo demás', () => {
    expect(readLinkInput(`numis://vincular?t=${TOKEN}`)).toEqual({ token: TOKEN });
    expect(readLinkInput('482 917')).toEqual({ code: '482917' });
    expect(readLinkInput('482-917')).toEqual({ code: '482917' });
    expect(readLinkInput('48291')).toBeNull();
    expect(readLinkInput('https://otra-pagina.com/?c=482917')).toBeNull();
  });

  it('sin la cámara en la app no ofrece el lector (se usa el código o la cámara del celular)', () => {
    expect(hasCameraScanner()).toBe(false);
  });
});
