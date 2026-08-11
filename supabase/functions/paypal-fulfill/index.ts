import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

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
    if (!authHeader?.startsWith("Bearer ")) {
      return jsonError("Missing authorization", 401);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const adminClient = createClient(supabaseUrl, serviceKey);

    const {
      data: { user },
      error: userError,
    } = await userClient.auth.getUser();

    if (userError || !user) {
      return jsonError("Unauthorized", 401);
    }

    const { orderId } = await req.json();
    if (!orderId || typeof orderId !== "string") {
      return jsonError("orderId is required", 400);
    }

    // Idempotency: already fulfilled?
    const { data: existing } = await adminClient
      .from("user_subscriptions")
      .select("id")
      .eq("paypal_order_id", orderId)
      .maybeSingle();

    const { data: existingCreditLog } = await adminClient
      .from("credit_usage_history")
      .select("id")
      .eq("paypal_order_id", orderId)
      .maybeSingle();

    if (existing || existingCreditLog) {
      return new Response(JSON.stringify({ success: true, alreadyFulfilled: true }), {
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }

    const order = await fetchPayPalOrder(orderId);
    if (!order) {
      return jsonError("Could not verify PayPal order", 502);
    }

    if (order.status !== "COMPLETED") {
      return jsonError(`Order not completed (status: ${order.status})`, 400);
    }

    const unit = order.purchase_units?.[0];
    const paidAmount = Number(unit?.amount?.value ?? NaN);
    const customRaw = unit?.custom_id;
    if (!customRaw) {
      return jsonError("Missing order custom_id", 400);
    }

    let custom: {
      userId: string;
      planId: string;
      isCredits?: boolean;
      creditsAmount?: number;
      expectedAmount?: number;
    };

    try {
      custom = JSON.parse(customRaw);
    } catch {
      return jsonError("Invalid order custom_id", 400);
    }

    if (custom.userId !== user.id) {
      return jsonError("Order does not belong to this user", 403);
    }

    if (
      typeof custom.expectedAmount === "number" &&
      Math.abs(paidAmount - custom.expectedAmount) > 0.01
    ) {
      return jsonError("Paid amount does not match expected amount", 400);
    }

    if (custom.isCredits || custom.planId.startsWith("credits_")) {
      const pack = CREDIT_PACKAGES[custom.planId];
      const credits =
        custom.creditsAmount ?? pack?.credits ?? null;
      const expectedPrice = pack?.price;

      if (!credits) {
        return jsonError("Unknown credit package", 400);
      }
      if (
        expectedPrice != null &&
        Math.abs(paidAmount - expectedPrice) > 0.01
      ) {
        return jsonError("Paid amount does not match credit package", 400);
      }

      await grantCredits(adminClient, user.id, credits, orderId);
      return jsonOk({ success: true, type: "credits", credits });
    }

    await activatePlan(adminClient, user.id, custom.planId, orderId, paidAmount);
    return jsonOk({ success: true, type: "subscription", planId: custom.planId });
  } catch (error) {
    console.error("paypal-fulfill error:", error);
    return jsonError(error?.message || "Unexpected error", 400);
  }
});

async function fetchPayPalOrder(orderId: string) {
  const clientId = Deno.env.get("PAYPAL_CLIENT_ID");
  const clientSecret = Deno.env.get("PAYPAL_CLIENT_SECRET");
  const mode = (Deno.env.get("PAYPAL_MODE") ?? "sandbox").toLowerCase();
  const base =
    mode === "live"
      ? "https://api-m.paypal.com"
      : "https://api-m.sandbox.paypal.com";

  if (!clientId || !clientSecret) {
    throw new Error(
      "PAYPAL_CLIENT_ID / PAYPAL_CLIENT_SECRET secrets are not configured"
    );
  }

  const basic = btoa(`${clientId}:${clientSecret}`);
  const tokenRes = await fetch(`${base}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });

  if (!tokenRes.ok) {
    console.error("PayPal OAuth failed", await tokenRes.text());
    return null;
  }

  const { access_token } = await tokenRes.json();
  const orderRes = await fetch(`${base}/v2/checkout/orders/${orderId}`, {
    headers: {
      Authorization: `Bearer ${access_token}`,
      "Content-Type": "application/json",
    },
  });

  if (!orderRes.ok) {
    console.error("PayPal order fetch failed", await orderRes.text());
    return null;
  }

  return await orderRes.json();
}

async function grantCredits(
  adminClient: ReturnType<typeof createClient>,
  userId: string,
  credits: number,
  orderId: string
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
      updated_at: new Date().toISOString(),
    })
    .eq("id", subscription.id);

  if (updateError) throw updateError;

  const { error: logError } = await adminClient.from("credit_usage_history").insert({
    user_id: userId,
    credits_used: -credits,
    action: "credits_purchase",
    paypal_order_id: orderId,
    created_at: new Date().toISOString(),
  });

  if (logError) {
    // Column may not exist yet — fall back without order id
    if (logError.message?.includes("paypal_order_id")) {
      await adminClient.from("credit_usage_history").insert({
        user_id: userId,
        credits_used: -credits,
        action: "credits_purchase",
        created_at: new Date().toISOString(),
      });
    } else {
      throw logError;
    }
  }
}

async function activatePlan(
  adminClient: ReturnType<typeof createClient>,
  userId: string,
  planId: string,
  orderId: string,
  paidAmount: number
) {
  const { data: plan, error: planError } = await adminClient
    .from("pricing_plans")
    .select("*")
    .eq("id", planId)
    .single();

  if (planError || !plan) {
    throw new Error("Pricing plan not found");
  }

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
    paypal_order_id: orderId,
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
    action: "subscription_activated",
    paypal_order_id: orderId,
    created_at: now.toISOString(),
  });
}

function jsonError(message: string, status: number) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders },
  });
}

function jsonOk(body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    headers: { "Content-Type": "application/json", ...corsHeaders },
  });
}
