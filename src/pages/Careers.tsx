import React from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import {
  Mail,
  Globe,
  Briefcase,
  ChevronRight,
  Zap,
  Brain,
  Code,
  Server,
} from "lucide-react";

const Careers = () => {
  return (
    <div className="min-h-screen bg-gradient-dark flex flex-col">
      <Navbar />
      <div className="container mx-auto px-4 pt-32 pb-20 flex-grow">
        {/* Hero Section */}
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-5xl font-bold mb-6 text-gradient">
            Join Our Team
          </h1>
          <p className="text-xl text-foreground/80 max-w-2xl mx-auto">
            Help us shape the future of AI-powered face swapping technology
          </p>
          <div className="flex items-center justify-center mt-6 space-x-2 text-foreground/70">
            <Globe className="w-5 h-5" />
            <span>100% Remote Worldwide</span>
          </div>
        </div>

        {/* Culture Section */}
        <div className="glass-panel p-8 rounded-2xl mb-16">
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="bg-accent-blue/10 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4">
                <Zap className="w-6 h-6 text-accent-blue" />
              </div>
              <h3 className="font-semibold mb-2">Fast-Paced Innovation</h3>
              <p className="text-foreground/70">
                Work on cutting-edge AI technology that pushes boundaries
              </p>
            </div>
            <div className="text-center">
              <div className="bg-accent-purple/10 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4">
                <Globe className="w-6 h-6 text-accent-purple" />
              </div>
              <h3 className="font-semibold mb-2">Remote-First Culture</h3>
              <p className="text-foreground/70">
                Work from anywhere in the world with flexible hours
              </p>
            </div>
            <div className="text-center">
              <div className="bg-accent-pink/10 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4">
                <Briefcase className="w-6 h-6 text-accent-pink" />
              </div>
              <h3 className="font-semibold mb-2">Competitive Benefits</h3>
              <p className="text-foreground/70">
                Excellent compensation and comprehensive benefits package
              </p>
            </div>
          </div>
        </div>

        {/* Open Positions */}
        <h2 className="text-3xl font-bold mb-8 text-gradient">
          Open Positions
        </h2>
        <div className="space-y-6">
          <JobCard
            icon={<Brain className="w-6 h-6" />}
            title="Senior AI Research Engineer"
            description="Lead research and development of advanced face swapping algorithms and deep learning models."
            requirements={[
              "Ph.D. or M.Sc. in Computer Science, AI, or related field",
              "5+ years of experience with deep learning and computer vision",
              "Strong background in GANs and face recognition technologies",
              "Published research in top-tier conferences (CVPR, ICCV, etc.)",
            ]}
            color="blue"
          />

          <JobCard
            icon={<Code className="w-6 h-6" />}
            title="Full Stack AI Engineer"
            description="Build and maintain the core AI infrastructure, including model deployment and API development."
            requirements={[
              "4+ years of experience in full-stack development",
              "Strong Python skills and experience with PyTorch or TensorFlow",
              "Experience with model optimization and deployment",
              "Knowledge of modern web technologies (React, Node.js)",
            ]}
            color="purple"
          />

          <JobCard
            icon={<Zap className="w-6 h-6" />}
            title="Computer Vision Engineer"
            description="Develop and optimize computer vision algorithms for face detection and processing pipelines."
            requirements={[
              "3+ years of experience in computer vision",
              "Strong background in image processing and OpenCV",
              "Experience with deep learning frameworks",
              "Knowledge of optimization techniques for real-time processing",
            ]}
            color="pink"
          />

          <JobCard
            icon={<Server className="w-6 h-6" />}
            title="ML Infrastructure Engineer"
            description="Design and maintain scalable infrastructure for AI model training and deployment."
            requirements={[
              "4+ years of experience in MLOps or infrastructure engineering",
              "Experience with cloud platforms (AWS, GCP)",
              "Knowledge of containerization and orchestration",
              "Strong background in distributed systems",
            ]}
            color="green"
          />
        </div>

        {/* How to Apply Section */}
        <div className="glass-panel p-8 rounded-2xl mt-12">
          <div className="max-w-2xl mx-auto text-center">
            <h2 className="text-2xl font-semibold mb-6">How to Apply</h2>
            <p className="text-foreground/80 mb-6">
              Ready to join us? Send your application including your resume,
              cover letter, and relevant portfolio to:
            </p>
            <a
              href="mailto:jobs@aideepfaceswap.com"
              className="inline-flex items-center justify-center space-x-2 px-6 py-3 rounded-full bg-accent-blue/20 hover:bg-accent-blue/30 transition-colors"
            >
              <Mail className="w-5 h-5 text-accent-blue" />
              <span className="text-accent-blue font-medium">
                jobs@aideepfaceswap.com
              </span>
            </a>
            <p className="text-foreground/60 mt-6 text-sm">
              Please include the position you're applying for in the subject
              line
            </p>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

interface JobCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  requirements: string[];
  color: "blue" | "purple" | "pink" | "green";
}

const JobCard = ({
  icon,
  title,
  description,
  requirements,
  color,
}: JobCardProps) => {
  const colorClasses = {
    blue: "bg-accent-blue/10 text-accent-blue",
    purple: "bg-accent-purple/10 text-accent-purple",
    pink: "bg-accent-pink/10 text-accent-pink",
    green: "bg-emerald-500/10 text-emerald-500",
  };

  return (
    <div className="glass-panel p-6 rounded-xl hover:shadow-lg transition-shadow">
      <div className="flex items-start space-x-4">
        <div className={`${colorClasses[color]} p-3 rounded-lg`}>{icon}</div>
        <div className="flex-grow">
          <h3 className="text-xl font-semibold mb-2">{title}</h3>
          <p className="text-foreground/80 mb-4">{description}</p>
          <div className="space-y-2">
            {requirements.map((req, index) => (
              <div key={index} className="flex items-center space-x-2">
                <ChevronRight className="w-4 h-4 text-foreground/50" />
                <span className="text-foreground/70">{req}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Careers;
