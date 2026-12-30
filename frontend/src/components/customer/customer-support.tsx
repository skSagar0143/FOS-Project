"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { LifeBuoy, LoaderCircle, RefreshCw, Send } from "lucide-react";
import { GlassCard } from "@/components/common/glass-card";
import { SectionHeading } from "@/components/common/section-heading";
import { getApi, postApi } from "@/services/api";
import { useToast } from "@/providers/toast-provider";
import { useAuthStore } from "@/stores/auth-store";
import { SelectInput, TextArea, TextInput } from "@/components/form";

type Ticket = {
  id: number;
  ticketNumber: string;
  subject: string;
  category: string;
  description: string;
  adminResponse?: string | null;
  status: string;
  priority: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string | null;
};
type Page<T> = { content: T[]; totalPages: number; number: number };
function message(error: unknown) {
  return error instanceof Error ? error.message : "Please try again.";
}

export function CustomerSupportPage() {
  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.accessToken);
  const ready = useAuthStore((state) => state.isSessionReady);
  const { toast } = useToast();
  const [tickets, setTickets] = useState<Page<Ticket> | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("ORDER");
  const [description, setDescription] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setTickets(await getApi<Page<Ticket>>("/support/tickets/mine?page=0&size=30"));
    } catch (error) {
      toast("error", "Could not load support requests", message(error));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    if (!ready) return;
    if (!token || user?.role !== "CUSTOMER") {
      window.location.replace("/auth/login?next=%2Fsupport");
      return;
    }
    void load();
  }, [ready, token, user, load]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!subject.trim() || !description.trim()) return;
    setSaving(true);
    try {
      await postApi<Ticket>("/support/tickets", {
        subject: subject.trim(),
        category,
        description: description.trim(),
      });
      setSubject("");
      setCategory("ORDER");
      setDescription("");
      toast("success", "Support request submitted", "Your ticket has been created.");
      await load();
    } catch (error) {
      toast("error", "Could not submit support request", message(error));
    } finally {
      setSaving(false);
    }
  }

  if (!ready || loading) return <GlassCard className="flex min-h-48 items-center justify-center"><LoaderCircle className="size-6 animate-spin text-primary" /></GlassCard>;

  return (
    <div className="space-y-6">
      <SectionHeading eyebrow="We're here to help" title="Customer support" description="Create a support request and track responses from the team." action={<button onClick={() => void load()} className="rounded-lg border border-border p-2 text-foreground" aria-label="Refresh support tickets"><RefreshCw className="size-4" /></button>} />
      <GlassCard padding="lg" className="space-y-4">
        <div><h2 className="font-extrabold text-foreground">Create a new ticket</h2><p className="mt-1 text-xs text-muted-foreground">Please include enough detail so the team can help quickly.</p></div>
        <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
          <TextInput label="Subject" value={subject} onChange={(event) => setSubject(event.target.value)} required maxLength={160} placeholder="Briefly describe the issue" />
          <SelectInput label="Category" value={category} onChange={(event) => setCategory(event.target.value)} options={[{value:"ORDER",label:"Order"},{value:"PAYMENT",label:"Payment"},{value:"DELIVERY",label:"Delivery"},{value:"REFUND",label:"Refund"},{value:"ACCOUNT",label:"Account"},{value:"OTHER",label:"Other"}]} />
          <div className="sm:col-span-2"><TextArea label="Description" value={description} onChange={(event) => setDescription(event.target.value)} required rows={4} maxLength={4000} placeholder="Tell us what happened and what you need help with..." /></div>
          <div className="flex justify-end sm:col-span-2"><button disabled={saving || !subject.trim() || !description.trim()} className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-xs font-extrabold text-primary-foreground disabled:opacity-50">{saving ? <LoaderCircle className="size-4 animate-spin" /> : <Send className="size-4" />} Submit ticket</button></div>
        </form>
      </GlassCard>
      <div className="space-y-3">
        <h2 className="font-extrabold text-foreground">Your support requests</h2>
        {!tickets?.content?.length ? (
          <GlassCard padding="lg" className="py-10 text-center"><LifeBuoy className="mx-auto size-8 text-muted-foreground" /><p className="mt-3 font-bold text-foreground">No support tickets yet</p><p className="mt-1 text-sm text-muted-foreground">Your submitted requests will appear here.</p></GlassCard>
        ) : tickets.content.map((ticket) => (
          <GlassCard key={ticket.id} padding="lg">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0"><p className="text-[11px] font-bold text-primary">{ticket.ticketNumber} · {ticket.category}</p><h3 className="mt-1 font-extrabold text-foreground">{ticket.subject}</h3><p className="mt-1 text-xs text-muted-foreground">Submitted {new Date(ticket.createdAt).toLocaleString("en-IN")}</p></div>
              <div className="flex gap-2"><span className="rounded-full bg-primary/10 px-3 py-1 text-[10px] font-extrabold text-primary">{ticket.status.replaceAll("_", " ")}</span><span className="rounded-full bg-muted px-3 py-1 text-[10px] font-bold text-muted-foreground">{ticket.priority}</span></div>
            </div>
            <p className="mt-3 whitespace-pre-wrap text-sm text-muted-foreground">{ticket.description}</p>
            {ticket.adminResponse && <div className="mt-4 rounded-xl border border-primary/20 bg-primary/5 p-3"><p className="text-xs font-extrabold text-foreground">Support response</p><p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{ticket.adminResponse}</p></div>}
          </GlassCard>
        ))}
      </div>
    </div>
  );
}
