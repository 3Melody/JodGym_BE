import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { requestId } from 'hono/request-id';
import { env, envStatus } from './config/env.js';
import { SYSTEM_EXERCISES_SEED } from './db/seed-data.js';
import type { OAuthProvider, VerifiedOAuthIdentity } from './lib/oauth-verifier.js';
import { rateLimit } from './middlewares/rate-limit.middleware.js';
import { createAuthRoutes } from './modules/auth/auth.routes.js';
import { createPresetsRoutes } from './modules/presets/presets.routes.js';
import { createSyncRoutes } from './modules/sync/sync.routes.js';
import { createUsersRoutes } from './modules/users/users.routes.js';
import { InMemoryDataStore } from './storage/memory-store.js';
import { PostgresDataStore } from './storage/postgres-store.js';
import type { BackendDataStore } from './storage/types.js';

export interface CreateAppOptions {
  store?: BackendDataStore;
  jwtSecret?: string;
  enableRateLimit?: boolean;
  verifyOAuth?: (params: {
    provider: OAuthProvider;
    idToken: string;
    fallbackDisplayName?: string | null;
  }) => Promise<VerifiedOAuthIdentity>;
}

export function createApp(options: CreateAppOptions = {}, appInstance?: Hono) {
  const app = appInstance ?? new Hono();
  const useMemoryFallback = process.env.USE_IN_MEMORY_DB === 'true';
  const store =
    options.store ??
    (useMemoryFallback ? new InMemoryDataStore() : new PostgresDataStore());

  const allowedOrigins = env.CORS_ORIGINS.split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  app.use('*', requestId());
  app.use(
    '*',
    cors({
      origin: (origin) => {
        if (!origin) return allowedOrigins[0] ?? '*';
        const normalized = origin.replace(/\/+$/, '');
        if (allowedOrigins.includes('*') || allowedOrigins.includes(normalized)) {
          return origin;
        }
        if (/^https:\/\/jod-?gym-fe[a-z0-9-]*\.vercel\.app$/i.test(normalized)) {
          return origin;
        }
        return null;
      },
      allowHeaders: ['Content-Type', 'Authorization', 'X-Request-Id'],
      allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      maxAge: 86400,
      credentials: true,
    }),
  );

  if (options.enableRateLimit !== false && env.NODE_ENV !== 'test') {
    app.use(
      '/api/v1/auth/*',
      rateLimit({ windowMs: 60_000, maxRequests: 40, keyPrefix: 'auth' }),
    );
    app.use(
      '/api/v1/sync/*',
      rateLimit({ windowMs: 60_000, maxRequests: 180, keyPrefix: 'sync' }),
    );
  }

  app.get('/', (c) => {
    return c.json({
      ok: true,
      service: 'jodgym-be',
      version: '1.3.0',
      health: '/health',
    });
  });

  app.get('/health', (c) => {
    return c.json({
      ok: true,
      service: 'jodgym-be',
      version: '1.3.0',
      runtime: typeof Bun !== 'undefined' ? 'bun' : 'node',
      storage: useMemoryFallback || options.store ? 'memory' : 'postgresql',
      databaseConfigured: envStatus.hasDatabaseUrl,
      jwtConfigured: envStatus.hasCustomJwtSecret,
      ...(envStatus.warning ? { warning: envStatus.warning } : {}),
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/v1/exercises/system', (c) => {
    const muscleGroup = c.req.query('muscle_group');
    const items = muscleGroup
      ? SYSTEM_EXERCISES_SEED.filter((ex) => ex.muscleGroup === muscleGroup)
      : SYSTEM_EXERCISES_SEED;

    return c.json({
      ok: true,
      count: items.length,
      data: items,
    });
  });

  app.route(
    '/api/v1/auth',
    createAuthRoutes({
      store,
      jwtSecret: options.jwtSecret,
      verifyOAuth: options.verifyOAuth,
    }),
  );

  app.route(
    '/api/v1/users',
    createUsersRoutes({
      store,
      jwtSecret: options.jwtSecret,
    }),
  );

  app.route(
    '/api/v1/presets',
    createPresetsRoutes({
      store,
    }),
  );

  app.route(
    '/api/v1/sync',
    createSyncRoutes({
      store,
      jwtSecret: options.jwtSecret,
    }),
  );

  app.notFound((c) => {
    return c.json(
      {
        ok: false,
        error: {
          code: 'NOT_FOUND',
          message: `Route ${c.req.method} ${c.req.path} not found`,
        },
      },
      404,
    );
  });

  app.onError((err, c) => {
    console.error(`[error] ${c.req.method} ${c.req.path}:`, err);
    return c.json(
      {
        ok: false,
        error: {
          code: 'INTERNAL_SERVER_ERROR',
          message:
            env.NODE_ENV === 'production'
              ? 'An unexpected server error occurred'
              : err.message,
        },
      },
      500,
    );
  });

  return app;
}

export type AppType = ReturnType<typeof createApp>;
