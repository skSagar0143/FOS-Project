"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Building2, LoaderCircle, Plus, RefreshCw, Store } from "lucide-react";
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
  slug: string;
  displayName: string;
  appName: string;
  primaryDomain: string | null;
  logoUrl: string | null;
};

type OwnerPayload = {
  fullName: string;
  email: string | null;
  phone: string | null;
  password: string;
};

type OwnerResponse = {
  userId: number;
  tenantId: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  role: string;
  status: string;
};

const initialForm = {
  displayName: "",
  slug: "",
  appName: "",
  primaryDomain: "",
  logoUrl: "",
  ownerName: "",
  ownerEmail: "",
  ownerPhone: "",
  ownerPassword: "",
};

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 64);
}

export function AdminRestaurantManagement() {
  const { toast } = useToast();
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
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
    let createdTenant: Tenant | null = null;
    try {
      createdTenant = await postApi<Tenant, TenantCreatePayload>("/platform/tenants", {
        slug: slugify(form.slug || form.displayName),
        displayName: form.displayName.trim(),
        appName: form.appName.trim() || form.displayName.trim(),
        primaryDomain: form.primaryDomain.trim() || null,
        logoUrl: form.logoUrl.trim() || null,
      });

      try {
        const owner = await postApi<OwnerResponse, OwnerPayload>(
          `/platform/tenants/${encodeURIComponent(createdTenant.tenantId)}/owner`,
          {
            fullName: form.ownerName.trim(),
            email: form.ownerEmail.trim() || null,
            phone: form.ownerPhone.trim() || null,
            password: form.ownerPassword,
          },
        );
        toast("success", "Restaurant created", `${createdTenant.displayName} and its owner account are ready.`);
        setForm(initialForm);
        await loadTenants();
        return owner;
      } catch (ownerError) {
        const message = ownerError instanceof Error ? ownerError.message : "Owner account could not be created.";
        setError(`Restaurant tenant "${createdTenant.tenantId}" was created, but owner setup failed: ${message}. Retry owner provisioning for this tenant.`);
        toast("error", "Restaurant created; owner setup needs attention", message);
        await loadTenants();
      }
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Could not create restaurant.";
      setError(createdTenant ? `Tenant ${createdTenant.tenantId} exists. ${message}` : message);
      toast("error", "Restaurant was not created", message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeading
        eyebrow="SaaS platform"
        title="Restaurants & tenants"
        description="Create a restaurant tenant and provision its first kitchen-owner account. Each restaurant uses the shared database with tenant-isolated records."
        action={<button type="button" onClick={() => void loadTenants()} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-3 text-xs font-bold disabled:opacity-50"><RefreshCw size={15} className={loading ? "animate-spin" : ""} />Refresh</button>}
      />

      {error && <div role="alert" className="rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-xs leading-5 text-destructive">{error}</div>}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]">
        <GlassCard padding="lg">
          <div className="mb-5 flex items-center gap-3">
            <span className="rounded-xl bg-primary/10 p-2.5 text-primary"><Plus size={19} /></span>
            <div><h2 className="text-sm font-extrabold text-foreground">Add restaurant</h2><p className="mt-1 text-xs text-muted-foreground">Tenant identity and restaurant owner details.</p></div>
          </div>
          <form onSubmit={(event) => void createRestaurant(event)} className="space-y-5">
            <section className="space-y-3">
              <h3 className="text-xs font-bold text-foreground">Restaurant information</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1.5 text-xs font-semibold text-foreground">Restaurant name *
                  <input required maxLength={150} value={form.displayName} onChange={(e) => { updateField("displayName", e.target.value); if (!form.slug) updateField("slug", slugify(e.target.value)); if (!form.appName) updateField("appName", e.target.value); }} placeholder="Spice Garden" className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm outline-none focus:border-primary" />
                </label>
                <label className="space-y-1.5 text-xs font-semibold text-foreground">Tenant slug *
                  <input required minLength={2} maxLength={64} pattern="[a-z0-9][a-z0-9-]{1,63}" value={form.slug} onChange={(e) => updateField("slug", slugify(e.target.value))} placeholder="spice-garden" className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm outline-none focus:border-primary" />
                </label>
                <label className="space-y-1.5 text-xs font-semibold text-foreground">Mobile app name
                  <input maxLength={100} value={form.appName} onChange={(e) => updateField("appName", e.target.value)} placeholder="Spice Garden" className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm outline-none focus:border-primary" />
                </label>
                <label className="space-y-1.5 text-xs font-semibold text-foreground">Website domain / origin
                  <input maxLength={255} value={form.primaryDomain} onChange={(e) => updateField("primaryDomain", e.target.value)} placeholder="https://spice.example.com" className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm outline-none focus:border-primary" />
                </label>
              </div>
              <label className="block space-y-1.5 text-xs font-semibold text-foreground">Logo URL
                <input maxLength={500} type="url" value={form.logoUrl} onChange={(e) => updateField("logoUrl", e.target.value)} placeholder="https://..." className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm outline-none focus:border-primary" />
              </label>
            </section>
            <div className="border-t border-border" />
            <section className="space-y-3">
              <h3 className="text-xs font-bold text-foreground">First restaurant owner</h3>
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
              <p className="text-[11px] leading-5 text-muted-foreground">At least one owner contact method (email or phone) is required. Share the temporary password securely with the owner.</p>
            </section>
            <button type="submit" disabled={submitting} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#f05a43] px-4 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-60">
              {submitting ? <LoaderCircle size={17} className="animate-spin" /> : <Building2 size={17} />}
              {submitting ? "Creating restaurant..." : "Create restaurant and owner"}
            </button>
          </form>
        </GlassCard>

        <GlassCard padding="lg">
          <div className="mb-4 flex items-center justify-between gap-3"><div><h2 className="text-sm font-extrabold text-foreground">Registered restaurants</h2><p className="mt-1 text-xs text-muted-foreground">Tenant registry from the backend.</p></div><span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">{tenants.length}</span></div>
          {loading ? <div className="py-12 text-center text-xs text-muted-foreground"><LoaderCircle size={20} className="mx-auto mb-2 animate-spin" />Loading tenants...</div> : tenants.length === 0 ? <div className="py-12 text-center"><Store size={24} className="mx-auto mb-2 text-muted-foreground" /><p className="text-sm font-bold text-foreground">No restaurants found</p></div> : <div className="space-y-3">
            {tenants.map((tenant) => <div key={tenant.tenantId} className="rounded-xl border border-border bg-background/60 p-4">
              <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="truncate text-sm font-bold text-foreground">{tenant.displayName}</p><p className="mt-1 text-[11px] text-muted-foreground">/{tenant.slug}</p></div><span className={tenant.active ? "rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-bold text-emerald-600" : "rounded-full bg-muted px-2.5 py-1 text-[10px] font-bold text-muted-foreground"}>{tenant.active ? "Active" : "Inactive"}</span></div>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-[10px]"><div><dt className="text-muted-foreground">Tenant ID</dt><dd className="mt-0.5 break-all font-bold text-foreground">{tenant.tenantId}</dd></div><div><dt className="text-muted-foreground">App name</dt><dd className="mt-0.5 truncate font-bold text-foreground">{tenant.appName}</dd></div></dl>
              {tenant.primaryDomain && <p className="mt-2 truncate text-[10px] text-muted-foreground">{tenant.primaryDomain}</p>}
            </div>)}
          </div>}
        </GlassCard>
      </div>
    </div>
  );
}
