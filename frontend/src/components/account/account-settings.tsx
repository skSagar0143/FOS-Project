"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { LoaderCircle, LockKeyhole, Save, UserRound, CreditCard, Bell, LifeBuoy, Settings2 } from "lucide-react";
import Link from "next/link";
import { GlassCard } from "@/components/common/glass-card";
import { CustomerAddresses } from "@/components/account/customer-addresses";
import { SectionHeading } from "@/components/common/section-heading";
import { TextInput } from "@/components/form";
import { useToast } from "@/providers/toast-provider";
import { userApi } from "@/services/user-api";
import { useAuthStore, type AuthUser } from "@/stores/auth-store";

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string; detail?: string; error?: string } | undefined;
    return data?.message || data?.detail || data?.error || error.message || "Please try again.";
  }
  return error instanceof Error ? error.message : "Something went wrong.";
}

export function AccountSettings() {
  const router = useRouter();
  const { toast } = useToast();
  const user = useAuthStore((state) => state.user);
  const accessToken = useAuthStore((state) => state.accessToken);
  const isSessionReady = useAuthStore((state) => state.isSessionReady);
  const setUser = useAuthStore((state) => state.setUser);
  const clearSession = useAuthStore((state) => state.clearSession);
  const [profile, setProfile] = useState<AuthUser | null>(user);
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (!isSessionReady) return;
    if (!accessToken) {
      setLoading(false);
      router.replace("/auth/login?next=%2Faccount");
      return;
    }
    let active = true;
    userApi.getMyProfile()
      .then((data) => {
        if (!active) return;
        setProfile(data);
        setUser(data);
      })
      .catch((error: unknown) => {
        if (active) toast("error", "Could not load account", getErrorMessage(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [accessToken, isSessionReady, router, setUser, toast]);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const fullName = String(form.get("fullName") || "").trim();
    const email = String(form.get("email") || "").trim();
    const phone = String(form.get("phone") || "").trim();
    if (!fullName) {
      toast("error", "Name required", "Please enter your full name.");
      return;
    }
    if (!email && !phone) {
      toast("error", "Contact required", "Keep at least an email address or mobile number on your account.");
      return;
    }
    const contactChanged = (email || null) !== (profile?.email || null)
      || (phone || null) !== (profile?.phone || null);
    setSavingProfile(true);
    try {
      const updated = await userApi.updateMyProfile({
        fullName,
        email: email || null,
        phone: phone || null,
      });
      setProfile(updated);
      setUser(updated);
      toast("success", "Profile updated", contactChanged
        ? "Your contact details changed. Please sign in again."
        : "Your account details have been saved.");
      if (contactChanged) {
        clearSession();
        router.replace("/auth/login?contactUpdated=1");
      }
    } catch (error) {
      toast("error", "Could not update profile", getErrorMessage(error));
    } finally {
      setSavingProfile(false);
    }
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const currentPassword = String(form.get("currentPassword") || "");
    const newPassword = String(form.get("newPassword") || "");
    const confirmPassword = String(form.get("confirmPassword") || "");
    if (newPassword.length < 8) {
      toast("error", "Password too short", "Your new password must contain at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast("error", "Passwords do not match", "Confirm the new password correctly.");
      return;
    }
    setSavingPassword(true);
    try {
      await userApi.changePassword({ currentPassword, newPassword });
      formElement.reset();
      toast("success", "Password changed", "Your password was updated. Please sign in again.");
      clearSession();
      router.replace("/auth/login?passwordChanged=1");
    } catch (error) {
      toast("error", "Could not change password", getErrorMessage(error));
    } finally {
      setSavingPassword(false);
    }
  }

  if (loading && !profile) {
    return <GlassCard className="flex min-h-48 items-center justify-center"><LoaderCircle className="size-6 animate-spin text-primary" /></GlassCard>;
  }

  return (
    <div className="space-y-6">
      <SectionHeading eyebrow="Your account" title="Account settings" description="Manage your personal information and keep your account secure." />
      <div className="grid gap-5 xl:grid-cols-2">
        <GlassCard padding="lg">
          <div className="mb-5 flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><UserRound className="size-5" /></span>
            <div><h2 className="text-base font-extrabold text-foreground">Personal information</h2><p className="text-xs text-muted-foreground">Update your name and contact details.</p></div>
          </div>
          <form key={profile ? `${profile.id}-${profile.fullName}-${profile.email}-${profile.phone}` : "empty"} onSubmit={saveProfile} className="space-y-4">
            <TextInput name="fullName" label="Full name" defaultValue={profile?.fullName || ""} required />
            <TextInput name="email" label="Email address" type="email" defaultValue={profile?.email || ""} placeholder="you@example.com" />
            <TextInput name="phone" label="Mobile number" type="tel" defaultValue={profile?.phone || ""} placeholder="10-digit mobile number" />
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <p className="text-xs text-muted-foreground">Role: <span className="font-bold text-foreground">{profile?.role || user?.role || "—"}</span></p>
              <button type="submit" disabled={savingProfile} className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-extrabold text-primary-foreground disabled:opacity-60">
                {savingProfile ? <LoaderCircle className="size-4 animate-spin" /> : <Save className="size-4" />} Save profile
              </button>
            </div>
          </form>
        </GlassCard>

        <GlassCard padding="lg">
          <div className="mb-5 flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-secondary/15 text-secondary-foreground"><LockKeyhole className="size-5" /></span>
            <div><h2 className="text-base font-extrabold text-foreground">Change password</h2><p className="text-xs text-muted-foreground">Use your current password to set a new one.</p></div>
          </div>
          <form onSubmit={changePassword} className="space-y-4">
            <TextInput name="currentPassword" label="Current password" type="password" autoComplete="current-password" required />
            <TextInput name="newPassword" label="New password" type="password" autoComplete="new-password" minLength={8} required />
            <TextInput name="confirmPassword" label="Confirm new password" type="password" autoComplete="new-password" minLength={8} required />
            <div className="flex justify-end border-t border-border pt-4">
              <button type="submit" disabled={savingPassword} className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-background px-4 text-sm font-extrabold text-foreground disabled:opacity-60">
                {savingPassword ? <LoaderCircle className="size-4 animate-spin" /> : <LockKeyhole className="size-4" />} Update password
              </button>
            </div>
          </form>
        </GlassCard>
      </div>
      {profile?.role === "CUSTOMER" && (
        <>
          <CustomerAddresses />
          <section className="space-y-3">
            <div><h2 className="text-base font-extrabold text-foreground">Customer services</h2><p className="text-xs text-muted-foreground">Payments, notifications and support requests.</p></div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <Link href="/payments" className="flex items-center gap-3 rounded-2xl border border-border bg-card/70 p-4 transition hover:border-primary/40 hover:bg-primary/5"><CreditCard className="size-5 text-primary" /><span><b className="block text-sm text-foreground">Payment history</b><small className="text-xs text-muted-foreground">View your transactions</small></span></Link>
              <Link href="/notification-settings" className="flex items-center gap-3 rounded-2xl border border-border bg-card/70 p-4 transition hover:border-primary/40 hover:bg-primary/5"><Settings2 className="size-5 text-primary" /><span><b className="block text-sm text-foreground">Notification preferences</b><small className="text-xs text-muted-foreground">Choose update channels</small></span></Link>
              <Link href="/support" className="flex items-center gap-3 rounded-2xl border border-border bg-card/70 p-4 transition hover:border-primary/40 hover:bg-primary/5"><LifeBuoy className="size-5 text-primary" /><span><b className="block text-sm text-foreground">Customer support</b><small className="text-xs text-muted-foreground">Create and track tickets</small></span></Link>
              <Link href="/notifications" className="flex items-center gap-3 rounded-2xl border border-border bg-card/70 p-4 transition hover:border-primary/40 hover:bg-primary/5"><Bell className="size-5 text-primary" /><span><b className="block text-sm text-foreground">Notifications</b><small className="text-xs text-muted-foreground">Order and account updates</small></span></Link>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
