import React, { useEffect, useState } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { HeroSection } from "@/components/home/HeroSection";
import { DemoCarousel } from "@/components/home/DemoCarousel";
import { ParticleBackground } from "@/components/ui/ParticleBackground";
import { Button } from "@/components/ui/Button";
import {
  CheckCheck,
  Sparkles,
  Zap,
  Shield,
  Palette,
  BarChart3,
  UserPlus,
  ChevronDown,
} from "lucide-react";
import { useSession } from "@/providers/SessionProvider";
import { useNavigate } from "react-router-dom";
import { Link } from "react-router-dom";
import { Footer } from "@/components/layout/Footer";

const Index = () => {
  const { session } = useSession();
  const navigate = useNavigate();
  const [cursorPosition, setCursorPosition] = useState({ x: 0, y: 0 });

  // Custom cursor effect
  useEffect(() => {
    const moveCursor = (e: MouseEvent) => {
      setCursorPosition({ x: e.clientX, y: e.clientY });
    };

    window.addEventListener("mousemove", moveCursor);

    return () => {
      window.removeEventListener("mousemove", moveCursor);
    };
  }, []);

  return (
    <div className="min-h-screen bg-gradient-dark text-foreground relative">
      <ParticleBackground />
      <Navbar />

      {/* Custom cursor */}
      <div
        className="fixed pointer-events-none w-10 h-10 rounded-full opacity-70 border-2 border-accent-blue z-[9999] transition-all duration-100 ease-in-out"
        style={{
          left: `${cursorPosition.x}px`,
          top: `${cursorPosition.y}px`,
          transform: "translate(-50%, -50%)",
        }}
      />

      <HeroSection />

      {/* Features Section */}
      <section id="features" className="py-20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <div className="inline-block px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-sm mb-5">
              <span className="text-foreground/60">POWERFUL CAPABILITIES</span>
            </div>
            <h2 className="text-3xl md:text-4xl font-bold mb-4 text-gradient">
              Advanced Features
            </h2>
            <p className="text-foreground/70 text-lg max-w-3xl mx-auto">
              Experience the cutting-edge technology that powers our
              DeepFaceSwap AI platform.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <FeatureCard
              icon={<Sparkles className="text-accent-blue" size={24} />}
              title="High-Quality Results"
              description="Our advanced AI technology ensures photorealistic results with perfect lighting and skin tone matching."
            />
            <FeatureCard
              icon={<Zap className="text-accent-purple" size={24} />}
              title="Lightning Fast"
              description="Generate stunning face swaps in seconds, not minutes, with our optimized processing engine."
            />
            <FeatureCard
              icon={<Shield className="text-accent-pink" size={24} />}
              title="Secure & Private"
              description="Your images are processed securely and never stored unless you explicitly save them."
            />
            <FeatureCard
              icon={<Palette className="text-accent-blue" size={24} />}
              title="Style Controls"
              description="Fine-tune the results with advanced controls for expression, lighting, and style transfer."
            />
            <FeatureCard
              icon={<BarChart3 className="text-accent-purple" size={24} />}
              title="Usage Analytics"
              description="Track your usage patterns and results quality with detailed analytics dashboard."
            />
            <FeatureCard
              icon={<UserPlus className="text-accent-pink" size={24} />}
              title="Batch Processing"
              description="Process multiple face swaps at once with our efficient batch processing system."
            />
          </div>
        </div>
      </section>

      {/* Demo Section */}
      <section id="demo" className="relative py-20 overflow-hidden">
        {/* Gradient Background with Noise */}
        <div className="absolute inset-0 bg-gradient-to-b from-deep-blue-light/50 to-background noise-bg"></div>

        {/* Decorative Elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {/* Gradient Orbs */}
          <div className="absolute top-1/4 -left-[10%] w-[500px] h-[500px] bg-accent-blue/10 rounded-full filter blur-[128px]"></div>
          <div className="absolute bottom-1/3 -right-[20%] w-[600px] h-[600px] bg-accent-purple/10 rounded-full filter blur-[128px]"></div>

          {/* Optional: Add subtle grid pattern */}
          <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:radial-gradient(ellipse_50%_50%_at_50%_50%,black,transparent)]"></div>
        </div>

        {/* Content */}
        <div className="container mx-auto px-4 relative z-10">
          <div className="text-center mb-16">
            <div className="inline-block px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-sm mb-5 backdrop-blur-sm">
              <span className="text-foreground/60">SEE IT IN ACTION</span>
            </div>
            <h2 className="text-3xl md:text-4xl font-bold mb-4 text-gradient">
              Impressive Results
            </h2>
            <p className="text-foreground/70 text-lg max-w-3xl mx-auto">
              Browse through our gallery of amazing face swaps created using our
              AI technology.
            </p>
          </div>

          {/* Glass container for DemoCarousel */}
          <div className="glass-panel-dark backdrop-blur-xl border border-white/10 p-6 md:p-8 rounded-2xl shadow-2xl">
            <DemoCarousel />
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <div className="inline-block px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-sm mb-5">
              <span className="text-foreground/60">FLEXIBLE PLANS</span>
            </div>
            <h2 className="text-3xl md:text-4xl font-bold mb-4 text-gradient">
              Choose Your Plan
            </h2>
            <p className="text-foreground/70 text-lg max-w-3xl mx-auto">
              Select the perfect plan for your needs, from casual use to
              professional applications.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            <PricingCard
              title="Starter"
              price="$4.99"
              period="monthly"
              description="Perfect for casual users who want to try out our technology."
              features={[
                "50 Face Swaps",
                "High Quality Results",
                "Email Support",
                "Secure Processing"
              ]}
              buttonText={session ? "Get Started" : "Sign Up"}
              buttonAction={session ? undefined : () => navigate("/auth")}
              popular={false}
            />
            <PricingCard
              title="Professional"
              price="$24.99"
              period="monthly"
              description="Ideal for content creators and social media professionals."
              features={[
                "200 Face Swaps",
                "High Quality Results",
                "Priority Email Support",
                "Secure Processing"
              ]}
              buttonText={session ? "Get Started" : "Sign Up"}
              buttonAction={session ? undefined : () => navigate("/auth")}
              popular={true}
            />
            <PricingCard
              title="Enterprise"
              price="$79.99"
              period="monthly"
              description="For businesses and professional studios with high demands."
              features={[
                "1000 Face Swaps",
                "High Quality Results",
                "Dedicated Support",
                "Secure Processing"
              ]}
              buttonText={session ? "Get Started" : "Sign Up"}
              buttonAction={session ? undefined : () => navigate("/auth")}
              popular={false}
            />
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <div className="inline-block px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-sm mb-5">
              <span className="text-foreground/60">QUESTIONS & ANSWERS</span>
            </div>
            <h2 className="text-3xl md:text-4xl font-bold mb-4 text-gradient">
              Frequently Asked Questions
            </h2>
            <p className="text-foreground/70 text-lg max-w-3xl mx-auto">
              Find answers to common questions about our AI face swapping technology and service.
            </p>
          </div>

          <div className="max-w-3xl mx-auto space-y-4">
            <FAQItem
              question="How does the face swapping technology work?"
              answer="Our AI-powered technology uses advanced deep learning algorithms to analyze facial features and expressions to create seamless face swaps while preserving natural looks."
            />
            <FAQItem
              question="Is my data safe and secure?"
              answer="Yes, we take security seriously. All uploads are encrypted, processed securely, and automatically deleted after processing. We never store or share your images."
            />
            <FAQItem
              question="What image formats are supported?"
              answer="We support most common image formats including JPG and PNG. For best results, we recommend using clear, well-lit images where faces are clearly visible."
            />
            <FAQItem
              question="Can I swap multiple faces in one image?"
              answer="Currently each swap operation processes one face at a time. For group photos, run additional swaps as needed — each operation uses one credit."
            />
            <FAQItem
              question="How are credits calculated?"
              answer="One credit is consumed per face swap operation. If you run out of credits, you can buy a 50-credit pack or upgrade to a higher plan."
            />
            <FAQItem
              question="What's your refund policy?"
              answer="We offer a 7-day money-back guarantee on all subscription plans. If you're not satisfied with our service, contact our support team for a full refund."
            />
            <FAQItem
              question="How fast is the processing time?"
              answer="Most face swaps are completed within about a minute, depending on image size and server load."
            />
            <FAQItem
              question="What happens if I use all my monthly credits?"
              answer="Once you've used all your credits, you can buy a 50-credit pack for $12.99, upgrade to a higher plan, or wait for your next billing cycle."
            />
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

interface FeatureCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
}

