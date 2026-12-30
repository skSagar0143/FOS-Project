"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Bike, ChevronDown, LogOut, LoaderCircle, UserRound, X } from "lucide-react";
import { authApi } from "@/services/auth-api";
import { getStoredRefreshToken, useAuthStore } from "@/stores/auth-store";
import { useToast } from "@/providers/toast-provider";
import { cn } from "@/lib/utils";

export function DeliveryShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const clearSession = useAuthStore((state) => state.clearSession);
  const { toast } = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  async function logout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      const refreshToken = getStoredRefreshToken();
      if (refreshToken) await authApi.logout({ refreshToken });
      toast("success", "Signed out", "Your delivery session has been closed.");
    } catch {
      toast("info", "Signed out locally", "The server could not confirm token revocation.");
    } finally {
      clearSession();
      router.replace("/auth/login");
      router.refresh();
    }
  }
  const initials = (user?.fullName || "Delivery Partner").split(/\s+/).filter(Boolean).slice(0,2).map((p) => p[0]?.toUpperCase()).join("") || "DP";
  return <div className="min-h-screen text-foreground">
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 shadow-sm backdrop-blur-2xl">
      <div className="mx-auto flex min-h-[72px] max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3"><span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground"><Bike size={21}/></span><div className="min-w-0"><p className="truncate text-sm font-extrabold text-foreground">FoodOrderSystem</p><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Delivery partner</p></div></div>
        <div className="flex items-center gap-2"><span className="hidden text-right sm:block"><span className="block text-xs font-bold text-foreground">{user?.fullName}</span><span className="text-[10px] text-muted-foreground">Delivery account</span></span><button type="button" onClick={() => setMenuOpen((v) => !v)} aria-expanded={menuOpen} aria-label="Account menu" className={cn("flex items-center gap-2 rounded-xl border border-border p-1.5 pr-2.5 transition",menuOpen&&"border-primary bg-primary/5")}><span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-xs font-extrabold text-primary">{initials}</span><ChevronDown size={14} className="text-muted-foreground"/></button></div>
      </div>
      {menuOpen && <div className="fixed inset-0 z-[80] bg-black/30 backdrop-blur-[2px]" onMouseDown={(event) => {if(event.target===event.currentTarget)setMenuOpen(false);}}><div role="dialog" aria-modal="true" aria-label="Delivery account menu" className="absolute right-3 top-[80px] w-[min(92vw,300px)] overflow-hidden rounded-2xl border border-border bg-card shadow-2xl sm:right-6"><div className="flex items-start justify-between border-b border-border p-4"><div className="min-w-0"><p className="truncate text-sm font-bold text-foreground">{user?.fullName}</p><p className="mt-1 truncate text-xs text-muted-foreground">{user?.email||user?.phone}</p></div><button type="button" onClick={() => setMenuOpen(false)} aria-label="Close menu" className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted"><X size={16}/></button></div><div className="p-2"><Link href="/account" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold text-foreground hover:bg-muted"><UserRound size={15} className="text-primary"/>Profile & password</Link><button type="button" onClick={() => void logout()} disabled={loggingOut} className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold text-destructive hover:bg-destructive/10 disabled:opacity-50">{loggingOut?<LoaderCircle size={15} className="animate-spin"/>:<LogOut size={15}/>}Sign out</button></div></div></div>}
    </header>
    <main className="mx-auto min-h-[calc(100dvh-120px)] w-full max-w-7xl px-3 py-6 sm:px-6 sm:py-8 lg:px-8">{children}</main>
    <footer className="border-t border-border px-4 py-5 text-center text-[10px] text-muted-foreground">FoodOrderSystem · Delivery workspace</footer>
  </div>;
}
