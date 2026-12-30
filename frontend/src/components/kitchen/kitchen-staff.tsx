"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import axios from "axios";
import { LoaderCircle, Mail, Pencil, Phone, RefreshCw, Search, ShieldCheck, UserCheck, UserPlus, UserX, Users, X } from "lucide-react";
import { GlassCard } from "@/components/common/glass-card";
import { SectionHeading } from "@/components/common/section-heading";
import { SearchInput, SelectInput, TextInput } from "@/components/form";
import { getApi, patchApi, postApi } from "@/services/api";
import { useToast } from "@/providers/toast-provider";

type Kitchen = { id: number; kitchenName: string };
type Role = "KITCHEN_MANAGER" | "KITCHEN_STAFF";
type Status = "ACTIVE" | "INACTIVE";
type Member = {
  id: number; kitchenId: number; userId: number; fullName: string;
  email?: string | null; phone?: string | null; role: Role; status: Status;
  createdAt?: string; updatedAt?: string;
};
type CreatePayload = { fullName: string; email?: string; phone?: string; password: string; role: Role };
type UpdatePayload = { role?: Role; status?: Status };

const roles = [
  { value: "KITCHEN_MANAGER", label: "Kitchen Manager" },
  { value: "KITCHEN_STAFF", label: "Kitchen Staff" },
];
const statuses = [
  { value: "ALL", label: "All statuses" },
  { value: "ACTIVE", label: "Active" },
  { value: "INACTIVE", label: "Inactive" },
];

function getError(error: unknown) {
  if (axios.isAxiosError(error)) {
    const body = error.response?.data as { message?: string; detail?: string; error?: string } | undefined;
    return body?.message || body?.detail || body?.error || error.message || "Please try again.";
  }
  return error instanceof Error ? error.message : "Something went wrong.";
}

function dateLabel(value?: string) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
  }).format(date);
}

