import jsQR from 'jsqr';
import { describe, expect, it } from 'vitest';
import { buildMatrix } from './QrCodeSvg';

/** Draws the matrix like the SVG (3-module quiet zone) and reads it with a real QR decoder. */
function decode(text: string): string | undefined {
  const m = buildMatrix(text);
  const quiet = 3;
  const scale = 4;
  const px = (m.length + quiet * 2) * scale;
  const data = new Uint8ClampedArray(px * px * 4).fill(255);
  m.forEach((row, r) =>
    row.forEach((dark, c) => {
      if (!dark) return;
      for (let y = 0; y < scale; y++)
        for (let x = 0; x < scale; x++) {
          const i = (((r + quiet) * scale + y) * px + (c + quiet) * scale + x) * 4;
          data[i] = data[i + 1] = data[i + 2] = 0;
        }
    }),
  );
  return jsQR(data, px, px)?.data;
}

describe('QR de la web (HU-93)', () => {
  it.each([
    ['QR de inicio de sesión', 'numis://vincular?t=AbCdEfGhIjKlMnOpQrStUvWxYz012-_9'],
    ['QR de descarga', 'https://numis-drab.vercel.app/app'],
    [
      'enlace largo de una APK',
      'https://expo.dev/artifacts/eas/mSiOd9Als2MkuWKiMrzQF9yzkeV-1whyzduNAlNEdeM.apk',
    ],
    ['texto corto', 'hola'],
    ['el máximo (versión 6)', 'x'.repeat(100)],
  ])('un lector de QR entiende el %s', (_name, text) => {
    expect(decode(text)).toBe(text);
  });
});
