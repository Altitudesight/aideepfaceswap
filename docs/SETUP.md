# DeepFaceSwap — Local Setup

## Stack

- Vite 5 + React 18 + TypeScript + Tailwind + shadcn/ui
- Supabase (Auth, Postgres, Edge Functions) — project id in `supabase/config.toml`: `tbrozuzccyedxmmgaeyx`
- PayPal JS SDK (client) + `paypal-webhook` Edge Function
- Face swap via third-party `api.deepswapper.com` (proxied by `faceswap` function)

There is **no** `.env` in the repo. The app throws on boot if Supabase env vars are missing (`src/integrations/supabase/client.ts`).

## Prerequisites

- Node.js 20+ (or Bun — `bun.lockb` is present)
- Supabase CLI (for functions / linking)
- Access to a Supabase project (or recreate schema)
- Deepswapper API token
- PayPal sandbox app (Client ID)

## 1. Clone & install

```bash
cd /Users/joaocosta/Downloads/DeepFaceSwap
npm install
# or: bun install
```

## 2. Frontend env

Create `.env.local`:

```bash
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key
```

Never put `service_role` or deepswapper tokens in Vite env — they are bundled into the client.

## 3. Database (minimum tables)

Expected tables/views used by the app:

| Object | Purpose |
|--------|---------|
| `profiles` | User profile |
| `pricing_plans` | Plans + credit packs (`tier`: starter / professional / enterprise) |
| `user_subscriptions` | Credits + period + status |
| `credit_usage_history` | Debit/credit audit log |
| `admin_roles` | Admin allowlist |
| `paypal_settings` | Sandbox/live client IDs |
| `site_settings` | GA4 / custom head scripts |
| `auth_users_view` | Admin email lookup (view over auth.users) |

Seed at least:

1. One row in `pricing_plans` with `is_active = true`
2. One row in `paypal_settings` with sandbox client id
3. Your user in `admin_roles` after first signup

**Enable RLS** before pointing a public anon key at the DB (see `docs/HARDENING.md`).

## 4. Edge Functions

```bash
supabase link --project-ref YOUR_REF
supabase secrets set DEEPSWAPPER_TOKEN="..."
# optional until webhook is fixed:
supabase secrets set PAYPAL_WEBHOOK_ID="..." PAYPAL_WEBHOOK_SECRET="..."

supabase functions deploy faceswap
supabase functions deploy paypal-webhook
```

Today `faceswap/index.ts` still embeds a token in source — replace with `Deno.env.get("DEEPSWAPPER_TOKEN")` before any real use.

## 5. Run

```bash
npm run dev
```

Open the Vite URL (usually `http://localhost:5173`).

Scripts:

| Command | Action |
|---------|--------|
| `npm run dev` | Dev server |
| `npm run build` | Production build (`prebuild` injects scripts) |
| `npm run preview` | Preview build |
| `npm run lint` | ESLint |

## 6. Smoke test checklist

- [ ] Sign up / sign in on `/auth`
- [ ] Upload two images on home tool (needs login + credits)
- [ ] `/dashboard` shows credits / history
- [ ] `/checkout` loads PayPal (sandbox)
- [ ] `/admin` only works for `admin_roles` users

## Payments ownership (company site purchase)

See **[docs/PAYMENTS.md](./PAYMENTS.md)** before enabling live PayPal.

**You cannot confirm from source code alone that your company receives funds.**
Money goes to whoever owns the PayPal Client ID stored in `paypal_settings`.
After buying a turnkey site, verify that Live Client ID in *your* PayPal developer dashboard.

