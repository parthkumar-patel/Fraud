-- ============================================================
-- S4 RECKONING + PENALTIES FOUNDATIONS
-- ============================================================

-- ------------------------------------------------------------
-- PENALTY STATUS + MANUAL RESOLUTION FIELDS
-- ------------------------------------------------------------
ALTER TABLE public.penalties
  ADD COLUMN IF NOT EXISTS resolution_type text,
  ADD COLUMN IF NOT EXISTS resolution_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS resolution_submitted_at timestamptz,
  ADD COLUMN IF NOT EXISTS resolved_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS review_notes text;

UPDATE public.penalties
SET status = CASE status
  WHEN 'pending' THEN 'issued'
  WHEN 'fulfilled' THEN 'resolved'
  WHEN 'buyback_paid' THEN 'resolved'
  WHEN 'waived' THEN 'resolved'
  WHEN 'disputed' THEN 'rejected'
  ELSE 'issued'
END
WHERE status IS NOT NULL;

ALTER TABLE public.penalties
  DROP CONSTRAINT IF EXISTS penalties_status_check;

ALTER TABLE public.penalties
  ADD CONSTRAINT penalties_status_check
  CHECK (status IN ('issued', 'submitted', 'resolved', 'rejected'));

ALTER TABLE public.penalties
  ALTER COLUMN status SET DEFAULT 'issued';

-- One penalty per user, pack, and reckoning window.
CREATE UNIQUE INDEX IF NOT EXISTS idx_penalties_unique_window
  ON public.penalties(challenge_id, user_id, week_start);

CREATE INDEX IF NOT EXISTS idx_penalties_user_status_created
  ON public.penalties(user_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_penalties_challenge_week_status
  ON public.penalties(challenge_id, week_start, status);

-- Tighten penalty updates so clients cannot free-form resolve rows directly.
DROP POLICY IF EXISTS "penalties_update_own" ON public.penalties;

-- ------------------------------------------------------------
-- SUNDAY RECKONING QUEUE
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.sunday_reckoning_queue (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge_id        uuid NOT NULL REFERENCES public.challenges(id) ON DELETE CASCADE,
  member_id           uuid NOT NULL REFERENCES public.challenge_members(id) ON DELETE CASCADE,
  user_id             uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  week_start          date NOT NULL,
  week_number         integer NOT NULL,
  sessions_required   integer NOT NULL,
  sessions_completed  integer NOT NULL DEFAULT 0,
  sessions_missed     integer NOT NULL DEFAULT 0,
  reckoning_at        timestamptz NOT NULL,
  warning_at          timestamptz NOT NULL,
  status              text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'warned', 'processed', 'dismissed')),
  penalty_id          uuid REFERENCES public.penalties(id) ON DELETE SET NULL,
  warned_at           timestamptz,
  processed_at        timestamptz,
  created_at          timestamptz NOT NULL DEFAULT now(),
  UNIQUE(challenge_id, member_id, week_start)
);

CREATE INDEX IF NOT EXISTS idx_reckoning_queue_challenge_week_status
  ON public.sunday_reckoning_queue(challenge_id, week_start, status);

CREATE INDEX IF NOT EXISTS idx_reckoning_queue_user_status_created
  ON public.sunday_reckoning_queue(user_id, status, created_at DESC);

ALTER TABLE public.sunday_reckoning_queue ENABLE ROW LEVEL SECURITY;

CREATE POLICY "reckoning_queue_admin_select" ON public.sunday_reckoning_queue
  FOR SELECT USING (
    EXISTS (
      SELECT 1
      FROM public.challenge_members cm
      WHERE cm.challenge_id = sunday_reckoning_queue.challenge_id
        AND cm.user_id = auth.uid()
        AND cm.role = 'admin'
    )
  );

CREATE POLICY "reckoning_queue_service_insert" ON public.sunday_reckoning_queue
  FOR INSERT WITH CHECK (false);

CREATE POLICY "reckoning_queue_service_update" ON public.sunday_reckoning_queue
  FOR UPDATE USING (false);

CREATE POLICY "reckoning_queue_service_delete" ON public.sunday_reckoning_queue
  FOR DELETE USING (false);

-- ------------------------------------------------------------
-- REALTIME
-- ------------------------------------------------------------
ALTER TABLE public.sunday_reckoning_queue REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.sunday_reckoning_queue;
