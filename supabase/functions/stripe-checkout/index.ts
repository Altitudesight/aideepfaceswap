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

    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) {
      return jsonError("Stripe is not configured", 503);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user },
      error: userError,
    } = await userClient.auth.getUser();
    if (userError || !user) return jsonError("Unauthorized", 401);

    const body = await req.json();
    const {
      planId,
      amount,
      isCredits = false,
      creditsAmount = 0,
      successUrl,
      cancelUrl,
    } = body;

    if (!planId || typeof amount !== "number") {
      return jsonError("planId and amount are required", 400);
    }

    let unitAmount = Math.round(Number(amount) * 100);
    let productName = `Plan ${planId}`;

    if (isCredits || String(planId).startsWith("credits_")) {
      const pack = CREDIT_PACKAGES[planId];
      if (!pack) return jsonError("Unknown credit package", 400);
      unitAmount = Math.round(pack.price * 100);
      productName = `${pack.credits} credits`;
    }

    if (!Number.isFinite(unitAmount) || unitAmount < 50) {
      return jsonError("Invalid amount", 400);
    }

    const origin =
      Deno.env.get("ALLOWED_ORIGIN") ||
      (typeof successUrl === "string" ? new URL(successUrl).origin : "") ||
      "http://localhost:5173";

    const success =
      typeof successUrl === "string"
        ? successUrl
        : `${origin}/dashboard?stripe=success&session_id={CHECKOUT_SESSION_ID}`;
    const cancel =
      typeof cancelUrl === "string" ? cancelUrl : `${origin}/dashboard?stripe=cancel`;

    const params = new URLSearchParams();
    params.set("mode", "payment");
    params.set("success_url", success);
    params.set("cancel_url", cancel);
    params.set("client_reference_id", user.id);
    params.set("customer_email", user.email ?? "");
    // Disable Managed Payments (requires product tax_code by default on new accounts)
    params.set("managed_payments[enabled]", "false");
    params.set("line_items[0][price_data][currency]", "usd");
    params.set("line_items[0][price_data][product_data][name]", productName);
    // Digital services tax code (fallback if account still requires it)
    params.set(
      "line_items[0][price_data][product_data][tax_code]",
      "txcd_10000000"
    );
    params.set("line_items[0][price_data][unit_amount]", String(unitAmount));
    params.set("line_items[0][quantity]", "1");
    params.set("metadata[userId]", user.id);
    params.set("metadata[planId]", String(planId));
    params.set("metadata[isCredits]", isCredits ? "true" : "false");
    params.set("metadata[creditsAmount]", String(creditsAmount || 0));
    params.set("metadata[expectedAmount]", String(unitAmount / 100));

    const stripeRes = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${stripeKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params,
    });

    const session = await stripeRes.json();
    if (!stripeRes.ok) {
      console.error("Stripe session error", session);
      return jsonError(session?.error?.message || "Could not create Stripe session", 502);
    }

    return new Response(JSON.stringify({ url: session.url, id: session.id }), {
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error) {
    console.error("stripe-checkout error:", error);
    return jsonError(error?.message || "Unexpected error", 400);
  }
});

function jsonError(message: string, status: number) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders },
  });
}
