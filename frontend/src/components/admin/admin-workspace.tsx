"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, RefreshCw, Search, X, LoaderCircle, Eye } from "lucide-react";
import { GlassCard } from "@/components/common/glass-card";
import { SectionHeading } from "@/components/common/section-heading";
import { AdminKitchenManagement } from "@/components/admin/admin-kitchen-management";
import { AdminReports } from "@/components/admin/admin-reports";
import { AdminSecurityEvents } from "@/components/admin/admin-security-events";
import { AdminSupportInbox } from "@/components/admin/admin-support-inbox";
import { AdminRefundManagement } from "@/components/admin/admin-refund-management";
import { AdminAuditLogs } from "@/components/admin/admin-audit-logs";
import { AdminPlatformSettings } from "@/components/admin/admin-platform-settings";
import { SearchInput, SelectInput } from "@/components/form";
import { getApi, patchApi } from "@/services/api";

type Row = Record<string, unknown>;
type PageResult<T> = { content: T[]; totalElements: number; totalPages: number; number: number; size: number; };
type Config = { title: string; description: string; endpoint: string; detail?: string; search?: string; filters?: { label: string; param: string; values: string[] }[]; statusAction?: { endpoint: string; statusKey: string }; };

const configs: Record<string, Config> = {
  orders: { title: "Orders", description: "Platform-wide order monitoring and order details.", endpoint: "/admin/orders", detail: "/admin/orders", search: "search", filters: [{ label: "Order status", param: "orderStatus", values: ["PLACED","ACCEPTED","REJECTED","PREPARING","READY_FOR_PICKUP","OUT_FOR_DELIVERY","DELIVERED","CANCELLED"] }, { label: "Payment status", param: "paymentStatus", values: ["PENDING","PAID","FAILED","REFUNDED","PARTIALLY_REFUNDED"] }] },
  customers: { title: "Customers", description: "Customer accounts and account activity.", endpoint: "/admin/customers", detail: "/admin/customers", search: "search", statusAction: { endpoint: "/admin/customers", statusKey: "status" }, filters: [{ label: "Account status", param: "status", values: ["ACTIVE","PENDING","LOCKED","DISABLED"] }] },
  delivery: { title: "Delivery partners", description: "Delivery-person accounts and account activity.", endpoint: "/admin/delivery-persons", detail: "/admin/delivery-persons", search: "search", statusAction: { endpoint: "/admin/delivery-persons", statusKey: "status" }, filters: [{ label: "Account status", param: "status", values: ["ACTIVE","PENDING","LOCKED","DISABLED"] }] },
  payments: { title: "Payments", description: "Payment records, methods and processing status.", endpoint: "/admin/payments", detail: "/admin/payments", search: "search", filters: [{ label: "Payment status", param: "paymentStatus", values: ["PENDING","PAID","FAILED","REFUNDED","PARTIALLY_REFUNDED"] }] },
  users: { title: "User management", description: "Search platform accounts, review roles and manage account access.", endpoint: "/admin/users", detail: "/admin/users", search: "search", filters: [{ label: "Role", param: "role", values: ["SUPER_ADMIN","KITCHEN_OWNER","KITCHEN_MANAGER","KITCHEN_STAFF","DELIVERY_PERSON","CUSTOMER"] }, { label: "Account status", param: "status", values: ["ACTIVE","PENDING","LOCKED","DISABLED"] }], statusAction: { endpoint: "/admin/users", statusKey: "status" } },
  refunds: { title: "Refund management", description: "Review refund records and provider processing outcomes. Refund execution is not exposed by the current backend.", endpoint: "/admin/refunds", detail: "/admin/refunds", search: "search", filters: [{ label: "Refund status", param: "refundStatus", values: ["PENDING","PROCESSED","FAILED"] }] },
  "security-events": { title: "Security events", description: "Monitor authentication and platform security events.", endpoint: "/admin/security-events" },
  reports: { title: "Reports & analytics", description: "Platform analytics.", endpoint: "" },
  support: { title: "Support inbox", description: "Support ticket workflow is not yet available in the backend.", endpoint: "" },
  settings: { title: "Audit logs", description: "Review platform administration activity.", endpoint: "/admin/audit-logs", search: "search" },
};

