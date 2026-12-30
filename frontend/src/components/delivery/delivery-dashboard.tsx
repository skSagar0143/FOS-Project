"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import axios from "axios";
import { Bike, CheckCircle2, Clock3, LoaderCircle, MapPin, Phone, RefreshCw, ShieldCheck, Truck, Wallet, XCircle, Navigation, MessageCircle, Send } from "lucide-react";
import { GlassCard } from "@/components/common/glass-card";
import { SectionHeading } from "@/components/common/section-heading";
import { TextArea } from "@/components/form";
import { getApi, patchApi, postApi, putApi } from "@/services/api";
import { useToast } from "@/providers/toast-provider";
import { useAuthStore } from "@/stores/auth-store";

type Assignment = {
  id: number; orderId: number; orderNumber: string; deliveryPersonId: number; deliveryPersonName: string;
  customerName: string; customerPhone: string; deliveryAddress: string; orderStatus: string;
  assignmentStatus: string; rejectionReason?: string | null; assignedAt: string; acceptedAt?: string | null;
  rejectedAt?: string | null; pickedUpAt?: string | null; deliveredAt?: string | null; deliveryNote?: string | null;
  paymentMethod: string; paymentStatus: string; totalAmount: number;
};
type Tab = "PENDING" | "ACTIVE" | "COMPLETED" | "REJECTED";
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
function money(value: number) { return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(value || 0); }
function statusLabel(value?: string) { return (value || "ASSIGNED").replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()); }

function ActionDialog({ title, description, label, initialValue = "", busy, onClose, onSubmit }: {
  title: string; description: string; label: string; initialValue?: string; busy: boolean;
  onClose: () => void; onSubmit: (value: string) => void;
}) {
  const [value, setValue] = useState(initialValue);
  return <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/55 p-3 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose(); }}>
    <div role="dialog" aria-modal="true" aria-labelledby="delivery-action-title" className="glass-overlay w-full max-w-md rounded-2xl p-5 text-foreground shadow-2xl sm:p-6">
      <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wider text-primary">Delivery update</p><h2 id="delivery-action-title" className="mt-1 text-lg font-extrabold">{title}</h2><p className="mt-1 text-xs text-muted-foreground">{description}</p></div><button type="button" onClick={onClose} disabled={busy} aria-label="Close" className="rounded-lg p-2 text-muted-foreground hover:bg-muted"><XCircle size={18}/></button></div>
      <div className="mt-4"><TextArea label={label} value={value} onChange={(event) => setValue(event.target.value)} rows={3} maxLength={500} placeholder="Optional note..."/></div>
      <div className="mt-4 flex justify-end gap-2"><button type="button" onClick={onClose} disabled={busy} className="rounded-xl border border-border px-4 py-2.5 text-xs font-bold">Cancel</button><button type="button" onClick={() => onSubmit(value)} disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-extrabold text-primary-foreground disabled:opacity-50">{busy && <LoaderCircle size={14} className="animate-spin"/>}{label === "Reason" ? "Decline assignment" : "Confirm delivery"}</button></div>
    </div>
  </div>;
}

type ChatMessage = { id: number; senderId: number; senderName: string; messageType: string; content?: string | null; attachmentUrl?: string | null; createdAt: string };
type ChatPage = { content: ChatMessage[] };

