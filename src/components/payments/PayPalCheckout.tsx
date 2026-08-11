import { useEffect, useRef, useState } from "react";
import { toast } from "@/components/ui/use-toast";
import { supabase } from "@/integrations/supabase/client";

declare global {
  interface Window {
    paypal?: any;
  }
}

interface PayPalCheckoutProps {
  amount: number;
  planId: string;
  userId: string;
  onSuccess: () => void;
  onCancel: () => void;
  isUpgrade?: boolean;
  isTestMode?: boolean;
  isCredits?: boolean;
  creditsAmount?: number;
}

const getPayPalSettings = async () => {
  const { data, error } = await supabase
    .from("paypal_settings")
    .select("sandbox_client_id, live_client_id, is_sandbox_mode")
    .single();

  if (error) throw error;
  return data;
};

async function fulfillOrder(orderId: string, accessToken: string) {
  const response = await fetch(
    `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/paypal-fulfill`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
        apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
      },
      body: JSON.stringify({ orderId }),
    }
  );

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Fulfillment failed (${response.status})`);
  }
  return data;
}

export default function PayPalCheckout({
  amount,
  planId,
  userId,
  onSuccess,
  onCancel,
  isCredits = false,
  creditsAmount = 0,
}: PayPalCheckoutProps) {
  const paypalButtonRef = useRef<HTMLDivElement>(null);
  const [isSandboxMode, setIsSandboxMode] = useState(false);
  const [hasActiveSubscription, setHasActiveSubscription] = useState<
    boolean | null
  >(null);

  useEffect(() => {
    const loadPayPalScript = async () => {
      try {
        if (isCredits) {
          const { data: subscription } = await supabase
            .from("user_subscriptions")
            .select("status")
            .eq("user_id", userId)
            .single();

          setHasActiveSubscription(subscription?.status === "active");

          if (!subscription?.status || subscription.status !== "active") {
            return;
          }
        }

        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session?.access_token) {
          toast({
            title: "Error",
            description: "Please sign in again to checkout",
            variant: "destructive",
          });
          return;
        }

        const settings = await getPayPalSettings();
        setIsSandboxMode(settings.is_sandbox_mode);

        const clientId = settings.is_sandbox_mode
          ? settings.sandbox_client_id
          : settings.live_client_id;

        if (!clientId) {
          throw new Error("PayPal client ID is not configured");
        }

        const existing = document.querySelector(
          "script[data-dfs-paypal='true']"
        );
        if (existing) existing.remove();

        const script = document.createElement("script");
        script.src = `https://www.paypal.com/sdk/js?client-id=${clientId}&currency=USD`;
        script.async = true;
        script.dataset.dfsPaypal = "true";

        script.onload = () => {
          if (!window.paypal || !paypalButtonRef.current) return;
          paypalButtonRef.current.innerHTML = "";

          window.paypal
            .Buttons({
              createOrder: (_data: unknown, actions: any) => {
                return actions.order.create({
                  purchase_units: [
                    {
                      amount: { value: amount.toFixed(2) },
                      custom_id: JSON.stringify({
                        userId,
                        planId,
                        isCredits,
                        creditsAmount,
                        expectedAmount: amount,
                      }),
                    },
                  ],
                });
              },
              onApprove: async (data: { orderID: string }, actions: any) => {
                try {
                  await actions.order.capture();
                  await fulfillOrder(data.orderID, session.access_token);
                  toast({
                    title: "Payment Successful",
                    description: isCredits
                      ? `${creditsAmount} credits have been added to your account!`
                      : "Your subscription has been activated!",
                  });
                  onSuccess();
                } catch (error: any) {
                  console.error("Error processing payment:", error);
                  toast({
                    title: "Payment Error",
                    description:
                      error.message ||
                      "Payment captured but account update failed. Contact support with your PayPal receipt.",
                    variant: "destructive",
                  });
                }
              },
              onCancel,
              onError: (err: unknown) => {
                console.error("PayPal Error:", err);
                toast({
                  title: "Payment Error",
                  description:
                    "There was an error with PayPal. Please try again later.",
                  variant: "destructive",
                });
              },
              style: {
                layout: "vertical",
                color: "blue",
                shape: "rect",
                label: "pay",
              },
            })
            .render(paypalButtonRef.current);
        };

        document.body.appendChild(script);
        return () => {
          if (document.body.contains(script)) {
            document.body.removeChild(script);
          }
        };
      } catch (error) {
        console.error("Error loading PayPal settings:", error);
        toast({
          title: "Error",
          description: "Failed to load PayPal configuration",
          variant: "destructive",
        });
      }
    };

    loadPayPalScript();
  }, [
    amount,
    planId,
    userId,
    onSuccess,
    onCancel,
    isCredits,
    creditsAmount,
  ]);

  if (isCredits && hasActiveSubscription === false) {
    return (
      <div className="mt-4 p-4 bg-amber-50 text-amber-800 rounded-lg border border-amber-200">
        <h4 className="font-medium mb-2">Subscription Required</h4>
        <p>
          You need an active subscription to purchase additional credits.
        </p>
        <p className="mt-2">
          Please switch to the Subscription tab above and subscribe to a plan
          first.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div ref={paypalButtonRef} className="paypal-button-container" />
      {isSandboxMode && (
        <div className="mt-4 p-3 bg-amber-50 text-amber-700 text-sm rounded-md border border-amber-200">
          <p className="font-medium">Sandbox mode active</p>
          <p>
            Payments are in PayPal sandbox — no real money is collected. Turn
            off Sandbox Mode in Admin → PayPal settings only after your company
            owns the Live Client ID.
          </p>
        </div>
      )}
    </div>
  );
}
