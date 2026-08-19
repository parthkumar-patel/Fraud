#!/usr/bin/env bash

set -euo pipefail

BUNDLE_ID="${BUNDLE_ID:-com.fraudapp.fraud}"
METRO_HOST="${METRO_HOST:-127.0.0.1}"
METRO_PORT="${METRO_PORT:-8081}"
OUTPUT_DIR="${OUTPUT_DIR:-/tmp/fraud-ios-onboarding-smoke}"
SIGNED_OUT_WAIT="${SIGNED_OUT_WAIT:-5}"
SIGNED_IN_WAIT="${SIGNED_IN_WAIT:-6}"
RESUME_WAIT="${RESUME_WAIT:-6}"
RESUME_STEP="${RESUME_STEP:-permissions-primer}"
SIMULATE_RESUME="${SIMULATE_RESUME:-0}"

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
APP_DATA=""
STORAGE_DIR=""
TMP_DIR=""
BACKUP_STORAGE_DIR=""
HAS_ORIGINAL_STORAGE=0
SUMMARY_FILE=""

require_command() {
  if ! command -v "$1" >/dev/null 2>&1; then
    echo "Missing required command: $1"
    exit 1
  fi
}

ensure_prerequisites() {
  require_command curl
  require_command node
  require_command xcrun

  local metro_url="http://${METRO_HOST}:${METRO_PORT}/status"
  if ! curl -sf "$metro_url" >/dev/null; then
    echo "Metro is not responding at ${metro_url}."
    echo "Start it first with 'npm run ios' or 'npx expo start --localhost'."
    exit 1
  fi

  if ! xcrun simctl list devices booted | grep -q "(Booted)"; then
    echo "No booted iOS simulator found."
    echo "Open Simulator first, then rerun this script."
    exit 1
  fi

  APP_DATA="$(xcrun simctl get_app_container booted "${BUNDLE_ID}" data 2>/dev/null || true)"
  if [ -z "$APP_DATA" ] || [ ! -d "$APP_DATA" ]; then
    echo "Could not locate app data container for ${BUNDLE_ID}."
    echo "Install and launch the FRAUD simulator build first."
    exit 1
  fi

  STORAGE_DIR="${APP_DATA}/Library/Application Support/${BUNDLE_ID}/RCTAsyncLocalStorage_V1"
}

setup_workspace() {
  mkdir -p "$OUTPUT_DIR"
  TMP_DIR="$(mktemp -d /tmp/fraud-ios-onboarding.XXXXXX)"
  BACKUP_STORAGE_DIR="${TMP_DIR}/original-storage"
  SUMMARY_FILE="${OUTPUT_DIR}/summary.txt"

  if [ -d "$STORAGE_DIR" ]; then
    cp -R "$STORAGE_DIR" "$BACKUP_STORAGE_DIR"
    HAS_ORIGINAL_STORAGE=1
  fi
}

cleanup() {
  local exit_code=$?

  if [ -n "$STORAGE_DIR" ]; then
    xcrun simctl terminate booted "${BUNDLE_ID}" >/dev/null 2>&1 || true
    rm -rf "$STORAGE_DIR"
    if [ "$HAS_ORIGINAL_STORAGE" -eq 1 ] && [ -d "$BACKUP_STORAGE_DIR" ]; then
      cp -R "$BACKUP_STORAGE_DIR" "$STORAGE_DIR"
      xcrun simctl launch booted "${BUNDLE_ID}" >/dev/null 2>&1 || true
    else
      mkdir -p "$STORAGE_DIR"
      printf '{}' > "${STORAGE_DIR}/manifest.json"
    fi
  fi

  if [ -n "$TMP_DIR" ] && [ -d "$TMP_DIR" ]; then
    rm -rf "$TMP_DIR"
  fi

  exit "$exit_code"
}

terminate_app() {
  xcrun simctl terminate booted "${BUNDLE_ID}" >/dev/null 2>&1 || true
}

launch_and_capture() {
  local name="$1"
  local wait_seconds="$2"

  terminate_app
  xcrun simctl launch booted "${BUNDLE_ID}" >/dev/null
  sleep "$wait_seconds"
  xcrun simctl io booted screenshot "${OUTPUT_DIR}/${name}.png" >/dev/null
  echo "Saved ${OUTPUT_DIR}/${name}.png"
}

write_empty_storage() {
  rm -rf "$STORAGE_DIR"
  mkdir -p "$STORAGE_DIR"
  printf '{}' > "${STORAGE_DIR}/manifest.json"
}

