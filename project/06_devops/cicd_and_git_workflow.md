# FRAUD — CI/CD and Git Workflow
> Best practices for the AI agent and Parth to follow

---

## Git Branching Strategy

```
main          ← production-ready code only (protected — no direct pushes)
  └── develop ← integration branch (CI runs here)
        └── feature/[ticket-or-description]  ← one branch per feature/fix
        └── fix/[description]
        └── chore/[description]
```

### Branch Naming Convention

```bash
feature/geofence-entry-edge-function
feature/proof-submission-camera-hud
feature/sunday-reckoning-job
fix/streak-counter-off-by-one
fix/proof-signed-url-expiry
chore/update-supabase-types
chore/add-eslint-rule
```

---

## Commit Message Convention (Conventional Commits)

```
<type>(<scope>): <short summary>

Types: feat | fix | chore | docs | refactor | test | perf | security

Examples:
feat(proof): add GPS watermark burn-in to video capture
feat(reckoning): implement sunday reckoning Inngest job
fix(geofence): correct 15m buffer validation in submit-proof
security(auth): revoke all sessions on password change
chore(types): regenerate supabase types after schema migration
test(xp): add unit tests for award-xp edge function
```

**Every commit must pass:**
```bash
pnpm run type-check   # zero TS errors
pnpm run lint         # zero lint warnings
pnpm run format:check # Prettier passing
```

---

## Pull Request Rules

1. **One feature per PR** — no multi-feature PRs
2. PR title follows commit convention: `feat(camera): implement 5-second video capture`
3. PR description must include:
   - What was built/fixed
   - Which screen(s) / DB tables affected
   - How to test manually
   - Any env vars added
4. PR cannot merge to `main` or `develop` until:
   - TypeScript check passes (CI)
   - Lint passes (CI)
   - EAS build succeeds (CI)
   - At least 1 review (for team setups)

---

## GitHub Actions CI Pipeline

Create at `.github/workflows/ci.yml`:

```yaml
name: CI

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main, develop]

jobs:
  quality:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: pnpm

      - name: Install dependencies
        run: pnpm install --frozen-lockfile

      - name: TypeScript check
        run: pnpm run type-check

      - name: Lint
        run: pnpm run lint

      - name: Format check
        run: pnpm run format:check

  eas-build-preview:
    runs-on: ubuntu-latest
    needs: quality
    if: github.ref == 'refs/heads/develop'
    steps:
      - uses: actions/checkout@v4
      - uses: expo/expo-github-action@v8
        with:
          eas-version: latest
          token: ${{ secrets.EXPO_TOKEN }}
      - run: pnpm install --frozen-lockfile
      - run: eas build --profile preview --platform all --non-interactive

  eas-build-production:
    runs-on: ubuntu-latest
    needs: quality
    if: github.ref == 'refs/heads/main'
    steps:
      - uses: actions/checkout@v4
      - uses: expo/expo-github-action@v8
        with:
          eas-version: latest
          token: ${{ secrets.EXPO_TOKEN }}
      - run: pnpm install --frozen-lockfile
      - run: eas build --profile production --platform all --non-interactive
```

---

## Deployment Strategy

### Mobile (React Native + Expo EAS)

| Profile | Branch | Trigger | Channel |
|---------|--------|---------|---------|
| `development` | any | Manual | Device (Expo Go / dev client) |
| `preview` | `develop` | Auto on push | TestFlight + Google Play Internal |
| `production` | `main` | Auto on push | App Store + Google Play |

```bash
# Development build (test on device)
eas build --profile development --platform ios

# Preview build (TestFlight)
eas build --profile preview --platform all

# Production build (App Store / Play Store)
eas build --profile production --platform all

# OTA update (no App Store review required for JS changes)
eas update --branch production --message "Fix streak counter bug"
```

### Backend (Supabase Edge Functions)

```bash
# Deploy a single function
supabase functions deploy geofence-entry

# Deploy all functions
supabase functions deploy

# View logs
supabase functions logs geofence-entry --tail
```

### Schema Migrations

```bash
# Create a new migration
supabase migration new add_vault_assets_table

# Apply locally
supabase db reset

# Apply to production (CAREFUL — irreversible)
supabase db push

# ALWAYS regenerate types after migration
supabase gen types typescript --linked > src/types/database.ts
git add src/types/database.ts
git commit -m "chore(types): regenerate after add_vault_assets_table migration"
```

---

## Feature Push Frequency

**Rule: Push working features frequently — do not batch multiple features in one PR.**

Recommended cadence:
- Push to `develop` every 1–2 days of work
- Open PR from `feature/*` → `develop` when feature is functional (not perfect)
- Merge to `main` when: full sprint gate passed + smoke tested on device

Rationale: Small PRs = easy review, easy rollback, less conflicts, faster CI.

---

## OTA Updates (Expo EAS Update)

For non-native JS-only changes, use OTA instead of full store build:

```bash
# Patch a bug without going through App Store review
eas update --branch production --message "Fix penalty UI display bug"

# Preview channel (TestFlight users)
eas update --branch preview --message "Add animated streak counter"
```

Use OTA for: bug fixes, copy changes, UI tweaks, animation improvements
**Do NOT use OTA for:** new native modules, permissions changes, deep link changes

---

## Secrets Management Rules

- **Never commit secrets** — pre-commit hook with `detect-secrets`
- Production secrets in Supabase Edge Function environment (not GitHub)
- GitHub secrets: only `EXPO_TOKEN`, `SUPABASE_ACCESS_TOKEN`, `SUPABASE_PROJECT_REF`
- Rotate secrets immediately if accidentally committed (use `git filter-repo`)

```bash
# Install detect-secrets pre-commit hook
pip install detect-secrets
detect-secrets scan > .secrets.baseline
# Add to .pre-commit-config.yaml
```

---

## Code Quality Gates (run before every commit)

```bash
pnpm run type-check          # zero TypeScript errors
pnpm run lint                # zero lint warnings (max-warnings 0)
pnpm run format:check        # Prettier formatting
pnpm run test                # unit tests (where present)
```

Automate with `husky` pre-commit hook:

```bash
pnpm add -D husky lint-staged
npx husky init
echo "pnpm run type-check && pnpm run lint && pnpm run format:check" > .husky/pre-commit
```
