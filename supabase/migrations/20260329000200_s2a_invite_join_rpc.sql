CREATE OR REPLACE FUNCTION public.preview_challenge_invite(invite_code_input text)
RETURNS TABLE (
  challenge_id uuid,
  name text,
  description text,
  geofence_name text,
  sessions_per_week integer,
  min_session_minutes integer,
  duration_type text,
  strict_mode boolean,
  member_count bigint,
  invite_code text
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    c.id AS challenge_id,
    c.name,
    c.description,
    c.geofence_name,
    c.sessions_per_week,
    c.min_session_minutes,
    c.duration_type,
    c.strict_mode,
    COUNT(cm.id)::bigint AS member_count,
    c.invite_code
  FROM public.challenges c
  LEFT JOIN public.challenge_members cm ON cm.challenge_id = c.id
  WHERE upper(c.invite_code) = upper(trim(invite_code_input))
    AND c.status = 'active'
  GROUP BY
    c.id,
    c.name,
    c.description,
    c.geofence_name,
    c.sessions_per_week,
    c.min_session_minutes,
    c.duration_type,
    c.strict_mode,
    c.invite_code;
$$;

REVOKE ALL ON FUNCTION public.preview_challenge_invite(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.preview_challenge_invite(text) TO authenticated;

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

  SELECT *
  INTO target_challenge
  FROM public.challenges
  WHERE upper(invite_code) = upper(trim(invite_code_input))
    AND status = 'active'
  LIMIT 1;

  IF target_challenge.id IS NULL THEN
    RAISE EXCEPTION 'INVALID_INVITE';
  END IF;

  SELECT id
  INTO existing_member_id
  FROM public.challenge_members
  WHERE challenge_id = target_challenge.id
    AND user_id = auth.uid()
  LIMIT 1;

  IF existing_member_id IS NOT NULL THEN
    RETURN QUERY
    SELECT target_challenge.id, false, true, target_challenge.invite_code;
    RETURN;
  END IF;

  SELECT COUNT(*)
  INTO current_member_count
  FROM public.challenge_members
  WHERE challenge_id = target_challenge.id;

  IF target_challenge.max_members IS NOT NULL AND current_member_count >= target_challenge.max_members THEN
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
