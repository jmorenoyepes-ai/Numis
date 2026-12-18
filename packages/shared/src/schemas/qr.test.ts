import { describe, expect, it } from 'vitest';
import { browserLabel, formatQrCode, parseQrPayload, qrLinkClaimSchema, qrPayload } from './qr';

const TOKEN = 'AbCdEfGhIjKlMnOpQrStUvWxYz012-_9';

describe('QR de inicio de sesión (HU-93)', () => {
  it('lee el token del enlace de la app, del enlace web y del token solo', () => {
    expect(parseQrPayload(qrPayload(TOKEN))).toBe(TOKEN);
    expect(parseQrPayload(`https://numis-drab.vercel.app/vincular?t=${TOKEN}`)).toBe(TOKEN);
    expect(parseQrPayload(`numis://vincular?x=1&t=${TOKEN}`)).toBe(TOKEN);
    expect(parseQrPayload(`  ${TOKEN}\n`)).toBe(TOKEN);
  });

  it('rechaza QR que no son de Numis o que vienen recortados', () => {
    expect(parseQrPayload('https://example.com')).toBeNull();
    expect(parseQrPayload(`numis://vincular?t=${TOKEN.slice(1)}`)).toBeNull();
    expect(parseQrPayload(`numis://vincular?t=${TOKEN}extra`)).toBeNull();
    expect(parseQrPayload(`http://numis-drab.vercel.app/vincular?t=${TOKEN}`)).toBeNull();
    expect(parseQrPayload('')).toBeNull();
  });

  it('el contenido del QR cabe en el código que dibuja la web (máx. 62 bytes)', () => {
    expect(qrPayload(TOKEN).length).toBeLessThanOrEqual(62);
  });

  it('acepta el token o el código de 6 dígitos, nada más', () => {
    expect(qrLinkClaimSchema.safeParse({ token: TOKEN }).success).toBe(true);
    expect(qrLinkClaimSchema.safeParse({ code: '048213' }).success).toBe(true);
    expect(qrLinkClaimSchema.safeParse({ code: '48213' }).success).toBe(false);
    expect(qrLinkClaimSchema.safeParse({}).success).toBe(false);
  });

  it('separa el código para compararlo fácil', () => {
    expect(formatQrCode('048213')).toBe('048 213');
  });

  it('describe el navegador que pide entrar', () => {
    const chromeWin =
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36';
    const edge = `${chromeWin} Edg/140.0`;
    const safariMac =
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';
    const firefoxLinux = 'Mozilla/5.0 (X11; Linux x86_64; rv:130.0) Gecko/20100101 Firefox/130.0';
    expect(browserLabel(chromeWin)).toBe('Chrome en Windows');
    expect(browserLabel(edge)).toBe('Edge en Windows');
    expect(browserLabel(safariMac)).toBe('Safari en Mac');
    expect(browserLabel(firefoxLinux)).toBe('Firefox en Linux');
    expect(browserLabel(null)).toBe('Un navegador');
  });
});
