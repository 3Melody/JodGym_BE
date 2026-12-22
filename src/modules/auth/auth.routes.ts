import { zValidator } from '@hono/zod-validator';
import { Hono } from 'hono';
import {
  loginInputSchema,
  oauthLoginInputSchema,
  refreshInputSchema,
  registerInputSchema,
} from '../../contracts/sync.contract.js';
import {
  generateOpaqueRefreshToken,
  hashPassword,
  hashRefreshToken,
  signAccessToken,
  verifyPassword,
} from '../../lib/auth-crypto.js';
import {
  type OAuthProvider,
  type VerifiedOAuthIdentity,
  verifyOAuthIdToken,
} from '../../lib/oauth-verifier.js';
import type { BackendDataStore } from '../../storage/types.js';

export interface AuthRouterDeps {
  store: BackendDataStore;
  jwtSecret?: string;
  verifyOAuth?: (params: {
    provider: OAuthProvider;
    idToken: string;
    fallbackDisplayName?: string | null;
  }) => Promise<VerifiedOAuthIdentity>;
}

export function createAuthRoutes(deps: AuthRouterDeps) {
  const router = new Hono();
  const verifyOAuth = deps.verifyOAuth ?? verifyOAuthIdToken;

  async function issueSessionResponse(params: {
    userId: string;
    email: string;
    deviceName?: string | null;
  }) {
    const accessToken = await signAccessToken(
      { userId: params.userId, email: params.email },
      deps.jwtSecret,
    );
    const refresh = generateOpaqueRefreshToken();
    await deps.store.saveRefreshToken({
      userId: params.userId,
      tokenHash: refresh.tokenHash,
      deviceName: params.deviceName ?? null,
      expiresAt: refresh.expiresAt,
    });
    return {
      accessToken,
      refreshToken: refresh.rawToken,
      expiresAt: refresh.expiresAt.toISOString(),
    };
  }

  router.post('/register', zValidator('json', registerInputSchema), async (c) => {
    const body = c.req.valid('json');
    const existing = await deps.store.findUserByEmail(body.email);
    if (existing) {
      return c.json(
        {
          ok: false,
          error: {
            code: 'EMAIL_ALREADY_EXISTS',
            message: 'อีเมลนี้ถูกใช้งานแล้ว กรุณาเข้าสู่ระบบ',
          },
        },
        409,
      );
    }

    const passwordHash = await hashPassword(body.password);
    const { user, profile } = await deps.store.createUserWithProfile({
      email: body.email,
      passwordHash,
      displayName: body.displayName,
      goalType: body.goalType,
      unitSystem: body.unitSystem,
    });

    const tokens = await issueSessionResponse({
      userId: user.id,
      email: user.email,
      deviceName: body.deviceName,
    });

    return c.json(
      {
        ok: true,
        data: {
          user: { id: user.id, email: user.email },
          profile,
          ...tokens,
        },
      },
      201,
    );
  });

  router.post('/login', zValidator('json', loginInputSchema), async (c) => {
    const body = c.req.valid('json');
    const user = await deps.store.findUserByEmail(body.email);
    if (!user || !user.passwordHash) {
      return c.json(
        {
          ok: false,
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง',
          },
        },
        401,
      );
    }

    const valid = await verifyPassword(body.password, user.passwordHash);
    if (!valid) {
      return c.json(
        {
          ok: false,
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง',
          },
        },
        401,
      );
    }

    const profile = await deps.store.getProfileByUserId(user.id);
    const tokens = await issueSessionResponse({
      userId: user.id,
      email: user.email,
      deviceName: body.deviceName,
    });

    return c.json({
      ok: true,
      data: {
        user: { id: user.id, email: user.email },
        profile,
        ...tokens,
      },
    });
  });

  router.post('/refresh', zValidator('json', refreshInputSchema), async (c) => {
    const body = c.req.valid('json');
    const tokenHash = hashRefreshToken(body.refreshToken);
    const user = await deps.store.consumeRefreshTokenForRotation(tokenHash);
    if (!user) {
      return c.json(
        {
          ok: false,
          error: {
            code: 'INVALID_REFRESH_TOKEN',
            message: 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่อีกครั้ง',
          },
        },
        401,
      );
    }

    const tokens = await issueSessionResponse({
      userId: user.id,
      email: user.email,
      deviceName: body.deviceName,
    });

    return c.json({
      ok: true,
      data: {
        user: { id: user.id, email: user.email },
        ...tokens,
      },
    });
  });

  router.post('/logout', zValidator('json', refreshInputSchema), async (c) => {
    const body = c.req.valid('json');
    await deps.store.revokeRefreshToken(hashRefreshToken(body.refreshToken));
    return c.json({ ok: true });
  });

  const handleOAuth = (provider: OAuthProvider) =>
    router.post(
      `/oauth/${provider}`,
      zValidator('json', oauthLoginInputSchema),
      async (c) => {
        const body = c.req.valid('json');
        try {
          const identity = await verifyOAuth({
            provider,
            idToken: body.idToken,
            fallbackDisplayName: body.displayName ?? null,
          });
          const { user, profile } = await deps.store.findOrCreateOAuthUser(identity);
          const tokens = await issueSessionResponse({
            userId: user.id,
            email: user.email,
            deviceName: body.deviceName,
          });
          return c.json({
            ok: true,
            data: {
              user: { id: user.id, email: user.email },
              profile,
              ...tokens,
            },
          });
        } catch (err) {
          return c.json(
            {
              ok: false,
              error: {
                code: 'OAUTH_VERIFICATION_FAILED',
                message:
                  err instanceof Error ? err.message : 'OAuth verification failed',
              },
            },
            401,
          );
        }
      },
    );

  handleOAuth('google');
  handleOAuth('apple');

  return router;
}
