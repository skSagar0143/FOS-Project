"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuthStore } from "@/stores/auth-store";
import { ArrowRight, ClipboardList, Clock3, PackageCheck, Plus, ShoppingBasket, Utensils } from "lucide-react";
import { GlassCard } from "@/components/common/glass-card";
import { SectionHeading } from "@/components/common/section-heading";

const quickLinks = [
  { label: "Manage menu", description: "Add dishes, update prices and availability.", href: "/kitchen/menu", icon: Utensils },
  { label: "View orders", description: "Review incoming orders and update progress.", href: "/kitchen/orders", icon: ClipboardList },
  { label: "Inventory", description: "Keep track of kitchen stock and ingredients.", href: "/kitchen/inventory", icon: ShoppingBasket },
  { label: "Kitchen profile", description: "Update your kitchen details and operating hours.", href: "/kitchen/profile", icon: PackageCheck },
];

export function KitchenDashboard() {
  const user = useAuthStore((state) => state.user);
  const [todayLabel, setTodayLabel] = useState("");
  const [greeting, setGreeting] = useState("Welcome");

  useEffect(() => {
    const now = new Date();
    setTodayLabel(new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(now));
    const hour = now.getHours();
    setGreeting(hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening");
  }, []);

  return (
    <div className="space-y-7">
      <SectionHeading eyebrow={todayLabel || "Kitchen overview"} title={`${greeting}, ${user?.fullName?.split(" ")[0] || "there"}`} description="Manage your kitchen operations, orders, menu and team from one workspace." />
      <div className="rounded-3xl bg-[#243b2a] p-6 text-white shadow-xl shadow-[#29442e]/10 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#bce1c0]">Kitchen workspace</p>
        <h2 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">Your kitchen, all in one place.</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#d8e8d9]">Use the workspace to manage daily operations. Live orders, sales and inventory figures will appear when the kitchen APIs are connected.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/kitchen/orders" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-xs font-extrabold text-[#243b2a] transition hover:bg-[#e8f3e7]"><ClipboardList size={15}/> Open orders</Link>
          <Link href="/kitchen/menu" className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-xs font-bold text-white transition hover:bg-white/15"><Plus size={15}/> Manage menu</Link>
        </div>
      </div>
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[{label:"New orders",value:"—",note:"Waiting for live API",icon:ClipboardList},{label:"Preparing",value:"—",note:"Waiting for live API",icon:Clock3},{label:"Ready for pickup",value:"—",note:"Waiting for live API",icon:PackageCheck},{label:"Menu items",value:"—",note:"Waiting for live API",icon:Utensils}].map((metric)=> <GlassCard key={metric.label} padding="md"><span className="inline-flex rounded-xl bg-[#e6f0e3] p-2.5 text-[#376b40] dark:bg-[#29442e] dark:text-[#bce1c0]"><metric.icon size={19}/></span><p className="mt-4 text-xs font-semibold text-muted-foreground">{metric.label}</p><p className="mt-1 text-2xl font-extrabold text-foreground">{metric.value}</p><p className="mt-1 text-[10px] text-muted-foreground">{metric.note}</p></GlassCard>)}
      </section>
      <section><div className="mb-4"><h2 className="text-base font-extrabold text-foreground">Quick access</h2><p className="mt-1 text-xs text-muted-foreground">Common tasks for your kitchen team</p></div><div className="grid gap-4 md:grid-cols-2">{quickLinks.map(({label,description,href,icon:Icon})=><Link key={href} href={href} className="group rounded-2xl border border-border bg-card/75 p-5 transition hover:-translate-y-0.5 hover:border-[#9dbb9c] hover:shadow-lg"><div className="flex items-center justify-between"><span className="rounded-xl bg-[#e6f0e3] p-2.5 text-[#376b40] dark:bg-[#29442e] dark:text-[#bce1c0]"><Icon size={19}/></span><ArrowRight size={17} className="text-muted-foreground transition group-hover:translate-x-1 group-hover:text-primary"/></div><h3 className="mt-4 text-sm font-extrabold text-foreground">{label}</h3><p className="mt-1 text-xs leading-5 text-muted-foreground">{description}</p></Link>)}</div></section>
    </div>
  );
}
