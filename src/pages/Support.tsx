import React from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Mail, Clock, Globe, MessageCircle } from "lucide-react";

const Support = () => {
  return (
    <div className="min-h-screen bg-gradient-dark flex flex-col">
      <Navbar />
      <div className="container mx-auto px-4 pt-32 pb-20 flex-grow">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-4xl font-bold mb-8 text-gradient">Support</h1>

          <div className="glass-panel p-8 rounded-2xl space-y-8">
            {/* Main Support Info */}
            <section>
              <p className="text-foreground/80 text-lg">
                Our support team is here to help you with any questions or
                issues you may have with DeepFaceSwap AI. For fastest response,
                please email us with detailed information about your inquiry.
              </p>
            </section>

            {/* Contact Email */}
            <section className="space-y-4">
              <h2 className="text-2xl font-semibold">Contact Support</h2>
              <div className="flex items-center space-x-3 text-foreground/80">
                <Mail className="w-5 h-5" />
                <a
                  href="mailto:support@aideepfaceswap.com"
                  className="hover:text-foreground transition-colors"
                >
                  support@aideepfaceswap.com
                </a>
              </div>
            </section>

            {/* Support Hours */}
            <section className="space-y-4">
              <h2 className="text-2xl font-semibold">Support Hours</h2>
              <div className="flex items-start space-x-3 text-foreground/80">
                <Clock className="w-5 h-5 mt-1" />
                <div>
                  <p>Monday - Friday</p>
                  <p>9:00 AM - 5:00 PM UTC</p>
                  <p className="mt-2 text-sm">
                    We aim to respond to all inquiries within 24-48 business
                    hours.
                  </p>
                </div>
              </div>
            </section>

            {/* Priority Support */}
            <section className="space-y-4">
              <h2 className="text-2xl font-semibold">Priority Support</h2>
              <div className="flex items-start space-x-3 text-foreground/80">
                <MessageCircle className="w-5 h-5 mt-1" />
                <div>
                  <p>
                    Professional and Enterprise plan subscribers receive
                    priority support with faster response times and dedicated
                    assistance.
                  </p>
                </div>
              </div>
            </section>

            {/* Before Contacting */}
            <section className="space-y-4">
              <h2 className="text-2xl font-semibold">
                Before Contacting Support
              </h2>
              <div className="space-y-2 text-foreground/80">
                <p>To help us assist you better, please include:</p>
                <ul className="list-disc list-inside space-y-1 ml-4">
                  <li>Your account email address</li>
                  <li>Subscription plan type</li>
                  <li>Detailed description of your issue</li>
                  <li>Any relevant error messages</li>
                  <li>Steps to reproduce the issue</li>
                </ul>
              </div>
            </section>

            {/* Self-Help Resources */}
            <section className="space-y-4">
              <h2 className="text-2xl font-semibold">Self-Help Resources</h2>
              <div className="flex items-start space-x-3 text-foreground/80">
                <Globe className="w-5 h-5 mt-1" />
                <div>
                  <p>
                    Check our{" "}
                    <a
                      href="/documentation"
                      className="text-accent-blue hover:underline"
                    >
                      documentation
                    </a>{" "}
                    and{" "}
                    <a
                      href="/#faq"
                      className="text-accent-blue hover:underline"
                    >
                      FAQ
                    </a>{" "}
                    for immediate answers to common questions.
                  </p>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default Support;
