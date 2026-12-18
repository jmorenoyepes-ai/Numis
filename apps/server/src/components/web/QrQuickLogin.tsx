'use client';

import Link from 'next/link';
import React, { useState } from 'react';

import { QrCodeSvg } from './QrCodeSvg';

export type QrAuthState =
  | 'qr_ready'
  | 'scanning'
  | 'awaiting_confirmation'
  | 'confirmed'
  | 'expired'
  | 'cancelled'
  | 'error'
  | 'mobile_fallback';

export interface QrSessionMetadata {
  verificationCode: string;
  deviceLabel: string;
  approximateTime: string;
  accountLabel: string;
}

export interface QrQuickLoginProps {
  /** Current state of the QR pairing flow (controlled by backend/hook when connected). */
  state: QrAuthState;
  /** Payload encoded in the QR (e.g. `numis://qr?c=A742`). */
  qrPayload: string;
  /** Human-readable countdown label (e.g. "Expira en 2:45"). */
  expiresLabel?: string;
  /** Metadata shown during `awaiting_confirmation`. */
  metadata?: QrSessionMetadata;
  /** Whether confirmation request is currently submitting. */
  confirmLoading?: boolean;
  /** Optional variant for compact or editorial layouts. */
  compact?: boolean;
  onConfirm?: () => void;
  onCancel?: () => void;
  onRefreshQr?: () => void;
  onOpenApp?: () => void;
  onFallbackLogin?: () => void;
}

const DEFAULT_META: QrSessionMetadata = {
  verificationCode: 'A7 · 42',
  deviceLabel: 'Navegador web en este computador',
  approximateTime: 'Hace un momento',
  accountLabel: 'Tu cuenta personal de Numis',
};

