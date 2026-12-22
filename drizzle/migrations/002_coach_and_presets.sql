-- ============================================================================
-- Migration: 002_coach_and_presets.sql
-- Project  : JodGym_BE v1.1.0
-- Notes    : Idempotent Coach onboarding profile fields + Reusable/Global Workout Presets
-- ============================================================================

BEGIN;

-- 1. Extend profiles with Personal Coach metrics & target physique archetype
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS gender TEXT CHECK (gender IN ('male', 'female')),
  ADD COLUMN IF NOT EXISTS age INTEGER CHECK (age IS NULL OR (age >= 12 AND age <= 100)),
  ADD COLUMN IF NOT EXISTS height_cm NUMERIC(5, 1),
  ADD COLUMN IF NOT EXISTS training_days_per_week INTEGER CHECK (
    training_days_per_week IS NULL OR (training_days_per_week >= 1 AND training_days_per_week <= 7)
  ),
  ADD COLUMN IF NOT EXISTS physique_goal TEXT,
  ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE;

-- 2. Reusable Workout Routine Presets (Personal + Global Community Shared)
CREATE TABLE IF NOT EXISTS public.workout_presets (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  author_name       TEXT NOT NULL DEFAULT 'นักเพาะกาย',
  title             TEXT NOT NULL,
  description       TEXT,
  focus_tag         TEXT NOT NULL DEFAULT 'general',
  gender_target     TEXT NOT NULL DEFAULT 'all'
                      CHECK (gender_target IN ('male', 'female', 'all')),
  is_public         BOOLEAN NOT NULL DEFAULT FALSE,
  clone_count       INTEGER NOT NULL DEFAULT 0,
  items             JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  server_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  sync_seq          BIGINT NOT NULL DEFAULT 0,
  deleted_at        TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_workout_presets_user_sync_seq
  ON public.workout_presets (user_id, sync_seq);

CREATE INDEX IF NOT EXISTS idx_workout_presets_public
  ON public.workout_presets (is_public, clone_count DESC, updated_at DESC)
  WHERE is_public = TRUE AND deleted_at IS NULL;

DROP TRIGGER IF EXISTS trg_workout_presets_sync ON public.workout_presets;
CREATE TRIGGER trg_workout_presets_sync
  BEFORE INSERT OR UPDATE ON public.workout_presets
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_sync_timestamps();

COMMIT;
