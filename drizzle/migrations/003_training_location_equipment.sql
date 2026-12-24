-- ============================================================================
-- Migration: 003_training_location_equipment.sql
-- Project  : JodGym_BE v1.2.0
-- Notes    : Idempotent Gym vs Home training location + Home equipment list
-- ============================================================================

BEGIN;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS training_location TEXT NOT NULL DEFAULT 'gym'
    CHECK (training_location IN ('gym', 'home')),
  ADD COLUMN IF NOT EXISTS home_equipment JSONB NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE public.workout_presets
  ADD COLUMN IF NOT EXISTS location_target TEXT NOT NULL DEFAULT 'all'
    CHECK (location_target IN ('all', 'gym', 'home_bodyweight', 'home_equipped'));

COMMIT;
