export interface WebUserSession {
  displayName: string;
  username: string;
  email?: string;
}

const SESSION_KEY = 'numis.web.session';
const SESSION_EVENT = 'numis:web-session-change';

let cachedRaw: string | null = null;
let cachedSession: WebUserSession | null = null;

export function readWebSession(): WebUserSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (raw === cachedRaw) return cachedSession;
    cachedRaw = raw;
    if (!raw) {
      cachedSession = null;
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<WebUserSession>;
    if (!parsed.displayName || !parsed.username) {
      cachedSession = null;
      return null;
    }
    cachedSession = {
      displayName: parsed.displayName,
      username: parsed.username,
      email: parsed.email,
    };
    return cachedSession;
  } catch {
    return null;
  }
}

export function subscribeWebSession(onStoreChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => onStoreChange();
  window.addEventListener('storage', handler);
  window.addEventListener(SESSION_EVENT, handler);
  return () => {
    window.removeEventListener('storage', handler);
    window.removeEventListener(SESSION_EVENT, handler);
  };
}

export function saveWebSession(session: WebUserSession): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    window.dispatchEvent(new Event(SESSION_EVENT));
  } catch {
    // ignore storage errors
  }
}

export function clearWebSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(SESSION_KEY);
    window.dispatchEvent(new Event(SESSION_EVENT));
  } catch {
    // ignore storage errors
  }
}

export function sessionFromLoginIdentifier(identifier: string): WebUserSession {
  const cleaned = identifier.trim().replace(/^@/, '');
  const base = cleaned.includes('@') ? cleaned.split('@')[0] : cleaned;
  const username = base.toLowerCase().replace(/[^a-z0-9._-]/g, '') || 'usuario';
  const displayName =
    base
      .split(/[._-]+/)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ') || 'Usuario';
  return {
    displayName,
    username,
    email: cleaned.includes('@') ? cleaned : undefined,
  };
}

export function userInitials(displayName: string): string {
  const parts = displayName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NU';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}
