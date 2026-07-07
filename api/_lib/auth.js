// Auth: scrypt password hashing + signed HttpOnly JWT session cookie.
// All identity flows through getSession(req); swapping to SSO later means replacing
// only this file's getSession/login path, not the data model or routes.
import { SignJWT, jwtVerify } from 'jose';
import { scryptSync, randomBytes, timingSafeEqual } from 'node:crypto';
import { sql } from '@vercel/postgres';

const SECRET = new TextEncoder().encode(process.env.SESSION_SECRET || 'dev-insecure-change-me');
const COOKIE = 'sr_session';
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export function hashPassword(pw) {
  const salt = randomBytes(16);
  const hash = scryptSync(String(pw), salt, 64);
  return salt.toString('hex') + ':' + hash.toString('hex');
}

export function verifyPassword(pw, stored) {
  const [saltHex, hashHex] = String(stored || '').split(':');
  if (!saltHex || !hashHex) return false;
  const hash = Buffer.from(hashHex, 'hex');
  const test = scryptSync(String(pw), Buffer.from(saltHex, 'hex'), 64);
  return hash.length === test.length && timingSafeEqual(hash, test);
}

export async function signSession(userId) {
  return await new SignJWT({ uid: userId })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(SECRET);
}

export function sessionCookie(token, secure) {
  return `${COOKIE}=${token}; HttpOnly; ${secure ? 'Secure; ' : ''}SameSite=Lax; Path=/; Max-Age=${MAX_AGE}`;
}
export function clearCookie(secure) {
  return `${COOKIE}=; HttpOnly; ${secure ? 'Secure; ' : ''}SameSite=Lax; Path=/; Max-Age=0`;
}
export function isSecure(req) {
  return req.headers['x-forwarded-proto'] === 'https';
}

function parseCookies(req) {
  const out = {};
  (req.headers.cookie || '').split(';').forEach((p) => {
    const i = p.indexOf('=');
    if (i > 0) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim());
  });
  return out;
}

// Returns { id, email, role, project_id } or null.
export async function getSession(req) {
  const token = parseCookies(req)[COOKIE];
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, SECRET);
    const { rows } = await sql`SELECT id, email, role, project_id FROM users WHERE id = ${payload.uid}`;
    return rows[0] || null;
  } catch {
    return null;
  }
}

export function requireAuth(handler) {
  return async (req, res) => {
    const user = await getSession(req);
    if (!user) { res.status(401).json({ error: 'Not authenticated' }); return; }
    req.user = user;
    return handler(req, res);
  };
}

export function requireAdmin(handler) {
  return requireAuth(async (req, res) => {
    if (req.user.role !== 'admin') { res.status(403).json({ error: 'Admin only' }); return; }
    return handler(req, res);
  });
}
