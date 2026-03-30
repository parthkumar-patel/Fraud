-- ============================================================
-- FRAUD App — S2A RLS Recursion Fix
-- Applied: 2026-03-29
-- Replaces recursive challenge_members policy checks with a
-- security-definer membership helper that can be reused safely
-- across challenge, hub, feed, and storage policies.
-- ============================================================

CREATE OR REPLACE FUNCTION public.is_challenge_member(target_challenge_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.challenge_members cm
    WHERE cm.challenge_id = target_challenge_id
      AND cm.user_id = auth.uid()
  );
$$;

REVOKE ALL ON FUNCTION public.is_challenge_member(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_challenge_member(uuid) TO anon, authenticated, service_role;

DROP POLICY IF EXISTS "challenges_select" ON public.challenges;
CREATE POLICY "challenges_select" ON public.challenges FOR SELECT
  USING (
    is_public = true
    OR created_by = auth.uid()
    OR public.is_challenge_member(id)
  );

DROP POLICY IF EXISTS "challenge_members_select" ON public.challenge_members;
CREATE POLICY "challenge_members_select" ON public.challenge_members FOR SELECT
  USING (
    user_id = auth.uid()
    OR public.is_challenge_member(challenge_id)
  );

DROP POLICY IF EXISTS "proof_select" ON public.proof_submissions;
CREATE POLICY "proof_select" ON public.proof_submissions FOR SELECT
  USING (public.is_challenge_member(challenge_id));

DROP POLICY IF EXISTS "penalties_select" ON public.penalties;
CREATE POLICY "penalties_select" ON public.penalties FOR SELECT
  USING (public.is_challenge_member(challenge_id));

DROP POLICY IF EXISTS "votes_select" ON public.override_votes;
CREATE POLICY "votes_select" ON public.override_votes FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.proof_submissions ps
      WHERE ps.id = proof_id
        AND public.is_challenge_member(ps.challenge_id)
    )
  );

DROP POLICY IF EXISTS "messages_select" ON public.pack_messages;
CREATE POLICY "messages_select" ON public.pack_messages FOR SELECT
  USING (public.is_challenge_member(challenge_id));

DROP POLICY IF EXISTS "vault_select" ON public.pack_vault;
CREATE POLICY "vault_select" ON public.pack_vault FOR SELECT
  USING (public.is_challenge_member(challenge_id));

DROP POLICY IF EXISTS "message_reactions_select" ON public.message_reactions;
CREATE POLICY "message_reactions_select" ON public.message_reactions
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.pack_messages pm
      WHERE pm.id = message_id
        AND public.is_challenge_member(pm.challenge_id)
    )
  );

DROP POLICY IF EXISTS "message_reactions_insert_own" ON public.message_reactions;
CREATE POLICY "message_reactions_insert_own" ON public.message_reactions
  FOR INSERT
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.pack_messages pm
      WHERE pm.id = message_id
        AND public.is_challenge_member(pm.challenge_id)
    )
  );

DROP POLICY IF EXISTS "message_reactions_delete_own" ON public.message_reactions;
CREATE POLICY "message_reactions_delete_own" ON public.message_reactions
  FOR DELETE
  USING (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.pack_messages pm
      WHERE pm.id = message_id
        AND public.is_challenge_member(pm.challenge_id)
    )
  );

DROP POLICY IF EXISTS "proof_media_select_pack" ON storage.objects;
CREATE POLICY "proof_media_select_pack" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'proof-media'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR EXISTS (
        SELECT 1
        FROM public.proof_submissions ps
        WHERE ps.media_url LIKE '%' || name || '%'
          AND public.is_challenge_member(ps.challenge_id)
      )
    )
  );
