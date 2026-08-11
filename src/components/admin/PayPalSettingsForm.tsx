import { useState, useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface PayPalSettings {
  id: string;
  sandbox_client_id: string;
  live_client_id: string;
  webhook_id: string;
  webhook_secret: string;
  is_sandbox_mode: boolean;
}

export default function PayPalSettingsForm() {
  const [settings, setSettings] = useState<PayPalSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const { data, error } = await supabase
        .from("paypal_settings")
        .select("*")
        .single();

      if (error) throw error;
      setSettings(data);
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to load PayPal settings",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;

    try {
      const { error } = await supabase
        .from("paypal_settings")
        .update({
          sandbox_client_id: settings.sandbox_client_id,
          live_client_id: settings.live_client_id,
          webhook_id: settings.webhook_id,
          webhook_secret: settings.webhook_secret,
          is_sandbox_mode: settings.is_sandbox_mode,
          updated_at: new Date().toISOString(),
        })
        .eq("id", settings.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "PayPal settings updated successfully",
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
          <Label>Sandbox Client ID</Label>
          <Input
            value={settings?.sandbox_client_id || ""}
            onChange={(e) =>
              setSettings((prev) => ({
                ...prev!,
                sandbox_client_id: e.target.value,
              }))
            }
            type="text"
            required
          />
        </div>

        <div>
          <Label>Live Client ID</Label>
          <Input
            value={settings?.live_client_id || ""}
            onChange={(e) =>
              setSettings((prev) => ({
                ...prev!,
                live_client_id: e.target.value,
              }))
            }
            type="text"
            required
          />
        </div>

        <div>
          <Label>Webhook ID</Label>
          <Input
            value={settings?.webhook_id || ""}
            onChange={(e) =>
              setSettings((prev) => ({ ...prev!, webhook_id: e.target.value }))
            }
            type="text"
            required
          />
        </div>

        <div>
          <Label>Webhook Secret</Label>
          <Input
            value={settings?.webhook_secret || ""}
            onChange={(e) =>
              setSettings((prev) => ({
                ...prev!,
                webhook_secret: e.target.value,
              }))
            }
            type="password"
            required
          />
        </div>

        <div className="flex items-center justify-between">
          <Label>Sandbox Mode</Label>
          <Switch
            checked={settings?.is_sandbox_mode || false}
            onCheckedChange={(checked) =>
              setSettings((prev) => ({ ...prev!, is_sandbox_mode: checked }))
            }
          />
        </div>
      </div>

      <Button type="submit">Save Settings</Button>
    </form>
  );
}
