"use client";

import type { ReactNode } from "react";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { useAuthStore } from "@/stores/auth-store";

export default function AdminLayout({ children }: Readonly<{ children: ReactNode }>) {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const isSessionReady = useAuthStore((state) => state.isSessionReady);

  useEffect(() => {
    if (!isSessionReady) return;
    if (!user) {
      router.replace("/auth/login?next=%2Fadmin");
      return;
    }
    if (user.role !== "SUPER_ADMIN") {
      router.replace("/");
    }
  }, [isSessionReady, router, user]);

  if (!isSessionReady || !user || user.role !== "SUPER_ADMIN") {
    return (
      <main className="flex min-h-screen items-center justify-center px-6">
        <div className="rounded-2xl border border-border bg-card/80 px-6 py-5 text-center shadow-xl backdrop-blur-xl">
          <p className="text-sm font-semibold text-foreground">Checking administrator access...</p>
        </div>
      </main>
    );
  }

  return <AdminShell>{children}</AdminShell>;
}
