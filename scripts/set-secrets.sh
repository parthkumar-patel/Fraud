#!/bin/bash
# Supabase Edge Function secrets management script
# PAT is sourced from .env.local — never hardcode it here

set -e

export SUPABASE_ACCESS_TOKEN=$(grep ^SUPABASE_ACCESS_TOKEN .env.local | cut -d= -f2)
PROJECT_REF="gfwttwklvwbrymutcmxy"

echo "Setting Edge Function secrets for project $PROJECT_REF..."

npx supabase secrets set \
  SUPABASE_SERVICE_ROLE_KEY="$(grep SUPABASE_SERVICE_ROLE_KEY .env.local | cut -d= -f2)" \
  UPSTASH_REDIS_REST_URL="$(grep UPSTASH_REDIS_REST_URL .env.local | cut -d= -f2)" \
  UPSTASH_REDIS_REST_TOKEN="$(grep UPSTASH_REDIS_REST_TOKEN .env.local | cut -d= -f2)" \
  MAPBOX_SECRET_TOKEN="$(grep MAPBOX_SECRET_TOKEN .env.local | cut -d= -f2)"

echo ""
echo "✅ Core secrets set. Fill in Inngest, Cloudflare, and Stripe when ready:"
echo ""
echo "npx supabase secrets set INNGEST_SIGNING_KEY=<your-key>"
echo "npx supabase secrets set INNGEST_EVENT_KEY=<your-key>"
echo "npx supabase secrets set CLOUDFLARE_ACCOUNT_ID=<your-id>"
echo "npx supabase secrets set CLOUDFLARE_IMAGES_TOKEN=<your-token>"
echo "npx supabase secrets set STRIPE_SECRET_KEY=sk_test_<your-key>"
