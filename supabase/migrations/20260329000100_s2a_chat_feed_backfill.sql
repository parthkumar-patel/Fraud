-- ============================================================
-- FRAUD App — S2A Chat / Feed Contract Backfill
-- Applied: 2026-03-29
-- ============================================================

-- Proof captions for hub feed + proof-share chat cards
ALTER TABLE public.proof_submissions
  ADD COLUMN IF NOT EXISTS caption text;

-- Typed pack messages for chat rendering parity with the product spec
ALTER TABLE public.pack_messages
  ADD COLUMN IF NOT EXISTS message_type text;

UPDATE public.pack_messages
SET message_type = CASE
  WHEN is_system_message = true THEN 'system'
  ELSE 'text'
END
WHERE message_type IS NULL;

ALTER TABLE public.pack_messages
  ALTER COLUMN message_type SET DEFAULT 'text';

ALTER TABLE public.pack_messages
  ALTER COLUMN message_type SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'pack_messages_message_type_check'
  ) THEN
    ALTER TABLE public.pack_messages
      ADD CONSTRAINT pack_messages_message_type_check
      CHECK (message_type IN ('text', 'system', 'proof_share', 'roast'));
  END IF;
END $$;

-- Flexible metadata payload for proof-share and future hub event variants
ALTER TABLE public.pack_messages
  ADD COLUMN IF NOT EXISTS metadata jsonb;

UPDATE public.pack_messages
SET metadata = '{}'::jsonb
WHERE metadata IS NULL;

ALTER TABLE public.pack_messages
  ALTER COLUMN metadata SET DEFAULT '{}'::jsonb;

ALTER TABLE public.pack_messages
  ALTER COLUMN metadata SET NOT NULL;

-- Normalized reactions so members can react to any message safely under RLS
CREATE TABLE IF NOT EXISTS public.message_reactions (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id            uuid NOT NULL REFERENCES public.pack_messages(id) ON DELETE CASCADE,
  user_id               uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  emoji                 text NOT NULL,
  created_at            timestamptz DEFAULT now(),
  UNIQUE(message_id, user_id, emoji)
);

CREATE INDEX IF NOT EXISTS idx_message_reactions_message
  ON public.message_reactions(message_id);

CREATE INDEX IF NOT EXISTS idx_message_reactions_user
  ON public.message_reactions(user_id);

ALTER TABLE public.message_reactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "message_reactions_select" ON public.message_reactions
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.pack_messages pm
      JOIN public.challenge_members cm ON cm.challenge_id = pm.challenge_id
      WHERE pm.id = message_id
        AND cm.user_id = auth.uid()
    )
  );

CREATE POLICY "message_reactions_insert_own" ON public.message_reactions
  FOR INSERT
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.pack_messages pm
      JOIN public.challenge_members cm ON cm.challenge_id = pm.challenge_id
      WHERE pm.id = message_id
        AND cm.user_id = auth.uid()
    )
  );

CREATE POLICY "message_reactions_delete_own" ON public.message_reactions
  FOR DELETE
  USING (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.pack_messages pm
      JOIN public.challenge_members cm ON cm.challenge_id = pm.challenge_id
      WHERE pm.id = message_id
        AND cm.user_id = auth.uid()
    )
  );