function AddMemberDialog({ close, save, busy }: {
  close: () => void; save: (payload: CreatePayload) => Promise<void>; busy: boolean;
}) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("KITCHEN_STAFF");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!email.trim() && !phone.trim()) return setError("Enter an email address or mobile number.");
    if (phone.trim() && !/^[6-9]\d{9}$/.test(phone.trim())) return setError("Enter a valid 10-digit Indian mobile number.");
    if (password.length < 8 || password.length > 72) return setError("Password must contain 8 to 72 characters.");
    await save({
      fullName: fullName.trim(),
      ...(email.trim() ? { email: email.trim() } : {}),
      ...(phone.trim() ? { phone: phone.trim() } : {}),
      password, role,
    });
  }

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !busy) close();
    }}>
      <div role="dialog" aria-modal="true" aria-labelledby="add-member-title" className="glass-overlay max-h-[calc(100dvh-24px)] w-full max-w-xl overflow-y-auto rounded-2xl p-5 text-foreground shadow-2xl sm:p-7">
        <div className="mb-6 flex items-start justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Team management</p>
            <h2 id="add-member-title" className="mt-1 text-xl font-extrabold">Add kitchen member</h2>
            <p className="mt-1 text-xs text-muted-foreground">Create login credentials and assign a kitchen role.</p>
          </div>
          <button type="button" onClick={close} disabled={busy} aria-label="Close dialog" className="rounded-lg p-2 text-muted-foreground hover:bg-muted"><X size={18} /></button>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <TextInput label="Full name" placeholder="Enter staff member's name" value={fullName} onChange={(event) => setFullName(event.target.value)} required minLength={2} maxLength={100} />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput label="Email address" type="email" placeholder="name@example.com" value={email} onChange={(event) => setEmail(event.target.value)} />
            <TextInput label="Mobile number" type="tel" inputMode="numeric" maxLength={10} placeholder="10-digit mobile" value={phone} onChange={(event) => setPhone(event.target.value.replace(/\D/g, "").slice(0, 10))} />
          </div>
          <p className="text-[11px] text-muted-foreground">At least one contact method is required: email or mobile number.</p>
          <TextInput label="Temporary password" type="password" autoComplete="new-password" placeholder="Minimum 8 characters" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} maxLength={72} />
          <SelectInput label="Kitchen role" value={role} onChange={(event) => setRole(event.target.value as Role)} options={roles} />
          {error && <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-xs text-destructive">{error}</p>}
          <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
            <button type="button" onClick={close} disabled={busy} className="rounded-xl border border-border px-4 py-2.5 text-xs font-bold hover:bg-muted">Cancel</button>
            <button type="submit" disabled={busy} className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-extrabold text-primary-foreground disabled:opacity-60">
              {busy ? <LoaderCircle size={15} className="animate-spin" /> : <UserPlus size={15} />}
              {busy ? "Adding member..." : "Add member"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function EditMemberDialog({ member, close, save, busy }: {
  member: Member; close: () => void; save: (payload: UpdatePayload) => Promise<void>; busy: boolean;
}) {
  const [role, setRole] = useState<Role>(member.role);
  const [status, setStatus] = useState<Status>(member.status);
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !busy) close();
    }}>
      <div role="dialog" aria-modal="true" aria-labelledby="edit-member-title" className="glass-overlay w-full max-w-md rounded-2xl p-5 text-foreground shadow-2xl sm:p-7">
        <div className="mb-5 flex items-start justify-between">
          <div><h2 id="edit-member-title" className="text-lg font-extrabold">Update team member</h2><p className="mt-1 text-xs text-muted-foreground">{member.fullName}</p></div>
          <button type="button" onClick={close} disabled={busy} aria-label="Close dialog" className="rounded-lg p-2 text-muted-foreground hover:bg-muted"><X size={18} /></button>
        </div>
        <div className="space-y-4">
          <SelectInput label="Kitchen role" value={role} onChange={(event) => setRole(event.target.value as Role)} options={roles} />
          <SelectInput label="Membership status" value={status} onChange={(event) => setStatus(event.target.value as Status)} options={[
            { value: "ACTIVE", label: "Active" }, { value: "INACTIVE", label: "Inactive" },
          ]} />
          <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
            <button type="button" onClick={close} disabled={busy} className="rounded-xl border border-border px-4 py-2.5 text-xs font-bold hover:bg-muted">Cancel</button>
            <button type="button" disabled={busy} onClick={() => save({ role, status })} className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-extrabold text-primary-foreground disabled:opacity-60">
              {busy && <LoaderCircle size={15} className="animate-spin" />}Save changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function KitchenStaff() {
  const { toast } = useToast();
  const [kitchens, setKitchens] = useState<Kitchen[]>([]);
  const [kitchenId, setKitchenId] = useState("");
  const [members, setMembers] = useState<Member[]>([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loadingKitchens, setLoadingKitchens] = useState(true);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState<Member | null>(null);
  const [pageError, setPageError] = useState("");

  const loadKitchens = useCallback(async () => {
    setLoadingKitchens(true);
    setPageError("");
    try {
      const result = await getApi<Kitchen[]>("/api/kitchen/my");
      const owned = result || [];
      setKitchens(owned);
      setKitchenId((current) => owned.some((item) => String(item.id) === current)
        ? current : owned.length ? String(owned[0].id) : "");
    } catch (error) {
      setPageError(getError(error));
      toast("error", "Could not load kitchens", getError(error));
    } finally {
      setLoadingKitchens(false);
    }
  }, [toast]);

  const loadMembers = useCallback(async () => {
    if (!kitchenId) { setMembers([]); return; }
    setLoadingMembers(true);
    setPageError("");
    try {
      const result = await getApi<Member[]>("/api/kitchen/" + kitchenId + "/members");
      setMembers(result || []);
    } catch (error) {
      setMembers([]);
      setPageError(getError(error));
      toast("error", "Could not load staff", getError(error));
    } finally {
      setLoadingMembers(false);
    }
  }, [kitchenId, toast]);

  useEffect(() => { void loadKitchens(); }, [loadKitchens]);
  useEffect(() => { void loadMembers(); }, [loadMembers]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return members.filter((member) => {
      const matchText = !term || member.fullName?.toLowerCase().includes(term) ||
        member.email?.toLowerCase().includes(term) || member.phone?.toLowerCase().includes(term);
      return matchText && (roleFilter === "ALL" || member.role === roleFilter) &&
        (statusFilter === "ALL" || member.status === statusFilter);
    });
  }, [members, search, roleFilter, statusFilter]);

  const activeCount = members.filter((member) => member.status === "ACTIVE").length;
  const inactiveCount = members.length - activeCount;
  const managerCount = members.filter((member) => member.role === "KITCHEN_MANAGER").length;
  const selectedKitchen = kitchens.find((item) => String(item.id) === kitchenId);

  async function addMember(payload: CreatePayload) {
    if (!kitchenId) return;
    setBusy(true);
    try {
      await postApi<Member, CreatePayload>("/api/kitchen/" + kitchenId + "/members", payload);
      toast("success", "Staff member added", "The kitchen member has been created.");
      setShowAdd(false);
      await loadMembers();
    } catch (error) {
      toast("error", "Could not add staff member", getError(error));
    } finally { setBusy(false); }
  }

  async function updateMember(payload: UpdatePayload) {
    if (!kitchenId || !editing) return;
    setBusy(true);
    try {
      await patchApi<Member, UpdatePayload>("/api/kitchen/" + kitchenId + "/members/" + editing.id, payload);
      toast("success", "Staff details updated");
      setEditing(null);
      await loadMembers();
    } catch (error) {
      toast("error", "Could not update staff member", getError(error));
    } finally { setBusy(false); }
  }

  return (
    <div className="space-y-7">
      <SectionHeading eyebrow="Kitchen management" title="Staff management" description="Add team members, assign kitchen responsibilities and manage their membership status."
        action={<button type="button" onClick={() => setShowAdd(true)} disabled={!kitchenId || loadingKitchens} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-xs font-extrabold text-primary-foreground shadow-sm transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"><UserPlus size={16} />Add staff member</button>} />
      {loadingKitchens ? (
        <GlassCard className="flex items-center justify-center gap-3 py-12"><LoaderCircle className="animate-spin text-primary" size={20} /><span className="text-sm text-muted-foreground">Loading your kitchens...</span></GlassCard>
      ) : kitchens.length === 0 ? (
        <GlassCard className="py-12 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Users size={25} /></div>
          <h3 className="mt-4 text-base font-extrabold">No kitchen found</h3>
          <p className="mx-auto mt-2 max-w-md text-xs leading-5 text-muted-foreground">Create your kitchen first. Once it is available in your account, you can add and manage its staff here.</p>
        </GlassCard>
      ) : (
        <>
          {kitchens.length > 1 && <GlassCard padding="md"><div className="max-w-md"><SelectInput label="Select kitchen" value={kitchenId} onChange={(event) => setKitchenId(event.target.value)} options={kitchens.map((item) => ({ value: String(item.id), label: item.kitchenName || "Kitchen #" + item.id }))} /></div></GlassCard>}
          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: "Total members", value: members.length, icon: Users },
              { label: "Active members", value: activeCount, icon: UserCheck },
              { label: "Inactive members", value: inactiveCount, icon: UserX },
              { label: "Kitchen managers", value: managerCount, icon: ShieldCheck },
            ].map(({ label, value, icon: Icon }) => <GlassCard key={label} padding="md"><div className="flex items-center justify-between"><span className="text-xs font-semibold text-muted-foreground">{label}</span><span className="rounded-xl bg-primary/10 p-2.5 text-primary"><Icon size={18} /></span></div><p className="mt-3 text-2xl font-extrabold text-foreground">{value}</p></GlassCard>)}
          </section>
          <GlassCard padding="md">
            <div className="mb-5 flex flex-col gap-3">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <div><h3 className="text-sm font-extrabold text-foreground">{selectedKitchen?.kitchenName || "Kitchen team"}</h3><p className="mt-1 text-xs text-muted-foreground">{members.length} team {members.length === 1 ? "member" : "members"}</p></div>
                <button type="button" onClick={() => void loadMembers()} disabled={loadingMembers} className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-border px-3 py-2 text-xs font-bold text-foreground hover:bg-muted disabled:opacity-50"><RefreshCw size={14} className={loadingMembers ? "animate-spin" : ""} />Refresh</button>
              </div>
              <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_190px_170px]">
                <SearchInput aria-label="Search staff" placeholder="Search name, email or mobile..." value={search} onChange={(event) => setSearch(event.target.value)} />
                <SelectInput aria-label="Filter by role" value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)} options={[{ value: "ALL", label: "All roles" }, ...roles]} />
                <SelectInput aria-label="Filter by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} options={statuses} />
              </div>
            </div>
            {pageError && <div role="alert" className="mb-4 rounded-xl border border-destructive/20 bg-destructive/5 px-3 py-2 text-xs text-destructive">{pageError}</div>}
            {loadingMembers ? (
              <div className="flex items-center justify-center gap-2 py-12 text-xs text-muted-foreground"><LoaderCircle size={17} className="animate-spin" />Loading team members...</div>
            ) : filtered.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border px-4 py-12 text-center">
                <Search size={22} className="mx-auto text-muted-foreground" />
                <p className="mt-3 text-sm font-bold text-foreground">{members.length === 0 ? "No staff members yet" : "No matching members"}</p>
                <p className="mt-1 text-xs text-muted-foreground">{members.length === 0 ? "Add your first kitchen team member to get started." : "Try changing your search or filters."}</p>
              </div>
            ) : (
              <div className="space-y-3">
                {filtered.map((member) => (
                  <div key={member.id} className="flex flex-col gap-4 rounded-2xl border border-border bg-background/55 p-4 transition hover:border-primary/30 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-sm font-extrabold text-primary">{member.fullName?.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "ST"}</div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2"><p className="truncate text-sm font-extrabold text-foreground">{member.fullName}</p><span className={member.status === "ACTIVE" ? "rounded-full bg-emerald-500/10 px-2 py-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300" : "rounded-full bg-muted px-2 py-1 text-[10px] font-bold text-muted-foreground"}>{member.status === "ACTIVE" ? "Active" : "Inactive"}</span></div>
                        <div className="mt-2 flex flex-col gap-1.5 text-[11px] text-muted-foreground sm:flex-row sm:flex-wrap sm:gap-x-4">
                          {member.email && <span className="flex min-w-0 items-center gap-1.5"><Mail size={12} /><span className="truncate">{member.email}</span></span>}
                          {member.phone && <span className="flex items-center gap-1.5"><Phone size={12} />{member.phone}</span>}
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] text-muted-foreground"><span className="rounded-lg border border-border px-2 py-1 font-semibold">{member.role === "KITCHEN_MANAGER" ? "Kitchen Manager" : "Kitchen Staff"}</span><span>Added {dateLabel(member.createdAt)}</span></div>
                      </div>
                    </div>
                    <button type="button" onClick={() => setEditing(member)} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-border px-3 py-2.5 text-xs font-bold text-foreground transition hover:border-primary/40 hover:bg-primary/5"><Pencil size={14} />Manage member</button>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>
        </>
      )}
      {showAdd && <AddMemberDialog close={() => setShowAdd(false)} save={addMember} busy={busy} />}
      {editing && <EditMemberDialog member={editing} close={() => setEditing(null)} save={updateMember} busy={busy} />}
    </div>
  );
}
