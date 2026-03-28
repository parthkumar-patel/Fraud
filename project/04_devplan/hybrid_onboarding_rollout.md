# Hybrid Onboarding Rollout (Implemented Baseline)

## Scope

This rollout tracks implementation of the hybrid guest-to-auth flow introduced in the app.

## Phase 1: Auth Route Architecture (Completed)

- Added explicit auth choice route.
- Split email sign-in and email sign-up into dedicated screens.
- Added auth error, forgot password, reset password, and email verification pending screens.
- Updated auth guard logic to support:
  - guest sessions
  - onboarding gating
  - post-auth return-to-intent routing.

Acceptance criteria:

- User can choose Google, email sign-in, email sign-up, or guest.
- User can recover password from sign-in flow.
- User is redirected to onboarding or intended action after authentication.

## Phase 2: Guest Preview + Auth Gate (Completed)

- Added guest mode state in auth store.
- Added auth-required modal intercept.
- Gated high-intent actions (proof camera CTA and locked tab actions) behind auth intercept.
- Added dashboard guest preview message and conversion CTA.

Acceptance criteria:

- Guest can browse dashboard and tabs preview.
- Protected actions trigger auth-required modal instead of failing silently.

## Phase 3: Verification Incentive (Completed Baseline)

- Added profile verification center route.
- Added security route with secure-setting UX placeholders.
- Added server function `award-xp` with:
  - `email_verified` reward support
  - idempotency for one-time email verification reward.

Acceptance criteria:

- User can resend verification and trigger reward claim refresh attempt.
- Duplicate reward grants are prevented by event deduping in `user_xp_log`.

## Phase 4: Intro Onboarding Sequence (Completed Baseline)

- Added onboarding stack:
  - intro cards
  - permissions primer
  - welcome checklist.
- Added skip and completion transitions into tabs.

Acceptance criteria:

- Authenticated users without completed onboarding are routed through intro flow.
- User can skip and still land in dashboard.

## Instrumentation Baseline (Completed)

- Added centralized analytics helper and event map.
- Added auth-related tracking for:
  - splash, choice view/selection
  - sign-in/sign-up success and failure
  - auth gate interactions
  - verification resend and reward claim.

## Known Follow-ups

- Replace console-based analytics transport with production ingestion.
- Connect profile surfaces to richer XP ledger and challenge economy views.
- Add dedicated guest home composition if product wants stronger preview differentiation.
