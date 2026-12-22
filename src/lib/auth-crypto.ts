import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { jwtVerify, SignJWT } from 'jose';
import { env } from '../config/env.js';

const scryptAsync = promisify(scrypt);

export interface AccessTokenPayload {
  userId: string;
  email: string;
}

const ACCESS_TOKEN_TTL = '15m';
const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

function getSecretKey(secret: string = env.JWT_ACCESS_SECRET): Uint8Array {
  return new TextEncoder().encode(secret);
}

export async function signAccessToken(
  payload: AccessTokenPayload,
  secret?: string,
): Promise<string> {
  return new SignJWT({ email: payload.email })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setSubject(payload.userId)
    .setIssuedAt()
    .setExpirationTime(ACCESS_TOKEN_TTL)
    .sign(getSecretKey(secret));
}

export async function verifyAccessToken(
  token: string,
  secret?: string,
): Promise<AccessTokenPayload> {
  const { payload } = await jwtVerify(token, getSecretKey(secret), {
    algorithms: ['HS256'],
  });

  if (typeof payload.sub !== 'string' || typeof payload.email !== 'string') {
    throw new Error('Malformed JWT claims');
  }

  return {
    userId: payload.sub,
    email: payload.email,
  };
}

export function generateOpaqueRefreshToken(): {
  rawToken: string;
  tokenHash: string;
  expiresAt: Date;
} {
  const rawToken = randomBytes(32).toString('base64url');
  return {
    rawToken,
    tokenHash: hashRefreshToken(rawToken),
    expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
  };
}

export function hashRefreshToken(rawToken: string): string {
  return createHash('sha256').update(rawToken).digest('hex');
}

export async function hashPassword(plainPassword: string): Promise<string> {
  if (typeof Bun !== 'undefined' && Bun.password) {
    return Bun.password.hash(plainPassword, {
      algorithm: 'argon2id',
      memoryCost: 19456,
      timeCost: 2,
    });
  }

  const salt = randomBytes(16).toString('hex');
  const derived = (await scryptAsync(plainPassword, salt, 64)) as Buffer;
  return `scrypt$${salt}$${derived.toString('hex')}`;
}

export async function verifyPassword(
  plainPassword: string,
  passwordHash: string,
): Promise<boolean> {
  if (passwordHash.startsWith('scrypt$')) {
    const parts = passwordHash.split('$');
    const salt = parts[1];
    const expectedHex = parts[2];
    if (!salt || !expectedHex) return false;
    const derived = (await scryptAsync(plainPassword, salt, 64)) as Buffer;
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return timingSafeEqual(derived, expected);
  }

  if (typeof Bun !== 'undefined' && Bun.password) {
    return Bun.password.verify(plainPassword, passwordHash);
  }

  return false;
}
