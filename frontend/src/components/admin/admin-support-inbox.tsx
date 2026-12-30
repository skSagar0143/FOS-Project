"use client";

import { useCallback, useEffect, useState } from "react";
import { Eye, LoaderCircle, MessageSquare, RefreshCw, X } from "lucide-react";
import { GlassCard } from "@/components/common/glass-card";
import { SectionHeading } from "@/components/common/section-heading";
import { SearchInput, SelectInput, TextArea } from "@/components/form";
import { getApi, patchApi } from "@/services/api";
import { useToast } from "@/providers/toast-provider";

type Ticket = {
  id: number; ticketNumber: string; requesterName: string; requesterEmail?: string | null;
  subject: string; category: string; description: string; adminResponse?: string | null;
  status: string; priority: string; assignedAdminName?: string | null; createdAt: string; updatedAt: string;
};
type PageResult = { content: Ticket[]; totalElements: number; };
const statuses = ["OPEN","IN_PROGRESS","WAITING_FOR_CUSTOMER","RESOLVED","CLOSED"];
const priorities = ["LOW","NORMAL","HIGH","URGENT"];

export function AdminSupportInbox() {
  const { toast } = useToast();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [selected, setSelected] = useState<Ticket | null>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [response, setResponse] = useState("");
  const [nextStatus, setNextStatus] = useState("IN_PROGRESS");
  const [nextPriority, setNextPriority] = useState("NORMAL");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const params: Record<string, string | number> = { page, size: 20 };
      if (search.trim()) params.search = search.trim();
      if (status) params.status = status;
      if (priority) params.priority = priority;
      const data = await getApi<PageResult>("/admin/support/tickets", { params });
      setTickets(data.content ?? []); setTotal(data.totalElements ?? 0);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not load support tickets.");
    } finally { setLoading(false); }
  }, [page, search, status, priority]);

  useEffect(() => { void load(); }, [load]);

  async function openTicket(ticket: Ticket) {
    try {
      const detail = await getApi<Ticket>("/admin/support/tickets/" + ticket.id);
      setSelected(detail); setResponse(detail.adminResponse ?? "");
      setNextStatus(detail.status); setNextPriority(detail.priority);
    } catch (requestError) {
      toast("error", "Could not open ticket", requestError instanceof Error ? requestError.message : "Please retry.");
    }
  }

  async function saveTicket() {
    if (!selected) return;
    setSaving(true);
    try {
      const updated = await patchApi<Ticket, {status:string;priority:string;adminResponse:string}>(
        "/admin/support/tickets/" + selected.id,
        { status: nextStatus, priority: nextPriority, adminResponse: response },
      );
      setSelected(updated);
      toast("success", "Support ticket updated");
      await load();
    } catch (requestError) {
      toast("error", "Could not update ticket", requestError instanceof Error ? requestError.message : "Please retry.");
    } finally { setSaving(false); }
  }

  return <div className="space-y-6">
    <SectionHeading eyebrow="Customer care" title="Support inbox" description="Review customer and kitchen requests, set priority, track progress and send an administrative response."/>
    {error && <div role="alert" className="rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-xs text-destructive">{error}</div>}
    <div className="grid gap-3 sm:grid-cols-3">
      <GlassCard padding="md"><p className="text-xs text-muted-foreground">Matching tickets</p><p className="mt-2 text-2xl font-extrabold text-foreground">{total.toLocaleString("en-IN")}</p></GlassCard>
      <GlassCard padding="md"><p className="text-xs text-muted-foreground">Loaded this page</p><p className="mt-2 text-2xl font-extrabold text-foreground">{tickets.length}</p></GlassCard>
      <GlassCard padding="md"><p className="text-xs text-muted-foreground">Current page</p><p className="mt-2 text-2xl font-extrabold text-foreground">{page + 1}</p></GlassCard>
    </div>
    <GlassCard padding="none">
      <div className="grid gap-3 border-b border-border p-4 sm:grid-cols-2 lg:grid-cols-[1fr_220px_180px_auto]">
        <SearchInput aria-label="Search support tickets" value={search} onChange={(event)=>{setSearch(event.target.value);setPage(0);}} placeholder="Search ticket, subject or requester..."/>
        <SelectInput aria-label="Ticket status" value={status} onChange={(event)=>{setStatus(event.target.value);setPage(0);}} options={[{value:"",label:"All statuses"},...statuses.map((value)=>({value,label:value.replaceAll("_"," ")}))]}/>
        <SelectInput aria-label="Ticket priority" value={priority} onChange={(event)=>{setPriority(event.target.value);setPage(0);}} options={[{value:"",label:"All priorities"},...priorities.map((value)=>({value,label:value}))]}/>
        <button onClick={()=>void load()} disabled={loading} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-border px-3 py-2 text-xs font-bold"><RefreshCw size={14} className={loading?"animate-spin":""}/>Refresh</button>
      </div>
      <div className="divide-y divide-border">
        {loading && !tickets.length ? <p className="py-12 text-center text-xs text-muted-foreground"><LoaderCircle className="mx-auto mb-2 animate-spin" size={18}/>Loading support tickets…</p> : tickets.map((ticket)=><div key={ticket.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className="text-[10px] font-extrabold text-primary">{ticket.ticketNumber}</span><span className="rounded-full bg-muted px-2 py-1 text-[9px] font-bold text-muted-foreground">{ticket.status.replaceAll("_"," ")}</span><span className="rounded-full bg-amber-500/10 px-2 py-1 text-[9px] font-bold text-amber-700 dark:text-amber-300">{ticket.priority}</span></div><p className="mt-2 truncate text-sm font-extrabold text-foreground">{ticket.subject}</p><p className="mt-1 text-[10px] text-muted-foreground">{ticket.requesterName}{ticket.requesterEmail ? " · "+ticket.requesterEmail : ""} · {ticket.category} · {new Date(ticket.createdAt).toLocaleString("en-IN")}</p></div>
          <button onClick={()=>void openTicket(ticket)} className="inline-flex w-fit items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-xs font-bold text-foreground hover:bg-muted"><Eye size={14}/>Review ticket</button>
        </div>)}
        {!loading && !tickets.length && <div className="py-12 text-center"><MessageSquare size={22} className="mx-auto text-muted-foreground"/><p className="mt-2 text-xs font-bold text-foreground">No support tickets found</p></div>}
      </div>
      <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted-foreground"><span>{total.toLocaleString("en-IN")} total</span><div className="flex gap-2"><button disabled={page===0||loading} onClick={()=>setPage((value)=>Math.max(0,value-1))} className="rounded-lg border border-border px-3 py-2 disabled:opacity-40">Previous</button><button disabled={tickets.length<20||loading} onClick={()=>setPage((value)=>value+1)} className="rounded-lg border border-border px-3 py-2 disabled:opacity-40">Next</button></div></div>
    </GlassCard>
    {selected && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-3 backdrop-blur-sm" onMouseDown={(event)=>{if(event.target===event.currentTarget&&!saving)setSelected(null);}}>
      <div role="dialog" aria-modal="true" aria-labelledby="support-ticket-title" className="glass-overlay max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-2xl p-4 text-foreground shadow-2xl sm:p-6">
        <div className="mb-5 flex items-start justify-between gap-3"><div><p className="text-[10px] font-extrabold uppercase tracking-wider text-primary">{selected.ticketNumber}</p><h2 id="support-ticket-title" className="mt-1 text-lg font-extrabold">{selected.subject}</h2><p className="mt-1 text-[10px] text-muted-foreground">{selected.requesterName} · {selected.requesterEmail || "No email"} · {selected.category}</p></div><button onClick={()=>setSelected(null)} disabled={saving} aria-label="Close ticket" className="rounded-lg p-2 hover:bg-muted"><X size={18}/></button></div>
        <div className="rounded-xl border border-border bg-background/50 p-4"><p className="whitespace-pre-wrap text-xs leading-6">{selected.description}</p></div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <SelectInput label="Status" value={nextStatus} onChange={(event)=>setNextStatus(event.target.value)} options={statuses.map((value)=>({value,label:value.replaceAll("_"," ")}))}/>
          <SelectInput label="Priority" value={nextPriority} onChange={(event)=>setNextPriority(event.target.value)} options={priorities.map((value)=>({value,label:value}))}/>
        </div>
        <div className="mt-4"><TextArea label="Administrative response" rows={5} value={response} onChange={(event)=>setResponse(event.target.value)} placeholder="Write the response visible to the requester…"/></div>
        <div className="mt-5 flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end"><button onClick={()=>setSelected(null)} disabled={saving} className="rounded-xl border border-border px-4 py-2.5 text-xs font-bold">Close</button><button onClick={()=>void saveTicket()} disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#f05a43] px-5 py-2.5 text-xs font-extrabold text-white disabled:opacity-50">{saving&&<LoaderCircle size={14} className="animate-spin"/>}{saving?"Saving…":"Save response"}</button></div>
      </div>
    </div>}
  </div>;
}