restore_original_storage() {
  rm -rf "$STORAGE_DIR"
  if [ "$HAS_ORIGINAL_STORAGE" -eq 1 ] && [ -d "$BACKUP_STORAGE_DIR" ]; then
    cp -R "$BACKUP_STORAGE_DIR" "$STORAGE_DIR"
  else
    mkdir -p "$STORAGE_DIR"
    printf '{}' > "${STORAGE_DIR}/manifest.json"
  fi
}

extract_session_json() {
  local storage_path="$1"

  node - "$storage_path" <<'NODE'
const fs = require('fs');
const path = require('path');

const storageDir = process.argv[2];
const manifestPath = path.join(storageDir, 'manifest.json');
const candidates = [];

function pushCandidate(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return;
  candidates.push(raw);
}

if (fs.existsSync(manifestPath)) {
  try {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    for (const value of Object.values(manifest)) {
      pushCandidate(value);
    }
  } catch {}
}

if (fs.existsSync(storageDir)) {
  for (const entry of fs.readdirSync(storageDir)) {
    if (entry === 'manifest.json') continue;
    const fullPath = path.join(storageDir, entry);
    try {
      if (!fs.statSync(fullPath).isFile()) continue;
      pushCandidate(fs.readFileSync(fullPath, 'utf8'));
    } catch {}
  }
}

for (const candidate of candidates) {
  try {
    const parsed = JSON.parse(candidate);
    if (parsed && typeof parsed === 'object' && parsed.access_token && parsed.user?.id) {
      process.stdout.write(JSON.stringify(parsed));
      process.exit(0);
    }
  } catch {}
}

process.exit(1);
NODE
}

write_resume_progress() {
  local user_id="$1"
  local step="$2"

  node - "$STORAGE_DIR" "$user_id" "$step" <<'NODE'
const fs = require('fs');
const path = require('path');

const storageDir = process.argv[2];
const userId = process.argv[3];
const step = process.argv[4];
const manifestPath = path.join(storageDir, 'manifest.json');

let manifest = {};
if (fs.existsSync(manifestPath)) {
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  } catch {}
}

manifest[`fraud:onboarding:1:${userId}`] = JSON.stringify({
  step,
  updatedAt: new Date().toISOString(),
  version: 1,
});

fs.writeFileSync(manifestPath, JSON.stringify(manifest));
NODE
}

query_remote_onboarding() {
  local session_json="$1"

  (
    cd "$ROOT_DIR"
    set -a
    source .env.local >/dev/null 2>&1
    set +a

    node --input-type=module - "$session_json" <<'NODE'
import { createClient } from '@supabase/supabase-js';

const session = JSON.parse(process.argv[2]);
const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL,
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
  {
    global: {
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  },
);

const { data, error } = await supabase
  .from('users')
  .select('id, onboarding_completed_at, onboarding_version')
  .eq('id', session.user.id)
  .maybeSingle();

process.stdout.write(
  JSON.stringify(
    {
      userId: session.user.id,
      email: session.user.email,
      onboardingCompletedAt: data?.onboarding_completed_at ?? null,
      onboardingVersion: data?.onboarding_version ?? null,
      errorCode: error?.code ?? null,
      errorMessage: error?.message ?? null,
      hasColumns: !error,
    },
    null,
    2,
  ),
);
NODE
  )
}

mark_resume_required_and_restore() {
  local session_json="$1"
  local step="$2"
  local action="$3"
  local state_file="$4"

  (
    cd "$ROOT_DIR"
    set -a
    source .env.local >/dev/null 2>&1
    set +a

    node --input-type=module - "$session_json" "$step" "$action" "$state_file" <<'NODE'
import fs from 'fs';
import { createClient } from '@supabase/supabase-js';

const session = JSON.parse(process.argv[2]);
const step = process.argv[3];
const action = process.argv[4];
const stateFile = process.argv[5];
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SERVICE_ROLE_KEY;

if (!serviceRoleKey) {
  throw new Error('Missing SUPABASE_SERVICE_ROLE_KEY or SERVICE_ROLE_KEY in .env.local');
}

const supabase = createClient(process.env.EXPO_PUBLIC_SUPABASE_URL, serviceRoleKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});

if (action === 'prepare') {
  const { data, error } = await supabase
    .from('users')
    .select('onboarding_completed_at, onboarding_version')
    .eq('id', session.user.id)
    .single();

  if (error) throw error;

  fs.writeFileSync(
    stateFile,
    JSON.stringify(
      {
        onboarding_completed_at: data.onboarding_completed_at,
        onboarding_version: data.onboarding_version,
      },
      null,
      2,
    ),
  );

  const { error: updateError } = await supabase
    .from('users')
    .update({
      onboarding_completed_at: null,
      onboarding_version: null,
    })
    .eq('id', session.user.id);

  if (updateError) throw updateError;

  process.stdout.write(`Prepared resume scenario for ${session.user.email} at ${step}\n`);
  process.exit(0);
}

if (action === 'restore') {
  if (!fs.existsSync(stateFile)) {
    process.stdout.write('No remote onboarding state file found. Skipping restore.\n');
    process.exit(0);
  }

  const previous = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
  const { error: restoreError } = await supabase
    .from('users')
    .update({
      onboarding_completed_at: previous.onboarding_completed_at,
      onboarding_version: previous.onboarding_version,
    })
    .eq('id', session.user.id);

  if (restoreError) throw restoreError;

  process.stdout.write(`Restored onboarding state for ${session.user.email}\n`);
  process.exit(0);
}

throw new Error(`Unknown action: ${action}`);
NODE
  )
}

