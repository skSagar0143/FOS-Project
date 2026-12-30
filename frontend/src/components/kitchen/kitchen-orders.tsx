"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  Check, ChefHat, Eye, LoaderCircle, PackageCheck, RefreshCw,
  ShoppingBag, X, XCircle,
} from "lucide-react";
import { GlassCard } from "@/components/common/glass-card";
import { SectionHeading } from "@/components/common/section-heading";
import { DatePicker, SearchInput, SelectInput, TextArea } from "@/components/form";
import { getApi, postApi } from "@/services/api";
import { useToast } from "@/providers/toast-provider";

type Kitchen = { id: number; kitchenName: string };
type OrderItem = {
  id: number;
  foodItemId: number;
  foodName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
};
type KitchenOrder = {
  id: number;
  orderNumber: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  items: OrderItem[];
  deliveryName: string;
  deliveryPhone: string;
  addressLine1: string;
  addressLine2?: string;
  landmark?: string;
  city: string;
  state: string;
  pincode: string;
  subtotal: number;
  deliveryFee: number;
  taxAmount: number;
  discountAmount: number;
  totalAmount: number;
  customerNote?: string;
  cancellationReason?: string;
  createdAt: string;
};

const statusOptions = [
  { value: "", label: "All order statuses" },
  { value: "PLACED", label: "New / Pending" },
  { value: "ACCEPTED", label: "Accepted" },
  { value: "PREPARING", label: "Preparing" },
  { value: "READY_FOR_PICKUP", label: "Ready for pickup" },
  { value: "OUT_FOR_DELIVERY", label: "Out for delivery" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "REJECTED", label: "Rejected" },
  { value: "CANCELLED", label: "Cancelled" },
];

const statusClass: Record<string, string> = {
  PLACED: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  ACCEPTED: "bg-cyan-500/10 text-cyan-700 dark:text-cyan-300",
  PREPARING: "bg-sky-500/10 text-sky-700 dark:text-sky-300",
  READY_FOR_PICKUP: "bg-violet-500/10 text-violet-700 dark:text-violet-300",
  OUT_FOR_DELIVERY: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300",
  DELIVERED: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  REJECTED: "bg-red-500/10 text-red-700 dark:text-red-300",
  CANCELLED: "bg-red-500/10 text-red-700 dark:text-red-300",
};

function messageFrom(error: unknown) {
  if (axios.isAxiosError(error)) {
    const body = error.response?.data as { message?: string; detail?: string; error?: string } | undefined;
    return body?.message || body?.detail || body?.error || error.message || "Please try again.";
  }
  return error instanceof Error ? error.message : "Something went wrong.";
}

function money(value?: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function titleCase(value: string) {
  return value.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function dateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  }).format(date);
}

