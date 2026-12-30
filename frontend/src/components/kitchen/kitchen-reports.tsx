"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Activity, CalendarDays, Download, IndianRupee, LoaderCircle, RefreshCw, ShoppingBag, TrendingUp } from "lucide-react";
import { GlassCard } from "@/components/common/glass-card";
import { SectionHeading } from "@/components/common/section-heading";
import { DatePicker, SelectInput } from "@/components/form";
import { getApi } from "@/services/api";
import { useToast } from "@/providers/toast-provider";

type Kitchen = { id:number; kitchenName:string };
type RevenuePeriod = { period:string; totalOrders:number; revenue:number };
type RevenueReport = { startDate:string; endDate:string; groupBy:string; totalPaidOrders:number; grossPaidRevenue:number; averageOrderValue:number; periods:RevenuePeriod[] };
type OrderStats = { totalOrders:number; placedOrders:number; acceptedOrders:number; preparingOrders:number; readyForPickupOrders:number; outForDeliveryOrders:number; deliveredOrders:number; cancelledOrders:number; rejectedOrders:number; paidOrders:number };
type BestFood = { foodName:string; quantitySold:number; totalRevenue:number };
type PaymentMethod = { paymentMethod:string; totalOrders:number; totalAmount:number };

function errorMessage(error:unknown) {
  if (axios.isAxiosError(error)) { const body=error.response?.data as {message?:string;detail?:string;error?:string}|undefined; return body?.message||body?.detail||body?.error||error.message||"Please try again."; }
  return error instanceof Error?error.message:"Something went wrong.";
}
function money(value:number) { return new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:2}).format(Number(value)||0); }
function toDateInput(date:Date) { const offset=date.getTimezoneOffset(); return new Date(date.getTime()-offset*60000).toISOString().slice(0,10); }
function exportCsv(rows:string[][],filename:string) {
  const csv=rows.map(row=>row.map(value=>`"${String(value).replaceAll('"','""')}"`).join(",")).join("\n");
  const blob=new Blob([csv],{type:"text/csv;charset=utf-8;"}); const url=URL.createObjectURL(blob);
  const link=document.createElement("a");link.href=url;link.download=filename;link.click();URL.revokeObjectURL(url);
}

