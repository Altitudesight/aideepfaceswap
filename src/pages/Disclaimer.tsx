import React from "react";
import { Shield, AlertTriangle, Check, X, Info } from "lucide-react";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";

const Disclaimer = () => {
  return (
    <div className="min-h-screen bg-deep-blue">
      <Navbar />
      <div className="pt-24 pb-16">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            {/* Header */}
            <div className="text-center mb-12">
              <h1 className="text-4xl font-bold mb-4 text-gradient">
                AI Face Swap Disclaimer
              </h1>
              <p className="text-xl text-foreground/70">
                Understanding Your Rights and Responsibilities
              </p>
            </div>

            {/* Main Content */}
            <div className="space-y-8">
              {/* Primary Notice */}
              <div className="glass-panel p-6 rounded-lg border border-accent-blue">
                <div className="flex items-start gap-4">
                  <Shield className="w-6 h-6 text-accent-blue flex-shrink-0 mt-1" />
                  <p className="text-lg text-foreground/80">
                    Our powerful AI face swap technology gives you creative freedom to transform images 
                    like never before. While we enable this cutting-edge capability, we expect users 
                    to maintain ethical standards. By using this tool, you agree not to create deceptive, 
                    unlawful, or harmful content. Your privacy matters - we guarantee zero storage or 
                    sharing of your uploaded images. Push creative boundaries responsibly.
                  </p>
                </div>
              </div>

              {/* Acceptable Use */}
              <section className="glass-panel p-6 rounded-lg">
                <h2 className="text-2xl font-semibold mb-4 text-gradient">Acceptable Use Cases</h2>
                <div className="grid gap-4">
                  {[
                    "Creative photography projects and artistic expressions",
                    "Professional headshot variations for personal use",
                    "Entertainment and humor content with clear disclaimers",
                    "Educational and demonstration purposes",
                    "Personal social media content with transparent labeling"
                  ].map((item, index) => (
                    <div key={index} className="flex items-center gap-3">
                      <Check className="w-5 h-5 text-green-500" />
                      <span className="text-foreground/80">{item}</span>
                    </div>
                  ))}
                </div>
              </section>

              {/* Prohibited Use */}
              <section className="glass-panel p-6 rounded-lg">
                <h2 className="text-2xl font-semibold mb-4 text-gradient">Prohibited Uses</h2>
                <div className="grid gap-4">
                  {[
                    "Creating deceptive content for fraud or impersonation",
                    "Generating explicit or adult content",
                    "Political manipulation or disinformation",
                    "Cyberbullying or harassment",
                    "Commercial use without proper attribution"
                  ].map((item, index) => (
                    <div key={index} className="flex items-center gap-3">
                      <X className="w-5 h-5 text-red-500" />
                      <span className="text-foreground/80">{item}</span>
                    </div>
                  ))}
                </div>
              </section>

              {/* Privacy & Security */}
              <section className="glass-panel p-6 rounded-lg">
                <h2 className="text-2xl font-semibold mb-4 text-gradient">Privacy & Security Guarantee</h2>
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <Info className="w-5 h-5 text-accent-blue flex-shrink-0 mt-1" />
                    <div>
                      <h3 className="font-semibold mb-2">Image Processing</h3>
                      <p className="text-foreground/80">
                        All images are processed in real-time and immediately deleted after processing. 
                        We maintain zero permanent storage of your uploaded content.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Info className="w-5 h-5 text-accent-blue flex-shrink-0 mt-1" />
                    <div>
                      <h3 className="font-semibold mb-2">Data Security</h3>
                      <p className="text-foreground/80">
                        We employ end-to-end encryption and secure processing protocols to ensure 
                        your data remains protected throughout the face swapping process.
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* Warning Box */}
              <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-6">
                <div className="flex items-start gap-4">
                  <AlertTriangle className="w-6 h-6 text-red-500 flex-shrink-0 mt-1" />
                  <div>
                    <h3 className="text-xl font-semibold mb-2 text-red-500">Important Notice</h3>
                    <p className="text-foreground/80">
                      Violation of these guidelines may result in immediate account termination and 
                      possible legal consequences. We actively monitor for misuse and cooperate with 
                      law enforcement when necessary.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default Disclaimer;