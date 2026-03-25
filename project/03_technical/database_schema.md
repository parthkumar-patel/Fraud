# FRAUD — Database Schema v2
> Source: `files/FRAUD_Database_API_v2.html`
> Backend: Supabase (PostgreSQL) with Row Level Security enabled globally

---

## Schema Overview

| Table | Purpose |
|-------|---------|
| `users` | User accounts + XP/level economy + lifetime stats |
| `challenges` | Pack challenge configs (geofence, schedule, tax rules) |
| `challenge_members` | Pack membership + per-member session stats |
| `proof_submissions` | Video proof uploads + validation state |
| `geofence_sessions` | Live geofence session state (90-min TTL) |
| `penalties` | Fraud/miss penalty ledger (5 resolution paths) |
| `penalty_buybacks` | Stripe $15 buyback payment records |
| `pack_messages` | Real-time pack chat |
| `message_reactions` | Emoji reactions on messages |
| `vault_assets` | Shared files, links, Strava imports |
| `achievements` | Achievement definitions (11 named) |
| `user_achievements` | User × achievement earned records |
| `user_xp_log` | Immutable XP event ledger |
| `user_levels` | Level thresholds + tier definitions |
| `leaderboard_divisions` | Division definitions (Div 1/2/3) |
| `sunday_reckoning_queue` | At-risk members pre-reckoning |
| `recaps` | Weekly/monthly/yearly recap stats + video URLs |

---

## Full SQL Schema

### users
```sql
CREATE TABLE users (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email                 text UNIQUE NOT NULL,
  username              text UNIQUE NOT NULL,
  display_name          text NOT NULL,
  nickname              text,                         -- e.g., 'GHOST' in "Alex 'GHOST' Rivera"
  avatar_url            text,
  device_fingerprint    text,
  push_token            text,
  notification_prefs    jsonb DEFAULT '{}',

  -- XP / Level Economy
  fraud_score           integer DEFAULT 0,            -- raw score shown as "12.8k"
  level                 integer DEFAULT 1,
  xp                    integer DEFAULT 0,            -- XP within current level
  tier                  text DEFAULT 'bronze',        -- bronze|silver|gold|platinum|elite
  title                 text DEFAULT 'Rookie Fraudster',
  total_earned_cents    integer DEFAULT 0,            -- "$1,420 Total Earned" in cents
  global_rank           integer,                      -- updated by leaderboard-refresh cron

  -- Lifetime stats (denormalised for fast profile reads)
  total_sessions        integer DEFAULT 0,
  total_frauds          integer DEFAULT 0,
  total_scoops_paid     integer DEFAULT 0,
  total_challenges      integer DEFAULT 0,

  created_at            timestamptz DEFAULT now(),
  updated_at            timestamptz DEFAULT now()
);
```

### challenges
```sql
CREATE TABLE challenges (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name                  text NOT NULL,
  description           text,
  created_by            uuid REFERENCES users(id),
  invite_code           text UNIQUE NOT NULL,
  invite_link           text,                        -- "fraud.app/join/xG9..."

  -- Geofence
  geofence_polygon      jsonb,                       -- GeoJSON polygon
  geofence_name         text,
  geofence_radius_m     integer DEFAULT 100,
  geofence_buffer_m     integer DEFAULT 15,          -- "Buffer Zone: 15 METERS" from Rules

  -- Schedule
  sessions_per_week     integer NOT NULL,
  min_session_minutes   integer NOT NULL DEFAULT 45, -- "Min. Stay Duration: 45 MIN"
  duration_type         text NOT NULL,               -- 'weekly'|'monthly'|'sprint_7'|'sprint_30'
  starts_at             timestamptz,
  ends_at               timestamptz,

  -- Tax / Penalty presets
  stake_type            text NOT NULL,               -- 'ice_cream'|'squats_reel'|'custom_vote'
  stake_description     text,
  stake_amount_cents    integer,

  -- Rules
  strict_mode           boolean DEFAULT false,
  proof_type            text DEFAULT 'live_video',
  proof_duration_sec    integer DEFAULT 5,
  manual_override_votes integer DEFAULT 3,

  -- Sunday Reckoning
  reckoning_enabled     boolean DEFAULT true,
  reckoning_day         integer DEFAULT 0,           -- 0=Sunday
  reckoning_hour        integer DEFAULT 20,          -- 20:00

  -- Discovery
  category              text,
  is_public             boolean DEFAULT false,
  max_members           integer DEFAULT 20,
  status                text DEFAULT 'active',       -- 'active'|'completed'|'archived'

  created_at            timestamptz DEFAULT now(),
  updated_at            timestamptz DEFAULT now()
);
```

