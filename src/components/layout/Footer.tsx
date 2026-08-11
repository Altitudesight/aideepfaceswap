import React from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Users, Zap } from "lucide-react";

interface FooterLinkProps {
  href: string;
  children: React.ReactNode;
}

const FooterLink = ({ href, children }: FooterLinkProps) => {
  const navigate = useNavigate();
  const location = useLocation();

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    
    // Extract the hash part if href contains a hash
    const hash = href.includes('#') ? href.substring(href.indexOf('#')) : '';
    
    if (hash) {
      // If we're not on the home page, navigate home first
      if (location.pathname !== '/') {
        navigate('/');
        setTimeout(() => {
          const element = document.querySelector(hash);
          if (element) {
            element.scrollIntoView({ behavior: 'smooth' });
          }
        }, 100);
      } else {
        // If already on home page, just scroll
        const element = document.querySelector(hash);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth' });
        }
      }
    } else {
      // Regular link, just navigate
      navigate(href);
    }
  };

  return (
    <li>
      <Link
        to={href}
        onClick={handleClick}
        className="text-foreground/60 hover:text-foreground transition-colors"
      >
        {children}
      </Link>
    </li>
  );
};

export const Footer = () => {
  return (
    <footer className="bg-deep-blue py-12 border-t border-white/5">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div>
            <h3 className="text-xl font-bold mb-4 text-gradient">
              DeepFaceSwap AI
            </h3>
            <p className="text-foreground/60 mb-4">
              The most advanced AI face swapping technology for creative
              professionals and enthusiasts.
            </p>
          </div>

          <div>
            <h4 className="text-lg font-semibold mb-4">Product</h4>
            <ul className="space-y-2">
              <FooterLink href="/#features">Features</FooterLink>
              <FooterLink href="/#demo">Demo</FooterLink>
              <FooterLink href="/#pricing">Pricing</FooterLink>
              <FooterLink href="/#faq">FAQ</FooterLink>
            </ul>
          </div>

          <div>
            <h4 className="text-lg font-semibold mb-4">Resources</h4>
            <ul className="space-y-2">
              <FooterLink href="/support">Support</FooterLink>
              <FooterLink href="/docs">Documentation</FooterLink>
              <FooterLink href="/disclaimer">Disclaimer</FooterLink>
            </ul>
          </div>

          <div>
            <h4 className="text-lg font-semibold mb-4">Company</h4>
            <ul className="space-y-2">
              <FooterLink href="/about">About Us</FooterLink>
              <FooterLink href="/careers">Careers</FooterLink>
              <FooterLink href="/contact">Contact</FooterLink>
              <FooterLink href="/privacy">Privacy Policy</FooterLink>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/5 mt-12 pt-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <div className="flex items-center justify-center md:justify-start space-x-3">
              <Users className="w-5 h-5 text-accent-blue" />
              <span className="text-foreground/60">200+ Happy Users</span>
            </div>
            <div className="flex items-center justify-center md:justify-end space-x-3">
              <Zap className="w-5 h-5 text-accent-blue" />
              <span className="text-foreground/60">10M+ Images Processed</span>
            </div>
          </div>
          
          <div className="text-center text-foreground/60 text-sm">
            <p>© 2025 DeepFaceSwap AI. All rights reserved.</p>
            <p className="mt-2 text-foreground/40">
              Crafted with passion for the creative community 💫
            </p>
            <p className="mt-2 text-foreground/40">
              By using our service you agree to our{" "}
              <Link 
                to="/disclaimer" 
                className="text-accent-blue hover:underline"
                onClick={() => window.scrollTo(0, 0)}
              >
                ethical AI usage guidelines and disclaimer
              </Link>
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};










