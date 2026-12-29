import type { Metadata } from "next";
import type { ReactNode } from "react";
import { KitchenGuard } from "@/components/kitchen/kitchen-guard";

export const metadata: Metadata = {
  title: "Kitchen workspace",
  description: "Manage kitchen operations, orders, menu and team.",
  robots: { index: false, follow: false },
};

export default function KitchenLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <KitchenGuard>{children}</KitchenGuard>;
}
