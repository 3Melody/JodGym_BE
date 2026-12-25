import { z } from 'zod';

export const uuidSchema = z.string().uuid();
export const isoDateTimeSchema = z.string().datetime({ offset: true });
export const isoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const genderSchema = z.enum(['male', 'female']);
export const trainingLocationSchema = z.enum(['gym', 'home']);
export const checkinFrequencySchema = z.enum(['weekly', 'monthly', 'off']);
export const homeEquipmentItemSchema = z.enum([
  'dumbbell',
  'barbell',
  'pullup_bar',
  'band',
  'bench',
]);
export const presetLocationTargetSchema = z.enum([
  'all',
  'gym',
  'home_bodyweight',
  'home_equipped',
]);
export const physiqueGoalSchema = z.enum([
  'v_taper',
  'lean_defined',
  'muscle_mass',
  'hourglass_glutes',
  'lean_toned',
  'athletic_fit',
]);

export const presetFocusTagSchema = z.enum([
  'general',
  'v_taper',
  'lean_defined',
  'muscle_mass',
  'hourglass_glutes',
  'lean_toned',
  'athletic_fit',
]);

export const muscleGroupSchema = z.enum([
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
]);

export const equipmentTypeSchema = z.enum([
  'barbell',
  'dumbbell',
  'machine',
  'bodyweight',
  'cable',
  'other',
]);

export const registerInputSchema = z.object({
  email: z.string().trim().email('รูปแบบอีเมลไม่ถูกต้อง').max(255),
  password: z.string().min(8, 'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร').max(128),
  displayName: z.string().trim().min(1).max(100).optional(),
  goalType: z.enum(['cut', 'maintain', 'bulk']).optional(),
  unitSystem: z.enum(['metric', 'imperial']).optional(),
  deviceName: z.string().trim().max(120).optional(),
});

export const loginInputSchema = z.object({
  email: z.string().trim().email().max(255),
  password: z.string().min(1).max(128),
  deviceName: z.string().trim().max(120).optional(),
});

export const refreshInputSchema = z.object({
  refreshToken: z.string().min(16).max(512),
  deviceName: z.string().trim().max(120).optional(),
});

export const oauthLoginInputSchema = z.object({
  idToken: z.string().min(10),
  displayName: z.string().trim().min(1).max(100).nullable().optional(),
  deviceName: z.string().trim().max(120).optional(),
});

const syncMetaFields = {
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
  serverUpdatedAt: isoDateTimeSchema.optional(),
  syncSeq: z.number().int().nonnegative().optional(),
  deletedAt: isoDateTimeSchema.nullable().default(null),
};

export const profileDtoSchema = z.object({
  ...syncMetaFields,
  id: uuidSchema,
  userId: uuidSchema,
  displayName: z.string().nullable().default(null),
  goalType: z.enum(['cut', 'maintain', 'bulk']).default('maintain'),
  targetKcal: z.number().int().min(500).max(15000).default(2200),
  targetProteinG: z.number().int().min(0).max(1000).default(160),
  targetCarbsG: z.number().int().min(0).max(2000).default(220),
  targetFatG: z.number().int().min(0).max(1000).default(70),
  bodyweightKg: z.number().gt(0).max(500).nullable().default(null),
  unitSystem: z.enum(['metric', 'imperial']).default('metric'),
  defaultRestSeconds: z.number().int().min(10).max(900).default(90),
  gender: genderSchema.nullable().default(null),
  age: z.number().int().min(12).max(100).nullable().default(null),
  heightCm: z.number().min(100).max(250).nullable().default(null),
  trainingDaysPerWeek: z.number().int().min(1).max(7).nullable().default(null),
  physiqueGoal: physiqueGoalSchema.nullable().default(null),
  trainingLocation: z.enum(['gym', 'home']).default('gym'),
  homeEquipment: z.array(homeEquipmentItemSchema).max(10).default([]),
  onboardingCompleted: z.boolean().default(false),
  checkinFrequency: checkinFrequencySchema.default('weekly'),
  checkinWeekday: z.number().int().min(0).max(6).default(0),
  checkinMonthDay: z.number().int().min(1).max(28).default(1),
});

export const exerciseDtoSchema = z.object({
  ...syncMetaFields,
  id: uuidSchema,
  userId: uuidSchema.nullable(),
  isSystem: z.boolean().default(false),
  name: z.string().trim().min(1).max(120),
  nameTh: z.string().nullable().default(null),
  muscleGroup: muscleGroupSchema,
  equipmentType: equipmentTypeSchema,
  notes: z.string().max(500).nullable().default(null),
});

export const workoutPresetItemDtoSchema = z.object({
  exerciseId: uuidSchema,
  exerciseName: z.string().trim().min(1).max(120),
  exerciseNameTh: z.string().max(150).nullable().default(null),
  muscleGroup: muscleGroupSchema,
  equipmentType: equipmentTypeSchema,
  targetSets: z.number().int().min(1).max(20).default(3),
  targetRepsLabel: z.string().trim().min(1).max(30).default('8-12'),
  defaultReps: z.number().int().min(1).max(200).default(10),
  restSeconds: z.number().int().min(15).max(600).default(90),
});

