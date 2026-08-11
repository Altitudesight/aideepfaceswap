import { useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import PayPalCheckout from "@/components/payments/PayPalCheckout";
import StripeCheckout from "@/components/payments/StripeCheckout";
import { useSession } from "@/providers/SessionProvider";
import { Button } from "@/components/ui/Button";

export default function Checkout() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const { session } = useSession();
  const isTestMode = import.meta.env.MODE === "development";
  const [method, setMethod] = useState<"paypal" | "stripe">("stripe");

  const { planId, planName, planPrice, isUpgrade } = state || {};

  if (!planId || !planName || typeof planPrice === "undefined") {
    navigate("/dashboard");
    return null;
  }

  return (
    <div className="container max-w-md mx-auto py-8">
      <h1 className="text-2xl font-bold mb-2">
        {isUpgrade ? `Switch to ${planName}` : `Subscribe to ${planName}`}
      </h1>
      <p className="text-muted-foreground mb-6">${Number(planPrice).toFixed(2)}</p>

      <div className="flex gap-2 mb-4">
        <Button
          variant={method === "stripe" ? "default" : "outline"}
          className="flex-1"
          onClick={() => setMethod("stripe")}
        >
          Stripe
        </Button>
        <Button
          variant={method === "paypal" ? "default" : "outline"}
          className="flex-1"
          onClick={() => setMethod("paypal")}
        >
          PayPal
        </Button>
      </div>

      <div className="rounded-lg border p-4">
        {method === "stripe" ? (
          <StripeCheckout
            amount={planPrice}
            planId={planId}
            userId={session?.user.id || ""}
          />
        ) : (
          <PayPalCheckout
            amount={planPrice}
            planId={planId}
            userId={session?.user.id || ""}
            onSuccess={() => navigate("/dashboard")}
            onCancel={() => navigate("/dashboard")}
            isUpgrade={isUpgrade}
            isTestMode={isTestMode}
          />
        )}
      </div>
    </div>
  );
}
