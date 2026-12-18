import Link from 'next/link';

import { WebAuthShell } from '@/components/web/WebAuthShell';

/** /descargar: where /app sends you while there is no public download link yet. */
export default function DownloadSoonPage() {
  return (
    <WebAuthShell
      badge="App móvil"
      headline="Numis llega pronto a tu celular"
      description="Estamos terminando la app para Android y iPhone. Mientras tanto, entra a tu panel desde aquí."
      highlights={[
        'Funciona sin internet',
        'Registra en 3 segundos',
        'Tus datos solo en tu cuenta',
      ]}
      topActionHref="/"
      topActionLabel="Volver al inicio"
    >
      <div style={{ display: 'grid', gap: 12 }}>
        <p style={{ margin: 0, fontSize: 14, color: 'var(--ink-muted)', lineHeight: 1.5 }}>
          El enlace de descarga todavía no está publicado. Vuelve a escanear el código en unos días.
        </p>
        <Link href="/login" className="btn btn-primary">
          Entrar con usuario y contraseña
        </Link>
      </div>
    </WebAuthShell>
  );
}
