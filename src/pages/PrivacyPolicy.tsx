import React from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

const PrivacyPolicy = () => {
  return (
    <div className="min-h-screen bg-gradient-dark flex flex-col">
      <Navbar />
      <div className="container mx-auto px-4 pt-32 pb-20 flex-grow">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl font-bold mb-8 text-gradient">
            Privacy Policy
          </h1>

          <div className="glass-panel p-8 rounded-2xl space-y-8">
            <section>
              <h2 className="text-2xl font-semibold mb-4">Introduction</h2>
              <p className="text-foreground/80">
                At DeepFaceSwap AI, we take your privacy seriously. This policy
                outlines how we collect, use, and protect your personal
                information when you use our services. Last updated: January
                2024.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4">
                Information We Collect
              </h2>
              <ul className="list-disc list-inside space-y-2 text-foreground/80">
                <li>Account information (email, name, password)</li>
                <li>
                  Payment information (processed securely through our payment
                  providers)
                </li>
                <li>Usage data (features used, processing history)</li>
                <li>Uploaded images (temporarily during processing)</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4">
                How We Use Your Data
              </h2>
              <ul className="list-disc list-inside space-y-2 text-foreground/80">
                <li>To provide and improve our face swapping services</li>
                <li>To process your payments and manage your subscription</li>
                <li>To communicate important updates and information</li>
                <li>To ensure the security of our platform</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4">Data Security</h2>
              <p className="text-foreground/80">
                We implement industry-standard security measures to protect your
                data:
              </p>
              <ul className="list-disc list-inside space-y-2 mt-2 text-foreground/80">
                <li>End-to-end encryption for all uploaded content</li>
                <li>Automatic deletion of processed images</li>
                <li>Secure payment processing</li>
                <li>Regular security audits and updates</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4">Your Rights</h2>
              <p className="text-foreground/80">You have the right to:</p>
              <ul className="list-disc list-inside space-y-2 mt-2 text-foreground/80">
                <li>Access your personal data</li>
                <li>Request data deletion</li>
                <li>Opt-out of marketing communications</li>
                <li>Export your data</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4">Contact Us</h2>
              <p className="text-foreground/80">
                If you have any questions about our privacy policy or data
                practices, please contact us at:
              </p>
              <p className="mt-2 text-foreground/80">
                Email: admin@aideepfaceswap.com
              </p>
            </section>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default PrivacyPolicy;
