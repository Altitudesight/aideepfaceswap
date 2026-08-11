import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/Button";
import { Zap } from "lucide-react";
import PayPalCheckout from "./PayPalCheckout";
import StripeCheckout from "./StripeCheckout";

interface CreditPackage {
  id: string;
  credits: number;
  price: number;
  popular?: boolean;
}

const CREDIT_PACKAGES: CreditPackage[] = [
  { id: "credits_50", credits: 50, price: 12.99, popular: true },
];

interface BuyCreditsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
}

export default function BuyCreditsModal({
  open,
  onOpenChange,
  userId,
}: BuyCreditsModalProps) {
  const [selectedPackage, setSelectedPackage] = useState<CreditPackage | null>(
    null
  );
  const [method, setMethod] = useState<"stripe" | "paypal">("stripe");

  const handleSuccess = () => {
    onOpenChange(false);
    window.location.reload();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Buy Additional Credits</DialogTitle>
          <DialogDescription>
            Choose a credit package that suits your needs
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 my-6">
          {CREDIT_PACKAGES.map((pkg) => (
            <div
              key={pkg.id}
              className={`relative p-4 rounded-lg border cursor-pointer transition-all
                ${
                  selectedPackage?.id === pkg.id
                    ? "border-accent-blue bg-accent-blue/5"
                    : "border-border hover:border-accent-blue/50"
                }`}
              onClick={() => setSelectedPackage(pkg)}
            >
              {pkg.popular && (
                <span className="absolute -top-2 -right-2 bg-accent-blue text-white text-xs px-2 py-1 rounded-full">
                  Popular
                </span>
              )}
              <div className="flex flex-col items-center space-y-2">
                <Zap className="h-6 w-6 text-accent-blue" />
                <span className="text-2xl font-bold">{pkg.credits}</span>
                <span className="text-sm text-muted-foreground">Credits</span>
                <span className="text-lg font-semibold">${pkg.price}</span>
              </div>
            </div>
          ))}
        </div>

        {selectedPackage && (
          <div className="mt-4 space-y-3">
            <div className="flex gap-2">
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

            {method === "stripe" ? (
              <StripeCheckout
                amount={selectedPackage.price}
                planId={selectedPackage.id}
                userId={userId}
                isCredits
                creditsAmount={selectedPackage.credits}
              />
            ) : (
              <PayPalCheckout
                amount={selectedPackage.price}
                planId={selectedPackage.id}
                userId={userId}
                onSuccess={handleSuccess}
                onCancel={() => setSelectedPackage(null)}
                isCredits
                creditsAmount={selectedPackage.credits}
              />
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
