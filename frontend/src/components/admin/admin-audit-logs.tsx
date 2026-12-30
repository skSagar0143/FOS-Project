"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, Eye, RefreshCw, X } from "lucide-react";
import { GlassCard } from "@/components/common/glass-card";
import { SectionHeading } from "@/components/common/section-heading";
import { DatePicker, SearchInput, SelectInput } from "@/components/form";
import { getApi } from "@/services/api";

type AuditLog = {
  id: number; actorId?: number | null; actorName?: string | null; actorEmail?: string | null;
  action: string; targetType: string; targetId?: number | null; description?: string | null;
  ipAddress?: string | null; userAgent?: string | null; createdAt: string;
};
type PageResult = { content: AuditLog[]; totalElements: number; };
const actions = ["USER_STATUS_UPDATED","KITCHEN_STATUS_UPDATED","CUSTOMER_STATUS_UPDATED","DELIVERY_PERSON_STATUS_UPDATED","ORDER_STATUS_UPDATED","PAYMENT_REFUND_INITIATED","PAYMENT_REFUND_PROCESSED","ADMIN_LOGIN_SUCCESS","ADMIN_LOGIN_FAILED","ADMIN_LOGOUT","PLATFORM_SETTINGS_UPDATED","SUPPORT_TICKET_UPDATED"];
const targets = ["USER","KITCHEN","CUSTOMER","DELIVERY_PERSON","ORDER","PAYMENT","REFUND","AUTHENTICATION","PLATFORM_SETTINGS","SUPPORT_TICKET"];

function csvExport(rows: AuditLog[]) {
  if (!rows.length) return;
  const keys: (keyof AuditLog)[] = ["id","actorId","actorName","actorEmail","action","targetType","targetId","description","ipAddress","createdAt"];
  const csv=[keys,...rows.map((row)=>keys.map((key)=>row[key]??""))].map((line)=>line.map((value)=>'"'+String(value).replaceAll('"','""')+'"').join(",")).join("\n");
  const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
  const anchor=document.createElement("a");anchor.href=url;anchor.download="fos-admin-audit-logs.csv";anchor.click();URL.revokeObjectURL(url);
}

