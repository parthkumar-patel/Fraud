#!/usr/bin/env bash

set -euo pipefail

METRO_HOST="${METRO_HOST:-127.0.0.1}"
METRO_PORT="${METRO_PORT:-8081}"
OUTPUT_DIR="${OUTPUT_DIR:-/tmp/fraud-ios-smoke}"
WAIT_SECONDS="${WAIT_SECONDS:-3}"
LAUNCH_WAIT_SECONDS="${LAUNCH_WAIT_SECONDS:-4}"

if [ "$#" -eq 0 ]; then
  ROUTES=("intro" "permissions-primer" "welcome-checklist")
else
  ROUTES=("$@")
fi

mkdir -p "$OUTPUT_DIR"

METRO_URL="http://${METRO_HOST}:${METRO_PORT}"

if ! curl -sfI "$METRO_URL" >/dev/null; then
  echo "Metro is not responding at ${METRO_URL}."
  echo "Start it first with 'npm run ios' or 'npx expo start --localhost'."
  exit 1
fi

if ! xcrun simctl list devices | grep -q "(Booted)"; then
  echo "No booted iOS simulator found."
  echo "Open Simulator first, then rerun this script."
  exit 1
fi

echo "Restarting FRAUD cleanly on the booted simulator"
xcrun simctl terminate booted com.fraudapp.fraud >/dev/null 2>&1 || true
xcrun simctl launch booted com.fraudapp.fraud >/dev/null
sleep "$LAUNCH_WAIT_SECONDS"

echo "Capturing routes into ${OUTPUT_DIR}"

capture_route() {
  local route="$1"
  local normalized
  local target
  local filename

  if [ -z "$route" ] || [ "$route" = "/" ]; then
    normalized=""
    target="fraud://"
    filename="root"
  else
    normalized="${route#/}"
    target="fraud://${normalized}"
    filename="$(printf '%s' "$normalized" | tr '/:' '__')"
  fi

  echo "Opening ${target}"
  xcrun simctl openurl booted "$target"
  sleep "$WAIT_SECONDS"

  local output_path="${OUTPUT_DIR}/${filename}.png"
  xcrun simctl io booted screenshot "$output_path" >/dev/null
  echo "Saved ${output_path}"
}

capture_current() {
  local filename="$1"
  local output_path="${OUTPUT_DIR}/${filename}.png"
  xcrun simctl io booted screenshot "$output_path" >/dev/null
  echo "Saved ${output_path}"
}

just_launched=1

for route in "${ROUTES[@]}"; do
  if [ "$just_launched" -eq 1 ] && [ "$route" = "intro" ]; then
    echo "Capturing the freshly launched intro screen"
    capture_current "intro"
    just_launched=0
    continue
  fi

  capture_route "$route"
  just_launched=0
done

cat <<EOF

Done.

This flow assumes the FRAUD simulator build is already installed.
If launch fails, rebuild or reinstall the simulator app first.
EOF
