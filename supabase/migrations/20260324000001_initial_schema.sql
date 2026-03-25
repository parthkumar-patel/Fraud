-- ============================================================
-- FRAUD App — Initial Schema
-- Applied: 2026-03-24
-- ============================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- USERS
-- ============================================================
CREATE TABLE public.users (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email                 text UNIQUE NOT NULL,
  username              text UNIQUE NOT NULL,
  display_name          text NOT NULL,
  nickname              text,
  avatar_url            text,
  device_fingerprint    text,
  push_token            text,
  notification_prefs    jsonb DEFAULT '{}',
  fraud_score           integer DEFAULT 0,
  level                 integer DEFAULT 1,
  xp                    integer DEFAULT 0,
  tier                  text DEFAULT 'bronze' CHECK (tier IN ('bronze','silver','gold','platinum','elite')),
  title                 text DEFAULT 'Rookie Fraudster',
  total_earned_cents    integer DEFAULT 0,
  global_rank           integer,
  total_sessions        integer DEFAULT 0,
  total_frauds          integer DEFAULT 0,
  total_scoops_paid     integer DEFAULT 0,
  total_challenges      integer DEFAULT 0,
  created_at            timestamptz DEFAULT now(),
  updated_at            timestamptz DEFAULT now()
);

-- ============================================================
-- CHALLENGES
-- ============================================================
CREATE TABLE public.challenges (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name                  text NOT NULL,
  description           text,
  created_by            uuid REFERENCES public.users(id) ON DELETE SET NULL,
  invite_code           text UNIQUE NOT NULL DEFAULT substring(md5(random()::text), 1, 8),
  invite_link           text,
  geofence_polygon      jsonb,
  geofence_name         text,
  geofence_radius_m     integer DEFAULT 100,
  geofence_buffer_m     integer DEFAULT 15,
  sessions_per_week     integer NOT NULL DEFAULT 4,
  min_session_minutes   integer NOT NULL DEFAULT 45,
  duration_type         text NOT NULL DEFAULT 'weekly' CHECK (duration_type IN ('weekly','monthly','sprint_7','sprint_30')),
  starts_at             timestamptz,
  ends_at               timestamptz,
  stake_type            text NOT NULL DEFAULT 'ice_cream' CHECK (stake_type IN ('ice_cream','squats_reel','custom_vote')),
  stake_description     text,
  stake_amount_cents    integer,
  strict_mode           boolean DEFAULT false,
  proof_type            text DEFAULT 'live_video' CHECK (proof_type IN ('live_video','live_photo')),
  proof_duration_sec    integer DEFAULT 5,
  manual_override_votes integer DEFAULT 3,
  reckoning_enabled     boolean DEFAULT true,
  reckoning_day         integer DEFAULT 0,
  reckoning_hour        integer DEFAULT 20,
  category              text,
  is_public             boolean DEFAULT false,
  max_members           integer DEFAULT 20,
  status                text DEFAULT 'active' CHECK (status IN ('active','completed','archived')),
  created_at            timestamptz DEFAULT now(),
  updated_at            timestamptz DEFAULT now()
);

-- ============================================================
-- CHALLENGE_MEMBERS
-- ============================================================
CREATE TABLE public.challenge_members (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge_id          uuid NOT NULL REFERENCES public.challenges(id) ON DELETE CASCADE,
  user_id               uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  role                  text DEFAULT 'member' CHECK (role IN ('admin','member')),
  sessions_completed    integer DEFAULT 0,
  current_streak        integer DEFAULT 0,
  longest_streak        integer DEFAULT 0,
  total_penalties       integer DEFAULT 0,
  total_penalties_paid  integer DEFAULT 0,
  fraud_status          text DEFAULT 'clean' CHECK (fraud_status IN ('clean','fraud','at_risk')),
  joined_at             timestamptz DEFAULT now(),
  UNIQUE(challenge_id, user_id)
);

