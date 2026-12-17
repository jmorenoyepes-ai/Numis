'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useState } from 'react';

import { Button, TextField } from '@/app/_web/ui';
import { NumisLogoMark, ThemeToggle } from '@/components/web/NumisBrand';
import { saveWebSession } from '@/components/web/webSession';

export default function WebRegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim() || username.trim().length < 3) {
      setError('Escribe tu nombre y un usuario de al menos 3 letras.');
      return;
    }
    setError(null);
    setStep(2);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes('@') || password.length < 8) {
      setError('Ingresa un correo válido y una contraseña de mínimo 8 caracteres.');
      return;
    }
    setError(null);
    saveWebSession({
      displayName: displayName.trim(),
      username: username.trim().replace(/^@/, '').toLowerCase(),
      email: email.trim(),
    });
    router.push('/panel');
  };

  return (
    <div
      className="terracota-backdrop"
      style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}
    >
      <div style={{ padding: '16px 24px 0', position: 'relative', zIndex: 20 }}>
        <header className="n-material n-nav anim-fade-up">
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <NumisLogoMark size={36} />
            <span style={{ fontWeight: 700, fontSize: 16 }}>Numis</span>
          </Link>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ThemeToggle />
            <Link href="/login" className="n-btn n-btn-secondary">
              Ya tengo cuenta
            </Link>
          </div>
        </header>
      </div>

      <main
        className="container"
        style={{
          flex: 1,
          display: 'grid',
          placeItems: 'center',
          paddingTop: 32,
          paddingBottom: 56,
          position: 'relative',
          zIndex: 1,
        }}
      >
          <div
            className="n-card anim-scale-in"
            style={{
              position: 'relative',
              width: '100%',
              maxWidth: 440,
              padding: 32,
              boxShadow: 'var(--shadow-hero)',
              display: 'grid',
              gap: 18,
            }}
          >

          <div style={{ display: 'grid', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span
                className="pill"
                style={{
                  background: 'var(--primary-soft)',
                  color: 'var(--primary)',
                }}
              >
                Paso {step} de 2
              </span>
              {step === 2 ? (
                <Button
                  variant="ghost"
                  onClick={() => setStep(1)}
                  style={{ minHeight: 36, padding: '0 10px', fontSize: 12 }}
                >
                  ← Atrás
                </Button>
              ) : null}
            </div>
            <h1 className="n-display" style={{ margin: 0, fontSize: 28, letterSpacing: '-0.02em' }}>
              {step === 1 ? 'Crea tu cuenta' : 'Protege tu libreta'}
            </h1>
            <p style={{ margin: 0, fontSize: 14, color: 'var(--ink-muted)' }}>
              {step === 1
                ? 'Empieza en menos de un minuto con la misma cuenta del celular.'
                : 'Con tu correo y clave sincronizas tus datos entre dispositivos.'}
            </p>
          </div>

          {step === 1 ? (
            <form onSubmit={handleNext} style={{ display: 'grid', gap: 14 }}>
              <TextField
                label="¿Cómo te llamas?"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Ej. Marlon Palacios"
              />

              <TextField
                label="Usuario único"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase().replaceAll(/\s/g, ''))}
                placeholder="marlon777"
              />

              {error ? (
                <div style={{ fontSize: 13, color: 'var(--danger)', fontWeight: 600 }}>{error}</div>
              ) : null}

              <Button type="submit" variant="primary">
                Continuar →
              </Button>
            </form>
          ) : (
            <form onSubmit={handleCreate} style={{ display: 'grid', gap: 14 }}>
              <TextField
                label="Correo electrónico"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu@correo.com"
              />

              <TextField
                label="Contraseña (mín. 8 caracteres)"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />

              {error ? (
                <div style={{ fontSize: 13, color: 'var(--danger)', fontWeight: 600 }}>{error}</div>
              ) : null}

              <Button type="submit" variant="primary">
                Crear cuenta y entrar
              </Button>
            </form>
          )}

          <div style={{ textAlign: 'center', fontSize: 13, color: 'var(--ink-muted)' }}>
            ¿Ya tienes cuenta?{' '}
            <Link href="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>
              Inicia sesión
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
