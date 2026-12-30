"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { CreditCard, Eye, LoaderCircle, Plus, RefreshCw, X } from "lucide-react";
import { GlassCard } from "@/components/common/glass-card";
import { SectionHeading } from "@/components/common/section-heading";
import { NumberInput, SearchInput, SelectInput, TextArea, TextInput } from "@/components/form";
import { getApi, postApi } from "@/services/api";
import { useToast } from "@/providers/toast-provider";

type Refund = {
  id: number; paymentId: number; orderId: number; orderNumber?: string;
  customerName?: string; customerEmail?: string; providerRefundId?: string;
  amount: number; currency: string; refundStatus: string; reason?: string;
  failureReason?: string; processedAt?: string; createdAt: string;
};
type PageResult = { content: Refund[]; totalElements: number; };
const statuses = ["PENDING","PROCESSED","FAILED"];

export function AdminRefundManagement() {
  const { toast } = useToast();
  const [refunds, setRefunds] = useState<Refund[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [selected, setSelected] = useState<Refund | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [paymentId, setPaymentId] = useState("");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const params: Record<string,string|number> = { page, size: 20 };
      if (search.trim()) params.search = search.trim();
      if (status) params.refundStatus = status;
      const data = await getApi<PageResult>("/admin/refunds", { params });
      setRefunds(data.content ?? []); setTotal(data.totalElements ?? 0);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not load refund records.");
    } finally { setLoading(false); }
  }, [page, search, status]);

  useEffect(() => { void load(); }, [load]);

  async function initiateRefund(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!paymentId.trim() || Number(paymentId) <= 0) { setError("Enter a valid payment ID."); return; }
    setSaving(true); setError("");
    try {
      await postApi("/admin/refunds/payments/" + Number(paymentId), {
        ...(amount.trim() ? { amount: Number(amount) } : {}),
        reason: reason.trim(),
      }, { headers: { "Idempotency-Key": crypto.randomUUID() } });
      toast("success", "Refund request submitted", "The payment provider response will appear in refund records.");
      setShowCreate(false); setPaymentId(""); setAmount(""); setReason("");
      await load();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not initiate refund.");
      toast("error", "Refund could not be initiated", requestError instanceof Error ? requestError.message : "Please retry.");
    } finally { setSaving(false); }
  }

  return <div className="space-y-6">
    <SectionHeading eyebrow="Payment operations" title="Refund management" description="Review provider refund outcomes and initiate audited refunds for eligible Razorpay payments."
      action={<button onClick={()=>setShowCreate(true)} className="inline-flex items-center gap-2 rounded-xl bg-[#f05a43] px-4 py-3 text-xs font-bold text-white"><Plus size={15}/>Initiate refund</button>}/>
    {error && <div role="alert" className="rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-xs text-destructive">{error}</div>}
    <div className="grid gap-3 sm:grid-cols-3"><GlassCard padding="md"><p className="text-xs text-muted-foreground">Matching refund records</p><p className="mt-2 text-2xl font-extrabold text-foreground">{total.toLocaleString("en-IN")}</p></GlassCard><GlassCard padding="md"><p className="text-xs text-muted-foreground">Loaded this page</p><p className="mt-2 text-2xl font-extrabold text-foreground">{refunds.length}</p></GlassCard><GlassCard padding="md"><p className="text-xs text-muted-foreground">Page</p><p className="mt-2 text-2xl font-extrabold text-foreground">{page+1}</p></GlassCard></div>
    <GlassCard padding="none">
      <div className="grid gap-3 border-b border-border p-4 sm:grid-cols-[1fr_220px_auto]"><SearchInput aria-label="Search refunds" value={search} onChange={(event)=>{setSearch(event.target.value);setPage(0);}} placeholder="Search refund, order or customer..."/><SelectInput aria-label="Refund status" value={status} onChange={(event)=>{setStatus(event.target.value);setPage(0);}} options={[{value:"",label:"All statuses"},...statuses.map((value)=>({value,label:value}))]}/><button onClick={()=>void load()} disabled={loading} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-border px-3 py-2 text-xs font-bold"><RefreshCw size={14} className={loading?"animate-spin":""}/>Refresh</button></div>
      <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-xs"><thead><tr className="bg-muted/40 text-[10px] uppercase text-muted-foreground"><th className="px-4 py-3">Refund</th><th className="px-4 py-3">Order</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Created</th><th className="px-4 py-3">Action</th></tr></thead><tbody>
        {loading&&!refunds.length?<tr><td colSpan={7} className="py-12 text-center text-muted-foreground"><LoaderCircle className="mx-auto mb-2 animate-spin" size={18}/>Loading refunds…</td></tr>:refunds.map((refund)=><tr key={refund.id} className="border-t border-border"><td className="px-4 py-3 font-bold text-foreground">#{refund.id}</td><td className="px-4 py-3 text-muted-foreground">{refund.orderNumber || refund.orderId}</td><td className="px-4 py-3 text-muted-foreground">{refund.customerName || refund.customerEmail || "—"}</td><td className="px-4 py-3 font-bold text-foreground">{new Intl.NumberFormat("en-IN",{style:"currency",currency:refund.currency||"INR"}).format(refund.amount)}</td><td className="px-4 py-3"><span className="rounded-full bg-muted px-2 py-1 text-[10px] font-bold">{refund.refundStatus}</span></td><td className="px-4 py-3 text-muted-foreground">{new Date(refund.createdAt).toLocaleString("en-IN")}</td><td className="px-4 py-3"><button onClick={()=>setSelected(refund)} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 font-bold text-primary hover:bg-primary/10"><Eye size={13}/>View</button></td></tr>)}
        {!loading&&!refunds.length&&<tr><td colSpan={7} className="py-12 text-center text-muted-foreground">No refund records found.</td></tr>}
      </tbody></table></div>
      <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted-foreground"><span>{total.toLocaleString("en-IN")} total records</span><div className="flex gap-2"><button disabled={page===0||loading} onClick={()=>setPage((value)=>Math.max(0,value-1))} className="rounded-lg border border-border px-3 py-2 disabled:opacity-40">Previous</button><button disabled={refunds.length<20||loading} onClick={()=>setPage((value)=>value+1)} className="rounded-lg border border-border px-3 py-2 disabled:opacity-40">Next</button></div></div>
    </GlassCard>
    {selected&&<div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-3 backdrop-blur-sm" onMouseDown={(event)=>{if(event.target===event.currentTarget)setSelected(null);}}><div role="dialog" aria-modal="true" className="glass-overlay max-h-[85dvh] w-full max-w-xl overflow-y-auto rounded-2xl p-5 text-foreground"><div className="mb-4 flex items-center justify-between"><h3 className="text-base font-extrabold">Refund details</h3><button onClick={()=>setSelected(null)} aria-label="Close details" className="rounded-lg p-2 hover:bg-muted"><X size={17}/></button></div><dl className="grid gap-3 sm:grid-cols-2">{Object.entries(selected).map(([key,value])=><div key={key} className="min-w-0 rounded-xl border border-border p-3"><dt className="text-[10px] font-bold uppercase text-muted-foreground">{key.replace(/([A-Z])/g," $1")}</dt><dd className="mt-1 break-words text-xs font-semibold">{value===null||value===undefined?"—":String(value)}</dd></div>)}</dl></div></div>}
    {showCreate&&<div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-3 backdrop-blur-sm" onMouseDown={(event)=>{if(event.target===event.currentTarget&&!saving)setShowCreate(false);}}><div role="dialog" aria-modal="true" aria-labelledby="refund-create-title" className="glass-overlay max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl p-5 text-foreground"><div className="mb-4 flex items-center justify-between"><div><p className="text-[10px] font-bold uppercase tracking-wider text-primary">Razorpay payment</p><h3 id="refund-create-title" className="mt-1 text-lg font-extrabold">Initiate refund</h3></div><button onClick={()=>setShowCreate(false)} disabled={saving} aria-label="Close refund form" className="rounded-lg p-2 hover:bg-muted"><X size={17}/></button></div><form onSubmit={initiateRefund} className="space-y-4"><TextInput label="Payment ID" type="number" min="1" value={paymentId} onChange={(event)=>setPaymentId(event.target.value)} required placeholder="Enter the internal payment ID"/><NumberInput label="Refund amount (₹)" min="0.01" step="0.01" value={amount} onChange={(event)=>setAmount(event.target.value)} placeholder="Leave blank to refund remaining amount"/><TextArea label="Reason" rows={3} value={reason} onChange={(event)=>setReason(event.target.value)} placeholder="Reason for refund"/><p className="text-[10px] leading-5 text-muted-foreground">The backend verifies payment provider, payment status, remaining refundable balance and provider response. A unique idempotency key is sent with this request.</p><div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end"><button type="button" onClick={()=>setShowCreate(false)} disabled={saving} className="rounded-xl border border-border px-4 py-2.5 text-xs font-bold">Cancel</button><button type="submit" disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#f05a43] px-5 py-2.5 text-xs font-extrabold text-white disabled:opacity-50">{saving?<LoaderCircle size={14} className="animate-spin"/>:<CreditCard size={14}/>} {saving?"Submitting…":"Submit refund"}</button></div></form></div></div>}
  </div>;
}
