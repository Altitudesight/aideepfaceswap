import { useState, useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface CustomScripts {
  id: string;
  ga4_script: string;
  custom_head_scripts: string;
  updated_at: string;
}

export default function CustomScriptsForm() {
  const [scripts, setScripts] = useState<CustomScripts | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchScripts();
  }, []);

  const fetchScripts = async () => {
    try {
      const { data, error } = await supabase
        .from("site_settings")
        .select("*")
        .single();

      if (error) throw error;
      setScripts(data);
    } catch (error: any) {
      console.error("Error fetching scripts:", error);
      toast({
        title: "Error",
        description: "Failed to load custom scripts",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scripts) return;

    try {
      const { error } = await supabase
        .from("site_settings")
        .update({
          ga4_script: scripts.ga4_script,
          custom_head_scripts: scripts.custom_head_scripts,
          updated_at: new Date().toISOString(),
        })
        .eq("id", scripts.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Custom scripts updated successfully",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return <div>Loading...</div>;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-4">
        <div>
          <Label>Google Analytics 4 Script</Label>
          <Textarea
            value={scripts?.ga4_script || ""}
            onChange={(e) =>
              setScripts((prev) => ({
                ...prev!,
                ga4_script: e.target.value,
              }))
            }
            placeholder="<!-- Paste your GA4 script here -->"
            className="font-mono text-sm h-32"
          />
          <p className="text-sm text-muted-foreground mt-1">
            Paste your Google Analytics 4 tracking code here. It will be added
            to the head of every page.
          </p>
        </div>

        <div>
          <Label>Additional Custom Scripts</Label>
          <Textarea
            value={scripts?.custom_head_scripts || ""}
            onChange={(e) =>
              setScripts((prev) => ({
                ...prev!,
                custom_head_scripts: e.target.value,
              }))
            }
            placeholder="<!-- Add any additional custom scripts here -->"
            className="font-mono text-sm h-32"
          />
          <p className="text-sm text-muted-foreground mt-1">
            Add any additional scripts that should be included in the head
            section.
          </p>
        </div>
      </div>

      <Button type="submit">Save Scripts</Button>
    </form>
  );
}
