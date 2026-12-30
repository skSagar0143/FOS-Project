"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import axios from "axios";
import { LoaderCircle, RefreshCw, Truck, UserCheck, UserPlus, Users, Clock3, CheckCircle2, X, Phone, MapPin } from "lucide-react";
import { GlassCard } from "@/components/common/glass-card";
import { SectionHeading } from "@/components/common/section-heading";
import { SelectInput, TextInput } from "@/components/form";
import { getApi, postApi } from "@/services/api";
import { useToast } from "@/providers/toast-provider";
import { useAuthStore } from "@/stores/auth-store";

type Kitchen = { id: number; kitchenName: string };
type DeliveryPerson = { id: number; fullName: string; email?: string; phone?: string; available: boolean };
type Assignment = {
  id: number; orderId: number; orderNumber: string; deliveryPersonId: number; deliveryPersonName: string;
  customerName: string; customerPhone: string; deliveryAddress: string; orderStatus: string;
  assignmentStatus: string; rejectionReason?: string | null; assignedAt: string;
  acceptedAt?: string | null; rejectedAt?: string | null; pickedUpAt?: string | null; deliveredAt?: string | null;
};
type Order = { id: number; orderNumber: string; status: string; customerName?: string; totalAmount: number; deliveryName: string; deliveryPhone: string; addressLine1: string; city: string };
type DriverForm = { fullName: string; email: string; phone: string; password: string };

function errorText(error: unknown) {
  if (axios.isAxiosError(error)) {
    const d = error.response?.data as { message?: string; detail?: string; error?: string } | undefined;
    return d?.message || d?.detail || d?.error || error.message || "Please try again.";
  }
  return error instanceof Error ? error.message : "Something went wrong.";
}
function dateText(value?: string | null) {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "—" : new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(d);
}
function statusLabel(value?: string) {
  return (value || "ASSIGNED").replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}

function AddDeliveryPersonDialog({ close, save, busy }: { close: () => void; save: (payload: DriverForm) => Promise<void>; busy: boolean }) {
  const [form, setForm] = useState<DriverForm>({ fullName: "", email: "", phone: "", password: "" });
  const [error, setError] = useState("");
  function update<K extends keyof DriverForm>(key: K, value: DriverForm[K]) { setForm((current) => ({ ...current, [key]: value })); }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^[6-9]\d{9}$/.test(form.phone)) return setError("Enter a valid 10-digit Indian mobile number.");
    if (form.password.length < 8 || form.password.length > 72) return setError("Password must contain 8 to 72 characters.");
    setError("");
    await save(form);
  }
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/55 p-3 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) close(); }}>
      <div role="dialog" aria-modal="true" aria-labelledby="add-driver-title" className="glass-overlay max-h-[calc(100dvh-24px)] w-full max-w-lg overflow-y-auto rounded-2xl p-5 text-foreground shadow-2xl sm:p-7">
        <div className="mb-5 flex items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wider text-primary">Delivery team</p><h2 id="add-driver-title" className="mt-1 text-xl font-extrabold">Add delivery person</h2><p className="mt-1 text-xs text-muted-foreground">Create a driver login for your kitchen's deliveries.</p></div><button type="button" onClick={close} disabled={busy} aria-label="Close" className="rounded-lg p-2 text-muted-foreground hover:bg-muted"><X size={18}/></button></div>
        <form onSubmit={submit} className="space-y-4">
          <TextInput label="Full name" value={form.fullName} onChange={(e) => update("fullName", e.target.value)} required minLength={2} maxLength={100} placeholder="Delivery person's name"/>
          <TextInput label="Email address" type="email" value={form.email} onChange={(e) => update("email", e.target.value)} required placeholder="driver@example.com"/>
          <TextInput label="Mobile number" type="tel" inputMode="numeric" value={form.phone} onChange={(e) => update("phone", e.target.value.replace(/\D/g, "").slice(0, 10))} required maxLength={10} placeholder="10-digit mobile number"/>
          <TextInput label="Temporary password" type="password" value={form.password} onChange={(e) => update("password", e.target.value)} required minLength={8} maxLength={72} autoComplete="new-password" placeholder="At least 8 characters"/>
          {error && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-xs text-destructive">{error}</p>}
          <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end"><button type="button" onClick={close} disabled={busy} className="rounded-xl border border-border px-4 py-2.5 text-xs font-bold">Cancel</button><button type="submit" disabled={busy} className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-extrabold text-primary-foreground disabled:opacity-60">{busy ? <LoaderCircle size={15} className="animate-spin"/> : <UserPlus size={15}/>}Create delivery account</button></div>
        </form>
      </div>
    </div>
  );
}

