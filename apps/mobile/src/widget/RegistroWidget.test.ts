import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

describe('widget de registro', () => {
  it('queda fuera del React Compiler (si no, el widget sale vacío)', () => {
    // react-native-android-widget calls the components as plain functions; compiled ones use
    // hooks and throw "Invalid hook call", which leaves an invisible widget on the home screen.
    const source = readFileSync(fileURLToPath(new URL('./RegistroWidget.tsx', import.meta.url)), 'utf8');
    expect(source.trimStart().startsWith("'use no memo';")).toBe(true);
  });
});
