import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

/**
 * Fulfills a completed Stripe Checkout Session (idempotent).
 * Called from the client after redirect and/or from stripe-webhook.
 */

const corsHeaders = {
  "Access-Control-Allow-Origin": Deno.env.get("ALLOWED_ORIGIN") ?? "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const CREDIT_PACKAGES: Record<string, { credits: number; price: number }> = {
  credits_50: { credits: 50, price: 12.99 },
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) return jsonError("Stripe is not configured", 503);

    const adminClient = createClient(supabaseUrl, serviceKey);
    const { sessionId } = await req.json();
    if (!sessionId) return jsonError("sessionId is required", 400);

    let actingUserId: string | null = null;
    if (authHeader?.startsWith("Bearer ")) {
      const userClient = createClient(supabaseUrl, anonKey, {
        global: { headers: { Authorization: authHeader } },
      });
      const { data: { user } } = await userClient.auth.getUser();
      actingUserId = user?.id ?? null;
    }

    const result = await fulfillStripeSession({
      sessionId,
      stripeKey,
      adminClient,
      actingUserId,
    });

    return new Response(JSON.stringify(result), {
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error) {
    console.error("stripe-fulfill error:", error);
    return jsonError(error?.message || "Unexpected error", 400);
  }
});

async function fulfillStripeSession(args: {
  sessionId: string;
  stripeKey: string;
  adminClient: ReturnType<typeof createClient>;
  actingUserId: string | null;
}) {
  const { sessionId, stripeKey, adminClient, actingUserId } = args;

  const { data: existingSub } = await adminClient
    .from("user_subscriptions")
    .select("id")
    .eq("stripe_session_id", sessionId)
    .maybeSingle();
  const { data: existingLog } = await adminClient
    .from("credit_usage_history")
    .select("id")
    .eq("stripe_session_id", sessionId)
    .maybeSingle();
  if (existingSub || existingLog) {
    return { success: true, alreadyFulfilled: true };
  }

  const stripeRes = await fetch(
    `https://api.stripe.com/v1/checkout/sessions/${sessionId}`,
    { headers: { Authorization: `Bearer ${stripeKey}` } }
  );
  const session = await stripeRes.json();
  if (!stripeRes.ok) {
    throw new Error(session?.error?.message || "Could not fetch Stripe session");
  }

  if (session.payment_status !== "paid" && session.status !== "complete") {
    throw new Error(`Session not paid (status=${session.status}, payment=${session.payment_status})`);
  }

  const meta = session.metadata || {};
  const userId = meta.userId || session.client_reference_id;
  if (!userId) throw new Error("Missing userId on session");
  if (actingUserId && actingUserId !== userId) {
    throw new Error("Session does not belong to this user");
  }

  const planId = meta.planId;
  const isCredits = meta.isCredits === "true" || String(planId).startsWith("credits_");
  const paidAmount = (session.amount_total ?? 0) / 100;

  if (isCredits) {
    const pack = CREDIT_PACKAGES[planId];
    const credits = Number(meta.creditsAmount) || pack?.credits;
    if (!credits) throw new Error("Unknown credit package");
    if (pack && Math.abs(pack.price - paidAmount) > 0.01) {
      throw new Error("Paid amount does not match credit package");
    }
    await grantCredits(adminClient, userId, credits, sessionId);
    return { success: true, type: "credits", credits };
  }

  await activatePlan(adminClient, userId, planId, sessionId, paidAmount);
  return { success: true, type: "subscription", planId };
}

async function grantCredits(
  adminClient: ReturnType<typeof createClient>,
  userId: string,
  credits: number,
  sessionId: string
) {
  const { data: subscription, error: fetchError } = await adminClient
    .from("user_subscriptions")
    .select("id, credits_remaining, status")
    .eq("user_id", userId)
    .single();

  if (fetchError || !subscription) {
    throw new Error("Active subscription required to purchase credits");
  }
  if (subscription.status !== "active") {
    throw new Error("Subscription is not active");
  }

  const { error: updateError } = await adminClient
    .from("user_subscriptions")
    .update({
      credits_remaining: (subscription.credits_remaining || 0) + credits,
      stripe_session_id: sessionId,
      updated_at: new Date().toISOString(),
    })
    .eq("id", subscription.id);
  if (updateError) throw updateError;

  const { error: logError } = await adminClient.from("credit_usage_history").insert({
    user_id: userId,
    credits_used: -credits,
    action: "credits_purchase_stripe",
    stripe_session_id: sessionId,
    created_at: new Date().toISOString(),
  });
  if (logError) throw logError;
}

async function activatePlan(
  adminClient: ReturnType<typeof createClient>,
  userId: string,
  planId: string,
  sessionId: string,
  paidAmount: number
) {
  const { data: plan, error: planError } = await adminClient
    .from("pricing_plans")
    .select("*")
    .eq("id", planId)
    .single();
  if (planError || !plan) throw new Error("Pricing plan not found");
  if (Math.abs(Number(plan.price) - paidAmount) > 0.01) {
    throw new Error("Paid amount does not match plan price");
  }

  const now = new Date();
  const periodEnd = new Date();
  periodEnd.setDate(now.getDate() + 30);

  const subscriptionData = {
    plan_id: planId,
    status: "active",
    credits_remaining: plan.credits,
    current_period_start: now.toISOString(),
    current_period_end: periodEnd.toISOString(),
    stripe_session_id: sessionId,
    updated_at: now.toISOString(),
  };

  const { data: existing } = await adminClient
    .from("user_subscriptions")
    .select("id")
    .eq("user_id", userId)
    .maybeSingle();

  if (existing) {
    const { error } = await adminClient
      .from("user_subscriptions")
      .update(subscriptionData)
      .eq("id", existing.id);
    if (error) throw error;
  } else {
    const { error } = await adminClient.from("user_subscriptions").insert({
      ...subscriptionData,
      user_id: userId,
    });
    if (error) throw error;
  }

  await adminClient.from("credit_usage_history").insert({
    user_id: userId,
    credits_used: -(plan.credits || 0),
    action: "subscription_activated_stripe",
    stripe_session_id: sessionId,
    created_at: now.toISOString(),
  });
}

function jsonError(message: string, status: number) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders },
  });
}
