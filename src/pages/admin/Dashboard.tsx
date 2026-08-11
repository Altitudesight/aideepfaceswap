import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/providers/SessionProvider";
import { Navbar } from "@/components/layout/Navbar";
import { Button } from "@/components/ui/Button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableCaption,
} from "@/components/ui/table";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/use-toast";
import PricingPlanForm from "@/components/admin/PricingPlanForm";
import PayPalSettingsForm from "@/components/admin/PayPalSettingsForm";
import CustomScriptsForm from "@/components/admin/CustomScriptsForm";
import {
  Edit,
  Trash,
  Users,
  CreditCard,
  Settings,
  DollarSign,
  TrendingUp,
  Package,
} from "lucide-react";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

interface AdminRole {
  role: string;
}

interface PricingPlan {
  id: string;
  name: string;
  tier: string;
  price: number;
  credits: number;
  features: Record<string, any>;
  is_active: boolean;
}

interface UserSubscription {
  id: string;
  email: string;
  plan_name: string;
  status: string;
  credits_remaining: number;
}

interface RevenueMetrics {
  totalRevenue: number;
  yearlyRevenue: number;
  totalUsers: number;
  activeSubscriptions: number;
}

interface PlanMetrics {
  planName: string;
  subscriberCount: number;
  revenue: number;
  percentageOfTotal: number;
}

interface RevenueByYear {
  [year: number]: number[];
}

