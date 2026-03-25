# FRAUD — Screen Flow Map Reference

The full 16-screen flow map is located at:
`/FRAUD App — All 16 Screens Flow Map.pdf`

## 16 Screens (Stitch Assets)

All screen HTMLs and PNGs are in: `stitch_midnight_aurora_rec_north_rivals_prd/`

| # | Stitch Folder | Screen Name | Expo Router Path |
|---|---------------|-------------|-----------------|
| S1 | `first_pack_setup/` | First Pack Setup (Onboarding Step 1) | `(auth)/first-pack.tsx` |
| S2 | `fraud_splash_unified/` | FRAUD Splash / Sign-Up | `(auth)/splash.tsx` |
| S3 | `sign_up/` | Sign-Up Auth | `(auth)/signup.tsx` |
| S4 | `fraud_dashboard/` | Home Dashboard | `(tabs)/index.tsx` |
| S5 | `create_step_1/` | Create Challenge Step 1 | `(tabs)/challenges/create/step1.tsx` |
| S6 | `create_step_2_map/` | Create Challenge Step 2 (Map) | `(tabs)/challenges/create/step2.tsx` |
| S7 | `create_step_3_launch/` | Create Challenge Step 3 (Launch) | `(tabs)/challenges/create/step3.tsx` |
| S8 | `challenges_hub/` | Challenges Hub (Your Packs) | `(tabs)/challenges/index.tsx` |
| S9 | `group_hub_chat/` | Group Hub: Chat Tab | `(tabs)/hub/[id]/chat.tsx` |
| S10 | `group_hub_vault/` | Group Hub: Vault Tab | `(tabs)/hub/[id]/vault.tsx` |
| S11 | `group_hub_protocol/` | Group Hub: Rules / Protocol Tab | `(tabs)/hub/[id]/rules.tsx` |
| S12 | `my_profile/` | My Profile | `(tabs)/me/index.tsx` |
| S13 | `ranks/` | Leaderboard / Ranks | `(tabs)/ranks/index.tsx` |
| S14 | `penalty_resolution/` | Penalty Resolution Modal | Modal overlay |
| S15 | `wrapped_2026/` | Monthly Wrapped 2026 | `(tabs)/me/wrapped.tsx` |
| S16 | `live_proof_camera/` | Live Proof Camera | Modal overlay (from Proof CTA bar) |

## Accessing Screen Code and Screenshots

```bash
# Example — view First Pack Setup
open stitch_midnight_aurora_rec_north_rivals_prd/first_pack_setup/code.html
open stitch_midnight_aurora_rec_north_rivals_prd/first_pack_setup/screen.png
```

## Design System File

The FRAUD design system spec is at:
`stitch_midnight_aurora_rec_north_rivals_prd/fraud_design_system/DESIGN.md`
