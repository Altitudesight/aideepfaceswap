import React from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

const About = () => {
  return (
    <div className="min-h-screen bg-gradient-dark flex flex-col">
      <Navbar />
      <div className="container mx-auto px-4 pt-32 pb-20 flex-grow">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-4xl font-bold mb-8 text-gradient">
            About DeepFaceSwap AI
          </h1>

          <div className="glass-panel p-8 rounded-2xl space-y-6">
            <p className="text-lg text-foreground/80">
              Founded in 2023, DeepFaceSwap AI is at the forefront of facial
              transformation technology. We provide cutting-edge AI-powered face
              swapping solutions that are secure, efficient, and accessible to
              everyone.
            </p>

            <p className="text-lg text-foreground/80">
              Our mission is to democratize advanced AI technology while
              maintaining the highest standards of privacy and security. We
              serve a global community of content creators, professionals, and
              enthusiasts who trust our platform for their creative needs.
            </p>

            <div className="pt-4">
              <h2 className="text-2xl font-semibold mb-4">Our Core Values</h2>
              <ul className="list-disc list-inside space-y-2 text-foreground/80">
                <li>Innovation in AI Technology</li>
                <li>Unwavering Commitment to Privacy</li>
                <li>Superior User Experience</li>
                <li>Responsible AI Development</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default About;
