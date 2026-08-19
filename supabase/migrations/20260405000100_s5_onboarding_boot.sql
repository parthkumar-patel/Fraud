-- ============================================================
-- FRAUD App — Onboarding Boot State
-- Applied: 2026-04-05
-- ============================================================

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS onboarding_completed_at timestamptz,
  ADD COLUMN IF NOT EXISTS onboarding_version integer DEFAULT 1;

-- Existing users should not be forced back through onboarding after this ships.
UPDATE public.users
SET
  onboarding_completed_at = COALESCE(onboarding_completed_at, now()),
  onboarding_version = COALESCE(onboarding_version, 1)
WHERE onboarding_completed_at IS NULL;
