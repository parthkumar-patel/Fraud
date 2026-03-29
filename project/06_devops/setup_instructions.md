# FRAUD — Setup Instructions for Parth
> Complete these steps BEFORE asking any AI agent to write code.
> An agent cannot proceed without these environment prerequisites.

---

## PHASE 0 — One-Time Setup (Do This First)

### Step 1 — Install Prerequisites on Your Mac ✅ DONE

```bash
# Node.js — already installed (v24.2.0)
# EAS CLI — installed (eas-cli/18.4.0)
# Supabase CLI — available via npx supabase (v2.83.0)

# Verify
node --version        # v24.2.0 ✅
eas --version         # eas-cli/18.4.0 ✅
npx supabase --version # 2.83.0 ✅
```

---

### Step 2 — Create Supabase Project ✅ DONE

1. Project URL: `https://gfwttwklvwbrymutcmxy.supabase.co`
2. Anon Key: stored in `.env.local` ✅
3. **TODO:** Get Service Role Key from Supabase Dashboard → Settings → API → `service_role` key
   → Add to `.env.local` under `SUPABASE_SERVICE_ROLE_KEY`
4. **TODO:** Set database password in your password manager

5. Enable the following in Supabase Dashboard:
   - Auth → Email provider: enabled
   - Auth → Google provider: enabled (need Google OAuth client ID — see Step 6)
   - Auth → Apple provider: enabled (need Apple developer setup — see Step 7)
   - Storage → Create bucket: `proof-media` → set to **PRIVATE**
   - Realtime → Enable for: `pack_messages`, `proof_submissions`, `geofence_sessions`, `penalties`, `user_xp_log`

---

### Step 3 — Run Database Migrations ✅ DONE (via MCP)

All 15 tables created directly on the live Supabase project via MCP:
- `users`, `challenges`, `challenge_members`
- `proof_submissions`, `geofence_sessions`
- `penalties`, `override_votes`
- `pack_messages`, `pack_vault`
- `user_xp_log`, `ranks`, `wrapped_stats`
- `push_notification_log`, `api_rate_limit_log`

RLS enabled on all tables with full policies. ✅
Realtime enabled for `pack_messages`, `proof_submissions`, `geofence_sessions`, `penalties`, `user_xp_log`. ✅
`proof-media` storage bucket created (private, 50MB limit, video/image only). ✅
TypeScript types generated → `src/types/database.ts` ✅

Future schema changes: apply via Supabase MCP `apply_migration` tool or:
```bash
# After: npx supabase login (with sbp_ PAT from account.supabase.com/tokens)
npx supabase link --project-ref gfwttwklvwbrymutcmxy
npx supabase db pull  # sync local with remote
npx supabase gen types typescript --linked > src/types/database.ts
```

---

### Step 4 — Create Upstash Redis (for rate limiting) ✅ DONE

- URL: `https://keen-toucan-82889.upstash.io` — stored in `.env.local` ✅
- Token: stored in `.env.local` ✅

---

### Step 5 — Set Up Mapbox ✅ DONE

- Public Token: stored in `.env.local` as `EXPO_PUBLIC_MAPBOX_TOKEN` ✅
- Secret Token: stored in `.env.local` as `MAPBOX_SECRET_TOKEN` ✅
- **TODO when Expo project is created:** Add secret token to `~/.netrc` for iOS/Android native install:
  ```
  machine api.mapbox.com
  login mapbox
  password sk.eyJ1Ijoid2hvYW1pLTEyMDIi...
  ```

---

### Step 6 — Google OAuth Setup

