import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { eq } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { users, userRoles } from '../db/schema.ts';
import {
  SESSION_COOKIE,
  parseCookieHeader,
  verifySessionToken,
} from '../server/localAuth.ts';

export const BOOTSTRAP_ADMIN_EMAIL = (process.env['AIF_SUPER_ADMIN_EMAIL'] || 'anbu@mail.com').toLowerCase();

export interface DbUserProfile {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  phone: string | null;
  photoUrl: string | null;
  qrToken: string;
  category: string;
  department: string | null;
  academicYear: string | null;
  registerNumber: string | null;
  employeeId: string | null;
  designation: string | null;
  college: string | null;
  organization: string | null;
  status: string;
  roles: string[];
}

export interface AuthRequest extends Request {
  firebaseUser?: DecodedIdToken;
  dbUser?: DbUserProfile;
  authToken?: string;
}

export const ADMIN_ROLES = [
  'admin',
  'super_admin',
  'director',
  'incubation_manager',
  'incubation_associate',
  'office_staff',
];

export const SECURITY_ROLES = [...ADMIN_ROLES, 'security'];
export const COMMITTEE_ROLES = [...ADMIN_ROLES, 'evaluator', 'committee_member'];
export const MENTOR_ROLES = [...ADMIN_ROLES, 'mentor'];

export function generateQrToken(prefix = 'AIF'): string {
  return `${prefix}-${crypto.randomBytes(8).toString('hex').toUpperCase()}`;
}

