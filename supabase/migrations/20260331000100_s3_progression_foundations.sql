-- ============================================================
-- S3 Progression Foundations
-- Applied: 2026-03-31
-- ============================================================

ALTER TABLE public.user_xp_log
  ADD COLUMN IF NOT EXISTS score_delta integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS score_before integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS score_after integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS level_before integer,
  ADD COLUMN IF NOT EXISTS level_after integer,
  ADD COLUMN IF NOT EXISTS idempotency_key text;

UPDATE public.user_xp_log
SET
  score_delta = COALESCE(score_delta, 0),
  score_before = COALESCE(score_before, 0),
  score_after = COALESCE(score_after, 0)
WHERE score_delta IS DISTINCT FROM COALESCE(score_delta, 0)
   OR score_before IS DISTINCT FROM COALESCE(score_before, 0)
   OR score_after IS DISTINCT FROM COALESCE(score_after, 0);

CREATE UNIQUE INDEX IF NOT EXISTS idx_user_xp_log_idempotency
  ON public.user_xp_log(idempotency_key)
  WHERE idempotency_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_user_xp_log_user_created
  ON public.user_xp_log(user_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.progression_tier_for_level(p_level integer)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE
    WHEN COALESCE(p_level, 1) >= 51 THEN 'elite'
    WHEN COALESCE(p_level, 1) >= 36 THEN 'platinum'
    WHEN COALESCE(p_level, 1) >= 21 THEN 'gold'
    WHEN COALESCE(p_level, 1) >= 11 THEN 'silver'
    ELSE 'bronze'
  END;
$$;

CREATE OR REPLACE FUNCTION public.progression_title_for_level(p_level integer)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE
    WHEN COALESCE(p_level, 1) >= 51 THEN 'FRAUD Legend'
    WHEN COALESCE(p_level, 1) >= 36 THEN 'Elite Fraudster'
    WHEN COALESCE(p_level, 1) >= 21 THEN 'Grind Machine'
    WHEN COALESCE(p_level, 1) >= 11 THEN 'Pack Member'
    ELSE 'Rookie Fraudster'
  END;
$$;

CREATE OR REPLACE FUNCTION public.apply_progression_event(
  p_user_id uuid,
  p_event_type text,
  p_challenge_id uuid DEFAULT NULL,
  p_source_type text DEFAULT NULL,
  p_source_id text DEFAULT NULL,
  p_metadata jsonb DEFAULT '{}'::jsonb
)
RETURNS TABLE (
  user_id uuid,
  event_type text,
  challenge_id uuid,
  xp_delta integer,
  xp_before integer,
  xp_after integer,
  fraud_score_before integer,
  fraud_score_after integer,
  score_delta integer,
  level_before integer,
  level_after integer,
  tier_after text,
  title_after text,
  idempotency_key text,
  deduped boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_user_row public.users%ROWTYPE;
  existing_log_row public.user_xp_log%ROWTYPE;
  resolved_xp_delta integer;
  resolved_score_delta integer;
  resolved_idempotency_key text;
  resolved_tier text;
  resolved_title text;
  merged_metadata jsonb;
BEGIN
  CASE p_event_type
    WHEN 'email_verified' THEN
      resolved_xp_delta := 150;
      resolved_score_delta := 0;
    WHEN 'session_verified' THEN
      resolved_xp_delta := 200;
      resolved_score_delta := 150;
    ELSE
      RAISE EXCEPTION 'UNSUPPORTED_EVENT_TYPE:%', p_event_type;
  END CASE;

  IF p_event_type = 'session_verified' AND (p_source_type IS NULL OR p_source_id IS NULL) THEN
    RAISE EXCEPTION 'SESSION_SOURCE_REQUIRED';
  END IF;

  SELECT *
  INTO current_user_row
  FROM public.users
  WHERE id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'USER_NOT_FOUND';
  END IF;

  resolved_idempotency_key := CASE
    WHEN p_event_type = 'email_verified' THEN format('email_verified:%s', p_user_id)
    WHEN p_event_type = 'session_verified' THEN format(
      'session_verified:%s:%s:%s',
      p_source_type,
      p_source_id,
      p_user_id
    )
    ELSE NULL
  END;

  IF resolved_idempotency_key IS NOT NULL THEN
    SELECT *
    INTO existing_log_row
    FROM public.user_xp_log
    WHERE user_id = p_user_id
      AND idempotency_key = resolved_idempotency_key
    LIMIT 1;

    IF FOUND THEN
      RETURN QUERY
      SELECT
        p_user_id,
        p_event_type,
        existing_log_row.challenge_id,
        existing_log_row.xp_delta,
        existing_log_row.xp_before,
        existing_log_row.xp_after,
        existing_log_row.score_before,
        existing_log_row.score_after,
        existing_log_row.score_delta,
        existing_log_row.level_before,
        existing_log_row.level_after,
        COALESCE(current_user_row.tier, public.progression_tier_for_level(current_user_row.level)),
        COALESCE(current_user_row.title, public.progression_title_for_level(current_user_row.level)),
        resolved_idempotency_key,
        true;
      RETURN;
    END IF;
  END IF;

  resolved_tier := COALESCE(
    current_user_row.tier,
    public.progression_tier_for_level(current_user_row.level)
  );
  resolved_title := COALESCE(
    current_user_row.title,
    public.progression_title_for_level(current_user_row.level)
  );
  merged_metadata := jsonb_strip_nulls(
    COALESCE(p_metadata, '{}'::jsonb) ||
    jsonb_build_object(
      'source_type', p_source_type,
      'source_id', p_source_id,
      'challenge_id', p_challenge_id
    )
  );

  UPDATE public.users
  SET
    xp = COALESCE(current_user_row.xp, 0) + resolved_xp_delta,
    fraud_score = COALESCE(current_user_row.fraud_score, 0) + resolved_score_delta,
    tier = COALESCE(current_user_row.tier, resolved_tier),
    title = COALESCE(current_user_row.title, resolved_title)
  WHERE id = p_user_id;

  INSERT INTO public.user_xp_log (
    user_id,
    challenge_id,
    event_type,
    xp_delta,
    xp_before,
    xp_after,
    score_delta,
    score_before,
    score_after,
    level_before,
    level_after,
    idempotency_key,
    metadata
  )
  VALUES (
    p_user_id,
    p_challenge_id,
    p_event_type,
    resolved_xp_delta,
    COALESCE(current_user_row.xp, 0),
    COALESCE(current_user_row.xp, 0) + resolved_xp_delta,
    resolved_score_delta,
    COALESCE(current_user_row.fraud_score, 0),
    COALESCE(current_user_row.fraud_score, 0) + resolved_score_delta,
    current_user_row.level,
    current_user_row.level,
    resolved_idempotency_key,
    merged_metadata
  );

  RETURN QUERY
  SELECT
    p_user_id,
    p_event_type,
    p_challenge_id,
    resolved_xp_delta,
    COALESCE(current_user_row.xp, 0),
    COALESCE(current_user_row.xp, 0) + resolved_xp_delta,
    COALESCE(current_user_row.fraud_score, 0),
    COALESCE(current_user_row.fraud_score, 0) + resolved_score_delta,
    resolved_score_delta,
    current_user_row.level,
    current_user_row.level,
    COALESCE(current_user_row.tier, resolved_tier),
    COALESCE(current_user_row.title, resolved_title),
    resolved_idempotency_key,
    false;
END;
$$;

REVOKE ALL ON FUNCTION public.apply_progression_event(uuid, text, uuid, text, text, jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.apply_progression_event(uuid, text, uuid, text, text, jsonb) FROM anon;
REVOKE ALL ON FUNCTION public.apply_progression_event(uuid, text, uuid, text, text, jsonb) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.apply_progression_event(uuid, text, uuid, text, text, jsonb) TO service_role;
