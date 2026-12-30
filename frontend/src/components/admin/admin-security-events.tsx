"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, RefreshCw, ShieldCheck } from "lucide-react";
import { GlassCard } from "@/components/common/glass-card";
import { SectionHeading } from "@/components/common/section-heading";
import { DatePicker, SelectInput } from "@/components/form";
import { getApi } from "@/services/api";

type Overview = {
  failedAdminLoginAttempts: number;
  suspiciousActivityEvents: number;
  adminAccountLockedEvents: number;
  totalSecurityEvents: number;
};
type SecurityEvent = {
  id: number; userId?: number | null; userName?: string | null; userEmail?: string | null;
  eventType: string; description?: string | null; ipAddress?: string | null;
  userAgent?: string | null; createdAt: string;
};
type PageResult = { content: SecurityEvent[]; totalElements: number; totalPages: number; };

const eventTypes = ["REPEATED_ADMIN_LOGIN_FAILURE","ADMIN_ACCOUNT_LOCKED","ADMIN_LOGIN_FROM_NEW_IP","ADMIN_ACCOUNT_DISABLED","SUSPICIOUS_ADMIN_ACTIVITY"];
function dateValue(date: Date) { const year = date.getFullYear(); const month = String(date.getMonth() + 1).padStart(2, "0"); const day = String(date.getDate()).padStart(2, "0"); return year + "-" + month + "-" + day; }

export function AdminSecurityEvents() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [events, setEvents] = useState<SecurityEvent[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [eventType, setEventType] = useState("");
  const [startDate, setStartDate] = useState(() => dateValue(new Date(Date.now() - 29 * 86400000)));
  const [endDate, setEndDate] = useState(() => dateValue(new Date()));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (startDate > endDate) { setError("Start date must not be after end date."); return; }
    setLoading(true); setError("");
    try {
      const params: Record<string, string | number> = { page, size: 20, startDate, endDate };
      if (eventType) params.eventType = eventType;
      const [overviewData, pageData] = await Promise.all([
        getApi<Overview>("/admin/security-events/overview"),
        getApi<PageResult>("/admin/security-events", { params }),
      ]);
      setOverview(overviewData); setEvents(pageData.content ?? []); setTotal(pageData.totalElements ?? 0);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not load security events.");
    } finally { setLoading(false); }
  }, [page, eventType, startDate, endDate]);

  useEffect(() => { void load(); }, [load]);

  return <div className="space-y-6">
    <SectionHeading eyebrow="Platform protection" title="Security events" description="Review suspicious activity and administrative authentication events."/>
    {error && <div role="alert" className="rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-xs text-destructive">{error}</div>}
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <GlassCard padding="md"><p className="text-xs text-muted-foreground">Total security events</p><p className="mt-2 text-2xl font-extrabold text-foreground">{overview?.totalSecurityEvents ?? "—"}</p></GlassCard>
      <GlassCard padding="md"><p className="text-xs text-muted-foreground">Failed admin logins</p><p className="mt-2 text-2xl font-extrabold text-foreground">{overview?.failedAdminLoginAttempts ?? "—"}</p></GlassCard>
      <GlassCard padding="md"><p className="text-xs text-muted-foreground">Suspicious activity</p><p className="mt-2 text-2xl font-extrabold text-foreground">{overview?.suspiciousActivityEvents ?? "—"}</p></GlassCard>
      <GlassCard padding="md"><p className="text-xs text-muted-foreground">Locked admin accounts</p><p className="mt-2 text-2xl font-extrabold text-foreground">{overview?.adminAccountLockedEvents ?? "—"}</p></GlassCard>
    </div>
    <GlassCard padding="md">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.5fr_auto] lg:items-end">
        <DatePicker label="Start date" value={startDate} max={endDate} onChange={(event) => { setStartDate(event.target.value); setPage(0); }}/>
        <DatePicker label="End date" value={endDate} min={startDate} onChange={(event) => { setEndDate(event.target.value); setPage(0); }}/>
        <SelectInput label="Event type" value={eventType} onChange={(event) => { setEventType(event.target.value); setPage(0); }} options={[{value:"",label:"All security events"},...eventTypes.map((value)=>({value,label:value.replaceAll("_"," ")}))]}/>
        <button onClick={() => void load()} disabled={loading} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-border px-4 py-2 text-xs font-bold hover:bg-muted disabled:opacity-50"><RefreshCw size={14} className={loading ? "animate-spin" : ""}/>Refresh</button>
      </div>
    </GlassCard>
    <GlassCard padding="none">
      <div className="flex items-center justify-between border-b border-border p-4"><div><h3 className="text-sm font-extrabold text-foreground">Event history</h3><p className="mt-1 text-[10px] text-muted-foreground">{total.toLocaleString("en-IN")} matching events</p></div><ShieldCheck size={19} className="text-primary"/></div>
      <div className="divide-y divide-border">
        {loading && !events.length ? <p className="py-12 text-center text-xs text-muted-foreground">Loading security events…</p> : events.map((event) => <div key={event.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 gap-3"><span className="mt-0.5 rounded-xl bg-amber-500/10 p-2 text-amber-600"><AlertTriangle size={16}/></span><div className="min-w-0"><p className="text-xs font-extrabold text-foreground">{event.eventType.replaceAll("_"," ")}</p><p className="mt-1 text-xs text-muted-foreground">{event.description || "No additional description"}</p><p className="mt-2 text-[10px] text-muted-foreground">{event.userName || "Unknown user"}{event.userEmail ? " · " + event.userEmail : ""}{event.ipAddress ? " · " + event.ipAddress : ""}</p></div></div>
          <time className="shrink-0 text-[10px] text-muted-foreground">{new Date(event.createdAt).toLocaleString("en-IN")}</time>
        </div>)}
        {!loading && !events.length && <div className="py-12 text-center text-xs text-muted-foreground">No security events found for these filters.</div>}
      </div>
      <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted-foreground"><span>Page {page + 1}</span><div className="flex gap-2"><button disabled={page===0 || loading} onClick={()=>setPage((current)=>Math.max(0,current-1))} className="rounded-lg border border-border px-3 py-2 disabled:opacity-40">Previous</button><button disabled={events.length<20 || loading} onClick={()=>setPage((current)=>current+1)} className="rounded-lg border border-border px-3 py-2 disabled:opacity-40">Next</button></div></div>
    </GlassCard>
  </div>;
}
