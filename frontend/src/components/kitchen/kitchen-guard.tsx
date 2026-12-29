"use client";

import type { ReactNode } from "react";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { KitchenShell } from "@/components/kitchen/kitchen-shell";
import { useAuthStore } from "@/stores/auth-store";

const KITCHEN_ROLES = ["KITCHEN_OWNER", "KITCHEN_MANAGER", "KITCHEN_STAFF"];

export function KitchenGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const isSessionReady = useAuthStore((state) => state.isSessionReady);

  useEffect(() => {
    if (!isSessionReady) return;
    if (!user) {
      router.replace("/auth/login?next=%2Fkitchen");
      return;
    }
    if (!KITCHEN_ROLES.includes(user.role)) {
      router.replace(user.role === "SUPER_ADMIN" ? "/admin" : "/");
    }
  }, [isSessionReady, router, user]);

  if (!isSessionReady || !user || !KITCHEN_ROLES.includes(user.role)) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6">
        <div className="rounded-2xl border border-border bg-card/80 px-6 py-5 text-center shadow-xl backdrop-blur-xl">
          <p className="text-sm font-semibold text-foreground">Checking kitchen workspace access...</p>
        </div>
      </main>
    );
  }

  return <KitchenShell>{children}</KitchenShell>;
}
