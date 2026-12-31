import crypto from 'node:crypto';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { systemSettings } from '../db/schema.ts';

const LOCAL_CREDS_KEY = 'local_auth_credentials';
const SESSION_COOKIE_NAME = 'aif_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

// Ephemeral fallback key keeps sessions signed securely even when SESSION_SECRET is unset
const SESSION_SECRET =
  process.env['SESSION_SECRET'] || crypto.randomBytes(32).toString('hex');

interface CredentialEntry {
  hash: string;
  updatedAt: string;
}

export interface LocalSessionPayload {
  uid: string;
  userId: number;
  email: string;
  exp: number;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const actual = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (actual.length !== expected.length) return false;
    return crypto.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export function safeCompareStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function base64UrlDecode(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64').toString('utf8');
}

export function signSessionToken(payload: Omit<LocalSessionPayload, 'exp'>): string {
  const body: LocalSessionPayload = {
    ...payload,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = base64UrlEncode(JSON.stringify(body));
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest();
  return `${encoded}.${base64UrlEncode(sig)}`;
}

export function verifySessionToken(token: string): LocalSessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sigPart] = parts;
  if (!encoded || !sigPart) return null;
  try {
    const expectedSig = base64UrlEncode(
      crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest(),
    );
    if (!safeCompareStrings(sigPart, expectedSig)) return null;
    const parsed = JSON.parse(base64UrlDecode(encoded)) as LocalSessionPayload;
    if (
      !parsed ||
      typeof parsed.userId !== 'number' ||
      typeof parsed.email !== 'string' ||
      typeof parsed.uid !== 'string' ||
      typeof parsed.exp !== 'number'
    ) {
      return null;
    }
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function buildSessionCookie(token: string): string {
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`;
}

export function clearSessionCookie(): string {
  return `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=0`;
}

export function parseCookieHeader(header: string | undefined, name: string): string | null {
  if (!header) return null;
  const items = header.split(';');
  for (const item of items) {
    const idx = item.indexOf('=');
    if (idx === -1) continue;
    const k = item.slice(0, idx).trim();
    if (k === name) {
      return decodeURIComponent(item.slice(idx + 1).trim());
    }
  }
  return null;
}

export const SESSION_COOKIE = SESSION_COOKIE_NAME;

async function readCredentialsMap(): Promise<Record<string, CredentialEntry>> {
  const [row] = await db
    .select()
    .from(systemSettings)
    .where(eq(systemSettings.key, LOCAL_CREDS_KEY))
    .limit(1);
  if (!row?.value || typeof row.value !== 'object') return {};
  const map: Record<string, CredentialEntry> = {};
  for (const [k, v] of Object.entries(row.value)) {
    if (v && typeof v === 'object' && typeof (v as CredentialEntry).hash === 'string') {
      map[k.toLowerCase()] = {
        hash: (v as CredentialEntry).hash,
        updatedAt: typeof (v as CredentialEntry).updatedAt === 'string' ? (v as CredentialEntry).updatedAt : '',
      };
    }
  }
  return map;
}

async function writeCredentialsMap(map: Record<string, CredentialEntry>): Promise<void> {
  const valuePayload: Record<string, unknown> = { ...map };
  const [existing] = await db
    .select()
    .from(systemSettings)
    .where(eq(systemSettings.key, LOCAL_CREDS_KEY))
    .limit(1);
  if (existing) {
    await db
      .update(systemSettings)
      .set({ value: valuePayload, updatedAt: new Date() })
      .where(eq(systemSettings.key, LOCAL_CREDS_KEY));
  } else {
    await db.insert(systemSettings).values({
      key: LOCAL_CREDS_KEY,
      value: valuePayload,
    });
  }
}

export async function setLocalCredential(email: string, password: string): Promise<void> {
  const normalized = email.trim().toLowerCase();
  const map = await readCredentialsMap();
  map[normalized] = {
    hash: hashPassword(password),
    updatedAt: new Date().toISOString(),
  };
  await writeCredentialsMap(map);
}

export async function renameLocalCredential(oldEmail: string, newEmail: string): Promise<void> {
  const from = oldEmail.trim().toLowerCase();
  const to = newEmail.trim().toLowerCase();
  if (from === to) return;
  const map = await readCredentialsMap();
  if (!map[from]) return;
  map[to] = map[from];
  delete map[from];
  await writeCredentialsMap(map);
}

export async function verifyLocalCredential(email: string, password: string): Promise<boolean> {
  const normalized = email.trim().toLowerCase();
  const map = await readCredentialsMap();
  const entry = map[normalized];
  if (!entry) return false;
  return verifyPassword(password, entry.hash);
}

export async function hasLocalCredential(email: string): Promise<boolean> {
  const normalized = email.trim().toLowerCase();
  const map = await readCredentialsMap();
  return Boolean(map[normalized]);
}
