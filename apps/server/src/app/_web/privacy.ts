'use client';

import { useCallback, useSyncExternalStore } from 'react';

const PRIVACY_KEY = 'numis.web.privacy';
const PRIVACY_EVENT = 'numis:web-privacy';

function readPrivacy(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(PRIVACY_KEY) === '1';
  } catch {
    return false;
  }
}

function subscribePrivacy(onStoreChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => onStoreChange();
  window.addEventListener('storage', handler);
  window.addEventListener(PRIVACY_EVENT, handler);
  return () => {
    window.removeEventListener('storage', handler);
    window.removeEventListener(PRIVACY_EVENT, handler);
  };
}

export function usePrivacy(): {
  hidden: boolean;
  setHidden: (next: boolean) => void;
  toggle: () => void;
} {
  const hidden = useSyncExternalStore(subscribePrivacy, readPrivacy, () => false);

  const setHidden = useCallback((next: boolean) => {
    if (typeof window === 'undefined') return;
    try {
      window.sessionStorage.setItem(PRIVACY_KEY, next ? '1' : '0');
      window.dispatchEvent(new Event(PRIVACY_EVENT));
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggle = useCallback(() => {
    setHidden(!readPrivacy());
  }, [setHidden]);

  return { hidden, setHidden, toggle };
}