export function AdminAuditLogs() {
  const [rows,setRows]=useState<AuditLog[]>([]);
  const [selected,setSelected]=useState<AuditLog|null>(null);
  const [search,setSearch]=useState("");
  const [action,setAction]=useState("");
  const [targetType,setTargetType]=useState("");
  const [startDate,setStartDate]=useState("");
  const [endDate,setEndDate]=useState("");
  const [page,setPage]=useState(0);
  const [total,setTotal]=useState(0);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState("");

  const load=useCallback(async()=>{
    if(startDate&&endDate&&startDate>endDate){setError("Start date must not be after end date.");return;}
    setLoading(true);setError("");
    try{
      const params:Record<string,string|number>={page,size:20};
      if(search.trim())params.search=search.trim();
      if(action)params.action=action;
      if(targetType)params.targetType=targetType;
      if(startDate)params.startDate=startDate;
      if(endDate)params.endDate=endDate;
      const data=await getApi<PageResult>("/admin/audit-logs",{params});
      setRows(data.content??[]);setTotal(data.totalElements??0);
    }catch(requestError){setError(requestError instanceof Error?requestError.message:"Could not load audit logs.");}
    finally{setLoading(false);}
  },[page,search,action,targetType,startDate,endDate]);

  useEffect(()=>{void load();},[load]);

  return <div className="space-y-6">
    <SectionHeading eyebrow="Governance & accountability" title="Admin audit logs" description="Search recorded administrative changes, actors, affected records and request metadata."
      action={<button onClick={()=>csvExport(rows)} disabled={!rows.length} className="inline-flex items-center gap-2 rounded-xl bg-[#f05a43] px-4 py-3 text-xs font-bold text-white disabled:opacity-40"><Download size={15}/>Export CSV</button>}/>
    {error&&<div role="alert" className="rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-xs text-destructive">{error}</div>}
    <GlassCard padding="none">
      <div className="grid gap-3 border-b border-border p-4 sm:grid-cols-2 xl:grid-cols-3">
        <SearchInput aria-label="Search audit logs" value={search} onChange={(event)=>{setSearch(event.target.value);setPage(0);}} placeholder="Search actor, description or target ID..."/>
        <SelectInput aria-label="Audit action" value={action} onChange={(event)=>{setAction(event.target.value);setPage(0);}} options={[{value:"",label:"All actions"},...actions.map((value)=>({value,label:value.replaceAll("_"," ")}))]}/>
        <SelectInput aria-label="Target type" value={targetType} onChange={(event)=>{setTargetType(event.target.value);setPage(0);}} options={[{value:"",label:"All target types"},...targets.map((value)=>({value,label:value.replaceAll("_"," ")}))]}/>
        <DatePicker label="Start date" value={startDate} max={endDate||undefined} onChange={(event)=>{setStartDate(event.target.value);setPage(0);}}/>
        <DatePicker label="End date" value={endDate} min={startDate||undefined} onChange={(event)=>{setEndDate(event.target.value);setPage(0);}}/>
        <button onClick={()=>void load()} disabled={loading} className="inline-flex min-h-10 items-center justify-center gap-2 self-end rounded-xl border border-border px-3 py-2 text-xs font-bold"><RefreshCw size={14} className={loading?"animate-spin":""}/>Refresh</button>
      </div>
      <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-xs"><thead><tr className="bg-muted/40 text-[10px] uppercase text-muted-foreground"><th className="px-4 py-3">Time</th><th className="px-4 py-3">Actor</th><th className="px-4 py-3">Action</th><th className="px-4 py-3">Target</th><th className="px-4 py-3">Description</th><th className="px-4 py-3">Details</th></tr></thead><tbody>
        {loading&&!rows.length?<tr><td colSpan={6} className="py-12 text-center text-muted-foreground">Loading audit logs…</td></tr>:rows.map((row)=><tr key={row.id} className="border-t border-border"><td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{new Date(row.createdAt).toLocaleString("en-IN")}</td><td className="px-4 py-3"><p className="font-bold text-foreground">{row.actorName||"Unknown actor"}</p><p className="mt-1 text-[10px] text-muted-foreground">{row.actorEmail||"—"}</p></td><td className="px-4 py-3 font-semibold text-foreground">{row.action.replaceAll("_"," ")}</td><td className="px-4 py-3 text-muted-foreground">{row.targetType} #{row.targetId??"—"}</td><td className="max-w-[280px] truncate px-4 py-3 text-muted-foreground">{row.description||"—"}</td><td className="px-4 py-3"><button onClick={()=>setSelected(row)} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 font-bold text-primary hover:bg-primary/10"><Eye size={13}/>View</button></td></tr>)}
        {!loading&&!rows.length&&<tr><td colSpan={6} className="py-12 text-center text-muted-foreground">No audit entries found.</td></tr>}
      </tbody></table></div>
      <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted-foreground"><span>{total.toLocaleString("en-IN")} total entries</span><div className="flex gap-2"><button disabled={page===0||loading} onClick={()=>setPage((value)=>Math.max(0,value-1))} className="rounded-lg border border-border px-3 py-2 disabled:opacity-40">Previous</button><button disabled={rows.length<20||loading} onClick={()=>setPage((value)=>value+1)} className="rounded-lg border border-border px-3 py-2 disabled:opacity-40">Next</button></div></div>
    </GlassCard>
    {selected&&<div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-3 backdrop-blur-sm" onMouseDown={(event)=>{if(event.target===event.currentTarget)setSelected(null);}}><div role="dialog" aria-modal="true" className="glass-overlay max-h-[85dvh] w-full max-w-2xl overflow-y-auto rounded-2xl p-5 text-foreground"><div className="mb-4 flex items-center justify-between"><h3 className="text-base font-extrabold">Audit entry details</h3><button onClick={()=>setSelected(null)} aria-label="Close details" className="rounded-lg p-2 hover:bg-muted"><X size={17}/></button></div><dl className="grid gap-3 sm:grid-cols-2">{Object.entries(selected).map(([key,value])=><div key={key} className="min-w-0 rounded-xl border border-border p-3"><dt className="text-[10px] font-bold uppercase text-muted-foreground">{key.replace(/([A-Z])/g," $1")}</dt><dd className="mt-1 break-words text-xs font-semibold">{value==null?"—":String(value)}</dd></div>)}</dl></div></div>}
  </div>;
}
