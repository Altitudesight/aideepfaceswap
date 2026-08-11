# Recovering Supabase access (site purchase)

The app backend is Supabase project:

- **Project ref:** `tbrozuzccyedxmmgaeyx`
- **URL (typical):** `https://tbrozuzccyedxmmgaeyx.supabase.co`

Without org/project access you cannot set PayPal secrets, deploy Edge Functions, change RLS, or rotate keys.

## Ask the seller / previous agency for

1. Transfer of the Supabase **organization** (or invite your email as **Owner**)
2. Or: export of DB + Auth users + Storage, then you create a **new** project under your billing

Minimum credentials if they will not transfer yet (temporary):

| Item | Where |
|------|--------|
| Dashboard login / invite | supabase.com |
| Project URL | Settings → API |
| `anon` key | Settings → API |
| `service_role` key | Settings → API (secret) |
| Ability to open **Edge Functions** + **Secrets** | Dashboard |
| Ability to open **SQL Editor** | Dashboard |

Also ask who pays the Supabase invoice — if it is still on their card, they can shut you down.

## What you can do with only PayPal (today)

1. Keep using **your** new PayPal Sandbox Client ID in the site Admin → PayPal (when you can log into `/admin`).
2. Do **not** go Live until Supabase secrets + `paypal-fulfill` are under your control.
3. Do not share PayPal **Secret** with the seller.

## After you get Owner access

1. Run `supabase/migrations/20260804_p0_credits_rls.sql` in SQL Editor.
2. Project Settings → Edge Functions → Secrets:

   - `PAYPAL_CLIENT_ID`
   - `PAYPAL_CLIENT_SECRET`
   - `PAYPAL_MODE=sandbox`
   - `DEEPSWAPPER_TOKEN` (new token in your deepswapper account)

3. Deploy functions: `faceswap`, `paypal-fulfill`, `paypal-webhook`.
4. Replace Admin PayPal Client IDs with yours; Sandbox ON until QA.
5. Rotate Supabase keys if the seller ever had `service_role`.

## If seller refuses

Create a **new** Supabase project on your company billing, migrate schema/users, point the frontend `VITE_SUPABASE_*` to the new project, redeploy hosting. That is more work but you own the stack.
