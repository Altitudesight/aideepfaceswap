import { serve } from "https://deno.land/std@0.177.0/http/server.ts";

/**
 * Backup path only. Primary fulfillment is `paypal-fulfill` (verifies order via PayPal API).
 * Keep this endpoint locked down; do not grant credits from unverified payloads.
 */

const corsHeaders = {
  "Access-Control-Allow-Origin": Deno.env.get("ALLOWED_ORIGIN") ?? "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const transmissionId = req.headers.get("paypal-transmission-id");
    const transmissionTime = req.headers.get("paypal-transmission-time");
    const certUrl = req.headers.get("paypal-cert-url");
    const authAlgo = req.headers.get("paypal-auth-algo");
    const transmissionSig = req.headers.get("paypal-transmission-sig");
    const webhookId = Deno.env.get("PAYPAL_WEBHOOK_ID");

    const rawBody = await req.text();
    let payload: any;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return jsonError("Invalid JSON", 400);
    }

    console.log("PayPal webhook event:", payload?.event_type);

    // Fail closed when webhook id is configured but signature headers are missing
    if (webhookId) {
      if (
        !transmissionId ||
        !transmissionTime ||
        !certUrl ||
        !authAlgo ||
        !transmissionSig
      ) {
        return jsonError("Missing PayPal transmission headers", 401);
      }

      const verified = await verifyPayPalWebhook({
        transmissionId,
        transmissionTime,
        certUrl,
        authAlgo,
        transmissionSig,
        webhookId,
        webhookEvent: payload,
      });

      if (!verified) {
        return jsonError("Invalid PayPal webhook signature", 401);
      }
    } else {
      console.warn(
        "PAYPAL_WEBHOOK_ID not set — acknowledging event without mutating credits. Use paypal-fulfill."
      );
      return jsonOk({ received: true, fulfilled: false, reason: "webhook_verify_disabled" });
    }

    // Prefer paypal-fulfill for granting access. Webhook only logs for now unless
    // you explicitly enable fulfillment below after QA.
    return jsonOk({ received: true, fulfilled: false, reason: "handled_by_paypal_fulfill" });
  } catch (error) {
    console.error("Error processing webhook:", error);
    return jsonError(error?.message || "Webhook error", 400);
  }
});

async function verifyPayPalWebhook(args: {
  transmissionId: string;
  transmissionTime: string;
  certUrl: string;
  authAlgo: string;
  transmissionSig: string;
  webhookId: string;
  webhookEvent: unknown;
}) {
  const clientId = Deno.env.get("PAYPAL_CLIENT_ID");
  const clientSecret = Deno.env.get("PAYPAL_CLIENT_SECRET");
  const mode = (Deno.env.get("PAYPAL_MODE") ?? "sandbox").toLowerCase();
  const base =
    mode === "live"
      ? "https://api-m.paypal.com"
      : "https://api-m.sandbox.paypal.com";

  if (!clientId || !clientSecret) {
    console.error("PayPal secrets missing for webhook verification");
    return false;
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

  if (!tokenRes.ok) return false;
  const { access_token } = await tokenRes.json();

  const verifyRes = await fetch(`${base}/v1/notifications/verify-webhook-signature`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${access_token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      transmission_id: args.transmissionId,
      transmission_time: args.transmissionTime,
      cert_url: args.certUrl,
      auth_algo: args.authAlgo,
      transmission_sig: args.transmissionSig,
      webhook_id: args.webhookId,
      webhook_event: args.webhookEvent,
    }),
  });

  if (!verifyRes.ok) {
    console.error("Webhook verify failed", await verifyRes.text());
    return false;
  }

  const result = await verifyRes.json();
  return result.verification_status === "SUCCESS";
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
