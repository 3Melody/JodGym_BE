import type {
  BodyCheckinDto,
  ExerciseDto,
  FoodItemDto,
  FoodLogDto,
  ProfileDto,
  SyncBatchPayload,
  WorkoutPresetDto,
  WorkoutSessionDto,
  WorkoutSetDto,
} from '../contracts/sync.contract.js';
import { OFFICIAL_COACH_PRESETS } from '../db/coach-presets-seed.js';
import { SYSTEM_EXERCISES_SEED } from '../db/seed-data.js';
import type { OAuthProvider } from '../lib/oauth-verifier.js';
import type {
  BackendDataStore,
  PublicPresetsFilter,
  StoredRefreshToken,
  StoredUser,
  SyncPullResult,
} from './types.js';

function isNewerOrEqual(incomingIso: string, existingIso: string): boolean {
  return Date.parse(incomingIso) >= Date.parse(existingIso);
}

/**
 * Full ACID-equivalent in-memory store with global monotonic syncSeq,
 * Last-Write-Wins conflict guard, and Cascade Account Deletion.
 * Powers deterministic HTTP integration tests without requiring a running Docker daemon.
 */
export class InMemoryDataStore implements BackendDataStore {
  private seq = 0;
  private users = new Map<string, StoredUser>();
  private oauth = new Map<string, string>(); // `${provider}:${accountId}` -> userId
  private refreshTokens = new Map<string, StoredRefreshToken>();
  private profiles = new Map<string, ProfileDto>(); // keyed by userId
  private exercises = new Map<string, ExerciseDto>();
  private presets = new Map<string, WorkoutPresetDto>();
  private coachCloneCounts = new Map<string, number>();
  private sessions = new Map<string, WorkoutSessionDto>();
  private sets = new Map<string, WorkoutSetDto>();
  private foodItems = new Map<string, FoodItemDto>();
  private foodLogs = new Map<string, FoodLogDto>();
  private bodyCheckins = new Map<string, BodyCheckinDto>();

  constructor() {
    const seedTime = '2026-01-01T00:00:00.000Z';
    for (const item of SYSTEM_EXERCISES_SEED) {
      this.seq += 1;
      this.exercises.set(item.id, {
        id: item.id,
        userId: null,
        isSystem: true,
        name: item.name,
        nameTh: item.nameTh,
        muscleGroup: item.muscleGroup,
        equipmentType: item.equipmentType,
        notes: item.notes,
        createdAt: seedTime,
        updatedAt: seedTime,
        serverUpdatedAt: seedTime,
        syncSeq: this.seq,
        deletedAt: null,
      });
    }
  }

  private nextSeq(): number {
    this.seq += 1;
    return this.seq;
  }

  async findUserByEmail(email: string): Promise<StoredUser | null> {
    const norm = email.trim().toLowerCase();
    for (const u of this.users.values()) {
      if (u.email === norm) return u;
    }
    return null;
  }

  async findUserById(userId: string): Promise<StoredUser | null> {
    return this.users.get(userId) ?? null;
  }

  async getProfileByUserId(userId: string): Promise<ProfileDto | null> {
    return this.profiles.get(userId) ?? null;
  }

  async createUserWithProfile(params: {
    email: string;
    passwordHash: string | null;
    displayName?: string | null;
    goalType?: 'cut' | 'maintain' | 'bulk';
    unitSystem?: 'metric' | 'imperial';
  }): Promise<{ user: StoredUser; profile: ProfileDto }> {
    const now = new Date().toISOString();
    const normEmail = params.email.trim().toLowerCase();
    const user: StoredUser = {
      id: crypto.randomUUID(),
      email: normEmail,
      passwordHash: params.passwordHash,
      createdAt: now,
      updatedAt: now,
    };
    this.users.set(user.id, user);

    const profile: ProfileDto = {
      id: crypto.randomUUID(),
      userId: user.id,
      displayName: params.displayName?.trim() || normEmail.split('@')[0] || 'นักเพาะกาย',
      goalType: params.goalType ?? 'maintain',
      targetKcal: 2200,
      targetProteinG: 160,
      targetCarbsG: 220,
      targetFatG: 70,
      bodyweightKg: null,
      unitSystem: params.unitSystem ?? 'metric',
      defaultRestSeconds: 90,
      gender: null,
      age: null,
      heightCm: null,
      trainingDaysPerWeek: null,
      physiqueGoal: null,
      trainingLocation: 'gym',
      homeEquipment: [],
      onboardingCompleted: false,
      checkinFrequency: 'weekly',
      checkinWeekday: 0,
      checkinMonthDay: 1,
      createdAt: now,
      updatedAt: now,
      serverUpdatedAt: now,
      syncSeq: this.nextSeq(),
      deletedAt: null,
    };
    this.profiles.set(user.id, profile);

    return { user, profile };
  }

