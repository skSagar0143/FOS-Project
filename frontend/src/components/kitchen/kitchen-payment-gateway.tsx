"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import axios from "axios";
import { CreditCard, Eye, EyeOff, LoaderCircle, Save, ShieldCheck } from "lucide-react";
import { GlassCard } from "@/components/common/glass-card";
import { SectionHeading } from "@/components/common/section-heading";
import { TextInput } from "@/components/form";
import { getApi, putApi } from "@/services/api";
import { useAuthStore } from "@/stores/auth-store";
import { useToast } from "@/providers/toast-provider";

type GatewayStatus = {
  tenantId?: string;
  keyId?: string;
  baseUrl?: string;
  configured: boolean;
  enabled: boolean;
};

function getErrorMessage(error: unknown) {
  if (axios.isAxiosError(error)) {
    const body = error.response?.data as { message?: string; detail?: string; error?: string } | undefined;
    return body?.message || body?.detail || body?.error || error.message;
  }
  return error instanceof Error ? error.message : "Something went wrong.";
}

export function KitchenPaymentGateway() {
  const role = useAuthStore((state) => state.user?.role);
  const { toast } = useToast();
  const [status, setStatus] = useState<GatewayStatus | null>(null);
  const [keyId, setKeyId] = useState("");
  const [keySecret, setKeySecret] = useState("");
  const [webhookSecret, setWebhookSecret] = useState("");
  const [showSecrets, setShowSecrets] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getApi<GatewayStatus>("/kitchen/payment-gateway/razorpay");
      setStatus(result);
      setKeyId(result.keyId || "");
    } catch (error) {
      toast("error", "Could not load payment gateway settings", getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    if (role === "KITCHEN_OWNER") void loadStatus();
  }, [loadStatus, role]);

  async function saveConfiguration(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!keyId.trim() || !keySecret.trim() || !webhookSecret.trim()) {
      toast("error", "Complete all Razorpay fields", "Key ID, Key Secret and Webhook Secret are required.");
      return;
    }
    setSaving(true);
    try {
      const result = await putApi<GatewayStatus, {
        keyId: string;
        keySecret: string;
        webhookSecret: string;
      }>("/kitchen/payment-gateway/razorpay", {
        keyId: keyId.trim(),
        keySecret: keySecret.trim(),
        webhookSecret: webhookSecret.trim(),
      });
      setStatus(result);
      setKeySecret("");
      setWebhookSecret("");
      toast("success", "Razorpay configuration saved", "This restaurant's payment credentials are encrypted and isolated from other restaurants.");
    } catch (error) {
      toast("error", "Could not save Razorpay configuration", getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  if (role !== "KITCHEN_OWNER") {
    return <GlassCard padding="lg"><p className="text-sm font-bold text-foreground">Owner permission required</p><p className="mt-1 text-xs text-muted-foreground">Only the kitchen owner can configure the restaurant's payment gateway.</p></GlassCard>;
  }

  return (
    <div className="space-y-6">
      <SectionHeading
        eyebrow="Payments"
        title="Payment gateway"
        description="Connect this restaurant's own Razorpay merchant account. Credentials are stored separately for each restaurant."
      />
      {loading ? (
        <GlassCard className="flex items-center justify-center gap-2 py-12 text-xs text-muted-foreground">
          <LoaderCircle size={18} className="animate-spin" />Loading payment settings...
        </GlassCard>
      ) : (
        <GlassCard padding="lg">
          <div className="mb-5 flex items-start gap-3">
            <span className="rounded-xl bg-primary/10 p-3 text-primary"><CreditCard size={21} /></span>
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-extrabold text-foreground">Razorpay account</h2>
              <p className="mt-1 text-xs text-muted-foreground">Use the API credentials from this restaurant's Razorpay dashboard.</p>
              <span className={status?.configured && status.enabled ? "mt-3 inline-flex rounded-full bg-emerald-500/10 px-3 py-1.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300" : "mt-3 inline-flex rounded-full bg-amber-500/10 px-3 py-1.5 text-[11px] font-bold text-amber-700 dark:text-amber-300"}>
                {status?.configured && status.enabled ? "Credentials configured" : "Configuration required"}
              </span>
            </div>
          </div>
          <form onSubmit={saveConfiguration} className="space-y-4">
            <TextInput label="Razorpay Key ID" value={keyId} onChange={(event) => setKeyId(event.target.value)} placeholder="rzp_live_..." required autoComplete="off" />
            <div className="relative">
              <TextInput label="Razorpay Key Secret" type={showSecrets ? "text" : "password"} value={keySecret} onChange={(event) => setKeySecret(event.target.value)} placeholder="Enter key secret" required autoComplete="new-password" />
              <button type="button" onClick={() => setShowSecrets((current) => !current)} className="absolute right-3 top-[34px] rounded-lg p-2 text-muted-foreground hover:text-foreground" aria-label={showSecrets ? "Hide secrets" : "Show secrets"}>{showSecrets ? <EyeOff size={16} /> : <Eye size={16} />}</button>
            </div>
            <TextInput label="Razorpay Webhook Secret" type={showSecrets ? "text" : "password"} value={webhookSecret} onChange={(event) => setWebhookSecret(event.target.value)} placeholder="Enter webhook secret" required autoComplete="new-password" />
            <div className="rounded-xl border border-border bg-background/50 p-3 text-xs text-muted-foreground">
              <div className="flex items-center gap-2 font-bold text-foreground"><ShieldCheck size={15} className="text-primary" />Security and webhook setup</div>
              <p className="mt-2">The key secret and webhook secret are encrypted before they are saved. They are never returned to the browser. Configure this callback URL in the same Razorpay account:</p>
              <code className="mt-2 block break-all rounded-lg bg-muted/70 p-2 text-[11px] text-foreground">/api/webhooks/razorpay/{status?.tenantId || process.env.NEXT_PUBLIC_TENANT_ID || "YOUR_TENANT_ID"}</code>
              <p className="mt-2">Use the same tenant ID configured for this restaurant's web and mobile app. Test payments before switching to live keys.</p>
            </div>
            <div className="flex justify-end">
              <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground disabled:opacity-50">
                {saving ? <LoaderCircle size={15} className="animate-spin" /> : <Save size={15} />}
                Save payment credentials
              </button>
            </div>
          </form>
        </GlassCard>
      )}
    </div>
  );
}
