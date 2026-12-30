"use client";

import type { ReactNode } from "react";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import { DeliveryShell } from "@/components/delivery/delivery-shell";

export function DeliveryGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const ready = useAuthStore((state) => state.isSessionReady);
  useEffect(() => {
    if (!ready) return;
    if (!user) { router.replace("/auth/login?next=%2Fdelivery"); return; }
    if (user.role !== "DELIVERY_PERSON") {
      router.replace(user.role === "SUPER_ADMIN" ? "/admin" : ["KITCHEN_OWNER", "KITCHEN_MANAGER", "KITCHEN_STAFF"].includes(user.role) ? "/kitchen" : "/");
    }
  }, [ready, user, router]);
  if (!ready || !user || user.role !== "DELIVERY_PERSON") {
    return <main className="flex min-h-screen items-center justify-center px-6"><div className="flex items-center gap-3 rounded-2xl border border-border bg-card/80 px-6 py-5 text-sm font-semibold text-foreground shadow-xl"><LoaderCircle className="size-5 animate-spin text-primary"/>Checking delivery workspace access...</div></main>;
  }
  return <DeliveryShell>{children}</DeliveryShell>;
}