export function KitchenDelivery() {
  const { toast } = useToast();
  const role = useAuthStore((state) => state.user?.role);
  const [kitchens, setKitchens] = useState<Kitchen[]>([]);
  const [kitchenId, setKitchenId] = useState("");
  const [people, setPeople] = useState<DeliveryPerson[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [readyOrders, setReadyOrders] = useState<Order[]>([]);
  const [selectedPeople, setSelectedPeople] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [busyOrder, setBusyOrder] = useState<number | null>(null);
  const [showAddDriver, setShowAddDriver] = useState(false);
  const [creatingDriver, setCreatingDriver] = useState(false);

  const load = useCallback(async (showSpinner = true) => {
    if (!kitchenId) { setLoading(false); return; }
    if (showSpinner) setLoading(true);
    try {
      const [p, a, o] = await Promise.all([
        getApi<DeliveryPerson[]>(`/kitchen/${kitchenId}/delivery-people`),
        getApi<Assignment[]>(`/kitchen/${kitchenId}/deliveries`),
        getApi<Order[]>("/kitchen/orders", { params: { kitchenId: Number(kitchenId), status: "READY_FOR_PICKUP" } }),
      ]);
      setPeople(p || []); setAssignments(a || []); setReadyOrders(o || []);
    } catch (error) {
      toast("error", "Could not load delivery operations", errorText(error));
    } finally { if (showSpinner) setLoading(false); }
  }, [kitchenId, toast]);

  useEffect(() => {
    void (async () => {
      try {
        const data = await getApi<Kitchen[]>("/kitchen/accessible");
        setKitchens(data || []);
        setKitchenId((current) => data?.some((k) => String(k.id) === current) ? current : data?.length ? String(data[0].id) : "");
        if (!data?.length) setLoading(false);
      } catch (error) { toast("error", "Could not load kitchens", errorText(error)); setLoading(false); }
    })();
  }, [toast]);
  useEffect(() => { if (kitchenId) void load(); }, [kitchenId, load]);
  useEffect(() => {
    if (!kitchenId) return;
    const interval = window.setInterval(() => void load(false), 20000);
    return () => window.clearInterval(interval);
  }, [kitchenId, load]);

  const assignmentByOrder = useMemo(() => new Map(assignments.map((a) => [a.orderId, a])), [assignments]);
  const assignableOrders = readyOrders.filter((order) => {
    const existing = assignmentByOrder.get(order.id);
    return !existing || existing.assignmentStatus === "REJECTED";
  });
  const availablePeople = people.filter((person) => person.available);
  const pending = assignments.filter((a) => (a.assignmentStatus || "ASSIGNED") === "ASSIGNED");
  const accepted = assignments.filter((a) => a.assignmentStatus === "ACCEPTED" || a.assignmentStatus === "PICKED_UP");
  const completed = assignments.filter((a) => a.assignmentStatus === "DELIVERED" || Boolean(a.deliveredAt));
  const rejected = assignments.filter((a) => a.assignmentStatus === "REJECTED");

  async function assign(orderId: number) {
    const personId = selectedPeople[orderId];
    if (!personId) { toast("error", "Select a delivery person"); return; }
    setBusyOrder(orderId);
    try {
      await postApi<Assignment>(`/kitchen/orders/${orderId}/assign-delivery?kitchenId=${Number(kitchenId)}`, { deliveryPersonId: Number(personId) });
      toast("success", "Delivery assigned", "The driver can now accept the assignment.");
      await load(false);
    } catch (error) { toast("error", "Could not assign delivery", errorText(error)); }
    finally { setBusyOrder(null); }
  }

  async function createDriver(payload: DriverForm) {
    setCreatingDriver(true);
    try {
      await postApi("/users/staff", { ...payload, role: "DELIVERY_PERSON" });
      toast("success", "Delivery account created", "The driver can now sign in using their email or mobile number.");
      setShowAddDriver(false);
      await load(false);
    } catch (error) { toast("error", "Could not create delivery account", errorText(error)); }
    finally { setCreatingDriver(false); }
  }

  return (
    <div className="space-y-6">
      <SectionHeading eyebrow="Fulfilment" title="Delivery management" description="Create drivers, assign ready orders and monitor delivery hand-offs."
        action={<div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          {role === "KITCHEN_OWNER" && <button type="button" onClick={() => setShowAddDriver(true)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-xs font-extrabold text-primary-foreground"><UserPlus size={14}/>Add delivery person</button>}
          <button type="button" onClick={() => void load()} disabled={!kitchenId || loading} className="inline-flex items-center justify-center gap-2 rounded-xl border border-border px-4 py-3 text-xs font-bold"><RefreshCw size={14} className={loading ? "animate-spin" : ""}/>Refresh</button>
        </div>}/>
      {kitchens.length > 1 && <GlassCard padding="md"><div className="max-w-sm"><SelectInput label="Kitchen" value={kitchenId} onChange={(e) => setKitchenId(e.target.value)} options={kitchens.map((k) => ({ value: String(k.id), label: k.kitchenName }))}/></div></GlassCard>}
      {loading ? <GlassCard className="flex justify-center py-12"><LoaderCircle size={20} className="animate-spin text-primary"/></GlassCard> : !kitchens.length ? <GlassCard padding="lg" className="py-12 text-center"><Truck className="mx-auto size-8 text-muted-foreground"/><p className="mt-3 font-bold text-foreground">Create your kitchen first</p><p className="mt-1 text-sm text-muted-foreground">Delivery management will appear here once your kitchen is available.</p></GlassCard> : <>
        <section className="grid gap-3 grid-cols-2 xl:grid-cols-4">
          <GlassCard padding="md"><p className="text-xs text-muted-foreground">Active drivers</p><p className="mt-2 text-2xl font-extrabold text-foreground">{availablePeople.length}</p><p className="mt-1 text-[10px] text-muted-foreground">Online delivery accounts</p></GlassCard>
          <GlassCard padding="md"><p className="text-xs text-muted-foreground">Awaiting response</p><p className="mt-2 text-2xl font-extrabold text-foreground">{pending.length}</p><p className="mt-1 text-[10px] text-muted-foreground">Assigned to drivers</p></GlassCard>
          <GlassCard padding="md"><p className="text-xs text-muted-foreground">In progress</p><p className="mt-2 text-2xl font-extrabold text-foreground">{accepted.length}</p><p className="mt-1 text-[10px] text-muted-foreground">Accepted or picked up</p></GlassCard>
          <GlassCard padding="md"><p className="text-xs text-muted-foreground">Delivered</p><p className="mt-2 text-2xl font-extrabold text-foreground">{completed.length}</p><p className="mt-1 text-[10px] text-muted-foreground">Completed assignments</p></GlassCard>
        </section>

        <GlassCard padding="md">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-sm font-extrabold text-foreground">Ready for pickup</h2><p className="mt-1 text-[11px] text-muted-foreground">Assign or reassign orders that are ready in the kitchen.</p></div><span className="rounded-full bg-primary/10 px-3 py-1 text-[10px] font-bold text-primary">{assignableOrders.length} available</span></div>
          {assignableOrders.length === 0 ? <p className="rounded-xl border border-dashed border-border px-4 py-10 text-center text-xs text-muted-foreground">No ready orders waiting for a driver.</p> : <div className="space-y-3">{assignableOrders.map((order) => {
            const existing = assignmentByOrder.get(order.id);
            return <div key={order.id} className="grid gap-3 rounded-xl border border-border bg-background/55 p-4 lg:grid-cols-[minmax(0,1fr)_260px_auto] lg:items-center">
              <div className="min-w-0"><p className="text-sm font-extrabold text-foreground">#{order.orderNumber}</p><p className="mt-1 text-xs text-muted-foreground">{order.customerName || order.deliveryName} · {order.deliveryPhone}</p><p className="mt-1 truncate text-[11px] text-muted-foreground">{order.addressLine1}, {order.city}</p>{existing?.rejectionReason && <p className="mt-1 text-[11px] text-destructive">Previous driver declined: {existing.rejectionReason}</p>}</div>
              <SelectInput aria-label={`Delivery person for order ${order.orderNumber}`} value={selectedPeople[order.id] || ""} onChange={(e) => setSelectedPeople((current) => ({ ...current, [order.id]: e.target.value }))} placeholder="Select delivery person" options={availablePeople.map((p) => ({ value: String(p.id), label: p.fullName + (p.phone ? ` · ${p.phone}` : "") }))}/>
              <button type="button" onClick={() => void assign(order.id)} disabled={busyOrder === order.id || availablePeople.length === 0} className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-xs font-bold text-primary-foreground disabled:opacity-50">{busyOrder === order.id ? <LoaderCircle size={14} className="animate-spin"/> : <UserPlus size={14}/>} {existing ? "Reassign" : "Assign"}</button>
            </div>;
          })}</div>}
        </GlassCard>

        <GlassCard padding="md">
          <div className="mb-4 flex items-center gap-2"><Truck size={17} className="text-primary"/><h2 className="text-sm font-extrabold text-foreground">All delivery assignments</h2></div>
          {assignments.length === 0 ? <p className="py-10 text-center text-xs text-muted-foreground">No delivery assignments yet.</p> : <div className="space-y-2">{assignments.map((a) => <div key={a.id} className="flex flex-col gap-3 rounded-xl border border-border bg-background/55 p-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0"><p className="text-xs font-extrabold text-foreground">Order #{a.orderNumber}</p><p className="mt-1 text-[11px] text-muted-foreground">{a.customerName} · {a.customerPhone}</p><p className="mt-1 text-[11px] text-muted-foreground">{a.deliveryAddress}</p><p className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-foreground"><UserCheck size={13} className="text-primary"/>{a.deliveryPersonName}</p></div>
            <div className="shrink-0 sm:text-right"><span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${a.assignmentStatus === "REJECTED" ? "bg-destructive/10 text-destructive" : a.assignmentStatus === "DELIVERED" ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "bg-primary/10 text-primary"}`}>{statusLabel(a.assignmentStatus)}</span><p className="mt-2 text-[10px] text-muted-foreground">Assigned {dateText(a.assignedAt)}</p>{a.acceptedAt && <p className="mt-1 text-[10px] text-muted-foreground">Accepted {dateText(a.acceptedAt)}</p>}{a.pickedUpAt && <p className="mt-1 text-[10px] text-muted-foreground">Picked up {dateText(a.pickedUpAt)}</p>}{a.deliveredAt && <p className="mt-1 text-[10px] text-muted-foreground">Delivered {dateText(a.deliveredAt)}</p>}{a.rejectionReason && <p className="mt-1 max-w-xs text-[10px] text-destructive sm:text-right">{a.rejectionReason}</p>}</div>
          </div>)}</div>}
        </GlassCard>

        <GlassCard padding="md">
          <div className="mb-3 flex items-center gap-2"><Users size={17} className="text-primary"/><h2 className="text-sm font-extrabold text-foreground">Active delivery people</h2></div>
          {people.length === 0 ? <p className="py-6 text-center text-xs text-muted-foreground">No active delivery people. {role === "KITCHEN_OWNER" ? "Create the first delivery account above." : "Ask the kitchen owner to add a driver."}</p> : <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{people.map((p) => <div key={p.id} className="rounded-xl border border-border bg-background/55 p-3"><div className="flex items-center justify-between gap-2"><p className="text-xs font-bold text-foreground">{p.fullName}</p><span className={`rounded-full px-2 py-1 text-[9px] font-bold ${p.available ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "bg-muted text-muted-foreground"}`}>{p.available ? "Online" : "Offline"}</span></div>{p.phone && <p className="mt-1 text-[11px] text-muted-foreground">{p.phone}</p>}{p.email && <p className="mt-1 truncate text-[11px] text-muted-foreground">{p.email}</p>}</div>)}</div>}
        </GlassCard>
      </>}
      {showAddDriver && <AddDeliveryPersonDialog close={() => setShowAddDriver(false)} save={createDriver} busy={creatingDriver}/>}
    </div>
  );
}