  async findOrCreateOAuthUser(params: {
    provider: OAuthProvider;
    providerAccountId: string;
    email: string;
    displayName: string | null;
  }): Promise<{ user: StoredUser; profile: ProfileDto }> {
    const oauthKey = `${params.provider}:${params.providerAccountId}`;
    const existingUserId = this.oauth.get(oauthKey);
    if (existingUserId) {
      const user = this.users.get(existingUserId);
      const profile = this.profiles.get(existingUserId);
      if (user && profile) return { user, profile };
    }

    const byEmail = await this.findUserByEmail(params.email);
    if (byEmail) {
      this.oauth.set(oauthKey, byEmail.id);
      const profile = this.profiles.get(byEmail.id)!;
      return { user: byEmail, profile };
    }

    const created = await this.createUserWithProfile({
      email: params.email,
      passwordHash: null,
      displayName: params.displayName,
    });
    this.oauth.set(oauthKey, created.user.id);
    return created;
  }

  async saveRefreshToken(params: {
    userId: string;
    tokenHash: string;
    deviceName?: string | null;
    expiresAt: Date;
  }): Promise<void> {
    this.refreshTokens.set(params.tokenHash, {
      id: crypto.randomUUID(),
      userId: params.userId,
      tokenHash: params.tokenHash,
      deviceName: params.deviceName ?? null,
      expiresAt: params.expiresAt,
      revokedAt: null,
    });
  }

  async consumeRefreshTokenForRotation(tokenHash: string): Promise<StoredUser | null> {
    const entry = this.refreshTokens.get(tokenHash);
    if (!entry) return null;
    if (entry.revokedAt !== null || entry.expiresAt.getTime() <= Date.now()) {
      return null;
    }
    entry.revokedAt = new Date();
    return this.users.get(entry.userId) ?? null;
  }

  async revokeRefreshToken(tokenHash: string): Promise<void> {
    const entry = this.refreshTokens.get(tokenHash);
    if (entry) {
      entry.revokedAt = new Date();
    }
  }

  async deleteUserCascade(userId: string): Promise<boolean> {
    if (!this.users.has(userId)) return false;
    this.users.delete(userId);
    this.profiles.delete(userId);

    for (const [k, v] of this.oauth) {
      if (v === userId) this.oauth.delete(k);
    }
    for (const [k, v] of this.refreshTokens) {
      if (v.userId === userId) this.refreshTokens.delete(k);
    }
    for (const [k, v] of this.exercises) {
      if (!v.isSystem && v.userId === userId) this.exercises.delete(k);
    }
    for (const [k, v] of this.presets) {
      if (v.userId === userId) this.presets.delete(k);
    }
    for (const [k, v] of this.sessions) {
      if (v.userId === userId) this.sessions.delete(k);
    }
    for (const [k, v] of this.sets) {
      if (v.userId === userId) this.sets.delete(k);
    }
    for (const [k, v] of this.foodItems) {
      if (v.userId === userId) this.foodItems.delete(k);
    }
    for (const [k, v] of this.foodLogs) {
      if (v.userId === userId) this.foodLogs.delete(k);
    }
    for (const [k, v] of this.bodyCheckins) {
      if (v.userId === userId) this.bodyCheckins.delete(k);
    }
    return true;
  }

