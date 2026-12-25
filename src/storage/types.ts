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
import type { OAuthProvider } from '../lib/oauth-verifier.js';

export interface StoredUser {
  id: string;
  email: string;
  passwordHash: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StoredRefreshToken {
  id: string;
  userId: string;
  tokenHash: string;
  deviceName: string | null;
  expiresAt: Date;
  revokedAt: Date | null;
}

export interface SyncPullResult {
  changes: {
    profiles: ProfileDto[];
    exercises: ExerciseDto[];
    workout_presets: WorkoutPresetDto[];
    workout_sessions: WorkoutSessionDto[];
    workout_sets: WorkoutSetDto[];
    food_items: FoodItemDto[];
    food_logs: FoodLogDto[];
    body_checkins: BodyCheckinDto[];
  };
  nextSeq: number;
  hasMore: boolean;
}

export interface PublicPresetsFilter {
  focus?: string;
  gender?: 'male' | 'female' | 'all';
  location?: 'all' | 'gym' | 'home_bodyweight' | 'home_equipped';
  q?: string;
  limit?: number;
}

export interface BackendDataStore {
  findUserByEmail(email: string): Promise<StoredUser | null>;
  findUserById(userId: string): Promise<StoredUser | null>;
  createUserWithProfile(params: {
    email: string;
    passwordHash: string | null;
    displayName?: string | null;
    goalType?: 'cut' | 'maintain' | 'bulk';
    unitSystem?: 'metric' | 'imperial';
  }): Promise<{ user: StoredUser; profile: ProfileDto }>;

  findOrCreateOAuthUser(params: {
    provider: OAuthProvider;
    providerAccountId: string;
    email: string;
    displayName: string | null;
  }): Promise<{ user: StoredUser; profile: ProfileDto }>;

  getProfileByUserId(userId: string): Promise<ProfileDto | null>;

  saveRefreshToken(params: {
    userId: string;
    tokenHash: string;
    deviceName?: string | null;
    expiresAt: Date;
  }): Promise<void>;

  consumeRefreshTokenForRotation(tokenHash: string): Promise<StoredUser | null>;
  revokeRefreshToken(tokenHash: string): Promise<void>;

  deleteUserCascade(userId: string): Promise<boolean>;

  pushSyncBatch(userId: string, batch: SyncBatchPayload): Promise<SyncBatchPayload>;
  pullSyncDelta(
    userId: string,
    afterSeq: number,
    limit: number,
  ): Promise<SyncPullResult>;

  listPublicPresets(filter?: PublicPresetsFilter): Promise<WorkoutPresetDto[]>;
  incrementPresetCloneCount(presetId: string): Promise<number | null>;
}