append_summary() {
  printf '%s\n' "$1" >> "$SUMMARY_FILE"
}

ensure_prerequisites
setup_workspace
trap cleanup EXIT

printf '' > "$SUMMARY_FILE"

append_summary "FRAUD onboarding smoke"
append_summary "Output: ${OUTPUT_DIR}"
append_summary ""

echo "Scenario 1: signed-out cold launch"
write_empty_storage
launch_and_capture "signed-out-cold-launch" "$SIGNED_OUT_WAIT"
append_summary "[ok] signed_out_cold_launch -> signed-out-cold-launch.png"

SESSION_JSON=""
if SESSION_JSON="$(extract_session_json "$BACKUP_STORAGE_DIR" 2>/dev/null)"; then
  EMAIL="$(printf '%s' "$SESSION_JSON" | node -e "const data=JSON.parse(require('fs').readFileSync(0,'utf8')); process.stdout.write(data.user?.email ?? 'unknown');")"
  USER_ID="$(printf '%s' "$SESSION_JSON" | node -e "const data=JSON.parse(require('fs').readFileSync(0,'utf8')); process.stdout.write(data.user?.id ?? '');")"

  echo "Scenario 2: signed-in returning cold launch"
  restore_original_storage
  launch_and_capture "signed-in-cold-launch" "$SIGNED_IN_WAIT"
  append_summary "[ok] signed_in_cold_launch (${EMAIL}) -> signed-in-cold-launch.png"

  REMOTE_ONBOARDING_JSON="$(query_remote_onboarding "$SESSION_JSON")"
  REMOTE_SCHEMA_OK="$(printf '%s' "$REMOTE_ONBOARDING_JSON" | node -e "const data=JSON.parse(require('fs').readFileSync(0,'utf8')); process.stdout.write(data.hasColumns ? '1' : '0');")"

  if [ "$REMOTE_SCHEMA_OK" = "1" ]; then
    append_summary "[ok] remote_schema -> onboarding columns available"

    if [ "$SIMULATE_RESUME" = "1" ]; then
      echo "Scenario 3: resumable onboarding"
      REMOTE_STATE_FILE="${TMP_DIR}/remote-onboarding-state.json"
      mark_resume_required_and_restore "$SESSION_JSON" "$RESUME_STEP" prepare "$REMOTE_STATE_FILE"
      write_resume_progress "$USER_ID" "$RESUME_STEP"
      launch_and_capture "resume-${RESUME_STEP}" "$RESUME_WAIT"
      append_summary "[ok] onboarding_resume (${RESUME_STEP}) -> resume-${RESUME_STEP}.png"
      mark_resume_required_and_restore "$SESSION_JSON" "$RESUME_STEP" restore "$REMOTE_STATE_FILE"
      restore_original_storage
    else
      append_summary "[skip] onboarding_resume -> set SIMULATE_RESUME=1 to temporarily mark the signed-in user incomplete and verify resume flow"
    fi
  else
    ERROR_CODE="$(printf '%s' "$REMOTE_ONBOARDING_JSON" | node -e "const data=JSON.parse(require('fs').readFileSync(0,'utf8')); process.stdout.write(data.errorCode ?? 'unknown');")"
    ERROR_MESSAGE="$(printf '%s' "$REMOTE_ONBOARDING_JSON" | node -e "const data=JSON.parse(require('fs').readFileSync(0,'utf8')); process.stdout.write(data.errorMessage ?? 'unknown');")"
    append_summary "[skip] remote_schema -> ${ERROR_CODE}: ${ERROR_MESSAGE}"
    append_summary "[skip] onboarding_resume -> apply supabase/migrations/20260405000100_s5_onboarding_boot.sql before testing resumable onboarding"
  fi
else
  append_summary "[skip] signed_in_cold_launch -> current simulator storage does not contain a persisted session"
  append_summary "[skip] onboarding_resume -> sign in once on the simulator, then rerun"
fi

cat <<EOF

Done.

$(cat "$SUMMARY_FILE")

The simulator's original local storage was restored before exit.
EOF
