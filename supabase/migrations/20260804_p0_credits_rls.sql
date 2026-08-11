-- DeepFaceSwap P0: credit RPCs + RLS lockdown
-- Run in Supabase SQL Editor (or supabase db push) BEFORE deploying new Edge Functions.

-- Optional idempotency column for purchases
ALTER TABLE IF EXISTS public.credit_usage_history
  ADD COLUMN IF NOT EXISTS paypal_order_id text;

CREATE UNIQUE INDEX IF NOT EXISTS credit_usage_history_paypal_order_id_uidx
  ON public.credit_usage_history (paypal_order_id)
  WHERE paypal_order_id IS NOT NULL;

-- ---------------------------------------------------------------------------
-- Credit mutations (service_role / SECURITY DEFINER only)
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.deduct_credits(
  p_user_id uuid,
  p_amount integer,
  p_action text DEFAULT 'face_swap'
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  remaining integer;
BEGIN
  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Invalid credit amount';
  END IF;

  UPDATE public.user_subscriptions
  SET
    credits_remaining = credits_remaining - p_amount,
    updated_at = now()
  WHERE user_id = p_user_id
    AND status = 'active'
    AND credits_remaining >= p_amount
  RETURNING credits_remaining INTO remaining;

  IF remaining IS NULL THEN
    RAISE EXCEPTION 'Insufficient credits';
  END IF;

  INSERT INTO public.credit_usage_history (user_id, credits_used, action, created_at)
  VALUES (p_user_id, p_amount, p_action, now());

  RETURN remaining;
END;
$$;

CREATE OR REPLACE FUNCTION public.refund_credits(
  p_user_id uuid,
  p_amount integer,
  p_action text DEFAULT 'face_swap_refund'
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  remaining integer;
BEGIN
  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Invalid credit amount';
  END IF;

  UPDATE public.user_subscriptions
  SET
    credits_remaining = credits_remaining + p_amount,
    updated_at = now()
  WHERE user_id = p_user_id
  RETURNING credits_remaining INTO remaining;

  IF remaining IS NULL THEN
    RAISE EXCEPTION 'Subscription not found';
  END IF;

  INSERT INTO public.credit_usage_history (user_id, credits_used, action, created_at)
  VALUES (p_user_id, -p_amount, p_action, now());

  RETURN remaining;
END;
$$;

REVOKE ALL ON FUNCTION public.deduct_credits(uuid, integer, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.refund_credits(uuid, integer, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.deduct_credits(uuid, integer, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.refund_credits(uuid, integer, text) TO service_role;

-- ---------------------------------------------------------------------------
-- Helper: is current user an admin?
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_roles WHERE user_id = auth.uid()
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

ALTER TABLE public.user_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_usage_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pricing_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.paypal_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_roles ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'site_settings'
  ) THEN
    EXECUTE 'ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY';
  END IF;
END $$;

-- Drop old permissive policies if present (safe no-op names)
DROP POLICY IF EXISTS "users_select_own_subscription" ON public.user_subscriptions;
DROP POLICY IF EXISTS "admins_manage_subscriptions" ON public.user_subscriptions;
DROP POLICY IF EXISTS "users_select_own_credit_history" ON public.credit_usage_history;
DROP POLICY IF EXISTS "admins_select_credit_history" ON public.credit_usage_history;
DROP POLICY IF EXISTS "public_read_active_plans" ON public.pricing_plans;
DROP POLICY IF EXISTS "admins_manage_plans" ON public.pricing_plans;
DROP POLICY IF EXISTS "authenticated_read_paypal_public" ON public.paypal_settings;
DROP POLICY IF EXISTS "admins_manage_paypal" ON public.paypal_settings;
DROP POLICY IF EXISTS "users_read_own_admin_role" ON public.admin_roles;
DROP POLICY IF EXISTS "admins_manage_admin_roles" ON public.admin_roles;

CREATE POLICY "users_select_own_subscription"
  ON public.user_subscriptions FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "admins_manage_subscriptions"
  ON public.user_subscriptions FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "users_select_own_credit_history"
  ON public.credit_usage_history FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "admins_select_credit_history"
  ON public.credit_usage_history FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "public_read_active_plans"
  ON public.pricing_plans FOR SELECT TO authenticated
  USING (is_active = true OR public.is_admin());

CREATE POLICY "admins_manage_plans"
  ON public.pricing_plans FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Checkout needs client IDs; secrets columns should not be granted via views ideally.
CREATE POLICY "authenticated_read_paypal_public"
  ON public.paypal_settings FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "admins_manage_paypal"
  ON public.paypal_settings FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "users_read_own_admin_role"
  ON public.admin_roles FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "admins_manage_admin_roles"
  ON public.admin_roles FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'site_settings'
  ) THEN
    EXECUTE 'DROP POLICY IF EXISTS "read_site_settings" ON public.site_settings';
    EXECUTE 'DROP POLICY IF EXISTS "admins_manage_site_settings" ON public.site_settings';
    EXECUTE 'CREATE POLICY "read_site_settings" ON public.site_settings FOR SELECT TO authenticated USING (true)';
    EXECUTE 'CREATE POLICY "admins_manage_site_settings" ON public.site_settings FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin())';
  END IF;
END $$;

-- IMPORTANT: service_role bypasses RLS — Edge Functions must use the service role
-- for deduct/refund/fulfill. Authenticated clients can no longer self-grant credits.
