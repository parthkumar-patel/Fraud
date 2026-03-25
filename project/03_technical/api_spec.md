# FRAUD — API Specification
> Supabase Edge Functions (Deno) + Supabase Auth endpoints
> Source: `files/FRAUD_Database_API_v2.html` + `specs/Fraud techspec/FRAUD_TechSpec.md`

---

## Auth Endpoints (Supabase Auth — auto-generated)

```
POST /auth/v1/signup
POST /auth/v1/token?grant_type=password
POST /auth/v1/token?grant_type=refresh_token
DELETE /auth/v1/logout
POST /auth/v1/recover
```

---

## Edge Functions (Custom — Deno)

Every Edge Function MUST:
1. Verify JWT: `const { data: { user } } = await supabase.auth.getUser(token)`
2. Validate all inputs with Zod schema
3. Return consistent error shapes: `{ error: string, code: string }`
4. Log to Supabase logs (not console in production)

---

### POST /functions/v1/geofence-entry

```
Headers: Authorization: Bearer <jwt>
Body: {
  challenge_id: string,
  lat: number,
  lng: number,
  accuracy_m: number
}
Response 200: {
  inside: boolean,
  camera_session_token: string,  // expires in 90 min, stored in Zustand only
  session_id: string,
  message: string                // push copy: "Finally showed up? Timer started."
}
Response 403: { error: "Not inside geofence", code: "GEOFENCE_MISS" }
Response 400: { error: "Accuracy too low", code: "GPS_ACCURACY" }
```

**Validations:**
- GPS within 15m buffer of challenge geofence polygon (server re-validate)
- User is a challenge member
- No existing active session for this challenge today
- Creates `geofence_sessions` row with 90-min expires_at

---

### POST /functions/v1/submit-proof

```
Headers: Authorization: Bearer <jwt>, Content-Type: multipart/form-data
Body: {
  challenge_id: string,
  camera_session_token: string,
  media: File,                    // MP4 video, max 5 seconds, max 50MB
  gps_lat: number,
  gps_lng: number,
  session_duration_minutes: number
}
Response 200: {
  submission_id: string,
  status: "verified" | "pending",
  score_awarded: number,
  xp_awarded: number,
  streak_updated: number,
  group_notified: boolean
}
Response 400: {
  error: "Invalid session token" | "Outside geofence" | "Daily limit reached" | "Session too short",
  code: string
}
```

**Validations (ALL required — never skip):**
- Valid JWT
- Valid `camera_session_token` (not expired, belongs to this user+challenge)
- GPS within 15m buffer of challenge polygon
- `session_duration_minutes >= challenge.min_session_minutes` (45 min default)
- Rate limit: max 3 submissions/day per challenge (Upstash Redis)
- Rate limit: 20-minute cooldown since last submission
- EXIF metadata verification against claimed GPS coords

---

### POST /functions/v1/create-challenge

```
Body: {
  name: string,
  description?: string,
  geofence_polygon: GeoJSON,
  geofence_name: string,
  sessions_per_week: number,
  min_session_minutes: number,
  duration_type: "weekly" | "monthly" | "sprint_7" | "sprint_30",
  stake_type: "ice_cream" | "squats_reel" | "custom_vote",
  stake_description?: string,
  strict_mode?: boolean,
  invite_emails?: string[],
  is_public: boolean
}
Response 201: {
  challenge_id: string,
  invite_code: string,
  invite_link: string            // "fraud.app/join/xG9..."
}
```

---

### POST /functions/v1/award-xp

```
// CRITICAL: ALL XP/score changes MUST go through this function
// Never modify users.fraud_score directly in client code
Body: {
  user_id: string,
  event_type: "session_verified" | "streak_7_days" | "streak_14_days" |
              "fraud_caught" | "challenge_won" | "penalty_paid_honest",
  challenge_id?: string
}
Response 200: {
  new_score: number,
  new_level: number,
  new_tier: string,
  level_up: boolean,
  xp_awarded: number
}
```

---

### GET /functions/v1/pack-heatmap/:challenge_id

```
Response 200: {
  active_sessions: [{
    user_id: string,
    display_name: string,
    avatar_url: string,
    entered_at: string
  }]
}
// Prefer Realtime subscription over polling
```

---

### POST /functions/v1/flag-proof/:submission_id

```
Body: { reason: string }
Response 200: {
  flagged_count: number,
  auto_escalated: boolean        // true if >= 2 flags
}
// Auto-escalates to group vote at 2+ flags
```

---

### POST /functions/v1/resolve-penalty/:penalty_id

```
Body: {
  resolution_type: "ice_cream_paid" | "reel_posted" | "dispute" | "buyback",
  reel_url?: string,             // for reel_posted
  stripe_payment_intent?: string // for buyback ($15)
}
Response 200: { status: "resolved" | "pending_vote" | "pending_payment" }
```

---

### GET /functions/v1/recap/:user_id/:period/:period_start

```
Response 200: {
  stats: { sessions, fraud_count, streak_max, penalties_owed, xp_earned, ... },
  video_url: string,
  share_card_url: string,
  highlights: ProofSubmission[]
}
// If not generated yet: 202 Accepted — triggers async Remotion render via Inngest
```

---

### POST /functions/v1/sunday-reckoning (Inngest webhook)

```
// Fired every Sunday at 20:00 local time by Inngest
// Processes sunday_reckoning_queue
// For each at-risk member:
//   1. Set challenge_members.fraud_status = 'fraud'
//   2. Create penalty record
//   3. Deduct XP via award-xp (fraud_caught event)
//   4. Send push: "🔴 You've been marked FRAUD. Open the app to pay the tax."
//   5. Post system message to pack chat
```

---

## Watermark Spec

```typescript
// Burned into proof video at bottom-left corner
// Format: "Rec North • 4:22 PM • Lat 49.2608, Long -123.2490"
// Font: JetBrains Mono, 12pt, white text
// Icon: gold map-pin (Lucide)
// Method: expo-gl canvas overlay OR Vision Camera Frame Processor
// Also embedded in video EXIF metadata for server-side verification
```

---

## Push Notification Copy (exact strings — do not change)

| Trigger | Copy |
|---------|------|
| Geofence entry | "Finally showed up? Timer started. Don't ghost." |
| Dwell threshold reached (45 min) | "45 min hit. POST YOUR PROOF NOW or pay the tax." |
| Exit before dwell | "You left early. That session won't count. Ghost." |
| Sunday warning (18:00) | "⚠️ 2 hours until Sunday Reckoning. You're short by [N] sessions." |
| Fraud declared | "🔴 You've been marked FRAUD. Open the app to pay the tax." |
| Pack member checks in | "[Name] just started grinding. Don't let them outwork you." |
| Streak milestone 7d | "7-day streak 🔥 +500 FRAUD Score. Keep grinding." |
| Level up | "🏆 LVL [N] — [Title]. [Tier] Operative. Keep proving it." |
| Group vote open | "[N]/[total] pack members voted. 48hrs left on dispute." |
