import React from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Mail } from "lucide-react";

const Contact = () => {
  return (
    <div className="min-h-screen bg-gradient-dark flex flex-col">
      <Navbar />
      <div className="container mx-auto px-4 pt-32 pb-20 flex-grow">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-4xl font-bold mb-8 text-gradient">Contact Us</h1>

          <div className="glass-panel p-8 rounded-2xl space-y-8">
            <section>
              <p className="text-foreground/80 text-lg">
                We are a fully remote company with team members working from
                around the globe. While we don't maintain a physical office,
                we're always here to help you with any questions or concerns.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-2xl font-semibold">Get in Touch</h2>
              <div className="flex items-center space-x-3 text-foreground/80">
                <Mail className="w-5 h-5" />
                <a
                  href="mailto:admin@aideepfaceswap.com"
                  className="hover:text-foreground transition-colors"
                >
                  admin@aideepfaceswap.com
                </a>
              </div>
              <p className="text-foreground/80">
                We aim to respond to all inquiries within 24-48 business hours.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-2xl font-semibold">Support Hours</h2>
              <p className="text-foreground/80">
                Our support team is available Monday through Friday, 9:00 AM -
                5:00 PM UTC.
              </p>
            </section>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default Contact;