-- ============================================================
-- PROOF_SUBMISSIONS
-- ============================================================
CREATE TABLE public.proof_submissions (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge_id          uuid NOT NULL REFERENCES public.challenges(id) ON DELETE CASCADE,
  user_id               uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  member_id             uuid REFERENCES public.challenge_members(id),
  session_token         text NOT NULL,
  session_date          date NOT NULL DEFAULT CURRENT_DATE,
  media_url             text,
  media_thumbnail_url   text,
  media_type            text DEFAULT 'video' CHECK (media_type IN ('video','photo')),
  media_duration_sec    integer,
  media_size_bytes      bigint,
  gps_lat               numeric(10,7),
  gps_lng               numeric(10,7),
  gps_accuracy_m        numeric(8,2),
  gps_altitude_m        numeric(8,2),
  gps_bearing_deg       numeric(6,2),
  gps_speed_mps         numeric(6,3),
  gps_timestamp         timestamptz,
  gps_location_name     text,
  is_inside_geofence    boolean,
  geofence_distance_m   numeric(8,2),
  gyro_data             jsonb,
  device_id             text,
  client_timestamp      timestamptz,
  upload_duration_ms    integer,
  watermark_text        text,
  status                text DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','manual_review','expired')),
  reviewed_by           uuid REFERENCES public.users(id),
  reviewed_at           timestamptz,
  rejection_reason      text,
  xp_awarded            integer DEFAULT 0,
  created_at            timestamptz DEFAULT now()
);

-- ============================================================
-- GEOFENCE_SESSIONS
-- ============================================================
CREATE TABLE public.geofence_sessions (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge_id          uuid NOT NULL REFERENCES public.challenges(id) ON DELETE CASCADE,
  user_id               uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  session_token         text NOT NULL UNIQUE,
  camera_session_token  text NOT NULL,
  session_date          date NOT NULL DEFAULT CURRENT_DATE,
  entered_at            timestamptz DEFAULT now(),
  exited_at             timestamptz,
  last_ping_at          timestamptz DEFAULT now(),
  ping_count            integer DEFAULT 0,
  duration_minutes      integer,
  status                text DEFAULT 'active' CHECK (status IN ('active','completed','expired','invalid')),
  entry_lat             numeric(10,7),
  entry_lng             numeric(10,7),
  exit_lat              numeric(10,7),
  exit_lng              numeric(10,7),
  created_at            timestamptz DEFAULT now()
);

-- ============================================================
-- PENALTIES
-- ============================================================
CREATE TABLE public.penalties (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge_id          uuid NOT NULL REFERENCES public.challenges(id) ON DELETE CASCADE,
  user_id               uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  member_id             uuid REFERENCES public.challenge_members(id),
  week_number           integer NOT NULL,
  week_start            date NOT NULL,
  sessions_required     integer NOT NULL,
  sessions_completed    integer NOT NULL DEFAULT 0,
  sessions_missed       integer NOT NULL DEFAULT 0,
  penalty_type          text NOT NULL CHECK (penalty_type IN ('ice_cream','squats_reel','custom_vote','buyback')),
  penalty_description   text,
  amount_cents          integer,
  status                text DEFAULT 'pending' CHECK (status IN ('pending','fulfilled','buyback_paid','disputed','waived')),
  fulfilled_at          timestamptz,
  buyback_payment_id    text,
  xp_deducted           integer DEFAULT 0,
  created_at            timestamptz DEFAULT now()
);

-- ============================================================
-- OVERRIDE_VOTES
-- ============================================================
CREATE TABLE public.override_votes (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge_id          uuid NOT NULL REFERENCES public.challenges(id) ON DELETE CASCADE,
  proof_id              uuid NOT NULL REFERENCES public.proof_submissions(id) ON DELETE CASCADE,
  voter_id              uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  vote                  text NOT NULL CHECK (vote IN ('approve','reject')),
  reason                text,
  created_at            timestamptz DEFAULT now(),
  UNIQUE(proof_id, voter_id)
);

-- ============================================================
-- PACK_MESSAGES
-- ============================================================
CREATE TABLE public.pack_messages (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge_id          uuid NOT NULL REFERENCES public.challenges(id) ON DELETE CASCADE,
  user_id               uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  content               text,
  media_url             text,
  media_type            text CHECK (media_type IN ('image','video','gif')),
  reply_to_id           uuid REFERENCES public.pack_messages(id),
  reactions             jsonb DEFAULT '{}',
  is_system_message     boolean DEFAULT false,
  system_event_type     text,
  created_at            timestamptz DEFAULT now()
);

-- ============================================================
-- PACK_VAULT
-- ============================================================
CREATE TABLE public.pack_vault (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge_id          uuid NOT NULL REFERENCES public.challenges(id) ON DELETE CASCADE,
  user_id               uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  proof_id              uuid REFERENCES public.proof_submissions(id),
  media_url             text NOT NULL,
  media_thumbnail_url   text,
  media_type            text DEFAULT 'video' CHECK (media_type IN ('video','photo')),
  caption               text,
  reactions             jsonb DEFAULT '{}',
  created_at            timestamptz DEFAULT now()
);

