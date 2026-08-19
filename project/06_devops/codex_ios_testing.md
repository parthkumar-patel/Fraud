# Codex iOS Testing Flow

This repo already runs on Expo SDK 54 even though some older project docs still mention SDK 52. For Codex-driven iOS testing, trust the real app config:

- Expo scheme: `fraud`
- Primary simulator: **iPhone 17 Pro** with the FRAUD **development client** (`com.fraudapp.fraud`)
- Primary Metro command: reuse the running Metro process. `npm run ios` starts localhost Metro; `npm run ios:device` / `npm run ios:tunnel` are for the physical iPhone
- LAN Metro may bind to the Mac IP (for example `http://206.12.139.61:8081`). Simulator can also use `http://127.0.0.1:8081`
- Safe simulator routing tools: `xcrun simctl openurl`, `xcrun simctl io ... screenshot`
- Agent workflow source of truth: `.cursor/rules/05_dev_client_testing.mdc`

Expo Go is not the primary target. Mapbox and native modules need the FRAUD dev client.

## Why this flow exists

`npm run ios` starts Metro correctly, but in Codex the Expo CLI can fail at the last step when it tries to control Simulator through AppleScript. The workaround is safe:

1. Start or reuse Metro.
2. Relaunch the installed FRAUD app on the booted simulator with `simctl launch`.
3. Drive route-level smoke checks through the app's own `fraud://` scheme.
4. Capture screenshots for verification.

This avoids broad desktop automation and keeps testing scoped to the simulator.

## Prerequisites

- macOS with Xcode / Simulator installed
- a booted iOS simulator
- Metro responding on `http://127.0.0.1:8081`
- the FRAUD simulator build already installed

## Recommended command

```bash
./scripts/ios-route-smoke.sh
```

Default captured routes:

- `intro`
- `permissions-primer`
- `welcome-checklist`

The script captures `intro` immediately after the clean relaunch, then deep-links into the later onboarding routes. That proved more reliable than deep-linking `intro` directly.

Screenshots are written to:

```bash
/tmp/fraud-ios-smoke
```

## Custom route capture

You can target any route that is valid for the current auth state:

```bash
./scripts/ios-route-smoke.sh intro permissions-primer welcome-checklist
./scripts/ios-route-smoke.sh /
```

Optional overrides:

```bash
METRO_PORT=8082 OUTPUT_DIR=/tmp/fraud-custom-smoke ./scripts/ios-route-smoke.sh intro
LAUNCH_WAIT_SECONDS=6 WAIT_SECONDS=3 ./scripts/ios-route-smoke.sh
```

## Notes about auth state

`useAuthGuard` redirects aggressively based on session, guest mode, and onboarding state. That means some routes may bounce if the current simulator session is not allowed to see them yet.

The onboarding routes above are the safest initial smoke flow because they were validated directly against the current app on April 1, 2026.

## Onboarding boot smoke

For the real cold-launch matrix after the boot-state refactor, use:

```bash
./scripts/ios-onboarding-smoke.sh
```

This script is different from the route smoke helper:

- it snapshots the current simulator AsyncStorage
- it force-tests a signed-out cold launch
- it restores the original signed-in storage and captures the returning-user cold launch
- it restores the original storage again before exit so the simulator is not left in a different auth state

Default screenshots are written to:

```bash
/tmp/fraud-ios-onboarding-smoke
```

The output summary explains which scenarios passed and which were skipped.

### Resumable onboarding scenario

The resumable onboarding check depends on the new `users.onboarding_completed_at` and `users.onboarding_version` columns existing remotely.

If the migration has already been applied and you want the script to temporarily flip the current signed-in user back to "onboarding required" for a restore-safe smoke pass, run:

```bash
SIMULATE_RESUME=1 ./scripts/ios-onboarding-smoke.sh
```

Optional override:

```bash
SIMULATE_RESUME=1 RESUME_STEP=welcome-checklist ./scripts/ios-onboarding-smoke.sh
```

Important notes:

- the resume simulation requires `SUPABASE_SERVICE_ROLE_KEY` or `SERVICE_ROLE_KEY` in `.env.local`
- the script restores the user's previous onboarding columns after the capture
- if the migration has not landed yet, the script will skip resume verification and tell you why

## Physical iPhone (human milestone)

Parth tests on a physical iPhone with the same FRAUD development client, signed with a **free Apple ID**.

- First install: `npx expo run:ios --device`. If iOS shows Untrusted Developer, trust the profile in **Settings → General → VPN & Device Management**.
- Daily JS work: keep Metro running, then `npm run ios:device` (same Wi-Fi) or `npm run ios:tunnel` if LAN/VPN blocks Metro. Open the **FRAUD** app, not Expo Go.
- The free provisioning profile may stop launching the app after **~7 days**. Rebuild with `npx expo run:ios --device`. Set a weekly reminder.
- Human-only: Rec North GPS accuracy, live camera, Apple/Google OAuth sheets.
- If sign-in shows `Network request failed` against hosted Supabase, restore a **paused** project in the dashboard before treating it as an app bug.

Agents must not drive the physical iPhone. Use Simulator + screenshots instead.

## Safe command boundary

This testing flow intentionally limits itself to:

- `curl` for Metro health checks
- `xcrun simctl list devices`
- `xcrun simctl terminate booted com.fraudapp.fraud`
- `xcrun simctl launch booted com.fraudapp.fraud`
- `xcrun simctl openurl booted`
- `xcrun simctl io booted screenshot`

It does not reset simulators, edit user data outside the app runtime, or make large system changes.
