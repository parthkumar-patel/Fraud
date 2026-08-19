# FRAUD Repo Rules For Codex

This file is the Codex-facing source of truth for how to work in this repository.

## Start Here

- Treat the current codebase, SQL migration, and generated Supabase types as the primary truth for implementation details.
- Treat `project/` docs, `.cursor/rules/`, `extra_docs_stored_for_ref/`, and Stitch HTML screens as product and design intent. They are useful, but several of them describe a larger app than what is actually implemented.
- If docs and code disagree, do not silently force the code toward the docs. Call out the mismatch and make the smallest correct change for the current repo state.

## Current Repo Reality

- This is an Expo Router mobile app (SDK 54) with auth, onboarding, a home dashboard, guest mode, pack create/join, hub (chat/stats/vault/rules/feed), ranks, penalties, a workout timer, and photo capture.
- Primary test target is the **native FRAUD development client** on iPhone 17 Pro Simulator. See `.cursor/rules/05_dev_client_testing.mdc` and `project/06_devops/codex_ios_testing.md`.
- The main implemented routes are:
  - `app/(auth)` for splash and auth flows
  - `app/(onboarding)` for intro and permissions onboarding
  - `app/(tabs)` for home, challenges, hub, ranks, me, plus hidden `verify-email` and `security`
  - `app/(modals)` for `auth-required`, `workout-timer`, and `proof-camera`
- Challenges, hub, ranks, and me are real wired surfaces, not empty placeholders. Several still have honesty gaps (session counters, live-video copy vs photo timer).
- Product direction: pack accountability on Hevy/Strava, **not** a workout logger. **No live video proof.** Geofence + imported workout is the later anti-cheat path. Polish existing screens before Strava OAuth / Record tab.
- Guest mode is a real product path. Do not break `isGuest`, `pendingAuthActionPath`, or `useAuthGate`.
- Test users `test@ubc.ca` and `test2@ubc.ca` have intentional shortcuts:
  - auth presets in email auth screens
  - 1-minute timer threshold instead of 45 minutes
  - test geofence bypass in `useGeofence`
- If auth fails with `Network request failed` against hosted Supabase, check that the project is **not paused** before debugging client code.

## Source Of Truth Order

Use this order when making decisions:

1. `supabase/migrations/20260324000001_initial_schema.sql`
2. `src/types/database.ts`
3. actual route/component/store/hook structure in `app/` and `src/`
4. `package.json`, `app.json`, `eas.json`, `.eslintrc.js`, `tsconfig.json`
5. `project/` docs
6. `.cursor/rules/`
7. `extra_docs_stored_for_ref/` and `stitch_midnight_aurora_rec_north_rivals_prd/`

## Package And Tooling Rules

- Use `npm` commands for repo checks. The active lockfile is `package-lock.json`.
- Do not introduce `pnpm` or `yarn` workflow changes unless explicitly requested.
- `yarn.lock` exists, but treat it as secondary until the repo is intentionally standardized.
- The meaningful checks today are:
  - `npm run type-check`
  - `npm run lint`
  - `npm run format:check`
- Current status:
  - `npm run type-check` passes
  - `npm run lint` passes
  - `npm run format:check` fails on docs and a few backend files
- Avoid repo-wide formatting churn unless the task is specifically about formatting.

## Frontend Rules

- Use tokens from `src/constants/tokens.ts`. Do not use the outdated `src/tokens.ts` path mentioned in older docs.
- `COLORS.ui` is part of the real token surface and is used across the app. Do not remove it just because older design docs omit it.
- Follow the current app structure instead of the aspirational folder structure in the docs. Do not create `atoms/`, `molecules/`, `organisms/`, `utils/watermark.ts`, or `src/lib/mapbox.ts` unless the task truly requires that refactor.
- Prefer `expo-image` for new image work, but be aware that some current screens still use `react-native` `Image`.
- Keep auth-guarded flows routing through `useAuthGate` and the `auth-required` modal.
- Preserve the existing onboarding/auth routing behavior in `useAuthGuard`.
- Keep the home dashboard working even when challenge, hub, and ranks features are incomplete.

