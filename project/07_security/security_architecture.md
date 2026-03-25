# FRAUD — Security Architecture
> Source: `specs/Fraud techspec/FRAUD_TechSpec.md` + `files (1)/fraud.mdc`

---

## Anti-Cheat / Proof Integrity

### 1. Live Camera Only
- `expo-camera`: `mediaTypes: []` — gallery picker PERMANENTLY DISABLED
- Proof format: 5-second video burst (not photo)
- Backend rejects any upload not from a valid `camera_session_token`
- Session token generated server-side on geofence entry, expires in 90 min

### 2. Geofence Validation (Dual-Layer — BOTH required)
- **Client:** Mapbox Geofencing SDK primary + turf.js `booleanPointInPolygon()` fallback
- **Server:** Edge Function re-validates GPS coords + timestamp on every proof upload
- Buffer zone: **15 metres** (from Rules spec)
- Reject if GPS accuracy > 50m
- Reject if timestamp delta > 30 sec between GPS capture and upload

### 3. GPS Watermark
- Embedded in video EXIF metadata
- Burned into video frame via expo-gl canvas overlay
- Format: `"Rec North • 4:22 PM • Lat 49.2608, Long -123.2490"`
- Server verifies EXIF matches claimed coords

### 4. Screenshot / Screen Record Detection
- `expo-screen-capture: preventScreenCapture()` on camera screen
- Android `FLAG_SECURE` on proof camera screen
- iOS screen recording detection where permitted by OS

### 5. Rate Limiting (Upstash Redis — sliding window)
- Max 3 proof submissions per challenge per day
- Max 1 submission per 20-minute cooldown
- Enforced in `submit-proof` Edge Function
- 429 response with retry-after header

---

## Auth & Data Security

### JWT Configuration
- Access token: **1 hour** expiry
- Refresh token: **30 days**, rotated on use
- Revoke all tokens on password change or suspicious activity

### API Security
- All Edge Functions: verify JWT in `Authorization` header before ANY processing
- Supabase anon key: safe in mobile bundle (RLS protects all data)
- Service role key: **Edge Functions ONLY** — never in mobile bundle, never in git

### Media Security
- Proof media: **private** Supabase Storage bucket (never public)
- All access via **signed URLs** (1 hour expiry)
- Signed URLs generated server-side only, never client-side

### GPS Privacy
- Raw GPS coordinates **never stored in DB** — only `geofence_validated: boolean`
- GPS only in image EXIF metadata (tied to proof, not user profile)
- **Never log GPS coordinates in production builds**

---

## Row Level Security Policies

```sql
-- Users can only read their own profile
CREATE POLICY "users_own_row" ON users
  FOR ALL USING (auth.uid() = id);

-- Pack members only read their challenges
CREATE POLICY "challenge_members_only" ON challenges
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM challenge_members WHERE challenge_id = id AND user_id = auth.uid())
  );

-- Proof photos readable only by pack members
CREATE POLICY "proof_pack_members_only" ON proof_submissions
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM challenge_members WHERE challenge_id = proof_submissions.challenge_id AND user_id = auth.uid())
  );

-- Users can only insert their own proofs
CREATE POLICY "proof_own_insert" ON proof_submissions
  FOR INSERT WITH CHECK (user_id = auth.uid());

-- Pack messages visible to pack members only
CREATE POLICY "messages_pack_members_only" ON pack_messages
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM challenge_members WHERE challenge_id = pack_messages.challenge_id AND user_id = auth.uid())
  );

-- Vault assets visible to pack members only
CREATE POLICY "vault_pack_members_only" ON vault_assets
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM challenge_members WHERE challenge_id = vault_assets.challenge_id AND user_id = auth.uid())
  );

-- Penalties visible to challenge members
CREATE POLICY "penalties_pack_members_only" ON penalties
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM challenge_members WHERE challenge_id = penalties.challenge_id AND user_id = auth.uid())
  );

-- XP log: users can only read their own
CREATE POLICY "xp_log_own" ON user_xp_log
  FOR SELECT USING (user_id = auth.uid());
```

---

## Threat Model

| Threat | Mitigation |
|--------|------------|
| VPN to spoof location | Server cross-checks GPS timestamp + accuracy. Flag if delta > 500m |
| Submitting old video from gallery | `mediaTypes: []` in expo-camera + session token tied to geofence entry, short TTL |
| Screenshot and upload | FLAG_SECURE + session token flow + EXIF verification |
| Account sharing | Device fingerprint stored in users.device_fingerprint; max 2 active sessions |
| Fake geofence polygon | Admin approval required for non-default gym locations |
| Replay attack (reuse valid proof) | `camera_session_token` single-use, invalidated on proof submit |
| Rate abuse (spam proofs) | 3/day + 20-min cooldown enforced server-side via Upstash Redis |
| XP manipulation | `users.fraud_score` write-locked; only `award-xp` Edge Function can modify |
| JWT theft | Short 1hr expiry + device fingerprint check on sensitive operations |
| Data exfiltration | RLS on every table; service role key never in client bundle |

---

## Security Checklist (run before every deployment)

- [ ] No Supabase service_role key in mobile bundle (`grep -r "service_role" src/`)
- [ ] No GPS logging in production (`grep -r "console.log.*gps\|lat\|lng" src/`)
- [ ] No hardcoded credentials in any file
- [ ] All proof storage buckets set to PRIVATE
- [ ] RLS enabled on all tables (`SELECT tablename, rowsecurity FROM pg_tables WHERE schemaname='public'`)
- [ ] All Edge Functions verify JWT before processing
- [ ] Upstash Redis rate limits active
- [ ] `camera_session_token` only in Zustand proofStore (never AsyncStorage)
- [ ] Screen capture prevention active on camera screen
