import React, { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { Upload, ArrowRightLeft, X, Image, RotateCw } from "lucide-react";
import { toast } from "sonner";
import { useSession } from "@/providers/SessionProvider";
import { supabase } from "@/integrations/supabase/client";

async function performFaceSwap(
  sourceImage: string,
  targetImage: string,
  accessToken: string
): Promise<string> {
  try {
    const sourceBase64 = sourceImage.includes("base64,")
      ? sourceImage.split("base64,")[1]
      : sourceImage;
    const targetBase64 = targetImage.includes("base64,")
      ? targetImage.split("base64,")[1]
      : targetImage;

    const response = await fetch(
      `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/faceswap`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
          apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
        },
        body: JSON.stringify({
          source: sourceBase64,
          target: targetBase64,
        }),
      }
    );

    const text = await response.text();
    let data: { result?: string; error?: string } = {};
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(
        text === "Internal server error"
          ? "Internal server error from face swap service"
          : `Server returned invalid JSON: ${text}`
      );
    }

    if (!response.ok || data.error) {
      throw new Error(data.error || `HTTP error! status: ${response.status}`);
    }

    if (!data.result) {
      throw new Error("Face swap returned no image");
    }

    return `data:image/jpeg;base64,${data.result}`;
  } catch (error: any) {
    console.error("Face swap error:", error);
    throw new Error(
      error.message || "Face swap processing failed. Please try again."
    );
  }
}

interface FaceSwapToolProps {
  className?: string;
}