-- ============================================================
-- USER_XP_LOG (append-only ledger)
-- ============================================================
CREATE TABLE public.user_xp_log (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  challenge_id          uuid REFERENCES public.challenges(id),
  event_type            text NOT NULL,
  xp_delta              integer NOT NULL,
  xp_before             integer NOT NULL,
  xp_after              integer NOT NULL,
  metadata              jsonb DEFAULT '{}',
  created_at            timestamptz DEFAULT now()
);

-- ============================================================
-- RANKS
-- ============================================================
CREATE TABLE public.ranks (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  period                text NOT NULL CHECK (period IN ('weekly','monthly','alltime')),
  rank                  integer NOT NULL,
  xp                    integer NOT NULL,
  tier                  text NOT NULL,
  fraud_count           integer DEFAULT 0,
  snapshot_at           timestamptz DEFAULT now(),
  UNIQUE(user_id, period)
);

-- ============================================================
-- WRAPPED_STATS
-- ============================================================
CREATE TABLE public.wrapped_stats (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  year                  integer NOT NULL DEFAULT 2026,
  total_sessions        integer DEFAULT 0,
  total_frauds          integer DEFAULT 0,
  total_xp_earned       integer DEFAULT 0,
  best_streak           integer DEFAULT 0,
  challenges_joined     integer DEFAULT 0,
  total_penalties       integer DEFAULT 0,
  pack_count            integer DEFAULT 0,
  og_fraud              boolean DEFAULT false,
  most_active_month     integer,
  top_challenge_id      uuid REFERENCES public.challenges(id),
  top_challenge_streak  integer,
  generated_at          timestamptz DEFAULT now(),
  UNIQUE(user_id, year)
);

-- ============================================================
-- PUSH_NOTIFICATION_LOG
-- ============================================================
CREATE TABLE public.push_notification_log (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  challenge_id          uuid REFERENCES public.challenges(id),
  event_type            text NOT NULL,
  title                 text NOT NULL,
  body                  text NOT NULL,
  data                  jsonb DEFAULT '{}',
  push_token            text,
  status                text DEFAULT 'sent' CHECK (status IN ('sent','delivered','failed','opted_out')),
  sent_at               timestamptz DEFAULT now()
);

-- ============================================================
-- API_RATE_LIMIT_LOG
-- ============================================================
CREATE TABLE public.api_rate_limit_log (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               uuid REFERENCES public.users(id),
  ip_address            text,
  endpoint              text NOT NULL,
  request_count         integer DEFAULT 1,
  window_start          timestamptz DEFAULT now(),
  blocked               boolean DEFAULT false,
  created_at            timestamptz DEFAULT now()
);

-- ============================================================
-- INDEXES
-- ============================================================
CREATE INDEX idx_challenge_members_challenge ON public.challenge_members(challenge_id);
CREATE INDEX idx_challenge_members_user ON public.challenge_members(user_id);
CREATE INDEX idx_proof_submissions_challenge ON public.proof_submissions(challenge_id);
CREATE INDEX idx_proof_submissions_user ON public.proof_submissions(user_id);
CREATE INDEX idx_proof_submissions_date ON public.proof_submissions(session_date);
CREATE INDEX idx_proof_submissions_status ON public.proof_submissions(status);
CREATE INDEX idx_geofence_sessions_token ON public.geofence_sessions(session_token);
CREATE INDEX idx_geofence_sessions_user_date ON public.geofence_sessions(user_id, session_date);
CREATE INDEX idx_penalties_user ON public.penalties(user_id);
CREATE INDEX idx_penalties_challenge ON public.penalties(challenge_id);
CREATE INDEX idx_pack_messages_challenge ON public.pack_messages(challenge_id);
CREATE INDEX idx_pack_messages_created ON public.pack_messages(created_at DESC);
CREATE INDEX idx_user_xp_log_user ON public.user_xp_log(user_id);
CREATE INDEX idx_user_xp_log_created ON public.user_xp_log(created_at DESC);
CREATE INDEX idx_ranks_period ON public.ranks(period, rank);
CREATE INDEX idx_pack_vault_challenge ON public.pack_vault(challenge_id);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenge_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.proof_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.geofence_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.penalties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.override_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pack_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pack_vault ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_xp_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ranks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wrapped_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.push_notification_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.api_rate_limit_log ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- RLS POLICIES
-- ============================================================
CREATE POLICY "users_select_all" ON public.users FOR SELECT USING (true);
CREATE POLICY "users_update_own" ON public.users FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "users_insert_own" ON public.users FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "challenges_select" ON public.challenges FOR SELECT
  USING (
    is_public = true
    OR created_by = auth.uid()
    OR EXISTS (SELECT 1 FROM public.challenge_members cm WHERE cm.challenge_id = id AND cm.user_id = auth.uid())
  );
