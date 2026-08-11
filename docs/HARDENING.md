# DeepFaceSwap — Hardening Plan

Priority order: stop secret/billing abuse first, then move trust to the server, then polish.

## P0 status (implemented in repo — must deploy)

Done in source:

- [x] Remove deepswapper tokens from client + Edge Function source (use `DEEPSWAPPER_TOKEN` secret)
- [x] Face swap debits credits server-side (`deduct_credits` / `refund_credits`)
- [x] Client can no longer call a working `deductCredits` mutator
- [x] `paypal-fulfill` verifies PayPal order before granting plan/credits
- [x] SQL migration `supabase/migrations/20260804_p0_credits_rls.sql`
- [x] Webhook fails closed / does not grant credits without verification

Still required on your infrastructure:

- [ ] Run the SQL migration in Supabase
- [ ] `supabase secrets set` + deploy `faceswap`, `paypal-fulfill`, `paypal-webhook`
- [ ] Confirm PayPal Client ID ownership — see `docs/PAYMENTS.md`
- [ ] Rotate any previously leaked deepswapper tokens with the provider

---

## P0 — Stop the bleed (1–2 days)

### Secrets

- [ ] Revoke/rotate every deepswapper token found in:
  - `src/components/ui/FaceSwapTool.tsx` (`TOKENS`)
  - `supabase/functions/faceswap/index.ts` (`TOKENS`)
- [ ] Remove all token literals from the frontend (client bundle is public).
- [ ] Store a single token as Edge Function secret `DEEPSWAPPER_TOKEN`.
- [ ] Scan git history; if this repo was shared, assume tokens are burned.

### Access control (Postgres RLS)

Until these policies exist, treat the anon key as full DB write access:

| Table | Intended policy |
|-------|-----------------|
| `user_subscriptions` | SELECT own row; **no** UPDATE/INSERT from anon/authenticated client |
| `credit_usage_history` | SELECT own; INSERT only via service role / RPC |
| `pricing_plans` | SELECT active plans; write = admin only |
| `paypal_settings` | SELECT client ids for checkout **or** serve via Edge Function; write = admin |
| `site_settings` | SELECT for public scripts if needed; write = admin |
| `admin_roles` | SELECT own role; write = service role only |

- [ ] Temporarily disable or auth-gate `faceswap` if it can be called without a user JWT.

### Quick kill switches

- [ ] Set all `pricing_plans.is_active = false` if live payments are possible.
- [ ] Switch PayPal to sandbox-only until server verification ships.

---

## P1 — Trust boundary (3–5 days)

### Face swap + credits (atomic)

Target flow:

1. Client sends JWT + source/target images to Edge Function.
2. Function verifies user, checks `credits_remaining >= 1`.
3. Debit 1 credit in a transaction (or `UPDATE … WHERE credits_remaining > 0 RETURNING`).
4. Call deepswapper with server secret.
5. On provider failure, refund the credit.
6. Insert `credit_usage_history` server-side.
7. Return result image.

- [ ] Implement above in `supabase/functions/faceswap`.
- [ ] Delete `deductCredits` client updates from `src/utils/credits.ts` (or make it a thin RPC wrapper that only calls the function).
- [ ] Reject requests without `Authorization: Bearer <user jwt>`.
- [ ] Tighten CORS to your app origin(s).

### PayPal

Current risk: `PayPalCheckout.tsx` mutates subscriptions/credits after `actions.order.capture()` in the browser. Webhook exists but **does not verify** the PayPal signature and duplicates business logic.

- [ ] New Edge Function `paypal-fulfill` (or extend webhook):
  - Accept `orderId` from client.
  - Call PayPal Orders API with **server** credentials to verify `COMPLETED` and amount/plan.
  - Then upsert `user_subscriptions` / add credits with service role.
- [ ] Implement [PayPal webhook signature verification](https://developer.paypal.com/docs/api-basics/notifications/webhooks/notification-messages/); return 400 if invalid.
- [ ] Remove DB writes from `handlePaymentSuccess` in the client (UI toast + refetch only).
- [ ] Remove hardcoded sandbox email/password from the UI.

### Admin

- [ ] RLS so only `admin_roles` users can mutate admin tables.
- [ ] Prefer `SECURITY DEFINER` RPCs for admin list users / assign plan instead of broad table grants.
- [ ] Keep UI check in `admin/Dashboard.tsx` as UX only — never as the real gate.

---

## P2 — Hardening (≈1 week)

### XSS / scripts

- [ ] Stop `innerHTML` injection of `ga4_script` / `custom_head_scripts` in `App.tsx`.
- [ ] Prefer fixed GA measurement ID in env, or sanitize/allowlist script hosts.
- [ ] Add Content-Security-Policy (Vite/`index.html` or hosting headers).

### Abuse & ops

- [ ] Rate-limit faceswap per `user_id` (e.g. Upstash / Supabase + window table).
- [ ] Cap image payload size on the Edge Function.
- [ ] Structured logging: user id, order id, credit delta, deepswapper status (no image bodies).
- [ ] Regenerate `src/integrations/supabase/types.ts` from live schema.
- [ ] Add `.env.example` (names only) and document secrets in SETUP.

### Privacy / compliance

- [ ] Disclose in Privacy/Disclaimer that face images are processed by a third party.
- [ ] Define retention: do you store uploads? (today: no storage table — good; keep it that way).
- [ ] Age/consent and deepfake misuse policy (product risk, not just tech).

---

## Acceptance criteria (done when)

1. No API tokens or PayPal secrets in client source or build output.
2. A logged-in user with only the anon key **cannot** increase `credits_remaining`.
3. Face swap fails closed without credits; successful swap always decrements exactly once.
4. Credits/plans change only after server-side PayPal verification.
5. Non-admin cannot read/write `paypal_settings`, `site_settings`, or other users’ subscriptions.
6. Webhook rejects unsigned/forged payloads.

## Suggested implementation order

```
rotate tokens → RLS lockdown → faceswap JWT+debit → PayPal verify → strip client writes → CSP/XSS → rate limits
```
