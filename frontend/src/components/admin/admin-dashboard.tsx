"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Activity, ArrowRight, ArrowUpRight, Banknote, CheckCircle2, CircleAlert,
  Clock3, PackageCheck, RefreshCw, Store, Users, Wallet,
} from "lucide-react";
import { GlassCard } from "@/components/common/glass-card";
import { SectionHeading } from "@/components/common/section-heading";
import { adminApi, type AdminDashboardResponse } from "@/services/admin-api";
import { useAuthStore } from "@/stores/auth-store";

const numberFormat = new Intl.NumberFormat("en-IN");
const currencyFormat = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

function formatNumber(value: number) {
  return numberFormat.format(value ?? 0);
}

function formatCurrency(value: number) {
  return currencyFormat.format(value ?? 0);
}

function MetricCard({
  label,
  value,
  note,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  note: string;
  icon: typeof Wallet;
  tone: "orange" | "green" | "blue" | "purple";
}) {
  const tones = {
    orange: "bg-[#fce8e1] text-[#d94c36] dark:bg-[#4b2b25] dark:text-[#ff9b87]",
    green: "bg-[#e8f3e7] text-[#47714c] dark:bg-[#29442e] dark:text-[#bce1c0]",
    blue: "bg-[#e7efff] text-[#4265a6] dark:bg-[#273653] dark:text-[#b9ccf5]",
    purple: "bg-[#f0eafd] text-[#7652a7] dark:bg-[#392d4c] dark:text-[#d5c2f4]",
  };

  return (
    <GlassCard padding="md">
      <span className={`inline-flex rounded-xl p-2.5 ${tones[tone]}`}><Icon size={19} /></span>
      <p className="mt-5 text-xs font-semibold text-muted-foreground">{label}</p>
      <p className="mt-1 break-words text-2xl font-extrabold tracking-tight text-foreground">{value}</p>
      <p className="mt-1 text-[10px] text-muted-foreground">{note}</p>
    </GlassCard>
  );
}

function ProgressRow({
  label,
  value,
  total,
  color,
}: {
  label: string;
  value: number;
  total: number;
  color: string;
}) {
  const percentage = total > 0 ? Math.min(100, Math.round((value / total) * 100)) : 0;

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold text-foreground">{label}</span>
        <span className="shrink-0 text-[10px] font-semibold tabular-nums text-muted-foreground">
          {formatNumber(value)} · {percentage}%
        </span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#eee2d9] dark:bg-white/10">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${percentage}%` }} />
      </div>
    </div>
  );
}

function DashboardLoading() {
  return (
    <div className="space-y-6" aria-label="Loading dashboard" aria-busy="true">
      <div className="h-20 animate-pulse rounded-2xl bg-muted/70" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => <div key={item} className="h-36 animate-pulse rounded-2xl bg-muted/70" />)}
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <div className="h-72 animate-pulse rounded-2xl bg-muted/70" />
        <div className="h-72 animate-pulse rounded-2xl bg-muted/70" />
      </div>
    </div>
  );
}

