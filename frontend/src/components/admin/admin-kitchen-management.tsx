"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import axios from "axios";
import { LoaderCircle, Plus, RefreshCw, Store, UserRound, X } from "lucide-react";
import { GlassCard } from "@/components/common/glass-card";
import { SectionHeading } from "@/components/common/section-heading";
import { NumberInput, SelectInput, TextArea, TextInput, ToggleInput } from "@/components/form";
import { useToast } from "@/providers/toast-provider";
import { getApi, postApi, patchApi } from "@/services/api";

type KitchenOwner = {
  id: number;
  fullName: string;
  email?: string | null;
  phone?: string | null;
  role: string;
  status: string;
};

type Kitchen = {
  id: number;
  kitchenName: string;
  ownerName?: string | null;
  email?: string | null;
  phone?: string | null;
  city?: string | null;
  state?: string | null;
  adminEnabled?: boolean | null;
  isOpen?: boolean | null;
};

type KitchenPayload = {
  kitchenName: string;
  ownerUserId: number;
  ownerName: string;
  email: string;
  phone: string;
  alternatePhone?: string;
  addressLine1: string;
  addressLine2?: string;
  landmark?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  logoUrl?: string;
  description?: string;
  latitude?: number;
  longitude?: number;
  deliveryEnabled: boolean;
  maxDeliveryDistanceKm: number;
  deliveryFeePerKm: number;
  minimumOrderAmount: number;
  freeDeliveryEnabled: boolean;
  freeDeliveryMinOrderAmount?: number;
};

type FormState = {
  kitchenName: string;
  ownerUserId: string;
  ownerName: string;
  email: string;
  phone: string;
  alternatePhone: string;
  addressLine1: string;
  addressLine2: string;
  landmark: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  logoUrl: string;
  description: string;
  latitude: string;
  longitude: string;
  deliveryEnabled: boolean;
  maxDeliveryDistanceKm: string;
  deliveryFeePerKm: string;
  minimumOrderAmount: string;
  freeDeliveryEnabled: boolean;
  freeDeliveryMinOrderAmount: string;
};

const initialForm: FormState = {
  kitchenName: "",
  ownerUserId: "",
  ownerName: "",
  email: "",
  phone: "",
  alternatePhone: "",
  addressLine1: "",
  addressLine2: "",
  landmark: "",
  city: "",
  state: "",
  postalCode: "",
  country: "India",
  logoUrl: "",
  description: "",
  latitude: "",
  longitude: "",
  deliveryEnabled: true,
  maxDeliveryDistanceKm: "10",
  deliveryFeePerKm: "10",
  minimumOrderAmount: "100",
  freeDeliveryEnabled: false,
  freeDeliveryMinOrderAmount: "",
};

function getError(error: unknown) {
  if (axios.isAxiosError(error)) {
    const body = error.response?.data as { message?: string; detail?: string; error?: string } | undefined;
    return body?.message || body?.detail || body?.error || error.message || "Please try again.";
  }
  return error instanceof Error ? error.message : "Something went wrong.";
}

