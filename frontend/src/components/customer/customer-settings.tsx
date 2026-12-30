"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CreditCard, LoaderCircle, RefreshCw, Save } from "lucide-react";
import { GlassCard } from "@/components/common/glass-card";
import { SectionHeading } from "@/components/common/section-heading";
import { getApi, patchApi } from "@/services/api";
import { useToast } from "@/providers/toast-provider";
import { useAuthStore } from "@/stores/auth-store";

type Payment = {
  id: number;
  orderId: number;
  orderNumber: string;
  paymentMethod: string;
  paymentStatus: string;
  amount: number;
  currency: string;
  paymentProvider?: string | null;
  paidAt?: string | null;
  failedAt?: string | null;
  createdAt: string;
};
type Preferences = {
  inAppEnabled: boolean;
  emailEnabled: boolean;
  smsEnabled: boolean;
  pushEnabled: boolean;
};
const money = (value: number, currency = "INR") =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(Number(value) || 0);
function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Please try again.";
}
function useCustomerSession(path: string) {
  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.accessToken);
  const ready = useAuthStore((state) => state.isSessionReady);
  const [redirected, setRedirected] = useState(false);
  useEffect(() => {
    if (!ready) return;
    if (!token || user?.role !== "CUSTOMER") {
      window.location.replace("/auth/login?next=" + encodeURIComponent(path));
      setRedirected(true);
    }
  }, [ready, token, user, path]);
  return ready && !!token && user?.role === "CUSTOMER" && !redirected;
}

export function CustomerPaymentsPage() {
  const allowed = useCustomerSession("/payments");
  const { toast } = useToast();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      setPayments(await getApi<Payment[]>("/customers/payments"));
    } catch (error) {
      toast("error", "Could not load payments", errorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [toast]);
  useEffect(() => { if (allowed) void load(); }, [allowed, load]);

  if (!allowed || loading) return <GlassCard className="flex min-h-48 items-center justify-center"><LoaderCircle className="size-6 animate-spin text-primary" /></GlassCard>;
  return (
    <div className="space-y-5">
      <SectionHeading eyebrow="Transactions" title="Payment history" description="Review payments made for your orders." action={<button onClick={() => void load()} className="rounded-lg border border-border p-2 text-foreground" aria-label="Refresh payments"><RefreshCw className="size-4" /></button>} />
      {!payments.length ? (
        <GlassCard padding="lg" className="py-12 text-center">
          <CreditCard className="mx-auto size-8 text-muted-foreground" />
          <p className="mt-3 font-bold text-foreground">No payments yet</p>
          <p className="mt-1 text-sm text-muted-foreground">Your order payment transactions will appear here.</p>
          <Link href="/" className="mt-4 inline-flex rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">Browse menu</Link>
        </GlassCard>
      ) : (
        <div className="space-y-3">
          {payments.map((payment) => (
            <GlassCard key={payment.id} padding="lg">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-muted-foreground">Payment for order #{payment.orderNumber}</p>
                  <p className="mt-1 text-xl font-black text-foreground">{money(payment.amount, payment.currency)}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{payment.paymentMethod} · {payment.paymentProvider || "Payment"} · {new Date(payment.createdAt).toLocaleString("en-IN")}</p>
                </div>
                <span className="rounded-full bg-primary/10 px-3 py-1.5 text-[11px] font-extrabold text-primary">{payment.paymentStatus.replaceAll("_", " ")}</span>
              </div>
              {payment.paidAt && <p className="mt-2 text-xs text-muted-foreground">Paid on {new Date(payment.paidAt).toLocaleString("en-IN")}</p>}
              {payment.failedAt && <p className="mt-2 text-xs text-destructive">Failed on {new Date(payment.failedAt).toLocaleString("en-IN")}</p>}
              <div className="mt-4 border-t border-border pt-3">
                <Link href={"/orders/" + payment.orderId} className="text-xs font-bold text-primary hover:underline">View order details</Link>
              </div>
            </GlassCard>
          ))}
        </div>
      )}
    </div>
  );
}

export function CustomerNotificationPreferencesPage() {
  const allowed = useCustomerSession("/notification-settings");
  const { toast } = useToast();
  const [preferences, setPreferences] = useState<Preferences | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      setPreferences(await getApi<Preferences>("/notifications/preferences"));
    } catch (error) {
      toast("error", "Could not load notification settings", errorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [toast]);
  useEffect(() => { if (allowed) void load(); }, [allowed, load]);

  function update(key: keyof Preferences, value: boolean) {
    setPreferences((current) => current ? { ...current, [key]: value } : current);
  }
  async function save() {
    if (!preferences) return;
    setSaving(true);
    try {
      const updated = await patchApi<Preferences, Preferences>("/notifications/preferences", preferences);
      setPreferences(updated);
      toast("success", "Notification preferences saved");
    } catch (error) {
      toast("error", "Could not save preferences", errorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  if (!allowed || loading) return <GlassCard className="flex min-h-48 items-center justify-center"><LoaderCircle className="size-6 animate-spin text-primary" /></GlassCard>;
  if (!preferences) return <GlassCard padding="lg" className="space-y-3"><p className="text-sm text-foreground">Notification settings could not be loaded.</p><button onClick={() => void load()} className="text-sm font-bold text-primary">Try again</button></GlassCard>;
  const options: { key: keyof Preferences; title: string; description: string }[] = [
    { key: "inAppEnabled", title: "In-app notifications", description: "Order updates and important activity inside your account." },
    { key: "emailEnabled", title: "Email notifications", description: "Receive order and account updates by email." },
    { key: "smsEnabled", title: "SMS notifications", description: "Receive important updates on your registered mobile number." },
    { key: "pushEnabled", title: "Push notifications", description: "Allow supported devices to send push alerts." },
  ];
  return (
    <div className="space-y-5">
      <SectionHeading eyebrow="Your account" title="Notification preferences" description="Choose how you want to receive updates." />
      <GlassCard padding="lg" className="space-y-1">
        {options.map((option) => (
          <label key={option.key} className="flex cursor-pointer items-start gap-3 border-b border-border py-4 last:border-0">
            <input type="checkbox" checked={preferences[option.key]} onChange={(event) => update(option.key, event.target.checked)} className="mt-1 size-4 accent-primary" />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-foreground">{option.title}</span>
              <span className="mt-1 block text-xs leading-5 text-muted-foreground">{option.description}</span>
            </span>
          </label>
        ))}
        <div className="flex justify-end pt-4">
          <button onClick={() => void save()} disabled={saving} className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-xs font-extrabold text-primary-foreground disabled:opacity-50">
            {saving ? <LoaderCircle className="size-4 animate-spin" /> : <Save className="size-4" />} Save preferences
          </button>
        </div>
      </GlassCard>
      <p className="text-xs leading-5 text-muted-foreground"><Bell className="mr-1 inline size-3.5" /> Some delivery channels depend on the kitchen's notification setup and the availability of an active SMS or push provider.</p>
    </div>
  );
}
