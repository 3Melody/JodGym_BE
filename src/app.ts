import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { requestId } from 'hono/request-id';
import { SYSTEM_EXERCISES_SEED } from '../drizzle/seed-data';
import { env } from './config/env';

export function createApp() {
  const app = new Hono();

  const allowedOrigins = env.CORS_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use('*', requestId());
  app.use(
    '*',
    cors({
      origin: (origin) => {
        if (!origin) return allowedOrigins[0] ?? '*';
        return allowedOrigins.includes(origin) ? origin : null;
      },
      allowHeaders: ['Content-Type', 'Authorization', 'X-Request-Id'],
      allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      credentials: true,
    }),
  );

  app.get('/health', (c) => {
    return c.json({
      ok: true,
      service: 'jodgym-be',
      runtime: 'bun',
      timestamp: new Date().toISOString(),
    });
  });

  // Public canonical system exercises catalog (mirrors offline seed IDs)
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
