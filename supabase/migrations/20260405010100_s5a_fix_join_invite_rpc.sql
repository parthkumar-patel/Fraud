CREATE OR REPLACE FUNCTION public.join_challenge_invite(invite_code_input text)
RETURNS TABLE (
  challenge_id uuid,
  joined boolean,
  already_member boolean,
  invite_code text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_challenge public.challenges%ROWTYPE;
  existing_member_id uuid;
  current_member_count integer;
  resolved_role text := 'member';
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'AUTH_REQUIRED';
  END IF;

  SELECT c.*
  INTO target_challenge
  FROM public.challenges AS c
  WHERE upper(c.invite_code) = upper(trim(invite_code_input))
    AND c.status = 'active'
  LIMIT 1;

  IF target_challenge.id IS NULL THEN
    RAISE EXCEPTION 'INVALID_INVITE';
  END IF;

  SELECT cm.id
  INTO existing_member_id
  FROM public.challenge_members AS cm
  WHERE cm.challenge_id = target_challenge.id
    AND cm.user_id = auth.uid()
  LIMIT 1;

  IF existing_member_id IS NOT NULL THEN
    RETURN QUERY
    SELECT target_challenge.id, false, true, target_challenge.invite_code;
    RETURN;
  END IF;

  SELECT COUNT(*)
  INTO current_member_count
  FROM public.challenge_members AS cm
  WHERE cm.challenge_id = target_challenge.id;

  IF target_challenge.max_members IS NOT NULL
     AND current_member_count >= target_challenge.max_members THEN
    RAISE EXCEPTION 'PACK_FULL';
  END IF;

  IF target_challenge.created_by = auth.uid() THEN
    resolved_role := 'admin';
  END IF;

  INSERT INTO public.challenge_members (challenge_id, user_id, role)
  VALUES (target_challenge.id, auth.uid(), resolved_role);

  RETURN QUERY
  SELECT target_challenge.id, true, false, target_challenge.invite_code;
END;
$$;

REVOKE ALL ON FUNCTION public.join_challenge_invite(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.join_challenge_invite(text) TO authenticated;
