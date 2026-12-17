import type { Metadata } from 'next';
import { Figtree, Fraunces } from 'next/font/google';
import React from 'react';

import './globals.css';

const figtree = Figtree({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-figtree',
  display: 'swap',
});

const fraunces = Fraunces({
  subsets: ['latin'],
  weight: ['600'],
  variable: '--font-fraunces',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Numis · Pagas, abres, anotas. Listo.',
  description:
    'Gestor de finanzas personales offline-first. Controla tus gastos, metas, bolsillos y reportes desde tu celular y la web.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${figtree.variable} ${fraunces.variable}`}>
      <body>{children}</body>
    </html>
  );
}