function DashboardContent({ data }: { data: AdminDashboardResponse }) {
  const orderStates = useMemo(() => [
    { label: "Placed", value: data.placedOrders, color: "bg-[#8d79c5]" },
    { label: "Accepted", value: data.acceptedOrders, color: "bg-[#6387c5]" },
    { label: "Preparing", value: data.preparingOrders, color: "bg-[#d99b42]" },
    { label: "Ready for pickup", value: data.readyForPickupOrders, color: "bg-[#d47b55]" },
    { label: "Out for delivery", value: data.outForDeliveryOrders, color: "bg-[#4f9b9b]" },
    { label: "Delivered", value: data.deliveredOrders, color: "bg-[#54845b]" },
    { label: "Cancelled", value: data.cancelledOrders, color: "bg-[#c96b65]" },
    { label: "Rejected", value: data.rejectedOrders, color: "bg-[#9b5968]" },
  ], [data]);

  const pendingActions = data.pendingUsers + data.pendingRefunds;
  const cards = [
    {
      label: "Total users",
      value: formatNumber(data.totalUsers),
      note: `${formatNumber(data.activeUsers)} active accounts`,
      icon: Users,
      tone: "blue" as const,
    },
    {
      label: "Total kitchens",
      value: formatNumber(data.totalKitchens),
      note: `${formatNumber(data.openKitchens)} currently open`,
      icon: Store,
      tone: "green" as const,
    },
    {
      label: "Total orders",
      value: formatNumber(data.totalOrders),
      note: `${formatNumber(data.todayOrders)} orders today`,
      icon: PackageCheck,
      tone: "purple" as const,
    },
    {
      label: "Today's paid revenue",
      value: formatCurrency(data.todayPaidRevenue),
      note: `${formatCurrency(data.totalProcessedRefundAmount)} processed refunds overall`,
      icon: Wallet,
      tone: "orange" as const,
    },
  ];

  return (
    <>
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => <MetricCard key={card.label} {...card} />)}
      </section>

      <div className="grid gap-5 xl:grid-cols-[1.45fr_1fr]">
        <GlassCard padding="lg">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
            <div>
              <h3 className="text-base font-extrabold text-foreground">Order status overview</h3>
              <p className="mt-1 text-xs text-muted-foreground">Current distribution of all recorded orders</p>
            </div>
            <span className="rounded-lg bg-muted px-3 py-2 text-[10px] font-bold text-muted-foreground">
              {formatNumber(data.totalOrders)} total
            </span>
          </div>
          <div className="mt-6 space-y-4">
            {orderStates.map((state) => (
              <ProgressRow key={state.label} label={state.label} value={state.value} total={data.totalOrders} color={state.color} />
            ))}
          </div>
        </GlassCard>

        <div className="space-y-5">
          <GlassCard padding="lg">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-foreground">Kitchen operations</h3>
                <p className="mt-1 text-xs text-muted-foreground">Partner availability and account status</p>
              </div>
              <Store size={19} className="text-muted-foreground" />
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3">
              {[
                ["Enabled", data.enabledKitchens],
                ["Suspended", data.suspendedKitchens],
                ["Open now", data.openKitchens],
                ["Closed", data.closedKitchens],
              ].map(([label, value]) => (
                <div key={String(label)} className="rounded-xl border border-border bg-white/35 p-3 dark:bg-white/[0.03]">
                  <p className="text-[10px] font-semibold text-muted-foreground">{label}</p>
                  <p className="mt-1 text-xl font-extrabold text-foreground">{formatNumber(Number(value))}</p>
                </div>
              ))}
            </div>
            <Link href="/admin/kitchens" className="mt-4 inline-flex items-center gap-1 text-xs font-extrabold text-[#b83c2b] hover:underline dark:text-[#ff9b87]">
              Manage kitchens <ArrowRight size={13} />
            </Link>
          </GlassCard>

          <GlassCard padding="lg">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-foreground">Refund overview</h3>
                <p className="mt-1 text-xs text-muted-foreground">Refund processing status</p>
              </div>
              <Banknote size={19} className="text-muted-foreground" />
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3">
              {[
                ["Total refunds", data.totalRefunds],
                ["Pending", data.pendingRefunds],
                ["Processed", data.processedRefunds],
                ["Failed", data.failedRefunds],
              ].map(([label, value]) => (
                <div key={String(label)} className="rounded-xl border border-border bg-white/35 p-3 dark:bg-white/[0.03]">
                  <p className="text-[10px] font-semibold text-muted-foreground">{label}</p>
                  <p className="mt-1 text-xl font-extrabold text-foreground">{formatNumber(Number(value))}</p>
                </div>
              ))}
            </div>
          </GlassCard>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <GlassCard padding="lg">
          <div className="flex items-center gap-2">
            <Users size={18} className="text-muted-foreground" />
            <h3 className="text-base font-extrabold text-foreground">User account health</h3>
          </div>
          <div className="mt-5 space-y-4">
            <ProgressRow label="Active users" value={data.activeUsers} total={data.totalUsers} color="bg-[#54845b]" />
            <ProgressRow label="Pending users" value={data.pendingUsers} total={data.totalUsers} color="bg-[#d99b42]" />
            <ProgressRow label="Disabled users" value={data.disabledUsers} total={data.totalUsers} color="bg-[#6387c5]" />
            <ProgressRow label="Locked users" value={data.lockedUsers} total={data.totalUsers} color="bg-[#c96b65]" />
          </div>
          <div className="mt-5 border-t border-border pt-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Account roles</p>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {[
                ["Customers", data.totalCustomers],
                ["Kitchen owners", data.totalKitchenOwners],
                ["Kitchen managers", data.totalKitchenManagers],
                ["Kitchen staff", data.totalKitchenStaff],
                ["Delivery persons", data.totalDeliveryPersons],
              ].map(([label, value]) => (
                <div key={String(label)}>
                  <p className="text-lg font-extrabold text-foreground">{formatNumber(Number(value))}</p>
                  <p className="text-[10px] text-muted-foreground">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </GlassCard>

        <GlassCard padding="lg">
          <div className="flex items-center gap-2">
            <Activity size={18} className="text-muted-foreground" />
            <h3 className="text-base font-extrabold text-foreground">Platform attention</h3>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Items that may need an administrator's review</p>
          <div className="mt-5 space-y-3">
            <div className="flex items-start gap-3 rounded-xl border border-[#f1d8cb] bg-[#fff5ef] p-3 dark:border-[#684236] dark:bg-[#35231e]">
              <CircleAlert size={17} className="mt-0.5 shrink-0 text-[#b85b42]" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-foreground">{formatNumber(data.pendingUsers)} pending user accounts</p>
                <p className="mt-1 text-[10px] leading-4 text-muted-foreground">Check whether any account needs an administrative decision.</p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-xl border border-[#f1d8cb] bg-[#fff5ef] p-3 dark:border-[#684236] dark:bg-[#35231e]">
              <Clock3 size={17} className="mt-0.5 shrink-0 text-[#b85b42]" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-foreground">{formatNumber(data.pendingRefunds)} pending refunds</p>
                <p className="mt-1 text-[10px] leading-4 text-muted-foreground">Review refund requests and their processing status.</p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-xl border border-border bg-muted/35 p-3">
              <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-[#54845b]" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-foreground">{formatNumber(data.enabledKitchens)} enabled kitchens</p>
                <p className="mt-1 text-[10px] leading-4 text-muted-foreground">{formatNumber(data.suspendedKitchens)} suspended · {formatNumber(data.closedKitchens)} currently closed.</p>
              </div>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href="/admin/customers" className="rounded-xl border border-border px-3 py-2 text-[11px] font-bold text-foreground hover:bg-muted">Review users</Link>
            <Link href="/admin/payments" className="rounded-xl border border-border px-3 py-2 text-[11px] font-bold text-foreground hover:bg-muted">Review refunds</Link>
          </div>
          <div className="mt-5 flex items-center gap-2 border-t border-border pt-4 text-[10px] text-muted-foreground">
            <ArrowUpRight size={13} /> Pending attention count: {formatNumber(pendingActions)}
          </div>
        </GlassCard>
      </div>
    </>
  );
}

export function AdminDashboard() {
  const user = useAuthStore((state) => state.user);
  const [todayLabel, setTodayLabel] = useState("");
  const [greeting, setGreeting] = useState("Welcome");

  const dashboardQuery = useQuery({
    queryKey: ["admin", "dashboard"],
    queryFn: adminApi.getDashboard,
    staleTime: 60_000,
    refetchInterval: 60_000,
    retry: 1,
  });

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
        <SectionHeading
          eyebrow={todayLabel || "Platform overview"}
          title={`${greeting}, ${user?.fullName?.split(" ")[0] || "Admin"}`}
          description="Here’s your platform operations overview for today."
        />
        <Link href="/admin/reports" className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#f05a43] px-4 py-3 text-xs font-bold text-white shadow-lg shadow-[#f05a43]/20 transition hover:bg-[#dc4b36]">
          <Activity size={16} /> View platform reports
        </Link>
      </div>

      {dashboardQuery.isLoading && <DashboardLoading />}

      {dashboardQuery.isError && (
        <GlassCard padding="lg">
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
            <span className="rounded-xl bg-red-500/10 p-3 text-red-600 dark:text-red-300"><CircleAlert size={20} /></span>
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-extrabold text-foreground">Dashboard data could not be loaded</h2>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">Check that the backend is running and your administrator session is valid, then try again.</p>
            </div>
            <button onClick={() => void dashboardQuery.refetch()} className="inline-flex items-center gap-2 rounded-xl border border-border px-3 py-2 text-xs font-bold text-foreground hover:bg-muted">
              <RefreshCw size={14} /> Retry
            </button>
          </div>
        </GlassCard>
      )}

      {dashboardQuery.data && <DashboardContent data={dashboardQuery.data} />}

      {dashboardQuery.isFetching && !dashboardQuery.isLoading && (
        <p className="text-right text-[10px] text-muted-foreground">Refreshing dashboard data…</p>
      )}
    </div>
  );
}
