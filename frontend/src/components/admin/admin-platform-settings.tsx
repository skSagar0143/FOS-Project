"use client";

import { useCallback, useEffect, useState } from "react";
import { LoaderCircle, RefreshCw, Save, Settings2 } from "lucide-react";
import { GlassCard } from "@/components/common/glass-card";
import { SectionHeading } from "@/components/common/section-heading";
import { TextInput, ToggleInput, NumberInput } from "@/components/form";
import { getApi, putApi } from "@/services/api";
import { useToast } from "@/providers/toast-provider";

type Settings = {
  customerRegistrationEnabled: boolean;
  supportTicketsEnabled: boolean;
  supportContactEmail: string | null;
  supportResponseSlaHours: number;
  updatedByName?: string | null;
  updatedAt?: string | null;
};

const defaults: Settings = {
  customerRegistrationEnabled: true,
  supportTicketsEnabled: true,
  supportContactEmail: "",
  supportResponseSlaHours: 24,
};

export function AdminPlatformSettings() {
  const { toast } = useToast();
  const [settings,setSettings]=useState<Settings>(defaults);
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState("");

  const load=useCallback(async()=>{
    setLoading(true);setError("");
    try{
      const data=await getApi<Settings>("/admin/platform-settings");
      setSettings({...defaults,...data,supportContactEmail:data.supportContactEmail??""});
    }catch(requestError){setError(requestError instanceof Error?requestError.message:"Could not load platform settings.");}
    finally{setLoading(false);}
  },[]);

  useEffect(()=>{void load();},[load]);

  async function save(){
    setSaving(true);setError("");
    try{
      const updated=await putApi<Settings,Pick<Settings,"customerRegistrationEnabled"|"supportTicketsEnabled"|"supportContactEmail"|"supportResponseSlaHours">>("/admin/platform-settings",{
        customerRegistrationEnabled:settings.customerRegistrationEnabled,
        supportTicketsEnabled:settings.supportTicketsEnabled,
        supportContactEmail:settings.supportContactEmail,
        supportResponseSlaHours:settings.supportResponseSlaHours,
      });
      setSettings({...defaults,...updated,supportContactEmail:updated.supportContactEmail??""});
      toast("success","Platform settings saved","Registration and support intake controls have been updated.");
    }catch(requestError){
      setError(requestError instanceof Error?requestError.message:"Could not save platform settings.");
      toast("error","Settings were not saved",requestError instanceof Error?requestError.message:"Please retry.");
    }finally{setSaving(false);}
  }

  return <div className="space-y-6">
    <SectionHeading eyebrow="Platform configuration" title="Platform settings" description="Manage platform-level registration and support intake controls. Changes are persisted in the database and enforced by backend services."
      action={<button onClick={()=>void save()} disabled={saving||loading} className="inline-flex items-center gap-2 rounded-xl bg-[#f05a43] px-4 py-3 text-xs font-bold text-white disabled:opacity-50">{saving?<LoaderCircle size={15} className="animate-spin"/>:<Save size={15}/>}Save changes</button>}/>
    {error&&<div role="alert" className="rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-xs text-destructive">{error}</div>}
    <div className="grid gap-4 xl:grid-cols-2">
      <GlassCard padding="lg">
        <div className="mb-5 flex items-center gap-3"><span className="rounded-xl bg-primary/10 p-2 text-primary"><Settings2 size={18}/></span><div><h3 className="text-sm font-extrabold text-foreground">Platform access</h3><p className="mt-1 text-[10px] text-muted-foreground">Controls enforced by backend registration and support services.</p></div></div>
        {loading?<p className="py-8 text-center text-xs text-muted-foreground">Loading settings…</p>:<div className="space-y-5">
          <ToggleInput label="Allow customer registration" checked={settings.customerRegistrationEnabled} onChange={(event)=>setSettings((old)=>({...old,customerRegistrationEnabled:event.target.checked}))} hint="When disabled, new customer registration requests are rejected by the backend. Existing accounts can still sign in."/>
          <div className="border-t border-border pt-5"><ToggleInput label="Enable support ticket submissions" checked={settings.supportTicketsEnabled} onChange={(event)=>setSettings((old)=>({...old,supportTicketsEnabled:event.target.checked}))} hint="When disabled, authenticated users cannot submit new support tickets. Admins can still review existing tickets." /></div>
        </div>}
      </GlassCard>
      <GlassCard padding="lg">
        <h3 className="text-sm font-extrabold text-foreground">Support configuration</h3><p className="mt-1 text-[10px] text-muted-foreground">Contact and service-level information for support operations.</p>
        <div className="mt-5 space-y-4">
          <TextInput label="Support contact email" type="email" value={settings.supportContactEmail??""} onChange={(event)=>setSettings((old)=>({...old,supportContactEmail:event.target.value}))} placeholder="support@example.com" disabled={loading}/>
          <NumberInput label="Target response time (hours)" min="1" max="720" step="1" value={String(settings.supportResponseSlaHours)} onChange={(event)=>setSettings((old)=>({...old,supportResponseSlaHours:Number(event.target.value)}))} disabled={loading}/>
          <p className="text-[10px] leading-5 text-muted-foreground">The response target is an operational guideline; automatic SLA escalation and outbound email delivery are not part of this settings module.</p>
        </div>
      </GlassCard>
    </div>
    <GlassCard padding="md"><div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-xs font-bold text-foreground">Last updated</p><p className="mt-1 text-[10px] text-muted-foreground">{settings.updatedAt?new Date(settings.updatedAt).toLocaleString("en-IN"):"Not updated yet"}{settings.updatedByName?" · by "+settings.updatedByName:""}</p></div><button onClick={()=>void load()} disabled={loading||saving} className="inline-flex items-center justify-center gap-2 rounded-xl border border-border px-3 py-2 text-xs font-bold"><RefreshCw size={14} className={loading?"animate-spin":""}/>Reload</button></div></GlassCard>
  </div>;
}