const FeatureCard = ({ icon, title, description }: FeatureCardProps) => {
  return (
    <div className="glass-panel p-6 rounded-lg transition-transform hover:scale-[1.02] duration-300">
      <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center mb-4">
        {icon}
      </div>
      <h3 className="text-xl font-semibold mb-2">{title}</h3>
      <p className="text-foreground/70">{description}</p>
    </div>
  );
};

interface PricingCardProps {
  title: string;
  price: string;
  period: string;
  description: string;
  features: string[];
  buttonText: string;
  buttonAction?: () => void;
  popular: boolean;
}

const PricingCard = ({
  title,
  price,
  period,
  description,
  features,
  buttonText,
  buttonAction,
  popular,
}: PricingCardProps) => {
  return (
    <div
      className={`glass-panel p-6 rounded-lg relative ${
        popular ? "border-accent-blue shadow-glow scale-105 z-10" : ""
      }`}
    >
      {popular && (
        <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 px-4 py-1 bg-accent-blue rounded-full text-white text-sm font-medium">
          Most Popular
        </div>
      )}
      <h3 className="text-xl font-semibold mb-2">{title}</h3>
      <div className="mb-4">
        <span className="text-3xl font-bold">{price}</span>
        <span className="text-foreground/60">/{period}</span>
      </div>
      <p className="text-foreground/70 mb-6">{description}</p>
      <Button
        className={`w-full mb-6 ${
          popular
            ? "bg-gradient-primary hover:opacity-90"
            : "bg-white/10 hover:bg-white/15"
        }`}
        onClick={buttonAction}
      >
        {buttonText}
      </Button>
      <ul className="space-y-3">
        {features.map((feature, index) => (
          <li key={index} className="flex items-start">
            <CheckCheck
              size={18}
              className="text-accent-blue mt-0.5 mr-2 flex-shrink-0"
            />
            <span className="text-foreground/80">{feature}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

interface FAQItemProps {
  question: string;
  answer: string;
}

const FAQItem = ({ question, answer }: FAQItemProps) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="glass-panel p-4 rounded-lg">
      <button
        className="w-full flex justify-between items-center text-left"
        onClick={() => setIsOpen(!isOpen)}
      >
        <h3 className="text-lg font-semibold">{question}</h3>
        <ChevronDown
          size={20}
          className={`text-accent-blue transition-transform ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>
      <div
        className={`mt-2 text-foreground/70 overflow-hidden transition-all ${
          isOpen ? "max-h-96" : "max-h-0"
        }`}
      >
        <p className="py-2">{answer}</p>
      </div>
    </div>
  );
};

interface FooterLinkProps {
  href: string;
  children: React.ReactNode;
}

const FooterLink = ({ href, children }: FooterLinkProps) => {
  return (
    <li>
      <Link
        to={href.startsWith('#') ? href : href}
        className="text-foreground/60 hover:text-foreground transition-colors"
      >
        {children}
      </Link>
    </li>
  );
};

interface SocialLinkProps {
  href: string;
  label: string;
}

const SocialLink = ({ href, label }: SocialLinkProps) => {
  return (
    <a
      href={href}
      className="text-foreground/60 hover:text-foreground transition-colors"
      aria-label={label}
    >
      {label}
    </a>
  );
};

export default Index;







