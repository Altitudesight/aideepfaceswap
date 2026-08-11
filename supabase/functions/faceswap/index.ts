import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { decode as decodeBase64 } from "https://deno.land/std@0.177.0/encoding/base64.ts";
import { encode as encodeBase64 } from "https://deno.land/std@0.177.0/encoding/base64.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": Deno.env.get("ALLOWED_ORIGIN") ?? "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const MAX_BASE64_CHARS = 8_000_000;
const BUCKET = "faceswap-temp";
const POLL_ATTEMPTS = 60;
const POLL_MS = 2000;
// Fast/cheap face-swap model on Replicate (~$0.006/run)
const REPLICATE_VERSION =
  Deno.env.get("REPLICATE_FACE_SWAP_VERSION") ??
  "278a81e7ebb22db98bcba54de985d22cc1abeead2754eb1f2af717247be69b34";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const uploadedPaths: string[] = [];
  let userId: string | null = null;
  let debited = false;
  let adminClient: ReturnType<typeof createClient> | null = null;

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return jsonError("Missing authorization", 401);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const replicateToken = Deno.env.get("REPLICATE_API_TOKEN");

    if (!replicateToken) {
      return jsonError("Face swap service is not configured", 503);
    }

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    adminClient = createClient(supabaseUrl, serviceKey);

    const {
      data: { user },
      error: userError,
    } = await userClient.auth.getUser();
    if (userError || !user) return jsonError("Unauthorized", 401);
    userId = user.id;

    const { source, target } = await req.json();
    if (!source || !target || typeof source !== "string" || typeof target !== "string") {
      return jsonError("source and target images are required", 400);
    }
    if (source.length > MAX_BASE64_CHARS || target.length > MAX_BASE64_CHARS) {
      return jsonError("Image payload too large", 413);
    }

    const { data: remaining, error: debitError } = await adminClient.rpc(
      "deduct_credits",
      { p_user_id: user.id, p_amount: 1, p_action: "face_swap" }
    );

    if (debitError) {
      return jsonError(
        debitError.message?.includes("Insufficient")
          ? "Insufficient credits"
          : "Could not reserve credits",
        402
      );
    }
    debited = true;

    const stamp = `${user.id}/${Date.now()}`;
    const sourcePath = `${stamp}-source.jpg`;
    const targetPath = `${stamp}-target.jpg`;

    const sourceUrl = await uploadTemp(
      adminClient,
      sourcePath,
      stripDataUrl(source),
      uploadedPaths
    );
    const targetUrl = await uploadTemp(
      adminClient,
      targetPath,
      stripDataUrl(target),
      uploadedPaths
    );

    const provider = await callReplicate(replicateToken, sourceUrl, targetUrl);

    if (!provider.ok) {
      await refund(adminClient, user.id);
      debited = false;
      return jsonError(provider.error || "Face swap provider failed", 502);
    }

    debited = false;
    return new Response(
      JSON.stringify({ result: provider.result, credits_remaining: remaining }),
      { headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  } catch (error) {
    console.error("faceswap error:", error);
    if (debited && adminClient && userId) {
      await refund(adminClient, userId);
    }
    return jsonError(error?.message || "Unexpected error", 400);
  } finally {
    try {
      if (uploadedPaths.length && adminClient) {
        await adminClient.storage.from(BUCKET).remove(uploadedPaths);
      }
    } catch (e) {
      console.warn("temp cleanup failed", e);
    }
  }
});

async function refund(
  adminClient: ReturnType<typeof createClient>,
  userId: string
) {
  try {
    await adminClient.rpc("refund_credits", {
      p_user_id: userId,
      p_amount: 1,
      p_action: "face_swap_refund",
    });
  } catch (e) {
    console.error("refund failed", e);
  }
}

function stripDataUrl(b64: string) {
  return b64.includes("base64,") ? b64.split("base64,")[1] : b64;
}

async function uploadTemp(
  adminClient: ReturnType<typeof createClient>,
  path: string,
  b64: string,
  uploadedPaths: string[]
) {
  const bytes = decodeBase64(b64);
  const { error } = await adminClient.storage.from(BUCKET).upload(path, bytes, {
    contentType: "image/jpeg",
    upsert: true,
  });
  if (error) throw new Error(`Upload failed: ${error.message}`);
  uploadedPaths.push(path);
  const { data } = adminClient.storage.from(BUCKET).getPublicUrl(path);
  if (!data?.publicUrl) throw new Error("Could not get public URL");
  return data.publicUrl;
}

async function callReplicate(
  token: string,
  sourceUrl: string,
  targetUrl: string
): Promise<{ ok: true; result: string } | { ok: false; error: string }> {
  const createRes = await fetch("https://api.replicate.com/v1/predictions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      version: REPLICATE_VERSION,
      input: {
        // swap_image = face to paste; input_image = destination photo
        swap_image: sourceUrl,
        input_image: targetUrl,
      },
    }),
  });

  const createText = await createRes.text();
  console.log("replicate create", createRes.status, createText.slice(0, 300));

  let prediction: any;
  try {
    prediction = JSON.parse(createText);
  } catch {
    return { ok: false, error: "Invalid response from face swap provider" };
  }

  if (!createRes.ok) {
    return {
      ok: false,
      error:
        prediction?.detail ||
        prediction?.error ||
        `Provider error (${createRes.status})`,
    };
  }

  const predictionId = prediction?.id;
  if (!predictionId) {
    return { ok: false, error: "Face swap returned no prediction id" };
  }

  let status = prediction.status;
  let output = prediction.output;
  let errorMsg = prediction.error;

  for (let i = 0; i < POLL_ATTEMPTS && !["succeeded", "failed", "canceled"].includes(status); i++) {
    await new Promise((r) => setTimeout(r, POLL_MS));
    const pollRes = await fetch(
      `https://api.replicate.com/v1/predictions/${predictionId}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    const pollText = await pollRes.text();
    try {
      prediction = JSON.parse(pollText);
    } catch {
      continue;
    }
    status = prediction.status;
    output = prediction.output;
    errorMsg = prediction.error;
    console.log("replicate poll", i, status);
  }

  if (status !== "succeeded") {
    return {
      ok: false,
      error: String(errorMsg || `Face swap ${status || "timed out"}`),
    };
  }

  const outputUrl = Array.isArray(output) ? output[0] : output;
  if (!outputUrl || typeof outputUrl !== "string") {
    return { ok: false, error: "Face swap returned no image" };
  }

  const imgRes = await fetch(outputUrl);
  if (!imgRes.ok) {
    return { ok: false, error: "Could not download face swap result" };
  }
  const bytes = new Uint8Array(await imgRes.arrayBuffer());
  return { ok: true, result: encodeBase64(bytes) };
}

function jsonError(message: string, status: number) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders },
  });
}