1. Go to [console.cloud.google.com](https://console.cloud.google.com)
2. Create a new project: `fraud-app`
3. Configure **OAuth consent screen** (Google Auth Platform):
   - User type: External (or Internal if your org-only app)
   - Add app domain + privacy policy + terms links
   - Add only required scopes: `openid`, `email`, `profile`
4. Credentials → OAuth 2.0 Client IDs (OIDC / Google Identity Services):
   - Type: iOS → Bundle ID: `com.fraudapp.fraud` (or your bundle ID)
   - Type: Android → Package: `com.fraudapp.fraud` + your SHA-1 fingerprint
   - Type: Web → Authorized JavaScript origins: your Supabase project URL
5. Copy the **Google iOS Client ID** and **Google Android Client ID** (and Web client ID if requested by your auth flow)
6. Add to Supabase Auth → Google provider (uses Google OpenID Connect under the hood)
7. Security hardening (recommended):
   - Keep production and development OAuth clients separate
   - Restrict iOS bundle ID and Android package/SHA exactly
   - Do not request extra scopes unless strictly needed
   - Rotate OAuth client secrets if exposure is suspected

---

### Step 7 — Apple Sign-In Setup

1. Go to [developer.apple.com](https://developer.apple.com)
2. Certificates, IDs & Profiles → Identifiers → your app ID
3. Enable: Sign In with Apple
4. Keys → Create new key → Sign In with Apple → download the .p8 file
5. Note: **Key ID**, **Team ID**
6. Add to Supabase Auth → Apple provider

---

### Step 8 — Expo EAS Setup

```bash
# In your project directory
eas login
eas build:configure

# FRAUD uses these EAS profiles:
# development            -> shared dev-client base profile
#                        -> standard physical iPhone dev-client build
# development-simulator  -> iOS Simulator dev-client build
# development-android    -> Android dev build as apk
# preview                -> shared internal preview base profile
# preview-simulator      -> iOS Simulator preview build
# preview-android        -> Android preview build as apk
# production             -> production store build
```

1. Go to [expo.dev](https://expo.dev) → Create a new project
2. Note your **Expo Project ID** (slug)
3. iOS: Set bundle ID `com.fraudapp.fraud` (or your choice)
4. Android: Set package `com.fraudapp.fraud`

Build commands used in this repo:

```bash
eas build --platform ios --profile development
eas build --platform ios --profile development-simulator
eas build --platform android --profile development-android
eas build --platform ios --profile preview-simulator
eas build --platform android --profile preview-android
```

Important package-manager note:

- This repo uses `npm`
- Keep `package-lock.json`
- Remove `yarn.lock` if it appears
- If `npm install` fails on the current RNMapbox peer conflict, use:

```bash
npm install --legacy-peer-deps
```

iOS dev-client reminder:

- `npm run ios:device` is the default physical iPhone dev-client command in this repo
- it runs Expo in `--dev-client --lan` mode
- use `eas build --platform ios --profile development` for the real device build
- Adding `expo-dev-client` to dependencies does not install the app by itself
- if LAN is blocked, use `npm run ios:tunnel` as a fallback

Recommended QA loop on physical iPhone:

```bash
eas build --platform ios --profile development
npm run ios:device
```

Device checklist:

- iPhone and Mac on the same Wi-Fi
- open the installed `FRAUD` dev client, not Expo Go
- enable Local Network permission for the app if prompted
- disable VPN if Metro discovery fails on LAN

---

### Step 9 — Inngest Setup

1. Go to [inngest.com](https://inngest.com) → Sign up
2. Create app: `fraud-app`
3. Note **INNGEST_SIGNING_KEY** and **INNGEST_EVENT_KEY**
4. Configure jobs in Supabase Edge Functions (see `src/supabase/functions/inngest/`)

---

### Step 10 — Cloudflare Images (for proof video CDN)

1. Go to [cloudflare.com](https://cloudflare.com) → Images → Get Started
2. Note your **Cloudflare Account ID** and **Images API Token**

---

### Step 11 — Create Environment Files

**Never commit these files to git.**

```bash
# Mobile app — at project root
cat > .env.local << 'EOF'
EXPO_PUBLIC_SUPABASE_URL=https://[your-project-ref].supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=[your-anon-key]
EXPO_PUBLIC_MAPBOX_TOKEN=pk.eyJ1I...[your-public-token]

# Edge functions only — NOT in mobile bundle
SUPABASE_SERVICE_ROLE_KEY=[your-service-role-key]
UPSTASH_REDIS_REST_URL=[your-upstash-url]
UPSTASH_REDIS_REST_TOKEN=[your-upstash-token]
INNGEST_SIGNING_KEY=[your-inngest-signing-key]
INNGEST_EVENT_KEY=[your-inngest-event-key]
CLOUDFLARE_ACCOUNT_ID=[your-cf-account-id]
CLOUDFLARE_IMAGES_TOKEN=[your-cf-images-token]
STRIPE_SECRET_KEY=sk_test_[your-stripe-key]
MAPBOX_SECRET_TOKEN=sk.eyJ1I...[your-secret-token]
EOF

# Verify .env.local is in .gitignore
grep ".env.local" .gitignore || echo ".env.local" >> .gitignore
```

---

### Step 12 — Set Supabase Edge Function Secrets

**Requires a Supabase Personal Access Token** (NOT the service_role JWT).
Get yours at: [account.supabase.com/tokens](https://account.supabase.com/tokens) → Generate new token.

```bash
# 1. Login with your sbp_ PAT
npx supabase login   # opens browser, or:
# SUPABASE_ACCESS_TOKEN=sbp_xxxx npx supabase ...

# 2. Run the helper script (reads values from .env.local automatically)
bash scripts/set-secrets.sh

# Or set individually:
npx supabase secrets set UPSTASH_REDIS_REST_URL=[your-url]
npx supabase secrets set UPSTASH_REDIS_REST_TOKEN=[your-token]
npx supabase secrets set INNGEST_SIGNING_KEY=[your-key]
npx supabase secrets set CLOUDFLARE_ACCOUNT_ID=[your-id]
npx supabase secrets set CLOUDFLARE_IMAGES_TOKEN=[your-token]
npx supabase secrets set STRIPE_SECRET_KEY=sk_test_[your-key]
```

---

### Step 13 — GitHub Repository Setup

```bash
# If not already set up:
git init
git branch -M main
git remote add origin https://github.com/[your-org]/fraud-app.git

# Branch protection (do in GitHub UI):
# Settings → Branches → Add rule for "main":
# - Require pull request before merging
# - Require status checks: lint, type-check, build
# - No direct pushes to main

# Add secrets to GitHub Actions (Settings → Secrets):
# EXPO_TOKEN — from expo.dev → access tokens
# SUPABASE_ACCESS_TOKEN — from supabase.com → account settings
# SUPABASE_PROJECT_REF — your project ref
```

---

### Step 14 — Stripe Setup (for Penalty Buyback)

1. Go to [stripe.com](https://stripe.com) → Create Account
2. Note **Stripe Publishable Key** (frontend) and **Stripe Secret Key** (backend)
3. Create a product: "Penalty Buyback" — $15 CAD
4. Note the **Price ID**
5. Add secret key to Supabase Edge Function secrets (Step 12)

---

## PHASE 1 — Before Each Coding Session

Run these checks before starting any AI coding session:

```bash
# 1. Regenerate types after schema changes
supabase gen types typescript --linked > src/types/database.ts

# 2. Start local Supabase (for development)
supabase start

# 3. Quality checks
pnpm run type-check   # zero TypeScript errors
pnpm run lint         # zero lint warnings
```

---

## Environment Variables Reference Card

Print this and keep it handy. These go in `.env.local` (mobile) and Supabase secrets (Edge Functions).

| Variable | Where | Never In |
|----------|-------|---------|
| `EXPO_PUBLIC_SUPABASE_URL` | Mobile .env (safe) | — |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Mobile .env (safe, RLS protects) | — |
| `EXPO_PUBLIC_MAPBOX_TOKEN` | Mobile .env (safe) | — |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase secrets ONLY | Mobile bundle, git |
| `UPSTASH_REDIS_REST_URL` | Supabase secrets | Mobile bundle, git |
| `UPSTASH_REDIS_REST_TOKEN` | Supabase secrets | Mobile bundle, git |
| `INNGEST_SIGNING_KEY` | Supabase secrets | Mobile bundle, git |
| `STRIPE_SECRET_KEY` | Supabase secrets | Mobile bundle, git |
| `MAPBOX_SECRET_TOKEN` | iOS/Android native build only | Git |
| `CLOUDFLARE_IMAGES_TOKEN` | Supabase secrets | Mobile bundle, git |

---

## ✅ Readiness Checklist

Before telling an AI agent to start coding, confirm:

- [x] Node.js installed (v24.2.0)
- [x] EAS CLI installed (eas-cli/18.4.0)
- [x] Supabase CLI available (npx supabase v2.83.0)
- [x] Supabase project created — `gfwttwklvwbrymutcmxy`
- [x] Supabase URL + anon key (JWT) in `.env.local`
- [x] Supabase service_role key in `.env.local`
- [x] `.env.local` in `.gitignore`
- [x] Mapbox public + secret tokens in `.env.local`
- [x] Upstash Redis URL + token in `.env.local`
- [x] `src/lib/supabase.ts` client created
- [x] Full database schema applied (15 tables, RLS, Realtime, triggers)
- [x] `proof-media` storage bucket created (private)
- [x] TypeScript types generated → `src/types/database.ts`
- [x] Expo project scaffolded (package.json, app.json, tsconfig, babel, metro)
- [x] Expo Router app structure created (`app/`, `(auth)/`, `(tabs)/`)
- [x] Design tokens → `src/constants/tokens.ts`
- [x] All npm dependencies installed (931 packages, 0 vulnerabilities)
- [x] Supabase PAT obtained → stored in `.env.local` as `SUPABASE_ACCESS_TOKEN`
- [x] Supabase CLI linked to project `gfwttwklvwbrymutcmxy`
- [x] Edge Function secrets set (Upstash Redis, Mapbox secret, Service Role Key)
- [x] Local migration file created → `supabase/migrations/20260324000001_initial_schema.sql`
- [x] Migration history synced (local = remote)
- [x] EAS project linked — ID: `a681dfbf-7dd5-4c83-a0ef-96fdd35cc502` → `app.json` updated
- [x] Inngest signing key + event key → `.env.local` + Supabase Edge Function secrets
- [x] Cloudflare Images account ID + token → `.env.local` + Supabase Edge Function secrets
- [x] All 9 Edge Function secrets live on Supabase ✅
- [ ] **TODO (YOU):** Add Mapbox `~/.netrc` entry for iOS/Android native SDK install (see Step 5)
- [ ] **TODO (YOU):** Google OAuth client IDs — see Step 6 (can do later)
- [ ] **TODO (YOU):** Apple Sign-In key — see Step 7 (can do later)
- [ ] **TODO (YOU):** Stripe account → add keys to `.env.local` — see Step 14 (can do later)
- [ ] **TODO (YOU):** GitHub repo main branch protection + Actions secrets — see Step 13 (can do later)
- [x] ESLint v8 + Prettier configured — `npm run lint` passes clean ✅
