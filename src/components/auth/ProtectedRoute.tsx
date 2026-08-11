import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useSession } from "@/providers/SessionProvider";

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { session, loading } = useSession();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !session) {
      navigate("/auth");
    }
  }, [session, loading, navigate]);

  if (loading) {
    return <div>Loading...</div>; // You can replace this with a proper loading component
  }

  return session ? <>{children}</> : null;
}
