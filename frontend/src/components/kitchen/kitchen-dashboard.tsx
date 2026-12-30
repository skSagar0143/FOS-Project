"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import axios from "axios";
import {
  Activity, ArrowRight, CheckCircle2, ChefHat, ClipboardList, Clock3,
  IndianRupee, LoaderCircle, PackageCheck, RefreshCw, ShoppingBasket,
  ShoppingBag, Users, Utensils, XCircle,
} from "lucide-react";
import { GlassCard } from "@/components/common/glass-card";
import { SectionHeading } from "@/components/common/section-heading";
import { SelectInput } from "@/components/form";
import { getApi } from "@/services/api";
import { useAuthStore } from "@/stores/auth-store";
import { useToast } from "@/providers/toast-provider";

type Kitchen = { id: number; kitchenName: string };
type RecentOrder = {
  orderNumber: string;
  customerName: string;
  status: string;
  totalAmount: number;
  createdAt: string;
};
type Dashboard = {
  date: string;
  totalOrders: number;
  pendingOrders: number;
  preparingOrders: number;
  readyForPickupOrders: number;
  outForDeliveryOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  uniqueCustomers: number;
  grossPaidRevenue: number;
  recentOrders: RecentOrder[];
};

function errorMessage(error: unknown) {
  if (axios.isAxiosError(error)) {
    const body = error.response?.data as { message?: string; detail?: string; error?: string } | undefined;
    return body?.message || body?.detail || body?.error || error.message || "Please try again.";
  }
  return error instanceof Error ? error.message : "Something went wrong.";
}

function money(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function dateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit",
  }).format(date);
}

function statusLabel(status: string) {
  return status.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
}

const statusStyles: Record<string, string> = {
  PLACED: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  PREPARING: "bg-sky-500/10 text-sky-700 dark:text-sky-300",
  READY_FOR_PICKUP: "bg-violet-500/10 text-violet-700 dark:text-violet-300",
  OUT_FOR_DELIVERY: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300",
  DELIVERED: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  CANCELLED: "bg-red-500/10 text-red-700 dark:text-red-300",
};

const quickLinks = [
  { label: "Manage menu", description: "Add dishes, update prices and availability.", href: "/kitchen/menu", icon: Utensils },
  { label: "View orders", description: "Review incoming orders and update progress.", href: "/kitchen/orders", icon: ClipboardList },
  { label: "Manage staff", description: "Add team members and manage kitchen roles.", href: "/kitchen/staff", icon: Users },
  { label: "Inventory", description: "Keep track of kitchen stock and ingredients.", href: "/kitchen/inventory", icon: ShoppingBasket },
];