function DeliveryOrderChat({ orderId }: { orderId: number }) {
  const { toast } = useToast();
  const userId = useAuthStore((state) => state.user?.id);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const load = useCallback(async (initial = false) => {
    if (initial) setLoading(true);
    try {
      const result = await getApi<ChatPage>(`/orders/${orderId}/messages?page=0&size=50`);
      setMessages((result.content || []).slice().reverse());
      await putApi<void>(`/orders/${orderId}/messages/read`);
    } catch (error) {
      if (initial) toast("error", "Could not load order chat", errorText(error));
    } finally { if (initial) setLoading(false); }
  }, [orderId, toast]);
  useEffect(() => {
    if (!open) return;
    void load(true);
    const interval = window.setInterval(() => void load(false), 8000);
    return () => window.clearInterval(interval);
  }, [open, load]);
  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = draft.trim();
    if (!content) return;
    setSending(true);
    try {
      await postApi(`/orders/${orderId}/messages`, { messageType: "TEXT", content });
      setDraft("");
      await load(false);
    } catch (error) { toast("error", "Could not send message", errorText(error)); }
    finally { setSending(false); }
  }
  return <div className="border-t border-border pt-3">
    <button type="button" onClick={() => setOpen((value) => !value)} className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-[11px] font-bold text-foreground"><MessageCircle size={14}/> {open ? "Hide order chat" : "Message customer / kitchen"}</button>
    {open && <div className="mt-3 rounded-xl border border-border bg-background/60 p-3">
      <div className="mb-3 flex max-h-64 min-h-24 flex-col gap-2 overflow-y-auto">
        {loading ? <div className="flex flex-1 items-center justify-center py-5"><LoaderCircle size={16} className="animate-spin text-primary"/></div> : messages.length === 0 ? <p className="py-5 text-center text-xs text-muted-foreground">No messages yet. Start the conversation.</p> : messages.map((message) => <div key={message.id} className={`max-w-[88%] rounded-xl px-3 py-2 ${message.senderId === userId ? "self-end bg-primary/10" : "self-start bg-muted"}`}><p className="text-[10px] font-bold text-foreground">{message.senderId === userId ? "You" : message.senderName}</p><p className="mt-1 whitespace-pre-wrap break-words text-xs text-foreground">{message.content || message.attachmentUrl || "Attachment"}</p><p className="mt-1 text-right text-[9px] text-muted-foreground">{dateText(message.createdAt)}</p></div>)}
      </div>
      <form onSubmit={send} className="flex items-end gap-2"><div className="min-w-0 flex-1"><TextArea aria-label="Message" value={draft} onChange={(event) => setDraft(event.target.value)} rows={2} maxLength={5000} placeholder="Write a message..."/></div><button type="submit" disabled={sending || !draft.trim()} aria-label="Send message" className="mb-1 flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground disabled:opacity-50">{sending ? <LoaderCircle size={15} className="animate-spin"/> : <Send size={15}/>}</button></form>
    </div>}
  </div>;
}

