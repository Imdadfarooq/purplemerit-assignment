import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import { env } from '../config/env.js';
import { store } from '../db/store.js';

interface AccessClaims {
  sub: string;
  typ: 'access';
}
interface RefreshClaims {
  sub: string;
  jti: string;
  typ: 'refresh';
}

export const REFRESH_COOKIE = 'cr_refresh';

export function signAccessToken(userId: string) {
  return jwt.sign({ sub: userId, typ: 'access' } satisfies AccessClaims, env.JWT_ACCESS_SECRET, {
    expiresIn: env.ACCESS_TOKEN_TTL as jwt.SignOptions['expiresIn'],
  });
}

export function verifyAccessToken(token: string): string | null {
  try {
    const claims = jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessClaims;
    return claims.typ === 'access' ? claims.sub : null;
  } catch {
    return null;
  }
}

/** Creates a refresh session (stored server-side so it can be revoked/rotated). */
export function issueRefreshToken(userId: string) {
  const jti = randomUUID();
  const expiresAt = new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 86_400_000);
  store.db.sessions.push({ id: jti, userId, expiresAt: expiresAt.toISOString(), revokedAt: null, createdAt: new Date().toISOString() });
  store.persist();
  const token = jwt.sign({ sub: userId, jti, typ: 'refresh' } satisfies RefreshClaims, env.JWT_REFRESH_SECRET, {
    expiresIn: `${env.REFRESH_TOKEN_TTL_DAYS}d`,
  });
  return { token, expiresAt };
}

export function verifyRefreshToken(token: string) {
  try {
    const claims = jwt.verify(token, env.JWT_REFRESH_SECRET) as RefreshClaims;
    if (claims.typ !== 'refresh') return null;
    const session = store.db.sessions.find((s) => s.id === claims.jti);
    if (!session || session.revokedAt || new Date(session.expiresAt) < new Date()) return null;
    return session;
  } catch {
    return null;
  }
}

export function revokeSession(jti: string) {
  const s = store.db.sessions.find((x) => x.id === jti);
  if (s && !s.revokedAt) {
    s.revokedAt = new Date().toISOString();
    store.persist();
  }
}
