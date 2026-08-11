import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { toast } from "@/components/ui/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface StripeCheckoutProps {
  amount: number;
  planId: string;
  userId: string;
  isCredits?: boolean;
  creditsAmount?: number;
}

export default function StripeCheckout({
  amount,
  planId,
  isCredits = false,
  creditsAmount = 0,
}: StripeCheckoutProps) {
  const [loading, setLoading] = useState(false);

  const startCheckout = async () => {
    setLoading(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error("Please sign in again");
      }

      const origin = window.location.origin;
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/stripe-checkout`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
            apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
          },
          body: JSON.stringify({
            planId,
            amount,
            isCredits,
            creditsAmount,
            successUrl: `${origin}/dashboard?stripe=success&session_id={CHECKOUT_SESSION_ID}`,
            cancelUrl: `${origin}/dashboard?stripe=cancel`,
          }),
        }
      );

      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.url) {
        throw new Error(data.error || "Could not start Stripe Checkout");
      }

      window.location.href = data.url;
    } catch (error: any) {
      console.error(error);
      toast({
        title: "Stripe Error",
        description: error.message || "Failed to start Stripe checkout",
        variant: "destructive",
      });
      setLoading(false);
    }
  };

  return (
    <div className="w-full space-y-3">
      <Button
        className="w-full"
        onClick={startCheckout}
        disabled={loading}
      >
        {loading ? "Redirecting to Stripe…" : "Pay with Stripe"}
      </Button>
      <p className="text-xs text-muted-foreground text-center">
        Card payments via Stripe Checkout (test mode when using sk_test_ keys).
      </p>
    </div>
  );
}
