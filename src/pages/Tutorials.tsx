import React, { useState } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import {
  Search,
  Filter,
  Clock,
  BookOpen,
  Star,
  ChevronRight,
} from "lucide-react";

interface Tutorial {
  id: number;
  title: string;
  description: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  duration: string;
  category: string;
  imageUrl: string;
}

const TUTORIALS: Tutorial[] = [
  {
    id: 1,
    title: "Getting Started with Face Swapping",
    description: "Learn the basics of using our AI face swapping technology.",
    difficulty: "Beginner",
    duration: "10 mins",
    category: "Basics",
    imageUrl: "/tutorials/getting-started.jpg",
  },
  {
    id: 2,
    title: "Advanced Face Expression Matching",
    description:
      "Master the art of matching facial expressions for perfect swaps.",
    difficulty: "Advanced",
    duration: "20 mins",
    category: "Advanced",
    imageUrl: "/tutorials/expressions.jpg",
  },
  {
    id: 3,
    title: "Batch Processing Multiple Images",
    description: "Learn how to efficiently process multiple images at once.",
    difficulty: "Intermediate",
    duration: "15 mins",
    category: "Productivity",
    imageUrl: "/tutorials/batch-processing.jpg",
  },
  {
    id: 4,
    title: "Lighting and Color Correction",
    description: "Perfect your results with advanced lighting adjustments.",
    difficulty: "Advanced",
    duration: "25 mins",
    category: "Advanced",
    imageUrl: "/tutorials/lighting.jpg",
  },
  {
    id: 5,
    title: "Best Practices for Image Selection",
    description: "Learn how to choose the best images for optimal results.",
    difficulty: "Beginner",
    duration: "12 mins",
    category: "Basics",
    imageUrl: "/tutorials/image-selection.jpg",
  },
  {
    id: 6,
    title: "Troubleshooting Common Issues",
    description: "Solutions to common face swapping challenges.",
    difficulty: "Intermediate",
    duration: "18 mins",
    category: "Support",
    imageUrl: "/tutorials/troubleshooting.jpg",
  },
];

const Tutorials = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>("All");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");

  const filteredTutorials = TUTORIALS.filter((tutorial) => {
    const matchesSearch =
      tutorial.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tutorial.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesDifficulty =
      selectedDifficulty === "All" ||
      tutorial.difficulty === selectedDifficulty;
    const matchesCategory =
      selectedCategory === "All" || tutorial.category === selectedCategory;

    return matchesSearch && matchesDifficulty && matchesCategory;
  });

  const difficulties = ["All", "Beginner", "Intermediate", "Advanced"];
  const categories = ["All", "Basics", "Advanced", "Productivity", "Support"];

  return (
    <div className="min-h-screen bg-gradient-dark flex flex-col">
      <Navbar />
      <div className="container mx-auto px-4 pt-32 pb-20 flex-grow">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-4 text-gradient">Tutorials</h1>
          <p className="text-xl text-foreground/70 max-w-2xl mx-auto">
            Learn how to master DeepFaceSwap AI with our comprehensive tutorials
          </p>
        </div>

        {/* Search and Filters */}
        <div className="glass-panel p-6 rounded-xl mb-8">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Search */}
            <div className="flex-grow">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-foreground/60 w-5 h-5" />
                <input
                  type="text"
                  placeholder="Search tutorials..."
                  className="w-full pl-10 pr-4 py-2 bg-white/5 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent-blue"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>

            {/* Difficulty Filter */}
            <div className="flex-shrink-0">
              <select
                className="bg-white/5 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-accent-blue"
                value={selectedDifficulty}
                onChange={(e) => setSelectedDifficulty(e.target.value)}
              >
                {difficulties.map((difficulty) => (
                  <option key={difficulty} value={difficulty}>
                    {difficulty}
                  </option>
                ))}
              </select>
            </div>

            {/* Category Filter */}
            <div className="flex-shrink-0">
              <select
                className="bg-white/5 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-accent-blue"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Tutorials Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTutorials.map((tutorial) => (
            <div
              key={tutorial.id}
              className="glass-panel p-6 rounded-xl hover:ring-2 hover:ring-accent-blue/50 transition-all"
            >
              <div className="relative aspect-video mb-4 rounded-lg overflow-hidden bg-white/5">
                {/* Placeholder for tutorial thumbnail */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <BookOpen className="w-12 h-12 text-accent-blue/50" />
                </div>
              </div>

              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center space-x-2">
                  <Clock className="w-4 h-4 text-accent-blue" />
                  <span className="text-sm text-foreground/60">
                    {tutorial.duration}
                  </span>
                </div>
                <span
                  className={`text-sm px-2 py-1 rounded-full ${
                    tutorial.difficulty === "Beginner"
                      ? "bg-green-500/20 text-green-400"
                      : tutorial.difficulty === "Intermediate"
                      ? "bg-yellow-500/20 text-yellow-400"
                      : "bg-red-500/20 text-red-400"
                  }`}
                >
                  {tutorial.difficulty}
                </span>
              </div>

              <h3 className="text-xl font-semibold mb-2">{tutorial.title}</h3>
              <p className="text-foreground/70 mb-4">{tutorial.description}</p>

              <button className="flex items-center text-accent-blue hover:text-accent-blue/80 transition-colors">
                Start Learning
                <ChevronRight className="w-4 h-4 ml-1" />
              </button>
            </div>
          ))}
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default Tutorials;
