"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuthStore } from "@/stores/auth-store";
import { ArrowRight, ArrowUpRight, Banknote, Clock3, PackageCheck, Plus, Store, Users, Wallet } from "lucide-react";
import { GlassCard } from "@/components/common/glass-card";
import { SectionHeading } from "@/components/common/section-heading";
import { dashboardMetrics, recentOrders } from "@/components/admin/admin-data";

const iconMap = { wallet: Wallet, "shopping-bag": PackageCheck, store: Store, users: Users } as const;

function StatusPill({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Delivered: "bg-[#e8f3e7] text-[#3f7046] dark:bg-[#29442e] dark:text-[#bce1c0]",
    Preparing: "bg-[#fff0d8] text-[#99600d] dark:bg-[#4c371d] dark:text-[#f6d18d]",
    "Out for delivery": "bg-[#e7efff] text-[#4265a6] dark:bg-[#273653] dark:text-[#b9ccf5]",
    Cancelled: "bg-[#fde8e5] text-[#b34134] dark:bg-[#4b2925] dark:text-[#ffb8ad]",
    Placed: "bg-[#f0eafd] text-[#7652a7] dark:bg-[#392d4c] dark:text-[#d5c2f4]",
  };
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${styles[status] ?? "bg-muted text-muted-foreground"}`}>{status}</span>;
}

export function AdminDashboard() {
  const user = useAuthStore((state) => state.user);
  const [todayLabel, setTodayLabel] = useState("");
  const [greeting, setGreeting] = useState("Welcome");

  useEffect(() => {
    const now = new Date();
    setTodayLabel(new Intl.DateTimeFormat("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(now));

    const hour = now.getHours();
    setGreeting(hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening");
  }, []);

  return (
    <div className="space-y-7">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeading eyebrow={todayLabel || "Platform overview"} title={`${greeting}, ${user?.fullName?.split(" ")[0] || "Admin"}`} description="Here’s your platform operations overview for today." />
        <Link href="/admin/reports" className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#f05a43] px-4 py-3 text-xs font-bold text-white shadow-lg shadow-[#f05a43]/20 transition hover:bg-[#dc4b36]"><Plus size={16} /> View platform reports</Link>
      </div>

      <div className="rounded-3xl bg-[#30211d] p-5 text-white shadow-xl shadow-[#543528]/10 sm:p-7">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div className="max-w-xl"><p className="text-xs font-bold uppercase tracking-[0.18em] text-[#ffc0ad]">Platform snapshot · Demo data</p><h2 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">Your marketplace is moving.</h2><p className="mt-2 text-sm leading-6 text-[#e7d8d1]">Track orders, partner kitchens, customers and payments from one place. Live figures will appear when the admin APIs are connected.</p></div>
          <div className="grid grid-cols-2 gap-3 sm:min-w-[280px]">
            <div className="rounded-2xl border border-white/10 bg-white/8 p-4"><p className="text-[10px] font-semibold text-[#ddc7bd]">Orders today</p><p className="mt-1 text-2xl font-extrabold">126</p><p className="mt-1 text-[10px] font-semibold text-[#a9d6a9]">↑ 9.4% from yesterday</p></div>
            <div className="rounded-2xl border border-white/10 bg-white/8 p-4"><p className="text-[10px] font-semibold text-[#ddc7bd]">Pending actions</p><p className="mt-1 text-2xl font-extrabold">07</p><p className="mt-1 text-[10px] font-semibold text-[#ffd18c]">Needs your review</p></div>
          </div>
        </div>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {dashboardMetrics.map((metric) => {
          const Icon = iconMap[metric.icon as keyof typeof iconMap];
          return <GlassCard key={metric.label} padding="md">
            <div className="flex items-start justify-between"><span className="rounded-xl bg-[#fce8e1] p-2.5 text-[#d94c36] dark:bg-[#4b2b25] dark:text-[#ff9b87]"><Icon size={19} /></span><span className="inline-flex items-center gap-1 rounded-full bg-[#e9f4e8] px-2 py-1 text-[10px] font-bold text-[#47714c] dark:bg-[#29442e] dark:text-[#bce1c0]"><ArrowUpRight size={12} />{metric.change}</span></div>
            <p className="mt-5 text-xs font-semibold text-muted-foreground">{metric.label}</p><p className="mt-1 text-2xl font-extrabold tracking-tight text-foreground">{metric.value}</p><p className="mt-1 text-[10px] text-muted-foreground">{metric.note}</p>
          </GlassCard>;
        })}
      </section>

      <div className="grid gap-5 xl:grid-cols-[1.55fr_1fr]">
        <GlassCard padding="lg">
          <div className="flex items-center justify-between gap-3"><div><h3 className="text-base font-extrabold text-foreground">Order activity</h3><p className="mt-1 text-xs text-muted-foreground">Illustrative order volume over the last 7 days</p></div><span className="rounded-lg bg-[#f4e8dc] px-3 py-2 text-[10px] font-bold text-[#6d574a] dark:bg-white/10 dark:text-[#e7ded7]">Last 7 days</span></div>
          <div className="mt-7 flex h-44 items-end justify-between gap-2 sm:gap-4">
            {[42, 64, 51, 78, 60, 91, 72].map((height, index) => <div key={index} className="flex h-full flex-1 flex-col items-center justify-end gap-2"><div className="flex h-full w-full items-end rounded-t-lg bg-[#f5e7df] dark:bg-white/8"><div className="w-full rounded-t-lg bg-gradient-to-t from-[#e95a43] to-[#ff9b7e]" style={{ height: `${height}%` }} /></div><span className="text-[10px] font-medium text-muted-foreground">{["Wed", "Thu", "Fri", "Sat", "Sun", "Mon", "Tue"][index]}</span></div>)}
          </div>
          <div className="mt-5 flex flex-wrap gap-5 border-t border-border pt-4"><span className="flex items-center gap-2 text-[10px] font-semibold text-muted-foreground"><span className="size-2 rounded-full bg-[#f05a43]" /> Orders received</span><span className="flex items-center gap-2 text-[10px] font-semibold text-muted-foreground"><span className="size-2 rounded-full bg-[#f5e7df] dark:bg-white/20" /> Daily trend</span></div>
        </GlassCard>
        <GlassCard padding="lg">
          <div className="flex items-center justify-between"><div><h3 className="text-base font-extrabold text-foreground">Platform health</h3><p className="mt-1 text-xs text-muted-foreground">Operational checklist</p></div><span className="rounded-full bg-[#e9f4e8] px-2.5 py-1 text-[10px] font-bold text-[#47714c] dark:bg-[#29442e] dark:text-[#bce1c0]">Healthy</span></div>
          <div className="mt-5 space-y-4">
            {[{label:"Kitchen availability",value:"38 / 42 active",width:"90%",icon:Store},{label:"Orders on track",value:"94% fulfilment",width:"94%",icon:PackageCheck},{label:"Payment success",value:"98.2% success",width:"98%",icon:Banknote}].map((item)=> <div key={item.label}><div className="flex items-center justify-between gap-2"><span className="flex items-center gap-2 text-xs font-bold text-foreground"><item.icon size={15} className="text-[#9a7766]" />{item.label}</span><span className="text-[10px] font-semibold text-muted-foreground">{item.value}</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-[#eee2d9] dark:bg-white/10"><div className="h-full rounded-full bg-[#54845b]" style={{width:item.width}} /></div></div>)}
          </div>
          <div className="mt-6 rounded-2xl border border-[#f1d8cb] bg-[#fff5ef] p-4 dark:border-[#684236] dark:bg-[#35231e]"><div className="flex items-center gap-2 text-xs font-bold text-[#9b4939] dark:text-[#ffb29f]"><Clock3 size={15} /> 2 kitchens awaiting review</div><p className="mt-1 text-[11px] leading-5 text-[#76594d] dark:text-[#e0c5b9]">Review partner documents before activating their listings.</p><Link href="/admin/kitchens" className="mt-3 inline-flex items-center gap-1 text-[11px] font-extrabold text-[#b83c2b] dark:text-[#ff9b87]">Review kitchens <ArrowRight size={13}/></Link></div>
        </GlassCard>
      </div>

      <GlassCard padding="none">
        <div className="flex flex-col justify-between gap-3 border-b border-border px-5 py-5 sm:flex-row sm:items-center sm:px-6"><div><h3 className="text-base font-extrabold text-foreground">Recent orders</h3><p className="mt-1 text-xs text-muted-foreground">Latest activity from across all kitchens</p></div><Link href="/admin/orders" className="inline-flex items-center gap-1 text-xs font-bold text-[#c74b37] hover:underline dark:text-[#ff9b87]">View all orders <ArrowRight size={14}/></Link></div>
        <div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left"><thead><tr className="bg-black/[0.025] text-[10px] font-bold uppercase tracking-wider text-muted-foreground dark:bg-white/[0.03]"><th className="px-6 py-3">Order</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Kitchen</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Total</th></tr></thead><tbody>{recentOrders.map((order)=><tr key={order.id} className="border-t border-border text-xs"><td className="px-6 py-4 font-extrabold text-foreground">{order.id}<p className="mt-1 text-[10px] font-medium text-muted-foreground">{order.date}</p></td><td className="px-4 py-4 font-semibold text-foreground">{order.primary}</td><td className="px-4 py-4 text-muted-foreground">{order.secondary}</td><td className="px-4 py-4"><StatusPill status={order.status}/></td><td className="px-4 py-4 text-right font-extrabold text-foreground">{order.amount}</td></tr>)}</tbody></table></div>
      </GlassCard>
    </div>
  );
}
