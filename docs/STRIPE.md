# Stripe setup (alongside PayPal)

## 1. Create Stripe account + keys

1. https://dashboard.stripe.com/register  
2. Keep **Test mode** ON  
3. Developers → API keys → copy **Secret key** (`sk_test_...`)

Optional for local webhook testing: Stripe CLI  
`stripe listen --forward-to https://wzxgqthllljbfawxstwq.supabase.co/functions/v1/stripe-webhook`

## 2. Supabase secrets

```bash
npx supabase secrets set \
  STRIPE_SECRET_KEY="sk_test_..." \
  STRIPE_WEBHOOK_SECRET="whsec_..." \
  --project-ref wzxgqthllljbfawxstwq
```

Or add to `.env.secrets.local` and ask the agent to apply.

## 3. Deploy functions

```bash
npx supabase functions deploy stripe-checkout --project-ref wzxgqthllljbfawxstwq
npx supabase functions deploy stripe-fulfill --project-ref wzxgqthllljbfawxstwq
npx supabase functions deploy stripe-webhook --project-ref wzxgqthllljbfawxstwq --no-verify-jwt
```

## 4. Webhook in Stripe Dashboard

Endpoint URL:
`https://wzxgqthllljbfawxstwq.supabase.co/functions/v1/stripe-webhook`

Event: `checkout.session.completed`  
Copy signing secret → `STRIPE_WEBHOOK_SECRET`

## 5. Test

Dashboard → Subscribe → choose **Stripe** → pay with test card `4242 4242 4242 4242`

PayPal remains available on the same checkout page.
