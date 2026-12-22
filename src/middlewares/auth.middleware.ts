import type { Context, MiddlewareHandler } from 'hono';
import { type AccessTokenPayload, verifyAccessToken } from '../lib/auth-crypto.js';

export type AppVariables = {
  authUser: AccessTokenPayload;
};

export function requireAuth(jwtSecret?: string): MiddlewareHandler<{
  Variables: AppVariables;
}> {
  return async (c, next) => {
    const authHeader = c.req.header('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return c.json(
        {
          ok: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Missing or invalid Authorization Bearer header',
          },
        },
        401,
      );
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      return c.json(
        {
          ok: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Empty Bearer token',
          },
        },
        401,
      );
    }

    try {
      const payload = await verifyAccessToken(token, jwtSecret);
      c.set('authUser', payload);
      await next();
    } catch {
      return c.json(
        {
          ok: false,
          error: {
            code: 'TOKEN_EXPIRED_OR_INVALID',
            message: 'Access token expired or invalid',
          },
        },
        401,
      );
    }
  };
}

export function getAuthUser(c: Context<{ Variables: AppVariables }>): AccessTokenPayload {
  return c.get('authUser');
}