export function DeliveryDashboard() {
  const { toast } = useToast();
  const user = useAuthStore((state) => state.user);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [tab, setTab] = useState<Tab>("PENDING");
  const [rejecting, setRejecting] = useState<Assignment | null>(null);
  const [completing, setCompleting] = useState<Assignment | null>(null);
  const [available, setAvailable] = useState(true);
  const [availabilityBusy, setAvailabilityBusy] = useState(false);

  const load = useCallback(async (initial = false) => {
    if (initial) setLoading(true); else setRefreshing(true);
    try { setAssignments(await getApi<Assignment[]>("/delivery/assignments") || []); }
    catch (error) { if (initial) toast("error", "Could not load deliveries", errorText(error)); }
    finally { setLoading(false); setRefreshing(false); }
  }, [toast]);

  useEffect(() => { void load(true); }, [load]);
  useEffect(() => { void getApi<{ available: boolean }>("/delivery/assignments/availability").then((result) => setAvailable(result.available)).catch((error) => toast("error", "Could not load availability", errorText(error))); }, [toast]);
  useEffect(() => {
    const interval = window.setInterval(() => void load(false), 15000);
    return () => window.clearInterval(interval);
  }, [load]);

  const pending = useMemo(() => assignments.filter((a) => (a.assignmentStatus || "ASSIGNED") === "ASSIGNED" && a.orderStatus === "READY_FOR_PICKUP"), [assignments]);
  const active = useMemo(() => assignments.filter((a) => (a.assignmentStatus === "ACCEPTED" && a.orderStatus === "READY_FOR_PICKUP") || (a.assignmentStatus === "PICKED_UP" && a.orderStatus === "OUT_FOR_DELIVERY")), [assignments]);
  const completed = useMemo(() => assignments.filter((a) => a.assignmentStatus === "DELIVERED" || Boolean(a.deliveredAt)), [assignments]);
  const rejected = useMemo(() => assignments.filter((a) => a.assignmentStatus === "REJECTED"), [assignments]);
  const current = tab === "PENDING" ? pending : tab === "ACTIVE" ? active : tab === "COMPLETED" ? completed : rejected;

  async function action(assignment: Assignment, endpoint: string, payload: unknown, success: string) {
    setBusyId(assignment.id);
    try {
      await postApi(`/delivery/assignments/${assignment.id}/${endpoint}`, payload);
      toast("success", success, `Order #${assignment.orderNumber} updated.`);
      setRejecting(null); setCompleting(null);
      await load(false);
    } catch (error) { toast("error", "Delivery update failed", errorText(error)); }
    finally { setBusyId(null); }
  }

  async function toggleAvailability() {
    setAvailabilityBusy(true);
    try {
      const result = await patchApi<{ available: boolean }, { available: boolean }>("/delivery/availability", { available: !available });
      setAvailable(result.available);
      toast("success", result.available ? "You are online" : "You are offline", result.available ? "The kitchen can assign new deliveries to you." : "You will not receive new delivery assignments.");
    } catch (error) { toast("error", "Could not update availability", errorText(error)); }
    finally { setAvailabilityBusy(false); }
  }

  async function collectCash(assignment: Assignment) {
    if (!window.confirm(`Confirm that ₹${Number(assignment.totalAmount).toFixed(2)} cash has been collected for order #${assignment.orderNumber}?`)) return;
    setBusyId(assignment.id);
    try {
      await postApi(`/delivery/assignments/${assignment.id}/collect-cash`, {});
      toast("success", "Cash collection recorded", "Payment is marked as received.");
      await load(false);
    } catch (error) { toast("error", "Could not record cash collection", errorText(error)); }
    finally { setBusyId(null); }
  }

  return <div className="space-y-6">
    <SectionHeading eyebrow="Delivery partner workspace" title={`Hello, ${user?.fullName?.split(" ")[0] || "there"}`} description="Manage your assigned orders, pickup hand-offs and completed deliveries."
      action={<div className="flex flex-col gap-2 sm:flex-row"><button type="button" onClick={() => void toggleAvailability()} disabled={availabilityBusy} className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-xs font-extrabold disabled:opacity-50 ${available ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "border-border text-muted-foreground"}`}>{availabilityBusy ? <LoaderCircle size={14} className="animate-spin"/> : <span className={`size-2 rounded-full ${available ? "bg-emerald-500" : "bg-muted-foreground"}`}/>} {available ? "Online · Available" : "Offline"}</button><button type="button" onClick={() => void load(false)} disabled={refreshing} className="inline-flex items-center justify-center gap-2 rounded-xl border border-border px-4 py-3 text-xs font-bold"><RefreshCw size={14} className={refreshing ? "animate-spin" : ""}/>Refresh</button></div>}/>
    <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      <GlassCard padding="md"><div className="flex items-center justify-between"><p className="text-xs text-muted-foreground">New assignments</p><Clock3 className="size-4 text-primary"/></div><p className="mt-2 text-2xl font-extrabold text-foreground">{pending.length}</p></GlassCard>
      <GlassCard padding="md"><div className="flex items-center justify-between"><p className="text-xs text-muted-foreground">In progress</p><Bike className="size-4 text-primary"/></div><p className="mt-2 text-2xl font-extrabold text-foreground">{active.length}</p></GlassCard>
      <GlassCard padding="md"><div className="flex items-center justify-between"><p className="text-xs text-muted-foreground">Delivered</p><CheckCircle2 className="size-4 text-primary"/></div><p className="mt-2 text-2xl font-extrabold text-foreground">{completed.length}</p></GlassCard>
      <GlassCard padding="md"><div className="flex items-center justify-between"><p className="text-xs text-muted-foreground">Total assignments</p><Truck className="size-4 text-primary"/></div><p className="mt-2 text-2xl font-extrabold text-foreground">{assignments.length}</p></GlassCard>
    </section>
    <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Delivery assignment filters">
      {([{id:"PENDING",label:`New (${pending.length})`},{id:"ACTIVE",label:`Active (${active.length})`},{id:"COMPLETED",label:`Delivered (${completed.length})`},{id:"REJECTED",label:`Declined (${rejected.length})`}] as {id:Tab;label:string}[]).map((item) => <button key={item.id} type="button" role="tab" aria-selected={tab===item.id} onClick={() => setTab(item.id)} className={`shrink-0 rounded-xl border px-4 py-2.5 text-xs font-bold transition ${tab===item.id ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:text-foreground"}`}>{item.label}</button>)}
    </div>
    {loading ? <GlassCard className="flex min-h-48 items-center justify-center"><LoaderCircle className="size-6 animate-spin text-primary"/></GlassCard> : current.length === 0 ? <GlassCard padding="lg" className="py-14 text-center"><Truck className="mx-auto size-9 text-muted-foreground"/><p className="mt-3 font-extrabold text-foreground">{tab==="PENDING"?"No new assignments":tab==="ACTIVE"?"No active deliveries":tab==="COMPLETED"?"No completed deliveries":"No declined assignments"}</p><p className="mt-1 text-sm text-muted-foreground">{tab==="PENDING"?"New orders assigned by the kitchen will appear here.":"Your delivery activity will appear here."}</p></GlassCard> : <div className="space-y-4">{current.map((assignment) => {
      const state = assignment.assignmentStatus || "ASSIGNED";
      const isBusy = busyId === assignment.id;
      const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(assignment.deliveryAddress)}`;
      return <GlassCard key={assignment.id} padding="lg" className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[11px] font-bold uppercase tracking-wider text-primary">Order #{assignment.orderNumber}</p><h2 className="mt-1 text-base font-extrabold text-foreground">{assignment.customerName}</h2><p className="mt-1 text-[11px] text-muted-foreground">Assigned {dateText(assignment.assignedAt)}</p></div><span className={`rounded-full px-3 py-1.5 text-[10px] font-extrabold ${state==="REJECTED"?"bg-destructive/10 text-destructive":state==="DELIVERED"?"bg-emerald-500/10 text-emerald-700 dark:text-emerald-300":"bg-primary/10 text-primary"}`}>{statusLabel(state)}</span></div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-border bg-background/55 p-3"><p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground"><Phone size={13}/>Customer contact</p><p className="mt-2 text-sm font-bold text-foreground">{assignment.customerPhone}</p><a href={`tel:${assignment.customerPhone}`} className="mt-2 inline-flex rounded-lg border border-border px-3 py-1.5 text-[11px] font-bold text-primary">Call customer</a></div>
          <div className="rounded-xl border border-border bg-background/55 p-3"><p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground"><Wallet size={13}/>Payment</p><p className="mt-2 text-sm font-bold text-foreground">{money(assignment.totalAmount)}</p><p className="mt-1 text-[11px] text-muted-foreground">{assignment.paymentMethod==="COD" ? (assignment.paymentStatus==="PAID"?"Cash collected":"Cash on delivery · Collect from customer") : `Online payment · ${statusLabel(assignment.paymentStatus)}`}</p></div>
        </div>
        <div className="rounded-xl border border-border bg-background/55 p-3"><p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground"><MapPin size={13}/>Delivery address</p><p className="mt-2 text-sm leading-6 text-foreground">{assignment.deliveryAddress}</p><a href={mapUrl} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-[11px] font-bold text-primary"><Navigation size={13}/>Open directions</a></div>
        {assignment.rejectionReason && <p className="rounded-xl bg-destructive/10 p-3 text-xs text-destructive">Declined: {assignment.rejectionReason}</p>}
        {assignment.deliveryNote && <p className="rounded-xl bg-muted p-3 text-xs text-muted-foreground">Delivery note: {assignment.deliveryNote}</p>}
        {state !== "REJECTED" && <DeliveryOrderChat orderId={assignment.orderId}/>}
        <div className="flex flex-wrap gap-2 border-t border-border pt-4">
          {state==="ASSIGNED" && <><button type="button" disabled={isBusy} onClick={() => void action(assignment,"accept",{},"Assignment accepted")} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-xs font-extrabold text-primary-foreground disabled:opacity-50">{isBusy?<LoaderCircle size={14} className="animate-spin"/>:<ShieldCheck size={14}/>}Accept delivery</button><button type="button" disabled={isBusy} onClick={() => setRejecting(assignment)} className="rounded-xl border border-destructive/30 px-4 py-3 text-xs font-bold text-destructive disabled:opacity-50">Decline</button></>}
          {state==="ACCEPTED" && <button type="button" disabled={isBusy} onClick={() => void action(assignment,"pickup",{},"Order picked up")} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-xs font-extrabold text-primary-foreground disabled:opacity-50">{isBusy?<LoaderCircle size={14} className="animate-spin"/>:<Bike size={14}/>}Confirm pickup</button>}
          {state==="PICKED_UP" && <>{assignment.paymentMethod==="COD" && assignment.paymentStatus!=="PAID" && <button type="button" disabled={isBusy} onClick={() => void collectCash(assignment)} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-primary/40 px-4 py-3 text-xs font-extrabold text-primary disabled:opacity-50">{isBusy?<LoaderCircle size={14} className="animate-spin"/>:<Wallet size={14}/>}Collect {money(assignment.totalAmount)}</button>}<button type="button" disabled={isBusy || (assignment.paymentMethod==="COD" && assignment.paymentStatus!=="PAID")} onClick={() => setCompleting(assignment)} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-xs font-extrabold text-primary-foreground disabled:opacity-50"><CheckCircle2 size={14}/>Mark delivered</button></>}
          {state==="DELIVERED" && <p className="inline-flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-300"><CheckCircle2 size={15}/>Delivered {dateText(assignment.deliveredAt)}</p>}
        </div>
      </GlassCard>;
    })}</div>}
    {rejecting && <ActionDialog title="Decline this assignment?" description={`Order #${rejecting.orderNumber} will return to the kitchen for reassignment.`} label="Reason" busy={busyId===rejecting.id} onClose={() => setRejecting(null)} onSubmit={(reason) => void action(rejecting,"reject",{reason},"Assignment declined")}/>}
    {completing && <ActionDialog title="Confirm successful delivery" description={`Confirm that order #${completing.orderNumber} has reached the customer.`} label="Delivery note" busy={busyId===completing.id} onClose={() => setCompleting(null)} onSubmit={(deliveryNote) => void action(completing,"complete",{deliveryNote},"Order marked delivered")}/>}
  </div>;
}
