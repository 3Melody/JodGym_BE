import { jwtVerify, SignJWT } from 'jose';
import { env } from '../config/env';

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
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  const rawToken = Buffer.from(bytes).toString('base64url');
  return {
    rawToken,
    tokenHash: hashRefreshToken(rawToken),
    expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
  };
}

export function hashRefreshToken(rawToken: string): string {
  const hasher = new Bun.CryptoHasher('sha256');
  hasher.update(rawToken);
  return hasher.digest('hex');
}

export async function hashPassword(plainPassword: string): Promise<string> {
  return Bun.password.hash(plainPassword, {
    algorithm: 'argon2id',
    memoryCost: 19456,
    timeCost: 2,
  });
}

export async function verifyPassword(
  plainPassword: string,
  passwordHash: string,
): Promise<boolean> {
  return Bun.password.verify(plainPassword, passwordHash);
}
