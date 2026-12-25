import {
  bigint,
  boolean,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import type {
  HomeEquipmentItemDto,
  WorkoutPresetItemDto,
} from '../../contracts/sync.contract.js';

// ----------------------------------------------------------------------------
// 1. AUTHENTICATION TABLES
// ----------------------------------------------------------------------------

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: text('email').notNull(),
  passwordHash: text('password_hash'),
  emailVerifiedAt: timestamp('email_verified_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const oauthAccounts = pgTable(
  'oauth_accounts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    provider: text('provider', { enum: ['google', 'apple'] }).notNull(),
    providerAccountId: text('provider_account_id').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique('uq_oauth_provider_account').on(table.provider, table.providerAccountId),
    index('idx_oauth_accounts_user').on(table.userId),
  ],
);

export const refreshTokens = pgTable('refresh_tokens', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  tokenHash: text('token_hash').notNull().unique(),
  deviceName: text('device_name'),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  revokedAt: timestamp('revoked_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

// ----------------------------------------------------------------------------
// 2. CORE DOMAIN & OFFLINE-SYNCED TABLES
// ----------------------------------------------------------------------------

export const profiles = pgTable(
  'profiles',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .unique()
      .references(() => users.id, { onDelete: 'cascade' }),
    displayName: text('display_name'),
    goalType: text('goal_type', { enum: ['cut', 'maintain', 'bulk'] })
      .default('maintain')
      .notNull(),
    targetKcal: integer('target_kcal').default(2200).notNull(),
    targetProteinG: integer('target_protein_g').default(160).notNull(),
    targetCarbsG: integer('target_carbs_g').default(220).notNull(),
    targetFatG: integer('target_fat_g').default(70).notNull(),
    bodyweightKg: numeric('bodyweight_kg', { precision: 5, scale: 2 }),
    unitSystem: text('unit_system', { enum: ['metric', 'imperial'] })
      .default('metric')
      .notNull(),
    defaultRestSeconds: integer('default_rest_seconds').default(90).notNull(),
    gender: text('gender', { enum: ['male', 'female'] }),
    age: integer('age'),
    heightCm: numeric('height_cm', { precision: 5, scale: 1 }),
    trainingDaysPerWeek: integer('training_days_per_week'),
    physiqueGoal: text('physique_goal', {
      enum: [
        'v_taper',
        'lean_defined',
        'muscle_mass',
        'hourglass_glutes',
        'lean_toned',
        'athletic_fit',
      ],
    }),
    trainingLocation: text('training_location', { enum: ['gym', 'home'] })
      .default('gym')
      .notNull(),
    homeEquipment: jsonb('home_equipment')
      .$type<HomeEquipmentItemDto[]>()
      .default([])
      .notNull(),
    onboardingCompleted: boolean('onboarding_completed').default(false).notNull(),
    checkinFrequency: text('checkin_frequency', {
      enum: ['weekly', 'monthly', 'off'],
    })
      .default('weekly')
      .notNull(),
    checkinWeekday: integer('checkin_weekday').default(0).notNull(),
    checkinMonthDay: integer('checkin_month_day').default(1).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
    serverUpdatedAt: timestamp('server_updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    syncSeq: bigint('sync_seq', { mode: 'number' }).default(0).notNull(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => [index('idx_profiles_sync_seq').on(table.userId, table.syncSeq)],
);

export const exercises = pgTable(
  'exercises',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }),
    isSystem: boolean('is_system').default(false).notNull(),
    name: text('name').notNull(),
    nameTh: text('name_th'),
    muscleGroup: text('muscle_group', {
      enum: [
        'chest',
        'back',
        'shoulders',
        'quads',
        'hamstrings',
        'glutes',
        'calves',
        'biceps',
        'triceps',
        'core',
        'full_body',
      ],
    }).notNull(),
    equipmentType: text('equipment_type', {
      enum: ['barbell', 'dumbbell', 'machine', 'bodyweight', 'cable', 'other'],
    }).notNull(),
    notes: text('notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
    serverUpdatedAt: timestamp('server_updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    syncSeq: bigint('sync_seq', { mode: 'number' }).default(0).notNull(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => [index('idx_exercises_user_sync_seq').on(table.userId, table.syncSeq)],
);

export const workoutSessions = pgTable(
  'workout_sessions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').default('Workout').notNull(),
    status: text('status', { enum: ['in_progress', 'completed'] })
      .default('in_progress')
      .notNull(),
    startedAt: timestamp('started_at', { withTimezone: true }).defaultNow().notNull(),
    endedAt: timestamp('ended_at', { withTimezone: true }),
    sessionBodyweightKg: numeric('session_bodyweight_kg', { precision: 5, scale: 2 }),
    notes: text('notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
    serverUpdatedAt: timestamp('server_updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    syncSeq: bigint('sync_seq', { mode: 'number' }).default(0).notNull(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => [
    index('idx_workout_sessions_sync_seq').on(table.userId, table.syncSeq),
  ],
);

export const workoutSets = pgTable(
  'workout_sets',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    sessionId: uuid('session_id')
      .notNull()
      .references(() => workoutSessions.id, { onDelete: 'cascade' }),
    exerciseId: uuid('exercise_id')
      .notNull()
      .references(() => exercises.id, { onDelete: 'restrict' }),
    setOrder: integer('set_order').notNull(),
    setType: text('set_type', {
      enum: ['warmup', 'working', 'dropset', 'failure'],
    })
      .default('working')
      .notNull(),
    weightKg: numeric('weight_kg', { precision: 6, scale: 2 }).default('0').notNull(),
    reps: integer('reps').default(0).notNull(),
    rpe: numeric('rpe', { precision: 3, scale: 1 }),
    isCompleted: boolean('is_completed').default(false).notNull(),
    computedE1rm: numeric('computed_e1rm', { precision: 7, scale: 2 }),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
    serverUpdatedAt: timestamp('server_updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    syncSeq: bigint('sync_seq', { mode: 'number' }).default(0).notNull(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => [index('idx_workout_sets_sync_seq').on(table.userId, table.syncSeq)],
);

export const foodItems = pgTable(
  'food_items',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    servingLabel: text('serving_label').default('1 หน่วย').notNull(),
    kcal: numeric('kcal', { precision: 7, scale: 2 }).notNull(),
    proteinG: numeric('protein_g', { precision: 6, scale: 2 }).default('0').notNull(),
    carbsG: numeric('carbs_g', { precision: 6, scale: 2 }).default('0').notNull(),
    fatG: numeric('fat_g', { precision: 6, scale: 2 }).default('0').notNull(),
    isFavorite: boolean('is_favorite').default(false).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
    serverUpdatedAt: timestamp('server_updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    syncSeq: bigint('sync_seq', { mode: 'number' }).default(0).notNull(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => [index('idx_food_items_sync_seq').on(table.userId, table.syncSeq)],
);

export const foodLogs = pgTable(
  'food_logs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    foodItemId: uuid('food_item_id').references(() => foodItems.id, {
      onDelete: 'set null',
    }),
    loggedDate: date('logged_date', { mode: 'string' }).notNull(),
    mealType: text('meal_type', {
      enum: ['breakfast', 'lunch', 'dinner', 'snack'],
    }).notNull(),
    snapshotFoodName: text('snapshot_food_name').notNull(),
    snapshotServingLabel: text('snapshot_serving_label').default('1 หน่วย').notNull(),
    snapshotKcal: numeric('snapshot_kcal', { precision: 7, scale: 2 }).notNull(),
    snapshotProteinG: numeric('snapshot_protein_g', { precision: 6, scale: 2 })
      .default('0')
      .notNull(),
    snapshotCarbsG: numeric('snapshot_carbs_g', { precision: 6, scale: 2 })
      .default('0')
      .notNull(),
    snapshotFatG: numeric('snapshot_fat_g', { precision: 6, scale: 2 })
      .default('0')
      .notNull(),
    servings: numeric('servings', { precision: 6, scale: 2 }).default('1.0').notNull(),
    loggedAt: timestamp('logged_at', { withTimezone: true }).defaultNow().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
    serverUpdatedAt: timestamp('server_updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    syncSeq: bigint('sync_seq', { mode: 'number' }).default(0).notNull(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => [index('idx_food_logs_sync_seq').on(table.userId, table.syncSeq)],
);

export const workoutPresets = pgTable(
  'workout_presets',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    authorName: text('author_name').default('นักเพาะกาย').notNull(),
    title: text('title').notNull(),
    description: text('description'),
    focusTag: text('focus_tag', {
      enum: [
        'general',
        'v_taper',
        'lean_defined',
        'muscle_mass',
        'hourglass_glutes',
        'lean_toned',
        'athletic_fit',
      ],
    })
      .default('general')
      .notNull(),
    genderTarget: text('gender_target', { enum: ['male', 'female', 'all'] })
      .default('all')
      .notNull(),
    locationTarget: text('location_target', {
      enum: ['all', 'gym', 'home_bodyweight', 'home_equipped'],
    })
      .default('all')
      .notNull(),
    isPublic: boolean('is_public').default(false).notNull(),
    cloneCount: integer('clone_count').default(0).notNull(),
    items: jsonb('items').$type<WorkoutPresetItemDto[]>().default([]).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
    serverUpdatedAt: timestamp('server_updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    syncSeq: bigint('sync_seq', { mode: 'number' }).default(0).notNull(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => [
    index('idx_workout_presets_user_sync_seq').on(table.userId, table.syncSeq),
    index('idx_workout_presets_public').on(table.isPublic, table.cloneCount),
  ],
);

export const bodyCheckins = pgTable(
  'body_checkins',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    checkedDate: date('checked_date', { mode: 'string' }).notNull(),
    weightKg: numeric('weight_kg', { precision: 5, scale: 2 }).notNull(),
    bodyFatPercent: numeric('body_fat_percent', { precision: 4, scale: 1 }),
    muscleMassKg: numeric('muscle_mass_kg', { precision: 5, scale: 2 }),
    waistCm: numeric('waist_cm', { precision: 5, scale: 1 }),
    notes: text('notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
    serverUpdatedAt: timestamp('server_updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    syncSeq: bigint('sync_seq', { mode: 'number' }).default(0).notNull(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => [
    index('idx_body_checkins_user_sync_seq').on(table.userId, table.syncSeq),
    index('idx_body_checkins_user_date').on(table.userId, table.checkedDate),
  ],
);

export type UserRecord = typeof users.$inferSelect;
export type ProfileRecord = typeof profiles.$inferSelect;
export type ExerciseRecord = typeof exercises.$inferSelect;
export type WorkoutPresetRecord = typeof workoutPresets.$inferSelect;
export type WorkoutSessionRecord = typeof workoutSessions.$inferSelect;
export type WorkoutSetRecord = typeof workoutSets.$inferSelect;
export type FoodItemRecord = typeof foodItems.$inferSelect;
export type FoodLogRecord = typeof foodLogs.$inferSelect;
export type BodyCheckinRecord = typeof bodyCheckins.$inferSelect;
