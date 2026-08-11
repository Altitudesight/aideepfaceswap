import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useSession } from "@/providers/SessionProvider";
import { supabase } from "@/integrations/supabase/client";
import { Navbar } from "@/components/layout/Navbar";
import { Button } from "@/components/ui/Button";
import { toast } from "@/components/ui/use-toast";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Zap, CreditCard, History } from "lucide-react";
import BuyCreditsModal from "@/components/payments/BuyCreditsModal";

interface PricingPlan {
  id: string;
  name: string;
  tier: string;
  price: number;
  credits: number;
  features: Record<string, any>;
}

interface UserSubscription {
  id: string;
  plan_id: string;
  status: string;
  credits_remaining: number;
  current_period_start: string;
  current_period_end: string;
  pricing_plan?: PricingPlan;
}

interface UsageHistory {
  id: string;
  date: string;  // This will be the created_at timestamp from the database
  action: string;
  credits_used: number;
}

export default function UserDashboard() {
  const { session } = useSession();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [subscription, setSubscription] = useState<UserSubscription | null>(
    null
  );
  const [availablePlans, setAvailablePlans] = useState<PricingPlan[]>([]);
  const [usageHistory, setUsageHistory] = useState<UsageHistory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [buyCreditsOpen, setBuyCreditsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("credits");

  useEffect(() => {
    if (!session) {
      navigate("/auth");
      return;
    }

    fetchUserData();
  }, [session, navigate]);

  // After Stripe Checkout redirect — fulfill session then refresh
  useEffect(() => {
    const stripe = searchParams.get("stripe");
    const sessionId = searchParams.get("session_id");
    if (stripe !== "success" || !sessionId || !session?.access_token) return;

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/stripe-fulfill`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${session.access_token}`,
              apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
            },
            body: JSON.stringify({ sessionId }),
          }
        );
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Stripe fulfillment failed");
        if (!cancelled) {
          toast({
            title: "Payment successful",
            description: "Your Stripe payment has been applied.",
          });
          await fetchUserData();
        }
      } catch (e: any) {
        if (!cancelled) {
          toast({
            title: "Payment sync issue",
            description:
              e.message ||
              "Payment may have succeeded — refresh or contact support.",
            variant: "destructive",
          });
        }
      } finally {
        if (!cancelled) {
          searchParams.delete("stripe");
          searchParams.delete("session_id");
          setSearchParams(searchParams, { replace: true });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [searchParams, session, setSearchParams]);

  const fetchUserData = async () => {
    setIsLoading(true);
    try {
      // Fetch user's subscription
      const { data: subscriptionData, error: subscriptionError } = await supabase
        .from("user_subscriptions")
        .select(`
          *,
          pricing_plan:plan_id (
            id,
            name,
            tier,
            price,
            credits,
            features
          )
        `)
        .eq("user_id", session?.user.id)
        .single();

      if (subscriptionError && subscriptionError.code !== "PGRST116") {
        throw subscriptionError;
      }

      if (subscriptionData) {
        setSubscription({
          ...subscriptionData,
          pricing_plan: subscriptionData.pricing_plan as PricingPlan,
        });
      }

      // Fetch available plans
      const { data: plansData, error: plansError } = await supabase
        .from("pricing_plans")
        .select("*")
        .eq("is_active", true)
        .order("price", { ascending: true });

      if (plansError) throw plansError;
      setAvailablePlans(plansData || []);

      // Fetch actual usage history from the database
      const { data: historyData, error: historyError } = await supabase
        .from("credit_usage_history")
        .select("*")
        .eq("user_id", session?.user.id)
        .order("created_at", { ascending: false })
        .limit(10); // Limit to last 10 entries, adjust as needed

      if (historyError) throw historyError;

      // Transform the data to match the UsageHistory interface
      const formattedHistory: UsageHistory[] = (historyData || []).map((item) => ({
        id: item.id,
        date: item.created_at,
        action: item.action,
        credits_used: item.credits_used,
      }));

      setUsageHistory(formattedHistory);
    } catch (error: any) {
      console.error("Error fetching user data:", error);
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubscribe = async (planId: string) => {
    try {
      const plan = availablePlans.find((p) => p.id === planId);
      if (!plan) throw new Error("Plan not found");

      // Redirect to checkout with plan details
      navigate("/checkout", {
        state: {
          planId,
          planName: plan.name,
          planPrice: plan.price,
        },
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleChangePlan = async (planId: string) => {
    try {
      const plan = availablePlans.find((p) => p.id === planId);
      if (!plan) throw new Error("Plan not found");

      // Redirect to checkout with plan details
      navigate("/checkout", {
        state: {
          planId,
          planName: plan.name,
          planPrice: plan.price,
          isUpgrade: true, // Flag to indicate this is a plan change
        },
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-dark">
      <Navbar />
      <div className="container mx-auto px-4 py-8 pt-24">
        <h1 className="text-3xl font-bold mb-8">Dashboard</h1>

        <Tabs defaultValue="subscription" value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="subscription" className="flex items-center gap-2">
              <CreditCard className="h-4 w-4" />
              <span>Subscription</span>
            </TabsTrigger>
            <TabsTrigger value="credits" className="flex items-center gap-2">
              <Zap className="h-4 w-4" />
              <span>Credits</span>
            </TabsTrigger>
            <TabsTrigger value="history" className="flex items-center gap-2">
              <History className="h-4 w-4" />
              <span>Usage History</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="subscription">
            <div className="grid gap-6">
              {subscription ? (
                <Card>
                  <CardHeader>
                    <CardTitle>Current Subscription</CardTitle>
                    <CardDescription>
                      Your current plan and subscription details
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <h3 className="text-lg font-semibold">
                            {subscription.pricing_plan?.name} Plan
                          </h3>
                          <p className="text-sm text-gray-500">
                            ${subscription.pricing_plan?.price}/month
                          </p>
                        </div>
                        <div>
                          <div className="flex justify-between">
                            <span className="text-sm font-medium">Status:</span>
                            <span
                              className={`text-sm ${
                                subscription.status === "active"
                                  ? "text-green-600"
                                  : "text-red-600"
                              }`}
                            >
                              {subscription.status.charAt(0).toUpperCase() +
                                subscription.status.slice(1)}
                            </span>
                          </div>
                          <div className="flex justify-between mt-1">
                            <span className="text-sm font-medium">
                              Next billing date:
                            </span>
                            <span className="text-sm">
                              {new Date(
                                subscription.current_period_end
                              ).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="pt-4 border-t">
                        <h4 className="font-medium mb-2">Features included:</h4>
                        <ul className="space-y-1">
                          {Object.entries(
                            subscription.pricing_plan?.features || {}
                          ).map(([key, value]) => (
                            <li
                              key={key}
                              className="text-sm flex gap-2 items-center"
                            >
                              <Zap className="h-3 w-3 text-blue-500" />
                              <span>{key.split("_").join(" ")}: </span>
                              <span className="font-medium">
                                {value.toString()}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="flex justify-end">
                    <Button 
                      variant="outline" 
                      onClick={() => {
                        const section = document.querySelector('[data-available-plans]');
                        section?.scrollIntoView({ behavior: 'smooth' });
                      }}
                    >
                      Change Plan
                    </Button>
                  </CardFooter>
                </Card>
              ) : (
                <Card>
                  <CardHeader>
                    <CardTitle>No Active Subscription</CardTitle>
                    <CardDescription>
                      Choose a subscription plan to get started
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p>You currently don't have an active subscription.</p>
                  </CardContent>
                </Card>
              )}

              <div data-available-plans>
                <h2 className="text-xl font-semibold mb-4">Available Plans</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {availablePlans.map((plan) => (
                    <Card
                      key={plan.id}
                      className={`${
                        subscription?.plan_id === plan.id
                          ? "border-blue-500 shadow-blue-100"
                          : ""
                      }`}
                    >
                      <CardHeader>
                        <CardTitle>{plan.name}</CardTitle>
                        <CardDescription>${plan.price}/month</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <ul className="space-y-1">
                          {Object.entries(plan.features).map(([key, value]) => (
                            <li
                              key={key}
                              className="text-sm flex gap-2 items-center"
                            >
                              <Zap className="h-3 w-3 text-blue-500" />
                              <span>{key.split("_").join(" ")}: </span>
                              <span className="font-medium">
                                {value.toString()}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </CardContent>
                      <CardFooter>
                        <Button
                          className="w-full"
                          onClick={() => handleSubscribe(plan.id)}
                          disabled={subscription?.plan_id === plan.id}
                        >
                          {subscription?.plan_id === plan.id
                            ? "Current Plan"
                            : subscription
                            ? "Switch to Plan"
                            : "Subscribe"}
                        </Button>
                      </CardFooter>
                    </Card>
                  ))}
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="credits">
            <Card>
              <CardHeader>
                <CardTitle>Credits</CardTitle>
                <CardDescription>
                  Your available credits and usage
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <div className="flex items-center gap-4">
                    <div className="bg-accent-blue/20 text-accent-blue p-4 rounded-full">
                      <Zap className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="text-2xl font-bold">
                        {subscription ? subscription.credits_remaining : 0}
                      </h3>
                      <p className="text-sm text-muted-foreground">Credits remaining</p>
                    </div>
                  </div>

                  {subscription && (
                    <div className="glass-panel-premium p-6 space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium text-foreground/80">Credits Usage</span>
                        <span className="text-sm text-accent-blue font-medium">
                          {subscription.credits_remaining} /{" "}
                          {subscription.pricing_plan?.credits}
                        </span>
                      </div>
                      <div className="relative h-2 w-full overflow-hidden rounded-full bg-muted/30">
                        <div
                          className="h-full rounded-full bg-gradient-primary transition-all duration-500 ease-in-out"
                          style={{
                            width: `${
                              (subscription.credits_remaining /
                                subscription.pricing_plan!.credits) *
                              100
                            }%`,
                          }}
                        />
                        <div className="absolute inset-0 bg-noise-pattern opacity-10" />
                      </div>
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>
                          {Math.round(
                            (subscription.credits_remaining /
                              subscription.pricing_plan!.credits) *
                              100
                          )}% remaining
                        </span>
                        <span>
                          {subscription.pricing_plan!.credits - subscription.credits_remaining} used
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="glass-panel p-6 space-y-4">
                    <h3 className="text-lg font-medium text-foreground">
                      Need more credits?
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      You can purchase additional credits or upgrade your plan to get more credits.
                    </p>
                    <div className="flex gap-4">
                      <Button 
                        className="bg-gradient-primary hover:opacity-90"
                        onClick={() => setBuyCreditsOpen(true)}
                      >
                        <Zap className="h-4 w-4 mr-2" />
                        Buy Credits
                      </Button>
                      <Button 
                        variant="outline" 
                        className="border-accent-blue/20 hover:border-accent-blue/40"
                        onClick={() => {
                          setActiveTab("subscription");
                          // Wait for tab switch to complete
                          setTimeout(() => {
                            const plansSection = document.querySelector('[data-available-plans]');
                            if (plansSection) {
                              plansSection.scrollIntoView({ behavior: 'smooth' });
                            }
                          }, 100);
                        }}
                      >
                        Upgrade Plan
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="history">
            <Card>
              <CardHeader>
                <CardTitle>Usage History</CardTitle>
                <CardDescription>Track your face swap usage</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableCaption>Your recent usage history</TableCaption>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Action</TableHead>
                      <TableHead>Credits Used</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {usageHistory.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={3} className="text-center">
                          No usage history found
                        </TableCell>
                      </TableRow>
                    ) : (
                      usageHistory.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell>
                            {new Date(item.date).toLocaleDateString()}
                          </TableCell>
                          <TableCell>{item.action}</TableCell>
                          <TableCell>{item.credits_used}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
      <BuyCreditsModal 
        open={buyCreditsOpen}
        onOpenChange={setBuyCreditsOpen}
        userId={session?.user.id || ""}
      />
    </div>
  );
}



