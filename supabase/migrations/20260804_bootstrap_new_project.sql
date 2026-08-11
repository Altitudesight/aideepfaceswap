-- DeepFaceSwap — fresh Supabase bootstrap (run once in SQL Editor)
-- Creates schema + seed + RLS + credit RPCs

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE public.subscription_tier AS ENUM ('starter', 'professional', 'enterprise');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  avatar_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admin_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'admin',
  created_at timestamptz DEFAULT now(),
  UNIQUE (user_id)
);

CREATE TABLE IF NOT EXISTS public.pricing_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  price numeric NOT NULL,
  credits integer NOT NULL,
  features jsonb NOT NULL DEFAULT '[]'::jsonb,
  tier public.subscription_tier NOT NULL DEFAULT 'starter',
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.user_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_id uuid NOT NULL REFERENCES public.pricing_plans(id),
  status text NOT NULL DEFAULT 'active',
  credits_remaining integer NOT NULL DEFAULT 0,
  current_period_start timestamptz NOT NULL DEFAULT now(),
  current_period_end timestamptz NOT NULL DEFAULT (now() + interval '30 days'),
  paypal_order_id text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE (user_id)
);

CREATE TABLE IF NOT EXISTS public.credit_usage_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  credits_used integer NOT NULL,
  action text NOT NULL,
  paypal_order_id text,
  created_at timestamptz DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS credit_usage_history_paypal_order_id_uidx
  ON public.credit_usage_history (paypal_order_id)
  WHERE paypal_order_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.paypal_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sandbox_client_id text NOT NULL DEFAULT '',
  live_client_id text NOT NULL DEFAULT '',
  webhook_id text NOT NULL DEFAULT '',
  webhook_secret text NOT NULL DEFAULT '',
  is_sandbox_mode boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.site_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ga4_script text DEFAULT '',
  custom_head_scripts text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Emails for admin UI (security definer view)
CREATE OR REPLACE VIEW public.auth_users_view
WITH (security_invoker = false)
AS
SELECT id, email, created_at
FROM auth.users;

-- ---------------------------------------------------------------------------
-- Profile on signup
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Credit RPCs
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
  SET credits_remaining = credits_remaining - p_amount,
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
  SET credits_remaining = credits_remaining + p_amount,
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

REVOKE ALL ON FUNCTION public.deduct_credits(uuid, integer, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.refund_credits(uuid, integer, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.deduct_credits(uuid, integer, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.refund_credits(uuid, integer, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pricing_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_usage_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.paypal_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
DROP POLICY IF EXISTS "admins_select_profiles" ON public.profiles;
CREATE POLICY "profiles_select_own" ON public.profiles FOR SELECT TO authenticated
  USING (auth.uid() = id OR public.is_admin());
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE TO authenticated
  USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY "admins_select_profiles" ON public.profiles FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "users_read_own_admin_role" ON public.admin_roles;
DROP POLICY IF EXISTS "admins_manage_admin_roles" ON public.admin_roles;
CREATE POLICY "users_read_own_admin_role" ON public.admin_roles FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "admins_manage_admin_roles" ON public.admin_roles FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "public_read_active_plans" ON public.pricing_plans;
DROP POLICY IF EXISTS "admins_manage_plans" ON public.pricing_plans;
CREATE POLICY "public_read_active_plans" ON public.pricing_plans FOR SELECT TO authenticated
  USING (is_active = true OR public.is_admin());
CREATE POLICY "admins_manage_plans" ON public.pricing_plans FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "users_select_own_subscription" ON public.user_subscriptions;
DROP POLICY IF EXISTS "admins_manage_subscriptions" ON public.user_subscriptions;
CREATE POLICY "users_select_own_subscription" ON public.user_subscriptions FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "admins_manage_subscriptions" ON public.user_subscriptions FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "users_select_own_credit_history" ON public.credit_usage_history;
DROP POLICY IF EXISTS "admins_manage_credit_history" ON public.credit_usage_history;
CREATE POLICY "users_select_own_credit_history" ON public.credit_usage_history FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "admins_manage_credit_history" ON public.credit_usage_history FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "authenticated_read_paypal_public" ON public.paypal_settings;
DROP POLICY IF EXISTS "admins_manage_paypal" ON public.paypal_settings;
CREATE POLICY "authenticated_read_paypal_public" ON public.paypal_settings FOR SELECT TO authenticated
  USING (true);
CREATE POLICY "admins_manage_paypal" ON public.paypal_settings FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "read_site_settings" ON public.site_settings;
DROP POLICY IF EXISTS "admins_manage_site_settings" ON public.site_settings;
CREATE POLICY "read_site_settings" ON public.site_settings FOR SELECT TO authenticated
  USING (true);
CREATE POLICY "admins_manage_site_settings" ON public.site_settings FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

GRANT SELECT ON public.auth_users_view TO authenticated;

-- ---------------------------------------------------------------------------
-- Seed (safe to re-run)
-- ---------------------------------------------------------------------------
INSERT INTO public.paypal_settings (sandbox_client_id, live_client_id, is_sandbox_mode)
SELECT '', '', true
WHERE NOT EXISTS (SELECT 1 FROM public.paypal_settings);

INSERT INTO public.site_settings (ga4_script, custom_head_scripts)
SELECT '', ''
WHERE NOT EXISTS (SELECT 1 FROM public.site_settings);

INSERT INTO public.pricing_plans (name, price, credits, features, tier, is_active)
SELECT * FROM (VALUES
  ('Starter', 9.99::numeric, 50, '["50 face swaps","Email support"]'::jsonb, 'starter'::public.subscription_tier, true),
  ('Professional', 29.99::numeric, 200, '["200 face swaps","Priority support"]'::jsonb, 'professional'::public.subscription_tier, true),
  ('Enterprise', 99.99::numeric, 1000, '["1000 face swaps","Dedicated support"]'::jsonb, 'enterprise'::public.subscription_tier, true)
) AS v(name, price, credits, features, tier, is_active)
WHERE NOT EXISTS (SELECT 1 FROM public.pricing_plans LIMIT 1);

-- ---------------------------------------------------------------------------
-- AFTER first signup: make yourself admin (replace USER_UUID)
-- INSERT INTO public.admin_roles (user_id, role) VALUES ('USER_UUID', 'admin');
-- ---------------------------------------------------------------------------