  async pushSyncBatch(
    userId: string,
    batch: SyncBatchPayload,
  ): Promise<SyncBatchPayload> {
    const nowIso = new Date().toISOString();
    const applied: SyncBatchPayload = {
      profiles: [],
      exercises: [],
      workout_presets: [],
      workout_sessions: [],
      workout_sets: [],
      food_items: [],
      food_logs: [],
      body_checkins: [],
    };

    for (const item of batch.profiles) {
      const existing = this.profiles.get(userId);
      if (existing && !isNewerOrEqual(item.updatedAt, existing.updatedAt)) {
        applied.profiles.push(existing);
        continue;
      }
      const next: ProfileDto = {
        ...item,
        id: existing?.id ?? item.id,
        userId,
        createdAt: existing?.createdAt ?? item.createdAt,
        serverUpdatedAt: nowIso,
        syncSeq: this.nextSeq(),
      };
      this.profiles.set(userId, next);
      applied.profiles.push(next);
    }

    for (const item of batch.exercises) {
      if (item.isSystem) continue;
      const existing = this.exercises.get(item.id);
      if (existing?.isSystem || (existing && existing.userId !== userId)) continue;
      if (existing && !isNewerOrEqual(item.updatedAt, existing.updatedAt)) {
        applied.exercises.push(existing);
        continue;
      }
      const next: ExerciseDto = {
        ...item,
        userId,
        isSystem: false,
        createdAt: existing?.createdAt ?? item.createdAt,
        serverUpdatedAt: nowIso,
        syncSeq: this.nextSeq(),
      };
      this.exercises.set(item.id, next);
      applied.exercises.push(next);
    }

    for (const item of batch.workout_presets ?? []) {
      const existing = this.presets.get(item.id);
      if (existing && existing.userId !== userId) continue;
      if (existing && !isNewerOrEqual(item.updatedAt, existing.updatedAt)) {
        applied.workout_presets.push(existing);
        continue;
      }
      const authorProfile = this.profiles.get(userId);
      const next: WorkoutPresetDto = {
        ...item,
        userId,
        authorName:
          item.authorName?.trim() ||
          authorProfile?.displayName?.trim() ||
          'นักเพาะกาย',
        isSystemCoach: false,
        cloneCount: existing?.cloneCount ?? item.cloneCount ?? 0,
        createdAt: existing?.createdAt ?? item.createdAt,
        serverUpdatedAt: nowIso,
        syncSeq: this.nextSeq(),
      };
      this.presets.set(item.id, next);
      applied.workout_presets.push(next);
    }

    for (const item of batch.food_items) {
      const existing = this.foodItems.get(item.id);
      if (existing && existing.userId !== userId) continue;
      if (existing && !isNewerOrEqual(item.updatedAt, existing.updatedAt)) {
        applied.food_items.push(existing);
        continue;
      }
      const next: FoodItemDto = {
        ...item,
        userId,
        createdAt: existing?.createdAt ?? item.createdAt,
        serverUpdatedAt: nowIso,
        syncSeq: this.nextSeq(),
      };
      this.foodItems.set(item.id, next);
      applied.food_items.push(next);
    }

    for (const item of batch.workout_sessions) {
      const existing = this.sessions.get(item.id);
      if (existing && existing.userId !== userId) continue;
      if (existing && !isNewerOrEqual(item.updatedAt, existing.updatedAt)) {
        applied.workout_sessions.push(existing);
        continue;
      }
      const next: WorkoutSessionDto = {
        ...item,
        userId,
        createdAt: existing?.createdAt ?? item.createdAt,
        serverUpdatedAt: nowIso,
        syncSeq: this.nextSeq(),
      };
      this.sessions.set(item.id, next);
      applied.workout_sessions.push(next);
    }

    for (const item of batch.workout_sets) {
      const parentSession = this.sessions.get(item.sessionId);
      if (!parentSession || parentSession.userId !== userId) {
        throw new Error(`Session ${item.sessionId} does not belong to user`);
      }
      const existing = this.sets.get(item.id);
      if (existing && existing.userId !== userId) continue;
      if (existing && !isNewerOrEqual(item.updatedAt, existing.updatedAt)) {
        applied.workout_sets.push(existing);
        continue;
      }
      const next: WorkoutSetDto = {
        ...item,
        userId,
        createdAt: existing?.createdAt ?? item.createdAt,
        serverUpdatedAt: nowIso,
        syncSeq: this.nextSeq(),
      };
      this.sets.set(item.id, next);
      applied.workout_sets.push(next);
    }

    for (const item of batch.food_logs) {
      const existing = this.foodLogs.get(item.id);
      if (existing && existing.userId !== userId) continue;
      if (existing && !isNewerOrEqual(item.updatedAt, existing.updatedAt)) {
        applied.food_logs.push(existing);
        continue;
      }
      const next: FoodLogDto = {
        ...item,
        userId,
        createdAt: existing?.createdAt ?? item.createdAt,
        serverUpdatedAt: nowIso,
        syncSeq: this.nextSeq(),
      };
      this.foodLogs.set(item.id, next);
      applied.food_logs.push(next);
    }

    for (const item of batch.body_checkins ?? []) {
      const existing = this.bodyCheckins.get(item.id);
      if (existing && existing.userId !== userId) continue;
      if (existing && !isNewerOrEqual(item.updatedAt, existing.updatedAt)) {
        applied.body_checkins.push(existing);
        continue;
      }
      const next: BodyCheckinDto = {
        ...item,
        userId,
        createdAt: existing?.createdAt ?? item.createdAt,
        serverUpdatedAt: nowIso,
        syncSeq: this.nextSeq(),
      };
      this.bodyCheckins.set(item.id, next);
      applied.body_checkins.push(next);
    }

    return applied;
  }

