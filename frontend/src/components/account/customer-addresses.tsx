"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import axios from "axios";
import { Check, Home, LoaderCircle, MapPin, Pencil, Plus, Star, Trash2, X } from "lucide-react";
import { GlassCard } from "@/components/common/glass-card";
import { SectionHeading } from "@/components/common/section-heading";
import { SelectInput, TextInput } from "@/components/form";
import { useToast } from "@/providers/toast-provider";
import { deleteApi, getApi, patchApi, postApi, putApi } from "@/services/api";

interface CustomerAddress {
  id: number;
  addressType: "HOME" | "WORK" | "OTHER";
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string | null;
  landmark?: string | null;
  city: string;
  state: string;
  pincode: string;
  defaultAddress: boolean;
  latitude?: number | null;
  longitude?: number | null;
}

interface AddressPayload {
  addressType: "HOME" | "WORK" | "OTHER";
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2: string | null;
  landmark: string | null;
  city: string;
  state: string;
  pincode: string;
  defaultAddress: boolean;
}

function errorText(error: unknown) {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string; detail?: string; error?: string } | undefined;
    return data?.message || data?.detail || data?.error || error.message || "Please try again.";
  }
  return error instanceof Error ? error.message : "Something went wrong.";
}

export function CustomerAddresses() {
  const { toast } = useToast();
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<CustomerAddress | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setAddresses(await getApi<CustomerAddress[]>("/customers/addresses"));
    } catch (error) {
      toast("error", "Could not load addresses", errorText(error));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => { void load(); }, [load]);

  async function saveAddress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload: AddressPayload = {
      addressType: String(form.get("addressType") || "HOME") as AddressPayload["addressType"],
      fullName: String(form.get("fullName") || "").trim(),
      phone: String(form.get("phone") || "").trim(),
      addressLine1: String(form.get("addressLine1") || "").trim(),
      addressLine2: String(form.get("addressLine2") || "").trim() || null,
      landmark: String(form.get("landmark") || "").trim() || null,
      city: String(form.get("city") || "").trim(),
      state: String(form.get("state") || "").trim(),
      pincode: String(form.get("pincode") || "").trim(),
      defaultAddress: form.get("defaultAddress") === "on",
    };
    setSaving(true);
    try {
      if (editing?.id) {
        await putApi<CustomerAddress, AddressPayload>("/customers/addresses/" + editing.id, payload);
        toast("success", "Address updated", "Your delivery address has been updated.");
      } else {
        await postApi<CustomerAddress, AddressPayload>("/customers/addresses", payload);
        toast("success", "Address added", "Your delivery address has been saved.");
      }
      setEditing(null);
      await load();
    } catch (error) {
      toast("error", "Could not save address", errorText(error));
    } finally {
      setSaving(false);
    }
  }

  async function removeAddress(address: CustomerAddress) {
    if (!window.confirm("Delete this saved address?")) return;
    try {
      await deleteApi<void>("/customers/addresses/" + address.id);
      toast("success", "Address deleted", "The saved address has been removed.");
      await load();
    } catch (error) {
      toast("error", "Could not delete address", errorText(error));
    }
  }

  async function makeDefault(address: CustomerAddress) {
    try {
      await patchApi<CustomerAddress>("/customers/addresses/" + address.id + "/default");
      toast("success", "Default address updated");
      await load();
    } catch (error) {
      toast("error", "Could not update default address", errorText(error));
    }
  }

  return (
    <section className="space-y-4">
      <SectionHeading
        eyebrow="Delivery details"
        title="Saved addresses"
        description="Manage the places where you want your orders delivered."
        action={<button type="button" onClick={() => setEditing({} as CustomerAddress)} className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-xs font-extrabold text-primary-foreground"><Plus className="size-4" /> Add address</button>}
      />
      {editing && (
        <GlassCard padding="lg">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h3 className="text-sm font-extrabold text-foreground">{editing.id ? "Edit address" : "Add a new address"}</h3>
            <button type="button" onClick={() => setEditing(null)} aria-label="Close address form" className="rounded-lg p-2 text-muted-foreground hover:bg-muted"><X className="size-4" /></button>
          </div>
          <form key={editing.id || "new"} onSubmit={saveAddress} className="grid gap-4 sm:grid-cols-2">
            <SelectInput name="addressType" label="Address type" defaultValue={editing.id ? editing.addressType : "HOME"} options={[{value:"HOME",label:"Home"},{value:"WORK",label:"Work"},{value:"OTHER",label:"Other"}]} />
            <TextInput name="fullName" label="Receiver name" defaultValue={editing.fullName || ""} required maxLength={100} />
            <TextInput name="phone" label="Mobile number" defaultValue={editing.phone || ""} required pattern="[0-9]{10}" maxLength={10} />
            <TextInput name="addressLine1" label="House / flat / street" defaultValue={editing.addressLine1 || ""} required maxLength={255} />
            <TextInput name="addressLine2" label="Area / locality" defaultValue={editing.addressLine2 || ""} maxLength={255} />
            <TextInput name="landmark" label="Landmark" defaultValue={editing.landmark || ""} maxLength={150} />
            <TextInput name="city" label="City" defaultValue={editing.city || ""} required maxLength={100} />
            <TextInput name="state" label="State" defaultValue={editing.state || ""} required maxLength={100} />
            <TextInput name="pincode" label="PIN code" defaultValue={editing.pincode || ""} required pattern="[0-9]{6}" maxLength={6} />
            <label className="flex items-center gap-2 self-end pb-2 text-sm font-semibold text-foreground"><input type="checkbox" name="defaultAddress" defaultChecked={Boolean(editing.defaultAddress) || addresses.length === 0} className="size-4 accent-primary" /> Set as default address</label>
            <div className="flex justify-end gap-2 sm:col-span-2">
              <button type="button" onClick={() => setEditing(null)} className="h-10 rounded-xl border border-border px-4 text-xs font-bold text-foreground">Cancel</button>
              <button type="submit" disabled={saving} className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-xs font-extrabold text-primary-foreground disabled:opacity-60">{saving ? <LoaderCircle className="size-4 animate-spin" /> : <Check className="size-4" />} Save address</button>
            </div>
          </form>
        </GlassCard>
      )}
      {loading ? (
        <GlassCard className="flex min-h-28 items-center justify-center"><LoaderCircle className="size-5 animate-spin text-primary" /></GlassCard>
      ) : addresses.length === 0 ? (
        <GlassCard padding="lg" className="text-center"><MapPin className="mx-auto size-7 text-muted-foreground" /><p className="mt-2 text-sm font-bold text-foreground">No saved addresses</p><p className="mt-1 text-xs text-muted-foreground">Add an address to make checkout quicker.</p></GlassCard>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {addresses.map((address) => {
            const addressLine = [address.addressLine1, address.addressLine2, address.landmark ? "near " + address.landmark : null, address.city, address.state + " - " + address.pincode].filter(Boolean).join(", ");
            return (
              <GlassCard key={address.id} padding="md" className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2"><span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary"><Home className="size-4" /></span><div><p className="text-sm font-extrabold text-foreground">{address.addressType}</p><p className="text-xs text-muted-foreground">{address.fullName} · {address.phone}</p></div></div>
                  {address.defaultAddress && <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-extrabold text-primary"><Star className="size-3" /> Default</span>}
                </div>
                <p className="text-sm leading-6 text-foreground">{addressLine}</p>
                <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
                  <button type="button" onClick={() => setEditing(address)} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-bold text-foreground"><Pencil className="size-3.5" /> Edit</button>
                  <button type="button" onClick={() => void removeAddress(address)} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-bold text-destructive"><Trash2 className="size-3.5" /> Delete</button>
                  {!address.defaultAddress && <button type="button" onClick={() => void makeDefault(address)} className="ml-auto rounded-lg px-3 py-2 text-xs font-bold text-primary">Make default</button>}
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}
    </section>
  );
}
