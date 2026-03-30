-- ============================================================
-- FRAUD App — S2A Contract Lock Realtime Backfill
-- Applied: 2026-03-30
-- Ensures the social tables used by shipped S2A surfaces are
-- present in the realtime publication.
-- ============================================================

ALTER TABLE public.override_votes REPLICA IDENTITY FULL;
ALTER TABLE public.message_reactions REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'override_votes'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.override_votes;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'message_reactions'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.message_reactions;
  END IF;
END $$;
