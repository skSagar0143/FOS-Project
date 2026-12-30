import type { Metadata } from "next";
import type { ReactNode } from "react";
import { DeliveryGuard } from "@/components/delivery/delivery-guard";

export const metadata: Metadata = { title: "Delivery workspace", description: "Manage assigned deliveries and customer hand-offs.", robots: { index: false, follow: false } };

export default function DeliveryLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <DeliveryGuard>{children}</DeliveryGuard>;
}
