import type { Metadata } from 'next';
import { Fraunces, Plus_Jakarta_Sans } from 'next/font/google';
import React from 'react';

import './globals.css';
import { ClickSparkLayer } from '@/components/web/MotionPrimitives';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
});

const fraunces = Fraunces({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
});

export const metadata: Metadata = {
  title: 'Numis · Pagas, abres, anotas. Listo.',
  description:
    'Gestor de finanzas personales offline-first. Controla tus gastos, metas, bolsillos y reportes desde tu celular y la web.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${plusJakarta.variable} ${fraunces.variable}`}>
      <body>
        <ClickSparkLayer>{children}</ClickSparkLayer>
      </body>
    </html>
  );
}
