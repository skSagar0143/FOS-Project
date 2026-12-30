"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Star, Trash2, RefreshCw, X, Pencil } from "lucide-react";
import { GlassCard } from "@/components/common/glass-card";
import { SectionHeading } from "@/components/common/section-heading";
import { getApi, putApi, deleteApi } from "@/services/api";
import { useToast } from "@/providers/toast-provider";
import { useAuthStore } from "@/stores/auth-store";

type Review = {
  id: number;
  orderId: number;
  kitchenName: string;
  foodItemId?: number | null;
  foodItemName?: string | null;
  rating: number;
  comment?: string | null;
  createdAt: string;
};
type Page<T> = { content: T[]; totalPages: number; number: number };

export function CustomerReviewsPage() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.accessToken);
  const ready = useAuthStore((state) => state.isSessionReady);
  const { toast } = useToast();
  const [data, setData] = useState<Page<Review> | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<number | null>(null);
  const [editing, setEditing] = useState<Review | null>(null);
  const [editRating, setEditRating] = useState("5");
  const [editComment, setEditComment] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await getApi<Page<Review>>("/reviews/my-reviews?page=0&size=50"));
    } catch (error) {
      toast("error", "Could not load reviews", error instanceof Error ? error.message : "Please try again.");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    if (ready && (!token || user?.role !== "CUSTOMER")) {
      router.replace("/auth/login?next=%2Freviews");
    } else if (ready && token && user?.role === "CUSTOMER") {
      void load();
    }
  }, [ready, token, user, router, load]);

  function openEditor(review: Review) {
    setEditing(review);
    setEditRating(String(review.rating));
    setEditComment(review.comment || "");
  }

  async function saveUpdate() {
    if (!editing) return;
    const rating = Number(editRating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      toast("error", "Rating must be between 1 and 5");
      return;
    }
    setBusy(editing.id);
    try {
      const endpoint = editing.foodItemId != null ? "/reviews/food-item/" : "/reviews/kitchen/";
      await putApi(endpoint + editing.id, { rating, comment: editComment.trim() || null });
      setEditing(null);
      toast("success", "Review updated");
      await load();
    } catch (error) {
      toast("error", "Could not update review", error instanceof Error ? error.message : "Please try again.");
    } finally {
      setBusy(null);
    }
  }

  async function remove(review: Review) {
    if (!window.confirm("Delete this review?")) return;
    setBusy(review.id);
    try {
      const endpoint = review.foodItemId != null ? "/reviews/food-item/" : "/reviews/kitchen/";
      await deleteApi(endpoint + review.id);
      toast("success", "Review deleted");
      await load();
    } catch (error) {
      toast("error", "Could not delete review", error instanceof Error ? error.message : "Please try again.");
    } finally {
      setBusy(null);
    }
  }

  if (!ready || loading) {
    return <GlassCard className="flex min-h-48 items-center justify-center"><LoaderCircle className="size-6 animate-spin text-primary" /></GlassCard>;
  }

  return (
    <div className="space-y-5">
      <SectionHeading
        eyebrow="Your feedback"
        title="My reviews"
        description="Manage the ratings and comments you have shared."
        action={<button onClick={() => void load()} className="rounded-lg border border-border p-2 text-foreground" aria-label="Refresh reviews"><RefreshCw className="size-4" /></button>}
      />
      {!data?.content?.length ? (
        <GlassCard padding="lg" className="py-12 text-center">
          <Star className="mx-auto size-8 text-muted-foreground" />
          <p className="mt-3 font-bold text-foreground">No reviews yet</p>
          <p className="mt-1 text-sm text-muted-foreground">After an order is delivered, you can rate the kitchen and dishes.</p>
        </GlassCard>
      ) : (
        <div className="space-y-3">
          {data.content.map((review) => (
            <GlassCard key={review.id} padding="lg">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-foreground">{review.foodItemName || review.kitchenName}</p>
                  <p className="mt-1 text-xs text-muted-foreground">Order #{review.orderId} · {new Date(review.createdAt).toLocaleDateString("en-IN")}</p>
                  <p className="mt-2 flex items-center gap-1 text-sm font-bold text-primary"><Star className="size-4 fill-current" /> {review.rating}/5</p>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{review.comment || "No comment added."}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button disabled={busy === review.id} onClick={() => openEditor(review)} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-bold text-foreground disabled:opacity-50"><Pencil className="size-3.5" /> Edit</button>
                  <button disabled={busy === review.id} onClick={() => void remove(review)} className="rounded-lg border border-destructive/30 p-2 text-destructive disabled:opacity-50" aria-label="Delete review"><Trash2 className="size-4" /></button>
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditing(null); }}>
          <div role="dialog" aria-modal="true" aria-labelledby="edit-review-title" className="w-full max-w-lg rounded-3xl border border-border bg-background p-5 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div><p className="text-xs font-bold uppercase tracking-wider text-primary">Your feedback</p><h2 id="edit-review-title" className="mt-1 text-lg font-extrabold text-foreground">Edit review</h2><p className="mt-1 text-xs text-muted-foreground">{editing.foodItemName || editing.kitchenName}</p></div>
              <button onClick={() => setEditing(null)} className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="Close edit review"><X className="size-5" /></button>
            </div>
            <div className="mt-5 space-y-4">
              <label className="block space-y-1.5"><span className="text-xs font-bold text-foreground">Rating</span><select value={editRating} onChange={(event) => setEditRating(event.target.value)} className="h-11 w-full rounded-xl border border-border bg-card px-3 text-sm text-foreground outline-none focus:border-primary">{[5,4,3,2,1].map((rating) => <option key={rating} value={rating}>{rating} - {rating === 5 ? "Excellent" : rating === 4 ? "Good" : rating === 3 ? "Average" : rating === 2 ? "Poor" : "Bad"}</option>)}</select></label>
              <label className="block space-y-1.5"><span className="text-xs font-bold text-foreground">Comment</span><textarea value={editComment} onChange={(event) => setEditComment(event.target.value)} maxLength={1000} rows={4} placeholder="Share your experience..." className="w-full resize-y rounded-xl border border-border bg-card px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary" /><span className="block text-right text-[10px] text-muted-foreground">{editComment.length}/1000</span></label>
            </div>
            <div className="mt-5 flex justify-end gap-2"><button onClick={() => setEditing(null)} className="rounded-xl border border-border px-4 py-2.5 text-xs font-bold text-foreground">Cancel</button><button disabled={busy === editing.id} onClick={() => void saveUpdate()} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-extrabold text-primary-foreground disabled:opacity-50">{busy === editing.id && <LoaderCircle className="size-4 animate-spin" />} Save review</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