export function KitchenReports({ earningsOnly=false }: { earningsOnly?:boolean }) {
  const {toast}=useToast();
  const [kitchens,setKitchens]=useState<Kitchen[]>([]);
  const [kitchenId,setKitchenId]=useState("");
  const [startDate,setStartDate]=useState(()=>{const d=new Date();d.setDate(d.getDate()-29);return toDateInput(d);});
  const [endDate,setEndDate]=useState(()=>toDateInput(new Date()));
  const [groupBy,setGroupBy]=useState("DAILY");
  const [revenue,setRevenue]=useState<RevenueReport|null>(null);
  const [orders,setOrders]=useState<OrderStats|null>(null);
  const [bestFoods,setBestFoods]=useState<BestFood[]>([]);
  const [payments,setPayments]=useState<PaymentMethod[]>([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");

  const loadKitchens=useCallback(async()=>{
    try { const data=await getApi<Kitchen[]>("/kitchen/accessible");setKitchens(data||[]);setKitchenId(current=>data?.some(k=>String(k.id)===current)?current:data?.length?String(data[0].id):""); }
    catch(e){setError(errorMessage(e));toast("error","Could not load kitchens",errorMessage(e));}
  },[toast]);

  const loadReports=useCallback(async()=>{
    if(!kitchenId)return;
    if(startDate>endDate){setError("Start date cannot be after end date.");return;}
    setLoading(true);setError("");
    const params={kitchenId:Number(kitchenId),startDate,endDate};
    try {
      const [rev,stats,foods,methods]=await Promise.all([
        getApi<RevenueReport>("/kitchen/reports/revenue",{params:{...params,groupBy}}),
        getApi<OrderStats>("/kitchen/reports/orders",{params}),
        getApi<BestFood[]>("/kitchen/reports/best-selling-foods",{params:{...params,limit:10}}),
        getApi<PaymentMethod[]>("/kitchen/reports/payment-methods",{params}),
      ]);
      setRevenue(rev);setOrders(stats);setBestFoods(foods||[]);setPayments(methods||[]);
    } catch(e){setError(errorMessage(e));toast("error","Could not load reports",errorMessage(e));}
    finally{setLoading(false);}
  },[kitchenId,startDate,endDate,groupBy,toast]);

  useEffect(()=>{void loadKitchens();},[loadKitchens]);
  useEffect(()=>{if(kitchenId)void loadReports();},[kitchenId,loadReports]);

  const maxRevenue=Math.max(1,...(revenue?.periods||[]).map(p=>Number(p.revenue)||0));
  const totalStatus=orders?orders.totalOrders:0;
  const reportTitle=earningsOnly?"Payments & earnings":"Kitchen reports";

  return <div className="space-y-6">
    <SectionHeading eyebrow="Kitchen analytics" title={reportTitle} description={earningsOnly?"Review paid revenue, average order value and payment methods.":"Track sales, order volume and your best-performing dishes."} action={<button type="button" onClick={()=>void loadReports()} disabled={!kitchenId||loading} className="inline-flex items-center justify-center gap-2 rounded-xl border border-border px-4 py-3 text-xs font-bold text-foreground"><RefreshCw size={14} className={loading?"animate-spin":""}/>Refresh</button>}/>
    <GlassCard padding="md"><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {kitchens.length>1&&<SelectInput label="Kitchen" value={kitchenId} onChange={e=>setKitchenId(e.target.value)} options={kitchens.map(k=>({value:String(k.id),label:k.kitchenName}))}/>}
      <DatePicker label="From date" value={startDate} max={endDate} onChange={e=>setStartDate(e.target.value)}/>
      <DatePicker label="To date" value={endDate} min={startDate} onChange={e=>setEndDate(e.target.value)}/>
      <SelectInput label="Revenue grouping" value={groupBy} onChange={e=>setGroupBy(e.target.value)} options={[{value:"DAILY",label:"Daily"},{value:"WEEKLY",label:"Weekly"},{value:"MONTHLY",label:"Monthly"}]}/>
    </div></GlassCard>
    {error&&<div role="alert" className="rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-xs text-destructive">{error}</div>}
    {loading?<GlassCard className="flex items-center justify-center gap-2 py-14 text-xs text-muted-foreground"><LoaderCircle size={18} className="animate-spin"/>Loading kitchen analytics...</GlassCard>:revenue&&orders?<>
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {label:"Gross paid revenue",value:money(revenue.grossPaidRevenue),note:"Paid and partially refunded orders",icon:IndianRupee},
          {label:"Paid orders",value:revenue.totalPaidOrders,note:"Successful payments",icon:ShoppingBag},
          {label:"Average order value",value:money(revenue.averageOrderValue),note:"Revenue per paid order",icon:TrendingUp},
          {label:"Total orders",value:totalStatus,note:"All statuses in selected period",icon:Activity},
        ].map(({label,value,note,icon:Icon})=><GlassCard key={label} padding="md"><div className="flex items-center justify-between"><p className="text-xs font-semibold text-muted-foreground">{label}</p><span className="rounded-xl bg-primary/10 p-2.5 text-primary"><Icon size={17}/></span></div><p className="mt-3 text-2xl font-extrabold text-foreground">{value}</p><p className="mt-1 text-[10px] text-muted-foreground">{note}</p></GlassCard>)}
      </section>
      {!earningsOnly&&<section className="grid gap-4 xl:grid-cols-[1.35fr_1fr]">
        <GlassCard padding="md"><div className="mb-4"><h2 className="text-sm font-extrabold text-foreground">Revenue trend</h2><p className="mt-1 text-[11px] text-muted-foreground">{groupBy.toLowerCase()} revenue for selected period</p></div>
          {revenue.periods.length===0?<p className="py-10 text-center text-xs text-muted-foreground">No paid revenue in this period.</p>:<div className="space-y-3">{revenue.periods.map((period)=> <div key={period.period} className="grid grid-cols-[90px_1fr_auto] items-center gap-3"><span className="truncate text-[10px] font-semibold text-muted-foreground">{period.period}</span><div className="h-3 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{width:`${Math.max(2,(Number(period.revenue)/maxRevenue)*100)}%`}}/></div><span className="text-[10px] font-bold tabular-nums text-foreground">{money(period.revenue)}</span></div>)}</div>}
        </GlassCard>
        <GlassCard padding="md"><h2 className="text-sm font-extrabold text-foreground">Order status breakdown</h2><p className="mt-1 text-[11px] text-muted-foreground">Orders in the selected date range</p><div className="mt-4 grid grid-cols-2 gap-2">{[
          ["Placed",orders.placedOrders],["Accepted",orders.acceptedOrders],["Preparing",orders.preparingOrders],["Ready",orders.readyForPickupOrders],["Out for delivery",orders.outForDeliveryOrders],["Delivered",orders.deliveredOrders],["Cancelled",orders.cancelledOrders],["Rejected",orders.rejectedOrders],
        ].map(([label,value])=><div key={String(label)} className="rounded-xl border border-border bg-background/55 p-3"><p className="text-[10px] text-muted-foreground">{label}</p><p className="mt-1 text-lg font-extrabold text-foreground">{value}</p></div>)}</div></GlassCard>
      </section>}
      <section className="grid gap-4 xl:grid-cols-2">
        {!earningsOnly&&<GlassCard padding="md"><div className="mb-3"><h2 className="text-sm font-extrabold text-foreground">Best-selling dishes</h2><p className="mt-1 text-[11px] text-muted-foreground">Top dishes by quantity sold</p></div>{bestFoods.length===0?<p className="py-8 text-center text-xs text-muted-foreground">No item sales found.</p>:<div className="space-y-3">{bestFoods.map((food,index)=><div key={food.foodName} className="flex items-center justify-between gap-3 border-b border-border pb-3 last:border-0"><div className="flex min-w-0 items-center gap-3"><span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-[10px] font-extrabold text-primary">{index+1}</span><div className="min-w-0"><p className="truncate text-xs font-bold text-foreground">{food.foodName}</p><p className="text-[10px] text-muted-foreground">{food.quantitySold} sold</p></div></div><span className="text-xs font-extrabold text-foreground">{money(food.totalRevenue)}</span></div>)}</div>}</GlassCard>}
        <GlassCard padding="md"><div className="mb-3"><h2 className="text-sm font-extrabold text-foreground">Payment methods</h2><p className="mt-1 text-[11px] text-muted-foreground">Paid orders by payment method</p></div>{payments.length===0?<p className="py-8 text-center text-xs text-muted-foreground">No payment records found.</p>:<div className="space-y-3">{payments.map((payment)=><div key={payment.paymentMethod} className="flex items-center justify-between gap-3 border-b border-border pb-3 last:border-0"><div><p className="text-xs font-bold text-foreground">{payment.paymentMethod.replaceAll("_"," ")}</p><p className="mt-1 text-[10px] text-muted-foreground">{payment.totalOrders} orders</p></div><p className="text-xs font-extrabold text-foreground">{money(payment.totalAmount)}</p></div>)}</div>}
          <button type="button" onClick={()=>exportCsv([["Payment method","Orders","Amount"],...payments.map(p=>[p.paymentMethod,String(p.totalOrders),String(p.totalAmount)])],"kitchen-payment-report.csv")} className="mt-4 inline-flex items-center gap-2 rounded-xl border border-border px-3 py-2 text-xs font-bold text-foreground"><Download size={13}/>Export payment CSV</button>
        </GlassCard>
      </section>
    </>:<GlassCard className="py-12 text-center"><CalendarDays size={24} className="mx-auto text-muted-foreground"/><p className="mt-3 text-sm font-bold text-foreground">No report data available</p></GlassCard>}
  </div>;
}
