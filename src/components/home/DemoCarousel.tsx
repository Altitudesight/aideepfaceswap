import React, { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface DemoSlide {
  id: number;
  title: string;
  description: string;
  before: string;
  after: string;
}

const demoSlides: DemoSlide[] = [
  {
    id: 1,
    title: "Celebrity Transformations",
    description:
      "Transform your selfie with any celebrity's facial features while keeping your identity recognizable.",
    before: "/faces/swap1-after.png", // Swapped
    after: "/faces/swap1-before.jpg", // Swapped
  },
  {
    id: 2,
    title: "Professional Headshots",
    description:
      "Instantly create studio-quality headshots by swapping your face onto professional photography templates.",
    before: "/faces/swap2-after.png", // Swapped
    after: "/faces/swap2-before.jpg", // Swapped
  },
  {
    id: 3,
    title: "Historical Portraits",
    description:
      "See yourself as a historical figure with accurate period-specific details and styling.",
    before: "/faces/swap3-after.png", // Swapped
    after: "/faces/swap3-before.jpg", // Swapped
  },
];

export const DemoCarousel = () => {
  const [activeSlide, setActiveSlide] = useState(0);

  const nextSlide = () => {
    setActiveSlide((prev) => (prev === demoSlides.length - 1 ? 0 : prev + 1));
  };

  const prevSlide = () => {
    setActiveSlide((prev) => (prev === 0 ? demoSlides.length - 1 : prev - 1));
  };

  const goToSlide = (index: number) => {
    setActiveSlide(index);
  };

  // Auto advance slides every 5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      nextSlide();
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="glass-panel w-full overflow-hidden">
      <div className="p-6 md:p-8">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl md:text-2xl font-bold text-gradient">
            Amazing Transformations
          </h2>
          <div className="flex space-x-2">
            <Button
              variant="outline"
              size="icon"
              className="w-9 h-9 rounded-full border-white/20 bg-black/20 text-white hover:bg-black/40 hover:text-white"
              onClick={prevSlide}
            >
              <ChevronLeft className="h-5 w-5" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="w-9 h-9 rounded-full border-white/20 bg-black/20 text-white hover:bg-black/40 hover:text-white"
              onClick={nextSlide}
            >
              <ChevronRight className="h-5 w-5" />
            </Button>
          </div>
        </div>

        <div className="relative h-full">
          {demoSlides.map((slide, index) => (
            <div
              key={slide.id}
              className={`transition-opacity duration-500 ${
                index === activeSlide
                  ? "opacity-100 z-10 relative"
                  : "opacity-0 absolute inset-0 -z-10"
              }`}
            >
              <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
                {/* Left side: Description */}
                <div className="flex flex-col justify-center md:col-span-2">
                  <h3 className="text-xl md:text-2xl font-bold mb-3">
                    {slide.title}
                  </h3>
                  <p className="text-foreground/70 mb-6">{slide.description}</p>
                </div>

                {/* Right side: Side by side images */}
                <div className="md:col-span-3">
                  <div className="grid grid-cols-2 gap-4">
                    {/* Original Face */}
                    <div className="relative">
                      <div className="aspect-[3/4] rounded-lg overflow-hidden bg-black/80">
                        <img
                          src={slide.after}
                          alt={`Original Face - ${slide.title}`}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div className="absolute bottom-2 left-0 right-0 text-center">
                        <span className="px-3 py-1.5 rounded-full bg-black/50 text-white text-sm">
                          Original Face
                        </span>
                      </div>
                    </div>

                    {/* Face Swap Result */}
                    <div className="relative">
                      <div className="aspect-[3/4] rounded-lg overflow-hidden bg-black/80">
                        <img
                          src={slide.before}
                          alt={`Face Swap Result - ${slide.title}`}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div className="absolute bottom-2 left-0 right-0 text-center">
                        <span className="px-3 py-1.5 rounded-full bg-black/50 text-white text-sm">
                          Face Swap Result
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Slide indicators */}
        <div className="flex justify-center mt-6 space-x-2">
          {demoSlides.map((_, index) => (
            <button
              key={index}
              className={`w-3 h-3 rounded-full transition-colors ${
                index === activeSlide
                  ? "bg-accent-blue shadow-glow"
                  : "bg-white/20 hover:bg-white/40"
              }`}
              onClick={() => goToSlide(index)}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default DemoCarousel;
