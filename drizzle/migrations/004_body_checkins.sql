-- ============================================================================
-- Migration: 004_body_checkins.sql
-- Project  : JodGym_BE v1.3.0
-- Notes    : Idempotent weekly/monthly Body Check-in tracker + reminder prefs
-- ============================================================================

BEGIN;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS checkin_frequency TEXT NOT NULL DEFAULT 'weekly'
    CHECK (checkin_frequency IN ('weekly', 'monthly', 'off')),
  ADD COLUMN IF NOT EXISTS checkin_weekday INTEGER NOT NULL DEFAULT 0
    CHECK (checkin_weekday >= 0 AND checkin_weekday <= 6),
  ADD COLUMN IF NOT EXISTS checkin_month_day INTEGER NOT NULL DEFAULT 1
    CHECK (checkin_month_day >= 1 AND checkin_month_day <= 28);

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
);

CREATE INDEX IF NOT EXISTS idx_body_checkins_user_sync_seq
  ON public.body_checkins (user_id, sync_seq);

CREATE INDEX IF NOT EXISTS idx_body_checkins_user_date
  ON public.body_checkins (user_id, checked_date DESC);

DROP TRIGGER IF EXISTS trg_body_checkins_sync ON public.body_checkins;
CREATE TRIGGER trg_body_checkins_sync
  BEFORE INSERT OR UPDATE ON public.body_checkins
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_sync_timestamps();

COMMIT;
