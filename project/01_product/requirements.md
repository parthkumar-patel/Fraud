# FRAUD — Functional Requirements v2
> Derived from actual Figma/Stitch screens · 16 screens · 7 modules · March 2026
> Source: `files/FRAUD_Requirements_v2.html`

---

## ⚠ Key Corrections from v1

- Bottom nav confirmed: **Home | Challenges | Hub | Ranks | Me** — NOT "Community"
- Group Hub has **5 sub-tabs**: Chat | Stats | Vault | Rules | Feed
- Full XP/Points economy discovered in designs — must be fully implemented
- Proof format: **5-second live video burst** (not photo)
- Min session: **45 minutes** (not 30)
- Geofence buffer: **15 metres**

---

## 1. Navigation Architecture

### Bottom Tab Bar (5 tabs — exact labels, do not change)

| Tab # | Label | Lucide Icon | Root Screen | Badge |
|-------|-------|-------------|-------------|-------|
| 1 | Home | home | Dashboard | Proof pending indicator |
| 2 | Challenges | zap | Your Packs | Active challenge count |
| 3 | Hub | users | Group Hub (last visited pack) | Unread message count |
| 4 | Ranks | trophy | Leaderboard | Rank change indicator (▲▼) |
| 5 | Me | user-circle | Profile | New achievement dot |

### Group Hub Sub-Tabs (5 tabs — confirmed from screens)

| Tab | Icon | Content | Realtime? |
|-----|------|---------|-----------|
| Chat | message-circle | Discord-lite chat, pinned rule, TikTok embeds | Yes — live |
| Stats | bar-chart-2 | Pack aggregate stats, individual breakdowns | No — cached |
| Vault | archive | PDFs, Strava links, TikTok saves, image assets | No |
| Rules | shield | FRAUD Protocol, editable rules, Strict Mode toggle | No |
| Feed | layout | Pack proof feed, verified/fraud cards | Yes — live |

---

## 2. Onboarding Module

### REQ-OB-01 P1 — Screen S1: First Pack Creation (Step 01/03)
- "Create your first pack in 30 seconds" with pre-filled template
- Step indicator shows 01/03 and 3/3 COMPLETE progress bar
- Template card: "Rec North 4×/Week – 60 min sessions" pre-filled
- Frequency counter: "4 Sessions" adjustable spinner
- Duration counter: "60 Mins" adjustable spinner
- Mini Mapbox map showing Rec North geofence in gold
- "USE TEMPLATE" primary gold CTA
- "CUSTOMIZE" secondary text button

### REQ-OB-02 P1 — Screen S2: Auth / Sign-up
- Large FRAUD logo, three auth options, join count social proof
- "FRAUD" hero logo centered with gold glow
- "Don't be the fraud." tagline
- Avatar illustration (animated 3D character)
- "CONTINUE WITH GOOGLE" button with Google icon
- "CONTINUE WITH APPLE" button with Apple icon
- "USE UBC EMAIL" button
- Social proof: "Join 4,209 people grinding today"
- "Already a member? Log In" link
- "Start Grinding" gold CTA at bottom
- "Auto-detects Rec North geofence" micro-text at bottom

---

## 3. Home Dashboard

### REQ-HM-01 P1 — Header + Progress Ring
- Dynamic week-themed header: "WEEK 4: THE TAX SEASON"
- Streak counter chip: "14 DAY STREAK 🔥" in gold
- 280px circular ring: gold fill for % complete, red for remainder
- Ring center: current sessions / total (e.g. "3/4 Sessions")
- Ring shows paired counters: "4 Sessions · 60 Mins"
- Ring sub-label: "0 Frauds" (green) or fraud count (red)

### REQ-HM-02 P1 — Live Pack Heat Map
- Section header: "LIVE PACK HEAT MAP" with "X Active Now" green count
- Mapbox map (dark style) with gold polygon geofence outline
- Green pulsing dots for each active member inside geofence
- Updates via Supabase Realtime `geofence_sessions` table

### REQ-HM-03 P1 — Wall of Glory & Shame
- Section header: "WALL OF GLORY & SHAME"
- 6+ avatar circles in horizontal scroll
- Verified member: green glowing border + flame emoji
- Fraud member: red border + "FRAUD" stamp overlay + 👻 emoji
- Streak member: gold border + 🔥 badge
- Tap avatar → opens that member's proof card

### REQ-HM-04 P1 — Daily Proof Feed
- Section header: "DAILY PROOF FEED"
- Each card: photo thumbnail + username + time + "VERIFIED" or "INCOMPLETE" badge
- Reaction emojis on each card (🔥 👻)
- Quote: "Heavy leg day. No excuses." under photo
- 3 card states: VERIFIED (green) / INCOMPLETE (gray) / FRAUD (red)

### REQ-HM-05 P1 — Persistent Proof CTA Bar
- Always-visible bar pinned above bottom nav
- Pulses every 3 seconds with scale + haptic
- Text: "LIVE OR IT DIDN'T HAPPEN"
- Becomes available only when inside geofence + 45 min elapsed
- Tapping opens live camera screen

---

## 4. Challenge Creation Flow (3 Steps)

### REQ-CH-01 P1 — Create Step 1: Basic Info
- Challenge name input
- Duration selector (weekly/monthly/sprint_7/sprint_30)
- Sessions per week spinner (1–7)
- Min session minutes spinner (default 45)
- Description (optional)

