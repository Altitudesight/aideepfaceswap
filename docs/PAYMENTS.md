# Payments ownership — confirm money lands in YOUR company PayPal

This site was purchased with source delivered later. **PayPal Client IDs in
`paypal_settings` may still belong to the previous owner.** Until you verify
ownership, do not assume your company is receiving funds.

## What the code does today

| Step | Behavior |
|------|----------|
| Checkout button | Loads PayPal JS SDK with `sandbox_client_id` OR `live_client_id` from DB (`is_sandbox_mode`) |
| Capture | Happens in the browser via PayPal Buttons (`actions.order.capture()`) |
| Who gets paid | The PayPal **Business app** that owns that Client ID — not “whoever hosts the site” |
| Account credits | After capture, client calls Edge Function `paypal-fulfill`, which re-checks the order with PayPal REST API and then updates Supabase |

Sandbox mode (`is_sandbox_mode = true`) → **no real money**.

## Confirm in 15 minutes

1. Open **Admin → PayPal settings** (or query `paypal_settings` in Supabase).
2. Note `is_sandbox_mode`, `live_client_id`, `sandbox_client_id`.
3. Log into [https://developer.paypal.com/dashboard/applications](https://developer.paypal.com/dashboard/applications) with **your company** PayPal Business account.
4. Check whether the Live Client ID in the DB matches an app **you** own.
5. In PayPal Business → Activity, look for recent captures that match site prices.
6. In Supabase → `user_subscriptions`, check recent `paypal_order_id` / `updated_at`.

### Decision matrix

| Finding | Action |
|---------|--------|
| Sandbox ON | Site is not collecting real money. Safe to test. Create **your** Live app before going live. |
| Live ON + Client ID is yours | Money should hit your PayPal. Still deploy `paypal-fulfill` + secrets so credits are honest. |
| Live ON + Client ID is NOT yours | **Money may be going to the seller.** Switch to sandbox immediately; replace Client IDs with yours; ask seller/PayPal support about past payouts. |
| Live ON but unknown | Treat as compromised ownership until proven otherwise. |

## Deploy payment hardening (required)

```bash
# 1) Apply SQL
# Paste supabase/migrations/20260804_p0_credits_rls.sql in Supabase SQL Editor

# 2) Secrets (use YOUR PayPal REST credentials — same app as the Client ID shown to buyers)
supabase secrets set DEEPSWAPPER_TOKEN="..."
supabase secrets set PAYPAL_CLIENT_ID="..."
supabase secrets set PAYPAL_CLIENT_SECRET="..."
supabase secrets set PAYPAL_MODE="sandbox"   # or "live" when ready
supabase secrets set ALLOWED_ORIGIN="https://your-domain.com"

# 3) Deploy functions
supabase functions deploy faceswap
supabase functions deploy paypal-fulfill
supabase functions deploy paypal-webhook
```

Until `paypal-fulfill` is deployed with secrets, the new checkout UI will capture PayPal
payment but **fail to grant credits** (user sees an error — contact support with receipt).
That is intentional: better than silent client-side credit grants.

## Webhook

`paypal-webhook` remains a backup path. Prefer `paypal-fulfill` (server verifies order).
Configure the webhook URL in your PayPal app only after signature verification is completed.
