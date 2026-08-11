
import { lazy, Suspense, useEffect, useState } from "react";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { SessionProvider } from "@/providers/SessionProvider";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { AuthProvider } from '@/providers/AuthProvider';
import { supabase } from "@/integrations/supabase/client";
import About from "./pages/About";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import Contact from "./pages/Contact";
import Support from "./pages/Support";
import Careers from "./pages/Careers";
import Documentation from "./pages/Documentation";
import Tutorials from "./pages/Tutorials";

// Scroll to top component
const ScrollToTop = () => {
  const location = useLocation();
  
  useEffect(() => {
    // Only scroll to top if the new location doesn't have a hash
    if (!location.hash) {
      window.scrollTo(0, 0);
    }
  }, [location]);
  
  return null;
};

const queryClient = new QueryClient();

// Lazy load pages
const Index = lazy(() => import("./pages/Index"));
const Auth = lazy(() => import("./pages/Auth"));
const AdminDashboard = lazy(() => import("./pages/admin/Dashboard"));
const UserDashboard = lazy(() => import("./pages/user/Dashboard"));
const Checkout = lazy(() => import("./pages/Checkout"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Disclaimer = lazy(() => import("./pages/Disclaimer"));

const App = () => {
  const [scripts, setScripts] = useState<{ ga4_script: string; custom_head_scripts: string } | null>(null);

  useEffect(() => {
    const fetchScripts = async () => {
      const { data } = await supabase
        .from("site_settings")
        .select("ga4_script, custom_head_scripts")
        .single();

      if (!data) return;
      setScripts(data);

      const raw = `${data.ga4_script || ""}\n${data.custom_head_scripts || ""}`.trim();
      if (!raw) return;

      // Parse HTML snippets and append executable <script> tags
      const template = document.createElement("template");
      template.innerHTML = raw;

      template.content.childNodes.forEach((node) => {
        if (node.nodeName.toLowerCase() !== "script") {
          if (node.nodeType === Node.ELEMENT_NODE) {
            document.head.appendChild(node.cloneNode(true));
          }
          return;
        }

        const source = node as HTMLScriptElement;
        const script = document.createElement("script");
        for (const attr of Array.from(source.attributes)) {
          script.setAttribute(attr.name, attr.value);
        }
        if (source.textContent) {
          script.textContent = source.textContent;
        }
        document.head.appendChild(script);
      });
    };

    fetchScripts();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <SessionProvider>
          <TooltipProvider>
            <Suspense fallback={<LoadingSpinner />}>
              <Toaster />
              <BrowserRouter>
                <ScrollToTop />
                <Routes>
                  <Route path="/" element={<Index />} />
                  <Route path="/auth" element={<Auth />} />
                  <Route path="/about" element={<About />} />
                  <Route path="/privacy" element={<PrivacyPolicy />} />
                  <Route path="/contact" element={<Contact />} />
                  <Route path="/support" element={<Support />} />
                  <Route path="/careers" element={<Careers />} />
                  <Route path="/docs" element={<Documentation />} />
                  <Route path="/tutorials" element={<Tutorials />} />
                  <Route 
                    path="/admin" 
                    element={
                      <ProtectedRoute>
                        <AdminDashboard />
                      </ProtectedRoute>
                    } 
                  />
                  <Route 
                    path="/dashboard" 
                    element={
                      <ProtectedRoute>
                        <UserDashboard />
                      </ProtectedRoute>
                    } 
                  />
                  <Route 
                    path="/checkout" 
                    element={
                      <ProtectedRoute>
                        <Checkout />
                      </ProtectedRoute>
                    } 
                  />
                  <Route path="/disclaimer" element={<Disclaimer />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </BrowserRouter>
            </Suspense>
          </TooltipProvider>
        </SessionProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
};

export default App;





