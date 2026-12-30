"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Activity, AlertTriangle, ArrowRight, ChefHat, CircleCheck, Clock3, RefreshCw, Store } from "lucide-react";
import { adminApi } from "@/services/admin-api";

const numberFormat = new Intl.NumberFormat("en-IN");

function number(value: number) {
  return numberFormat.format(value ?? 0);
}

function StatCard({
  label,
  value,
  detail,
  icon: Icon,
}: {
  label: string;
  value: number;
  detail: string;
  icon: typeof Store;
}) {
  return (
    <section className="rounded-2xl border border-border bg-card/70 p-5 shadow-sm backdrop-blur-xl">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold text-muted-foreground">{label}</p>
        <span className="rounded-xl bg-primary/10 p-2.5 text-primary"><Icon size={18} /></span>
      </div>
      <p className="mt-4 text-3xl font-extrabold tracking-tight text-foreground">{number(value)}</p>
      <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
    </section>
  );
}

export function KitchenDashboard() {
  const query = useQuery({
    queryKey: ["admin", "dashboard"],
    queryFn: adminApi.getDashboard,
    staleTime: 60_000,
    refetchInterval: 60_000,
    retry: 1,
  });

  if (query.isLoading) {
    return (
      <div className="space-y-6" aria-busy="true">
        <div className="h-24 animate-pulse rounded-2xl bg-muted/70" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((item) => <div key={item} className="h-36 animate-pulse rounded-2xl bg-muted/70" />)}
        </div>
      </div>
    );
  }

  if (query.isError || !query.data) {
    return (
      <section className="rounded-2xl border border-border bg-card/70 p-6">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 text-destructive" size={20} />
          <div className="flex-1">
            <h2 className="font-bold text-foreground">Kitchen dashboard data could not be loaded</h2>
            <p className="mt-1 text-sm text-muted-foreground">Check the backend connection and administrator session, then retry.</p>
            <button onClick={() => void query.refetch()} className="mt-4 inline-flex items-center gap-2 rounded-xl border border-border px-3 py-2 text-xs font-bold text-foreground hover:bg-muted">
              <RefreshCw size={14} /> Retry
            </button>
          </div>
        </div>
      </section>
    );
  }

  const data = query.data;
  const kitchenStats = [
    { label: "Total kitchens", value: data.totalKitchens, detail: "Registered kitchen partners", icon: Store },
    { label: "Enabled kitchens", value: data.enabledKitchens, detail: "Allowed to operate on platform", icon: CircleCheck },
    { label: "Open kitchens", value: data.openKitchens, detail: "Currently marked open", icon: ChefHat },
    { label: "Suspended kitchens", value: data.suspendedKitchens, detail: "Require admin attention", icon: AlertTriangle },
  ];

  const orderStats = [
    ["Placed", data.placedOrders],
    ["Accepted", data.acceptedOrders],
    ["Preparing", data.preparingOrders],
    ["Ready for pickup", data.readyForPickupOrders],
    ["Out for delivery", data.outForDeliveryOrders],
    ["Delivered", data.deliveredOrders],
    ["Cancelled", data.cancelledOrders],
    ["Rejected", data.rejectedOrders],
  ] as const;

  return (
    <div className="space-y-7">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Kitchen operations</p>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Kitchen Dashboard</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">Monitor kitchen partners, availability and order flow across the platform.</p>
        </div>
        <Link href="/admin/kitchens" className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-xs font-bold text-primary-foreground">
          Manage kitchens <ArrowRight size={15} />
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kitchenStats.map((item) => <StatCard key={item.label} {...item} />)}
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
        <section className="rounded-2xl border border-border bg-card/70 p-5 shadow-sm backdrop-blur-xl sm:p-6">
          <div className="flex items-center gap-2">
            <Activity size={18} className="text-primary" />
            <h2 className="font-extrabold text-foreground">Kitchen order pipeline</h2>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Order counts by current platform status</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {orderStats.map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background/50 px-4 py-3">
                <span className="text-xs font-semibold text-muted-foreground">{label}</span>
                <span className="text-lg font-extrabold tabular-nums text-foreground">{number(value)}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card/70 p-5 shadow-sm backdrop-blur-xl sm:p-6">
          <div className="flex items-center gap-2">
            <Clock3 size={18} className="text-primary" />
            <h2 className="font-extrabold text-foreground">Kitchen activity summary</h2>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Operational counts from the admin dashboard service</p>
          <div className="mt-5 space-y-4">
            {[
              ["Closed kitchens", data.closedKitchens],
              ["Today's orders", data.todayOrders],
              ["All orders", data.totalOrders],
            ].map(([label, value]) => (
              <div key={String(label)} className="flex items-center justify-between border-b border-border pb-3 last:border-0">
                <span className="text-xs font-semibold text-muted-foreground">{label}</span>
                <span className="text-sm font-extrabold text-foreground">{number(Number(value))}</span>
              </div>
            ))}
          </div>
          <Link href="/admin/orders" className="mt-3 inline-flex items-center gap-2 text-xs font-bold text-primary hover:underline">
            View all orders <ArrowRight size={14} />
          </Link>
        </section>
      </div>
      {query.isFetching && <p className="text-right text-[10px] text-muted-foreground">Refreshing kitchen data…</p>}
    </div>
  );
}
