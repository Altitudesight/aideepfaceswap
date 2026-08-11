import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

/**
 * Stripe webhook — primary fulfillment path.
 * Configure endpoint: POST /functions/v1/stripe-webhook
 * Events: checkout.session.completed
 * Deploy with --no-verify-jwt
 */

const corsHeaders = {
  "Access-Control-Allow-Origin": Deno.env.get("ALLOWED_ORIGIN") ?? "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, stripe-signature",
};

const CREDIT_PACKAGES: Record<string, { credits: number; price: number }> = {
  credits_50: { credits: 50, price: 12.99 },
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
  const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
  if (!stripeKey) {
    return jsonError("Stripe is not configured", 503);
  }

  const rawBody = await req.text();
  const signature = req.headers.get("stripe-signature");

  let event: any;
  try {
    if (webhookSecret && signature) {
      event = await verifyStripeSignature(rawBody, signature, webhookSecret);
    } else {
      console.warn("STRIPE_WEBHOOK_SECRET missing — parsing event without verify (dev only)");
      event = JSON.parse(rawBody);
    }
  } catch (err) {
    console.error("Webhook signature failed", err);
    return jsonError("Invalid signature", 400);
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    try {
      const adminClient = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
      );
      await fulfillFromSessionObject(adminClient, session);
    } catch (e) {
      console.error("Fulfillment failed", e);
      return jsonError(e?.message || "Fulfillment failed", 500);
    }
  }

  return new Response(JSON.stringify({ received: true }), {
    headers: { "Content-Type": "application/json", ...corsHeaders },
  });
});

async function fulfillFromSessionObject(
  adminClient: ReturnType<typeof createClient>,
  session: any
) {
  const sessionId = session.id;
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
  if (existingSub || existingLog) return;

  if (session.payment_status !== "paid" && session.status !== "complete") {
    throw new Error("Session not paid");
  }

  const meta = session.metadata || {};
  const userId = meta.userId || session.client_reference_id;
  const planId = meta.planId;
  const isCredits = meta.isCredits === "true" || String(planId).startsWith("credits_");
  const paidAmount = (session.amount_total ?? 0) / 100;

  if (isCredits) {
    const pack = CREDIT_PACKAGES[planId];
    const credits = Number(meta.creditsAmount) || pack?.credits;
    if (!credits) throw new Error("Unknown credit package");
    await grantCredits(adminClient, userId, credits, sessionId);
    return;
  }

  await activatePlan(adminClient, userId, planId, sessionId, paidAmount);
}

async function grantCredits(
  adminClient: ReturnType<typeof createClient>,
  userId: string,
  credits: number,
  sessionId: string
) {
  const { data: subscription, error } = await adminClient
    .from("user_subscriptions")
    .select("id, credits_remaining, status")
    .eq("user_id", userId)
    .single();
  if (error || !subscription) throw new Error("Subscription required");
  if (subscription.status !== "active") throw new Error("Subscription not active");

  const { error: updateError } = await adminClient
    .from("user_subscriptions")
    .update({
      credits_remaining: (subscription.credits_remaining || 0) + credits,
      stripe_session_id: sessionId,
      updated_at: new Date().toISOString(),
    })
    .eq("id", subscription.id);
  if (updateError) throw updateError;

  await adminClient.from("credit_usage_history").insert({
    user_id: userId,
    credits_used: -credits,
    action: "credits_purchase_stripe",
    stripe_session_id: sessionId,
    created_at: new Date().toISOString(),
  });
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
  if (planError || !plan) throw new Error("Plan not found");
  if (Math.abs(Number(plan.price) - paidAmount) > 0.01) {
    throw new Error("Amount mismatch");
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

/** Minimal Stripe signature verification (v1). */
async function verifyStripeSignature(
  payload: string,
  header: string,
  secret: string
) {
  const parts = Object.fromEntries(
    header.split(",").map((p) => {
      const [k, v] = p.split("=");
      return [k.trim(), v];
    })
  );
  const timestamp = parts["t"];
  const signatures = header
    .split(",")
    .filter((p) => p.trim().startsWith("v1="))
    .map((p) => p.trim().slice(3));

  if (!timestamp || signatures.length === 0) {
    throw new Error("Invalid Stripe-Signature header");
  }

  const signedPayload = `${timestamp}.${payload}`;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sigBuf = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(signedPayload)
  );
  const expected = [...new Uint8Array(sigBuf)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  const ok = signatures.some((s) => timingSafeEqual(s, expected));
  if (!ok) throw new Error("Signature mismatch");

  const age = Math.floor(Date.now() / 1000) - Number(timestamp);
  if (age > 300) throw new Error("Timestamp too old");

  return JSON.parse(payload);
}

function timingSafeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let out = 0;
  for (let i = 0; i < a.length; i++) out |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return out === 0;
}

function jsonError(message: string, status: number) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders },
  });
}
