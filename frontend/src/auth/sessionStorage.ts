import type { AuthResponse } from '../api/types';

/**
 * The session lives in localStorage so it survives reloads. Trade-off (see README): any
 * script injected into the page could read it, which an httpOnly cookie would prevent.
 */
const KEY = 'ticketwise.session';

export function loadSession(): AuthResponse | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const session = JSON.parse(raw) as AuthResponse;
    return isExpired(session.token) ? null : session;
  } catch {
    return null;
  }
}

export function saveSession(session: AuthResponse): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(session));
  } catch {
    // Storage can be unavailable (private mode, quota); the session then lasts until reload
  }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing to clear
  }
}

/** Reads the JWT's expiry without verifying it; the server still checks every request. */
function isExpired(token: string): boolean {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}
