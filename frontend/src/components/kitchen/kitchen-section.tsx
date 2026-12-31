"use client";

import { KitchenStaff } from "@/components/kitchen/kitchen-staff";
import { KitchenOrders } from "@/components/kitchen/kitchen-orders";
import { KitchenMenu } from "@/components/kitchen/kitchen-menu";
import { KitchenSettings } from "@/components/kitchen/kitchen-settings";
import { KitchenReports } from "@/components/kitchen/kitchen-reports";
import { KitchenCustomers, KitchenMessages, KitchenReviews } from "@/components/kitchen/kitchen-engagement";
import { KitchenDelivery } from "@/components/kitchen/kitchen-delivery";
import { KitchenProfile } from "@/components/kitchen/kitchen-profile";
import { KitchenInventory } from "@/components/kitchen/kitchen-inventory";
import { KitchenPaymentGateway } from "@/components/kitchen/kitchen-payment-gateway";
import { GlassCard } from "@/components/common/glass-card";
import { useAuthStore } from "@/stores/auth-store";

export function KitchenSection({ section }: { section: string }) {
  const role = useAuthStore((state) => state.user?.role);
  if (role === "KITCHEN_STAFF" && !["orders", "inventory"].includes(section)) {
    return <GlassCard padding="lg"><p className="text-sm font-bold text-foreground">This section is not available to kitchen staff.</p><p className="mt-1 text-xs text-muted-foreground">Your access includes order processing and inventory updates. Contact the kitchen owner if you need additional permissions.</p></GlassCard>;
  }
  switch (section) {
    case "orders": return <KitchenOrders />;
    case "menu": return <KitchenMenu initialTab="items" />;
    case "categories": return <KitchenMenu initialTab="categories" />;
    case "inventory": return <KitchenInventory />;
    case "delivery": return <KitchenDelivery />;
    case "customers": return <KitchenCustomers />;
    case "reviews": return <KitchenReviews />;
    case "earnings": return <KitchenReports earningsOnly />;
    case "staff": return <KitchenStaff />;
    case "messages": return <KitchenMessages />;
    case "reports": return <KitchenReports />;
    case "profile": return <KitchenProfile />;
    case "settings": return <KitchenSettings />;
    case "payment-gateway": return <KitchenPaymentGateway />;
    default: return null;
  }
}
