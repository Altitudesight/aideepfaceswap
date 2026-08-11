import { useLocation, Link } from "react-router-dom";
import { useEffect } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Home, ArrowLeft, Search } from "lucide-react";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname
    );
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-gradient-dark flex flex-col">
      <Navbar />
      <div className="flex-grow container mx-auto px-4 flex items-center justify-center">
        <div className="max-w-2xl mx-auto text-center">
          {/* 404 Illustration/Animation */}
          <div className="mb-8 select-none">
            <div className="text-[150px] font-bold leading-none bg-clip-text text-transparent bg-gradient-to-r from-accent-blue to-accent-pink">
              404
            </div>
          </div>

          {/* Error Message */}
          <h1 className="text-3xl font-bold mb-4 text-gradient">
            Oops! Page Not Found
          </h1>
          <p className="text-xl text-foreground/80 mb-8">
            The page you're looking for doesn't exist or has been moved.
          </p>

          {/* Helpful Links */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/"
              className="flex items-center gap-2 px-6 py-3 rounded-full bg-accent-blue hover:bg-accent-blue/90 transition-colors"
            >
              <Home className="w-5 h-5" />
              <span>Back to Home</span>
            </Link>
            
            <Link
              to="/support"
              className="flex items-center gap-2 px-6 py-3 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
            >
              <Search className="w-5 h-5" />
              <span>Visit Help Center</span>
            </Link>
          </div>

          {/* Current Path Info */}
          <div className="mt-12 p-4 rounded-lg bg-white/5 inline-block">
            <p className="text-sm text-foreground/60">
              Attempted path: <code className="text-accent-pink">{location.pathname}</code>
            </p>
          </div>

          {/* Quick Links */}
          <div className="mt-12">
            <p className="text-foreground/60 mb-4">You might be looking for:</p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link
                to="/documentation"
                className="text-accent-blue hover:underline"
              >
                Documentation
              </Link>
              <Link
                to="/#features"
                className="text-accent-blue hover:underline"
              >
                Features
              </Link>
              <Link
                to="/#pricing"
                className="text-accent-blue hover:underline"
              >
                Pricing
              </Link>
              <Link
                to="/contact"
                className="text-accent-blue hover:underline"
              >
                Contact
              </Link>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default NotFound;

