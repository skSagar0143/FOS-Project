"use client";

import { useState } from "react";
import { Search, SlidersHorizontal, Construction } from "lucide-react";
import { GlassCard } from "@/components/common/glass-card";
import { SectionHeading } from "@/components/common/section-heading";
import { SearchInput } from "@/components/form";
import { KitchenStaff } from "@/components/kitchen/kitchen-staff";
import { KitchenOrders } from "@/components/kitchen/kitchen-orders";
import { KitchenMenu } from "@/components/kitchen/kitchen-menu";
import { KitchenSettings } from "@/components/kitchen/kitchen-settings";
import { KitchenReports } from "@/components/kitchen/kitchen-reports";
import { KitchenCustomers, KitchenMessages, KitchenReviews } from "@/components/kitchen/kitchen-engagement";
import { KitchenDelivery } from "@/components/kitchen/kitchen-delivery";
import { KitchenProfile } from "@/components/kitchen/kitchen-profile";
import { KitchenInventory } from "@/components/kitchen/kitchen-inventory";

const sections: Record<string, { title: string; description: string; tasks: string[] }> = {
  orders: { title: "Orders", description: "Review incoming orders and manage preparation and fulfilment.", tasks: ["View new and active orders", "Accept or reject eligible orders", "Update preparation and ready status"] },
  menu: { title: "Menu items", description: "Create and maintain the dishes customers can order from your kitchen.", tasks: ["Add and edit food items", "Set prices, descriptions and images", "Control item availability"] },
  categories: { title: "Menu categories", description: "Organise your menu into clear customer-facing categories.", tasks: ["Create categories", "Reorder menu sections", "Enable or disable categories"] },
  inventory: { title: "Inventory", description: "Monitor ingredients and stock used by your kitchen.", tasks: ["Maintain ingredient records", "Track stock levels", "Review low-stock items"] },
  delivery: { title: "Delivery", description: "Coordinate order hand-off and delivery operations.", tasks: ["Review delivery assignments", "Track fulfilment status", "Coordinate with delivery personnel"] },
  customers: { title: "Customers", description: "View customers who have placed orders with your kitchen.", tasks: ["Browse customer order history", "Review customer details", "Handle customer requests"] },
  reviews: { title: "Reviews", description: "Monitor customer feedback and ratings for your kitchen.", tasks: ["Read customer reviews", "Track ratings", "Prepare responses to feedback"] },
  earnings: { title: "Payments & earnings", description: "Review order payments, settlements and kitchen earnings.", tasks: ["Review payment status", "Track order totals and fees", "Review settlement summaries"] },
  staff: { title: "Staff management", description: "Manage the people who help operate your kitchen.", tasks: ["View kitchen team members", "Manage staff access", "Review team roles"] },
  messages: { title: "Messages", description: "Coordinate with customers and delivery personnel.", tasks: ["View conversations", "Reply to customer messages", "Coordinate order fulfilment"] },
  reports: { title: "Reports", description: "Understand kitchen sales, order trends and operational performance.", tasks: ["Review sales summaries", "Compare order volumes", "Track popular menu items"] },
  profile: { title: "Kitchen profile", description: "Maintain your kitchen's public information and identity.", tasks: ["Update kitchen name and description", "Manage address and contact details", "Maintain food licence documents"] },
  settings: { title: "Operating settings", description: "Configure how and when your kitchen accepts orders.", tasks: ["Set opening hours", "Configure delivery preferences", "Manage temporary closure and availability"] },
};

export function KitchenSection({ section }: { section: string }) {
  const config = sections[section];
  const [search, setSearch] = useState("");
  if (section === "staff") return <KitchenStaff />;
  if (section === "orders") return <KitchenOrders />;
  if (section === "menu") return <KitchenMenu initialTab="items" />;
  if (section === "categories") return <KitchenMenu initialTab="categories" />;
  if (section === "settings") return <KitchenSettings />;
  if (section === "reports") return <KitchenReports />;
  if (section === "earnings") return <KitchenReports earningsOnly />;
  if (section === "customers") return <KitchenCustomers />;
  if (section === "reviews") return <KitchenReviews />;
  if (section === "messages") return <KitchenMessages />;
  if (section === "delivery") return <KitchenDelivery />;
  if (section === "profile") return <KitchenProfile />;
  if (section === "inventory") return <KitchenInventory />;
  if (!config) return null;
  const tasks = config.tasks.filter((task) => task.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-7">
      <SectionHeading eyebrow="Kitchen management" title={config.title} description={config.description}/>
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#f0d9cc] bg-[#fff5ee]/80 px-4 py-3 text-[11px] font-semibold text-[#855a4c] dark:border-[#684236] dark:bg-[#35231e]/80 dark:text-[#e6b6a6]">
        <Construction size={15}/> Workspace section created. Live records and actions will be connected to the corresponding backend APIs in the next integration steps.
      </div>
      <GlassCard padding="lg">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center"><div><h2 className="text-sm font-extrabold text-foreground">What you can manage here</h2><p className="mt-1 text-xs text-muted-foreground">Planned tools for this workspace section</p></div><div className="w-full sm:w-52"><SearchInput aria-label="Filter tasks" value={search} onChange={(event)=>setSearch(event.target.value)} placeholder="Filter tasks" className="h-10 pl-3 text-xs"/></div></div>
        <div className="mt-5 grid gap-3 md:grid-cols-2">{tasks.map((task,index)=><div key={task} className="flex items-start gap-3 rounded-xl border border-border bg-background/60 p-4"><span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#e6f0e3] text-[10px] font-extrabold text-[#376b40] dark:bg-[#29442e] dark:text-[#bce1c0]">{String(index+1).padStart(2,"0")}</span><p className="text-xs font-semibold leading-5 text-foreground">{task}</p></div>)}</div>
        {tasks.length===0 && <p className="py-8 text-center text-xs text-muted-foreground">No matching tasks.</p>}
      </GlassCard>
    </div>
  );
}