## State And Data Rules

- Zustand is used for client state:
  - `authStore` for session, guest mode, onboarding, and deferred auth actions
  - `proofStore` for in-memory proof session state plus persisted workout logs
- TanStack Query is used for server-backed reads in hooks under `src/hooks`.
- Do not move `cameraSessionToken` or related proof session tokens into persistent storage.
- `proofStore` intentionally persists only workout history, not active proof session credentials.

## Backend And Schema Rules

- When touching Supabase code, check column names against `src/types/database.ts` before editing.
- The real current tables are the ones in the migration and generated types:
  - `users`
  - `challenges`
  - `challenge_members`
  - `proof_submissions`
  - `geofence_sessions`
  - `penalties`
  - `override_votes`
  - `pack_messages`
  - `pack_vault`
  - `user_xp_log`
  - `ranks`
  - `wrapped_stats`
  - `push_notification_log`
  - `api_rate_limit_log`
- Later migrations added vault, progression, reckoning, and onboarding columns. Check `src/types/database.ts` before assuming a table is missing. Do not assume extra tables from broader docs (for example `leaderboard_divisions`) unless they appear in generated types.
- Do not assume columns from the docs exist if they are absent from the generated types.

## Edge Function Safety Rules

- Before changing any Edge Function, compare it against both the SQL migration and `src/types/database.ts`.
- The current Edge Functions are not fully schema-aligned. In particular, avoid repeating these mistakes:
  - querying `challenge_members.status` even though that column does not exist
  - inserting `gps_lat_entry`, `gps_lng_entry`, or `accuracy_m_entry` into `geofence_sessions`
  - inserting `session_id`, `session_duration_minutes`, `media_path`, or `submitted_at` into `proof_submissions`
- The helper env naming is also inconsistent:
  - local docs and `.env.local` refer to `SUPABASE_SERVICE_ROLE_KEY`
  - Edge helpers currently read `SERVICE_ROLE_KEY`
- Do not assume Edge Function env names are correct just because the docs say so. Verify against the code you are editing.
- Keep proof media private and signed. Do not switch proof media access to public URLs.

## Security Rules

- Never commit secrets or tokens.
- Do not move any value from `.env.local` into tracked files.
- Keep screen-capture blocking on the proof camera flow.
- Keep proof session tokens memory-only.
- Keep server-side geofence validation as a requirement for any real proof submission flow.

## Docs And Reference Asset Rules

- Do not edit original source/reference files under:
  - `extra_docs_stored_for_ref/`
  - `stitch_midnight_aurora_rec_north_rivals_prd/`
- Use those files to understand product direction and UI intent, but do not claim a feature is implemented just because a Stitch screen or spec exists.
- The root `README.md` is just a short idea statement, not an implementation guide.
- `project/README.md` is the best index into the authored planning docs.

## Working Rules For Future Changes

- Prefer narrow, reality-based fixes over broad speculative refactors.
- If you touch schema-related code, either:
  - align the code to the existing schema, or
  - add a migration and regenerate `src/types/database.ts`
- If you touch a placeholder screen, preserve its role as a safe stub unless the task explicitly expands that feature.
- Keep changes consistent with Expo SDK 54, React 19, and the actual dependencies in `package.json`, not the older SDK 52/Reanimated 3 references in some docs.
- If a task depends on a not-yet-built feature from the docs, state that clearly and scaffold only what is necessary.

## Pre-Completion Checklist

- Run `npm run type-check` and `npm run lint` for the files you touched.
- Reload the iPhone 17 Pro Simulator (`r` in Metro) and screenshot meaningful UI changes. Prefer `./scripts/ios-route-smoke.sh` over driving a physical iPhone.
- Mention any doc-vs-code mismatch you had to resolve.
- Mention if backend work is blocked by the current schema/function drift.
