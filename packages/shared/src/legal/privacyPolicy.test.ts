import { describe, expect, it } from 'vitest';
import { signupRequestSchema } from '../schemas/api';
import { PRIVACY_POLICY_SECTIONS, PRIVACY_POLICY_VERSION } from './privacyPolicy';

const allText = PRIVACY_POLICY_SECTIONS.flatMap((s) => [s.title, ...s.paragraphs]).join('\n');

describe('política de privacidad', () => {
  it('tiene versión con fecha', () => {
    expect(PRIVACY_POLICY_VERSION).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('cubre lo que pide la Ley 1581', () => {
    expect(allText).toContain('Ley 1581 de 2012');
    expect(allText).toMatch(/Exportar/);
    expect(allText).toMatch(/eliminar tu cuenta/i);
    expect(allText).toMatch(/Superintendencia de Industria y Comercio/);
  });

  it('no tiene secciones vacías', () => {
    for (const section of PRIVACY_POLICY_SECTIONS) {
      expect(section.title.trim()).not.toBe('');
      expect(section.paragraphs.length).toBeGreaterThan(0);
    }
  });
});

describe('registro y política', () => {
  const base = {
    email: 'ana@correo.co',
    username: 'ana',
    password: 'clave1234',
    displayName: 'Ana',
  };

  it('exige aceptar la versión vigente', () => {
    expect(signupRequestSchema.safeParse(base).success).toBe(false);
    expect(
      signupRequestSchema.safeParse({ ...base, acceptedPolicyVersion: '2020-01-01' }).success,
    ).toBe(false);
    expect(
      signupRequestSchema.safeParse({ ...base, acceptedPolicyVersion: PRIVACY_POLICY_VERSION })
        .success,
    ).toBe(true);
  });
});