### challenge_members
```sql
CREATE TABLE challenge_members (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge_id          uuid REFERENCES challenges(id) ON DELETE CASCADE,
  user_id               uuid REFERENCES users(id) ON DELETE CASCADE,
  role                  text DEFAULT 'member',       -- 'admin'|'member'
  sessions_completed    integer DEFAULT 0,
  current_streak        integer DEFAULT 0,
  longest_streak        integer DEFAULT 0,
  total_penalties       integer DEFAULT 0,
  total_penalties_paid  integer DEFAULT 0,
  fraud_status          text DEFAULT 'clean',        -- 'clean'|'fraud'|'at_risk'
  joined_at             timestamptz DEFAULT now(),
  UNIQUE(challenge_id, user_id)
);
```

### proof_submissions
```sql
CREATE TABLE proof_submissions (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge_id          uuid REFERENCES challenges(id),
  user_id               uuid REFERENCES users(id),
  media_url             text,                        -- signed Supabase Storage URL
  media_key             text,                        -- storage path
  media_type            text DEFAULT 'video',        -- 'video'|'photo'
  gps_lat               float8,                      -- only for watermark verification
  gps_lng               float8,                      -- only for watermark verification
  geofence_validated    boolean,                     -- server-side result
  camera_session_token  text,                        -- anti-cheat token
  session_duration_minutes integer,
  watermark_text        text,
  status                text DEFAULT 'pending',      -- 'pending'|'verified'|'fraud'
  flagged_by            uuid[],
  verified_at           timestamptz,
  created_at            timestamptz DEFAULT now(),
  UNIQUE(challenge_id, user_id, (created_at::date))  -- 1 submission per day per challenge
);
```

### geofence_sessions
```sql
CREATE TABLE geofence_sessions (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               uuid REFERENCES users(id),
  challenge_id          uuid REFERENCES challenges(id),
  camera_session_token  text UNIQUE,
  entered_at            timestamptz DEFAULT now(),
  exited_at             timestamptz,
  proof_submitted       boolean DEFAULT false,
  expires_at            timestamptz                  -- entered_at + 90 min
);
```

### penalties
```sql
CREATE TABLE penalties (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge_id          uuid REFERENCES challenges(id),
  user_id               uuid REFERENCES users(id),
  reason                text,
  stake_description     text,
  resolution_type       text,                        -- 'ice_cream_paid'|'reel_posted'|'dispute'|'public_shame'|'buyback'
  status                text DEFAULT 'owed',         -- 'owed'|'paid'|'disputed'|'resolved'
  disputed_by           uuid[],
  vote_deadline         timestamptz,
  reel_url              text,                        -- for reel_posted resolution
  created_at            timestamptz DEFAULT now(),
  resolved_at           timestamptz
);
```

### penalty_buybacks
```sql
CREATE TABLE penalty_buybacks (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  penalty_id            uuid REFERENCES penalties(id),
  user_id               uuid REFERENCES users(id),
  amount_cents          integer DEFAULT 1500,        -- $15
  stripe_payment_id     text,
  status                text DEFAULT 'pending',      -- 'pending'|'succeeded'|'failed'
  created_at            timestamptz DEFAULT now()
);
```

### pack_messages
```sql
CREATE TABLE pack_messages (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge_id          uuid REFERENCES challenges(id),
  user_id               uuid REFERENCES users(id),
  content               text,
  type                  text DEFAULT 'text',         -- 'text'|'system'|'proof_share'|'roast'
  metadata              jsonb,                       -- {proof_id, reaction_counts, tiktok_url}
  created_at            timestamptz DEFAULT now(),
  edited_at             timestamptz
);
```

### message_reactions
```sql
CREATE TABLE message_reactions (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id            uuid REFERENCES pack_messages(id) ON DELETE CASCADE,
  user_id               uuid REFERENCES users(id),
  emoji                 text,
  created_at            timestamptz DEFAULT now(),
  UNIQUE(message_id, user_id, emoji)
);
```