export function KitchenDashboard() {
  const user = useAuthStore((state) => state.user);
  const { toast } = useToast();
  const [kitchens, setKitchens] = useState<Kitchen[]>([]);
  const [kitchenId, setKitchenId] = useState("");
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [loadingKitchens, setLoadingKitchens] = useState(true);
  const [loadingDashboard, setLoadingDashboard] = useState(false);
  const [pageError, setPageError] = useState("");

  const loadKitchens = useCallback(async () => {
    setLoadingKitchens(true);
    setPageError("");
    try {
      const result = await getApi<Kitchen[]>("/kitchen/accessible");
      const ownedKitchens = result || [];
      setKitchens(ownedKitchens);
      setKitchenId((current) =>
        ownedKitchens.some((item) => String(item.id) === current)
          ? current
          : ownedKitchens.length ? String(ownedKitchens[0].id) : "",
      );
    } catch (error) {
      const message = errorMessage(error);
      setPageError(message);
      toast("error", "Could not load kitchens", message);
    } finally {
      setLoadingKitchens(false);
    }
  }, [toast]);

  const loadDashboard = useCallback(async () => {
    if (!kitchenId) {
      setDashboard(null);
      return;
    }
    setLoadingDashboard(true);
    setPageError("");
    try {
      const result = await getApi<Dashboard>("/kitchen/dashboard/today", {
        params: { kitchenId: Number(kitchenId) },
      });
      setDashboard(result);
    } catch (error) {
      const message = errorMessage(error);
      setDashboard(null);
      setPageError(message);
      toast("error", "Could not load dashboard", message);
    } finally {
      setLoadingDashboard(false);
    }
  }, [kitchenId, toast]);

  useEffect(() => { void loadKitchens(); }, [loadKitchens]);
  useEffect(() => { if (kitchenId) void loadDashboard(); }, [kitchenId, loadDashboard]);

  const selectedKitchen = useMemo(
    () => kitchens.find((item) => String(item.id) === kitchenId),
    [kitchens, kitchenId],
  );

  const todayLabel = useMemo(() => new Intl.DateTimeFormat("en-IN", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  }).format(new Date()), []);

  const metrics = dashboard ? [
    { label: "Total orders today", value: dashboard.totalOrders, note: "All orders received today", icon: ShoppingBag },
    { label: "Pending orders", value: dashboard.pendingOrders, note: "Waiting to be processed", icon: ClipboardList },
    { label: "Preparing", value: dashboard.preparingOrders, note: "Currently in preparation", icon: Clock3 },
    { label: "Paid revenue", value: money(dashboard.grossPaidRevenue), note: "Paid and partially refunded orders", icon: IndianRupee },
  ] : [];

  const orderStatuses = dashboard ? [
    { label: "Pending", value: dashboard.pendingOrders, icon: ClipboardList },
    { label: "Preparing", value: dashboard.preparingOrders, icon: ChefHat },
    { label: "Ready for pickup", value: dashboard.readyForPickupOrders, icon: PackageCheck },
    { label: "Out for delivery", value: dashboard.outForDeliveryOrders, icon: Activity },
    { label: "Delivered", value: dashboard.deliveredOrders, icon: CheckCircle2 },
    { label: "Cancelled", value: dashboard.cancelledOrders, icon: XCircle },
  ] : [];

  return (
    <div className="space-y-7">
      <SectionHeading
        eyebrow={todayLabel}
        title={`Welcome, ${user?.fullName?.trim().split(/\s+/)[0] || "there"}`}
        description="Your kitchen's daily operations, orders and earnings at a glance."
        action={
          <button type="button" onClick={() => void loadDashboard()} disabled={!kitchenId || loadingDashboard}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-card/70 px-4 py-3 text-xs font-bold text-foreground transition hover:bg-muted disabled:opacity-50 sm:w-auto">
            <RefreshCw size={15} className={loadingDashboard ? "animate-spin" : ""} /> Refresh
          </button>
        }
      />

      {loadingKitchens ? (
        <GlassCard className="flex items-center justify-center gap-3 py-14">
          <LoaderCircle size={20} className="animate-spin text-primary" />
          <span className="text-sm text-muted-foreground">Loading your kitchens...</span>
        </GlassCard>
      ) : kitchens.length === 0 ? (
        <GlassCard className="py-12 text-center">
          <ChefHat size={30} className="mx-auto text-primary" />
          <h3 className="mt-4 text-base font-extrabold text-foreground">No kitchen found</h3>
          <p className="mx-auto mt-2 max-w-md text-xs leading-5 text-muted-foreground">
            Your dashboard will show daily orders and earnings after a kitchen has been assigned to your account.
          </p>
        </GlassCard>
      ) : (
        <>
          <GlassCard padding="md">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-bold text-muted-foreground">Selected kitchen</p>
                <h2 className="mt-1 text-lg font-extrabold text-foreground">{selectedKitchen?.kitchenName || "Kitchen dashboard"}</h2>
              </div>
              {kitchens.length > 1 && (
                <div className="w-full sm:max-w-xs">
                  <SelectInput label="Switch kitchen" value={kitchenId}
                    onChange={(event) => setKitchenId(event.target.value)}
                    options={kitchens.map((item) => ({ value: String(item.id), label: item.kitchenName || `Kitchen #${item.id}` }))} />
                </div>
              )}
            </div>
          </GlassCard>

          {pageError && <div role="alert" className="rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-xs text-destructive">{pageError}</div>}

          {loadingDashboard ? (
            <GlassCard className="flex items-center justify-center gap-3 py-14">
              <LoaderCircle size={20} className="animate-spin text-primary" />
              <span className="text-sm text-muted-foreground">Loading today's kitchen activity...</span>
            </GlassCard>
          ) : dashboard ? (
            <>
              <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {metrics.map(({ label, value, note, icon: Icon }) => (
                  <GlassCard key={label} padding="md">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs font-semibold text-muted-foreground">{label}</span>
                      <span className="rounded-xl bg-primary/10 p-2.5 text-primary"><Icon size={18} /></span>
                    </div>
                    <p className="mt-3 break-words text-2xl font-extrabold text-foreground">{value}</p>
                    <p className="mt-1 text-[10px] text-muted-foreground">{note}</p>
                  </GlassCard>
                ))}
              </section>

              <section className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.8fr)]">
                <GlassCard>
                  <div className="flex items-start justify-between gap-3">
                    <div><h2 className="text-sm font-extrabold text-foreground">Order status overview</h2><p className="mt-1 text-xs text-muted-foreground">Today's order progress</p></div>
                    <Link href="/kitchen/orders" className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-primary hover:underline">All orders <ArrowRight size={13} /></Link>
                  </div>
                  <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {orderStatuses.map(({ label, value, icon: Icon }) => (
                      <div key={label} className="rounded-xl border border-border bg-background/55 p-3">
                        <div className="flex items-center justify-between gap-2"><span className="text-[11px] font-semibold text-muted-foreground">{label}</span><Icon size={15} className="text-primary" /></div>
                        <p className="mt-2 text-xl font-extrabold text-foreground">{value}</p>
                      </div>
                    ))}
                  </div>
                </GlassCard>

                <GlassCard>
                  <div className="flex items-center gap-2"><Users size={17} className="text-primary" /><h2 className="text-sm font-extrabold text-foreground">Customer activity</h2></div>
                  <p className="mt-1 text-xs text-muted-foreground">Unique customers who ordered today</p>
                  <p className="mt-5 text-3xl font-extrabold text-foreground">{dashboard.uniqueCustomers}</p>
                  <p className="mt-1 text-[10px] text-muted-foreground">Customers with at least one order today</p>
                </GlassCard>
              </section>

              <GlassCard>
                <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                  <div><h2 className="text-sm font-extrabold text-foreground">Recent orders</h2><p className="mt-1 text-xs text-muted-foreground">Latest 10 orders received today</p></div>
                  <Link href="/kitchen/orders" className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline">Manage orders <ArrowRight size={13} /></Link>
                </div>
                {dashboard.recentOrders?.length ? (
                  <div className="space-y-2">
                    {dashboard.recentOrders.map((order) => (
                      <div key={order.orderNumber} className="flex flex-col gap-2 rounded-xl border border-border bg-background/55 p-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-extrabold text-foreground">#{order.orderNumber}</p>
                          <p className="mt-1 truncate text-[11px] text-muted-foreground">{order.customerName} · {dateTime(order.createdAt)}</p>
                        </div>
                        <div className="flex items-center justify-between gap-3 sm:justify-end">
                          <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${statusStyles[order.status] || "bg-muted text-muted-foreground"}`}>{statusLabel(order.status)}</span>
                          <span className="min-w-20 text-right text-xs font-extrabold text-foreground">{money(order.totalAmount)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-border px-4 py-10 text-center">
                    <ClipboardList size={22} className="mx-auto text-muted-foreground" />
                    <p className="mt-2 text-xs font-bold text-foreground">No orders today yet</p>
                    <p className="mt-1 text-[11px] text-muted-foreground">New orders will appear here when customers place them.</p>
                  </div>
                )}
              </GlassCard>
            </>
          ) : (
            <GlassCard className="py-10 text-center">
              <p className="text-sm font-bold text-foreground">Dashboard data is unavailable</p>
              <p className="mt-1 text-xs text-muted-foreground">Check the error above and try refreshing.</p>
            </GlassCard>
          )}
        </>
      )}

      <section>
        <div className="mb-4"><h2 className="text-base font-extrabold text-foreground">Quick access</h2><p className="mt-1 text-xs text-muted-foreground">Common tasks for your kitchen team</p></div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {quickLinks.filter((item) => {
            if (user?.role === "KITCHEN_STAFF") return ["/kitchen/orders", "/kitchen/inventory"].includes(item.href);
            if (user?.role === "KITCHEN_MANAGER") return item.href !== "/kitchen/staff" && item.href !== "/kitchen/menu";
            return true;
          }).map(({ label, description, href, icon: Icon }) => (
            <Link key={href} href={href} className="group rounded-2xl border border-border bg-card/75 p-5 transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg">
              <div className="flex items-center justify-between"><span className="rounded-xl bg-primary/10 p-2.5 text-primary"><Icon size={19} /></span><ArrowRight size={17} className="text-muted-foreground transition group-hover:translate-x-1 group-hover:text-primary" /></div>
              <h3 className="mt-4 text-sm font-extrabold text-foreground">{label}</h3>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">{description}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