export const FaceSwapTool: React.FC<FaceSwapToolProps> = ({ className }) => {
  const { session } = useSession();
  const [sourceImage, setSourceImage] = useState<string | null>(null);
  const [targetImage, setTargetImage] = useState<string | null>(null);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isHovering, setIsHovering] = useState<"source" | "target" | null>(
    null
  );
  const [hasCredits, setHasCredits] = useState(false);
  const [creditsRemaining, setCreditsRemaining] = useState<number | null>(null);

  const sourceInputRef = useRef<HTMLInputElement>(null);
  const targetInputRef = useRef<HTMLInputElement>(null);

  const handleDownload = () => {
    if (!resultImage) return;

    // Create a link element
    const link = document.createElement("a");

    // Set the download filename
    link.download = `faceswap-result-${Date.now()}.jpg`;

    // Set the href to the result image
    link.href = resultImage;

    // Append to body, click, and remove
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const checkCredits = async () => {
    if (!session?.user?.id) {
      setHasCredits(false);
      setCreditsRemaining(null);
      return;
    }

    try {
      const { data: subscription, error } = await supabase
        .from("user_subscriptions")
        .select("credits_remaining, status")
        .eq("user_id", session.user.id)
        .maybeSingle();

      if (error) throw error;
      const remaining = Number(subscription?.credits_remaining ?? 0);
      const active = subscription?.status === "active";
      setCreditsRemaining(remaining);
      setHasCredits(active && remaining > 0);
    } catch (error) {
      console.error("Error checking credits:", error);
      setHasCredits(false);
      setCreditsRemaining(null);
    }
  };

  useEffect(() => {
    checkCredits();
  }, [session?.user?.id]);

  const handleImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    type: "source" | "target"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.includes("image/")) {
      toast.error("Please upload an image file");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      if (type === "source") {
        setSourceImage(event.target?.result as string);
        if (resultImage) setResultImage(null);
      } else {
        setTargetImage(event.target?.result as string);
        if (resultImage) setResultImage(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const clearImage = (type: "source" | "target") => {
    if (type === "source") {
      setSourceImage(null);
      if (sourceInputRef.current) sourceInputRef.current.value = "";
    } else {
      setTargetImage(null);
      if (targetInputRef.current) targetInputRef.current.value = "";
    }
    if (resultImage) setResultImage(null);
  };

  const handleSwap = async () => {
    if (!sourceImage || !targetImage) {
      toast.error("Please upload both source and target images");
      return;
    }

    if (!session?.user) {
      toast.error("Please login to use face swap feature");
      return;
    }

    if (!hasCredits) {
      toast.error("Please upgrade your plan to get more credits");
      return;
    }

    setIsProcessing(true);
    setResultImage(null);

    try {
      const accessToken = session.access_token;
      if (!accessToken) {
        throw new Error("Please login again to use face swap");
      }

      // Credits are reserved/debited server-side inside the Edge Function
      const result = await performFaceSwap(
        sourceImage,
        targetImage,
        accessToken
      );

      setResultImage(result);
      toast.success("Face swap completed successfully!");
      checkCredits();
    } catch (error: any) {
      toast.error(error.message || "An error occurred during face swap");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className={`glass-panel px-5 py-6 md:p-8 ${className}`}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {/* Source Image Upload */}
        <div className="flex flex-col space-y-3">
          <h3 className="text-sm font-medium text-foreground/80">
            Source Image (Face to use)
          </h3>
          <div
            className={`
              aspect-[4/3] relative flex flex-col items-center justify-center border-2 border-dashed 
              rounded-lg transition-all duration-300 overflow-hidden
              ${
                sourceImage
                  ? "border-accent-blue/30"
                  : "border-white/10 hover:border-white/20"
              }
              ${isHovering === "source" ? "bg-white/5" : "bg-white/[0.02]"}
            `}
            onDragOver={(e) => {
              e.preventDefault();
              setIsHovering("source");
            }}
            onDragLeave={() => setIsHovering(null)}
            onDrop={(e) => {
              e.preventDefault();
              setIsHovering(null);
              const file = e.dataTransfer.files[0];
              if (file && file.type.includes("image/")) {
                const reader = new FileReader();
                reader.onload = (event) => {
                  setSourceImage(event.target?.result as string);
                  if (resultImage) setResultImage(null);
                };
                reader.readAsDataURL(file);
              } else {
                toast.error("Please upload an image file");
              }
            }}
          >
            {sourceImage ? (
              <div className="relative w-full h-full">
                <img
                  src={sourceImage}
                  alt="Source"
                  className="w-full h-full object-cover"
                />
                <button
                  className="absolute top-2 right-2 p-1 rounded-full bg-black/50 hover:bg-black/70 transition-colors"
                  onClick={() => clearImage("source")}
                >
                  <X size={16} className="text-white" />
                </button>
              </div>
            ) : (
              <div className="text-center p-6">
                <div className="mx-auto w-12 h-12 rounded-full bg-accent-blue/10 flex items-center justify-center mb-3">
                  <Image size={20} className="text-accent-blue" />
                </div>
                <p className="text-sm text-foreground/60 mb-2">
                  Drag & drop or
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  className="border-accent-blue/50 text-foreground/80"
                  onClick={() => sourceInputRef.current?.click()}
                >
                  <Upload size={14} className="mr-1" /> Upload Image
                </Button>
                <input
                  type="file"
                  ref={sourceInputRef}
                  className="hidden"
                  accept="image/*"
                  onChange={(e) => handleImageUpload(e, "source")}
                />
              </div>
            )}
          </div>
        </div>

        {/* Target Image Upload */}
        <div className="flex flex-col space-y-3">
          <h3 className="text-sm font-medium text-foreground/80">
            Target Image (Body to apply face to)
          </h3>
          <div
            className={`
              aspect-[4/3] relative flex flex-col items-center justify-center border-2 border-dashed 
              rounded-lg transition-all duration-300 overflow-hidden
              ${
                targetImage
                  ? "border-accent-purple/30"
                  : "border-white/10 hover:border-white/20"
              }
              ${isHovering === "target" ? "bg-white/5" : "bg-white/[0.02]"}
            `}
            onDragOver={(e) => {
              e.preventDefault();
              setIsHovering("target");
            }}
            onDragLeave={() => setIsHovering(null)}
            onDrop={(e) => {
              e.preventDefault();
              setIsHovering(null);
              const file = e.dataTransfer.files[0];
              if (file && file.type.includes("image/")) {
                const reader = new FileReader();
                reader.onload = (event) => {
                  setTargetImage(event.target?.result as string);
                  if (resultImage) setResultImage(null);
                };
                reader.readAsDataURL(file);
              } else {
                toast.error("Please upload an image file");
              }
            }}
          >
            {targetImage ? (
              <div className="relative w-full h-full">
                <img
                  src={targetImage}
                  alt="Target"
                  className="w-full h-full object-cover"
                />
                <button
                  className="absolute top-2 right-2 p-1 rounded-full bg-black/50 hover:bg-black/70 transition-colors"
                  onClick={() => clearImage("target")}
                >
                  <X size={16} className="text-white" />
                </button>
              </div>
            ) : (
              <div className="text-center p-6">
                <div className="mx-auto w-12 h-12 rounded-full bg-accent-purple/10 flex items-center justify-center mb-3">
                  <Image size={20} className="text-accent-purple" />
                </div>
                <p className="text-sm text-foreground/60 mb-2">
                  Drag & drop or
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  className="border-accent-purple/50 text-foreground/80"
                  onClick={() => targetInputRef.current?.click()}
                >
                  <Upload size={14} className="mr-1" /> Upload Image
                </Button>
                <input
                  type="file"
                  ref={targetInputRef}
                  className="hidden"
                  accept="image/*"
                  onChange={(e) => handleImageUpload(e, "target")}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Swap Button */}
      <div className="flex flex-col items-center gap-2">
        <Button
          className="px-8 py-6 text-base font-medium shadow-glow bg-gradient-primary hover:opacity-90 transition-all relative group overflow-hidden"
          disabled={!sourceImage || !targetImage || isProcessing || !hasCredits}
          onClick={handleSwap}
        >
          <span className="relative z-10 flex items-center">
            {isProcessing ? (
              <>
                <RotateCw size={18} className="mr-2 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <ArrowRightLeft
                  size={18}
                  className="mr-2 group-hover:animate-pulse"
                />
                Swap Faces
              </>
            )}
          </span>
          <span className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-black/20 z-0"></span>
        </Button>

        {!session?.user && (
          <p className="text-sm text-foreground/70">
            Please{" "}
            <Link to="/auth" className="text-accent-blue hover:underline">
              login
            </Link>{" "}
            to use face swap
          </p>
        )}
        {session?.user && !hasCredits && (
          <p className="text-sm text-foreground/70">
            No credits available.{" "}
            <Link to="/dashboard" className="text-accent-blue hover:underline">
              Get credits in Dashboard
            </Link>
          </p>
        )}
        {session?.user && hasCredits && (
          <p className="text-sm text-foreground/70">
            {creditsRemaining} credits left · 1 credit per swap
          </p>
        )}
      </div>

      {/* Result Section */}
      {resultImage && (
        <div className="mt-8 animate-fade-in">
          <h3 className="text-lg font-semibold text-center mb-4 text-gradient">
            Result
          </h3>
          <div className="glass-panel-dark p-4 rounded-lg overflow-hidden">
            <img
              src={resultImage}
              alt="Result"
              className="w-full rounded-md shadow-lg"
            />
          </div>
          <div className="mt-4 text-center">
            <Button
              variant="outline"
              className="border-accent-pink/40 hover:bg-accent-pink/10 text-foreground/90"
              onClick={handleDownload}
            >
              Download Result
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default FaceSwapTool;


