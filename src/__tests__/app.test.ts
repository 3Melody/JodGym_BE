import { describe, expect, it } from 'bun:test';
import { z } from 'zod';
import { SYSTEM_EXERCISES_SEED } from '../../drizzle/seed-data';
import { createApp } from '../create-app.js';
import { loadEnv } from '../config/env.js';

describe('JodGym_BE Milestone 1 Foundation', () => {
  const app = createApp();

  it('returns 200 OK from /health', async () => {
    const res = await app.request('/health');
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok: boolean; service: string };
    expect(body.ok).toBe(true);
    expect(body.service).toBe('jodgym-be');
  });

  it('serves 30+ canonical bilingual system exercises with valid RFC-4122 UUIDs', async () => {
    const uuidSchema = z.string().uuid();
    expect(SYSTEM_EXERCISES_SEED.length).toBeGreaterThanOrEqual(30);

    const seenIds = new Set<string>();
    const seenNames = new Set<string>();

    for (const ex of SYSTEM_EXERCISES_SEED) {
      expect(uuidSchema.safeParse(ex.id).success).toBe(true);
      expect(seenIds.has(ex.id)).toBe(false);
      expect(seenNames.has(ex.name)).toBe(false);
      expect(ex.name.trim().length).toBeGreaterThan(0);
      expect(ex.nameTh.trim().length).toBeGreaterThan(0);
      seenIds.add(ex.id);
      seenNames.add(ex.name);
    }

    const res = await app.request('/api/v1/exercises/system?muscle_group=chest');
    expect(res.status).toBe(200);
    const payload = (await res.json()) as {
      ok: boolean;
      count: number;
      data: Array<{ muscleGroup: string }>;
    };
    expect(payload.ok).toBe(true);
    expect(payload.count).toBeGreaterThanOrEqual(5);
    expect(payload.data.every((item) => item.muscleGroup === 'chest')).toBe(true);
  });

  it('returns structured 404 JSON envelope on unknown routes', async () => {
    const res = await app.request('/api/v1/unknown');
    expect(res.status).toBe(404);
    const payload = (await res.json()) as {
      ok: boolean;
      error: { code: string };
    };
    expect(payload.ok).toBe(false);
    expect(payload.error.code).toBe('NOT_FOUND');
  });

  it('allows CORS preflight from jod-gym-fe.vercel.app and preview subdomains', async () => {
    for (const origin of [
      'https://jod-gym-fe.vercel.app',
      'https://jod-gym-fe-git-main-3melodys-projects.vercel.app',
    ]) {
      const res = await app.request('/api/v1/auth/register', {
        method: 'OPTIONS',
        headers: {
          Origin: origin,
          'Access-Control-Request-Method': 'POST',
          'Access-Control-Request-Headers': 'Content-Type, Authorization',
        },
      });
      expect(res.status).toBe(204);
      expect(res.headers.get('Access-Control-Allow-Origin')).toBe(origin);
    }
  });

  it('rejects insecure default JWT secret in production mode', () => {
    expect(() =>
      loadEnv({
        NODE_ENV: 'production',
        DATABASE_URL: 'postgresql://user:pass@localhost:5432/jodgym',
      }),
    ).toThrow(/JWT_ACCESS_SECRET/);
  });
});