export function QrQuickLogin({
  state,
  qrPayload,
  expiresLabel = 'Válido por 3 min',
  metadata = DEFAULT_META,
  confirmLoading = false,
  compact = false,
  onConfirm,
  onCancel,
  onRefreshQr,
  onOpenApp,
  onFallbackLogin,
}: QrQuickLoginProps) {
  const [showHelp, setShowHelp] = useState(false);

  return (
    <div
      style={{
        display: 'grid',
        gap: compact ? 12 : 16,
      }}
    >
      {/* 1. QR READY */}
      {state === 'qr_ready' ? (
        <>
          <div
            style={{
              display: 'flex',
              flexDirection: compact ? 'column' : 'row',
              alignItems: 'center',
              gap: 18,
            }}
          >
            <div
              style={{
                padding: 10,
                borderRadius: 18,
                background: '#FFFFFF',
                border: '1px solid var(--border)',
                flexShrink: 0,
              }}
            >
              <QrCodeSvg
                value={qrPayload}
                size={compact ? 148 : 164}
                label="Código QR para entrar con la app Numis"
              />
            </div>

            <div style={{ display: 'grid', gap: 10, flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                <span
                  className="pill"
                  style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}
                >
                  Entrada rápida
                </span>
                <span className="tabular-nums" style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                  {expiresLabel}
                </span>
              </div>

              <ol
                style={{
                  margin: 0,
                  paddingLeft: 18,
                  display: 'grid',
                  gap: 6,
                  fontSize: 13,
                  color: 'var(--ink-muted)',
                  lineHeight: 1.45,
                }}
              >
                <li>Escanea el código con la cámara de tu celular.</li>
                <li>Se abrirá tu app <strong style={{ color: 'var(--ink)', fontWeight: 600 }}>Numis</strong>.</li>
                <li><strong style={{ color: 'var(--ink)', fontWeight: 600 }}>Confirma el acceso</strong> antes de entrar.</li>
              </ol>

              <button
                type="button"
                onClick={() => setShowHelp((v) => !v)}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  textAlign: 'left',
                  fontSize: 12,
                  color: 'var(--primary)',
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                {showHelp ? 'Ocultar ayuda' : '¿Te abrió el navegador en vez de la app?'}
              </button>
            </div>
          </div>

          {showHelp ? (
            <div
              role="note"
              style={{
                background: 'var(--surface-2)',
                borderRadius: 14,
                padding: 12,
                fontSize: 12,
                color: 'var(--ink-muted)',
                lineHeight: 1.5,
              }}
            >
              Si tu celular abre el navegador en lugar de la app, toca el aviso superior{' '}
              <strong style={{ color: 'var(--ink)', fontWeight: 600 }}>&ldquo;Abrir en Numis&rdquo;</strong>{' '}
              o entra directamente desde el menú de tu teléfono.
            </div>
          ) : null}
        </>
      ) : null}

      {/* 2. SCANNING / OPENING APP */}
      {state === 'scanning' ? (
        <div
          role="status"
          style={{
            background: 'var(--surface-2)',
            borderRadius: 18,
            padding: 20,
            display: 'grid',
            gap: 10,
            textAlign: 'center',
          }}
        >
          <div
            style={{
              width: 36,
              height: 36,
              margin: '0 auto',
              borderRadius: 18,
              background: 'var(--primary-soft)',
              color: 'var(--primary)',
              display: 'grid',
              placeItems: 'center',
              fontWeight: 600,
            }}
          >
            •••
          </div>
          <div style={{ fontWeight: 600, fontSize: 15 }}>Solicitud detectada</div>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--ink-muted)' }}>
            Verificando la conexión con tu celular…
          </p>
        </div>
      ) : null}

      {/* 3. AWAITING CONFIRMATION (CRITICAL — NEVER SKIP) */}
      {state === 'awaiting_confirmation' ? (
        <div
          role="dialog"
          aria-label="Confirmar acceso antes de entrar"
          style={{
            background: 'var(--surface-2)',
            borderRadius: 18,
            padding: 20,
            display: 'grid',
            gap: 14,
            border: '1px solid var(--primary)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--primary)' }}>
              CONFIRMACIÓN ANTES DE ENTRAR
            </span>
            <span
              className="tabular-nums"
              style={{
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: 10,
                padding: '4px 10px',
                fontSize: 14,
                fontWeight: 600,
                letterSpacing: '0.06em',
              }}
            >
              {metadata.verificationCode}
            </span>
          </div>

          <div style={{ display: 'grid', gap: 4 }}>
            <div style={{ fontWeight: 600, fontSize: 16 }}>
              ¿Confirmas entrar a {metadata.accountLabel}?
            </div>
            <div style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
              {metadata.deviceLabel} · {metadata.approximateTime}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-primary"
              disabled={confirmLoading}
              onClick={onConfirm}
              style={{ flex: 1, minWidth: 160 }}
            >
              {confirmLoading ? 'Confirmando…' : 'Confirmar y entrar'}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={confirmLoading}
              onClick={onCancel}
              style={{ flex: 1, minWidth: 150 }}
            >
              Cancelar / No fui yo
            </button>
          </div>

          <p style={{ margin: 0, fontSize: 12, color: 'var(--ink-muted)', lineHeight: 1.45 }}>
            Solo confirma si acabas de escanear este código desde tu teléfono y ves el mismo número
            de verificación.
          </p>
        </div>
      ) : null}

      {/* 4. CONFIRMED */}
      {state === 'confirmed' ? (
        <div
          role="status"
          style={{
            background: 'var(--income-soft)',
            color: 'var(--income)',
            borderRadius: 18,
            padding: 20,
            display: 'grid',
            gap: 6,
            textAlign: 'center',
          }}
        >
          <div style={{ fontWeight: 600, fontSize: 16 }}>Acceso confirmado</div>
          <div style={{ fontSize: 13 }}>Entrando a tu panel de Numis…</div>
        </div>
      ) : null}

      {/* 5. EXPIRED */}
      {state === 'expired' ? (
        <div
          role="status"
          style={{
            background: 'var(--surface-2)',
            borderRadius: 18,
            padding: 20,
            display: 'grid',
            gap: 12,
            textAlign: 'center',
          }}
        >
          <div style={{ opacity: 0.35, margin: '0 auto' }}>
            <QrCodeSvg value={qrPayload} size={112} label="Código QR expirado" />
          </div>
          <div style={{ fontWeight: 600, fontSize: 15 }}>Este código expiró por seguridad</div>
          <button type="button" className="btn btn-primary" onClick={onRefreshQr}>
            Generar nuevo código QR
          </button>
        </div>
      ) : null}

      {/* 6. CANCELLED */}
      {state === 'cancelled' ? (
        <div
          role="status"
          style={{
            background: 'var(--surface-2)',
            borderRadius: 18,
            padding: 20,
            display: 'grid',
            gap: 12,
          }}
        >
          <div style={{ fontWeight: 600, fontSize: 15 }}>Se canceló la solicitud de entrada</div>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--ink-muted)' }}>
            No se inició sesión. Si fuiste tú, genera un código nuevo o entra con tu contraseña.
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary" onClick={onRefreshQr}>
              Generar nuevo código
            </button>
            <Link href="/login" className="btn btn-secondary" onClick={onFallbackLogin}>
              Entrar con contraseña
            </Link>
          </div>
        </div>
      ) : null}

      {/* 7. ERROR */}
      {state === 'error' ? (
        <div
          role="alert"
          style={{
            background: 'var(--surface-2)',
            borderRadius: 18,
            padding: 20,
            display: 'grid',
            gap: 12,
            border: '1px solid var(--danger)',
          }}
        >
          <div style={{ fontWeight: 600, fontSize: 15, color: 'var(--danger)' }}>
            No pudimos conectar con tu celular
          </div>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--ink-muted)' }}>
            Revisa tu conexión e intenta de nuevo, o entra con tu usuario y contraseña.
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary" onClick={onRefreshQr}>
              Reintentar
            </button>
            <Link href="/login" className="btn btn-secondary" onClick={onFallbackLogin}>
              Entrar con contraseña
            </Link>
          </div>
        </div>
      ) : null}

      {/* 8. MOBILE FALLBACK */}
      {state === 'mobile_fallback' ? (
        <div
          style={{
            background: 'var(--surface-2)',
            borderRadius: 18,
            padding: 20,
            display: 'grid',
            gap: 12,
          }}
        >
          <div style={{ fontWeight: 600, fontSize: 15 }}>¿Estás viendo esto desde tu celular?</div>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--ink-muted)', lineHeight: 1.5 }}>
            No necesitas escanear la pantalla. Abre directamente la app de Numis o entra aquí con tu
            usuario y contraseña.
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary" onClick={onOpenApp}>
              Abrir en la app de Numis
            </button>
            <Link href="/login" className="btn btn-secondary" onClick={onFallbackLogin}>
              Entrar desde la web
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export interface AppLinkQrCardProps {
  /** URL of the mobile app (e.g. Expo / APK / Store link). */
  appUrl: string;
  compact?: boolean;
}

/**
 * Dedicated space for the QR code that points to the Numis mobile app download/link.
 */
export function AppLinkQrCard({ appUrl, compact = false }: AppLinkQrCardProps) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: compact ? 'column' : 'row',
        alignItems: compact ? 'flex-start' : 'center',
        gap: 16,
      }}
    >
      <div
        style={{
          padding: 8,
          borderRadius: 16,
          background: '#FFFFFF',
          border: '1px solid var(--border)',
          flexShrink: 0,
        }}
      >
        <QrCodeSvg value={appUrl} size={compact ? 112 : 120} label="Código QR para descargar o abrir la app Numis" />
      </div>
      <div style={{ display: 'grid', gap: 6 }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--primary)' }}>
          LLEVA NUMIS EN TU CELULAR
        </span>
        <div style={{ fontWeight: 600, fontSize: 16 }}>
          Escanea para abrir o descargar la app
        </div>
        <p style={{ margin: 0, fontSize: 13, color: 'var(--ink-muted)', lineHeight: 1.5 }}>
          Espacio listo para el enlace oficial de la app móvil. Apunta tu cámara y llévate tus
          cuentas a cualquier lugar.
        </p>
      </div>
    </div>
  );
}
