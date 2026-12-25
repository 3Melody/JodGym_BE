import { and, asc, desc, eq, gt, inArray, isNull, or, sql } from 'drizzle-orm';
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
import { ensureRuntimeSchemaUpgraded, getDb } from '../db/client.js';
import { OFFICIAL_COACH_PRESETS } from '../db/coach-presets-seed.js';
import {
  type BodyCheckinRecord,
  bodyCheckins,
  type ExerciseRecord,
  exercises,
  type FoodItemRecord,
  type FoodLogRecord,
  foodItems,
  foodLogs,
  oauthAccounts,
  type ProfileRecord,
  profiles,
  refreshTokens,
  type UserRecord,
  users,
  type WorkoutPresetRecord,
  workoutPresets,
  type WorkoutSessionRecord,
  type WorkoutSetRecord,
  workoutSessions,
  workoutSets,
} from '../db/schema/index.js';
import type { OAuthProvider } from '../lib/oauth-verifier.js';
import type {
  BackendDataStore,
  PublicPresetsFilter,
  StoredUser,
  SyncPullResult,
} from './types.js';

function mapUser(row: UserRecord): StoredUser {
  return {
    id: row.id,
    email: row.email,
    passwordHash: row.passwordHash,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function mapProfile(row: ProfileRecord): ProfileDto {
  return {
    id: row.id,
    userId: row.userId,
    displayName: row.displayName,
    goalType: row.goalType,
    targetKcal: row.targetKcal,
    targetProteinG: row.targetProteinG,
    targetCarbsG: row.targetCarbsG,
    targetFatG: row.targetFatG,
    bodyweightKg: row.bodyweightKg !== null ? Number(row.bodyweightKg) : null,
    unitSystem: row.unitSystem,
    defaultRestSeconds: row.defaultRestSeconds,
    gender: row.gender ?? null,
    age: row.age ?? null,
    heightCm: row.heightCm !== null && row.heightCm !== undefined ? Number(row.heightCm) : null,
    trainingDaysPerWeek: row.trainingDaysPerWeek ?? null,
    physiqueGoal: row.physiqueGoal ?? null,
    trainingLocation: row.trainingLocation ?? 'gym',
    homeEquipment: Array.isArray(row.homeEquipment) ? row.homeEquipment : [],
    onboardingCompleted: Boolean(row.onboardingCompleted),
    checkinFrequency: row.checkinFrequency ?? 'weekly',
    checkinWeekday: row.checkinWeekday ?? 0,
    checkinMonthDay: row.checkinMonthDay ?? 1,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    serverUpdatedAt: row.serverUpdatedAt.toISOString(),
    syncSeq: row.syncSeq,
    deletedAt: row.deletedAt ? row.deletedAt.toISOString() : null,
  };
}

function mapExercise(row: ExerciseRecord): ExerciseDto {
  return {
    id: row.id,
    userId: row.userId,
    isSystem: row.isSystem,
    name: row.name,
    nameTh: row.nameTh,
    muscleGroup: row.muscleGroup,
    equipmentType: row.equipmentType,
    notes: row.notes,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    serverUpdatedAt: row.serverUpdatedAt.toISOString(),
    syncSeq: row.syncSeq,
    deletedAt: row.deletedAt ? row.deletedAt.toISOString() : null,
  };
}

function mapWorkoutSession(row: WorkoutSessionRecord): WorkoutSessionDto {
  return {
    id: row.id,
    userId: row.userId,
    name: row.name,
    status: row.status,
    startedAt: row.startedAt.toISOString(),
    endedAt: row.endedAt ? row.endedAt.toISOString() : null,
    sessionBodyweightKg:
      row.sessionBodyweightKg !== null ? Number(row.sessionBodyweightKg) : null,
    notes: row.notes,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    serverUpdatedAt: row.serverUpdatedAt.toISOString(),
    syncSeq: row.syncSeq,
    deletedAt: row.deletedAt ? row.deletedAt.toISOString() : null,
  };
}

function mapWorkoutSet(row: WorkoutSetRecord): WorkoutSetDto {
  return {
    id: row.id,
    userId: row.userId,
    sessionId: row.sessionId,
    exerciseId: row.exerciseId,
    setOrder: row.setOrder,
    setType: row.setType,
    weightKg: Number(row.weightKg),
    reps: row.reps,
    rpe: row.rpe !== null ? Number(row.rpe) : null,
    isCompleted: row.isCompleted,
    computedE1rm: row.computedE1rm !== null ? Number(row.computedE1rm) : null,
    completedAt: row.completedAt ? row.completedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    serverUpdatedAt: row.serverUpdatedAt.toISOString(),
    syncSeq: row.syncSeq,
    deletedAt: row.deletedAt ? row.deletedAt.toISOString() : null,
  };
}

function mapFoodItem(row: FoodItemRecord): FoodItemDto {
  return {
    id: row.id,
    userId: row.userId,
    name: row.name,
    servingLabel: row.servingLabel,
    kcal: Number(row.kcal),
    proteinG: Number(row.proteinG),
    carbsG: Number(row.carbsG),
    fatG: Number(row.fatG),
    isFavorite: row.isFavorite,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    serverUpdatedAt: row.serverUpdatedAt.toISOString(),
    syncSeq: row.syncSeq,
    deletedAt: row.deletedAt ? row.deletedAt.toISOString() : null,
  };
}

function mapFoodLog(row: FoodLogRecord): FoodLogDto {
  return {
    id: row.id,
    userId: row.userId,
    foodItemId: row.foodItemId,
    loggedDate: row.loggedDate,
    mealType: row.mealType,
    snapshotFoodName: row.snapshotFoodName,
    snapshotServingLabel: row.snapshotServingLabel,
    snapshotKcal: Number(row.snapshotKcal),
    snapshotProteinG: Number(row.snapshotProteinG),
    snapshotCarbsG: Number(row.snapshotCarbsG),
    snapshotFatG: Number(row.snapshotFatG),
    servings: Number(row.servings),
    loggedAt: row.loggedAt.toISOString(),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    serverUpdatedAt: row.serverUpdatedAt.toISOString(),
    syncSeq: row.syncSeq,
    deletedAt: row.deletedAt ? row.deletedAt.toISOString() : null,
  };
}

function mapWorkoutPreset(row: WorkoutPresetRecord): WorkoutPresetDto {
  return {
    id: row.id,
    userId: row.userId,
    authorName: row.authorName,
    title: row.title,
    description: row.description,
    focusTag: row.focusTag,
    genderTarget: row.genderTarget,
    locationTarget: row.locationTarget ?? 'all',
    isPublic: row.isPublic,
    isSystemCoach: false,
    cloneCount: row.cloneCount,
    items: Array.isArray(row.items) ? row.items : [],
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    serverUpdatedAt: row.serverUpdatedAt.toISOString(),
    syncSeq: row.syncSeq,
    deletedAt: row.deletedAt ? row.deletedAt.toISOString() : null,
  };
}

function mapBodyCheckin(row: BodyCheckinRecord): BodyCheckinDto {
  return {
    id: row.id,
    userId: row.userId,
    checkedDate: row.checkedDate,
    weightKg: Number(row.weightKg),
    bodyFatPercent:
      row.bodyFatPercent !== null && row.bodyFatPercent !== undefined
        ? Number(row.bodyFatPercent)
        : null,
    muscleMassKg:
      row.muscleMassKg !== null && row.muscleMassKg !== undefined
        ? Number(row.muscleMassKg)
        : null,
    waistCm:
      row.waistCm !== null && row.waistCm !== undefined
        ? Number(row.waistCm)
        : null,
    notes: row.notes,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    serverUpdatedAt: row.serverUpdatedAt.toISOString(),
    syncSeq: row.syncSeq,
    deletedAt: row.deletedAt ? row.deletedAt.toISOString() : null,
  };
}

export class PostgresDataStore implements BackendDataStore {
  async findUserByEmail(email: string): Promise<StoredUser | null> {
    await ensureRuntimeSchemaUpgraded();
    const db = getDb();
    const normalized = email.trim().toLowerCase();
    const rows = await db
      .select()
      .from(users)
      .where(sql`LOWER(${users.email}) = ${normalized}`)
      .limit(1);
    const first = rows[0];
    return first ? mapUser(first) : null;
  }

  async findUserById(userId: string): Promise<StoredUser | null> {
    const db = getDb();
    const rows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    const first = rows[0];
    return first ? mapUser(first) : null;
  }

  async getProfileByUserId(userId: string): Promise<ProfileDto | null> {
    await ensureRuntimeSchemaUpgraded();
    const db = getDb();
    const rows = await db
      .select()
      .from(profiles)
      .where(eq(profiles.userId, userId))
      .limit(1);
    const first = rows[0];
    return first ? mapProfile(first) : null;
  }

  async createUserWithProfile(params: {
    email: string;
    passwordHash: string | null;
    displayName?: string | null;
    goalType?: 'cut' | 'maintain' | 'bulk';
    unitSystem?: 'metric' | 'imperial';
  }): Promise<{ user: StoredUser; profile: ProfileDto }> {
    await ensureRuntimeSchemaUpgraded();
    const db = getDb();
    return db.transaction(async (tx) => {
      const normalizedEmail = params.email.trim().toLowerCase();
      const insertedUsers = await tx
        .insert(users)
        .values({
          email: normalizedEmail,
          passwordHash: params.passwordHash,
        })
        .returning();
      const userRow = insertedUsers[0];
      if (!userRow) {
        throw new Error('Failed to insert user record');
      }

      const fallbackName =
        params.displayName?.trim() ||
        normalizedEmail.split('@')[0] ||
        'นักเพาะกาย';

      const upsertedProfiles = await tx
        .insert(profiles)
        .values({
          userId: userRow.id,
          displayName: fallbackName,
          goalType: params.goalType ?? 'maintain',
          unitSystem: params.unitSystem ?? 'metric',
        })
        .onConflictDoUpdate({
          target: profiles.userId,
          set: {
            displayName: fallbackName,
            goalType: params.goalType ?? 'maintain',
            unitSystem: params.unitSystem ?? 'metric',
            updatedAt: new Date(),
          },
        })
        .returning();

      const profileRow = upsertedProfiles[0];
      if (!profileRow) {
        throw new Error('Failed to create default profile');
      }

      return {
        user: mapUser(userRow),
        profile: mapProfile(profileRow),
      };
    });
  }

  async findOrCreateOAuthUser(params: {
    provider: OAuthProvider;
    providerAccountId: string;
    email: string;
    displayName: string | null;
  }): Promise<{ user: StoredUser; profile: ProfileDto }> {
    const db = getDb();
    return db.transaction(async (tx) => {
      const existingOauth = await tx
        .select()
        .from(oauthAccounts)
        .where(
          and(
            eq(oauthAccounts.provider, params.provider),
            eq(oauthAccounts.providerAccountId, params.providerAccountId),
          ),
        )
        .limit(1);

      let userRow: UserRecord | undefined;

      if (existingOauth[0]) {
        const foundUsers = await tx
          .select()
          .from(users)
          .where(eq(users.id, existingOauth[0].userId))
          .limit(1);
        userRow = foundUsers[0];
      }

      if (!userRow) {
        const normalizedEmail = params.email.trim().toLowerCase();
        const existingByEmail = await tx
          .select()
          .from(users)
          .where(sql`LOWER(${users.email}) = ${normalizedEmail}`)
          .limit(1);

        if (existingByEmail[0]) {
          userRow = existingByEmail[0];
        } else {
          const created = await tx
            .insert(users)
            .values({
              email: normalizedEmail,
              passwordHash: null,
              emailVerifiedAt: new Date(),
            })
            .returning();
          userRow = created[0];
        }

        if (!userRow) {
          throw new Error('Failed to resolve OAuth user');
        }

        await tx
          .insert(oauthAccounts)
          .values({
            userId: userRow.id,
            provider: params.provider,
            providerAccountId: params.providerAccountId,
          })
          .onConflictDoNothing();
      }

      const existingProfiles = await tx
        .select()
        .from(profiles)
        .where(eq(profiles.userId, userRow.id))
        .limit(1);

      let profileRow = existingProfiles[0];
      if (!profileRow) {
        const createdProfiles = await tx
          .insert(profiles)
          .values({
            userId: userRow.id,
            displayName: params.displayName ?? userRow.email.split('@')[0] ?? 'นักเพาะกาย',
          })
          .returning();
        profileRow = createdProfiles[0];
      }

      if (!profileRow) {
        throw new Error('Failed to resolve OAuth profile');
      }

      return {
        user: mapUser(userRow),
        profile: mapProfile(profileRow),
      };
    });
  }

  async saveRefreshToken(params: {
    userId: string;
    tokenHash: string;
    deviceName?: string | null;
    expiresAt: Date;
  }): Promise<void> {
    const db = getDb();
    await db.insert(refreshTokens).values({
      userId: params.userId,
      tokenHash: params.tokenHash,
      deviceName: params.deviceName ?? null,
      expiresAt: params.expiresAt,
    });
  }

  async consumeRefreshTokenForRotation(tokenHash: string): Promise<StoredUser | null> {
    const db = getDb();
    return db.transaction(async (tx) => {
      const now = new Date();
      const tokenRows = await tx
        .update(refreshTokens)
        .set({ revokedAt: now })
        .where(
          and(
            eq(refreshTokens.tokenHash, tokenHash),
            isNull(refreshTokens.revokedAt),
            gt(refreshTokens.expiresAt, now),
          ),
        )
        .returning();

      const consumed = tokenRows[0];
      if (!consumed) {
        return null;
      }

      const userRows = await tx
        .select()
        .from(users)
        .where(eq(users.id, consumed.userId))
        .limit(1);

      return userRows[0] ? mapUser(userRows[0]) : null;
    });
  }

  async revokeRefreshToken(tokenHash: string): Promise<void> {
    const db = getDb();
    await db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(eq(refreshTokens.tokenHash, tokenHash));
  }

  async deleteUserCascade(userId: string): Promise<boolean> {
    const db = getDb();
    const deleted = await db
      .delete(users)
      .where(eq(users.id, userId))
      .returning({ id: users.id });
    return deleted.length > 0;
  }

  async pushSyncBatch(
    userId: string,
    batch: SyncBatchPayload,
  ): Promise<SyncBatchPayload> {
    await ensureRuntimeSchemaUpgraded();
    const db = getDb();

    return db.transaction(async (tx) => {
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

      // Priority 1: profiles (merge by unique user_id; DB trigger enforces LWW)
      for (const item of batch.profiles) {
        const rows = await tx
          .insert(profiles)
          .values({
            id: item.id,
            userId,
            displayName: item.displayName,
            goalType: item.goalType,
            targetKcal: item.targetKcal,
            targetProteinG: item.targetProteinG,
            targetCarbsG: item.targetCarbsG,
            targetFatG: item.targetFatG,
            bodyweightKg:
              item.bodyweightKg !== null ? String(item.bodyweightKg) : null,
            unitSystem: item.unitSystem,
            defaultRestSeconds: item.defaultRestSeconds,
            gender: item.gender ?? null,
            age: item.age ?? null,
            heightCm:
              item.heightCm !== null && item.heightCm !== undefined
                ? String(item.heightCm)
                : null,
            trainingDaysPerWeek: item.trainingDaysPerWeek ?? null,
            physiqueGoal: item.physiqueGoal ?? null,
            trainingLocation: item.trainingLocation ?? 'gym',
            homeEquipment: item.homeEquipment ?? [],
            onboardingCompleted: item.onboardingCompleted ?? false,
            checkinFrequency: item.checkinFrequency ?? 'weekly',
            checkinWeekday: item.checkinWeekday ?? 0,
            checkinMonthDay: item.checkinMonthDay ?? 1,
            createdAt: new Date(item.createdAt),
            updatedAt: new Date(item.updatedAt),
            deletedAt: item.deletedAt ? new Date(item.deletedAt) : null,
          })
          .onConflictDoUpdate({
            target: profiles.userId,
            set: {
              displayName: item.displayName,
              goalType: item.goalType,
              targetKcal: item.targetKcal,
              targetProteinG: item.targetProteinG,
              targetCarbsG: item.targetCarbsG,
              targetFatG: item.targetFatG,
              bodyweightKg:
                item.bodyweightKg !== null ? String(item.bodyweightKg) : null,
              unitSystem: item.unitSystem,
              defaultRestSeconds: item.defaultRestSeconds,
              gender: item.gender ?? null,
              age: item.age ?? null,
              heightCm:
                item.heightCm !== null && item.heightCm !== undefined
                  ? String(item.heightCm)
                  : null,
              trainingDaysPerWeek: item.trainingDaysPerWeek ?? null,
              physiqueGoal: item.physiqueGoal ?? null,
              trainingLocation: item.trainingLocation ?? 'gym',
              homeEquipment: item.homeEquipment ?? [],
              onboardingCompleted: item.onboardingCompleted ?? false,
              checkinFrequency: item.checkinFrequency ?? 'weekly',
              checkinWeekday: item.checkinWeekday ?? 0,
              checkinMonthDay: item.checkinMonthDay ?? 1,
              updatedAt: new Date(item.updatedAt),
              deletedAt: item.deletedAt ? new Date(item.deletedAt) : null,
            },
          })
          .returning();

        if (rows[0]) applied.profiles.push(mapProfile(rows[0]));
      }

      // Priority 2a: custom exercises (never allow mutating is_system = true)
      for (const item of batch.exercises) {
        if (item.isSystem) continue;

        const rows = await tx
          .insert(exercises)
          .values({
            id: item.id,
            userId,
            isSystem: false,
            name: item.name,
            nameTh: item.nameTh,
            muscleGroup: item.muscleGroup,
            equipmentType: item.equipmentType,
            notes: item.notes,
            createdAt: new Date(item.createdAt),
            updatedAt: new Date(item.updatedAt),
            deletedAt: item.deletedAt ? new Date(item.deletedAt) : null,
          })
          .onConflictDoUpdate({
            target: exercises.id,
            set: {
              name: item.name,
              nameTh: item.nameTh,
              muscleGroup: item.muscleGroup,
              equipmentType: item.equipmentType,
              notes: item.notes,
              updatedAt: new Date(item.updatedAt),
              deletedAt: item.deletedAt ? new Date(item.deletedAt) : null,
            },
            setWhere: and(eq(exercises.isSystem, false), eq(exercises.userId, userId)),
          })
          .returning();

        if (rows[0]) applied.exercises.push(mapExercise(rows[0]));
      }

      // Priority 2b: food_items
      for (const item of batch.food_items) {
        const rows = await tx
          .insert(foodItems)
          .values({
            id: item.id,
            userId,
            name: item.name,
            servingLabel: item.servingLabel,
            kcal: String(item.kcal),
            proteinG: String(item.proteinG),
            carbsG: String(item.carbsG),
            fatG: String(item.fatG),
            isFavorite: item.isFavorite,
            createdAt: new Date(item.createdAt),
            updatedAt: new Date(item.updatedAt),
            deletedAt: item.deletedAt ? new Date(item.deletedAt) : null,
          })
          .onConflictDoUpdate({
            target: foodItems.id,
            set: {
              name: item.name,
              servingLabel: item.servingLabel,
              kcal: String(item.kcal),
              proteinG: String(item.proteinG),
              carbsG: String(item.carbsG),
              fatG: String(item.fatG),
              isFavorite: item.isFavorite,
              updatedAt: new Date(item.updatedAt),
              deletedAt: item.deletedAt ? new Date(item.deletedAt) : null,
            },
            setWhere: eq(foodItems.userId, userId),
          })
          .returning();

        if (rows[0]) applied.food_items.push(mapFoodItem(rows[0]));
      }

      // Priority 2c: workout_presets (personal & shared community presets)
      for (const item of batch.workout_presets ?? []) {
        const rows = await tx
          .insert(workoutPresets)
          .values({
            id: item.id,
            userId,
            authorName: item.authorName?.trim() || 'นักเพาะกาย',
            title: item.title,
            description: item.description,
            focusTag: item.focusTag,
            genderTarget: item.genderTarget,
            locationTarget: item.locationTarget ?? 'all',
            isPublic: item.isPublic,
            items: item.items,
            createdAt: new Date(item.createdAt),
            updatedAt: new Date(item.updatedAt),
            deletedAt: item.deletedAt ? new Date(item.deletedAt) : null,
          })
          .onConflictDoUpdate({
            target: workoutPresets.id,
            set: {
              authorName: item.authorName?.trim() || 'นักเพาะกาย',
              title: item.title,
              description: item.description,
              focusTag: item.focusTag,
              genderTarget: item.genderTarget,
              isPublic: item.isPublic,
              items: item.items,
              updatedAt: new Date(item.updatedAt),
              deletedAt: item.deletedAt ? new Date(item.deletedAt) : null,
            },
            setWhere: eq(workoutPresets.userId, userId),
          })
          .returning();

        if (rows[0]) applied.workout_presets.push(mapWorkoutPreset(rows[0]));
      }

      // Priority 3: workout_sessions
      for (const item of batch.workout_sessions) {
        const rows = await tx
          .insert(workoutSessions)
          .values({
            id: item.id,
            userId,
            name: item.name,
            status: item.status,
            startedAt: new Date(item.startedAt),
            endedAt: item.endedAt ? new Date(item.endedAt) : null,
            sessionBodyweightKg:
              item.sessionBodyweightKg !== null
                ? String(item.sessionBodyweightKg)
                : null,
            notes: item.notes,
            createdAt: new Date(item.createdAt),
            updatedAt: new Date(item.updatedAt),
            deletedAt: item.deletedAt ? new Date(item.deletedAt) : null,
          })
          .onConflictDoUpdate({
            target: workoutSessions.id,
            set: {
              name: item.name,
              status: item.status,
              startedAt: new Date(item.startedAt),
              endedAt: item.endedAt ? new Date(item.endedAt) : null,
              sessionBodyweightKg:
                item.sessionBodyweightKg !== null
                  ? String(item.sessionBodyweightKg)
                  : null,
              notes: item.notes,
              updatedAt: new Date(item.updatedAt),
              deletedAt: item.deletedAt ? new Date(item.deletedAt) : null,
            },
            setWhere: eq(workoutSessions.userId, userId),
          })
          .returning();

        if (rows[0]) applied.workout_sessions.push(mapWorkoutSession(rows[0]));
      }

      // Priority 4a: workout_sets (verify session ownership)
      if (batch.workout_sets.length > 0) {
        const sessionIds = Array.from(
          new Set(batch.workout_sets.map((s) => s.sessionId)),
        );
        const ownedSessions = await tx
          .select({ id: workoutSessions.id })
          .from(workoutSessions)
          .where(
            and(
              eq(workoutSessions.userId, userId),
              inArray(workoutSessions.id, sessionIds),
            ),
          );
        const ownedSessionSet = new Set(ownedSessions.map((s) => s.id));

        for (const item of batch.workout_sets) {
          if (!ownedSessionSet.has(item.sessionId)) {
            throw new Error(`Session ${item.sessionId} does not belong to user`);
          }

          const rows = await tx
            .insert(workoutSets)
            .values({
              id: item.id,
              userId,
              sessionId: item.sessionId,
              exerciseId: item.exerciseId,
              setOrder: item.setOrder,
              setType: item.setType,
              weightKg: String(item.weightKg),
              reps: item.reps,
              rpe: item.rpe !== null ? String(item.rpe) : null,
              isCompleted: item.isCompleted,
              computedE1rm:
                item.computedE1rm !== null ? String(item.computedE1rm) : null,
              completedAt: item.completedAt ? new Date(item.completedAt) : null,
              createdAt: new Date(item.createdAt),
              updatedAt: new Date(item.updatedAt),
              deletedAt: item.deletedAt ? new Date(item.deletedAt) : null,
            })
            .onConflictDoUpdate({
              target: workoutSets.id,
              set: {
                sessionId: item.sessionId,
                exerciseId: item.exerciseId,
                setOrder: item.setOrder,
                setType: item.setType,
                weightKg: String(item.weightKg),
                reps: item.reps,
                rpe: item.rpe !== null ? String(item.rpe) : null,
                isCompleted: item.isCompleted,
                computedE1rm:
                  item.computedE1rm !== null ? String(item.computedE1rm) : null,
                completedAt: item.completedAt ? new Date(item.completedAt) : null,
                updatedAt: new Date(item.updatedAt),
                deletedAt: item.deletedAt ? new Date(item.deletedAt) : null,
              },
              setWhere: eq(workoutSets.userId, userId),
            })
            .returning();

          if (rows[0]) applied.workout_sets.push(mapWorkoutSet(rows[0]));
        }
      }

      // Priority 4b: food_logs
      for (const item of batch.food_logs) {
        const rows = await tx
          .insert(foodLogs)
          .values({
            id: item.id,
            userId,
            foodItemId: item.foodItemId,
            loggedDate: item.loggedDate,
            mealType: item.mealType,
            snapshotFoodName: item.snapshotFoodName,
            snapshotServingLabel: item.snapshotServingLabel,
            snapshotKcal: String(item.snapshotKcal),
            snapshotProteinG: String(item.snapshotProteinG),
            snapshotCarbsG: String(item.snapshotCarbsG),
            snapshotFatG: String(item.snapshotFatG),
            servings: String(item.servings),
            loggedAt: new Date(item.loggedAt),
            createdAt: new Date(item.createdAt),
            updatedAt: new Date(item.updatedAt),
            deletedAt: item.deletedAt ? new Date(item.deletedAt) : null,
          })
          .onConflictDoUpdate({
            target: foodLogs.id,
            set: {
              foodItemId: item.foodItemId,
              loggedDate: item.loggedDate,
              mealType: item.mealType,
              snapshotFoodName: item.snapshotFoodName,
              snapshotServingLabel: item.snapshotServingLabel,
              snapshotKcal: String(item.snapshotKcal),
              snapshotProteinG: String(item.snapshotProteinG),
              snapshotCarbsG: String(item.snapshotCarbsG),
              snapshotFatG: String(item.snapshotFatG),
              servings: String(item.servings),
              loggedAt: new Date(item.loggedAt),
              updatedAt: new Date(item.updatedAt),
              deletedAt: item.deletedAt ? new Date(item.deletedAt) : null,
            },
            setWhere: eq(foodLogs.userId, userId),
          })
          .returning();

        if (rows[0]) applied.food_logs.push(mapFoodLog(rows[0]));
      }

      // Priority 4c: body_checkins
      for (const item of batch.body_checkins ?? []) {
        const rows = await tx
          .insert(bodyCheckins)
          .values({
            id: item.id,
            userId,
            checkedDate: item.checkedDate,
            weightKg: String(item.weightKg),
            bodyFatPercent:
              item.bodyFatPercent !== null ? String(item.bodyFatPercent) : null,
            muscleMassKg:
              item.muscleMassKg !== null ? String(item.muscleMassKg) : null,
            waistCm: item.waistCm !== null ? String(item.waistCm) : null,
            notes: item.notes,
            createdAt: new Date(item.createdAt),
            updatedAt: new Date(item.updatedAt),
            deletedAt: item.deletedAt ? new Date(item.deletedAt) : null,
          })
          .onConflictDoUpdate({
            target: bodyCheckins.id,
            set: {
              checkedDate: item.checkedDate,
              weightKg: String(item.weightKg),
              bodyFatPercent:
                item.bodyFatPercent !== null ? String(item.bodyFatPercent) : null,
              muscleMassKg:
                item.muscleMassKg !== null ? String(item.muscleMassKg) : null,
              waistCm: item.waistCm !== null ? String(item.waistCm) : null,
              notes: item.notes,
              updatedAt: new Date(item.updatedAt),
              deletedAt: item.deletedAt ? new Date(item.deletedAt) : null,
            },
            setWhere: eq(bodyCheckins.userId, userId),
          })
          .returning();

        if (rows[0]) applied.body_checkins.push(mapBodyCheckin(rows[0]));
      }

      return applied;
    });
  }

  async pullSyncDelta(
    userId: string,
    afterSeq: number,
    limit: number,
  ): Promise<SyncPullResult> {
    await ensureRuntimeSchemaUpgraded();
    const db = getDb();

    return db.transaction(
      async (tx) => {
        const [
          profileRows,
          exerciseRows,
          presetRows,
          sessionRows,
          setRows,
          foodItemRows,
          foodLogRows,
          bodyCheckinRows,
        ] = await Promise.all([
          tx
            .select()
            .from(profiles)
            .where(and(eq(profiles.userId, userId), gt(profiles.syncSeq, afterSeq)))
            .orderBy(asc(profiles.syncSeq))
            .limit(limit + 1),
          tx
            .select()
            .from(exercises)
            .where(
              and(
                or(eq(exercises.isSystem, true), eq(exercises.userId, userId)),
                gt(exercises.syncSeq, afterSeq),
              ),
            )
            .orderBy(asc(exercises.syncSeq))
            .limit(limit + 1),
          tx
            .select()
            .from(workoutPresets)
            .where(
              and(
                eq(workoutPresets.userId, userId),
                gt(workoutPresets.syncSeq, afterSeq),
              ),
            )
            .orderBy(asc(workoutPresets.syncSeq))
            .limit(limit + 1),
          tx
            .select()
            .from(workoutSessions)
            .where(
              and(
                eq(workoutSessions.userId, userId),
                gt(workoutSessions.syncSeq, afterSeq),
              ),
            )
            .orderBy(asc(workoutSessions.syncSeq))
            .limit(limit + 1),
          tx
            .select()
            .from(workoutSets)
            .where(
              and(eq(workoutSets.userId, userId), gt(workoutSets.syncSeq, afterSeq)),
            )
            .orderBy(asc(workoutSets.syncSeq))
            .limit(limit + 1),
          tx
            .select()
            .from(foodItems)
            .where(and(eq(foodItems.userId, userId), gt(foodItems.syncSeq, afterSeq)))
            .orderBy(asc(foodItems.syncSeq))
            .limit(limit + 1),
          tx
            .select()
            .from(foodLogs)
            .where(and(eq(foodLogs.userId, userId), gt(foodLogs.syncSeq, afterSeq)))
            .orderBy(asc(foodLogs.syncSeq))
            .limit(limit + 1),
          tx
            .select()
            .from(bodyCheckins)
            .where(
              and(
                eq(bodyCheckins.userId, userId),
                gt(bodyCheckins.syncSeq, afterSeq),
              ),
            )
            .orderBy(asc(bodyCheckins.syncSeq))
            .limit(limit + 1),
        ]);

        const hasMore =
          profileRows.length > limit ||
          exerciseRows.length > limit ||
          presetRows.length > limit ||
          sessionRows.length > limit ||
          setRows.length > limit ||
          foodItemRows.length > limit ||
          foodLogRows.length > limit ||
          bodyCheckinRows.length > limit;

        const slicedProfiles = profileRows.slice(0, limit).map(mapProfile);
        const slicedExercises = exerciseRows.slice(0, limit).map(mapExercise);
        const slicedPresets = presetRows.slice(0, limit).map(mapWorkoutPreset);
        const slicedSessions = sessionRows.slice(0, limit).map(mapWorkoutSession);
        const slicedSets = setRows.slice(0, limit).map(mapWorkoutSet);
        const slicedFoodItems = foodItemRows.slice(0, limit).map(mapFoodItem);
        const slicedFoodLogs = foodLogRows.slice(0, limit).map(mapFoodLog);
        const slicedBodyCheckins = bodyCheckinRows
          .slice(0, limit)
          .map(mapBodyCheckin);

        const allSeqs = [
          afterSeq,
          ...slicedProfiles.map((r) => r.syncSeq ?? afterSeq),
          ...slicedExercises.map((r) => r.syncSeq ?? afterSeq),
          ...slicedPresets.map((r) => r.syncSeq ?? afterSeq),
          ...slicedSessions.map((r) => r.syncSeq ?? afterSeq),
          ...slicedSets.map((r) => r.syncSeq ?? afterSeq),
          ...slicedFoodItems.map((r) => r.syncSeq ?? afterSeq),
          ...slicedFoodLogs.map((r) => r.syncSeq ?? afterSeq),
          ...slicedBodyCheckins.map((r) => r.syncSeq ?? afterSeq),
        ];

        return {
          changes: {
            profiles: slicedProfiles,
            exercises: slicedExercises,
            workout_presets: slicedPresets,
            workout_sessions: slicedSessions,
            workout_sets: slicedSets,
            food_items: slicedFoodItems,
            food_logs: slicedFoodLogs,
            body_checkins: slicedBodyCheckins,
          },
          nextSeq: Math.max(...allSeqs),
          hasMore,
        };
      },
      {
        isolationLevel: 'repeatable read',
        accessMode: 'read only',
      },
    );
  }

  async listPublicPresets(filter?: PublicPresetsFilter): Promise<WorkoutPresetDto[]> {
    await ensureRuntimeSchemaUpgraded();
    const db = getDb();

    const dbRows = await db
      .select()
      .from(workoutPresets)
      .where(
        and(
          eq(workoutPresets.isPublic, true),
          isNull(workoutPresets.deletedAt),
        ),
      )
      .orderBy(desc(workoutPresets.cloneCount), desc(workoutPresets.updatedAt))
      .limit(100);

    const community = dbRows.map(mapWorkoutPreset);
    const combined = [...OFFICIAL_COACH_PRESETS, ...community];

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
      return coach.cloneCount + 1;
    }

    await ensureRuntimeSchemaUpgraded();
    const db = getDb();
    const updated = await db
      .update(workoutPresets)
      .set({
        cloneCount: sql`${workoutPresets.cloneCount} + 1`,
      })
      .where(
        and(
          eq(workoutPresets.id, presetId),
          isNull(workoutPresets.deletedAt),
        ),
      )
      .returning({ cloneCount: workoutPresets.cloneCount });

    return updated[0]?.cloneCount ?? null;
  }
}