interface AssignPlanDialogProps {
  userEmail: string;
  userId: string;
  currentPlan?: string;
  onAssign: (planId: string) => Promise<void>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface User {
  id: string;
  email: string;
  full_name?: string;
  created_at: string;
  subscription?: {
    plan_name: string;
    status: string;
    credits_remaining: number;
  };
}

export default function AdminDashboard() {
  const { session } = useSession();
  const navigate = useNavigate();
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [plans, setPlans] = useState<PricingPlan[]>([]);
  const [subscriptions, setSubscriptions] = useState<UserSubscription[]>([]);
  const [editingPlan, setEditingPlan] = useState<PricingPlan | null>(null);
  const [showPlanForm, setShowPlanForm] = useState(false);
  const [metrics, setMetrics] = useState<RevenueMetrics>({
    totalRevenue: 0,
    yearlyRevenue: 0,
    totalUsers: 0,
    activeSubscriptions: 0,
  });
  const [planMetrics, setPlanMetrics] = useState<PlanMetrics[]>([]);
  const [monthlyRevenue, setMonthlyRevenue] = useState<number[]>([]);
  const [selectedYear, setSelectedYear] = useState<number>(
    new Date().getFullYear()
  );
  const [availableYears, setAvailableYears] = useState<number[]>([]);
  const [revenueByYear, setRevenueByYear] = useState<RevenueByYear>({});
  const [assignPlanDialogOpen, setAssignPlanDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<{ id: string; email: string } | null>(null);
  const [users, setUsers] = useState<User[]>([]);

  useEffect(() => {
    const checkAdmin = async () => {
      if (!session) {
        navigate("/auth");
        return;
      }

      try {
        const { data, error } = await supabase
          .from("admin_roles")
          .select("role")
          .eq("user_id", session.user.id)
          .single();

        if (error) {
          throw error;
        }

        if (data) {
          setIsAdmin(true);
          fetchData();
        } else {
          toast({
            title: "Access Denied",
            description: "You don't have permission to access this page.",
            variant: "destructive",
          });
          navigate("/");
        }
      } catch (error: any) {
        console.error("Error checking admin status:", error);
        toast({
          title: "Error",
          description: error.message,
          variant: "destructive",
        });
        navigate("/");
      } finally {
        setIsLoading(false);
      }
    };

    checkAdmin();
  }, [session, navigate]);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      // Debug: Check if we're actually an admin
      const { data: adminCheck } = await supabase
        .from("admin_roles")
        .select("role")
        .eq("user_id", session?.user.id)
        .single();

      // Debug: Try to select without any joins first
      const { data: initialSubs, error: initialError } = await supabase
        .from("user_subscriptions")
        .select("*");

      // Fetch pricing plans
      const { data: plansData, error: plansError } = await supabase
        .from("pricing_plans")
        .select("*")
        .order("price", { ascending: true });

      if (plansError) throw plansError;
      setPlans(plansData || []);

      // Fetch subscriptions with plan details
      const { data: subsData, error: subsError } = await supabase
        .from("user_subscriptions")
        .select(`
          id,
          user_id,
          status,
          credits_remaining,
          pricing_plans (
            name
          )
        `);

      if (subsError) {
        console.error("Subscription fetch error:", subsError);
        throw subsError;
      }

      if (subsData && subsData.length > 0) {
        // Get user emails
        const { data: userData, error: userError } = await supabase
          .from("auth_users_view")
          .select("id, email")
          .in(
            "id",
            subsData.map((sub) => sub.user_id)
          );

        if (userError) {
          console.error("User data fetch error:", userError);
          throw userError;
        }

        // Create email map and format data
        const userEmailMap = Object.fromEntries(
          (userData || []).map((user) => [user.id, user.email])
        );

        const formattedSubs = subsData.map((sub) => ({
          id: sub.id,
          email: userEmailMap[sub.user_id] || "Unknown",
          plan_name: sub.pricing_plans?.name || "Unknown",
          status: sub.status,
          credits_remaining: sub.credits_remaining,
        }));

        setSubscriptions(formattedSubs);
      } else {
        setSubscriptions([]);
      }
    } catch (error: any) {
      console.error("Error in fetchData:", error);
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeletePlan = async (id: string) => {
    if (!confirm("Are you sure you want to delete this plan?")) return;

    try {
      const { error } = await supabase
        .from("pricing_plans")
        .delete()
        .eq("id", id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Plan deleted successfully",
      });

      fetchData();
    } catch (error: any) {
      console.error("Error deleting plan:", error);
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleEditPlan = (plan: PricingPlan) => {
    setEditingPlan(plan);
    setShowPlanForm(true);
  };

  const handleSavePlan = async (plan: PricingPlan) => {
    try {
      if (editingPlan?.id) {
        // Update existing plan
        const { error } = await supabase
          .from("pricing_plans")
          .update({
            name: plan.name,
            price: plan.price,
            credits: plan.credits,
            features: plan.features,
            is_active: plan.is_active,
          })
          .eq("id", editingPlan.id);

        if (error) throw error;

        toast({
          title: "Success",
          description: "Plan updated successfully",
        });
      } else {
        // Create new plan
        const { error } = await supabase.from("pricing_plans").insert({
          name: plan.name,
          tier: plan.tier,
          price: plan.price,
          credits: plan.credits,
          features: plan.features,
          is_active: plan.is_active,
        });

        if (error) throw error;

        toast({
          title: "Success",
          description: "Plan created successfully",
        });
      }

      setShowPlanForm(false);
      setEditingPlan(null);
      fetchData();
    } catch (error: any) {
      console.error("Error saving plan:", error);
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const fetchMetrics = async () => {
    try {
      // First, get list of admin user IDs to exclude
      const { data: adminUsers } = await supabase
        .from("admin_roles")
        .select("user_id");
      
      const adminUserIds = adminUsers?.map(admin => admin.user_id) || [];

      // Only proceed if we have admin IDs to filter
      if (adminUserIds.length > 0) {
        // Fetch total users (excluding admins)
        const { count: userCount } = await supabase
          .from("auth_users_view")
          .select("*", { count: "exact" })
          .filter('id', 'not.in', `(${adminUserIds})`);

        // Fetch active subscriptions
        const { data: subscriptionData } = await supabase
          .from("user_subscriptions")
          .select(
            `
            *,
            pricing_plans (
              name,
              price
            )
          `
          )
          .eq("status", "active")
          .filter('user_id', 'not.in', `(${adminUserIds})`)
          .order('created_at', { ascending: false });

        // Fetch revenue data
        const { data: revenueData } = await supabase
          .from("user_subscriptions")
          .select(
            `
            created_at,
            pricing_plans (price)
          `
          )
          .gte("created_at", "2024-01-01")
          .filter('user_id', 'not.in', `(${adminUserIds})`)
          .order('created_at', { ascending: false });

        // Calculate current metrics
        const currentYear = new Date().getFullYear();
        let totalRev = 0;
        let yearlyRev = 0;

        subscriptionData?.forEach((sub) => {
          const price = sub.pricing_plans?.price || 0;
          totalRev += price;

          const subYear = new Date(sub.created_at).getFullYear();
          if (subYear === currentYear) {
            yearlyRev += price;
          }
        });

        // Process revenue data by year
        const revenueByYear: Record<number, number[]> = {};
        const years = new Set<number>();

        revenueData?.forEach((sub) => {
          const year = new Date(sub.created_at).getFullYear();
          const month = new Date(sub.created_at).getMonth();
          
          years.add(year);
          
          if (!revenueByYear[year]) {
            revenueByYear[year] = Array(12).fill(0);
          }
          
          revenueByYear[year][month] += sub.pricing_plans?.price || 0;
        });

        setMetrics({
          totalRevenue: totalRev,
          yearlyRevenue: yearlyRev,
          totalUsers: userCount || 0,
          activeSubscriptions: subscriptionData?.length || 0,
        });

        setRevenueByYear(revenueByYear);
        setAvailableYears(Array.from(years).sort((a, b) => b - a));

        // Calculate plan metrics
        const planMetricsMap = new Map<string, {
          subscriberCount: number;
          revenue: number;
        }>();

        // Initialize metrics for each plan
        plans.forEach(plan => {
          planMetricsMap.set(plan.name, {
            subscriberCount: 0,
            revenue: 0
          });
        });

        // Calculate metrics from active subscriptions
        subscriptionData?.forEach(sub => {
          const planName = sub.pricing_plans?.name;
          if (planName) {
            const currentMetrics = planMetricsMap.get(planName) || {
              subscriberCount: 0,
              revenue: 0
            };
            
            currentMetrics.subscriberCount += 1;
            currentMetrics.revenue += sub.pricing_plans?.price || 0;
            
            planMetricsMap.set(planName, currentMetrics);
          }
        });

        // Calculate total revenue for percentage calculations
        const totalRevenue = Array.from(planMetricsMap.values())
          .reduce((sum, metrics) => sum + metrics.revenue, 0);

        // Convert to array format for display
        const planMetrics: PlanMetrics[] = Array.from(planMetricsMap.entries())
          .map(([planName, metrics]) => ({
            planName,
            subscriberCount: metrics.subscriberCount,
            revenue: metrics.revenue,
            percentageOfTotal: totalRevenue > 0 
              ? (metrics.revenue / totalRevenue) * 100 
              : 0
          }))
          .sort((a, b) => b.revenue - a.revenue); // Sort by revenue descending

        // Set the metrics in state
        setPlanMetrics(planMetrics);
      }
    } catch (error) {
      console.error("Error in fetchMetrics:", error);
      toast({
        title: "Error",
        description: "Failed to fetch metrics",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    if (isAdmin) {
      fetchMetrics();
    }
  }, [isAdmin]);

  const handleAssignPlan = async (planId: string) => {
    if (!selectedUser) return;

    const now = new Date();
    const thirtyDaysLater = new Date();
    thirtyDaysLater.setDate(now.getDate() + 30);

    const { data: planData } = await supabase
      .from("pricing_plans")
      .select("*")
      .eq("id", planId)
      .single();

    const subscriptionData = {
      user_id: selectedUser.id,
      plan_id: planId,
      status: "active",
      credits_remaining: planData?.credits,
      current_period_start: now.toISOString(),
      current_period_end: thirtyDaysLater.toISOString(),
      updated_at: now.toISOString(),
    };

    const { error } = await supabase
      .from("user_subscriptions")
      .upsert(subscriptionData);

    if (error) throw error;

    toast({
      title: "Success",
      description: "Plan assigned successfully",
    });

    // Refresh both users and subscriptions data
    fetchData();
    fetchUsers();
  };

  const fetchUsers = async () => {
    try {
      // First, get list of admin user IDs to exclude
      const { data: adminUsers } = await supabase
        .from("admin_roles")
        .select("user_id");
      
      const adminUserIds = adminUsers?.map(admin => admin.user_id) || [];

      // Fetch all users except admins
      const { data: userData, error: userError } = await supabase
        .from("auth_users_view")
        .select(`
          id,
          email
        `)
        .filter('id', 'not.in', `(${adminUserIds})`);

      if (userError) throw userError;

      // Fetch profiles for full names and created_at
      const { data: profilesData } = await supabase
        .from("profiles")
        .select("id, full_name, created_at")
        .in(
          "id",
          userData?.map((user) => user.id) || []
        );

      // Fetch subscriptions
      const { data: subscriptionsData } = await supabase
        .from("user_subscriptions")
        .select(`
          user_id,
          status,
          credits_remaining,
          pricing_plans (
            name
          )
        `)
        .in(
          "user_id",
          userData?.map((user) => user.id) || []
        );

      // Create maps for easier lookup
      const profileMap = Object.fromEntries(
        (profilesData || []).map((profile) => [profile.id, profile])
      );

      const subscriptionMap = Object.fromEntries(
        (subscriptionsData || []).map((sub) => [sub.user_id, sub])
      );

      // Combine all data
      const formattedUsers = (userData || []).map((user) => ({
        id: user.id,
        email: user.email,
        created_at: profileMap[user.id]?.created_at || new Date().toISOString(),
        full_name: profileMap[user.id]?.full_name,
        subscription: subscriptionMap[user.id] ? {
          plan_name: subscriptionMap[user.id].pricing_plans?.name || 'N/A',
          status: subscriptionMap[user.id].status,
          credits_remaining: subscriptionMap[user.id].credits_remaining
        } : undefined
      }));

      setUsers(formattedUsers);
    } catch (error) {
      console.error("Error fetching users:", error);
      toast({
        title: "Error",
        description: "Failed to fetch users",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    if (isAdmin) {
      fetchMetrics();
      fetchUsers();
    }
  }, [isAdmin]);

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
        <h1 className="text-3xl font-bold mb-8">Admin Dashboard</h1>

        <Tabs defaultValue="analytics">
          <TabsList className="mb-6">
            <TabsTrigger value="analytics" className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              <span>Analytics</span>
            </TabsTrigger>
            <TabsTrigger value="users" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              <span>Users</span>
            </TabsTrigger>
            <TabsTrigger value="plans" className="flex items-center gap-2">
              <CreditCard className="h-4 w-4" />
              <span>Pricing Plans</span>
            </TabsTrigger>
            <TabsTrigger value="subscriptions" className="flex items-center gap-2">
              <Package className="h-4 w-4" />
              <span>Subscriptions</span>
            </TabsTrigger>
            <TabsTrigger value="settings" className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              <span>Settings</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="users">
            <Card>
              <CardHeader>
                <CardTitle>All Users</CardTitle>
                <CardDescription>Manage all registered users</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Email</TableHead>
                      <TableHead>Full Name</TableHead>
                      <TableHead>Registered</TableHead>
                      <TableHead>Current Plan</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Credits</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell className="font-medium">{user.email}</TableCell>
                        <TableCell>{user.full_name || 'N/A'}</TableCell>
                        <TableCell>{new Date(user.created_at).toLocaleDateString()}</TableCell>
                        <TableCell>{user.subscription?.plan_name || 'No Plan'}</TableCell>
                        <TableCell>
                          {user.subscription ? (
                            <span
                              className={`px-2 py-1 rounded-full text-xs ${
                                user.subscription.status === "active"
                                  ? "bg-green-100 text-green-800"
                                  : user.subscription.status === "trial"
                                  ? "bg-blue-100 text-blue-800"
                                  : "bg-red-100 text-red-800"
                              }`}
                            >
                              {user.subscription.status}
                            </span>
                          ) : (
                            <span className="px-2 py-1 rounded-full text-xs bg-gray-100 text-gray-800">
                              No Subscription
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          {user.subscription?.credits_remaining ?? 'N/A'}
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedUser({ id: user.id, email: user.email });
                              setAssignPlanDialogOpen(true);
                            }}
                          >
                            {user.subscription ? 'Change Plan' : 'Assign Plan'}
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analytics">
            <div className="space-y-6">
              {/* Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                      Total Revenue
                    </CardTitle>
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      ${metrics.totalRevenue}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Lifetime revenue
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                      Year Revenue
                    </CardTitle>
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      ${metrics.yearlyRevenue}
                    </div>
                    <p className="text-xs text-muted-foreground">This year</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                      Total Users
                    </CardTitle>
                    <Users className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {metrics.totalUsers}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      All registered users
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                      Active Subscriptions
                    </CardTitle>
                    <Package className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {metrics.activeSubscriptions}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Current subscribers
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Revenue Chart */}
              <Card>
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <div>
                      <CardTitle>Monthly Revenue</CardTitle>
                      <CardDescription>
                        Revenue breakdown for {selectedYear}
                      </CardDescription>
                    </div>
                    <select
                      value={selectedYear}
                      onChange={(e) => setSelectedYear(Number(e.target.value))}
                      className="bg-background text-foreground border-input h-9 rounded-md border px-3 py-1 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring"
                    >
                      {availableYears.map((year) => (
                        <option key={year} value={year}>
                          {year}
                        </option>
                      ))}
                    </select>
                  </div>
                </CardHeader>
                <CardContent>
                  <Bar
                    data={{
                      labels: [
                        "Jan",
                        "Feb",
                        "Mar",
                        "Apr",
                        "May",
                        "Jun",
                        "Jul",
                        "Aug",
                        "Sep",
                        "Oct",
                        "Nov",
                        "Dec",
                      ],
                      datasets: [
                        {
                          label: "Revenue",
                          data:
                            revenueByYear[selectedYear] || Array(12).fill(0),
                          backgroundColor: "rgba(59, 130, 246, 0.5)",
                          borderColor: "rgb(59, 130, 246)",
                          borderWidth: 1,
                        },
                      ],
                    }}
                    options={{
                      responsive: true,
                      plugins: {
                        legend: {
                          position: "top" as const,
                        },
                        title: {
                          display: false,
                        },
                      },
                    }}
                  />
                </CardContent>
              </Card>

              {/* Plan Breakdown */}
              <Card>
                <CardHeader>
                  <CardTitle>Subscription Plans Breakdown</CardTitle>
                  <CardDescription>
                    Revenue and subscribers by plan
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Plan</TableHead>
                        <TableHead>Subscribers</TableHead>
                        <TableHead>Revenue</TableHead>
                        <TableHead>% of Total</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {planMetrics.map((plan) => (
                        <TableRow key={plan.planName}>
                          <TableCell className="font-medium">
                            {plan.planName}
                          </TableCell>
                          <TableCell>{plan.subscriberCount}</TableCell>
                          <TableCell>${plan.revenue}</TableCell>
                          <TableCell>
                            {plan.percentageOfTotal.toFixed(1)}%
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="plans">
            <Card>
              <CardHeader>
                <CardTitle>Pricing Plans</CardTitle>
                <CardDescription>
                  Manage your subscription plans
                </CardDescription>
                <Button
                  onClick={() => {
                    setEditingPlan(null);
                    setShowPlanForm(true);
                  }}
                >
                  Add New Plan
                </Button>
              </CardHeader>
              <CardContent>
                {showPlanForm ? (
                  <PricingPlanForm
                    plan={editingPlan}
                    onSave={handleSavePlan}
                    onCancel={() => {
                      setShowPlanForm(false);
                      setEditingPlan(null);
                    }}
                  />
                ) : (
                  <Table>
                    <TableCaption>List of all pricing plans</TableCaption>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Tier</TableHead>
                        <TableHead>Price</TableHead>
                        <TableHead>Credits</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {plans.map((plan) => (
                        <TableRow key={plan.id}>
                          <TableCell className="font-medium">
                            {plan.name}
                          </TableCell>
                          <TableCell>{plan.tier}</TableCell>
                          <TableCell>${plan.price}</TableCell>
                          <TableCell>
                            {typeof plan.credits === "number"
                              ? plan.credits
                              : "Unlimited"}
                          </TableCell>
                          <TableCell>
                            <span
                              className={`px-2 py-1 rounded-full text-xs ${
                                plan.is_active
                                  ? "bg-green-100 text-green-800"
                                  : "bg-red-100 text-red-800"
                              }`}
                            >
                              {plan.is_active ? "Active" : "Inactive"}
                            </span>
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleEditPlan(plan)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleDeletePlan(plan.id)}
                              >
                                <Trash className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="subscriptions">
            <Card>
              <CardHeader>
                <CardTitle>User Subscriptions</CardTitle>
                <CardDescription>
                  Active subscriptions and usage
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableCaption>List of all user subscriptions</TableCaption>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User Email</TableHead>
                      <TableHead>Plan</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Credits Remaining</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {subscriptions.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center">
                          No subscriptions found
                        </TableCell>
                      </TableRow>
                    ) : (
                      subscriptions.map((sub) => (
                        <TableRow key={sub.id}>
                          <TableCell className="font-medium">
                            {sub.email}
                          </TableCell>
                          <TableCell>{sub.plan_name}</TableCell>
                          <TableCell>
                            <span
                              className={`px-2 py-1 rounded-full text-xs ${
                                sub.status === "active"
                                  ? "bg-green-100 text-green-800"
                                  : sub.status === "trial"
                                  ? "bg-blue-100 text-blue-800"
                                  : "bg-red-100 text-red-800"
                              }`}
                            >
                              {sub.status}
                            </span>
                          </TableCell>
                          <TableCell>{sub.credits_remaining}</TableCell>
                          <TableCell>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedUser({ id: sub.user_id, email: sub.email });
                                setAssignPlanDialogOpen(true);
                              }}
                            >
                              Assign Plan
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settings">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Payment Settings</CardTitle>
                  <CardDescription>
                    Configure your payment gateway
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <PayPalSettingsForm />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Custom Scripts</CardTitle>
                  <CardDescription>
                    Manage custom JavaScript and tracking codes
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <CustomScriptsForm />
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
      {selectedUser && (
        <AssignPlanDialog
          userEmail={selectedUser.email}
          userId={selectedUser.user_id}
          currentPlan={subscriptions.find(s => s.user_id === selectedUser.id)?.plan_name}
          onAssign={handleAssignPlan}
          open={assignPlanDialogOpen}
          onOpenChange={setAssignPlanDialogOpen}
        />
      )}
    </div>
  );
}

function AssignPlanDialog({ userEmail, userId, currentPlan, onAssign, open, onOpenChange }: AssignPlanDialogProps) {
  const [selectedPlan, setSelectedPlan] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const [availablePlans, setAvailablePlans] = useState<PricingPlan[]>([]);

  useEffect(() => {
    const fetchPlans = async () => {
      const { data } = await supabase
        .from("pricing_plans")
        .select("*")
        .eq("is_active", true)
        .order("price", { ascending: true });
      setAvailablePlans(data || []);
    };
    fetchPlans();
  }, []);

  const handleAssign = async () => {
    if (!selectedPlan) return;
    setIsLoading(true);
    try {
      await onAssign(selectedPlan);
      onOpenChange(false);
    } catch (error) {
      console.error("Error assigning plan:", error);
      toast({
        title: "Error",
        description: "Failed to assign plan",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Assign Plan to {userEmail}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Select Plan</Label>
            <Select value={selectedPlan} onValueChange={setSelectedPlan}>
              <SelectTrigger>
                <SelectValue placeholder="Select a plan" />
              </SelectTrigger>
              <SelectContent>
                {availablePlans.map((plan) => (
                  <SelectItem key={plan.id} value={plan.id}>
                    {plan.name} (${plan.price}/month)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button 
            onClick={handleAssign} 
            disabled={!selectedPlan || isLoading}
            className="w-full"
          >
            {isLoading ? "Assigning..." : "Assign Plan"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