export function KitchenOrders() {
  const { toast } = useToast();
  const [kitchens, setKitchens] = useState<Kitchen[]>([]);
  const [kitchenId, setKitchenId] = useState("");
  const [orders, setOrders] = useState<KitchenOrder[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<KitchenOrder | null>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [loadingKitchens, setLoadingKitchens] = useState(true);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [busyAction, setBusyAction] = useState("");
  const [pageError, setPageError] = useState("");

  const loadKitchens = useCallback(async () => {
    setLoadingKitchens(true);
    try {
      const data = await getApi<Kitchen[]>("/kitchen/accessible");
      setKitchens(data || []);
      setKitchenId((current) => data?.some((item) => String(item.id) === current)
        ? current : data?.length ? String(data[0].id) : "");
    } catch (error) {
      const message = messageFrom(error);
      setPageError(message);
      toast("error", "Could not load kitchens", message);
    } finally {
      setLoadingKitchens(false);
    }
  }, [toast]);

  const loadOrders = useCallback(async () => {
    if (!kitchenId) {
      setOrders([]);
      return;
    }
    setLoadingOrders(true);
    setPageError("");
    try {
      const params: Record<string, string | number> = { kitchenId: Number(kitchenId) };
      if (status) params.status = status;
      if (search.trim()) params.search = search.trim();
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      const data = await getApi<KitchenOrder[]>("/kitchen/orders", { params });
      setOrders(data || []);
    } catch (error) {
      const message = messageFrom(error);
      setPageError(message);
      setOrders([]);
      toast("error", "Could not load orders", message);
    } finally {
      setLoadingOrders(false);
    }
  }, [kitchenId, status, search, startDate, endDate, toast]);

  useEffect(() => { void loadKitchens(); }, [loadKitchens]);
  useEffect(() => { void loadOrders(); }, [loadOrders]);

  const counts = useMemo(() => ({
    total: orders.length,
    pending: orders.filter((order) => order.status === "PLACED").length,
    preparing: orders.filter((order) => order.status === "PREPARING").length,
    ready: orders.filter((order) => order.status === "READY_FOR_PICKUP").length,
  }), [orders]);

  const openDetails = async (order: KitchenOrder) => {
    setSelectedOrder(order);
    try {
      const detail = await getApi<KitchenOrder>(`/kitchen/orders/${order.id}`, {
        params: { kitchenId: Number(kitchenId) },
      });
      setSelectedOrder(detail);
    } catch (error) {
      toast("error", "Could not load order details", messageFrom(error));
    }
  };

  const runAction = async (action: "accept" | "reject" | "start-preparation" | "ready-for-pickup") => {
    if (!selectedOrder || !kitchenId) return;
    if (action === "reject" && !rejectReason.trim()) {
      toast("error", "Reason required", "Enter a reason before rejecting this order.");
      return;
    }
    setBusyAction(action);
    try {
      const payload = action === "reject" ? { reason: rejectReason.trim() } : undefined;
      const updated = await postApi<KitchenOrder>(
        `/kitchen/orders/${selectedOrder.id}/${action}?kitchenId=${Number(kitchenId)}`,
        payload,
      );
      setSelectedOrder(updated);
      setRejectReason("");
      toast("success", "Order updated", `Order #${updated.orderNumber} is now ${titleCase(updated.status)}.`);
      await loadOrders();
    } catch (error) {
      toast("error", "Order update failed", messageFrom(error));
    } finally {
      setBusyAction("");
    }
  };

  const actionButtons = (order: KitchenOrder) => {
    if (order.status === "PLACED") return (
      <>
        <button type="button" onClick={() => void runAction("accept")} disabled={Boolean(busyAction)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50"><Check size={14}/>Accept order</button>
        <button type="button" onClick={() => void runAction("reject")} disabled={Boolean(busyAction)} className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-500/30 px-3 py-2.5 text-xs font-bold text-red-600 transition hover:bg-red-500/10 disabled:opacity-50"><XCircle size={14}/>Reject</button>
      </>
    );
    if (order.status === "ACCEPTED") return <button type="button" onClick={() => void runAction("start-preparation")} disabled={Boolean(busyAction)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-3 py-2.5 text-xs font-bold text-primary-foreground disabled:opacity-50"><ChefHat size={14}/>Start preparation</button>;
    if (order.status === "PREPARING") return <button type="button" onClick={() => void runAction("ready-for-pickup")} disabled={Boolean(busyAction)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-3 py-2.5 text-xs font-bold text-white disabled:opacity-50"><PackageCheck size={14}/>Mark ready for pickup</button>;
    return null;
  };

  return (
    <div className="space-y-6">
      <SectionHeading eyebrow="Kitchen management" title="Orders" description="Review incoming orders, manage preparation and track fulfilment." action={
        <button type="button" onClick={() => void loadOrders()} disabled={loadingOrders || !kitchenId} className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-card/70 px-4 py-3 text-xs font-bold text-foreground transition hover:bg-muted disabled:opacity-50 sm:w-auto"><RefreshCw size={14} className={loadingOrders ? "animate-spin" : ""}/>Refresh orders</button>
      }/>

      {loadingKitchens ? (
        <GlassCard className="py-12">
          <div className="flex items-center justify-center gap-3">
            <LoaderCircle size={19} className="animate-spin text-primary" />
            <span className="text-xs font-semibold text-muted-foreground">Loading accessible kitchens...</span>
          </div>
        </GlassCard>
      ) : kitchens.length === 0 ? (
        <GlassCard className="py-12 text-center">
          <ChefHat size={30} className="mx-auto text-primary" />
          <h3 className="mt-3 text-sm font-extrabold text-foreground">No kitchen access found</h3>
          <p className="mt-2 text-xs text-muted-foreground">A kitchen must be assigned to your owner or manager account before its orders can appear here.</p>
        </GlassCard>
      ) : (
        <>
          <GlassCard padding="md">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <div className="sm:col-span-2"><SelectInput label="Kitchen" value={kitchenId} onChange={(event) => setKitchenId(event.target.value)} options={kitchens.map((kitchen) => ({ value: String(kitchen.id), label: kitchen.kitchenName }))}/></div>
              <div><p className="mb-1.5 text-xs font-semibold text-muted-foreground">Total matching orders</p><p className="rounded-xl border border-border bg-background/60 px-3 py-3 text-lg font-extrabold text-foreground">{counts.total}</p></div>
              <div><p className="mb-1.5 text-xs font-semibold text-muted-foreground">Pending / Preparing / Ready</p><p className="rounded-xl border border-border bg-background/60 px-3 py-3 text-sm font-extrabold text-foreground">{counts.pending} / {counts.preparing} / {counts.ready}</p></div>
            </div>
          </GlassCard>

          <GlassCard padding="md">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <div className="xl:col-span-2"><SearchInput label="Search orders" aria-label="Search order number or customer" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Order number, customer name, email or phone"/></div>
              <SelectInput label="Order status" value={status} onChange={(event) => setStatus(event.target.value)} options={statusOptions}/>
              <div className="grid grid-cols-2 gap-2"><DatePicker label="From date" value={startDate} onChange={(event) => setStartDate(event.target.value)}/><DatePicker label="To date" value={endDate} min={startDate || undefined} onChange={(event) => setEndDate(event.target.value)}/></div>
            </div>
            <div className="mt-3 flex justify-end"><button type="button" onClick={() => {setSearch("");setStatus("");setStartDate("");setEndDate("");}} className="text-xs font-bold text-primary hover:underline">Clear filters</button></div>
          </GlassCard>

          {pageError && <div role="alert" className="rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-xs text-destructive">{pageError}</div>}

          <GlassCard padding="md">
            <div className="mb-4 flex items-center justify-between gap-3"><div><h2 className="text-sm font-extrabold text-foreground">Order queue</h2><p className="mt-1 text-xs text-muted-foreground">Newest orders appear first.</p></div><span className="rounded-full bg-primary/10 px-3 py-1.5 text-[10px] font-bold text-primary">{orders.length} orders</span></div>
            {loadingOrders ? (
              <div className="flex items-center justify-center gap-2 py-14 text-xs text-muted-foreground"><LoaderCircle size={18} className="animate-spin"/>Loading orders...</div>
            ) : orders.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border px-4 py-14 text-center"><ShoppingBag size={25} className="mx-auto text-muted-foreground"/><p className="mt-3 text-sm font-extrabold text-foreground">No orders found</p><p className="mt-1 text-xs text-muted-foreground">New customer orders will appear here. Try clearing the filters if you expected to see older orders.</p></div>
            ) : (
              <div className="space-y-3">
                {orders.map((order) => (
                  <div key={order.id} className="rounded-2xl border border-border bg-background/55 p-4 transition hover:border-primary/30">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2"><p className="text-sm font-extrabold text-foreground">#{order.orderNumber}</p><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${statusClass[order.status] || "bg-muted text-muted-foreground"}`}>{titleCase(order.status)}</span></div>
                        <p className="mt-1 truncate text-xs font-semibold text-foreground">{order.customerName || order.deliveryName || "Customer"}</p>
                        <p className="mt-1 text-[11px] text-muted-foreground">{dateTime(order.createdAt)} · {order.items?.length || 0} item types · {order.paymentMethod} · {order.paymentStatus}</p>
                        <p className="mt-1 text-[11px] text-muted-foreground">{order.items?.map((item) => `${item.quantity} × ${item.foodName}`).join(", ")}</p>
                      </div>
                      <div className="flex items-center justify-between gap-3 lg:justify-end"><p className="text-base font-extrabold text-foreground">{money(order.totalAmount)}</p><button type="button" onClick={() => void openDetails(order)} className="inline-flex items-center gap-2 rounded-xl border border-border px-3 py-2.5 text-xs font-bold text-foreground transition hover:border-primary/40 hover:bg-primary/5"><Eye size={14}/>Details</button></div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>
        </>
      )}

      {selectedOrder && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/55 p-0 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !busyAction) setSelectedOrder(null); }}>
          <div role="dialog" aria-modal="true" aria-label={`Order ${selectedOrder.orderNumber} details`} className="glass-overlay max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border border-border p-4 shadow-2xl sm:rounded-3xl sm:p-6">
            <div className="flex items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Order details</p><h2 className="mt-1 text-lg font-extrabold text-foreground">#{selectedOrder.orderNumber}</h2><span className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${statusClass[selectedOrder.status] || "bg-muted text-muted-foreground"}`}>{titleCase(selectedOrder.status)}</span></div><button type="button" onClick={() => setSelectedOrder(null)} className="rounded-xl border border-border p-2 text-muted-foreground hover:bg-muted" aria-label="Close order details"><X size={17}/></button></div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <section className="rounded-xl border border-border bg-background/55 p-3"><h3 className="text-xs font-extrabold text-foreground">Customer</h3><p className="mt-2 text-xs font-semibold text-foreground">{selectedOrder.customerName || selectedOrder.deliveryName}</p><p className="mt-1 break-all text-[11px] text-muted-foreground">{selectedOrder.customerEmail || "Email not available"}</p><p className="mt-1 text-[11px] text-muted-foreground">{selectedOrder.customerPhone || selectedOrder.deliveryPhone}</p></section>
              <section className="rounded-xl border border-border bg-background/55 p-3"><h3 className="text-xs font-extrabold text-foreground">Delivery address</h3><p className="mt-2 text-xs text-foreground">{selectedOrder.deliveryName} · {selectedOrder.deliveryPhone}</p><p className="mt-1 text-[11px] leading-5 text-muted-foreground">{[selectedOrder.addressLine1, selectedOrder.addressLine2, selectedOrder.landmark, selectedOrder.city, selectedOrder.state, selectedOrder.pincode].filter(Boolean).join(", ")}</p></section>
            </div>
            <section className="mt-4 rounded-xl border border-border bg-background/55 p-3"><h3 className="text-xs font-extrabold text-foreground">Items ordered</h3><div className="mt-3 space-y-2">{selectedOrder.items?.map((item) => <div key={item.id} className="flex items-center justify-between gap-3 text-xs"><span className="min-w-0 text-foreground">{item.quantity} × {item.foodName}<span className="ml-2 text-muted-foreground">({money(item.unitPrice)} each)</span></span><span className="shrink-0 font-bold text-foreground">{money(item.totalPrice)}</span></div>)}</div><div className="mt-3 space-y-1 border-t border-border pt-3 text-xs"><div className="flex justify-between text-muted-foreground"><span>Subtotal</span><span>{money(selectedOrder.subtotal)}</span></div><div className="flex justify-between text-muted-foreground"><span>Delivery fee</span><span>{money(selectedOrder.deliveryFee)}</span></div><div className="flex justify-between text-muted-foreground"><span>Tax</span><span>{money(selectedOrder.taxAmount)}</span></div><div className="flex justify-between text-muted-foreground"><span>Discount</span><span>-{money(selectedOrder.discountAmount)}</span></div><div className="flex justify-between pt-2 text-sm font-extrabold text-foreground"><span>Total</span><span>{money(selectedOrder.totalAmount)}</span></div></div></section>
            <div className="mt-4 grid gap-3 sm:grid-cols-2"><div className="rounded-xl border border-border bg-background/55 p-3"><p className="text-[10px] font-bold text-muted-foreground">Payment</p><p className="mt-1 text-xs font-extrabold text-foreground">{selectedOrder.paymentMethod} · {selectedOrder.paymentStatus}</p></div><div className="rounded-xl border border-border bg-background/55 p-3"><p className="text-[10px] font-bold text-muted-foreground">Placed on</p><p className="mt-1 text-xs font-extrabold text-foreground">{dateTime(selectedOrder.createdAt)}</p></div></div>
            {selectedOrder.customerNote && <div className="mt-3 rounded-xl border border-border bg-background/55 p-3"><p className="text-[10px] font-bold text-muted-foreground">Customer note</p><p className="mt-1 text-xs text-foreground">{selectedOrder.customerNote}</p></div>}
            {selectedOrder.status === "PLACED" && <div className="mt-4"><TextArea label="Rejection reason (required only when rejecting)" value={rejectReason} onChange={(event) => setRejectReason(event.target.value)} maxLength={500} rows={2} placeholder="Explain why this order cannot be accepted..."/></div>}
            <div className="mt-5 flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-between"><button type="button" onClick={() => setSelectedOrder(null)} disabled={Boolean(busyAction)} className="rounded-xl border border-border px-4 py-2.5 text-xs font-bold text-foreground hover:bg-muted disabled:opacity-50">Close</button><div className="flex flex-col gap-2 sm:flex-row">{busyAction && <span className="flex items-center justify-center gap-2 px-2 text-xs text-muted-foreground"><LoaderCircle size={14} className="animate-spin"/>Updating...</span>}{actionButtons(selectedOrder)}</div></div>
          </div>
        </div>
      )}
    </div>
  );
}
