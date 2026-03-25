# FRAUD — Project Master Index
> Challenges with Friends · Gym-First · UBC Seed Launch
> Stack: React Native + Expo SDK 52 + TypeScript + Supabase + Mapbox

---

## What Is This Folder?

`/project` is the single source of truth for all planning, design, technical, DevOps, legal, and policy documentation for the FRAUD app. **Do not delete or edit source files in `/files`, `/files (1)/`, `/specs/`, or `/stitch_midnight_aurora_rec_north_rivals_prd/` — those are originals.**

---

## Folder Map

| Folder | Contents |
|--------|----------|
| `01_product/` | Requirements, feature list, navigation architecture, flow map reference |
| `02_design/` | Design system tokens, typography, component specs, screen index, Mapbox style |
| `03_technical/` | Full tech stack, database schema (v2), API/Edge Function spec, system architecture |
| `04_devplan/` | 16-week sprint plan (6 phases), priority breakdown, ship gates |
| `05_policies/` | Privacy Policy, Terms of Service, Cookie Policy, Data Retention Policy |
| `06_devops/` | **Setup instructions for you (before coding)**, CI/CD pipeline, Git workflow, deployment, EAS |
| `07_security/` | Security architecture, threat model, anti-cheat spec, RLS policies |

---

## Source Files (do not edit)

| Original File | What It Contains |
|--------------|-----------------|
| `files/FRAUD_Requirements_v2.html` | Full functional requirements from Figma screens |
| `files/FRAUD_DevPlan_v2.html` | 16-week sprint plan with P1/P2 tasks |
| `files/FRAUD_Database_API_v2.html` | Full Postgres schema v2 + Edge Function API spec |
| `files (1)/FRAUD_Component_Spec.html` | Component library spec |
| `files (1)/FRAUD_Mapbox_Spec.html` | Mapbox geofence + offline map spec |
| `files (1)/fraud.mdc` | Cursor agent rules v2 (consolidated into `.cursor/rules/`) |
| `specs/FRAUD_FigmaSpec.html` | Figma component + layout spec |
| `specs/Fraud techspec/FRAUD_TechSpec.md` | Technical master spec |
| `specs/Fraud techspec/FRAUD_TechSpec.html` | Same as above in HTML |
| `stitch_midnight_aurora_rec_north_rivals_prd/` | All 16 Stitch screen HTMLs + screenshots |
| `FRAUD App — All 16 Screens Flow Map.pdf` | Full flow map PDF |

---

## Cursor Rules Location

AI agent rules live in `.cursor/rules/`:

| Rule File | Scope |
|-----------|-------|
| `00_project.mdc` | Project identity, stack, navigation architecture |
| `01_code_style.mdc` | TypeScript, component, and API coding standards |
| `02_security.mdc` | Security, anti-cheat, RLS, key management |
| `03_devops.mdc` | Git workflow, CI/CD, deployment, branching |
| `04_policies.mdc` | Legal & policy compliance rules for agents |

---

## Quick Links for Agents

- Design tokens: `src/tokens.ts` (exact values in `02_design/design_tokens.md`)
- DB schema: `03_technical/database_schema.md`
- API spec: `03_technical/api_spec.md`
- Sprint plan: `04_devplan/sprint_plan.md`
- **Setup before coding**: `06_devops/setup_instructions.md`

---

*Last updated: March 2026 — keep in sync with every architectural decision.*