export const workoutPresetDtoSchema = z.object({
  ...syncMetaFields,
  id: uuidSchema,
  userId: uuidSchema,
  authorName: z.string().trim().min(1).max(100).default('นักเพาะกาย'),
  title: z.string().trim().min(1).max(120),
  description: z.string().max(500).nullable().default(null),
  focusTag: presetFocusTagSchema.default('general'),
  genderTarget: z.enum(['male', 'female', 'all']).default('all'),
  locationTarget: presetLocationTargetSchema.default('all'),
  isPublic: z.boolean().default(false),
  isSystemCoach: z.boolean().optional().default(false),
  cloneCount: z.number().int().min(0).default(0),
  items: z.array(workoutPresetItemDtoSchema).min(1).max(30),
});

export const workoutSessionDtoSchema = z.object({
  ...syncMetaFields,
  id: uuidSchema,
  userId: uuidSchema,
  name: z.string().trim().min(1).max(120),
  status: z.enum(['in_progress', 'completed']),
  startedAt: isoDateTimeSchema,
  endedAt: isoDateTimeSchema.nullable().default(null),
  sessionBodyweightKg: z.number().gt(0).max(500).nullable().default(null),
  notes: z.string().max(1000).nullable().default(null),
});

export const workoutSetDtoSchema = z.object({
  ...syncMetaFields,
  id: uuidSchema,
  userId: uuidSchema,
  sessionId: uuidSchema,
  exerciseId: uuidSchema,
  setOrder: z.number().int().min(1).max(200),
  setType: z.enum(['warmup', 'working', 'dropset', 'failure']),
  weightKg: z.number().min(0).max(2000),
  reps: z.number().int().min(0).max(1000),
  rpe: z.number().min(1).max(10).nullable().default(null),
  isCompleted: z.boolean(),
  computedE1rm: z.number().min(0).nullable().default(null),
  completedAt: isoDateTimeSchema.nullable().default(null),
});

export const foodItemDtoSchema = z.object({
  ...syncMetaFields,
  id: uuidSchema,
  userId: uuidSchema,
  name: z.string().trim().min(1).max(150),
  servingLabel: z.string().trim().min(1).max(60),
  kcal: z.number().min(0).max(15000),
  proteinG: z.number().min(0).max(1000),
  carbsG: z.number().min(0).max(1500),
  fatG: z.number().min(0).max(1000),
  isFavorite: z.boolean().default(false),
});

export const foodLogDtoSchema = z.object({
  ...syncMetaFields,
  id: uuidSchema,
  userId: uuidSchema,
  foodItemId: uuidSchema.nullable().default(null),
  loggedDate: isoDateSchema,
  mealType: z.enum(['breakfast', 'lunch', 'dinner', 'snack']),
  snapshotFoodName: z.string().trim().min(1).max(150),
  snapshotServingLabel: z.string().trim().min(1).max(60),
  snapshotKcal: z.number().min(0).max(15000),
  snapshotProteinG: z.number().min(0).max(1000),
  snapshotCarbsG: z.number().min(0).max(1500),
  snapshotFatG: z.number().min(0).max(1000),
  servings: z.number().gt(0).max(100),
  loggedAt: isoDateTimeSchema,
});

export const bodyCheckinDtoSchema = z.object({
  ...syncMetaFields,
  id: uuidSchema,
  userId: uuidSchema,
  checkedDate: isoDateSchema,
  weightKg: z.number().gt(0).max(500),
  bodyFatPercent: z.number().min(1).max(75).nullable().default(null),
  muscleMassKg: z.number().gt(0).max(250).nullable().default(null),
  waistCm: z.number().gt(0).max(300).nullable().default(null),
  notes: z.string().max(500).nullable().default(null),
});

export const syncBatchPayloadSchema = z.object({
  profiles: z.array(profileDtoSchema).max(50).default([]),
  exercises: z.array(exerciseDtoSchema).max(200).default([]),
  workout_presets: z.array(workoutPresetDtoSchema).max(200).default([]),
  workout_sessions: z.array(workoutSessionDtoSchema).max(200).default([]),
  workout_sets: z.array(workoutSetDtoSchema).max(1000).default([]),
  food_items: z.array(foodItemDtoSchema).max(500).default([]),
  food_logs: z.array(foodLogDtoSchema).max(1000).default([]),
  body_checkins: z.array(bodyCheckinDtoSchema).max(500).default([]),
});

export const syncPullQuerySchema = z.object({
  after_seq: z.coerce.number().int().min(0).default(0),
  limit: z.coerce.number().int().min(1).max(1000).default(500),
});

export const publicPresetsQuerySchema = z.object({
  focus: z.string().optional(),
  gender: z.enum(['male', 'female', 'all']).optional(),
  location: z.enum(['all', 'gym', 'home_bodyweight', 'home_equipped']).optional(),
  q: z.string().trim().max(100).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export type HomeEquipmentItemDto = z.infer<typeof homeEquipmentItemSchema>;

export type ProfileDto = z.infer<typeof profileDtoSchema>;
export type ExerciseDto = z.infer<typeof exerciseDtoSchema>;
export type WorkoutPresetItemDto = z.infer<typeof workoutPresetItemDtoSchema>;
export type WorkoutPresetDto = z.infer<typeof workoutPresetDtoSchema>;
export type WorkoutSessionDto = z.infer<typeof workoutSessionDtoSchema>;
export type WorkoutSetDto = z.infer<typeof workoutSetDtoSchema>;
export type FoodItemDto = z.infer<typeof foodItemDtoSchema>;
export type FoodLogDto = z.infer<typeof foodLogDtoSchema>;
export type BodyCheckinDto = z.infer<typeof bodyCheckinDtoSchema>;
export type SyncBatchPayload = z.infer<typeof syncBatchPayloadSchema>;