CREATE POLICY "challenges_insert" ON public.challenges FOR INSERT WITH CHECK (auth.uid() = created_by);
CREATE POLICY "challenges_update" ON public.challenges FOR UPDATE USING (created_by = auth.uid());

CREATE POLICY "challenge_members_select" ON public.challenge_members FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.challenge_members cm2 WHERE cm2.challenge_id = challenge_id AND cm2.user_id = auth.uid()));
CREATE POLICY "challenge_members_insert" ON public.challenge_members FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "challenge_members_update" ON public.challenge_members FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "proof_select" ON public.proof_submissions FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.challenge_members cm WHERE cm.challenge_id = challenge_id AND cm.user_id = auth.uid()));
CREATE POLICY "proof_insert" ON public.proof_submissions FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "proof_update_own" ON public.proof_submissions FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "geofence_own" ON public.geofence_sessions FOR ALL USING (user_id = auth.uid());

CREATE POLICY "penalties_select" ON public.penalties FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.challenge_members cm WHERE cm.challenge_id = challenge_id AND cm.user_id = auth.uid()));
CREATE POLICY "penalties_insert_service" ON public.penalties FOR INSERT WITH CHECK (false);
CREATE POLICY "penalties_update_own" ON public.penalties FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "votes_select" ON public.override_votes FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.proof_submissions ps
    JOIN public.challenge_members cm ON cm.challenge_id = ps.challenge_id
    WHERE ps.id = proof_id AND cm.user_id = auth.uid()
  ));
CREATE POLICY "votes_insert" ON public.override_votes FOR INSERT WITH CHECK (voter_id = auth.uid());

CREATE POLICY "messages_select" ON public.pack_messages FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.challenge_members cm WHERE cm.challenge_id = challenge_id AND cm.user_id = auth.uid()));
CREATE POLICY "messages_insert" ON public.pack_messages FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "messages_update_own" ON public.pack_messages FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "vault_select" ON public.pack_vault FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.challenge_members cm WHERE cm.challenge_id = challenge_id AND cm.user_id = auth.uid()));
CREATE POLICY "vault_insert" ON public.pack_vault FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "xp_log_own" ON public.user_xp_log FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "ranks_select" ON public.ranks FOR SELECT USING (true);
CREATE POLICY "wrapped_own" ON public.wrapped_stats FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "push_log_own" ON public.push_notification_log FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "rate_limit_none" ON public.api_rate_limit_log FOR SELECT USING (false);

-- ============================================================
-- REALTIME
-- ============================================================
ALTER TABLE public.pack_messages REPLICA IDENTITY FULL;
ALTER TABLE public.proof_submissions REPLICA IDENTITY FULL;
ALTER TABLE public.geofence_sessions REPLICA IDENTITY FULL;
ALTER TABLE public.penalties REPLICA IDENTITY FULL;
ALTER TABLE public.user_xp_log REPLICA IDENTITY FULL;

ALTER PUBLICATION supabase_realtime ADD TABLE public.pack_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.proof_submissions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.geofence_sessions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.penalties;
ALTER PUBLICATION supabase_realtime ADD TABLE public.user_xp_log;

-- ============================================================
-- TRIGGERS
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER trigger_challenges_updated_at
  BEFORE UPDATE ON public.challenges
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email, username, display_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1))
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- STORAGE — proof-media bucket
-- ============================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'proof-media',
  'proof-media',
  false,
  52428800,
  ARRAY['video/mp4','video/quicktime','video/webm','image/jpeg','image/png','image/webp']
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "proof_media_upload_own" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'proof-media'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "proof_media_select_pack" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'proof-media'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR EXISTS (
        SELECT 1 FROM public.proof_submissions ps
        JOIN public.challenge_members cm ON cm.challenge_id = ps.challenge_id
        WHERE ps.media_url LIKE '%' || name || '%'
        AND cm.user_id = auth.uid()
      )
    )
  );

CREATE POLICY "proof_media_delete_own" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'proof-media'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
