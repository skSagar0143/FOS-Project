"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import axios from "axios";
import { CalendarClock, Check, Clock3, LoaderCircle, Plus, RefreshCw, Store, Trash2 } from "lucide-react";
import { GlassCard } from "@/components/common/glass-card";
import { SectionHeading } from "@/components/common/section-heading";
import { CheckboxInput, DateTimePicker, SelectInput, TextArea, TextInput } from "@/components/form";
import { deleteApi, getApi, postApi, putApi } from "@/services/api";
import { useAuthStore } from "@/stores/auth-store";
import { useToast } from "@/providers/toast-provider";

type Kitchen = { id: number; kitchenName: string };
type OperatingHour = { id?: number; dayOfWeek: string; opensAt: string | null; closesAt: string | null; closed: boolean };
type Closure = { id: number; startsAt: string; endsAt: string; reason?: string; createdAt?: string };
type OperationalStatus = { adminEnabled: boolean; manuallyOpen: boolean; withinOperatingHours: boolean; temporarilyClosed: boolean; acceptingOrders: boolean; statusMessage: string; nextOpeningTime?: string };

const days = ["MONDAY","TUESDAY","WEDNESDAY","THURSDAY","FRIDAY","SATURDAY","SUNDAY"];
function apiError(error: unknown) {
  if (axios.isAxiosError(error)) {
    const body = error.response?.data as {message?:string;detail?:string;error?:string}|undefined;
    return body?.message || body?.detail || body?.error || error.message || "Please try again.";
  }
  return error instanceof Error ? error.message : "Something went wrong.";
}
function dateTime(value?: string) {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : new Intl.DateTimeFormat("en-IN",{dateStyle:"medium",timeStyle:"short"}).format(parsed);
}

