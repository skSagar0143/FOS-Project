"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Download, RefreshCw, TrendingUp, ShoppingBag, Users, CreditCard, Store } from "lucide-react";
import { GlassCard } from "@/components/common/glass-card";
import { SectionHeading } from "@/components/common/section-heading";
import { DatePicker, SelectInput } from "@/components/form";
import { getApi } from "@/services/api";

type RevenuePeriod = { period: string; totalOrders: number; revenue: number };
type RevenueReport = {
  startDate: string; endDate: string; groupBy: string; totalOrders: number; paidOrders: number;
  grossRevenue: number; processedRefunds: number; netRevenue: number; averageOrderValue: number;
  periods: RevenuePeriod[];
};
type OrderReport = {
  totalOrders: number; placedOrders: number; acceptedOrders: number; rejectedOrders: number;
  preparingOrders: number; readyForPickupOrders: number; outForDeliveryOrders: number;
  deliveredOrders: number; cancelledOrders: number; paidOrders: number; pendingPayments: number; failedPayments: number;
};
type CustomerReport = { newCustomers: number; repeatCustomers: number; uniqueOrderingCustomers: number };
type PaymentReport = { paymentStatuses: { paymentStatus: string; totalPayments: number; totalAmount: number }[] };
type KitchenReport = { kitchenId: number; kitchenName: string; totalOrders: number; totalRevenue: number };

