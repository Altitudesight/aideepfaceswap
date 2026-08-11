/**
 * Credits must be mutated only by trusted server code (Edge Functions + RPCs).
 * Client helpers are read-only.
 */
import { supabase } from "@/integrations/supabase/client";

export async function getRemainingCredits(userId: string): Promise<number> {
  const { data, error } = await supabase
    .from("user_subscriptions")
    .select("credits_remaining")
    .eq("user_id", userId)
    .single();

  if (error) throw error;
  return data?.credits_remaining ?? 0;
}

/** @deprecated Client-side debit removed — use faceswap Edge Function. */
export async function deductCredits(
  _userId: string,
  _creditsToDeduct: number
): Promise<never> {
  throw new Error(
    "Client-side credit deduction is disabled. Credits are handled by the server."
  );
}
