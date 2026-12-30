"use client";

import { useCallback,useEffect,useState,type FormEvent } from "react";
import axios from "axios";
import { LoaderCircle,RefreshCw,Save,Store } from "lucide-react";
import { GlassCard } from "@/components/common/glass-card";
import { SectionHeading } from "@/components/common/section-heading";
import { CheckboxInput,NumberInput,SelectInput,TextArea,TextInput } from "@/components/form";
import { getApi,putApi } from "@/services/api";
import { useAuthStore } from "@/stores/auth-store";
import { useToast } from "@/providers/toast-provider";

type Kitchen={
 id:number;kitchenName:string;ownerName:string;email:string;phone:string;alternatePhone?:string|null;
 addressLine1:string;addressLine2?:string|null;landmark?:string|null;city:string;state:string;postalCode:string;country:string;
 latitude?:number|null;longitude?:number|null;logoUrl?:string|null;description?:string|null;
 deliveryEnabled:boolean;maxDeliveryDistanceKm:number;deliveryFeePerKm:number;minimumOrderAmount:number;
 freeDeliveryEnabled:boolean;freeDeliveryMinOrderAmount?:number|null;isOpen:boolean;
};
function errorText(error:unknown){if(axios.isAxiosError(error)){const d=error.response?.data as {message?:string;detail?:string;error?:string}|undefined;return d?.message||d?.detail||d?.error||error.message||"Please try again.";}return error instanceof Error?error.message:"Something went wrong.";}

