import React, { useState } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import {
  Lock,
  Settings,
  Image,
  CreditCard,
  AlertCircle,
  ChevronRight,
  Search,
  Terminal,
  Cpu,
} from "lucide-react";

const Documentation = () => {
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <div className="min-h-screen bg-gradient-dark flex flex-col">
      <Navbar />
      <div className="container mx-auto px-4 pt-32 pb-20 flex-grow">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold mb-6 text-gradient">
            Documentation
          </h1>
          <p className="text-xl text-foreground/80 max-w-2xl mx-auto">
            Learn how to use DeepFaceSwap AI effectively with our comprehensive guides
          </p>
        </div>

        {/* Search Bar */}
        <div className="max-w-2xl mx-auto mb-12">
          <div className="glass-panel flex items-center px-4 py-2 rounded-xl">
            <Search className="w-5 h-5 text-foreground/50 mr-2" />
            <input
              type="text"
              placeholder="Search documentation..."
              className="bg-transparent border-none outline-none w-full text-foreground/80"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {/* Quick Start Section */}
        <div className="glass-panel p-8 rounded-2xl mb-8">
          <h2 className="text-2xl font-semibold mb-6 flex items-center">
            <Terminal className="w-6 h-6 mr-2 text-accent-blue" />
            Quick Start Guide
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            <QuickStartCard
              step={1}
              title="Sign Up"
              description="Create an account and choose your subscription plan"
            />
            <QuickStartCard
              step={2}
              title="Upload Images"
              description="Upload source and target images for face swapping"
            />
            <QuickStartCard
              step={3}
              title="Process"
              description="Adjust settings and generate your face swap"
            />
          </div>
        </div>

        {/* Main Documentation Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          <DocSection
            icon={<Image className="w-6 h-6 text-accent-blue" />}
            title="Image Guidelines"
            items={[
              "Supported formats (JPG, PNG)",
              "Image quality requirements",
              "Face detection tips",
              "Multiple face handling"
            ]}
          />

          <DocSection
            icon={<Settings className="w-6 h-6 text-accent-purple" />}
            title="Advanced Settings"
            items={[
              "Face alignment options",
              "Color correction",
              "Expression matching",
              "Quality settings"
            ]}
          />



          <DocSection
            icon={<Lock className="w-6 h-6 text-emerald-500" />}
            title="Security"
            items={[
              "Data encryption",
              "Privacy measures",
              "Image retention policy",
              "GDPR compliance"
            ]}
          />

          <DocSection
            icon={<CreditCard className="w-6 h-6 text-amber-500" />}
            title="Billing & Credits"
            items={[
              "Subscription plans",
              "Credit system",
              "Payment methods",
              "Refund policy"
            ]}
          />

          <DocSection
            icon={<Cpu className="w-6 h-6 text-rose-500" />}
            title="Technical Specs"
            items={[
              "AI model details",
              "Processing times",
              "System requirements",
              "Output specifications"
            ]}
          />
        </div>

        {/* Troubleshooting Section */}
        <div className="glass-panel p-8 rounded-2xl mt-8">
          <h2 className="text-2xl font-semibold mb-6 flex items-center">
            <AlertCircle className="w-6 h-6 mr-2 text-accent-pink" />
            Common Issues & Solutions
          </h2>
          <div className="space-y-4">
            <TroubleshootingItem
              title="Face Not Detected"
              solution="Ensure the image has good lighting and the face is clearly visible. Try using a different angle or higher quality image."
            />
            <TroubleshootingItem
              title="Processing Failed"
              solution="Check if the image meets our size and format requirements. Ensure you have sufficient credits in your account."
            />
            <TroubleshootingItem
              title="Poor Quality Results"
              solution="Try adjusting the quality settings and enabling color correction. Use images with similar lighting conditions."
            />
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

interface QuickStartCardProps {
  step: number;
  title: string;
  description: string;
}

const QuickStartCard = ({ step, title, description }: QuickStartCardProps) => (
  <div className="bg-white/5 rounded-xl p-6 relative">
    <div className="absolute -top-3 -left-3 w-8 h-8 bg-accent-blue rounded-full flex items-center justify-center text-sm font-bold">
      {step}
    </div>
    <h3 className="text-lg font-semibold mb-2">{title}</h3>
    <p className="text-foreground/70">{description}</p>
  </div>
);

interface DocSectionProps {
  icon: React.ReactNode;
  title: string;
  items: string[];
}

const DocSection = ({ icon, title, items }: DocSectionProps) => (
  <div className="glass-panel p-6 rounded-xl">
    <div className="flex items-center mb-4">
      {icon}
      <h3 className="text-lg font-semibold ml-2">{title}</h3>
    </div>
    <ul className="space-y-2">
      {items.map((item, index) => (
        <li key={index} className="flex items-center text-foreground/70">
          <ChevronRight className="w-4 h-4 mr-2 text-foreground/50" />
          {item}
        </li>
      ))}
    </ul>
  </div>
);

interface TroubleshootingItemProps {
  title: string;
  solution: string;
}

const TroubleshootingItem = ({ title, solution }: TroubleshootingItemProps) => (
  <div className="bg-white/5 rounded-lg p-4">
    <h4 className="font-semibold mb-2 text-accent-pink">{title}</h4>
    <p className="text-foreground/70">{solution}</p>
  </div>
);

export default Documentation;