export function KitchenSettings() {
  const { toast } = useToast();
  const user = useAuthStore((state) => state.user);
  const [kitchens,setKitchens] = useState<Kitchen[]>([]);
  const [kitchenId,setKitchenId] = useState("");
  const [hours,setHours] = useState<OperatingHour[]>([]);
  const [closures,setClosures] = useState<Closure[]>([]);
  const [status,setStatus] = useState<OperationalStatus|null>(null);
  const [loading,setLoading] = useState(true);
  const [savingHours,setSavingHours] = useState(false);
  const [savingClosure,setSavingClosure] = useState(false);
  const [closureStart,setClosureStart] = useState("");
  const [closureEnd,setClosureEnd] = useState("");
  const [closureReason,setClosureReason] = useState("");

  const loadKitchens = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getApi<Kitchen[]>("/kitchen/accessible");
      setKitchens(result || []);
      setKitchenId((current) => result?.some((k) => String(k.id)===current) ? current : result?.length ? String(result[0].id) : "");
    } catch(error) { toast("error","Could not load kitchens",apiError(error)); }
    finally { setLoading(false); }
  },[toast]);

  const loadSettings = useCallback(async () => {
    if (!kitchenId) { setHours([]);setClosures([]);setStatus(null);return; }
    setLoading(true);
    try {
      const base = `/kitchen/${kitchenId}/operations`;
      const [hourData,closureData,statusData] = await Promise.all([
        getApi<OperatingHour[]>(base+"/hours"),
        getApi<Closure[]>(base+"/closures"),
        getApi<OperationalStatus>(base+"/status"),
      ]);
      setHours(days.map((day) => hourData?.find((h)=>h.dayOfWeek===day) || {dayOfWeek:day,opensAt:"09:00",closesAt:"22:00",closed:false}));
      setClosures(closureData || []);
      setStatus(statusData);
    } catch(error) { toast("error","Could not load operating settings",apiError(error)); }
    finally { setLoading(false); }
  },[kitchenId,toast]);

  useEffect(()=>{void loadKitchens();},[loadKitchens]);
  useEffect(()=>{if(kitchenId) void loadSettings();},[kitchenId,loadSettings]);

  async function saveHours() {
    if (!kitchenId) return;
    setSavingHours(true);
    try {
      await putApi<OperatingHour[]>(`/kitchen/${kitchenId}/operations/hours`,{operatingHours:hours.map(({dayOfWeek,opensAt,closesAt,closed})=>({dayOfWeek,opensAt:closed?null:opensAt,closesAt:closed?null:closesAt,closed}))});
      toast("success","Operating hours saved");
      await loadSettings();
    } catch(error) { toast("error","Could not save operating hours",apiError(error)); }
    finally { setSavingHours(false); }
  }

  async function addClosure(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!kitchenId || !closureStart || !closureEnd) return;
    if (new Date(closureEnd)<=new Date(closureStart)) {toast("error","Invalid closure period","End date and time must be after the start.");return;}
    setSavingClosure(true);
    try {
      await postApi<Closure>(`/kitchen/${kitchenId}/operations/closures`,{startsAt:closureStart,endsAt:closureEnd,reason:closureReason.trim()});
      toast("success","Temporary closure scheduled");
      setClosureStart("");setClosureEnd("");setClosureReason("");
      await loadSettings();
    } catch(error) { toast("error","Could not schedule closure",apiError(error)); }
    finally { setSavingClosure(false); }
  }

  async function cancelClosure(closureId:number) {
    try {
      await deleteApi<void>(`/kitchen/${kitchenId}/operations/closures/${closureId}`);
      toast("success","Closure cancelled");
      await loadSettings();
    } catch(error) { toast("error","Could not cancel closure",apiError(error)); }
  }

  if (user?.role !== "KITCHEN_OWNER") return <GlassCard padding="lg"><p className="text-sm font-bold text-foreground">Owner permission required</p><p className="mt-1 text-xs text-muted-foreground">Only the kitchen owner can change operating hours and temporary closures.</p></GlassCard>;

  return <div className="space-y-6">
    <SectionHeading eyebrow="Kitchen management" title="Operating settings" description="Set weekly opening hours and schedule temporary closures." action={<button type="button" onClick={()=>void loadSettings()} disabled={!kitchenId||loading} className="inline-flex items-center justify-center gap-2 rounded-xl border border-border px-4 py-3 text-xs font-bold text-foreground"><RefreshCw size={14} className={loading?"animate-spin":""}/>Refresh</button>}/>
    {kitchens.length>1&&<GlassCard padding="md"><div className="max-w-md"><SelectInput label="Kitchen" value={kitchenId} onChange={(e)=>setKitchenId(e.target.value)} options={kitchens.map(k=>({value:String(k.id),label:k.kitchenName}))}/></div></GlassCard>}
    {loading?<GlassCard className="flex items-center justify-center gap-2 py-12 text-xs text-muted-foreground"><LoaderCircle size={18} className="animate-spin"/>Loading operating settings...</GlassCard>:!kitchenId?<GlassCard className="py-12 text-center"><Store size={25} className="mx-auto text-muted-foreground"/><p className="mt-3 text-sm font-bold text-foreground">No kitchen available</p></GlassCard>:<>
      {status&&<GlassCard padding="md"><div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-xs font-bold text-muted-foreground">Current order acceptance status</p><p className="mt-1 text-sm font-extrabold text-foreground">{status.statusMessage}</p></div><span className={status.acceptingOrders?"rounded-full bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300":"rounded-full bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-700 dark:text-amber-300"}>{status.acceptingOrders?"Accepting orders":"Not accepting orders"}</span></div>{status.nextOpeningTime&&<p className="mt-2 text-[11px] text-muted-foreground">Next opening: {dateTime(status.nextOpeningTime)}</p>}</GlassCard>}
      <GlassCard padding="md"><div className="mb-4 flex items-center gap-2"><Clock3 size={17} className="text-primary"/><div><h2 className="text-sm font-extrabold text-foreground">Weekly operating hours</h2><p className="mt-1 text-[11px] text-muted-foreground">Set the time your kitchen accepts customer orders.</p></div></div>
        <div className="space-y-3">{hours.map((hour,index)=><div key={hour.dayOfWeek} className="grid gap-3 rounded-xl border border-border bg-background/55 p-3 sm:grid-cols-[120px_1fr_1fr_120px] sm:items-end"><p className="pb-2 text-xs font-bold text-foreground sm:pb-3">{hour.dayOfWeek.charAt(0)+hour.dayOfWeek.slice(1).toLowerCase()}</p><TextInput label="Opens at" type="time" value={hour.opensAt||""} disabled={hour.closed} onChange={(e)=>setHours(current=>current.map((h,i)=>i===index?{...h,opensAt:e.target.value}:h))}/><TextInput label="Closes at" type="time" value={hour.closesAt||""} disabled={hour.closed} onChange={(e)=>setHours(current=>current.map((h,i)=>i===index?{...h,closesAt:e.target.value}:h))}/><CheckboxInput label="Closed" checked={hour.closed} onChange={(e)=>setHours(current=>current.map((h,i)=>i===index?{...h,closed:e.target.checked}:h))}/></div>)}</div>
        <div className="mt-4 flex justify-end"><button type="button" onClick={()=>void saveHours()} disabled={savingHours} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground disabled:opacity-50">{savingHours?<LoaderCircle size={14} className="animate-spin"/>:<Check size={14}/>}Save operating hours</button></div>
      </GlassCard>
      <GlassCard padding="md"><div className="mb-4 flex items-center gap-2"><CalendarClock size={17} className="text-primary"/><div><h2 className="text-sm font-extrabold text-foreground">Temporary closures</h2><p className="mt-1 text-[11px] text-muted-foreground">Schedule holidays, maintenance or planned downtime.</p></div></div>
        <form onSubmit={addClosure} className="grid gap-3 sm:grid-cols-2"><DateTimePicker label="Starts at" value={closureStart} onChange={(e)=>setClosureStart(e.target.value)} required/><DateTimePicker label="Ends at" value={closureEnd} min={closureStart||undefined} onChange={(e)=>setClosureEnd(e.target.value)} required/><div className="sm:col-span-2"><TextArea label="Reason (optional)" value={closureReason} onChange={(e)=>setClosureReason(e.target.value)} rows={2} maxLength={500} placeholder="e.g. Kitchen maintenance"/></div><div className="sm:col-span-2 flex justify-end"><button disabled={savingClosure} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground disabled:opacity-50">{savingClosure?<LoaderCircle size={14} className="animate-spin"/>:<Plus size={14}/>}Schedule closure</button></div></form>
        <div className="mt-5 space-y-2">{closures.length===0?<p className="rounded-xl border border-dashed border-border px-3 py-8 text-center text-xs text-muted-foreground">No scheduled closures.</p>:closures.map((closure)=><div key={closure.id} className="flex flex-col gap-2 rounded-xl border border-border bg-background/55 p-3 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-xs font-bold text-foreground">{dateTime(closure.startsAt)} – {dateTime(closure.endsAt)}</p><p className="mt-1 text-[11px] text-muted-foreground">{closure.reason||"No reason provided"}</p></div><button type="button" onClick={()=>void cancelClosure(closure.id)} className="inline-flex items-center gap-1 self-start rounded-lg border border-red-500/20 px-3 py-2 text-[11px] font-bold text-red-600"><Trash2 size={12}/>Cancel</button></div>)}</div>
      </GlassCard>
    </>}
  </div>;
}