### vault_assets
```sql
CREATE TABLE vault_assets (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge_id          uuid REFERENCES challenges(id),
  uploaded_by           uuid REFERENCES users(id),
  title                 text,
  type                  text,                        -- 'pdf'|'link'|'strava_import'|'image'
  url                   text,
  metadata              jsonb,                       -- {strava_activity_id, page_count, ...}
  created_at            timestamptz DEFAULT now()
);
```

### achievements
```sql
CREATE TABLE achievements (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug                  text UNIQUE,                 -- 'gym_rat'|'no_excuses'|'tax_collector'
  name                  text,
  description           text,
  icon                  text,
  snarky_comment        text,
  criteria              jsonb                        -- {sessions_min: 100} | {frauds: 0, weeks: 4}
);
-- 11 achievements to seed on initial migration
```

### user_xp_log (immutable ledger)
```sql
CREATE TABLE user_xp_log (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               uuid REFERENCES users(id),
  event_type            text,                        -- 'session_verified'|'streak_7_days'|...
  score_delta           integer,
  xp_delta              integer,
  challenge_id          uuid,
  created_at            timestamptz DEFAULT now()
);
```

### sunday_reckoning_queue
```sql
CREATE TABLE sunday_reckoning_queue (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge_id          uuid REFERENCES challenges(id),
  user_id               uuid REFERENCES users(id),
  sessions_completed    integer,
  sessions_required     integer,
  deficit               integer,                     -- sessions_required - sessions_completed
  week_end              date,
  processed             boolean DEFAULT false,
  created_at            timestamptz DEFAULT now()
);
```

### recaps
```sql
CREATE TABLE recaps (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               uuid REFERENCES users(id),
  challenge_id          uuid,
  period                text,                        -- 'weekly'|'monthly'|'yearly'
  period_start          date,
  period_end            date,
  stats                 jsonb,                       -- full computed stats blob
  video_url             text,
  share_card_url        text,
  created_at            timestamptz DEFAULT now(),
  UNIQUE(user_id, challenge_id, period, period_start)
);
```

---

## Key Indexes

```sql
CREATE INDEX idx_proof_challenge_user_date ON proof_submissions(challenge_id, user_id, (created_at::date));
CREATE INDEX idx_members_challenge ON challenge_members(challenge_id);
CREATE INDEX idx_messages_challenge_created ON pack_messages(challenge_id, created_at DESC);
CREATE INDEX idx_geofence_sessions_token ON geofence_sessions(camera_session_token);
CREATE INDEX idx_challenges_invite ON challenges(invite_code);
CREATE INDEX idx_users_global_rank ON users(global_rank);
CREATE INDEX idx_xp_log_user ON user_xp_log(user_id, created_at DESC);
CREATE INDEX idx_reckoning_queue_challenge ON sunday_reckoning_queue(challenge_id, week_end, processed);
```

---

## Row Level Security Policies (summary)

| Table | Policy |
|-------|--------|
| challenges | Users can only SELECT challenges they are members of |
| challenge_members | Users can SELECT/UPDATE their own member row |
| proof_submissions | SELECT only by challenge members; INSERT by authenticated user |
| pack_messages | SELECT/INSERT by challenge members only |
| vault_assets | SELECT/INSERT by challenge members only |
| penalties | SELECT by challenge members; INSERT by Edge Function (service role) |
| users | SELECT own row; UPDATE own row; admin SELECT all |

---

## Realtime Channels (5 active)

```javascript
// 1. Pack chat
supabase.channel(`chat:${challengeId}`)
  .on('postgres_changes', { event: 'INSERT', table: 'pack_messages', filter: `challenge_id=eq.${challengeId}` }, handler)

// 2. Live proof feed
supabase.channel(`feed:${challengeId}`)
  .on('postgres_changes', { event: 'INSERT', table: 'proof_submissions' }, handler)

// 3. Geofence heatmap
supabase.channel(`heatmap:${challengeId}`)
  .on('postgres_changes', { event: '*', table: 'geofence_sessions' }, handler)

// 4. Fraud/penalty alerts
supabase.channel(`alerts:${userId}`)
  .on('postgres_changes', { event: 'INSERT', table: 'penalties', filter: `user_id=eq.${userId}` }, handler)

// 5. XP / level-up events
supabase.channel(`xp:${userId}`)
  .on('postgres_changes', { event: 'INSERT', table: 'user_xp_log', filter: `user_id=eq.${userId}` }, handler)
```
