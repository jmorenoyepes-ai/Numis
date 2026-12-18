'use client';

import {
  formatQrCode,
  qrLinkStartResponseSchema,
  qrLinkStatusResponseSchema,
  qrPayload,
  type QrLinkStartResponse,
} from '@numis/shared';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { QrAuthState } from './QrQuickLogin';

const POLL_MS = 2000;

export interface QrLogin {
  state: QrAuthState;
  /** What the QR encodes (`numis://vincular?t=…`); empty while loading. */
  payload: string;
  /** "482 917", to type in the app when the camera is not handy. */
  code: string;
  expiresLabel: string;
  refresh: () => void;
  cancel: () => void;
}

/** One QR request: which attempt it answers, the QR, and how it is going. */
interface Run {
  attempt: number;
  link: QrLinkStartResponse | null;
  state: QrAuthState;
}

function remaining(expiresAt: string, now: number): string {
  const s = Math.max(0, Math.round((new Date(expiresAt).getTime() - now) / 1000));
  return `Expira en ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/**
 * Sign in with the phone's QR, like WhatsApp Web (HU-93). Asks the API for a QR, then asks
 * every 2 s how it is going; when the phone approves, the answer brings the session cookies
 * and `onSignedIn` runs. Only polls while `active` and the tab is visible.
 */
export function useQrLogin(active: boolean, onSignedIn: () => void): QrLogin {
  const [attempt, setAttempt] = useState(0);
  const [run, setRun] = useState<Run>({ attempt: -1, link: null, state: 'qr_ready' });
  // 0 until the first tick: Date.now() can't run while the page is prerendered.
  const [now, setNow] = useState(0);
  const signedIn = useRef(onSignedIn);
  useEffect(() => {
    signedIn.current = onSignedIn;
  });

  // A new QR when the panel opens or the user asks for another one.
  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    fetch('/api/v1/web/qr', { method: 'POST', credentials: 'same-origin' })
      .then(async (res) => {
        if (!res.ok) throw new Error(String(res.status));
        return qrLinkStartResponseSchema.parse(await res.json());
      })
      .then((link) => {
        if (!cancelled) setRun({ attempt, link, state: 'qr_ready' });
      })
      .catch(() => {
        if (!cancelled) setRun({ attempt, link: null, state: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, [active, attempt]);

  const current = run.attempt === attempt ? run : null;
  const link =
    current?.state === 'qr_ready' || current?.state === 'awaiting_confirmation'
      ? current.link
      : null;

  // Ask how it is going until it is over.
  useEffect(() => {
    if (!active || !link) return;
    let stopped = false;
    const finish = (state: QrAuthState) => {
      stop();
      setRun((r) => (r.link === link ? { ...r, state } : r));
    };
    const tick = async () => {
      setNow(Date.now());
      if (document.visibilityState !== 'visible') return;
      try {
        const res = await fetch(`/api/v1/web/qr/${link.linkId}`, {
          credentials: 'same-origin',
          cache: 'no-store',
        });
        if (stopped) return;
        if (!res.ok) {
          finish(res.status === 404 ? 'expired' : 'error');
          return;
        }
        const { status } = qrLinkStatusResponseSchema.parse(await res.json());
        if (stopped) return;
        if (status === 'pending' || status === 'scanned') {
          const state = status === 'pending' ? 'qr_ready' : 'awaiting_confirmation';
          setRun((r) => (r.link === link && r.state !== state ? { ...r, state } : r));
        } else if (status === 'rejected') finish('cancelled');
        else if (status === 'expired') finish('expired');
        else {
          finish('confirmed');
          signedIn.current();
        }
      } catch {
        // No connection for a moment: try again on the next tick.
      }
    };
    const timer = setInterval(() => void tick(), POLL_MS);
    function stop() {
      stopped = true;
      clearInterval(timer);
    }
    return stop;
  }, [active, link]);

  const refresh = useCallback(() => setAttempt((n) => n + 1), []);
  // "Cancelar" on the web: forget this QR; even if the phone approves it, this page won't enter.
  const cancel = useCallback(() => setRun((r) => ({ ...r, link: null, state: 'cancelled' })), []);

  return {
    state: current?.state ?? 'qr_ready',
    payload: link ? qrPayload(link.token) : '',
    code: link ? formatQrCode(link.code) : '',
    expiresLabel: !link
      ? 'Generando código…'
      : now === 0
        ? 'Válido por 3 min'
        : remaining(link.expiresAt, now),
    refresh,
    cancel,
  };
}
