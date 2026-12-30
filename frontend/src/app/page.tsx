"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, SlidersHorizontal, Clock3, Leaf, Drumstick, UtensilsCrossed, RefreshCw, ShoppingBag, Plus, LoaderCircle } from "lucide-react";
import { PublicLayout } from "@/components/layout";
import { getApi } from "@/services/api";
import { useAuthStore } from "@/stores/auth-store";
import { postApi } from "@/services/api";
import { useToast } from "@/providers/toast-provider";

interface FoodCategory {
  id: number;
  name: string;
  description?: string | null;
  active: boolean;
}

interface FoodItem {
  id: number;
  name: string;
  description?: string | null;
  categoryId: number;
  categoryName: string;
  price: number;
  imageUrl?: string | null;
  vegetarian?: boolean;
  preparationTimeMinutes?: number | null;
  available: boolean;
  active: boolean;
}

const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

export default function Home() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const { toast } = useToast();
  const [addingItemId, setAddingItemId] = useState<number | null>(null);
  const [items, setItems] = useState<FoodItem[]>([]);
  const [categories, setCategories] = useState<FoodCategory[]>([]);
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<number | "all">("all");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let mounted = true;
    Promise.all([
      getApi<FoodItem[]>("/menu/items/available"),
      getApi<FoodCategory[]>("/menu/categories/active"),
    ]).then(([foodItems, foodCategories]) => {
      if (!mounted) return;
      setItems(foodItems || []);
      setCategories(foodCategories || []);
      setLoadError("");
    }).catch((error: unknown) => {
      if (!mounted) return;
      setLoadError(error instanceof Error ? error.message : "Unable to load the menu right now.");
    }).finally(() => {
      if (mounted) setLoading(false);
    });
    return () => { mounted = false; };
  }, []);

  async function addToCart(item: FoodItem) {
    if (!user) { router.push("/auth/login?next=%2F"); return; }
    if (user.role !== "CUSTOMER") { toast("info", "Customer account required", "Sign in with a customer account to place an order."); return; }
    setAddingItemId(item.id);
    try {
      await postApi("/customers/cart/items", { foodItemId: item.id, quantity: 1 });
      toast("success", "Added to cart", item.name + " has been added to your cart.");
    } catch (error) {
      toast("error", "Could not add item", error instanceof Error ? error.message : "Please try again.");
    } finally { setAddingItemId(null); }
  }
  const visibleItems = useMemo(() => {
    const search = query.trim().toLowerCase();
    return items.filter((item) => {
      const matchesCategory = activeCategory === "all" || item.categoryId === activeCategory;
      const matchesSearch = !search || [item.name, item.description || "", item.categoryName || ""]
        .some((value) => value.toLowerCase().includes(search));
      return matchesCategory && matchesSearch;
    });
  }, [items, query, activeCategory]);

  return (
    <PublicLayout>
      <main className="min-h-[75vh] pb-16">
        <section className="border-b border-border/70 bg-gradient-to-br from-primary/10 via-background to-secondary/10">
          <div className="mx-auto max-w-7xl px-4 py-9 sm:px-6 sm:py-12 lg:px-8">
            <div className="mx-auto max-w-3xl text-center">
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-card/80 px-3 py-1.5 text-xs font-bold text-primary">
                <UtensilsCrossed className="size-3.5" /> Freshly prepared, made to order
              </span>
              <h1 className="mt-4 text-3xl font-black tracking-tight text-foreground sm:text-4xl lg:text-5xl">
                What are you <span className="text-primary">craving today?</span>
              </h1>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">
                Explore our menu, find your favourite dishes, and order something delicious.
              </p>
              <div className="relative mx-auto mt-7 max-w-2xl">
                <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search food items, dishes or categories..."
                  aria-label="Search food items"
                  className="h-14 w-full rounded-2xl border border-border bg-card/95 pl-12 pr-4 text-sm font-medium text-foreground shadow-xl shadow-black/5 outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-4 focus:ring-primary/10"
                />
                <span className="pointer-events-none absolute right-4 top-1/2 hidden -translate-y-1/2 text-xs font-semibold text-muted-foreground sm:block">Search menu</span>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-xs font-semibold text-muted-foreground">
                <span className="inline-flex items-center gap-1.5"><Clock3 className="size-3.5 text-primary" /> Freshly prepared</span>
                <span className="size-1 rounded-full bg-border" />
                <span className="inline-flex items-center gap-1.5"><ShoppingBag className="size-3.5 text-primary" /> Easy ordering</span>
                <span className="size-1 rounded-full bg-border" />
                <span>{user ? "Welcome back, " + user.fullName.split(" ")[0] : "Browsing as a customer"}</span>
              </div>
            </div>
          </div>
        </section>

        <section id="menu" className="mx-auto max-w-7xl px-4 pt-9 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-primary">Our kitchen menu</p>
              <h2 className="mt-1 text-2xl font-black tracking-tight text-foreground sm:text-3xl">Explore food items</h2>
              <p className="mt-1 text-sm text-muted-foreground">Choose from freshly prepared dishes.</p>
            </div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground"><SlidersHorizontal className="size-4" /> {visibleItems.length} items found</div>
          </div>

          {categories.length > 0 && (
            <div className="mt-6 flex gap-2 overflow-x-auto pb-2">
              <button type="button" onClick={() => setActiveCategory("all")} className={"shrink-0 rounded-full px-4 py-2.5 text-xs font-extrabold transition " + (activeCategory === "all" ? "bg-primary text-primary-foreground shadow-md shadow-primary/20" : "border border-border bg-card text-foreground hover:border-primary/40")}>All items</button>
              {categories.map((category) => (
                <button key={category.id} type="button" onClick={() => setActiveCategory(category.id)} className={"shrink-0 rounded-full px-4 py-2.5 text-xs font-extrabold transition " + (activeCategory === category.id ? "bg-primary text-primary-foreground shadow-md shadow-primary/20" : "border border-border bg-card text-foreground hover:border-primary/40")}>{category.name}</button>
              ))}
            </div>
          )}

          {loading ? (
            <div className="grid gap-5 pt-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, index) => <div key={index} className="h-72 animate-pulse rounded-2xl border border-border bg-card/70" />)}
            </div>
          ) : loadError ? (
            <div className="mt-7 rounded-2xl border border-destructive/20 bg-destructive/5 px-5 py-8 text-center">
              <p className="font-bold text-foreground">We couldn't load the menu.</p>
              <p className="mt-1 text-sm text-muted-foreground">{loadError}</p>
              <button type="button" onClick={() => window.location.reload()} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-extrabold text-primary-foreground"><RefreshCw className="size-4" /> Try again</button>
            </div>
          ) : visibleItems.length === 0 ? (
            <div className="mt-7 rounded-2xl border border-dashed border-border bg-card/50 px-5 py-14 text-center">
              <Search className="mx-auto size-8 text-muted-foreground" />
              <p className="mt-3 font-bold text-foreground">{items.length === 0 ? "No food items available yet" : "No matching food items"}</p>
              <p className="mt-1 text-sm text-muted-foreground">{items.length === 0 ? "Food items added by the kitchen will appear here." : "Try another search term or category."}</p>
              {query && <button type="button" onClick={() => { setQuery(""); setActiveCategory("all"); }} className="mt-3 text-sm font-bold text-primary">Clear filters</button>}
            </div>
          ) : (
            <div className="grid gap-5 pt-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {visibleItems.map((item) => (
                <article key={item.id} className="group overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm transition duration-200 hover:-translate-y-1 hover:border-primary/30 hover:shadow-xl hover:shadow-black/5">
                  <div className="relative aspect-[4/3] overflow-hidden bg-gradient-to-br from-primary/10 via-muted to-secondary/10">
                    {item.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.imageUrl} alt={item.name} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                    ) : (
                      <div className="flex h-full items-center justify-center"><UtensilsCrossed className="size-12 text-primary/35" /></div>
                    )}
                    <span className="absolute left-3 top-3 rounded-full border border-border/60 bg-background/90 px-2.5 py-1 text-[10px] font-extrabold text-foreground backdrop-blur">{item.categoryName}</span>
                    <span className="absolute right-3 top-3 flex size-6 items-center justify-center rounded-md bg-background/95" title={item.vegetarian ? "Vegetarian" : "Non-vegetarian"}>
                      {item.vegetarian ? <Leaf className="size-3.5 text-green-600" /> : <Drumstick className="size-3.5 text-red-600" />}
                    </span>
                  </div>
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="line-clamp-1 text-base font-extrabold text-foreground">{item.name}</h3>
                      <span className="shrink-0 text-base font-black text-primary">{money.format(item.price)}</span>
                    </div>
                    <p className="mt-2 line-clamp-2 min-h-10 text-xs leading-5 text-muted-foreground">{item.description || "Freshly prepared with care in our kitchen."}</p>
                    <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground"><Clock3 className="size-3.5" /> {item.preparationTimeMinutes ? item.preparationTimeMinutes + " min" : "Made fresh"}</span>
                      {user?.role === "CUSTOMER" ? <button type="button" onClick={() => void addToCart(item)} disabled={addingItemId===item.id} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-[11px] font-extrabold text-primary-foreground transition hover:brightness-95 disabled:opacity-60">{addingItemId===item.id?<LoaderCircle className="size-3.5 animate-spin"/>:<Plus className="size-3.5"/>} Add to cart</button> : <Link href="/auth/login?next=%2F" className="rounded-lg bg-primary/10 px-3 py-2 text-[11px] font-extrabold text-primary transition hover:bg-primary hover:text-primary-foreground">Login to order</Link>}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </PublicLayout>
  );
}