export function generateRefCode(prefix: string): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${year}-${suffix}`;
}

export async function getDbUserById(userId: number): Promise<DbUserProfile | null> {
  const [userRow] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!userRow) return null;
  const rolesRows = await db.select().from(userRoles).where(eq(userRoles.userId, userRow.id));
  return {
    id: userRow.id,
    uid: userRow.uid,
    email: userRow.email,
    fullName: userRow.fullName,
    phone: userRow.phone,
    photoUrl: userRow.photoUrl,
    qrToken: userRow.qrToken,
    category: userRow.category,
    department: userRow.department,
    academicYear: userRow.academicYear,
    registerNumber: userRow.registerNumber,
    employeeId: userRow.employeeId,
    designation: userRow.designation,
    college: userRow.college,
    organization: userRow.organization,
    status: userRow.status,
    roles: rolesRows.map((r) => r.role),
  };
}

function isMutatingMethod(method: string): boolean {
  return ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method.toUpperCase());
}

function passesCookieCsrfCheck(req: Request): boolean {
  if (!isMutatingMethod(req.method)) return true;
  if (req.headers['x-requested-with']) return true;
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string | undefined) || req.headers.host;
  if (!origin || !host) return false;
  try {
    const parsedOrigin = new URL(origin);
    return parsedOrigin.host.toLowerCase() === host.toLowerCase().split(',')[0].trim();
  } catch {
    return false;
  }
}

export async function getOrCreateDbUser(decoded: DecodedIdToken): Promise<DbUserProfile> {
  const uid = decoded.uid;
  const email = (decoded.email ?? '').toLowerCase();
  const fullName = decoded.name || email.split('@')[0] || 'AIF Member';
  const photoUrl = decoded.picture || '';

  let [userRow] = await db.select().from(users).where(eq(users.uid, uid)).limit(1);

  if (!userRow && email) {
    const [byEmail] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (byEmail) {
      const [linked] = await db
        .update(users)
        .set({
          uid,
          photoUrl: photoUrl || byEmail.photoUrl,
          updatedAt: new Date(),
        })
        .where(eq(users.id, byEmail.id))
        .returning();
      userRow = linked;
    }
  }

  if (!userRow) {
    const [inserted] = await db
      .insert(users)
      .values({
        uid,
        email,
        fullName,
        photoUrl,
        qrToken: generateQrToken('AIF'),
        category: email === BOOTSTRAP_ADMIN_EMAIL ? 'staff' : 'student',
        status: 'active',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          updatedAt: new Date(),
        },
      })
      .returning();
    userRow = inserted;
  }

  let rolesRows = await db.select().from(userRoles).where(eq(userRoles.userId, userRow.id));

  if (rolesRows.length === 0) {
    const initialRole = email === BOOTSTRAP_ADMIN_EMAIL ? 'admin' : 'incubator';
    await db
      .insert(userRoles)
      .values({
        userId: userRow.id,
        role: initialRole,
      })
      .onConflictDoNothing();
    rolesRows = await db.select().from(userRoles).where(eq(userRoles.userId, userRow.id));
  } else if (
    email === BOOTSTRAP_ADMIN_EMAIL &&
    !rolesRows.some((r) => r.role === 'super_admin')
  ) {
    await db
      .insert(userRoles)
      .values({ userId: userRow.id, role: 'super_admin' })
      .onConflictDoNothing();
    rolesRows = await db.select().from(userRoles).where(eq(userRoles.userId, userRow.id));
  }

  return {
    id: userRow.id,
    uid: userRow.uid,
    email: userRow.email,
    fullName: userRow.fullName,
    phone: userRow.phone,
    photoUrl: userRow.photoUrl,
    qrToken: userRow.qrToken,
    category: userRow.category,
    department: userRow.department,
    academicYear: userRow.academicYear,
    registerNumber: userRow.registerNumber,
    employeeId: userRow.employeeId,
    designation: userRow.designation,
    college: userRow.college,
    organization: userRow.organization,
    status: userRow.status,
    roles: rolesRows.map((r) => r.role),
  };
}

async function resolveAuthenticatedUser(req: AuthRequest): Promise<{
  user: DbUserProfile | null;
  token?: string;
  csrfFailed?: boolean;
}> {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    if (token) {
      const localPayload = verifySessionToken(token);
      if (localPayload) {
        const dbUser = await getDbUserById(localPayload.userId);
        return { user: dbUser, token };
      }
      try {
        const decoded = await adminAuth.verifyIdToken(token);
        req.firebaseUser = decoded;
        const dbUser = await getOrCreateDbUser(decoded);
        return { user: dbUser, token };
      } catch {
        return { user: null };
      }
    }
  }

  const cookieToken = parseCookieHeader(req.headers.cookie, SESSION_COOKIE);
  if (cookieToken) {
    const localPayload = verifySessionToken(cookieToken);
    if (localPayload) {
      if (!passesCookieCsrfCheck(req)) {
        return { user: null, csrfFailed: true };
      }
      const dbUser = await getDbUserById(localPayload.userId);
      return { user: dbUser, token: cookieToken };
    }
  }

  return { user: null };
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const result = await resolveAuthenticatedUser(req);
    if (result.csrfFailed) {
      res.status(403).json({ error: 'Cross-origin request rejected.' });
      return;
    }
    if (!result.user) {
      res.status(401).json({ error: 'Authentication required. Please sign in.' });
      return;
    }
    if (result.user.status === 'suspended') {
      res.status(403).json({ error: 'Your account is currently suspended. Contact AIF administration.' });
      return;
    }
    req.dbUser = result.user;
    req.authToken = result.token;
    next();
  } catch (error) {
    console.error('Auth verification error:', error);
    res.status(401).json({ error: 'Invalid or expired sign-in session.' });
  }
};

export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const result = await resolveAuthenticatedUser(req);
    if (result.user && result.user.status !== 'suspended') {
      req.dbUser = result.user;
      req.authToken = result.token;
    }
  } catch {
    // Proceed as unauthenticated for optional routes
  }
  next();
};

export const requireRoles = (...allowedRoles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.dbUser) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const hasAccess = req.dbUser.roles.some(
      (role) => role === 'super_admin' || allowedRoles.includes(role),
    );
    if (!hasAccess) {
      res.status(403).json({ error: 'You do not have permission to access this resource.' });
      return;
    }
    next();
  };
};
