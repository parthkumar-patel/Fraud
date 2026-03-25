# FRAUD — Tech Stack
> Source: `specs/Fraud techspec/FRAUD_TechSpec.md`

---

## Mobile (Primary)

| Layer | Choice | Why |
|-------|--------|-----|
| Framework | **React Native + Expo SDK 52** | One codebase iOS + Android. Expo handles camera, location, notifications natively. |
| Language | **TypeScript (strict)** | Type safety prevents runtime bugs. AI generates better typed code. |
| Navigation | **Expo Router (file-based)** | App-dir style routing, deep links, tab + stack hybrid. |
| State | **Zustand + TanStack Query v5** | Zustand for local UI state. React Query for server state, caching, background refetch. |
| Camera | **expo-camera** | Live-only capture. Gallery picker permanently disabled. |
| Location | **Mapbox Geofencing SDK v11.20.0+** + **expo-location** + **turf.js** | Mapbox as primary geofence layer. turf.js as client-side fallback. |
| Notifications | **expo-notifications** | Push via FCM (Android) + APNs (iOS). |
| Animations | **Reanimated 3 + Moti** | 60fps native-thread. Particle effects, pulsing HUD, confetti. |
| Maps | **Mapbox GL v11.20.0+** | Custom polygon drawing, offline tiles, dark theme. |
| Real-time | **Supabase Realtime (websockets)** | Live pack heatmap, chat, proof feed. |
| Storage (media) | **Supabase Storage** | S3-compatible. Proof videos, vault PDFs, recap assets. |
| Lists | **@shopify/flash-list** | High-perf scrollable lists. Never FlatList. |
| Images | **expo-image** | Blurhash placeholder, progressive loading. Never RN Image. |
| Video | **expo-video** | Playback of proof video clips. |
| Haptics | **expo-haptics** | Feedback on every Pressable. |

---

## Backend

| Layer | Choice | Why |
|-------|--------|-----|
| Primary DB | **Supabase (PostgreSQL)** | Full Postgres + RLS + Auth + Realtime + Storage. $25/mo scales to ~50K users. |
| Auth | **Supabase Auth** | Email/password, Google OAuth, Apple Sign-In. JWT-based. |
| Edge Functions | **Supabase Edge Functions (Deno)** | Serverless: geofence validation, recap generation, penalty logic. |
| Background Jobs | **Inngest** | Sunday Reckoning, weekly recaps, streak checker, monthly Wrapped. Free tier. |
| Media CDN | **Cloudflare Images** | Auto-compress proof videos. $5/mo for 100K images. Watermark overlay. |
| Rate Limiting | **Upstash Redis** | Sliding window rate limits for proof submissions. |
| Video Recaps | **Remotion (self-hosted on Fly.io)** | Programmatic React video for Monthly Wrapped. ~$5/mo. |

---

## Web (Admin + Marketing)

| Layer | Choice |
|-------|--------|
| Framework | Next.js 15 (App Router) |
| Hosting | Vercel (hobby → $20/mo pro) |
| Admin UI | Supabase Studio + custom Next.js dashboard |

---

## Monthly Cost Projections

| Phase | Users | Monthly Cost |
|-------|-------|-------------|
| Seed (UBC launch) | 0–500 | ~$10 |
| Growth | 500–5K | ~$35 |
| Scale | 5K–50K | ~$100–300 |
| Series A | 50K+ | Migrate to dedicated Postgres on Railway/RDS |

### Seed Phase Breakdown
```
Supabase Free Tier         $0/mo
Cloudflare Images          $5/mo
Inngest Free Tier          $0/mo
Fly.io (Remotion)          $5/mo
Vercel Hobby               $0/mo
Expo EAS Build             $0/mo (free tier)
─────────────────────────────────
TOTAL:                    ~$10/mo
```

---

## Inngest Background Jobs (all required)

| Job | Schedule | What it does |
|-----|----------|--------------|
| `sunday-reckoning` | Sun 20:00 local | Mark frauds, create penalties, push alerts |
| `reckoning-warning` | Sun 18:00 local | Warn at-risk members: 2hr countdown |
| `streak-checker` | Daily 00:01 | Update streaks, milestone XP |
| `leaderboard-refresh` | Every 30 min | Recalc division ranks, global_rank |
| `monthly-wrapped-gen` | 1st of month 06:00 | Trigger Remotion video render |
| `weekly-recap` | Mon 08:00 | Progress push to all active members |
| `fraud-score-compute` | Event-driven | On proof/fraud events |
| `dispute-vote-closer` | Event-driven | Tally votes when vote_deadline passes |
| `reel-verifier` | Event-driven | Check TikTok/IG API for submitted reel URL |

---

## System Architecture Diagram

```
[React Native + Expo]
        │
        ├── expo-location ──────► Client-side geofence check (Mapbox SDK)
        ├── expo-camera ─────────► Live camera only (gallery blocked)
        ├── expo-notifications ──► FCM / APNs tokens
        └── Supabase JS Client
                │
                ├── Auth (JWT) ──────────────────────► Supabase Auth
                ├── Realtime WS ─────────────────────► Supabase Realtime (5 channels)
                ├── REST Queries ────────────────────► Supabase PostgREST
                └── Edge Function Calls ─────────────► Supabase Edge Functions
                                                              │
                                          ┌───────────────────┼───────────────────┐
                                          │                   │                   │
                                   [PostgreSQL]     [Supabase Storage]    [Upstash Redis]
                                   (RLS enabled)    (private buckets)     (rate limiting)
                                          │
                                   [Inngest Jobs]
                                   ├── sunday-reckoning (Sun 20:00)
                                   ├── streak-checker (daily 00:01)
                                   ├── leaderboard-refresh (every 30 min)
                                   └── monthly-wrapped-trigger (1st of month)
                                          │
                                   [Fly.io — Remotion]
                                   └── video recap renderer
                                          │
                                   [Cloudflare Images]
                                   └── proof media CDN + transform
```
