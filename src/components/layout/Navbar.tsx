
import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Menu, X, ChevronDown, Zap } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/providers/AuthProvider';
import { toast } from '@/components/ui/use-toast';
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/Sheet";

const CreditsIndicator = () => {
  const { user } = useAuth();
  const [credits, setCredits] = useState<number | null>(null);

  useEffect(() => {
    const fetchCredits = async () => {
      if (!user?.id) {
        setCredits(null);
        return;
      }

      try {
        const { data, error } = await supabase
          .from("user_subscriptions")
          .select("credits_remaining")
          .eq("user_id", user.id)
          .maybeSingle();

        if (error) throw error;
        setCredits(data?.credits_remaining ?? 0);
      } catch (error) {
        console.error("Error fetching credits:", error);
        setCredits(null);
      }
    };

    fetchCredits();
  }, [user]);

  if (!user || credits === null) return null;

  return (
    <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-accent-blue/10">
      <Zap size={14} className="text-accent-blue" />
      <span className="text-sm font-medium">{credits} credits</span>
    </div>
  );
};

export const Navbar = () => {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const checkAdminStatus = async () => {
      if (user) {
        const { data, error } = await supabase
          .from('admin_roles')
          .select('role')
          .eq('user_id', user.id)
          .single();

        if (!error && data) {
          setIsAdmin(true);
        }
      }
    };

    checkAdminStatus();
  }, [user]);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleLogout = async () => {
    try {
      await signOut();
      toast({
        title: "Logged out successfully",
        description: "Come back soon!",
      });
      navigate('/');
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to log out. Please try again.",
      });
    }
  };

  const renderAuthButtons = () => {
    if (user) {
      return (
        <div className="flex space-x-3">
          {isAdmin && (
            <Button 
              variant="outline" 
              className="border-accent-blue text-foreground hover:bg-accent-blue/20 transition-colors"
              onClick={() => navigate('/admin')}
            >
              Admin Dashboard
            </Button>
          )}
          <Button 
            variant="outline" 
            className="border-accent-blue text-foreground hover:bg-accent-blue/20 transition-colors"
            onClick={() => navigate('/dashboard')}
          >
            Dashboard
          </Button>
          <Button 
            className="bg-gradient-primary hover:opacity-90 transition-opacity"
            onClick={handleLogout}
          >
            Log Out
          </Button>
        </div>
      );
    }

    return (
      <div className="flex space-x-3">
        <Button 
          variant="outline" 
          className="border-accent-blue text-foreground hover:bg-accent-blue/20 transition-colors"
          onClick={() => navigate('/auth')}
        >
          Sign In
        </Button>
        <Button 
          className="bg-gradient-primary hover:opacity-90 transition-opacity"
          onClick={() => navigate('/auth')}
        >
          Get Started
        </Button>
      </div>
    );
  };

  const renderMobileMenu = () => (
    <div className={`md:hidden ${mobileMenuOpen ? 'block' : 'hidden'}`}>
      <div className="container mx-auto py-4">
        <div className="flex flex-col space-y-4">
          <CreditsIndicator />
          {user ? (
            <>
              {isAdmin && (
                <Button 
                  variant="outline" 
                  className="border-accent-blue text-foreground hover:bg-accent-blue/20 w-full transition-colors"
                  onClick={() => {
                    navigate('/admin');
                    setMobileMenuOpen(false);
                  }}
                >
                  Admin Dashboard
                </Button>
              )}
              <Button 
                variant="outline" 
                className="border-accent-blue text-foreground hover:bg-accent-blue/20 w-full transition-colors"
                onClick={() => {
                  navigate('/dashboard');
                  setMobileMenuOpen(false);
                }}
              >
                Dashboard
              </Button>
              <Button 
                className="bg-gradient-primary hover:opacity-90 w-full transition-opacity"
                onClick={() => {
                  handleLogout();
                  setMobileMenuOpen(false);
                }}
              >
                Log Out
              </Button>
            </>
          ) : (
            <>
              <Button 
                variant="outline" 
                className="border-accent-blue text-foreground hover:bg-accent-blue/20 w-full transition-colors"
                onClick={() => {
                  navigate('/auth');
                  setMobileMenuOpen(false);
                }}
              >
                Sign In
              </Button>
              <Button 
                className="bg-gradient-primary hover:opacity-90 w-full transition-opacity"
                onClick={() => {
                  navigate('/auth');
                  setMobileMenuOpen(false);
                }}
              >
                Get Started
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <nav className={`fixed top-0 left-0 w-full z-50 transition-all duration-300 ${
      scrolled ? 'glass-panel py-3' : 'bg-transparent py-5'
    }`}>
      <div className="container mx-auto flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center">
          <span className="text-xl md:text-2xl font-bold text-gradient">DeepFaceSwap AI</span>
        </Link>

        {/* Desktop Menu */}
        <div className="hidden md:flex items-center space-x-8">
          <CreditsIndicator />
          {renderAuthButtons()}
        </div>

        {/* Mobile Menu Toggle */}
        <button className="md:hidden text-foreground" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile Menu */}
      {renderMobileMenu()}
    </nav>
  );
};

interface NavLinkProps {
  href: string;
  children: React.ReactNode;
  mobile?: boolean;
  className?: string;
  onClick?: () => void;
}

const NavLink = ({ href, children, mobile, className, onClick }: NavLinkProps) => {
  return (
    <a
      href={href}
      onClick={onClick}
      className={`
        ${mobile ? 'text-base py-2' : 'text-sm'}
        ${className || ''}
        text-foreground/90 hover:text-foreground transition-colors relative
        after:absolute after:bottom-0 after:left-0 after:w-full after:h-0.5
        after:bg-accent-blue after:scale-x-0 hover:after:scale-x-100
        after:transition-transform after:duration-300 after:origin-left
      `}
    >
      {children}
    </a>
  );
};

export default Navbar;








