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

export function KitchenSection({ section }: { section: string }) {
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
    default: return null;
  }
}
