# FRAUD — 16-Week Sprint Plan v2
> Source: `files/FRAUD_DevPlan_v2.html`
> 6 Phases · Derived from actual Figma/Stitch screens

---

## Timeline Overview

| Phase | Sprint | Weeks | Focus | Ship Gate |
|-------|--------|-------|-------|-----------|
| 0 | S0 | 1–2 | Foundation: repo, DB, auth, tokens | Auth working, DB migrated |
| 1 | S1 | 3–5 | Core Proof Loop (critical path) | Live camera + verified proof in DB |
| 2 | S2A | 6–7 | Challenges + Group Hub (Chat + Feed) | End-to-end pack flow working |
| 2 | S2B | 8 | Group Hub — Vault + Rules + Stats tabs | All 5 Hub tabs functional |
| 3 | S3A | 9–10 | Gamification: streaks, achievements, Sunday Reckoning | Reckoning fires on test Sunday |
| 3 | S3B | 11 | XP Economy: scores, levels, tiers, leaderboard divisions | Leaderboard with real scores |
| 4 | S4 | 12–13 | Profile + Penalty system (all 5 paths) + Wrapped | All penalty paths resolved |
| 5 | S5 | 14–15 | Polish: animations, haptics, onboarding | TestFlight-ready build |
| 6 | S6 | 16 | Launch: App Store, seeding, UBC ambassadors | Live on App Store |

---

## Sprint S0 — Foundation (Weeks 1–2)

**Goal:** Zero-to-running. Supabase project live, schema migrated, auth working, design tokens in code, EAS builds passing.

### Backend / Database
- P1 Create Supabase project, enable RLS globally
- P1 Run full schema migration (all v2 tables)
- P1 Run `supabase gen types typescript --local` → commit to `/src/types/database.ts`
- P1 Seed achievements table (11 named achievements)
- P1 Seed `leaderboard_divisions` (UBC Performance League Div 1)
- P2 Set up Upstash Redis project for rate limiting

### Mobile Project Setup
- P1 Expo init with TypeScript + Expo Router template
- P1 Install all packages: supabase-js, zustand, tanstack-query, expo-camera, expo-location, expo-notifications, reanimated 3, moti, mapbox, flash-list, expo-haptics, expo-image
- P1 Create `/src/tokens.ts` (all COLORS, SPACING, RADIUS, ANIMATION)
- P1 Build base component primitives (Text, View wrappers, Pressable with haptic)
- P1 Set up 5-tab navigation (Home | Challenges | Hub | Ranks | Me)
- P1 Auth flow: email + Google OAuth + Apple Sign-In
- P2 ESLint + Prettier + TypeScript strict mode config
- P2 EAS project linked, eas.json (dev/preview/production profiles)
- P2 GitHub Actions CI: lint + type-check + EAS build on PR

**Sprint gate:** `expo start` → Auth screen → sign in → 5-tab home skeleton on device

---

## Sprint S1 — Core Proof Loop (Weeks 3–5)

**Goal:** Enter geofence → camera opens → record 5s video → GPS watermark burned → server validates → Wall of Shame avatar turns green.

### Geofence System
- P1 expo-location background tracking (special permissions)
- P1 Client-side turf.js `booleanPointInPolygon()` on location update
- P1 Mapbox Geofencing SDK: onEntry, onDwell, onExit events
- P1 Edge Function: `geofence-entry` — validate coords, create session, return token
- P1 Banner/GeofenceEntry component: slides down on entry

### Live Camera (Screen S16)
- P1 Full-screen expo-camera, `mediaTypes: []` (gallery DISABLED)
- P1 5-second video recording (`CameraView recordAsync`)
- P1 GPS watermark overlay (expo-gl canvas overlay)
- P1 "LIVE OR IT DIDN'T HAPPEN" text overlay
- P1 FLAG_SECURE + `expo-screen-capture preventScreenCapture()`
- P1 Timer display (elapsed session time)
- P1 Gold shutter button (80px, gold border, white inner)

### Proof Submission + Validation
- P1 Edge Function: `submit-proof` — all 7 validations
- P1 Server GPS re-validation ± 15m buffer
- P1 EXIF metadata embed + server verification
- P1 Rate limiting via Upstash Redis
- P1 `proof_submissions` row created, status = 'verified'