### REQ-CH-02 P1 — Create Step 2: Geofence Map
- Full-screen Mapbox dark map
- Draw polygon tool (tap points to create polygon)
- Search bar: "Search for a gym or location..."
- Pre-drawn polygon option for Rec North
- Shows geofence radius in meters
- Offline map download triggered on confirm
- Shows download progress bar

### REQ-CH-03 P1 — Create Step 3: Tax Presets + Invite
- 3 tax preset cards:
  1. "🍦 Buy ice cream for the pack" (most popular badge)
  2. "💪 50 squats on a public Reel"
  3. "✏️ Write your own rule"
- Strict Mode toggle (ON/OFF)
- Invite link generated: "fraud.app/join/xG9..."
- Share button (iOS share sheet / Android intent)
- "LAUNCH PACK" gold CTA
- Confetti animation on launch

---

## 5. Group Hub (5 Tabs)

### REQ-HUB-01 P1 — Chat Tab
- Real-time Discord-style chat
- Pinned message: current challenge rule at top
- Message types: text, system, proof_share, roast
- Emoji reactions on messages
- TikTok embed in messages
- "FRAUD declared" system message in red

### REQ-HUB-02 P2 — Stats Tab
- Pack aggregate: total sessions, fraud count, avg streak
- Individual breakdown table per member
- Bar/ring charts (Victory Native)

### REQ-HUB-03 P2 — Vault Tab
- Asset types: PDF, link, Strava import, image
- Upload button: "+ ADD ASSET"
- File list with type icon, title, uploader, date
- Tap to open / download

### REQ-HUB-04 P1 — Rules Tab (FRAUD Protocol)
- Challenge parameters displayed (sessions/week, min duration, geofence buffer)
- Strict Mode toggle (admin only)
- Sunday Reckoning time shown
- "VIEW RECKONING QUEUE" button showing at-risk members
- Resolution paths listed

### REQ-HUB-05 P1 — Feed Tab (Proof Feed)
- Real-time live proof feed
- Each card: proof video thumbnail + metadata
- VERIFIED / FRAUD status badge
- Flag as Fraud button (ghost icon)
- Reaction emojis

---

## 6. Leaderboard / Ranks

### REQ-RK-01 P1 — Leaderboard Screen
- Toggle: "MY PACK" / "UBC-WIDE"
- Division banner: "UBC PERFORMANCE LEAGUE — DIVISION 1"
- Rank entries: position + avatar + name + score + tier badge
- Gold #1 podium treatment with crown
- Current user row highlighted in gold
- Real-time rank updates every 30 minutes

### REQ-RK-02 P2 — Division System
- Divisions: Division 1 / Division 2 / Division 3
- Promotion/relegation at end of monthly cycle
- "EARN YOUR SPOT" CTA for new users

---

## 7. My Profile (Screen S12)

### REQ-ME-01 P1
- Header: avatar + display_name + nickname + "LVL [N]" + tier badge
- FRAUD Score displayed as "12.8k"
- 3 stat tiles: total sessions / total frauds / scoops paid
- Progress ring to next level
- Achievements grid (badge icons + names)
- Combat log (last 5 challenge results)
- Monthly Wrapped CTA card

### REQ-ME-02 P1 — Monthly Wrapped (Screen S15)
- "YOUR 2026 WRAPPED" header with gold particles background
- Key stats: sessions, streak max, frauds declared, XP earned
- Top moment highlight (highest-reacted proof card)
- Share card (Skia-generated PNG)
- Share to Instagram/TikTok button

---

## 8. Penalty Resolution (Screen S14)

### REQ-PEN-01 P1 — Penalty Flow
- Triggered on Sunday Reckoning miss
- 5 resolution paths:
  1. Ice cream paid → group vote required
  2. Reel posted → submit TikTok/IG URL → auto-verify job
  3. Dispute → 48hr group vote window
  4. Public shame → admin only, posts to community feed
  5. Buyback → $15 Stripe payment → instant clear

### REQ-PEN-02 P1 — Fraud Flag Flow
- Any member can flag a proof submission
- 2+ flags → auto-escalate to group vote
- Vote deadline: 48 hours
- Majority rules: if fraud confirmed → -300 score, penalties created

---

## 9. Live Camera / Proof Submission (Screen S14)

### REQ-CAM-01 P1
- Full-screen camera (expo-camera, mediaTypes: [])
- Gallery picker PERMANENTLY DISABLED
- 5-second video recording only
- GPS watermark burned in: "Rec North • 4:22 PM • Lat 49.2608, Long -123.2490"
- "LIVE OR IT DIDN'T HAPPEN" text overlay
- Screen capture blocked (FLAG_SECURE + expo-screen-capture)
- Timer: shows elapsed time in session
- Gold shutter button (80px circle, gold border, white inner)
- Auto/Flip buttons
- Only active when: inside geofence + session token valid + 45 min elapsed

---

## 10. XP Economy

### Tiers
| Tier | Color | Title |
|------|-------|-------|
| bronze | #CD7F32 | Rookie Fraudster |
| silver | #C0C0C0 | Pack Member |
| gold | #E6A817 | Grind Machine |
| platinum | #E5E4E2 | Elite Fraudster |
| elite | #002145 | FRAUD Legend |

### XP Events
| Event | Score Delta | XP Delta |
|-------|-------------|----------|
| session_verified | +150 | +200 |
| streak_7_days | +500 | +600 |
| streak_14_days | +1200 | +1500 |
| fraud_caught | -300 | -200 |
| challenge_won | +1000 | +1200 |
| penalty_paid_honest | +50 | +75 |

---

*Source: FRAUD_Requirements_v2.html — do not edit originals*
