"use client";

import { useMemo, useState } from "react";
import { Download, Filter, Search, SlidersHorizontal, ArrowUpRight, ChevronDown, FileText, RefreshCw } from "lucide-react";
import { GlassCard } from "@/components/common/glass-card";
import { SectionHeading } from "@/components/common/section-heading";
import { sectionConfigs, type AdminRecord, type AdminSection } from "@/components/admin/admin-data";

function StatusBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase();
  const style = normalized.includes("active") || normalized === "delivered" || normalized === "captured" || normalized === "ready" || normalized === "resolved" || normalized === "enabled"
    ? "bg-[#e8f3e7] text-[#3f7046] dark:bg-[#29442e] dark:text-[#bce1c0]"
    : normalized.includes("pending") || normalized === "preparing" || normalized === "open" || normalized === "placed" || normalized === "in progress"
      ? "bg-[#fff0d8] text-[#99600d] dark:bg-[#4c371d] dark:text-[#f6d18d]"
      : normalized.includes("cancel") || normalized === "failed" || normalized === "blocked" || normalized === "paused" || normalized === "refunded"
        ? "bg-[#fde8e5] text-[#b34134] dark:bg-[#4b2925] dark:text-[#ffb8ad]"
        : "bg-[#e7efff] text-[#4265a6] dark:bg-[#273653] dark:text-[#b9ccf5]";
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-bold ${style}`}>{status}</span>;
}

function exportCsv(records: AdminRecord[], title: string) {
  const rows = [["ID", "Name", "Details", "Status", "Amount", "Date"], ...records.map((record) => [record.id, record.primary, record.secondary, record.status, record.amount ?? "", record.date])];
  const csv = rows.map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `fos-${title.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-")}.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function AdminWorkspace({ section }: { section: string }) {
  const config = sectionConfigs[section as AdminSection];
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState(config.filters[0]);
  const [notice, setNotice] = useState("");

  const filteredRecords = useMemo(() => config.records.filter((record) => {
    const searchText = `${record.id} ${record.primary} ${record.secondary} ${record.status}`.toLowerCase();
    const matchesSearch = searchText.includes(search.toLowerCase());
    const matchesFilter = section === "reports"
      ? true
      : section === "settings"
        ? filter === config.filters[0] || record.date.toLowerCase() === filter.toLowerCase()
        : filter === config.filters[0] || record.status.toLowerCase() === filter.toLowerCase();
    return matchesSearch && matchesFilter;
  }), [config, filter, search]);

  return (
    <div className="space-y-7">
      <SectionHeading eyebrow="Platform management" title={config.title} description={config.description}
        action={<button onClick={() => exportCsv(filteredRecords, config.title)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#f05a43] px-4 py-3 text-xs font-bold text-white shadow-lg shadow-[#f05a43]/20 transition hover:bg-[#dc4b36]"><Download size={15}/> Export CSV</button>} />
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#f0d9cc] bg-[#fff5ee]/80 px-4 py-3 text-[11px] font-semibold text-[#855a4c] dark:border-[#684236] dark:bg-[#35231e]/80 dark:text-[#e6b6a6]"><span className="size-2 rounded-full bg-[#d99b42]" /> Preview workspace — showing sample records until the verified admin API is connected.</div>
      <section className="grid gap-4 sm:grid-cols-3">
        <GlassCard padding="md"><p className="text-xs font-semibold text-muted-foreground">Records in preview</p><p className="mt-2 text-2xl font-extrabold text-foreground">{config.records.length.toString().padStart(2, "0")}</p><p className="mt-1 text-[10px] text-muted-foreground">Sample entries</p></GlassCard>
        <GlassCard padding="md"><p className="text-xs font-semibold text-muted-foreground">Matching results</p><p className="mt-2 text-2xl font-extrabold text-foreground">{filteredRecords.length.toString().padStart(2, "0")}</p><p className="mt-1 text-[10px] text-muted-foreground">Based on current filters</p></GlassCard>
        <GlassCard padding="md"><p className="text-xs font-semibold text-muted-foreground">Current view</p><p className="mt-2 text-lg font-extrabold text-foreground">{filter}</p><p className="mt-1 text-[10px] text-muted-foreground">Status filter</p></GlassCard>
      </section>
      <GlassCard padding="none">
        <div className="flex flex-col gap-4 border-b border-border p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center"><div><h2 className="text-base font-extrabold text-foreground">{config.title} directory</h2><p className="mt-1 text-xs text-muted-foreground">Search, filter and export the currently visible records.</p></div><button onClick={() => { setSearch(""); setFilter(config.filters[0]); setNotice(""); }} className="inline-flex items-center gap-2 self-start rounded-lg border border-border px-3 py-2 text-[11px] font-bold text-muted-foreground hover:bg-muted"><RefreshCw size={13}/> Reset filters</button></div>
          <div className="flex flex-col gap-3 md:flex-row">
            <label className="relative min-w-0 flex-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"/><input value={search} onChange={(event)=>setSearch(event.target.value)} placeholder={config.searchPlaceholder} className="h-11 w-full rounded-xl border border-border bg-white/70 pl-10 pr-4 text-xs font-medium text-foreground outline-none transition placeholder:text-muted-foreground focus:border-[#e87963] focus:ring-2 focus:ring-[#f05a43]/10 dark:bg-black/10"/></label>
            <label className="relative flex items-center gap-2 rounded-xl border border-border bg-white/70 px-3 dark:bg-black/10"><Filter size={15} className="text-muted-foreground"/><select value={filter} onChange={(event)=>setFilter(event.target.value)} className="h-11 min-w-[150px] appearance-none bg-transparent pr-6 text-xs font-semibold text-foreground outline-none">{config.filters.map((item)=><option key={item} value={item}>{item}</option>)}</select><ChevronDown size={13} className="pointer-events-none absolute right-3 text-muted-foreground"/></label>
          </div>
          {notice && <p role="status" className="text-xs font-semibold text-[#47714c] dark:text-[#bce1c0]">{notice}</p>}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead><tr className="bg-black/[0.025] text-[10px] font-bold uppercase tracking-wider text-muted-foreground dark:bg-white/[0.03]">{["Reference", "Details", "Status", "Value", "Updated", "Action"].map((column)=><th key={column} className="px-5 py-4 first:pl-6">{column}</th>)}</tr></thead>
            <tbody>
              {filteredRecords.map((record)=> <tr key={record.id} className="border-t border-border text-xs transition hover:bg-white/30 dark:hover:bg-white/[0.025]">
                <td className="px-5 py-4 pl-6"><span className="font-extrabold text-foreground">{record.id}</span><span className="mt-1 block text-[10px] text-muted-foreground">{record.primary}</span></td>
                <td className="px-5 py-4"><span className="font-semibold text-foreground">{record.secondary}</span></td>
                <td className="px-5 py-4"><StatusBadge status={record.status}/></td>
                <td className="px-5 py-4 font-semibold text-foreground">{record.amount ?? "—"}</td>
                <td className="px-5 py-4 text-muted-foreground">{record.date}</td>
                <td className="px-5 py-4"><button onClick={()=>setNotice(`Record ${record.id} selected. Record detail and mutation actions will be enabled with the admin API integration.`)} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 font-bold text-[#b84b38] hover:bg-[#fce8e1] dark:text-[#ff9b87] dark:hover:bg-[#4b2b25]">Details <ArrowUpRight size={13}/></button></td>
              </tr>)}
              {filteredRecords.length===0 && <tr><td colSpan={6} className="px-6 py-14 text-center"><div className="mx-auto flex size-11 items-center justify-center rounded-2xl bg-muted text-muted-foreground"><Search size={18}/></div><p className="mt-3 text-sm font-bold text-foreground">No matching records</p><p className="mt-1 text-xs text-muted-foreground">Try changing your search or status filter.</p></td></tr>}
            </tbody>
          </table>
        </div>
        <div className="flex flex-col justify-between gap-2 border-t border-border px-5 py-4 text-[10px] font-medium text-muted-foreground sm:flex-row sm:items-center sm:px-6"><span>Showing {filteredRecords.length} of {config.records.length} preview records</span><span className="inline-flex items-center gap-1"><FileText size={12}/> Export contains filtered rows</span></div>
      </GlassCard>
      {section === "settings" && <GlassCard padding="lg"><div className="flex items-center gap-2"><SlidersHorizontal size={17} className="text-primary"/><h3 className="text-sm font-extrabold text-foreground">Configuration notes</h3></div><p className="mt-2 text-xs leading-6 text-muted-foreground">These values are read-only examples. Saving platform-wide settings will be connected after the backend settings endpoints and permission rules are confirmed.</p></GlassCard>}
      {section === "reports" && <GlassCard padding="lg"><h3 className="text-sm font-extrabold text-foreground">Report exports</h3><p className="mt-2 text-xs leading-6 text-muted-foreground">CSV export is available for the sample rows in this preview. Server-generated reports and date-range analytics will use the reporting API when connected.</p></GlassCard>}
    </div>
  );
}
