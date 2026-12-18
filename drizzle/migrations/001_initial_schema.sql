-- ============================================================================
-- Migration: 001_initial_schema.sql
-- Project  : JodGym_BE (Bun + Hono + Drizzle ORM + PostgreSQL 17)
-- Notes    : Fully idempotent, vendor-agnostic PostgreSQL. Canonical weights in kg.
-- ============================================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Global monotonic sequence across all synced tables for lock-free, zero-miss delta pull
CREATE SEQUENCE IF NOT EXISTS public.global_sync_seq START WITH 1 INCREMENT BY 1;

-- ----------------------------------------------------------------------------
-- 1. SHARED TRIGGER FUNCTION: LWW Conflict Guard + Global Monotonic Sync Seq
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_sync_timestamps()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.created_at := COALESCE(NEW.created_at, NOW());
    NEW.updated_at := LEAST(COALESCE(NEW.updated_at, NOW()), NOW() + INTERVAL '5 minutes');
    NEW.server_updated_at := clock_timestamp();
    NEW.sync_seq := nextval('public.global_sync_seq');
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    NEW.created_at := OLD.created_at;

    -- Last-Write-Wins (LWW): Ignore stale offline writes older than current DB state
    IF NEW.updated_at < OLD.updated_at THEN
      RETURN OLD;
    END IF;

    -- Detect idempotent duplicate network retry (normalize server fields first)
    NEW.server_updated_at := OLD.server_updated_at;
    NEW.sync_seq := OLD.sync_seq;
    IF NEW IS NOT DISTINCT FROM OLD THEN
      RETURN OLD;
    END IF;

    -- Advance updated_at if caller did not supply a newer client timestamp
    IF NEW.updated_at = OLD.updated_at THEN
      NEW.updated_at := GREATEST(NOW(), OLD.updated_at + INTERVAL '1 millisecond');
    ELSE
      NEW.updated_at := LEAST(NEW.updated_at, NOW() + INTERVAL '5 minutes');
    END IF;

    NEW.server_updated_at := clock_timestamp();
    NEW.sync_seq := nextval('public.global_sync_seq');
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 2. AUTHENTICATION TABLES (Vendor-Agnostic: Email/Argon2id + Google + Apple)
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.users (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email             TEXT NOT NULL,
  password_hash     TEXT,
  email_verified_at TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_lower
  ON public.users (LOWER(email));

CREATE TABLE IF NOT EXISTS public.oauth_accounts (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  provider            TEXT NOT NULL CHECK (provider IN ('google', 'apple')),
  provider_account_id TEXT NOT NULL,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_oauth_provider_account UNIQUE (provider, provider_account_id)
);

CREATE INDEX IF NOT EXISTS idx_oauth_accounts_user
  ON public.oauth_accounts (user_id);

CREATE TABLE IF NOT EXISTS public.refresh_tokens (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  token_hash  TEXT NOT NULL UNIQUE,
  device_name TEXT,
  expires_at  TIMESTAMPTZ NOT NULL,
  revoked_at  TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user_active
  ON public.refresh_tokens (user_id, expires_at)
  WHERE revoked_at IS NULL;

-- ----------------------------------------------------------------------------
-- 3. CORE DOMAIN & OFFLINE-SYNCED TABLES
-- ----------------------------------------------------------------------------

-- 3.1 profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               UUID NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
  display_name          TEXT,
  goal_type             TEXT NOT NULL DEFAULT 'maintain'
                          CHECK (goal_type IN ('cut', 'maintain', 'bulk')),
  target_kcal           INTEGER NOT NULL DEFAULT 2200
                          CHECK (target_kcal >= 500 AND target_kcal <= 15000),
  target_protein_g      INTEGER NOT NULL DEFAULT 160
                          CHECK (target_protein_g >= 0 AND target_protein_g <= 1000),
  target_carbs_g        INTEGER NOT NULL DEFAULT 220
                          CHECK (target_carbs_g >= 0 AND target_carbs_g <= 2000),
  target_fat_g          INTEGER NOT NULL DEFAULT 70
                          CHECK (target_fat_g >= 0 AND target_fat_g <= 1000),
  bodyweight_kg         NUMERIC(5, 2)
                          CHECK (bodyweight_kg IS NULL OR (bodyweight_kg > 0 AND bodyweight_kg <= 500)),
  unit_system           TEXT NOT NULL DEFAULT 'metric'
                          CHECK (unit_system IN ('metric', 'imperial')),
  default_rest_seconds  INTEGER NOT NULL DEFAULT 90
                          CHECK (default_rest_seconds >= 10 AND default_rest_seconds <= 900),
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  server_updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  sync_seq              BIGINT NOT NULL DEFAULT nextval('public.global_sync_seq'),
  deleted_at            TIMESTAMPTZ
);

-- 3.2 exercises (System Default Library + User Custom Exercises)
CREATE TABLE IF NOT EXISTS public.exercises (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               UUID REFERENCES public.users(id) ON DELETE CASCADE,
  is_system             BOOLEAN NOT NULL DEFAULT FALSE,
  name                  TEXT NOT NULL CHECK (char_length(btrim(name)) > 0),
  name_th               TEXT,
  muscle_group          TEXT NOT NULL
                          CHECK (muscle_group IN (
                            'chest', 'back', 'shoulders',
                            'quads', 'hamstrings', 'glutes', 'calves',
                            'biceps', 'triceps', 'core', 'full_body'
                          )),
  equipment_type        TEXT NOT NULL
                          CHECK (equipment_type IN (
                            'barbell', 'dumbbell', 'machine', 'bodyweight', 'cable', 'other'
                          )),
  notes                 TEXT,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  server_updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  sync_seq              BIGINT NOT NULL DEFAULT nextval('public.global_sync_seq'),
  deleted_at            TIMESTAMPTZ,
  CONSTRAINT exercises_ownership_chk CHECK (
    (is_system = TRUE AND user_id IS NULL)
    OR (is_system = FALSE AND user_id IS NOT NULL)
  )
);

-- 3.3 workout_sessions
CREATE TABLE IF NOT EXISTS public.workout_sessions (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name                  TEXT NOT NULL DEFAULT 'Workout' CHECK (char_length(btrim(name)) > 0),
  status                TEXT NOT NULL DEFAULT 'in_progress'
                          CHECK (status IN ('in_progress', 'completed')),
  started_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at              TIMESTAMPTZ,
  session_bodyweight_kg NUMERIC(5, 2)
                          CHECK (session_bodyweight_kg IS NULL OR (session_bodyweight_kg > 0 AND session_bodyweight_kg <= 500)),
  notes                 TEXT,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  server_updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  sync_seq              BIGINT NOT NULL DEFAULT nextval('public.global_sync_seq'),
  deleted_at            TIMESTAMPTZ,
  CONSTRAINT workout_sessions_time_chk CHECK (
    ended_at IS NULL OR ended_at >= started_at
  )
);

-- 3.4 workout_sets (Canonical weight always stored in kg)
CREATE TABLE IF NOT EXISTS public.workout_sets (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  session_id            UUID NOT NULL REFERENCES public.workout_sessions(id) ON DELETE CASCADE,
  exercise_id           UUID NOT NULL REFERENCES public.exercises(id) ON DELETE RESTRICT,
  set_order             INTEGER NOT NULL CHECK (set_order >= 1),
  set_type              TEXT NOT NULL DEFAULT 'working'
                          CHECK (set_type IN ('warmup', 'working', 'dropset', 'failure')),
  weight_kg             NUMERIC(6, 2) NOT NULL DEFAULT 0
                          CHECK (weight_kg >= 0 AND weight_kg <= 2000),
  reps                  INTEGER NOT NULL DEFAULT 0
                          CHECK (reps >= 0 AND reps <= 1000),
  rpe                   NUMERIC(3, 1)
                          CHECK (rpe IS NULL OR (rpe >= 1.0 AND rpe <= 10.0)),
  is_completed          BOOLEAN NOT NULL DEFAULT FALSE,
  computed_e1rm         NUMERIC(7, 2)
                          CHECK (computed_e1rm IS NULL OR computed_e1rm >= 0),
  completed_at          TIMESTAMPTZ,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  server_updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  sync_seq              BIGINT NOT NULL DEFAULT nextval('public.global_sync_seq'),
  deleted_at            TIMESTAMPTZ
);

-- 3.5 food_items (Reusable User Food Library / Favorites)
CREATE TABLE IF NOT EXISTS public.food_items (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name                  TEXT NOT NULL CHECK (char_length(btrim(name)) > 0),
  serving_label         TEXT NOT NULL DEFAULT '1 หน่วย' CHECK (char_length(btrim(serving_label)) > 0),
  kcal                  NUMERIC(7, 2) NOT NULL CHECK (kcal >= 0 AND kcal <= 15000),
  protein_g             NUMERIC(6, 2) NOT NULL DEFAULT 0 CHECK (protein_g >= 0 AND protein_g <= 1000),
  carbs_g               NUMERIC(6, 2) NOT NULL DEFAULT 0 CHECK (carbs_g >= 0 AND carbs_g <= 1500),
  fat_g                 NUMERIC(6, 2) NOT NULL DEFAULT 0 CHECK (fat_g >= 0 AND fat_g <= 1000),
  is_favorite           BOOLEAN NOT NULL DEFAULT FALSE,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  server_updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  sync_seq              BIGINT NOT NULL DEFAULT nextval('public.global_sync_seq'),
  deleted_at            TIMESTAMPTZ
);

-- 3.6 food_logs (Immutable Macro Snapshot at Log Time)
CREATE TABLE IF NOT EXISTS public.food_logs (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                 UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  food_item_id            UUID REFERENCES public.food_items(id) ON DELETE SET NULL,
  logged_date             DATE NOT NULL,
  meal_type               TEXT NOT NULL
                            CHECK (meal_type IN ('breakfast', 'lunch', 'dinner', 'snack')),
  snapshot_food_name      TEXT NOT NULL CHECK (char_length(btrim(snapshot_food_name)) > 0),
  snapshot_serving_label  TEXT NOT NULL DEFAULT '1 หน่วย',
  snapshot_kcal           NUMERIC(7, 2) NOT NULL CHECK (snapshot_kcal >= 0 AND snapshot_kcal <= 15000),
  snapshot_protein_g      NUMERIC(6, 2) NOT NULL DEFAULT 0 CHECK (snapshot_protein_g >= 0 AND snapshot_protein_g <= 1000),
  snapshot_carbs_g        NUMERIC(6, 2) NOT NULL DEFAULT 0 CHECK (snapshot_carbs_g >= 0 AND snapshot_carbs_g <= 1500),
  snapshot_fat_g          NUMERIC(6, 2) NOT NULL DEFAULT 0 CHECK (snapshot_fat_g >= 0 AND snapshot_fat_g <= 1000),
  servings                NUMERIC(6, 2) NOT NULL DEFAULT 1.0 CHECK (servings > 0 AND servings <= 100),
  logged_at               TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  server_updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  sync_seq              BIGINT NOT NULL DEFAULT nextval('public.global_sync_seq'),
  deleted_at              TIMESTAMPTZ
);

-- ----------------------------------------------------------------------------
-- 4. COMPOSITE & PARTIAL INDEXES (Sync Watermarks + Domain Hot Paths)
-- ----------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_profiles_sync_seq
  ON public.profiles (user_id, sync_seq ASC);

CREATE INDEX IF NOT EXISTS idx_exercises_user_sync_seq
  ON public.exercises (user_id, sync_seq ASC)
  WHERE user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_exercises_system_sync_seq
  ON public.exercises (sync_seq ASC)
  WHERE is_system = TRUE;

CREATE INDEX IF NOT EXISTS idx_workout_sessions_sync_seq
  ON public.workout_sessions (user_id, sync_seq ASC);

CREATE INDEX IF NOT EXISTS idx_workout_sets_sync_seq
  ON public.workout_sets (user_id, sync_seq ASC);

CREATE INDEX IF NOT EXISTS idx_food_items_sync_seq
  ON public.food_items (user_id, sync_seq ASC);

CREATE INDEX IF NOT EXISTS idx_food_logs_sync_seq
  ON public.food_logs (user_id, sync_seq ASC);

CREATE INDEX IF NOT EXISTS idx_exercises_catalog_filter
  ON public.exercises (muscle_group, equipment_type)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_workout_sessions_user_recent
  ON public.workout_sessions (user_id, status, started_at DESC)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_workout_sets_session_order
  ON public.workout_sets (session_id, set_order ASC)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_workout_sets_overload_lookup
  ON public.workout_sets (user_id, exercise_id, created_at DESC)
  WHERE deleted_at IS NULL AND is_completed = TRUE AND set_type <> 'warmup';

CREATE INDEX IF NOT EXISTS idx_food_items_user_favorites
  ON public.food_items (user_id, is_favorite DESC, name ASC)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_food_logs_user_daily
  ON public.food_logs (user_id, logged_date DESC, meal_type)
  WHERE deleted_at IS NULL;

-- ----------------------------------------------------------------------------
-- 5. TRIGGERS (LWW Sync Timestamps + Auto-Profile Creation on User Signup)
-- ----------------------------------------------------------------------------

DROP TRIGGER IF EXISTS trg_profiles_sync_timestamps ON public.profiles;
CREATE TRIGGER trg_profiles_sync_timestamps
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_sync_timestamps();

DROP TRIGGER IF EXISTS trg_exercises_sync_timestamps ON public.exercises;
CREATE TRIGGER trg_exercises_sync_timestamps
  BEFORE INSERT OR UPDATE ON public.exercises
  FOR EACH ROW EXECUTE FUNCTION public.handle_sync_timestamps();

DROP TRIGGER IF EXISTS trg_workout_sessions_sync_timestamps ON public.workout_sessions;
CREATE TRIGGER trg_workout_sessions_sync_timestamps
  BEFORE INSERT OR UPDATE ON public.workout_sessions
  FOR EACH ROW EXECUTE FUNCTION public.handle_sync_timestamps();

DROP TRIGGER IF EXISTS trg_workout_sets_sync_timestamps ON public.workout_sets;
CREATE TRIGGER trg_workout_sets_sync_timestamps
  BEFORE INSERT OR UPDATE ON public.workout_sets
  FOR EACH ROW EXECUTE FUNCTION public.handle_sync_timestamps();

DROP TRIGGER IF EXISTS trg_food_items_sync_timestamps ON public.food_items;
CREATE TRIGGER trg_food_items_sync_timestamps
  BEFORE INSERT OR UPDATE ON public.food_items
  FOR EACH ROW EXECUTE FUNCTION public.handle_sync_timestamps();

DROP TRIGGER IF EXISTS trg_food_logs_sync_timestamps ON public.food_logs;
CREATE TRIGGER trg_food_logs_sync_timestamps
  BEFORE INSERT OR UPDATE ON public.food_logs
  FOR EACH ROW EXECUTE FUNCTION public.handle_sync_timestamps();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  INSERT INTO public.profiles (
    user_id,
    display_name,
    goal_type,
    target_kcal,
    target_protein_g,
    target_carbs_g,
    target_fat_g,
    unit_system
  )
  VALUES (
    NEW.id,
    COALESCE(NULLIF(split_part(NEW.email, '@', 1), ''), 'นักเพาะกาย'),
    'maintain',
    2200,
    160,
    220,
    70,
    'metric'
  )
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_user_created ON public.users;
CREATE TRIGGER on_user_created
  AFTER INSERT ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

COMMIT;
