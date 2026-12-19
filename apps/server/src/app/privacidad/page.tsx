import {
  PRIVACY_POLICY_SECTIONS,
  PRIVACY_POLICY_SUMMARY,
  PRIVACY_POLICY_TITLE,
} from '@numis/shared';
import Link from 'next/link';
import React from 'react';

import { NumisLogoMark, ThemeToggle } from '@/components/web/NumisBrand';

export default function WebPrivacyPage() {
  return (
    <div className="terracota-backdrop" style={{ minHeight: '100vh', paddingBottom: 64 }}>
      <div style={{ padding: '16px 24px 0' }}>
        <header className="nav-sticky anim-fade-up">
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <NumisLogoMark size={36} />
            <span className="font-display" style={{ fontSize: 18 }}>Numis</span>
          </Link>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ThemeToggle />
            <Link href="/registro" className="btn btn-secondary">
              Crear cuenta
            </Link>
            <Link href="/login" className="btn btn-primary">
              Entrar
            </Link>
          </div>
        </header>
      </div>

      <main className="container" style={{ maxWidth: 760, paddingTop: 36, display: 'grid', gap: 18 }}>
        <div className="card anim-fade-up" style={{ padding: 28, display: 'grid', gap: 12 }}>
          <h1
            className="font-display"
            style={{ fontSize: 32, letterSpacing: '-0.02em', fontWeight: 500 }}
          >
            {PRIVACY_POLICY_TITLE}
          </h1>
          <p style={{ fontSize: 15, color: 'var(--ink)', lineHeight: 1.65 }}>
            {PRIVACY_POLICY_SUMMARY}
          </p>
        </div>

        {PRIVACY_POLICY_SECTIONS.map((section) => (
          <section key={section.title} className="card" style={{ padding: 24, display: 'grid', gap: 10 }}>
            <h2 className="font-display" style={{ fontSize: 18, color: 'var(--primary)' }}>
              {section.title}
            </h2>
            {section.paragraphs.map((paragraph, idx) => (
              <p key={idx} style={{ fontSize: 14, color: 'var(--ink-muted)', lineHeight: 1.65 }}>
                {paragraph}
              </p>
            ))}
          </section>
        ))}
      </main>
    </div>
  );
}
