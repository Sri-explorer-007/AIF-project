import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, sendPasswordResetEmail, signOut } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import type { UserProfile } from './types.ts';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Keep session token strictly in memory (never localStorage or sessionStorage)
let inMemoryToken: string | null = null;

export function setSessionToken(token: string | null): void {
  inMemoryToken = token;
}

export async function signInWithEmail(
  email: string,
  password: string,
): Promise<{ user: UserProfile; token: string }> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'fetch',
    },
    body: JSON.stringify({ email: email.trim(), password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'Invalid email or password.') as Error & { code?: string };
    err.code = data.code || 'auth/invalid-credential';
    throw err;
  }
  inMemoryToken = data.token;
  return { user: data.user as UserProfile, token: data.token as string };
}

export async function claimAdminBootstrap(
  email: string,
  password: string,
): Promise<{ user: UserProfile; token: string }> {
  const res = await fetch('/api/admin/bootstrap-claim', {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'fetch',
    },
    body: JSON.stringify({ email: email.trim(), password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Could not initialize administrator account.');
  }
  inMemoryToken = data.token;
  return { user: data.user as UserProfile, token: data.token as string };
}

export async function restoreSession(): Promise<UserProfile | null> {
  try {
    const res = await fetch('/api/auth/session', {
      credentials: 'same-origin',
      headers: { 'X-Requested-With': 'fetch' },
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.user && typeof data?.token === 'string') {
      inMemoryToken = data.token;
      return data.user as UserProfile;
    }
  } catch {
    // Offline or no session
  }
  inMemoryToken = null;
  return null;
}

export async function changeMyPassword(newPassword: string): Promise<void> {
  const res = await authFetch('/api/me/change-password', {
    method: 'POST',
    body: JSON.stringify({ newPassword }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Could not update password. Please try again.');
  }
}

export const resetPassword = (email: string) =>
  sendPasswordResetEmail(auth, email.trim());

export async function logOut(): Promise<void> {
  inMemoryToken = null;
  await fetch('/api/auth/logout', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'X-Requested-With': 'fetch' },
  }).catch(() => {});
  await signOut(auth).catch(() => {});
}

export async function authFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set('X-Requested-With', 'fetch');
  if (inMemoryToken) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  } else if (auth.currentUser) {
    try {
      const fbToken = await auth.currentUser.getIdToken();
      headers.set('Authorization', `Bearer ${fbToken}`);
    } catch {
      // Rely on HttpOnly cookie if present
    }
  }
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(input, { ...init, credentials: 'same-origin', headers });
}
