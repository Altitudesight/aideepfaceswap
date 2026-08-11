#!/usr/bin/env bash
# DeepFaceSwap go-live helper — run after creating a NEW Supabase project.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

echo "== DeepFaceSwap setup =="

if [[ ! -f .env.local ]]; then
  echo "Missing .env.local"
  echo "Create it with:"
  echo "  VITE_SUPABASE_URL=https://xxxx.supabase.co"
  echo "  VITE_SUPABASE_ANON_KEY=eyJ..."
  exit 1
fi

# shellcheck disable=SC1091
set -a
source .env.local
set +a

if [[ -z "${VITE_SUPABASE_URL:-}" || -z "${VITE_SUPABASE_ANON_KEY:-}" ]]; then
  echo "VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY required in .env.local"
  exit 1
fi

REF="${SUPABASE_PROJECT_REF:-}"
if [[ -z "$REF" ]]; then
  # extract ref from https://REF.supabase.co
  REF="$(echo "$VITE_SUPABASE_URL" | sed -E 's|https://([^.]+)\.supabase\.co.*|\1|')"
fi

echo "Project ref: $REF"
echo "$REF" > /tmp/dfs_project_ref.txt
sed -i '' "s/project_id = \".*\"/project_id = \"$REF\"/" supabase/config.toml 2>/dev/null \
  || sed -i "s/project_id = \".*\"/project_id = \"$REF\"/" supabase/config.toml

echo ""
echo "1) Open SQL Editor and run:"
echo "   supabase/migrations/20260804_bootstrap_new_project.sql"
echo "   Press Enter when done."
read -r _

echo "2) supabase login (browser)..."
npx supabase login

echo "3) Linking project..."
npx supabase link --project-ref "$REF"

echo "4) Secrets (PayPal sandbox + deepswapper)"
echo "   Set interactively (values hidden):"
read -r -s -p "PAYPAL_CLIENT_ID: " PAYPAL_CLIENT_ID; echo
read -r -s -p "PAYPAL_CLIENT_SECRET: " PAYPAL_CLIENT_SECRET; echo
read -r -s -p "DEEPSWAPPER_TOKEN (or empty to skip): " DEEPSWAPPER_TOKEN; echo
PAYPAL_MODE="${PAYPAL_MODE:-sandbox}"
ALLOWED_ORIGIN="${ALLOWED_ORIGIN:-http://localhost:5173}"

ARGS=(npx supabase secrets set
  "PAYPAL_CLIENT_ID=$PAYPAL_CLIENT_ID"
  "PAYPAL_CLIENT_SECRET=$PAYPAL_CLIENT_SECRET"
  "PAYPAL_MODE=$PAYPAL_MODE"
  "ALLOWED_ORIGIN=$ALLOWED_ORIGIN"
)
if [[ -n "${DEEPSWAPPER_TOKEN}" ]]; then
  ARGS+=("DEEPSWAPPER_TOKEN=$DEEPSWAPPER_TOKEN")
fi
"${ARGS[@]}"

echo "5) Deploying Edge Functions..."
npx supabase functions deploy faceswap
npx supabase functions deploy paypal-fulfill
npx supabase functions deploy paypal-webhook

echo ""
echo "Done."
echo "Next:"
echo "  - Sign up on the app, then INSERT into admin_roles"
echo "  - Admin → PayPal: paste sandbox Client ID, Sandbox ON"
echo "  - npm run dev  (or redeploy hosting with same VITE_ vars)"
echo "  - Smoke test checkout + face swap"