### Home Dashboard (Screen S4)
- P1 Progress ring (280px, gold/red)
- P1 Wall of Glory & Shame (horizontal scroll, 3 avatar states)
- P1 Daily proof feed (basic version)
- P1 Persistent proof CTA bar (pulses every 3s)

**Sprint gate:** Full proof loop working end-to-end on device

---

## Sprint S2A — Challenges + Hub Chat/Feed (Weeks 6–7)

### Challenge Creation
- P1 Step 1: name, duration, sessions, stake
- P1 Step 2: Mapbox geofence polygon draw + offline map download
- P1 Step 3: tax presets, strict mode, invite link
- P1 Confetti on launch
- P1 Invite link deep link handling
- P1 Challenge listing screen

### Group Hub — Chat Tab
- P1 Real-time chat (Supabase Realtime channel `chat:{challengeId}`)
- P1 Message types: text, system, proof_share, roast
- P1 Emoji reactions
- P1 "FRAUD declared" system message (red)
- P1 Pinned rule at top

### Group Hub — Feed Tab
- P1 Real-time proof feed
- P1 VERIFIED / FRAUD / INCOMPLETE card states
- P1 Flag as Fraud button

**Sprint gate:** End-to-end pack flow: create → invite → join → chat → proof in feed

---

## Sprint S2B — Group Hub Remaining Tabs (Week 8)

- P1 Stats Tab: pack aggregate stats + individual table
- P1 Vault Tab: upload PDF/link, Strava import
- P1 Rules Tab: FRAUD Protocol, Strict Mode toggle, Reckoning Queue button

**Sprint gate:** All 5 Hub tabs functional

---

## Sprint S3A — Gamification (Weeks 9–10)

- P1 Streak tracking (streak-checker Inngest job)
- P1 Streak milestones (7d, 14d) + XP awards
- P1 Achievements system (11 badges, unlock modal, confetti)
- P1 Wall of Shame avatar border states (gold streak / green verified / red fraud)
- P1 Confetti + flame particle animations (Lottie)
- P1 Fraud flag + group vote flow (48hr deadline)
- P1 Sunday Reckoning: Inngest job + warning at 18:00 + fire at 20:00
- P1 `sunday_reckoning_queue` population during the week

**Sprint gate:** Reckoning fires correctly on test Sunday

---

## Sprint S3B — XP Economy + Leaderboard (Week 11)

- P1 `award-xp` Edge Function (atomic score + level + tier + title)
- P1 `user_xp_log` immutable ledger
- P1 Leaderboard screen: MY PACK / UBC-WIDE toggle
- P1 Division system (Div 1/2/3) with promotion/relegation
- P1 Real-time rank badge on Ranks tab
- P1 `leaderboard-refresh` Inngest job (every 30 min)

**Sprint gate:** Leaderboard showing real scores with divisions

---

## Sprint S4 — Profile + Penalties + Wrapped (Weeks 12–13)

- P1 Profile screen: stats, tier badge, achievements grid, combat log
- P1 Penalty screen: all 5 resolution paths
  - Ice cream vote → group approval
  - Reel posted → URL submit + reel-verifier job
  - Dispute → 48hr vote
  - Public shame → admin broadcast
  - Buyback → Stripe $15 → instant clear
- P1 Monthly Wrapped (Screen S15): Remotion video render via Inngest
- P1 Share card (Skia PNG generation)

**Sprint gate:** All penalty paths resolve correctly

---

## Sprint S5 — Polish (Weeks 14–15)

- P1 Full animation pass (all Lottie files integrated)
- P1 Haptics audit (every Pressable verified)
- P1 Skeleton loaders on all list screens
- P1 Onboarding flow (3-screen, skip-able)
- P1 Empty states + error states on every screen
- P2 Accessibility audit (accessibilityLabel on all Pressables)
- P2 Performance profiling (FlashList, image caching)

**Sprint gate:** TestFlight-ready build passing all quality gates

---

## Sprint S6 — Launch (Week 16)

- P1 App Store submission (iOS)
- P1 Google Play submission (Android)
- P1 Admin dashboard (Next.js on Vercel)
- P1 Abuse reporting + moderation queue
- P1 UBC seed group seeding (invite first 50 users)
- P1 UBC ambassador onboarding
- P2 Beta TestFlight → seed groups feedback

**Sprint gate:** Live on App Store + Play Store
