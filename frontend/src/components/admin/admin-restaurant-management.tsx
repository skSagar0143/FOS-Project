"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Building2, LoaderCircle, Plus, RefreshCw, Store, Globe, Smartphone } from "lucide-react";
import { GlassCard } from "@/components/common/glass-card";
import { SectionHeading } from "@/components/common/section-heading";
import { getApi, postApi } from "@/services/api";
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
type TenantCreatePayload = {
  slug: string; displayName: string; appName: string;
  primaryDomain: string | null; logoUrl: string | null;
};
type OwnerResponse = {
  userId: number; tenantId: string; fullName: string;
  email: string | null; phone: string | null; role: string; status: string;
};
type KitchenPayload = {
  kitchenName: string; ownerName: string; ownerUserId: number;
  email: string; phone: string; addressLine1: string;
  city: string; state: string; postalCode: string; country: string;
  deliveryEnabled: boolean; maxDeliveryDistanceKm: number;
  deliveryFeePerKm: number; minimumOrderAmount: number;
  freeDeliveryEnabled: boolean;
};

const initialForm = {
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

export function AdminRestaurantManagement() {
  const { toast } = useToast();
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [provisioningTenantId, setProvisioningTenantId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const loadTenants = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getApi<Tenant[]>("/platform/tenants");
      setTenants(Array.isArray(data) ? data : []);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not load restaurants.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadTenants();
  }, [loadTenants]);

  function updateField(field: keyof typeof initialForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function createRestaurant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.ownerEmail.trim() && !form.ownerPhone.trim()) {
      setError("Enter an owner email address or phone number.");
      return;
    }
    setSubmitting(true);
    setError("");
    let tenant: Tenant | null = null;
    let owner: OwnerResponse | null = null;
    try {
      tenant = await postApi<Tenant, TenantCreatePayload>("/platform/tenants", {
        slug: slugify(form.slug || form.displayName),
        displayName: form.displayName.trim(),
        appName: form.appName.trim() || form.displayName.trim(),
        primaryDomain: form.primaryDomain.trim() || null,
        logoUrl: form.logoUrl.trim() || null,
      });

      owner = await postApi<OwnerResponse, {
        fullName: string; email: string | null; phone: string | null; password: string;
      }>(`/platform/tenants/${encodeURIComponent(tenant.tenantId)}/owner`, {
        fullName: form.ownerName.trim(),
        email: form.ownerEmail.trim() || null,
        phone: form.ownerPhone.trim() || null,
        password: form.ownerPassword,
      });

      const kitchenPayload: KitchenPayload = {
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
      };
      await postApi(`/platform/tenants/${encodeURIComponent(tenant.tenantId)}/kitchen`, kitchenPayload);

      toast("success", "Restaurant is ready", `${tenant.displayName}, its kitchen and owner account have been created.`);
      setForm(initialForm);
      await loadTenants();
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Restaurant setup failed.";
      const stage = !tenant ? "Tenant creation failed" : !owner
        ? "The restaurant tenant was created, but owner provisioning failed"
        : "The tenant and owner exist, but kitchen setup failed";
      setError(`${stage} for "${tenant?.tenantId ?? form.slug}": ${message}`);
      toast("error", "Restaurant setup incomplete", message);
      await loadTenants();
    } finally {
      setSubmitting(false);
    }
  }

  async function createKitchenForExistingTenant(tenant: Tenant) {
    if (!form.kitchenEmail.trim() || !form.kitchenPhone.trim() || !form.addressLine1.trim()
        || !form.city.trim() || !form.state.trim() || !form.postalCode.trim() || !form.country.trim()) {
      setError("Fill the Kitchen details section in the registration form first, then use Create kitchen for the existing restaurant.");
      return;
    }
    setProvisioningTenantId(tenant.tenantId);
    setError("");
    try {
      const owner = await getApi<OwnerResponse>(`/platform/tenants/${encodeURIComponent(tenant.tenantId)}/owner`);
      const kitchenPayload: KitchenPayload = {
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
      };
      await postApi(`/platform/tenants/${encodeURIComponent(tenant.tenantId)}/kitchen`, kitchenPayload);
      toast("success", "Kitchen created", `${tenant.displayName} is now set up and assigned to its existing owner.`);
      await loadTenants();
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Kitchen setup failed.";
      setError(`Could not create a kitchen for "${tenant.displayName}": ${message}`);
      toast("error", "Kitchen was not created", message);
    } finally {
      setProvisioningTenantId(null);
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeading
        eyebrow="SaaS platform"
        title="Restaurants & tenants"
        description="Register a restaurant once. This creates its tenant, owner, and kitchen in the shared database, all isolated by tenant ID."
        action={<button type="button" onClick={() => void loadTenants()} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-3 text-xs font-bold disabled:opacity-50"><RefreshCw size={15} className={loading ? "animate-spin" : ""} />Refresh</button>}
      />

      {error && <div role="alert" className="rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-xs leading-5 text-destructive">{error}</div>}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]">
        <GlassCard padding="lg">
          <div className="mb-5 flex items-center gap-3">
            <span className="rounded-xl bg-primary/10 p-2.5 text-primary"><Plus size={19} /></span>
            <div><h2 className="text-sm font-extrabold text-foreground">Register restaurant</h2><p className="mt-1 text-xs text-muted-foreground">Restaurant, owner, kitchen and mobile identity.</p></div>
          </div>
          <form onSubmit={(event) => void createRestaurant(event)} className="space-y-5">
            <section className="space-y-3">
              <h3 className="text-xs font-bold text-foreground">Restaurant / tenant</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1.5 text-xs font-semibold text-foreground">Restaurant name *
                  <input required maxLength={150} value={form.displayName} onChange={(e) => { updateField("displayName", e.target.value); if (!form.slug) updateField("slug", slugify(e.target.value)); if (!form.appName) updateField("appName", e.target.value); }} placeholder="TS Kitchen" className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm outline-none focus:border-primary" />
                </label>
                <label className="space-y-1.5 text-xs font-semibold text-foreground">Restaurant slug / tenant ID *
                  <input required minLength={2} maxLength={64} pattern="[a-z0-9][a-z0-9-]{1,63}" value={form.slug} onChange={(e) => updateField("slug", slugify(e.target.value))} placeholder="ts-kitchen" className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm outline-none focus:border-primary" />
                </label>
                <label className="space-y-1.5 text-xs font-semibold text-foreground">Mobile app display name *
                  <input required maxLength={100} value={form.appName} onChange={(e) => updateField("appName", e.target.value)} placeholder="TS Kitchen" className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm outline-none focus:border-primary" />
                </label>
                <label className="space-y-1.5 text-xs font-semibold text-foreground">Custom website domain (optional)
                  <input maxLength={255} value={form.primaryDomain} onChange={(e) => updateField("primaryDomain", e.target.value)} placeholder="https://ts.example.com" className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm outline-none focus:border-primary" />
                </label>
              </div>
              <p className="rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">Local URL: <strong className="text-foreground">{localRestaurantUrl(slugify(form.slug || form.displayName || "restaurant"))}</strong>. The tenant slug is also the mobile app tenant mapping key.</p>
              <label className="block space-y-1.5 text-xs font-semibold text-foreground">Logo URL
                <input maxLength={500} type="url" value={form.logoUrl} onChange={(e) => updateField("logoUrl", e.target.value)} placeholder="https://..." className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm outline-none focus:border-primary" />
              </label>
            </section>
            <div className="border-t border-border" />
            <section className="space-y-3">
              <h3 className="text-xs font-bold text-foreground">Kitchen owner account</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1.5 text-xs font-semibold text-foreground">Owner full name *
                  <input required maxLength={150} value={form.ownerName} onChange={(e) => updateField("ownerName", e.target.value)} placeholder="Restaurant owner" className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm outline-none focus:border-primary" />
                </label>
                <label className="space-y-1.5 text-xs font-semibold text-foreground">Owner email
                  <input type="email" maxLength={150} value={form.ownerEmail} onChange={(e) => updateField("ownerEmail", e.target.value)} placeholder="owner@example.com" className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm outline-none focus:border-primary" />
                </label>
                <label className="space-y-1.5 text-xs font-semibold text-foreground">Owner phone
                  <input type="tel" maxLength={20} value={form.ownerPhone} onChange={(e) => updateField("ownerPhone", e.target.value)} placeholder="+91..." className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm outline-none focus:border-primary" />
                </label>
                <label className="space-y-1.5 text-xs font-semibold text-foreground">Temporary password *
                  <input required type="password" minLength={8} maxLength={72} value={form.ownerPassword} onChange={(e) => updateField("ownerPassword", e.target.value)} autoComplete="new-password" placeholder="At least 8 characters" className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm outline-none focus:border-primary" />
                </label>
              </div>
              <p className="text-[11px] leading-5 text-muted-foreground">Provide at least one owner contact method. The owner account is created inside this restaurant tenant.</p>
            </section>
            <div className="border-t border-border" />
            <section className="space-y-3">
              <h3 className="text-xs font-bold text-foreground">Kitchen details</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1.5 text-xs font-semibold text-foreground">Kitchen email *
                  <input required type="email" value={form.kitchenEmail} onChange={(e) => updateField("kitchenEmail", e.target.value)} placeholder="kitchen@example.com" className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm outline-none focus:border-primary" />
                </label>
                <label className="space-y-1.5 text-xs font-semibold text-foreground">Kitchen phone *
                  <input required type="tel" value={form.kitchenPhone} onChange={(e) => updateField("kitchenPhone", e.target.value)} placeholder="+91..." className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm outline-none focus:border-primary" />
                </label>
                <label className="space-y-1.5 text-xs font-semibold text-foreground sm:col-span-2">Address *
                  <input required value={form.addressLine1} onChange={(e) => updateField("addressLine1", e.target.value)} placeholder="Street, building, area" className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm outline-none focus:border-primary" />
                </label>
                <label className="space-y-1.5 text-xs font-semibold text-foreground">City *
                  <input required value={form.city} onChange={(e) => updateField("city", e.target.value)} placeholder="Noida" className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm outline-none focus:border-primary" />
                </label>
                <label className="space-y-1.5 text-xs font-semibold text-foreground">State *
                  <input required value={form.state} onChange={(e) => updateField("state", e.target.value)} placeholder="Uttar Pradesh" className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm outline-none focus:border-primary" />
                </label>
                <label className="space-y-1.5 text-xs font-semibold text-foreground">Postal code *
                  <input required maxLength={15} value={form.postalCode} onChange={(e) => updateField("postalCode", e.target.value)} placeholder="201301" className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm outline-none focus:border-primary" />
                </label>
                <label className="space-y-1.5 text-xs font-semibold text-foreground">Country *
                  <input required value={form.country} onChange={(e) => updateField("country", e.target.value)} className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm outline-none focus:border-primary" />
                </label>
                <label className="space-y-1.5 text-xs font-semibold text-foreground">Max delivery distance (km) *
                  <input required type="number" min="0.1" step="0.1" value={form.maxDeliveryDistanceKm} onChange={(e) => updateField("maxDeliveryDistanceKm", e.target.value)} className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm outline-none focus:border-primary" />
                </label>
                <label className="space-y-1.5 text-xs font-semibold text-foreground">Delivery fee per km (₹) *
                  <input required type="number" min="0" step="0.01" value={form.deliveryFeePerKm} onChange={(e) => updateField("deliveryFeePerKm", e.target.value)} className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm outline-none focus:border-primary" />
                </label>
                <label className="space-y-1.5 text-xs font-semibold text-foreground">Minimum order amount (₹) *
                  <input required type="number" min="0" step="0.01" value={form.minimumOrderAmount} onChange={(e) => updateField("minimumOrderAmount", e.target.value)} className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm outline-none focus:border-primary" />
                </label>
              </div>
            </section>
            <button type="submit" disabled={submitting} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#f05a43] px-4 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-60">
              {submitting ? <LoaderCircle size={17} className="animate-spin" /> : <Building2 size={17} />}
              {submitting ? "Registering restaurant..." : "Create restaurant, owner and kitchen"}
            </button>
          </form>
        </GlassCard>

        <GlassCard padding="lg">
          <div className="mb-4 flex items-center justify-between gap-3"><div><h2 className="text-sm font-extrabold text-foreground">Registered restaurants</h2><p className="mt-1 text-xs text-muted-foreground">Tenant registry from the backend.</p></div><span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">{tenants.length}</span></div>
          {loading ? <div className="py-12 text-center text-xs text-muted-foreground"><LoaderCircle size={20} className="mx-auto mb-2 animate-spin" />Loading tenants...</div> : tenants.length === 0 ? <div className="py-12 text-center"><Store size={24} className="mx-auto mb-2 text-muted-foreground" /><p className="text-sm font-bold text-foreground">No restaurants found</p></div> : <div className="space-y-3">
            {tenants.map((tenant) => {
              const url = tenant.primaryDomain || localRestaurantUrl(tenant.slug);
              const buildCommand = `cd mobile; .\\scripts\\build-tenant.ps1 -TenantId ${tenant.slug} -AppName "${tenant.appName}" -EasProjectId "<your-eas-project-id>" -ApiBaseUrl "https://<your-api-domain>/api"`;
              return <div key={tenant.tenantId} className="rounded-xl border border-border bg-background/60 p-4">
                <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="truncate text-sm font-bold text-foreground">{tenant.displayName}</p><p className="mt-1 text-[11px] text-muted-foreground">Tenant: {tenant.tenantId}</p></div><span className={tenant.active ? "rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-bold text-emerald-600" : "rounded-full bg-muted px-2.5 py-1 text-[10px] font-bold text-muted-foreground"}>{tenant.active ? "Active" : "Inactive"}</span></div>
                <a href={url} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-2 text-xs font-bold text-primary"><Globe size={14} />{url}</a>
                <button type="button" onClick={() => void createKitchenForExistingTenant(tenant)} disabled={provisioningTenantId === tenant.tenantId || submitting} className="mt-3 inline-flex items-center gap-2 rounded-lg border border-primary/30 px-3 py-2 text-xs font-bold text-primary disabled:opacity-50">
                  {provisioningTenantId === tenant.tenantId ? <LoaderCircle size={13} className="animate-spin" /> : <Store size={13} />}
                  Create kitchen for this existing restaurant
                </button>
                <div className="mt-3 rounded-lg bg-muted/60 p-3"><p className="mb-1 flex items-center gap-1.5 text-[10px] font-bold text-muted-foreground"><Smartphone size={12} />Mobile app build command</p><code className="block break-all text-[10px] leading-5 text-foreground">{buildCommand}</code></div>
              </div>;
            })}
          </div>}
        </GlassCard>
      </div>
    </div>
  );
}