  async pullSyncDelta(
    userId: string,
    afterSeq: number,
    limit: number,
  ): Promise<SyncPullResult> {
    const collect = <T extends { syncSeq?: number }>(items: T[]) => {
      const filtered = items
        .filter((r) => (r.syncSeq ?? 0) > afterSeq)
        .sort((a, b) => (a.syncSeq ?? 0) - (b.syncSeq ?? 0));
      return {
        sliced: filtered.slice(0, limit),
        overflow: filtered.length > limit,
      };
    };

    const p = collect(
      Array.from(this.profiles.values()).filter((r) => r.userId === userId),
    );
    const e = collect(
      Array.from(this.exercises.values()).filter(
        (r) => r.isSystem || r.userId === userId,
      ),
    );
    const wp = collect(
      Array.from(this.presets.values()).filter((r) => r.userId === userId),
    );
    const ws = collect(
      Array.from(this.sessions.values()).filter((r) => r.userId === userId),
    );
    const wset = collect(
      Array.from(this.sets.values()).filter((r) => r.userId === userId),
    );
    const fi = collect(
      Array.from(this.foodItems.values()).filter((r) => r.userId === userId),
    );
    const fl = collect(
      Array.from(this.foodLogs.values()).filter((r) => r.userId === userId),
    );
    const bc = collect(
      Array.from(this.bodyCheckins.values()).filter((r) => r.userId === userId),
    );

    const allSeqs = [
      afterSeq,
      ...p.sliced.map((r) => r.syncSeq ?? afterSeq),
      ...e.sliced.map((r) => r.syncSeq ?? afterSeq),
      ...wp.sliced.map((r) => r.syncSeq ?? afterSeq),
      ...ws.sliced.map((r) => r.syncSeq ?? afterSeq),
      ...wset.sliced.map((r) => r.syncSeq ?? afterSeq),
      ...fi.sliced.map((r) => r.syncSeq ?? afterSeq),
      ...fl.sliced.map((r) => r.syncSeq ?? afterSeq),
      ...bc.sliced.map((r) => r.syncSeq ?? afterSeq),
    ];

    return {
      changes: {
        profiles: p.sliced,
        exercises: e.sliced,
        workout_presets: wp.sliced,
        workout_sessions: ws.sliced,
        workout_sets: wset.sliced,
        food_items: fi.sliced,
        food_logs: fl.sliced,
        body_checkins: bc.sliced,
      },
      nextSeq: Math.max(...allSeqs),
      hasMore:
        p.overflow ||
        e.overflow ||
        wp.overflow ||
        ws.overflow ||
        wset.overflow ||
        fi.overflow ||
        fl.overflow ||
        bc.overflow,
    };
  }

  async listPublicPresets(filter?: PublicPresetsFilter): Promise<WorkoutPresetDto[]> {
    const coachItems = OFFICIAL_COACH_PRESETS.map((item) => ({
      ...item,
      cloneCount:
        item.cloneCount + (this.coachCloneCounts.get(item.id) ?? 0),
    }));
    const userPublic = Array.from(this.presets.values()).filter(
      (item) => item.isPublic && item.deletedAt === null,
    );

    const combined = [...coachItems, ...userPublic];
    const focus = filter?.focus?.trim();
    const gender = filter?.gender;
    const location = filter?.location;
    const q = filter?.q?.trim().toLowerCase();

    const filtered = combined.filter((item) => {
      if (focus && focus !== 'all' && item.focusTag !== focus) return false;
      if (
        gender &&
        gender !== 'all' &&
        item.genderTarget !== 'all' &&
        item.genderTarget !== gender
      ) {
        return false;
      }
      if (
        location &&
        location !== 'all' &&
        item.locationTarget !== 'all' &&
        item.locationTarget !== location
      ) {
        return false;
      }
      if (q) {
        const hay = `${item.title} ${item.description ?? ''} ${item.authorName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    filtered.sort((a, b) => b.cloneCount - a.cloneCount);
    return filtered.slice(0, filter?.limit ?? 50);
  }

  async incrementPresetCloneCount(presetId: string): Promise<number | null> {
    const coach = OFFICIAL_COACH_PRESETS.find((p) => p.id === presetId);
    if (coach) {
      const nextAdded = (this.coachCloneCounts.get(presetId) ?? 0) + 1;
      this.coachCloneCounts.set(presetId, nextAdded);
      return coach.cloneCount + nextAdded;
    }

    const existing = this.presets.get(presetId);
    if (!existing || existing.deletedAt !== null) return null;
    const nextCount = existing.cloneCount + 1;
    this.presets.set(presetId, { ...existing, cloneCount: nextCount });
    return nextCount;
  }
}
