# FRAUD — Technical Master Spec
> Challenges with Friends · Gym-First · UBC Seed Launch
> Version 1.0 · March 2026

---

## TABLE OF CONTENTS
1. [Tech Stack Decision](#1-tech-stack-decision)
2. [Security Architecture](#2-security-architecture)
3. [Database Design & Cost](#3-database-design--cost)
4. [Entity Relationship Diagram](#4-entity-relationship-diagram)
5. [API Specification](#5-api-specification)
6. [System Architecture](#6-system-architecture)
7. [Design Tokens & Spec](#7-design-tokens--spec)
8. [Development Phases](#8-development-phases)
9. [AI Coding Rules](#9-ai-coding-rules)
10. [Pre-Coding Checklist](#10-pre-coding-checklist)

---

## 1. TECH STACK DECISION

### Mobile (Primary)
| Layer | Choice | Why |
|-------|--------|-----|
| Framework | **React Native + Expo** | One codebase for iOS + Android. Expo SDK handles camera, location, notifications natively. Huge ecosystem. |
| Language | **TypeScript (strict)** | Type safety prevents entire classes of runtime bugs. AI generates better typed code. |
| Navigation | **Expo Router (file-based)** | App-dir style routing, deep links, tab + stack hybrid out of the box. |
| State | **Zustand + React Query (TanStack)** | Zustand for local UI state. React Query for server state, caching, background refetch. |
| Camera | **expo-camera** | Live-only capture, block gallery picker programmatically. |
| Location | **expo-location + turf.js** | GPS polling + polygon geofence math client-side. |
| Notifications | **expo-notifications** | Push via FCM (Android) + APNs (iOS). |
| Animations | **Reanimated 3 + Moti** | 60fps native-thread animations. Particle effects, pulsing HUD, confetti. |
| Maps | **react-native-maps + Mapbox GL** | Mapbox for custom polygon drawing on challenge creation. |
| Real-time | **Supabase Realtime (websockets)** | Live pack heat-map, chat, proof feed updates. |
| Storage (media) | **Supabase Storage** | S3-compatible. Proof photos, vault PDFs, recap video assets. |

### Backend
| Layer | Choice | Why |
|-------|--------|-----|
| Primary DB | **Supabase (PostgreSQL)** | Full Postgres + Row Level Security + Auth + Realtime + Storage in one. Free tier is generous. $25/mo scales to ~50K users. |
| Auth | **Supabase Auth** | Email/password, Google OAuth, Apple Sign-In. JWT-based, built-in. |
| Edge Functions | **Supabase Edge Functions (Deno)** | Serverless compute for geofence validation, recap generation, penalty logic. No server to manage. |
| Push Jobs | **Inngest** | Cron jobs for weekly recaps, streak reminders, monthly Wrapped generation. Free tier. |
| Media Processing | **Cloudflare Images** | Auto-compress proof selfies. $5/mo for 100K images stored. Watermark overlay via Transform. |
| Video Recaps | **Remotion (self-hosted on Fly.io)** | Programmatic React-based video generation for Monthly Wrapped. ~$3–10/mo. |

### Web (Admin + Marketing)
| Layer | Choice |
|-------|--------|
| Framework | Next.js 15 (App Router) |
| Hosting | Vercel (free for hobby, $20/mo pro) |
| Admin UI | Supabase Studio + custom Next.js dashboard |

### Total Monthly Cost (0–5K Users)
```
Supabase Free Tier         $0/mo
Cloudflare Images          $5/mo
Inngest Free Tier          $0/mo
Fly.io (Remotion)          $5/mo
Vercel Hobby               $0/mo
Expo EAS Build             $0/mo (free tier)
─────────────────────────────────
TOTAL SEED PHASE:          ~$10/mo
```

---

## 2. SECURITY ARCHITECTURE

### Anti-Cheat / Proof Integrity
```
1. LIVE CAMERA ONLY
   - expo-camera: disable `mediaTypes` gallery access
   - Backend: reject any upload not from camera session token
   - Session token generated server-side on geofence entry, expires in 90 min

2. GEOFENCE VALIDATION (Dual-layer)
   - Client: turf.js booleanPointInPolygon() check
   - Server: Edge Function re-validates GPS coords + timestamp on every proof upload
   - Coords must match within 50m of defined polygon centroid
   - Reject if timestamp delta > 30 sec between GPS capture and upload

3. GPS WATERMARK
   - Embedded in image EXIF + burned into JPEG via canvas overlay
   - Format: "Rec North · 49.2665°N 123.2499°W · 2026-03-22 16:14:03 PST"
   - Backend verifies EXIF matches claimed coords

4. SCREENSHOT / SCREEN RECORD DETECTION
   - expo-screen-capture: preventScreenCapture() on camera HUD
   - Android FLAG_SECURE on proof camera screen

5. RATE LIMITING
   - Max 3 proof submissions per challenge per day
   - Max 1 submission per 20-minute cooldown
   - Supabase Edge: sliding window via Redis-compatible Upstash KV
```

### Auth & Data Security
```
1. ROW LEVEL SECURITY (Postgres RLS)
   - Users can only read challenges they are members of
   - Proof photos readable only by pack members
   - Vault PDFs: pack members only
   - Admin actions gated by role column

2. JWT EXPIRY
   - Access token: 1 hour
   - Refresh token: 30 days, rotated on use
   - Revoke all on password change or suspicious activity

3. API SECURITY
   - All Edge Functions: verify JWT in Authorization header
   - Supabase anon key in app (public, RLS protects data)
   - Service role key: server-only, never in mobile bundle

4. MEDIA SECURITY
   - Proof photos: private Supabase bucket, signed URLs (expire in 1 hour)
   - Signed URLs generated server-side only

5. PRIVACY
   - Location data never stored raw — only boolean "inside geofence: true/false"
   - GPS in watermark stored in image metadata only, not in DB
   - PIPEDA + GDPR: data export endpoint, account deletion cascade
```

### Threat Model
| Threat | Mitigation |
|--------|------------|
| VPN to spoof location | Server cross-checks cell tower + GPS. Flag if delta > 500m |
| Submitting old photo from gallery | Camera session token tied to geofence entry, short TTL |
| Screenshot and upload | FLAG_SECURE + session token flow |
| Account sharing | Device fingerprint + max 2 active sessions |
| Fake geofence polygon | Admin approval required for non-default locations |

---

## 3. DATABASE DESIGN & COST

### Why Supabase / PostgreSQL
- **Free tier**: 500MB DB, 1GB storage, 2GB bandwidth, 50K MAU auth
- **$25/mo Pro**: 8GB DB, 100GB storage, 250GB bandwidth — handles ~50K users
- Postgres = structured queries, joins, ACID transactions (critical for penalty ledger)
- Built-in Realtime via logical replication (no extra infra for chat/live feed)
- Row Level Security eliminates entire backend auth middleware layer
- pgvector available later for AI-powered "challenge recommendation" feature

### Startup Cost Projection
| Phase | Users | Monthly Cost |
|-------|-------|-------------|
| Seed (UBC launch) | 0–500 | $10 |
| Growth | 500–5K | $35 |
| Scale | 5K–50K | $100–300 |
| Series A | 50K+ | Migrate to dedicated Postgres on Railway/RDS |

---

## 4. ENTITY RELATIONSHIP DIAGRAM

```
┌──────────────────────────────────────────────────────────────────────┐
│                         FRAUD DATABASE ERD                           │
└──────────────────────────────────────────────────────────────────────┘

USERS
├── id (uuid, PK)
├── email (text, unique)
├── username (text, unique)
├── display_name (text)
├── avatar_url (text)
├── device_fingerprint (text)
├── push_token (text)
├── notification_prefs (jsonb)   -- {roasts: true, streak: true, ...}
├── created_at (timestamptz)
└── updated_at (timestamptz)

CHALLENGES
├── id (uuid, PK)
├── name (text)
├── description (text)
├── created_by (uuid, FK → users.id)
├── geofence_polygon (jsonb)     -- GeoJSON polygon coordinates
├── geofence_name (text)         -- "Rec North", "Koerner Library"
├── geofence_radius_m (int)      -- fallback radius in meters
├── min_session_minutes (int)    -- e.g., 30
├── sessions_per_week (int)      -- e.g., 4
├── duration_weeks (int)
├── starts_at (timestamptz)
├── ends_at (timestamptz)
├── stake_description (text)     -- "buy ice cream" | "50 squats on Reel"
├── stake_type (enum)            -- 'custom' | 'vote' | 'financial'
├── invite_code (text, unique)
├── is_public (bool)             -- for UBC community discovery
├── max_members (int)
├── status (enum)                -- 'active' | 'completed' | 'archived'
├── created_at (timestamptz)
└── updated_at (timestamptz)

CHALLENGE_MEMBERS
├── id (uuid, PK)
├── challenge_id (uuid, FK → challenges.id)
├── user_id (uuid, FK → users.id)
├── role (enum)                  -- 'admin' | 'member'
├── sessions_completed (int)
├── current_streak (int)
├── longest_streak (int)
├── total_penalties (int)
├── total_penalties_paid (int)
├── joined_at (timestamptz)
└── UNIQUE(challenge_id, user_id)

PROOF_SUBMISSIONS
├── id (uuid, PK)
├── challenge_id (uuid, FK → challenges.id)
├── user_id (uuid, FK → users.id)
├── photo_url (text)             -- signed Supabase Storage URL
├── photo_key (text)             -- storage path
├── gps_lat (float8)
├── gps_lng (float8)
├── geofence_validated (bool)    -- server-side result
├── camera_session_token (text)  -- anti-cheat token
├── session_duration_minutes (int)
├── watermark_text (text)        -- burned-in string
├── status (enum)                -- 'pending' | 'verified' | 'fraud'
├── flagged_by (uuid[])          -- user ids who flagged
├── verified_at (timestamptz)
├── created_at (timestamptz)
└── UNIQUE(challenge_id, user_id, created_at::date)  -- 1/day

PENALTIES
├── id (uuid, PK)
├── challenge_id (uuid, FK → challenges.id)
├── user_id (uuid, FK → users.id)
├── reason (text)                -- "missed 2 sessions week 3"
├── stake_description (text)
├── status (enum)                -- 'owed' | 'paid' | 'disputed'
├── disputed_by (uuid[])
├── vote_deadline (timestamptz)
├── created_at (timestamptz)
└── resolved_at (timestamptz)

PACK_MESSAGES
├── id (uuid, PK)
├── challenge_id (uuid, FK → challenges.id)
├── user_id (uuid, FK → users.id)
├── content (text)
├── type (enum)                  -- 'text' | 'system' | 'proof_share' | 'roast'
├── metadata (jsonb)             -- {proof_id, reaction_counts, ...}
├── created_at (timestamptz)
└── edited_at (timestamptz)

MESSAGE_REACTIONS
├── id (uuid, PK)
├── message_id (uuid, FK → pack_messages.id)
├── user_id (uuid, FK → users.id)
├── emoji (text)
└── created_at (timestamptz)

VAULT_ITEMS
├── id (uuid, PK)
├── challenge_id (uuid, FK → challenges.id)
├── uploaded_by (uuid, FK → users.id)
├── title (text)
├── type (enum)                  -- 'pdf' | 'link' | 'strava_import'
├── url (text)
├── metadata (jsonb)             -- {strava_activity_id, page_count, ...}
└── created_at (timestamptz)

ACHIEVEMENTS
├── id (uuid, PK)
├── slug (text, unique)          -- 'gym_rat' | 'no_excuses' | 'tax_collector'
├── name (text)
├── description (text)
├── icon (text)
├── snarky_comment (text)
└── criteria (jsonb)             -- {sessions_min: 100} | {frauds: 0, weeks: 4}

USER_ACHIEVEMENTS
├── id (uuid, PK)
├── user_id (uuid, FK → users.id)
├── achievement_id (uuid, FK → achievements.id)
├── challenge_id (uuid, FK → challenges.id, nullable)
├── earned_at (timestamptz)
└── UNIQUE(user_id, achievement_id)

RECAPS
├── id (uuid, PK)
├── user_id (uuid, FK → users.id)
├── challenge_id (uuid, FK → challenges.id, nullable)  -- null = personal recap
├── period (enum)                -- 'weekly' | 'monthly' | 'yearly'
├── period_start (date)
├── period_end (date)
├── stats (jsonb)                -- full computed stats blob
├── video_url (text)             -- generated Wrapped video
├── share_card_url (text)
├── created_at (timestamptz)
└── UNIQUE(user_id, challenge_id, period, period_start)

GEOFENCE_SESSIONS (live state)
├── id (uuid, PK)
├── user_id (uuid, FK → users.id)
├── challenge_id (uuid, FK → challenges.id)
├── camera_session_token (text, unique)
├── entered_at (timestamptz)
├── exited_at (timestamptz)
├── proof_submitted (bool)
└── expires_at (timestamptz)     -- 90 min TTL

```

### Key Indexes
```sql
CREATE INDEX idx_proof_challenge_user_date ON proof_submissions(challenge_id, user_id, (created_at::date));
CREATE INDEX idx_members_challenge ON challenge_members(challenge_id);
CREATE INDEX idx_messages_challenge_created ON pack_messages(challenge_id, created_at DESC);
CREATE INDEX idx_geofence_sessions_token ON geofence_sessions(camera_session_token);
CREATE INDEX idx_challenges_invite ON challenges(invite_code);
```

---

## 5. API SPECIFICATION

### Auth Endpoints (Supabase Auth — auto-generated)
```
POST /auth/v1/signup
POST /auth/v1/token?grant_type=password
POST /auth/v1/token?grant_type=refresh_token
DELETE /auth/v1/logout
POST /auth/v1/recover
```

### Edge Functions (Custom)

#### POST /functions/v1/geofence-entry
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
  camera_session_token: string,  // expires in 90 min
  session_id: string,
  message: string                // snarky push text
}
Response 403: { error: "Not inside geofence" }
```

#### POST /functions/v1/submit-proof
```
Headers: Authorization: Bearer <jwt>, Content-Type: multipart/form-data
Body: {
  challenge_id: string,
  camera_session_token: string,
  photo: File,                   // JPEG, max 8MB
  gps_lat: number,
  gps_lng: number,
  session_duration_minutes: number
}
Response 200: {
  submission_id: string,
  status: "verified" | "pending",
  points_awarded: number,
  streak_updated: number,
  group_notified: boolean
}
Response 400: { error: "Invalid session token" | "Outside geofence" | "Daily limit reached" }
```

#### POST /functions/v1/create-challenge
```
Body: {
  name: string,
  description: string,
  geofence_polygon: GeoJSON,     // or geofence_radius_m + center
  min_session_minutes: number,
  sessions_per_week: number,
  duration_weeks: number,
  stake_description: string,
  stake_type: "custom" | "vote",
  invite_emails?: string[],
  is_public: boolean
}
Response 201: { challenge_id, invite_code, invite_link }
```

#### GET /functions/v1/pack-heatmap/:challenge_id
```
Response 200: {
  active_sessions: [{
    user_id: string,
    display_name: string,
    avatar_url: string,
    entered_at: string
  }]
}
// Realtime subscription preferred over polling
```

#### POST /functions/v1/flag-fraud/:submission_id
```
Body: { reason: string }
Response 200: { flagged_count: number, auto_escalated: boolean }
// Auto-escalates to group vote at 2+ flags
```

#### GET /functions/v1/recap/:user_id/:period/:period_start
```
Response 200: {
  stats: { sessions, fraud_count, streak_max, penalties_owed, ... },
  video_url: string,
  share_card_url: string,
  highlights: ProofSubmission[]
}
// If not generated yet: 202 Accepted, triggers async generation
```

### Realtime Subscriptions (Supabase Realtime)
```javascript
// Pack chat live feed
supabase.channel(`pack:${challengeId}`)
  .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'pack_messages', filter: `challenge_id=eq.${challengeId}` }, handler)

// Live proof feed (wall of shame/glory)
supabase.channel(`proofs:${challengeId}`)
  .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'proof_submissions' }, handler)

// Pack heat map (who's in the geofence)
supabase.channel(`heatmap:${challengeId}`)
  .on('postgres_changes', { event: '*', schema: 'public', table: 'geofence_sessions' }, handler)
```

---

## 6. SYSTEM ARCHITECTURE

```
┌─────────────────────────────────────────────────────────────┐
│                    FRAUD System Architecture                  │
└─────────────────────────────────────────────────────────────┘

[React Native + Expo]
        │
        ├── expo-location ──────► Client-side geofence check (turf.js)
        ├── expo-camera ─────────► Live camera only (gallery blocked)
        ├── expo-notifications ──► FCM / APNs tokens
        └── Supabase JS Client
                │
                ├── Auth (JWT) ──────────────────────► Supabase Auth
                ├── Realtime WS ─────────────────────► Supabase Realtime
                ├── REST Queries ────────────────────► Supabase PostgREST
                └── Edge Function Calls ─────────────► Supabase Edge Functions
                                                              │
                                          ┌───────────────────┼───────────────────┐
                                          │                   │                   │
                                   [PostgreSQL]     [Supabase Storage]    [Upstash Redis]
                                   (RLS enabled)    (private buckets)     (rate limiting)
                                          │
                                   [Inngest Jobs]
                                   ├── weekly-recap-generator
                                   ├── streak-checker (daily 9AM)
                                   ├── penalty-notifier (end of week)
                                   └── monthly-wrapped-trigger
                                          │
                                   [Fly.io — Remotion]
                                   └── video recap renderer
                                          │
                                   [Cloudflare Images]
                                   └── proof photo CDN + transform
```

---

## 7. DESIGN TOKENS & SPEC

```typescript
// tokens.ts — Single source of truth
export const COLORS = {
  bg: {
    primary: '#0D1117',
    secondary: '#161B22',
    elevated: '#1C2128',
    overlay: 'rgba(13,17,23,0.92)',
  },
  brand: {
    blue: '#002145',       // UBC Deep Blue
    gold: '#E6A817',       // Gold accent
    goldLight: '#F5C842',
    red: '#FF4D4D',        // FRAUD alert red
    redGlow: 'rgba(255,77,77,0.25)',
    green: '#3DD68C',      // Verified / streak
    greenGlow: 'rgba(61,214,140,0.2)',
  },
  text: {
    primary: '#F0F6FC',
    secondary: '#8B949E',
    muted: '#484F58',
    inverse: '#0D1117',
  },
  border: {
    default: 'rgba(240,246,252,0.1)',
    highlight: 'rgba(230,168,23,0.4)',
    fraud: 'rgba(255,77,77,0.5)',
  },
} as const;

export const TYPOGRAPHY = {
  fonts: {
    display: 'BebasNeue-Regular',   // All-caps aggressive headers
    heading: 'Syne-Bold',           // Section headers
    body: 'DMSans-Regular',         // Body text
    mono: 'JetBrainsMono-Regular',  // Stats, timestamps, coords
  },
  sizes: {
    hero: 56,
    h1: 32,
    h2: 24,
    h3: 18,
    body: 15,
    small: 13,
    micro: 11,
  },
  lineHeights: {
    tight: 1.1,
    normal: 1.4,
    relaxed: 1.65,
  },
} as const;

export const SPACING = {
  xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48,
} as const;

export const RADIUS = {
  sm: 8, md: 12, lg: 16, xl: 24, full: 9999,
} as const;

export const ANIMATION = {
  // Reanimated 3 spring configs
  spring: {
    snappy: { damping: 20, stiffness: 300 },
    bouncy: { damping: 15, stiffness: 200, mass: 0.8 },
    gentle: { damping: 30, stiffness: 150 },
  },
  // Pulse timing (proof bar)
  pulse: { duration: 1400, scale: [1, 1.04, 1] },
} as const;
```

### Icon System
- Library: **Lucide React Native** (consistent, modern)
- Size scale: 16 / 20 / 24 / 28 / 32
- Always pair with text label in nav, standalone in dense UIs

### Component Hierarchy
```
/components
├── /primitives          -- Text, View, Pressable wrappers with tokens
├── /atoms               -- Badge, Avatar, Icon, Tag, Divider
├── /molecules           -- ProofCard, MemberRow, StatRing, ChatBubble
├── /organisms           -- WallOfShame, PackHeatmap, ProofFeed, HUD
└── /screens             -- Full screen compositions
```

---

## 8. DEVELOPMENT PHASES

### Phase 0 — Foundation (Week 1–2)
```
✅ Expo project init (TypeScript, Expo Router)
✅ Supabase project setup + schema migration
✅ Auth flow (email + Google OAuth)
✅ Design token system + base components
✅ Navigation skeleton (5-tab structure)
✅ CI: GitHub Actions → Expo EAS Build
```

### Phase 1 — Core Proof Loop (Week 3–5)
```
🔲 Geofence entry detection (client + server)
🔲 Camera session token flow
🔲 Live camera + GPS watermark burn-in
🔲 Proof submission → server validation
🔲 Basic Home dashboard (ring, wall of shame)
🔲 Push notifications (geofence entry, proof nudge)
```

### Phase 2 — Challenges & Packs (Week 6–8)
```
🔲 Challenge creation flow (geofence drawing)
🔲 Invite code / link system
🔲 Pack chat (Realtime)
🔲 Proof feed live updates (Realtime)
🔲 Pack heat map widget
🔲 Penalty ledger + voting
```

### Phase 3 — Gamification (Week 9–10)
```
🔲 Leaderboard (pack + UBC-wide)
🔲 Streaks + streak protection logic
🔲 Achievements system + badge modals
🔲 Wall of shame border states (fraud/verified/streak)
🔲 Confetti / flame particle animations
🔲 Fraud flag + group vote flow
```

### Phase 4 — Community & Recaps (Week 11–13)
```
🔲 Community discovery tab
🔲 Vault (PDF upload, link save, Strava import)
🔲 Analytics charts (Recharts / Victory Native)
🔲 Monthly Wrapped generation (Remotion)
🔲 Shareable recap cards (Skia)
🔲 UBC leaderboard
```

### Phase 5 — Launch Prep (Week 14–16)
```
🔲 App Store + Google Play submission
🔲 Privacy policy, Terms of Service
🔲 Onboarding flow (3-screen, skip-able)
🔲 Admin dashboard (Next.js)
🔲 Abuse reporting + moderation queue
🔲 Beta TestFlight rollout → UBC seed groups
```

---

## 9. AI CODING RULES

### Prompt Engineering Rules for AI Assistants
These rules MUST be included in every AI session context when building FRAUD.

```markdown
## FRAUD APP — AI CODING RULES (paste at start of every session)

### Project Context
- App: FRAUD — gym challenge accountability app
- Stack: React Native + Expo + TypeScript + Supabase
- Design tokens in: /tokens.ts — ALWAYS import, never hardcode colors/fonts/spacing
- State: Zustand store in /store/, server state via React Query hooks in /hooks/

### Code Style Rules
1. TypeScript strict mode — no `any`, no implicit returns, no non-null assertion without comment
2. All components: functional, named export, explicit return type
3. Styles: StyleSheet.create() for static, inline only for dynamic values
4. All async ops: async/await with try/catch, never .then().catch()
5. Error states and loading states are REQUIRED on every data-fetching component
6. No business logic in components — extract to hooks or utils
7. All Supabase queries: typed with generated Database types from `supabase gen types`

### Security Rules (NEVER violate)
1. NEVER access camera gallery — expo-camera only, mediaTypes: ['Videos'] or none
2. NEVER trust client-side geofence result alone — server MUST re-validate in Edge Function
3. NEVER store camera_session_token in AsyncStorage — memory only
4. NEVER log GPS coordinates to console in production build
5. NEVER expose Supabase service_role key in mobile bundle
6. ALWAYS verify JWT in every Edge Function before processing
7. ALWAYS use signed URLs for proof photo access (never public bucket)

### Component Rules
1. Every screen has: loading skeleton, empty state, error state
2. Animations via Reanimated 3 — never Animated API
3. Use token values: COLORS.brand.red, SPACING.md — never '#FF4D4D', never 16
4. All pressables: haptic feedback via expo-haptics (Impactful.LIGHT for taps, MEDIUM for actions)
5. Image loading: expo-image with blurhash placeholder
6. Lists: FlashList from @shopify/flash-list — never FlatList for performance

### File Structure Rules
1. One component per file
2. Co-locate hook with component if only used once
3. Shared hooks in /hooks/use[Name].ts
4. Shared utils in /utils/[domain].ts (e.g., geofence.ts, watermark.ts)
5. Supabase client: singleton in /lib/supabase.ts

### Database / API Rules
1. All DB operations through typed Supabase client, never raw fetch
2. Mutations: optimistic update → server sync → rollback on error
3. Realtime: always unsubscribe in cleanup function
4. Pagination: cursor-based (created_at + id), never offset

### AI Output Quality Gates
Before accepting any AI-generated code, verify:
- [ ] No hardcoded colors, spacing, or font sizes
- [ ] TypeScript compiles with zero errors
- [ ] Loading + error states present
- [ ] No business logic in render
- [ ] Security rules respected
- [ ] Haptic feedback on interactive elements
- [ ] Accessibility: accessibilityLabel on all Pressables
```

---

## 10. PRE-CODING CHECKLIST

Run through this before opening any AI coding tool:

### Environment Setup
- [ ] Supabase project created, URL + anon key in `.env`
- [ ] Supabase schema migrated (all tables above)
- [ ] `supabase gen types typescript --local > types/database.ts` run
- [ ] Expo project initialized with TypeScript template
- [ ] EAS project linked, eas.json configured (dev/preview/production profiles)
- [ ] ESLint + Prettier configured and passing
- [ ] Git repo initialized, main branch protected

### Design Tokens
- [ ] `tokens.ts` created with all color/typography/spacing values
- [ ] Google Fonts or self-hosted: BebasNeue, Syne, DM Sans, JetBrains Mono
- [ ] Base component primitives built (Text, View wrappers)

### AI Session Setup
- [ ] Copy AI Coding Rules (Section 9) into context
- [ ] Paste relevant schema tables for the feature being built
- [ ] Paste design tokens file
- [ ] State ONE specific feature per session ("build the geofence entry Edge Function")
- [ ] Request TypeScript types before implementation
- [ ] Request tests alongside implementation for core logic

### Per-Feature Questions to Answer Before Prompting AI
1. What screen/component is this? What data does it need?
2. Which Supabase table(s) does it read/write?
3. What are the error states? (empty, network fail, validation fail)
4. What animation/haptic should fire on interaction?
5. What push notification triggers from this action?
6. Is there a security concern? (re-read Section 2)

---

*FRAUD Technical Spec v1.0 — Keep this document as the single source of truth. Update with every architectural decision.*