function printable(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}
function dateText(value: unknown): string {
  if (!value) return "—";
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? printable(value) : date.toLocaleString("en-IN");
}
function money(value: unknown): string {
  if (value === null || value === undefined) return "—";
  const amount = Number(value);
  return Number.isFinite(amount) ? new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(amount) : printable(value);
}
function exportCsv(rows: Row[], title: string) {
  if (!rows.length) return;
  const keys = Array.from(new Set(rows.flatMap((row) => Object.keys(row))));
  const csv = [keys, ...rows.map((row) => keys.map((key) => printable(row[key])))].map((line) => line.map((value) => '"' + String(value).replaceAll('"', '""') + '"').join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url; link.download = "fos-" + title.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-") + ".csv"; link.click();
  URL.revokeObjectURL(url);
}

export function AdminWorkspace({ section }: { section: string }) {
  const config = configs[section];
  const [rows, setRows] = useState<Row[]>([]);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [detail, setDetail] = useState<Row | null>(null);
  const [actionBusy, setActionBusy] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const query = useMemo(() => {
    const params: Record<string, string | number> = { page, size: 20 };
    if (search.trim() && config?.search) params[config.search] = search.trim();
    for (const filter of config?.filters ?? []) if (filters[filter.param]) params[filter.param] = filters[filter.param];
    return params;
  }, [page, search, filters, config]);

  async function load() {
    if (!config?.endpoint) { setRows([]); setTotal(0); setLoading(false); return; }
    setLoading(true); setError("");
    try {
      if (section === "reports") {
        const end = new Date(); const start = new Date(); start.setDate(end.getDate() - 29);
        const data = await getApi<Row>(config.endpoint, { params: { startDate: start.toISOString().slice(0,10), endDate: end.toISOString().slice(0,10), groupBy: "DAILY" } });
        const list = Array.isArray(data) ? data as unknown as Row[] : [data];
        setRows(list); setTotal(list.length);
      } else {
        const data = await getApi<PageResult<Row>>(config.endpoint, { params: query });
        setRows(data.content ?? []); setTotal(data.totalElements ?? data.content?.length ?? 0);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load records. Check your admin access and backend.");
      setRows([]); setTotal(0);
    } finally { setLoading(false); }
  }

  useEffect(() => { void load(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section, query]);

  async function updateAccountStatus(row: Row) {
    if (!config?.statusAction || typeof row.id !== "number") return;
    const current = String(row[config.statusAction.statusKey] ?? "");
    const next = current === "ACTIVE" ? "DISABLED" : "ACTIVE";
    if (current !== "ACTIVE" && current !== "DISABLED") return;
    setActionBusy(row.id);
    try {
      await patchApi(config.statusAction.endpoint + "/" + row.id + "/status", { status: next });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update account status.");
    } finally { setActionBusy(null); }
  }

  async function openDetail(row: Row) {
    const id = row.id;
    if (!config?.detail || id === undefined) { setDetail(row); return; }
    try { setDetail(await getApi<Row>(config.detail + "/" + String(id))); }
    catch { setDetail(row); }
  }

  if (section === "kitchens") return <AdminKitchenManagement />;
  if (section === "reports") return <AdminReports />;
  if (section === "security-events") return <AdminSecurityEvents />;
  if (section === "support") return <AdminSupportInbox />;
  if (section === "refunds") return <AdminRefundManagement />;
  if (section === "settings") return <AdminAuditLogs />;
  if (section === "platform-settings") return <AdminPlatformSettings />;
  if (!config) return <GlassCard padding="lg"><p className="text-sm font-bold">Unknown admin section</p></GlassCard>;

  const columns = rows.length ? Object.keys(rows[0]).filter((key) => !["id"].includes(key)).slice(0, 7) : [];
  const primaryKey = ["orderNumber","fullName","kitchenName","customerName","providerPaymentId","action","eventType"].find((key) => rows.some((row) => row[key] !== undefined));

  return <div className="space-y-6">
    <SectionHeading eyebrow="Platform management" title={config.title} description={config.description}
      action={<button onClick={() => exportCsv(rows, config.title)} disabled={!rows.length} className="inline-flex items-center gap-2 rounded-xl bg-[#f05a43] px-4 py-3 text-xs font-bold text-white disabled:opacity-40"><Download size={15}/> Export CSV</button>} />
    {error && <div role="alert" className="rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-xs text-destructive">{error}</div>}
    {!config.endpoint && <GlassCard padding="lg"><p className="text-sm font-bold">Backend workflow not available yet</p><p className="mt-2 text-xs leading-6 text-muted-foreground">This section is intentionally not populated with fake records. A support-ticket backend module must be added before this inbox can be enabled.</p></GlassCard>}
    {config.endpoint && <>
      <div className="grid gap-3 sm:grid-cols-3">
        <GlassCard padding="md"><p className="text-xs text-muted-foreground">Total records</p><p className="mt-2 text-2xl font-extrabold text-foreground">{total.toLocaleString("en-IN")}</p></GlassCard>
        <GlassCard padding="md"><p className="text-xs text-muted-foreground">Loaded on this page</p><p className="mt-2 text-2xl font-extrabold text-foreground">{rows.length}</p></GlassCard>
        <GlassCard padding="md"><p className="text-xs text-muted-foreground">Page</p><p className="mt-2 text-2xl font-extrabold text-foreground">{page + 1}</p></GlassCard>
      </div>
      <GlassCard padding="none">
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row">
          {config.search && <div className="min-w-0 flex-1"><SearchInput aria-label="Search records" value={search} onChange={(event) => { setSearch(event.target.value); setPage(0); }} placeholder="Search records..." className="h-11"/></div>}
          {(config.filters ?? []).map((filter) => <div key={filter.param} className="min-w-[180px]"><SelectInput aria-label={filter.label} value={filters[filter.param] ?? ""} onChange={(event) => { setFilters((old) => ({ ...old, [filter.param]: event.target.value })); setPage(0); }} options={[{value:"",label:"All " + filter.label.toLowerCase()}, ...filter.values.map((value) => ({value,label:value.replaceAll("_"," ") }))]} className="h-11"/></div>)}
          <button onClick={() => void load()} disabled={loading} className="inline-flex items-center justify-center gap-2 rounded-xl border border-border px-3 py-2 text-xs font-bold"><RefreshCw size={14} className={loading ? "animate-spin" : ""}/>Refresh</button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead><tr className="bg-muted/40 text-[10px] uppercase tracking-wider text-muted-foreground"><th className="px-5 py-4">Reference</th>{columns.map((key) => <th key={key} className="px-4 py-4">{key.replace(/([A-Z])/g," $1")}</th>)}<th className="px-5 py-4">Actions</th></tr></thead>
            <tbody>
              {loading ? <tr><td colSpan={columns.length + 2} className="py-14 text-center text-muted-foreground"><LoaderCircle className="mx-auto mb-2 animate-spin" size={20}/>Loading live records...</td></tr>
              : rows.map((row, index) => <tr key={String(row.id ?? index)} className="border-t border-border hover:bg-muted/20">
                <td className="px-5 py-4 font-bold text-foreground">{printable(primaryKey ? row[primaryKey] : row.id)}</td>
                {columns.map((key) => <td key={key} className="max-w-[220px] truncate px-4 py-4 text-muted-foreground">{/amount|total|subtotal|fee|revenue/i.test(key) ? money(row[key]) : /createdAt|updatedAt|paidAt|processedAt/i.test(key) ? dateText(row[key]) : printable(row[key])}</td>)}
                <td className="px-5 py-4"><div className="flex items-center gap-2"><button onClick={() => void openDetail(row)} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 font-bold text-primary hover:bg-primary/10"><Eye size={13}/>View</button>{config.statusAction && (row.status === "ACTIVE" || row.status === "DISABLED") && <button disabled={actionBusy === row.id} onClick={() => void updateAccountStatus(row)} className="rounded-lg border border-border px-2 py-1.5 font-bold disabled:opacity-50">{actionBusy === row.id ? "Saving…" : row.status === "ACTIVE" ? "Disable" : "Activate"}</button>}</div></td>
              </tr>)}
              {!loading && rows.length === 0 && <tr><td colSpan={columns.length + 2} className="px-5 py-14 text-center"><Search className="mx-auto mb-2 text-muted-foreground" size={20}/><p className="font-bold text-foreground">No records found</p><p className="mt-1 text-muted-foreground">Try another search or filter.</p></td></tr>}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-border px-5 py-3 text-xs text-muted-foreground"><span>{total.toLocaleString("en-IN")} total records</span><div className="flex gap-2"><button disabled={page===0 || loading} onClick={() => setPage((p)=>Math.max(0,p-1))} className="rounded-lg border border-border px-3 py-2 disabled:opacity-40">Previous</button><button disabled={rows.length<20 || loading} onClick={() => setPage((p)=>p+1)} className="rounded-lg border border-border px-3 py-2 disabled:opacity-40">Next</button></div></div>
      </GlassCard>
    </>}
    {detail && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm" onMouseDown={(event)=>{if(event.target===event.currentTarget)setDetail(null);}}><div role="dialog" aria-modal="true" className="glass-overlay max-h-[85dvh] w-full max-w-2xl overflow-auto rounded-2xl p-5 text-foreground"><div className="mb-4 flex items-center justify-between"><h3 className="text-base font-extrabold">Record details</h3><button onClick={()=>setDetail(null)} aria-label="Close details" className="rounded-lg p-2 hover:bg-muted"><X size={17}/></button></div><dl className="grid gap-3 sm:grid-cols-2">{Object.entries(detail).map(([key,value])=><div key={key} className="min-w-0 rounded-xl border border-border p-3"><dt className="text-[10px] font-bold uppercase text-muted-foreground">{key.replace(/([A-Z])/g," $1")}</dt><dd className="mt-1 break-words text-xs font-semibold">{dateText(/At$/.test(key) ? value : null) === "—" ? printable(value) : dateText(value)}</dd></div>)}</dl></div></div>}
  </div>;
}
