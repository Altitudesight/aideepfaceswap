# Deploy checklist (you have Supabase access)

Project ref in repo: `tbrozuzccyedxmmgaeyx`  
Dashboard: https://supabase.com/dashboard/project/tbrozuzccyedxmmgaeyx

Do these in order. Do **not** paste `service_role` or PayPal Secret into chat.

## 1. Confirm you are Owner/Admin

Dashboard → Project Settings → General / Team  
Your company email should be Owner or have secrets + SQL + functions access.

## 2. Run SQL migration

1. Open **SQL Editor** → New query  
2. Paste contents of `supabase/migrations/20260804_p0_credits_rls.sql`  
3. Run  
4. If a table is missing (`site_settings`, etc.), note the error and stop — we add create-table SQL next.

## 3. Edge Function secrets

**Project Settings → Edge Functions → Secrets** (or Settings → Secrets):

| Name | Value |
|------|--------|
| `PAYPAL_CLIENT_ID` | Your **sandbox** Client ID |
| `PAYPAL_CLIENT_SECRET` | Your **sandbox** Secret |
| `PAYPAL_MODE` | `sandbox` |
| `DEEPSWAPPER_TOKEN` | Token from deepswapper (your account) |
| `ALLOWED_ORIGIN` | Your site origin, e.g. `https://yourdomain.com` |
| `PAYPAL_WEBHOOK_ID` | Optional for now |

`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` are usually injected automatically on hosted functions.

## 4. Deploy Edge Functions

### Option A — Dashboard (no CLI)

If the project already has functions from the seller, you may need CLI to overwrite. Prefer Option B.

### Option B — CLI (recommended)

```bash
# one-time
brew install supabase/tap/supabase   # or npm i -g supabase

cd /Users/joaocosta/Downloads/DeepFaceSwap
supabase login
supabase link --project-ref tbrozuzccyedxmmgaeyx

supabase functions deploy faceswap
supabase functions deploy paypal-fulfill
supabase functions deploy paypal-webhook
```

## 5. Site Admin → PayPal

1. Log in as admin on the live/staging site (`/admin`)  
2. PayPal settings:
   - Sandbox Client ID = **yours**
   - Live Client ID = leave old or yours (unused while sandbox on)
   - **Sandbox Mode = ON**
3. Save

## 6. Smoke test

1. Create a test user (or use yours)  
2. Admin: assign a plan / credits if needed  
3. `/checkout` or Buy Credits → PayPal sandbox buyer  
4. Confirm `user_subscriptions` credits update in Table Editor  
5. Run one face swap → credits decrement by 1  

## 7. Before going Live

- Create Live credentials in PayPal  
- Update secrets: `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_MODE=live`  
- Admin: Live Client ID + Sandbox Mode OFF  
- Redeploy functions (secrets pick up automatically; redeploy if unsure)

## If something fails

| Symptom | Likely cause |
|---------|----------------|
| Checkout pays but no credits | `paypal-fulfill` not deployed or wrong PayPal secret/mode |
| Face swap 503 | Missing `DEEPSWAPPER_TOKEN` |
| Face swap 402 | No credits / RPC `deduct_credits` not created |
| Unauthorized on functions | Frontend still using anon key without user JWT (redeploy frontend with our code changes) |

Frontend code changes in this repo must also be **built and published** to hosting, or production still runs the old insecure client.
