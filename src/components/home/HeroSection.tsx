import React, { useEffect, useRef } from "react";
import { Button } from "@/components/ui/Button";
import { ChevronDown } from "lucide-react";
import FaceSwapTool from "@/components/ui/FaceSwapTool";

export const HeroSection = () => {
  const titleRef = useRef<HTMLHeadingElement>(null);

  // Text typing animation effect
  useEffect(() => {
    const titleElement = titleRef.current;
    if (!titleElement) return;

    const text = "Swap Faces with Anyone, Anywhere";  // Updated heading
    titleElement.innerHTML = "";

    let i = 0;
    const typeWriter = () => {
      if (i < text.length) {
        titleElement.innerHTML += text.charAt(i);
        i++;
        setTimeout(typeWriter, 50);
      }
    };

    setTimeout(typeWriter, 500);
  }, []);

  const scrollToFeatures = () => {
    document.getElementById("features")?.scrollIntoView({ behavior: "smooth" });
  };

  const scrollToPricing = () => {
    document.getElementById("pricing")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section className="relative min-h-screen pt-24 pb-16 flex flex-col justify-between noise-bg overflow-hidden">
      <div className="container mx-auto px-4 relative z-10 flex-1">
        {/* Floating elements */}
        <div className="absolute top-1/4 left-[10%] w-32 h-32 bg-accent-blue/20 rounded-full filter blur-3xl animate-float"></div>
        <div className="absolute bottom-1/4 right-[15%] w-40 h-40 bg-accent-purple/10 rounded-full filter blur-3xl animate-pulse-slow"></div>

        <div className="text-center mb-8 md:mb-16">
          <div className="inline-block px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-sm mb-5 animate-fade-in">
            <span className="bg-gradient-primary bg-clip-text text-transparent font-medium">
              The Future of Face Swapping Technology
            </span>
          </div>

          <h1
            ref={titleRef}
            className="text-3xl md:text-5xl lg:text-6xl font-bold mb-4 md:mb-6 text-white"
          ></h1>

          <p
            className="text-foreground/70 text-lg md:text-xl max-w-3xl mx-auto mb-8 md:mb-12 animate-slide-up opacity-0"
            style={{ animationDelay: "1.5s", animationFillMode: "forwards" }}
          >
            Create perfect face swaps in seconds using our advanced AI technology. 
            Simply upload two photos and watch the magic happen instantly.
          </p>

          <Button
            className="px-8 py-6 text-base font-medium shadow-glow bg-gradient-primary hover:opacity-90 transition-all relative group overflow-hidden animate-slide-up opacity-0"
            style={{ animationDelay: "1.8s", animationFillMode: "forwards" }}
            onClick={scrollToPricing}
          >
            <span className="relative z-10">Try It Now</span>
            <span className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-black/20 z-0"></span>
          </Button>
        </div>

        <div
          className="max-w-5xl mx-auto animate-slide-up opacity-0"
          style={{ animationDelay: "2s", animationFillMode: "forwards" }}
        >
          <FaceSwapTool />
        </div>
      </div>

      {/* Updated Discover More button */}
      <div className="w-full flex justify-center items-center pb-8">
        <button
          onClick={scrollToFeatures}
          className="group flex flex-col items-center gap-2 px-4 py-2 rounded-full transition-colors hover:bg-white/5"
        >
          <span className="text-sm text-foreground/60 group-hover:text-foreground transition-colors">
            Discover More
          </span>
          <ChevronDown
            size={20}
            className="text-foreground/60 group-hover:text-foreground animate-bounce"
          />
        </button>
      </div>
    </section>
  );
};

export default HeroSection;



