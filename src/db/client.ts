import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { env } from '../config/env.js';
import * as schema from './schema/index.js';
import { SYSTEM_EXERCISES_SEED } from './seed-data.js';

export function createDbConnection(connectionString: string = env.DATABASE_URL) {
  const isServerless = Boolean(process.env.VERCEL);
  const isPooledHost =
    connectionString.includes('-pooler.') ||
    connectionString.includes('pgbouncer=true');

  const queryClient = postgres(connectionString, {
    max: isServerless ? 3 : 10,
    idle_timeout: 20,
    connect_timeout: 10,
    prepare: !(isServerless || isPooledHost),
  });

  const db = drizzle(queryClient, { schema });
  return { db, queryClient };
}

let singletonConnection: ReturnType<typeof createDbConnection> | null = null;
let schemaUpgradePromise: Promise<void> | null = null;

export function getDb() {
  if (!singletonConnection) {
    singletonConnection = createDbConnection();
  }
  return singletonConnection.db;
}

/**
 * Idempotently upgrades existing PostgreSQL schemas with v1.1.0–v1.2.0 columns,
 * workout_presets table, and the 52 canonical Gym + Home/Bodyweight system exercises.
 */
export function ensureRuntimeSchemaUpgraded(): Promise<void> {
  if (schemaUpgradePromise) return schemaUpgradePromise;

  schemaUpgradePromise = (async () => {
    if (!singletonConnection) {
      singletonConnection = createDbConnection();
    }
    const sqlClient = singletonConnection.queryClient;

    await sqlClient`
      ALTER TABLE public.profiles
        ADD COLUMN IF NOT EXISTS gender TEXT,
        ADD COLUMN IF NOT EXISTS age INTEGER,
        ADD COLUMN IF NOT EXISTS height_cm NUMERIC(5, 1),
        ADD COLUMN IF NOT EXISTS training_days_per_week INTEGER,
        ADD COLUMN IF NOT EXISTS physique_goal TEXT,
        ADD COLUMN IF NOT EXISTS training_location TEXT NOT NULL DEFAULT 'gym',
        ADD COLUMN IF NOT EXISTS home_equipment JSONB NOT NULL DEFAULT '[]'::jsonb,
        ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
        ADD COLUMN IF NOT EXISTS checkin_frequency TEXT NOT NULL DEFAULT 'weekly',
        ADD COLUMN IF NOT EXISTS checkin_weekday INTEGER NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS checkin_month_day INTEGER NOT NULL DEFAULT 1
    `;

    await sqlClient`
      CREATE TABLE IF NOT EXISTS public.workout_presets (
        id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id           UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
        author_name       TEXT NOT NULL DEFAULT 'นักเพาะกาย',
        title             TEXT NOT NULL,
        description       TEXT,
        focus_tag         TEXT NOT NULL DEFAULT 'general',
        gender_target     TEXT NOT NULL DEFAULT 'all',
        location_target   TEXT NOT NULL DEFAULT 'all',
        is_public         BOOLEAN NOT NULL DEFAULT FALSE,
        clone_count       INTEGER NOT NULL DEFAULT 0,
        items             JSONB NOT NULL DEFAULT '[]'::jsonb,
        created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        server_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        sync_seq          BIGINT NOT NULL DEFAULT 0,
        deleted_at        TIMESTAMPTZ
      )
    `;

    await sqlClient`
      ALTER TABLE public.workout_presets
        ADD COLUMN IF NOT EXISTS location_target TEXT NOT NULL DEFAULT 'all'
    `;

    await sqlClient`
      CREATE INDEX IF NOT EXISTS idx_workout_presets_user_sync_seq
        ON public.workout_presets (user_id, sync_seq)
    `;

    await sqlClient`
      CREATE INDEX IF NOT EXISTS idx_workout_presets_public
        ON public.workout_presets (is_public, clone_count DESC, updated_at DESC)
        WHERE is_public = TRUE AND deleted_at IS NULL
    `;

    await sqlClient`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_trigger WHERE tgname = 'trg_workout_presets_sync'
        ) THEN
          CREATE TRIGGER trg_workout_presets_sync
            BEFORE INSERT OR UPDATE ON public.workout_presets
            FOR EACH ROW
            EXECUTE FUNCTION public.handle_sync_timestamps();
        END IF;
      END
      $$;
    `;

    await sqlClient`
      CREATE TABLE IF NOT EXISTS public.body_checkins (
        id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id           UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
        checked_date      DATE NOT NULL,
        weight_kg         NUMERIC(5, 2) NOT NULL CHECK (weight_kg > 0 AND weight_kg <= 500),
        body_fat_percent  NUMERIC(4, 1),
        muscle_mass_kg    NUMERIC(5, 2),
        waist_cm          NUMERIC(5, 1),
        notes             TEXT,
        created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        server_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        sync_seq          BIGINT NOT NULL DEFAULT 0,
        deleted_at        TIMESTAMPTZ
      )
    `;

    await sqlClient`
      CREATE INDEX IF NOT EXISTS idx_body_checkins_user_sync_seq
        ON public.body_checkins (user_id, sync_seq)
    `;

    await sqlClient`
      CREATE INDEX IF NOT EXISTS idx_body_checkins_user_date
        ON public.body_checkins (user_id, checked_date DESC)
    `;

    await sqlClient`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_trigger WHERE tgname = 'trg_body_checkins_sync'
        ) THEN
          CREATE TRIGGER trg_body_checkins_sync
            BEFORE INSERT OR UPDATE ON public.body_checkins
            FOR EACH ROW
            EXECUTE FUNCTION public.handle_sync_timestamps();
        END IF;
      END
      $$;
    `;

    // Ensure any newly added Home & Bodyweight system exercises exist in PostgreSQL
    for (const ex of SYSTEM_EXERCISES_SEED) {
      await sqlClient`
        INSERT INTO public.exercises (id, user_id, is_system, name, name_th, muscle_group, equipment_type, notes)
        VALUES (${ex.id}, NULL, TRUE, ${ex.name}, ${ex.nameTh}, ${ex.muscleGroup}, ${ex.equipmentType}, ${ex.notes})
        ON CONFLICT (id) DO NOTHING
      `;
    }
  })().catch((err) => {
    schemaUpgradePromise = null;
    throw err;
  });

  return schemaUpgradePromise;
}

export async function closeDb(): Promise<void> {
  if (singletonConnection) {
    await singletonConnection.queryClient.end();
    singletonConnection = null;
    schemaUpgradePromise = null;
  }
}
