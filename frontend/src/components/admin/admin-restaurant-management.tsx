"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Building2, Check, Globe, LoaderCircle, MoreHorizontal, Plus,
  RefreshCw, Search, Smartphone, Store, X, Pencil, Trash2,
} from "lucide-react";
import { GlassCard } from "@/components/common/glass-card";
import { SectionHeading } from "@/components/common/section-heading";
import { deleteApi, getApi, postApi, putApi } from "@/services/api";
import { useToast } from "@/providers/toast-provider";

type Tenant = {
  tenantId: string;
  slug: string;
  displayName: string;
  appName: string;
  primaryDomain?: string | null;
  logoUrl?: string | null;
  active: boolean;
};
type TenantPayload = {
  slug: string;
  displayName: string;
  appName: string;
  primaryDomain: string | null;
  logoUrl: string | null;
};
type OwnerResponse = {
  userId: number;
  tenantId: string;
  fullName: string;
  email: string | null;
  phone: string | null;
};
type FormState = {
  displayName: string;
  slug: string;
  appName: string;
  primaryDomain: string;
  logoUrl: string;
  ownerName: string;
  ownerEmail: string;
  ownerPhone: string;
  ownerPassword: string;
  kitchenEmail: string;
  kitchenPhone: string;
  addressLine1: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  maxDeliveryDistanceKm: string;
  deliveryFeePerKm: string;
  minimumOrderAmount: string;
};

const emptyForm: FormState = {
  displayName: "", slug: "", appName: "", primaryDomain: "", logoUrl: "",
  ownerName: "", ownerEmail: "", ownerPhone: "", ownerPassword: "",
  kitchenEmail: "", kitchenPhone: "", addressLine1: "", city: "",
  state: "", postalCode: "", country: "India",
  maxDeliveryDistanceKm: "5", deliveryFeePerKm: "10", minimumOrderAmount: "100",
};

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 64);
}
function localRestaurantUrl(slug: string) {
  return `http://${slug}.localhost:3000`;
}
function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

