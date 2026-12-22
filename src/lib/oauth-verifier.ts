import { createRemoteJWKSet, jwtVerify } from 'jose';
import { env } from '../config/env.js';

export type OAuthProvider = 'google' | 'apple';

export interface VerifiedOAuthIdentity {
  provider: OAuthProvider;
  providerAccountId: string;
  email: string;
  displayName: string | null;
}

const googleJwks = createRemoteJWKSet(
  new URL('https://www.googleapis.com/oauth2/v3/certs'),
);
const appleJwks = createRemoteJWKSet(new URL('https://appleid.apple.com/auth/keys'));

export async function verifyOAuthIdToken(params: {
  provider: OAuthProvider;
  idToken: string;
  fallbackDisplayName?: string | null;
}): Promise<VerifiedOAuthIdentity> {
  if (params.provider === 'google') {
    if (!env.GOOGLE_CLIENT_ID) {
      throw new Error('GOOGLE_CLIENT_ID is not configured on the server');
    }
    const { payload } = await jwtVerify(params.idToken, googleJwks, {
      issuer: ['https://accounts.google.com', 'accounts.google.com'],
      audience: env.GOOGLE_CLIENT_ID,
    });
    if (typeof payload.sub !== 'string' || typeof payload.email !== 'string') {
      throw new Error('Google ID token missing sub or email claim');
    }
    return {
      provider: 'google',
      providerAccountId: payload.sub,
      email: payload.email.toLowerCase(),
      displayName:
        (typeof payload.name === 'string' ? payload.name : null) ??
        params.fallbackDisplayName ??
        null,
    };
  }

  const { payload } = await jwtVerify(params.idToken, appleJwks, {
    issuer: 'https://appleid.apple.com',
    audience: env.APPLE_BUNDLE_ID,
  });

  if (typeof payload.sub !== 'string') {
    throw new Error('Apple ID token missing sub claim');
  }

  const email =
    typeof payload.email === 'string'
      ? payload.email.toLowerCase()
      : `${payload.sub}@privaterelay.appleid.com`;

  return {
    provider: 'apple',
    providerAccountId: payload.sub,
    email,
    displayName: params.fallbackDisplayName ?? null,
  };
}
