-- Stripe support columns (idempotency)
ALTER TABLE public.user_subscriptions
  ADD COLUMN IF NOT EXISTS stripe_session_id text;

ALTER TABLE public.credit_usage_history
  ADD COLUMN IF NOT EXISTS stripe_session_id text;

CREATE UNIQUE INDEX IF NOT EXISTS user_subscriptions_stripe_session_uidx
  ON public.user_subscriptions (stripe_session_id)
  WHERE stripe_session_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS credit_usage_history_stripe_session_uidx
  ON public.credit_usage_history (stripe_session_id)
  WHERE stripe_session_id IS NOT NULL;