export function AdminRestaurantManagement() {
  const { toast } = useToast();
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL");
  const [panelOpen, setPanelOpen] = useState(false);
  const [editing, setEditing] = useState<Tenant | null>(null);
  const [menuTenantId, setMenuTenantId] = useState<string | null>(null);

  const loadTenants = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getApi<Tenant[]>("/platform/tenants");
      setTenants(Array.isArray(data) ? data : []);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadTenants();
  }, [loadTenants]);

  const filteredTenants = useMemo(() => tenants.filter((tenant) => {
    const term = search.trim().toLowerCase();
    const matchesSearch = !term || [tenant.displayName, tenant.slug, tenant.appName, tenant.primaryDomain ?? ""]
      .some((value) => value.toLowerCase().includes(term));
    const matchesStatus = statusFilter === "ALL"
      || (statusFilter === "ACTIVE" ? tenant.active : !tenant.active);
    return matchesSearch && matchesStatus;
  }), [tenants, search, statusFilter]);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setError("");
    setPanelOpen(true);
  }

  function openEdit(tenant: Tenant) {
    setEditing(tenant);
    setForm({
      ...emptyForm,
      displayName: tenant.displayName,
      slug: tenant.slug,
      appName: tenant.appName || tenant.displayName,
      primaryDomain: tenant.primaryDomain || "",
      logoUrl: tenant.logoUrl || "",
    });
    setError("");
    setMenuTenantId(null);
    setPanelOpen(true);
  }

  function updateField<K extends keyof FormState>(field: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function saveTenant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload: TenantPayload = {
        slug: slugify(form.slug || form.displayName),
        displayName: form.displayName.trim(),
        appName: form.appName.trim() || form.displayName.trim(),
        primaryDomain: form.primaryDomain.trim() || null,
        logoUrl: form.logoUrl.trim() || null,
      };

      if (editing) {
        await putApi<Tenant, TenantPayload>(`/platform/tenants/${encodeURIComponent(editing.tenantId)}`, payload);
        toast("success", "Restaurant updated", `${payload.displayName} has been updated.`);
      } else {
        if (!form.ownerEmail.trim() && !form.ownerPhone.trim()) {
          throw new Error("Enter an owner email address or phone number.");
        }
        if (!form.ownerPassword || form.ownerPassword.length < 8) {
          throw new Error("Enter an owner password with at least 8 characters.");
        }
        const tenant = await postApi<Tenant, TenantPayload>("/platform/tenants", payload);
        try {
          const owner = await postApi<OwnerResponse, {
            fullName: string; email: string | null; phone: string | null; password: string;
          }>(`/platform/tenants/${encodeURIComponent(tenant.tenantId)}/owner`, {
            fullName: form.ownerName.trim(),
            email: form.ownerEmail.trim() || null,
            phone: form.ownerPhone.trim() || null,
            password: form.ownerPassword,
          });
          await postApi(`/platform/tenants/${encodeURIComponent(tenant.tenantId)}/kitchen`, {
            kitchenName: tenant.displayName,
            ownerName: owner.fullName,
            ownerUserId: owner.userId,
            email: form.kitchenEmail.trim(),
            phone: form.kitchenPhone.trim(),
            addressLine1: form.addressLine1.trim(),
            city: form.city.trim(),
            state: form.state.trim(),
            postalCode: form.postalCode.trim(),
            country: form.country.trim(),
            deliveryEnabled: true,
            maxDeliveryDistanceKm: Number(form.maxDeliveryDistanceKm),
            deliveryFeePerKm: Number(form.deliveryFeePerKm),
            minimumOrderAmount: Number(form.minimumOrderAmount),
            freeDeliveryEnabled: false,
          });
        } catch (provisionError) {
          toast("error", "Restaurant created but setup is incomplete", errorMessage(provisionError));
          await loadTenants();
          setPanelOpen(false);
          return;
        }
        toast("success", "Restaurant created", `${payload.displayName}, its owner and kitchen have been created.`);
      }
      setPanelOpen(false);
      await loadTenants();
    } catch (requestError) {
      setError(errorMessage(requestError));
      toast("error", editing ? "Could not update restaurant" : "Could not create restaurant", errorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  async function deactivateTenant(tenant: Tenant) {
    setMenuTenantId(null);
    if (!window.confirm(`Deactivate "${tenant.displayName}"? Its existing orders and records will be preserved, but its tenant website and app access will stop resolving.`)) return;
    try {
      await deleteApi<Tenant>(`/platform/tenants/${encodeURIComponent(tenant.tenantId)}`);
      toast("success", "Restaurant deactivated", `${tenant.displayName} is now inactive. Its data has been preserved.`);
      await loadTenants();
    } catch (requestError) {
      toast("error", "Could not deactivate restaurant", errorMessage(requestError));
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeading
        eyebrow="SaaS platform"
        title="Restaurants"
        description="Manage restaurant tenants, their website identity and mobile app branding."
        action={<button type="button" onClick={openCreate} className="inline-flex items-center gap-2 rounded-xl bg-[#f05a43] px-4 py-3 text-xs font-extrabold text-white shadow-lg shadow-[#f05a43]/20 hover:bg-[#dc4b36]"><Plus size={16}/>Add restaurant</button>}
      />

      {error && !panelOpen && <div role="alert" className="rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-xs text-destructive">{error}</div>}

      <GlassCard padding="lg">
        <div className="flex flex-col gap-3 border-b border-border pb-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-sm font-extrabold text-foreground">Restaurant directory</h2>
            <p className="mt-1 text-xs text-muted-foreground">{filteredTenants.length} of {tenants.length} restaurants</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"/>
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search restaurants..." className="w-full rounded-xl border border-border bg-background py-2.5 pl-9 pr-3 text-xs text-foreground outline-none focus:border-primary sm:w-60"/>
            </label>
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)} aria-label="Filter restaurant status" className="rounded-xl border border-border bg-background px-3 py-2.5 text-xs font-semibold text-foreground outline-none focus:border-primary">
              <option value="ALL">All statuses</option><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option>
            </select>
            <button type="button" onClick={() => void loadTenants()} disabled={loading} aria-label="Refresh restaurants" className="inline-flex items-center justify-center gap-2 rounded-xl border border-border px-3 py-2.5 text-xs font-bold text-foreground hover:bg-muted disabled:opacity-50"><RefreshCw size={14} className={loading ? "animate-spin" : ""}/>Refresh</button>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-14 text-xs text-muted-foreground"><LoaderCircle size={18} className="animate-spin"/>Loading restaurants...</div>
        ) : filteredTenants.length === 0 ? (
          <div className="py-14 text-center">
            <Store size={27} className="mx-auto text-muted-foreground"/>
            <p className="mt-3 text-sm font-bold text-foreground">{tenants.length ? "No matching restaurants" : "No restaurants registered yet"}</p>
            <p className="mt-1 text-xs text-muted-foreground">Add a restaurant to provision its tenant, owner account and kitchen.</p>
            {!tenants.length && <button type="button" onClick={openCreate} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground"><Plus size={14}/>Add restaurant</button>}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead><tr className="border-b border-border text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                <th className="px-3 py-3">Restaurant</th><th className="px-3 py-3">Tenant / URL</th><th className="px-3 py-3">Mobile app</th><th className="px-3 py-3">Status</th><th className="px-3 py-3 text-right">Actions</th>
              </tr></thead>
              <tbody>
                {filteredTenants.map((tenant) => {
                  const url = tenant.primaryDomain || localRestaurantUrl(tenant.slug);
                  const buildCommand = `cd mobile; .\\scripts\\build-tenant.ps1 -TenantId ${tenant.slug} -AppName "${tenant.appName}" -EasProjectId "<your-eas-project-id>" -ApiBaseUrl "https://<your-api-domain>/api"`;
                  return (
                    <tr key={tenant.tenantId} className="border-b border-border/70 last:border-0 hover:bg-muted/30">
                      <td className="px-3 py-4"><div className="flex items-center gap-3">{tenant.logoUrl ? <img src={tenant.logoUrl} alt="" className="size-9 rounded-xl border border-border object-cover"/> : <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary"><Store size={17}/></span>}<div><p className="text-xs font-extrabold text-foreground">{tenant.displayName}</p><p className="mt-1 text-[10px] text-muted-foreground">ID: {tenant.tenantId}</p></div></div></td>
                      <td className="px-3 py-4"><a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-primary hover:underline"><Globe size={13}/>{url}</a><p className="mt-1 text-[10px] text-muted-foreground">Slug: {tenant.slug}</p></td>
                      <td className="px-3 py-4"><span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground"><Smartphone size={13}/>{tenant.appName || tenant.displayName}</span><p className="mt-1 max-w-[220px] truncate text-[10px] text-muted-foreground" title={buildCommand}>Build command available</p></td>
                      <td className="px-3 py-4"><span className={tenant.active ? "rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300" : "rounded-full bg-muted px-2.5 py-1 text-[10px] font-bold text-muted-foreground"}>{tenant.active ? "Active" : "Inactive"}</span></td>
                      <td className="px-3 py-4 text-right"><div className="relative inline-block"><button type="button" aria-label={`Actions for ${tenant.displayName}`} aria-expanded={menuTenantId === tenant.tenantId} onClick={() => setMenuTenantId(menuTenantId === tenant.tenantId ? null : tenant.tenantId)} className="rounded-lg border border-border p-2 text-muted-foreground hover:bg-muted hover:text-foreground"><MoreHorizontal size={17}/></button>{menuTenantId === tenant.tenantId && <div className="absolute right-0 z-20 mt-1 w-40 rounded-xl border border-border bg-popover p-1 text-left shadow-xl"><button type="button" onClick={() => openEdit(tenant)} className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-xs font-semibold text-foreground hover:bg-muted"><Pencil size={14}/>Edit restaurant</button>{tenant.active && <button type="button" onClick={() => void deactivateTenant(tenant)} className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-xs font-semibold text-destructive hover:bg-destructive/10"><Trash2 size={14}/>Delete / deactivate</button>}</div>}</div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>

      {panelOpen && (
        <div className="fixed inset-0 z-[100] flex justify-end bg-black/45 backdrop-blur-[2px]" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setPanelOpen(false); }}>
          <aside role="dialog" aria-modal="true" aria-label={editing ? "Edit restaurant" : "Add restaurant"} className="flex h-full w-full max-w-2xl flex-col border-l border-border bg-background shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-5 py-4 sm:px-7">
              <div><p className="text-[10px] font-bold uppercase tracking-wider text-primary">Platform management</p><h2 className="mt-1 text-lg font-extrabold text-foreground">{editing ? "Edit restaurant" : "Add restaurant"}</h2><p className="mt-1 text-xs text-muted-foreground">{editing ? "Update restaurant branding and domain." : "Create the restaurant tenant, owner account and kitchen."}</p></div>
              <button type="button" onClick={() => setPanelOpen(false)} disabled={saving} aria-label="Close panel" className="rounded-xl border border-border p-2 text-muted-foreground hover:bg-muted"><X size={17}/></button>
            </div>
            <form onSubmit={(event) => void saveTenant(event)} className="flex min-h-0 flex-1 flex-col">
              <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-7">
                <section className="space-y-3"><h3 className="text-xs font-extrabold text-foreground">Restaurant identity</h3>
                  <label className="block space-y-1.5 text-xs font-semibold text-foreground">Restaurant name *<input required maxLength={150} value={form.displayName} onChange={(e) => { updateField("displayName", e.target.value); if (!editing && !form.slug) updateField("slug", slugify(e.target.value)); if (!form.appName) updateField("appName", e.target.value); }} className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"/></label>
                  <label className="block space-y-1.5 text-xs font-semibold text-foreground">Tenant slug *<input required minLength={2} maxLength={64} pattern="[a-z0-9][a-z0-9-]{1,63}" disabled={!!editing} value={form.slug} onChange={(e) => updateField("slug", slugify(e.target.value))} placeholder="restaurant-slug" className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary disabled:opacity-60"/>{editing && <span className="text-[10px] font-normal text-muted-foreground">Tenant slug is fixed because it is the restaurant identity and mobile mapping key.</span>}</label>
                  <label className="block space-y-1.5 text-xs font-semibold text-foreground">Mobile app display name *<input required maxLength={100} value={form.appName} onChange={(e) => updateField("appName", e.target.value)} className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"/></label>
                  <label className="block space-y-1.5 text-xs font-semibold text-foreground">Custom website domain<input maxLength={255} value={form.primaryDomain} onChange={(e) => updateField("primaryDomain", e.target.value)} placeholder="https://restaurant.example.com" className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"/></label>
                  <label className="block space-y-1.5 text-xs font-semibold text-foreground">Logo URL<input type="url" maxLength={500} value={form.logoUrl} onChange={(e) => updateField("logoUrl", e.target.value)} placeholder="https://..." className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"/></label>
                  <p className="rounded-xl bg-muted/60 p-3 text-[11px] text-muted-foreground">Website: <strong className="text-foreground">{localRestaurantUrl(slugify(form.slug || form.displayName || "restaurant"))}</strong></p>
                </section>
                {!editing && <>
                  <div className="border-t border-border"/>
                  <section className="space-y-3"><h3 className="text-xs font-extrabold text-foreground">Kitchen owner account</h3>
                    <label className="block space-y-1.5 text-xs font-semibold text-foreground">Owner full name *<input required maxLength={150} value={form.ownerName} onChange={(e) => updateField("ownerName", e.target.value)} className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"/></label>
                    <div className="grid gap-3 sm:grid-cols-2"><label className="space-y-1.5 text-xs font-semibold text-foreground">Owner email<input type="email" value={form.ownerEmail} onChange={(e) => updateField("ownerEmail", e.target.value)} className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"/></label><label className="space-y-1.5 text-xs font-semibold text-foreground">Owner phone<input type="tel" value={form.ownerPhone} onChange={(e) => updateField("ownerPhone", e.target.value)} className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"/></label></div>
                    <label className="block space-y-1.5 text-xs font-semibold text-foreground">Temporary password *<input required type="password" minLength={8} maxLength={72} autoComplete="new-password" value={form.ownerPassword} onChange={(e) => updateField("ownerPassword", e.target.value)} className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"/></label>
                    <p className="text-[10px] text-muted-foreground">Provide at least one owner contact method.</p>
                  </section>
                  <div className="border-t border-border"/>
                  <section className="space-y-3"><h3 className="text-xs font-extrabold text-foreground">Kitchen details</h3>
                    {([
                      ["kitchenEmail", "Kitchen email *", "email"], ["kitchenPhone", "Kitchen phone *", "tel"],
                      ["addressLine1", "Address *", "text"], ["city", "City *", "text"],
                      ["state", "State *", "text"], ["postalCode", "Postal code *", "text"],
                      ["country", "Country *", "text"], ["maxDeliveryDistanceKm", "Max delivery distance (km)", "number"],
                      ["deliveryFeePerKm", "Delivery fee per km (₹)", "number"], ["minimumOrderAmount", "Minimum order amount (₹)", "number"],
                    ] as const).map(([field, label, type]) => <label key={field} className="block space-y-1.5 text-xs font-semibold text-foreground">{label}<input required type={type} min={type === "number" ? "0" : undefined} step={type === "number" ? "0.01" : undefined} value={form[field]} onChange={(e) => updateField(field, e.target.value)} className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"/></label>)}
                  </section>
                </>}
                {error && <p role="alert" className="rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-xs text-destructive">{error}</p>}
              </div>
              <div className="flex items-center justify-end gap-2 border-t border-border px-5 py-4 sm:px-7">
                <button type="button" onClick={() => setPanelOpen(false)} disabled={saving} className="rounded-xl border border-border px-4 py-2.5 text-xs font-bold text-foreground hover:bg-muted">Cancel</button>
                <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-[#f05a43] px-5 py-2.5 text-xs font-extrabold text-white disabled:opacity-60">{saving ? <LoaderCircle size={15} className="animate-spin"/> : editing ? <Check size={15}/> : <Building2 size={15}/>}{saving ? "Saving..." : editing ? "Save changes" : "Create restaurant"}</button>
              </div>
            </form>
          </aside>
        </div>
      )}
    </div>
  );
}