function AddKitchenDialog({
  owners,
  close,
  save,
  busy,
}: {
  owners: KitchenOwner[];
  close: () => void;
  save: (payload: KitchenPayload) => Promise<void>;
  busy: boolean;
}) {
  const [form, setForm] = useState<FormState>(initialForm);
  const [formError, setFormError] = useState("");

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    const phone = form.phone.trim();
    if (!/^[6-9]\d{9}$/.test(phone)) {
      setFormError("Enter a valid 10-digit Indian mobile number.");
      return;
    }
    if (form.alternatePhone.trim() && !/^[6-9]\d{9}$/.test(form.alternatePhone.trim())) {
      setFormError("Enter a valid alternate mobile number.");
      return;
    }
    if (!form.ownerUserId) {
      setFormError("Select an active kitchen owner.");
      return;
    }
    if (form.freeDeliveryEnabled && !form.freeDeliveryMinOrderAmount.trim()) {
      setFormError("Enter the minimum order amount for free delivery.");
      return;
    }

    const payload: KitchenPayload = {
      kitchenName: form.kitchenName.trim(),
      ownerUserId: Number(form.ownerUserId),
      ownerName: form.ownerName.trim(),
      email: form.email.trim(),
      phone,
      ...(form.alternatePhone.trim() ? { alternatePhone: form.alternatePhone.trim() } : {}),
      addressLine1: form.addressLine1.trim(),
      ...(form.addressLine2.trim() ? { addressLine2: form.addressLine2.trim() } : {}),
      ...(form.landmark.trim() ? { landmark: form.landmark.trim() } : {}),
      city: form.city.trim(),
      state: form.state.trim(),
      postalCode: form.postalCode.trim(),
      country: form.country.trim(),
      ...(form.logoUrl.trim() ? { logoUrl: form.logoUrl.trim() } : {}),
      ...(form.description.trim() ? { description: form.description.trim() } : {}),
      ...(form.latitude.trim() ? { latitude: Number(form.latitude) } : {}),
      ...(form.longitude.trim() ? { longitude: Number(form.longitude) } : {}),
      deliveryEnabled: form.deliveryEnabled,
      maxDeliveryDistanceKm: Number(form.maxDeliveryDistanceKm),
      deliveryFeePerKm: Number(form.deliveryFeePerKm),
      minimumOrderAmount: Number(form.minimumOrderAmount),
      freeDeliveryEnabled: form.freeDeliveryEnabled,
      ...(form.freeDeliveryEnabled ? { freeDeliveryMinOrderAmount: Number(form.freeDeliveryMinOrderAmount) } : {}),
    };

    await save(payload);
  }

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/55 p-2 backdrop-blur-sm sm:p-5" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !busy) close();
    }}>
      <div role="dialog" aria-modal="true" aria-labelledby="add-kitchen-title" className="glass-overlay max-h-[calc(100dvh-16px)] w-full max-w-4xl overflow-y-auto rounded-2xl p-4 text-foreground shadow-2xl sm:max-h-[calc(100dvh-40px)] sm:p-6">
        <div className="sticky top-0 z-10 -mx-4 -mt-4 mb-5 flex items-start justify-between border-b border-border bg-background/90 px-4 py-4 backdrop-blur-xl sm:-mx-6 sm:-mt-6 sm:px-6">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary">Platform management</p>
            <h2 id="add-kitchen-title" className="mt-1 text-xl font-extrabold">Create kitchen</h2>
            <p className="mt-1 text-xs text-muted-foreground">Register a kitchen and assign an existing active kitchen owner.</p>
          </div>
          <button type="button" onClick={close} disabled={busy} aria-label="Close form" className="rounded-lg p-2 text-muted-foreground hover:bg-muted"><X size={18}/></button>
        </div>

        <form onSubmit={submit} className="space-y-6">
          <section className="space-y-3">
            <h3 className="text-sm font-extrabold">Kitchen and owner</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput label="Kitchen name" value={form.kitchenName} onChange={(event) => update("kitchenName", event.target.value)} required maxLength={150} placeholder="Enter kitchen name"/>
              <SelectInput label="Assign kitchen owner" value={form.ownerUserId} onChange={(event) => {
                const selected = owners.find((owner) => String(owner.id) === event.target.value);
                setForm((current) => ({
                  ...current,
                  ownerUserId: event.target.value,
                  ownerName: selected?.fullName || current.ownerName,
                  email: selected?.email || current.email,
                  phone: selected?.phone || current.phone,
                }));
              }} options={owners.map((owner) => ({
                value: String(owner.id),
                label: owner.fullName + (owner.email ? " · " + owner.email : owner.phone ? " · " + owner.phone : ""),
              }))} placeholder="Select active kitchen owner" required/>
              <TextInput label="Owner name" value={form.ownerName} onChange={(event) => update("ownerName", event.target.value)} required maxLength={150}/>
              <TextInput label="Kitchen email" type="email" value={form.email} onChange={(event) => update("email", event.target.value)} required maxLength={150} placeholder="kitchen@example.com"/>
              <TextInput label="Kitchen phone" type="tel" inputMode="numeric" value={form.phone} onChange={(event) => update("phone", event.target.value.replace(/\D/g, "").slice(0, 10))} required maxLength={10} placeholder="10-digit mobile"/>
              <TextInput label="Alternate phone" type="tel" inputMode="numeric" value={form.alternatePhone} onChange={(event) => update("alternatePhone", event.target.value.replace(/\D/g, "").slice(0, 10))} maxLength={10} placeholder="Optional"/>
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-sm font-extrabold">Kitchen address</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput label="Address line 1" value={form.addressLine1} onChange={(event) => update("addressLine1", event.target.value)} required/>
              <TextInput label="Address line 2" value={form.addressLine2} onChange={(event) => update("addressLine2", event.target.value)}/>
              <TextInput label="Landmark" value={form.landmark} onChange={(event) => update("landmark", event.target.value)}/>
              <TextInput label="City" value={form.city} onChange={(event) => update("city", event.target.value)} required/>
              <TextInput label="State" value={form.state} onChange={(event) => update("state", event.target.value)} required/>
              <TextInput label="Postal code" value={form.postalCode} onChange={(event) => update("postalCode", event.target.value)} required maxLength={15}/>
              <TextInput label="Country" value={form.country} onChange={(event) => update("country", event.target.value)} required/>
              <div className="grid grid-cols-2 gap-3">
                <TextInput label="Latitude" type="number" step="any" value={form.latitude} onChange={(event) => update("latitude", event.target.value)} placeholder="Optional"/>
                <TextInput label="Longitude" type="number" step="any" value={form.longitude} onChange={(event) => update("longitude", event.target.value)} placeholder="Optional"/>
              </div>
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-sm font-extrabold">Delivery and order settings</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <ToggleInput label="Enable delivery" checked={form.deliveryEnabled} onChange={(event) => update("deliveryEnabled", event.target.checked)}/>
              <ToggleInput label="Offer free delivery" checked={form.freeDeliveryEnabled} onChange={(event) => update("freeDeliveryEnabled", event.target.checked)}/>
              <NumberInput label="Maximum delivery distance (km)" min="0.1" step="0.1" value={form.maxDeliveryDistanceKm} onChange={(event) => update("maxDeliveryDistanceKm", event.target.value)} required/>
              <NumberInput label="Delivery fee per km (₹)" min="0" step="0.01" value={form.deliveryFeePerKm} onChange={(event) => update("deliveryFeePerKm", event.target.value)} required/>
              <NumberInput label="Minimum order amount (₹)" min="0" step="0.01" value={form.minimumOrderAmount} onChange={(event) => update("minimumOrderAmount", event.target.value)} required/>
              {form.freeDeliveryEnabled && <NumberInput label="Free delivery minimum order (₹)" min="0" step="0.01" value={form.freeDeliveryMinOrderAmount} onChange={(event) => update("freeDeliveryMinOrderAmount", event.target.value)} required/>}
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-sm font-extrabold">Branding and description</h3>
            <TextInput label="Logo URL" type="url" value={form.logoUrl} onChange={(event) => update("logoUrl", event.target.value)} placeholder="https://..."/>
            <TextArea label="Description" value={form.description} onChange={(event) => update("description", event.target.value)} rows={3} placeholder="Tell customers about this kitchen"/>
          </section>

          {formError && <p role="alert" className="rounded-xl border border-destructive/20 bg-destructive/5 px-3 py-2 text-xs text-destructive">{formError}</p>}
          <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
            <button type="button" onClick={close} disabled={busy} className="rounded-xl border border-border px-4 py-2.5 text-xs font-bold hover:bg-muted">Cancel</button>
            <button type="submit" disabled={busy || owners.length === 0} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#f05a43] px-5 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#dc4b36] disabled:cursor-not-allowed disabled:opacity-50">
              {busy ? <LoaderCircle size={15} className="animate-spin"/> : <Plus size={15}/>}
              {busy ? "Creating kitchen..." : "Create kitchen"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function AdminKitchenManagement() {
  const { toast } = useToast();
  const [owners, setOwners] = useState<KitchenOwner[]>([]);
  const [kitchens, setKitchens] = useState<Kitchen[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [kitchenPage, ownerPage] = await Promise.all([
        getApi<{ content: Kitchen[] }>("/admin/kitchens", { params: { page: 0, size: 100 } }),
        getApi<{ content: KitchenOwner[] }>("/admin/users", { params: { role: "KITCHEN_OWNER", status: "ACTIVE", page: 0, size: 100 } }),
      ]);
      setKitchens(kitchenPage?.content || []);
      setOwners(ownerPage?.content || []);
    } catch (requestError) {
      setError(getError(requestError));
      toast("error", "Could not load kitchen management", getError(requestError));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function toggleKitchen(kitchen: Kitchen) {
    setBusy(true);
    try {
      await patchApi("/admin/kitchens/" + kitchen.id + "/status", {
        adminEnabled: kitchen.adminEnabled === false,
      });
      toast("success", kitchen.adminEnabled === false ? "Kitchen enabled" : "Kitchen suspended");
      await loadData();
    } catch (requestError) {
      toast("error", "Could not update kitchen", getError(requestError));
    } finally {
      setBusy(false);
    }
  }

  async function createKitchen(payload: KitchenPayload) {
    setBusy(true);
    try {
      await postApi<Kitchen, KitchenPayload>("/kitchen", payload);
      toast("success", "Kitchen created", "The kitchen has been assigned to the selected owner.");
      setShowCreate(false);
      await loadData();
    } catch (requestError) {
      toast("error", "Could not create kitchen", getError(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-7">
      <SectionHeading
        eyebrow="Platform management"
        title="Kitchen management"
        description="Create kitchens, assign active kitchen owners and review currently listed kitchens."
        action={<button type="button" onClick={() => setShowCreate(true)} disabled={owners.length === 0 && !loading} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#f05a43] px-4 py-3 text-xs font-extrabold text-white shadow-lg shadow-[#f05a43]/20 transition hover:bg-[#dc4b36] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"><Plus size={16}/>Add kitchen</button>}
      />

      {error && <div role="alert" className="rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-xs text-destructive">{error}</div>}

      <section className="grid gap-3 sm:grid-cols-3">
        <GlassCard padding="md"><p className="text-xs font-semibold text-muted-foreground">Listed kitchens</p><p className="mt-2 text-2xl font-extrabold text-foreground">{kitchens.length}</p></GlassCard>
        <GlassCard padding="md"><p className="text-xs font-semibold text-muted-foreground">Active owners available</p><p className="mt-2 text-2xl font-extrabold text-foreground">{owners.length}</p></GlassCard>
        <GlassCard padding="md"><p className="text-xs font-semibold text-muted-foreground">Platform access</p><p className="mt-2 text-sm font-extrabold text-foreground">Super Admin only</p></GlassCard>
      </section>

      <GlassCard padding="md">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div><h3 className="text-sm font-extrabold text-foreground">Kitchen directory</h3><p className="mt-1 text-xs text-muted-foreground">Kitchens returned by the secured platform administration API.</p></div>
          <button type="button" onClick={() => void loadData()} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-border px-3 py-2 text-xs font-bold text-foreground hover:bg-muted disabled:opacity-50"><RefreshCw size={14} className={loading ? "animate-spin" : ""}/>Refresh</button>
        </div>
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-xs text-muted-foreground"><LoaderCircle size={17} className="animate-spin"/>Loading kitchens...</div>
        ) : kitchens.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border px-4 py-12 text-center">
            <Store size={24} className="mx-auto text-muted-foreground"/>
            <p className="mt-3 text-sm font-bold text-foreground">No kitchens created yet</p>
            <p className="mt-1 text-xs text-muted-foreground">Create the first kitchen and assign an active kitchen owner.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {kitchens.map((kitchen) => (
              <div key={kitchen.id} className="flex flex-col gap-3 rounded-2xl border border-border bg-background/55 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-foreground">{kitchen.kitchenName}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{[kitchen.city, kitchen.state].filter(Boolean).join(", ") || "Location not provided"}</p>
                  <p className="mt-1 flex items-center gap-1.5 text-[11px] text-muted-foreground"><UserRound size={12}/>{kitchen.ownerName || "Owner details unavailable"}{kitchen.email ? " · " + kitchen.email : ""}</p>
                </div>
                <button type="button" onClick={() => void toggleKitchen(kitchen)} className={kitchen.adminEnabled === false ? "w-fit rounded-full bg-amber-500/10 px-3 py-1.5 text-[10px] font-bold text-amber-700 dark:text-amber-300" : "w-fit rounded-full bg-emerald-500/10 px-3 py-1.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300"}>{kitchen.adminEnabled === false ? "Enable kitchen" : "Suspend kitchen"}</button>
              </div>
            ))}
          </div>
        )}
      </GlassCard>

      {showCreate && <AddKitchenDialog owners={owners} close={() => setShowCreate(false)} save={createKitchen} busy={busy}/>}
    </div>
  );
}