export function KitchenProfile(){
 const {toast}=useToast();const user=useAuthStore(s=>s.user);const [kitchens,setKitchens]=useState<Kitchen[]>([]);const [kitchenId,setKitchenId]=useState("");const [kitchen,setKitchen]=useState<Kitchen|null>(null);const [loading,setLoading]=useState(true);const [saving,setSaving]=useState(false);
 const load=useCallback(async()=>{setLoading(true);try{const data=await getApi<Kitchen[]>("/kitchen/accessible");setKitchens(data||[]);const selected=data?.find(k=>String(k.id)===kitchenId)||data?.[0]||null;setKitchen(selected);if(selected)setKitchenId(String(selected.id));}catch(e){toast("error","Could not load kitchen profile",errorText(e));}finally{setLoading(false);}},[kitchenId,toast]);
 useEffect(()=>{void load();},[load]);
 async function save(event:FormEvent<HTMLFormElement>){event.preventDefault();if(!kitchen||!user)return;const f=new FormData(event.currentTarget);const payload={
 kitchenName:String(f.get("kitchenName")||"").trim(),ownerName:String(f.get("ownerName")||"").trim(),ownerUserId:user.id,
 email:String(f.get("email")||"").trim(),phone:String(f.get("phone")||"").trim(),alternatePhone:String(f.get("alternatePhone")||"").trim()||null,
 addressLine1:String(f.get("addressLine1")||"").trim(),addressLine2:String(f.get("addressLine2")||"").trim()||null,landmark:String(f.get("landmark")||"").trim()||null,
 city:String(f.get("city")||"").trim(),state:String(f.get("state")||"").trim(),postalCode:String(f.get("postalCode")||"").trim(),country:String(f.get("country")||"India").trim(),
 latitude:f.get("latitude")?Number(f.get("latitude")):null,longitude:f.get("longitude")?Number(f.get("longitude")):null,
 logoUrl:String(f.get("logoUrl")||"").trim()||null,description:String(f.get("description")||"").trim()||null,
 deliveryEnabled:f.get("deliveryEnabled")==="on",maxDeliveryDistanceKm:Number(f.get("maxDeliveryDistanceKm")||5),deliveryFeePerKm:Number(f.get("deliveryFeePerKm")||0),
 minimumOrderAmount:Number(f.get("minimumOrderAmount")||0),freeDeliveryEnabled:f.get("freeDeliveryEnabled")==="on",
 freeDeliveryMinOrderAmount:f.get("freeDeliveryMinOrderAmount")?Number(f.get("freeDeliveryMinOrderAmount")):null,
 };
 setSaving(true);try{const updated=await putApi<Kitchen>(`/kitchen/${kitchen.id}`,payload);setKitchen(updated);setKitchens(current=>current.map(k=>k.id===updated.id?updated:k));toast("success","Kitchen profile saved","Your kitchen information has been updated.");}catch(e){toast("error","Could not save kitchen profile",errorText(e));}finally{setSaving(false);}}
 if(user?.role!=="KITCHEN_OWNER")return <GlassCard padding="lg"><p className="text-sm font-bold text-foreground">Owner permission required</p><p className="mt-1 text-xs text-muted-foreground">Only the kitchen owner can edit kitchen profile details.</p></GlassCard>;
 return <div className="space-y-6"><SectionHeading eyebrow="Kitchen identity" title="Kitchen profile" description="Update your kitchen's public information, contact details and delivery policies." action={<button type="button" onClick={()=>void load()} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-3 text-xs font-bold"><RefreshCw size={14} className={loading?"animate-spin":""}/>Refresh</button>}/>{kitchens.length>1&&<GlassCard padding="md"><div className="max-w-sm"><SelectInput label="Kitchen" value={kitchenId} onChange={e=>{setKitchenId(e.target.value);setKitchen(kitchens.find(k=>String(k.id)===e.target.value)||null);}} options={kitchens.map(k=>({value:String(k.id),label:k.kitchenName}))}/></div></GlassCard>}{loading?<GlassCard className="flex justify-center py-12"><LoaderCircle className="animate-spin text-primary"/></GlassCard>:!kitchen?<GlassCard className="py-12 text-center"><Store size={24} className="mx-auto text-muted-foreground"/><p className="mt-3 text-sm font-bold text-foreground">No kitchen found</p></GlassCard>:<form onSubmit={save} className="space-y-4">
 <GlassCard padding="md"><h2 className="mb-4 text-sm font-extrabold text-foreground">Basic information</h2><div className="grid gap-4 sm:grid-cols-2"><TextInput name="kitchenName" label="Kitchen name" defaultValue={kitchen.kitchenName} required maxLength={150}/><TextInput name="ownerName" label="Owner name" defaultValue={kitchen.ownerName||user.fullName} required maxLength={150}/><TextInput name="email" label="Business email" type="email" defaultValue={kitchen.email} required/><TextInput name="phone" label="Business phone" defaultValue={kitchen.phone} required/><TextInput name="alternatePhone" label="Alternate phone" defaultValue={kitchen.alternatePhone||""}/><TextInput name="logoUrl" label="Logo image URL" type="url" defaultValue={kitchen.logoUrl||""} placeholder="https://..."/><div className="sm:col-span-2"><TextArea name="description" label="Kitchen description" defaultValue={kitchen.description||""} rows={3}/></div></div></GlassCard>
 <GlassCard padding="md"><h2 className="mb-4 text-sm font-extrabold text-foreground">Kitchen address</h2><div className="grid gap-4 sm:grid-cols-2"><div className="sm:col-span-2"><TextInput name="addressLine1" label="Address line 1" defaultValue={kitchen.addressLine1} required/></div><div className="sm:col-span-2"><TextInput name="addressLine2" label="Address line 2" defaultValue={kitchen.addressLine2||""}/></div><TextInput name="landmark" label="Landmark" defaultValue={kitchen.landmark||""}/><TextInput name="city" label="City" defaultValue={kitchen.city} required/><TextInput name="state" label="State" defaultValue={kitchen.state} required/><TextInput name="postalCode" label="Postal code" defaultValue={kitchen.postalCode} required/><TextInput name="country" label="Country" defaultValue={kitchen.country||"India"} required/><NumberInput name="latitude" label="Latitude" defaultValue={kitchen.latitude??""} min={-90} max={90} step="any"/><NumberInput name="longitude" label="Longitude" defaultValue={kitchen.longitude??""} min={-180} max={180} step="any"/></div></GlassCard>
 <GlassCard padding="md"><h2 className="mb-4 text-sm font-extrabold text-foreground">Delivery and order rules</h2><div className="grid gap-4 sm:grid-cols-2"><NumberInput name="maxDeliveryDistanceKm" label="Maximum delivery distance (km)" defaultValue={kitchen.maxDeliveryDistanceKm??5} min={0.1} step="0.1" required/><NumberInput name="deliveryFeePerKm" label="Delivery fee per km (₹)" defaultValue={kitchen.deliveryFeePerKm??0} min={0} step="0.01" required/><NumberInput name="minimumOrderAmount" label="Minimum order amount (₹)" defaultValue={kitchen.minimumOrderAmount??0} min={0} step="0.01" required/><NumberInput name="freeDeliveryMinOrderAmount" label="Free delivery minimum (₹)" defaultValue={kitchen.freeDeliveryMinOrderAmount??""} min={0} step="0.01"/><div className="sm:col-span-2 flex flex-wrap gap-6"><CheckboxInput name="deliveryEnabled" label="Enable delivery" defaultChecked={kitchen.deliveryEnabled}/><CheckboxInput name="freeDeliveryEnabled" label="Enable free delivery threshold" defaultChecked={kitchen.freeDeliveryEnabled}/></div></div></GlassCard>
 <div className="flex justify-end"><button disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-xs font-extrabold text-primary-foreground disabled:opacity-50">{saving?<LoaderCircle size={15} className="animate-spin"/>:<Save size={15}/>}Save kitchen profile</button></div>
 </form>}</div>;
}