function dateValue(date: Date) { const year = date.getFullYear(); const month = String(date.getMonth() + 1).padStart(2, "0"); const day = String(date.getDate()).padStart(2, "0"); return year + "-" + month + "-" + day; }
function currency(value?: number | null) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(value ?? 0);
}
function downloadCsv(rows: Record<string, unknown>[], name: string) {
  if (!rows.length) return;
  const keys = Object.keys(rows[0]);
  const csv = [keys, ...rows.map((row) => keys.map((key) => row[key] ?? ""))]
    .map((line) => line.map((value) => '"' + String(value).replaceAll('"', '""') + '"').join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url; anchor.download = name; anchor.click();
  URL.revokeObjectURL(url);
}
function Metric({ label, value, icon: Icon, note }: { label: string; value: string; icon: typeof TrendingUp; note?: string }) {
  return <GlassCard padding="md"><div className="flex items-center justify-between gap-3"><p className="text-xs font-semibold text-muted-foreground">{label}</p><span className="rounded-xl bg-primary/10 p-2 text-primary"><Icon size={17}/></span></div><p className="mt-3 text-2xl font-extrabold text-foreground">{value}</p>{note && <p className="mt-1 text-[10px] text-muted-foreground">{note}</p>}</GlassCard>;
}

export function AdminReports() {
  const today = useMemo(() => dateValue(new Date()), []);
  const monthStart = useMemo(() => { const d = new Date(); d.setDate(d.getDate() - 29); return dateValue(d); }, []);
  const [startDate, setStartDate] = useState(monthStart);
  const [endDate, setEndDate] = useState(today);
  const [groupBy, setGroupBy] = useState("DAILY");
  const [revenue, setRevenue] = useState<RevenueReport | null>(null);
  const [orders, setOrders] = useState<OrderReport | null>(null);
  const [customers, setCustomers] = useState<CustomerReport | null>(null);
  const [payments, setPayments] = useState<PaymentReport | null>(null);
  const [kitchens, setKitchens] = useState<KitchenReport[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!startDate || !endDate || startDate > endDate) {
      setError("Choose a valid date range. Start date must not be after end date.");
      return;
    }
    setLoading(true); setError("");
    const params = { startDate, endDate };
    try {
      const [revenueData, orderData, customerData, paymentData, kitchenData] = await Promise.all([
        getApi<RevenueReport>("/admin/reports/revenue", { params: { ...params, groupBy } }),
        getApi<OrderReport>("/admin/reports/orders", { params }),
        getApi<CustomerReport>("/admin/reports/customers", { params }),
        getApi<PaymentReport>("/admin/reports/payments", { params }),
        getApi<KitchenReport[]>("/admin/reports/kitchens/performance", { params }),
      ]);
      setRevenue(revenueData); setOrders(orderData); setCustomers(customerData);
      setPayments(paymentData); setKitchens(kitchenData ?? []);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not load platform reports.");
    } finally { setLoading(false); }
  }, [startDate, endDate, groupBy]);

  useEffect(() => { void load(); }, [load]);

  const maxRevenue = Math.max(1, ...(revenue?.periods ?? []).map((period) => Number(period.revenue ?? 0)));
  const reportRows = useMemo(() => revenue?.periods ?? [], [revenue]);

  return <div className="space-y-6">
    <SectionHeading eyebrow="Platform intelligence" title="Reports & analytics" description="Revenue, orders, customers, payments and kitchen performance for a selected reporting period."
      action={<button onClick={() => downloadCsv(reportRows as unknown as Record<string, unknown>[], "fos-revenue-periods.csv")} disabled={!reportRows.length} className="inline-flex items-center gap-2 rounded-xl bg-[#f05a43] px-4 py-3 text-xs font-bold text-white disabled:opacity-40"><Download size={15}/> Export revenue CSV</button>}/>
    <GlassCard padding="md">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_180px_auto] lg:items-end">
        <DatePicker label="Start date" value={startDate} max={endDate || undefined} onChange={(event) => setStartDate(event.target.value)}/>
        <DatePicker label="End date" value={endDate} min={startDate || undefined} max={today} onChange={(event) => setEndDate(event.target.value)}/>
        <SelectInput label="Revenue grouping" value={groupBy} onChange={(event) => setGroupBy(event.target.value)} options={[{value:"DAILY",label:"Daily"},{value:"WEEKLY",label:"Weekly"},{value:"MONTHLY",label:"Monthly"}]}/>
        <button onClick={() => void load()} disabled={loading} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-border px-4 py-2 text-xs font-bold text-foreground hover:bg-muted disabled:opacity-50"><RefreshCw size={14} className={loading ? "animate-spin" : ""}/>Apply filters</button>
      </div>
    </GlassCard>
    {error && <div role="alert" className="rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-xs text-destructive">{error}</div>}
    {loading && !revenue ? <GlassCard padding="lg"><p className="text-center text-xs text-muted-foreground">Loading platform analytics…</p></GlassCard> : <>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Net revenue" value={currency(revenue?.netRevenue)} icon={TrendingUp} note="Gross revenue less processed refunds"/>
        <Metric label="Total orders" value={(orders?.totalOrders ?? revenue?.totalOrders ?? 0).toLocaleString("en-IN")} icon={ShoppingBag}/>
        <Metric label="Paid orders" value={(revenue?.paidOrders ?? orders?.paidOrders ?? 0).toLocaleString("en-IN")} icon={CreditCard}/>
        <Metric label="Average order value" value={currency(revenue?.averageOrderValue)} icon={Store}/>
        <Metric label="New customers" value={(customers?.newCustomers ?? 0).toLocaleString("en-IN")} icon={Users}/>
        <Metric label="Repeat customers" value={(customers?.repeatCustomers ?? 0).toLocaleString("en-IN")} icon={Users}/>
        <Metric label="Unique ordering customers" value={(customers?.uniqueOrderingCustomers ?? 0).toLocaleString("en-IN")} icon={Users}/>
        <Metric label="Processed refunds" value={currency(revenue?.processedRefunds)} icon={CreditCard}/>
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <GlassCard padding="md">
          <div className="mb-4 flex items-center justify-between"><div><h3 className="text-sm font-extrabold text-foreground">Revenue trend</h3><p className="mt-1 text-[10px] text-muted-foreground">{groupBy.toLowerCase()} breakdown · {reportRows.length} periods</p></div><span className="text-sm font-extrabold text-foreground">{currency(revenue?.grossRevenue)}</span></div>
          {reportRows.length ? <div className="space-y-3">{reportRows.map((period) => <div key={period.period} className="grid grid-cols-[82px_1fr_auto] items-center gap-3 text-[10px]"><span className="truncate text-muted-foreground">{period.period}</span><div className="h-2.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{width: Math.max(1, Number(period.revenue ?? 0) / maxRevenue * 100) + "%"}}/></div><span className="w-24 text-right font-bold text-foreground">{currency(period.revenue)}</span></div>)}</div> : <p className="py-8 text-center text-xs text-muted-foreground">No revenue periods in this date range.</p>}
        </GlassCard>
        <GlassCard padding="md">
          <h3 className="text-sm font-extrabold text-foreground">Order lifecycle</h3><p className="mt-1 text-[10px] text-muted-foreground">Order counts for the selected period</p>
          <div className="mt-4 grid grid-cols-2 gap-3">{[
            ["Placed",orders?.placedOrders],["Accepted",orders?.acceptedOrders],["Rejected",orders?.rejectedOrders],
            ["Preparing",orders?.preparingOrders],["Ready for pickup",orders?.readyForPickupOrders],
            ["Out for delivery",orders?.outForDeliveryOrders],["Delivered",orders?.deliveredOrders],["Cancelled",orders?.cancelledOrders],
          ].map(([label,value]) => <div key={String(label)} className="rounded-xl border border-border p-3"><p className="text-[10px] text-muted-foreground">{label}</p><p className="mt-1 text-lg font-extrabold text-foreground">{Number(value ?? 0).toLocaleString("en-IN")}</p></div>)}</div>
        </GlassCard>
        <GlassCard padding="md">
          <h3 className="text-sm font-extrabold text-foreground">Payment outcomes</h3><p className="mt-1 text-[10px] text-muted-foreground">Payment status distribution</p>
          <div className="mt-4 space-y-3">{(payments?.paymentStatuses ?? []).map((item) => <div key={item.paymentStatus} className="flex items-center justify-between gap-3 rounded-xl border border-border p-3"><div><p className="text-xs font-bold text-foreground">{item.paymentStatus.replaceAll("_"," ")}</p><p className="mt-1 text-[10px] text-muted-foreground">{item.totalPayments} payments</p></div><p className="text-xs font-extrabold text-foreground">{currency(item.totalAmount)}</p></div>)}{!payments?.paymentStatuses?.length && <p className="py-6 text-center text-xs text-muted-foreground">No payment records for this period.</p>}</div>
        </GlassCard>
        <GlassCard padding="md">
          <div className="mb-4 flex items-center justify-between"><div><h3 className="text-sm font-extrabold text-foreground">Kitchen performance</h3><p className="mt-1 text-[10px] text-muted-foreground">Ranked by backend report order</p></div><button onClick={() => downloadCsv(kitchens as unknown as Record<string, unknown>[], "fos-kitchen-performance.csv")} disabled={!kitchens.length} className="text-[10px] font-bold text-primary disabled:opacity-40">Export CSV</button></div>
          <div className="overflow-x-auto"><table className="w-full min-w-[360px] text-left text-xs"><thead><tr className="border-b border-border text-[10px] text-muted-foreground"><th className="pb-2">Kitchen</th><th className="pb-2 text-right">Orders</th><th className="pb-2 text-right">Revenue</th></tr></thead><tbody>{kitchens.map((kitchen) => <tr key={kitchen.kitchenId} className="border-b border-border/60"><td className="py-3 font-semibold text-foreground">{kitchen.kitchenName}</td><td className="py-3 text-right text-muted-foreground">{kitchen.totalOrders}</td><td className="py-3 text-right font-bold text-foreground">{currency(kitchen.totalRevenue)}</td></tr>)}</tbody></table>{!kitchens.length && <p className="py-6 text-center text-xs text-muted-foreground">No kitchen performance data available.</p>}</div>
        </GlassCard>
      </div>
    </>}
  </div>;
}
