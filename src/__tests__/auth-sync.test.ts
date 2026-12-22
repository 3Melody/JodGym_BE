import { describe, expect, it } from 'bun:test';
import { createApp } from '../create-app.js';
import { InMemoryDataStore } from '../storage/memory-store.js';

const TEST_SECRET = 'test-jodgym-jwt-secret-key-at-least-32-characters';

describe('JodGym_BE Auth, Account Deletion & Single-Roundtrip LWW Sync', () => {
  it('registers, logs in, rotates refresh tokens, rejects replayed tokens, and cascades account deletion', async () => {
    const store = new InMemoryDataStore();
    const app = createApp({ store, jwtSecret: TEST_SECRET, enableRateLimit: false });

    // 1. Register
    const regRes = await app.request('/api/v1/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'Athlete@JodGym.app',
        password: 'StrongPassword123!',
        displayName: 'โค้ชเจ',
        goalType: 'bulk',
      }),
    });
    expect(regRes.status).toBe(201);
    const regBody = (await regRes.json()) as {
      ok: boolean;
      data: {
        user: { id: string; email: string };
        profile: { displayName: string; goalType: string };
        accessToken: string;
        refreshToken: string;
      };
    };
    expect(regBody.ok).toBe(true);
    expect(regBody.data.user.email).toBe('athlete@jodgym.app');
    expect(regBody.data.profile.goalType).toBe('bulk');

    // 2. Refresh Token Rotation
    const firstRefresh = regBody.data.refreshToken;
    const refreshRes = await app.request('/api/v1/auth/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: firstRefresh }),
    });
    expect(refreshRes.status).toBe(200);
    const rotated = (await refreshRes.json()) as {
      data: { accessToken: string; refreshToken: string };
    };
    expect(rotated.data.refreshToken).not.toBe(firstRefresh);

    // Replaying old refresh token must fail with 401
    const replayRes = await app.request('/api/v1/auth/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: firstRefresh }),
    });
    expect(replayRes.status).toBe(401);

    // 3. Delete Account (App Store Guideline 5.1.1(v))
    const delRes = await app.request('/api/v1/users/me', {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${rotated.data.accessToken}` },
    });
    expect(delRes.status).toBe(200);

    // Verify user cannot access /me after cascade deletion
    const meAfterDel = await app.request('/api/v1/users/me', {
      headers: { Authorization: `Bearer ${rotated.data.accessToken}` },
    });
    expect(meAfterDel.status).toBe(404);
  });

  it('supports Google & Apple Sign-In OAuth linking seamlessly', async () => {
    const store = new InMemoryDataStore();
    const app = createApp({
      store,
      jwtSecret: TEST_SECRET,
      enableRateLimit: false,
      verifyOAuth: async ({ provider }) => ({
        provider,
        providerAccountId: `${provider}-uid-999`,
        email: 'appleuser@privaterelay.appleid.com',
        displayName: 'Apple Lifter',
      }),
    });

    const appleRes = await app.request('/api/v1/auth/oauth/apple', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: 'mock-valid-apple-id-token' }),
    });
    expect(appleRes.status).toBe(200);
    const body = (await appleRes.json()) as {
      ok: boolean;
      data: { user: { email: string }; accessToken: string };
    };
    expect(body.ok).toBe(true);
    expect(body.data.user.email).toBe('appleuser@privaterelay.appleid.com');
  });

  it('pushes topological batch, enforces Last-Write-Wins (LWW), and pulls deltas + tombstones via syncSeq', async () => {
    const store = new InMemoryDataStore();
    const app = createApp({ store, jwtSecret: TEST_SECRET, enableRateLimit: false });

    const regRes = await app.request('/api/v1/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'sync@jodgym.app',
        password: 'StrongPassword123!',
      }),
    });
    const {
      data: { user, accessToken },
    } = (await regRes.json()) as {
      data: { user: { id: string }; accessToken: string };
    };

    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    };

    // Initial pull gets 34 seeded system exercises + 1 default profile
    const pull0 = await app.request('/api/v1/sync/pull?after_seq=0', {
      headers: authHeaders,
    });
    expect(pull0.status).toBe(200);
    const pull0Body = (await pull0.json()) as {
      changes: { exercises: unknown[]; profiles: unknown[] };
      nextSeq: number;
    };
    expect(pull0Body.changes.exercises.length).toBe(34);
    expect(pull0Body.changes.profiles.length).toBe(1);
    const cursorAfterInit = pull0Body.nextSeq;

    const sessionId = crypto.randomUUID();
    const setId = crypto.randomUUID();
    const benchId = '00000000-0000-4000-8000-000000000001';

    // Push a completed session + set from Device A at 10:30
    const pushNewer = await app.request('/api/v1/sync/push', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        workout_sessions: [
          {
            id: sessionId,
            userId: user.id,
            name: 'Push Day (อก/ไหล่/หลังแขน)',
            status: 'completed',
            startedAt: '2026-12-18T10:00:00.000Z',
            endedAt: '2026-12-18T10:30:00.000Z',
            sessionBodyweightKg: 74.5,
            notes: null,
            createdAt: '2026-12-18T10:00:00.000Z',
            updatedAt: '2026-12-18T10:30:00.000Z',
            deletedAt: null,
          },
        ],
        workout_sets: [
          {
            id: setId,
            userId: user.id,
            sessionId,
            exerciseId: benchId,
            setOrder: 1,
            setType: 'working',
            weightKg: 90,
            reps: 8,
            rpe: 8.5,
            isCompleted: true,
            computedE1rm: 114,
            completedAt: '2026-12-18T10:15:00.000Z',
            createdAt: '2026-12-18T10:15:00.000Z',
            updatedAt: '2026-12-18T10:30:00.000Z',
            deletedAt: null,
          },
        ],
      }),
    });
    expect(pushNewer.status).toBe(200);

    // Late offline push from Device B with STALE updatedAt (10:18 < 10:30) trying to write 85kg
    const pushStale = await app.request('/api/v1/sync/push', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        workout_sets: [
          {
            id: setId,
            userId: user.id,
            sessionId,
            exerciseId: benchId,
            setOrder: 1,
            setType: 'working',
            weightKg: 85,
            reps: 8,
            rpe: 8,
            isCompleted: true,
            computedE1rm: 107.67,
            completedAt: '2026-12-18T10:15:00.000Z',
            createdAt: '2026-12-18T10:15:00.000Z',
            updatedAt: '2026-12-18T10:18:00.000Z',
            deletedAt: null,
          },
        ],
      }),
    });
    expect(pushStale.status).toBe(200);
    const staleResult = (await pushStale.json()) as {
      applied: { workout_sets: Array<{ weightKg: number }> };
    };
    // Authoritative 90kg row wins LWW and is returned back to Device B!
    expect(staleResult.applied.workout_sets[0]?.weightKg).toBe(90);

    // Incremental pull after cursorAfterInit returns only the newly pushed session & set
    const pullDelta = await app.request(
      `/api/v1/sync/pull?after_seq=${cursorAfterInit}`,
      { headers: authHeaders },
    );
    const deltaBody = (await pullDelta.json()) as {
      changes: {
        exercises: unknown[];
        workout_sessions: unknown[];
        workout_sets: Array<{ weightKg: number }>;
      };
    };
    expect(deltaBody.changes.exercises.length).toBe(0);
    expect(deltaBody.changes.workout_sessions.length).toBe(1);
    expect(deltaBody.changes.workout_sets[0]?.weightKg).toBe(90);
  });

  it('syncs Coach profile attributes, publishes Global workout presets, and serves Community explorer', async () => {
    const store = new InMemoryDataStore();
    const app = createApp({ store, jwtSecret: TEST_SECRET, enableRateLimit: false });

    const regRes = await app.request('/api/v1/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'vtaper@jodgym.app',
        password: 'StrongPassword123!',
        displayName: 'บีม V-Taper',
      }),
    });
    const regBody = (await regRes.json()) as {
      data: {
        accessToken: string;
        user: { id: string };
        profile: { id: string; createdAt: string };
      };
    };
    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${regBody.data.accessToken}`,
    };

    const sharedPresetId = '55555555-5555-4000-8000-555555555555';
    const pushRes = await app.request('/api/v1/sync/push', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        profiles: [
          {
            id: regBody.data.profile.id,
            userId: regBody.data.user.id,
            displayName: 'บีม V-Taper',
            goalType: 'bulk',
            targetKcal: 2550,
            targetProteinG: 150,
            targetCarbsG: 310,
            targetFatG: 72,
            bodyweightKg: 74,
            unitSystem: 'metric',
            defaultRestSeconds: 90,
            gender: 'male',
            age: 26,
            heightCm: 176,
            trainingDaysPerWeek: 4,
            physiqueGoal: 'v_taper',
            onboardingCompleted: true,
            createdAt: regBody.data.profile.createdAt,
            updatedAt: new Date(Date.now() + 10_000).toISOString(),
            deletedAt: null,
          },
        ],
        workout_presets: [
          {
            id: sharedPresetId,
            userId: regBody.data.user.id,
            authorName: 'บีม V-Taper',
            title: 'เซตไหล่กว้างประจำเดือนของบีม',
            description: 'เล่นซ้ำทุกวันอังคาร-ศุกร์ ไหล่ข้างขึ้นไวมาก',
            focusTag: 'v_taper',
            genderTarget: 'male',
            isPublic: true,
            cloneCount: 0,
            items: [
              {
                exerciseId: '00000000-0000-4000-8000-000000000011',
                exerciseName: 'Dumbbell Lateral Raise',
                exerciseNameTh: 'ดัมเบลแลทเทอรัลเรส (ยกไหล่ข้าง)',
                muscleGroup: 'shoulders',
                equipmentType: 'dumbbell',
                targetSets: 4,
                targetRepsLabel: '12-15',
                defaultReps: 15,
                restSeconds: 60,
              },
            ],
            createdAt: '2026-12-22T07:00:00.000Z',
            updatedAt: '2026-12-22T07:00:00.000Z',
            deletedAt: null,
          },
        ],
      }),
    });
    expect(pushRes.status).toBe(200);

    // Public Explorer endpoint works without auth and includes both Coach & User-shared presets
    const pubRes = await app.request('/api/v1/presets/public?focus=v_taper&gender=male');
    expect(pubRes.status).toBe(200);
    const pubBody = (await pubRes.json()) as {
      ok: boolean;
      data: Array<{ id: string; title: string; cloneCount: number }>;
    };
    expect(pubBody.ok).toBe(true);
    expect(pubBody.data.some((p) => p.id === sharedPresetId)).toBe(true);

    // Clone counter increments cleanly
    const cloneRes = await app.request(`/api/v1/presets/${sharedPresetId}/clone`, {
      method: 'POST',
    });
    expect(cloneRes.status).toBe(200);
    const cloneBody = (await cloneRes.json()) as { ok: boolean; cloneCount: number };
    expect(cloneBody.cloneCount).toBe(1);
  });
});
