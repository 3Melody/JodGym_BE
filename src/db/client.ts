import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { env } from '../config/env.js';
import * as schema from './schema/index.js';

export function createDbConnection(connectionString: string = env.DATABASE_URL) {
  const isServerless = Boolean(process.env.VERCEL);
  const isPooledHost =
    connectionString.includes('-pooler.') ||
    connectionString.includes('pgbouncer=true');

  const queryClient = postgres(connectionString, {
    max: isServerless ? 3 : 10,
    idle_timeout: 20,
    connect_timeout: 10,
    // Disable prepared statements for PgBouncer / Neon transaction poolers & serverless functions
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
 * Idempotently upgrades existing v1.0.x PostgreSQL schemas with v1.1.0 Coach & Preset tables/columns
 * once per serverless cold start so zero manual CLI migrations are required on deployment.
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
        ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE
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
