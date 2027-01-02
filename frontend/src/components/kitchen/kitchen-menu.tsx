"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import axios from "axios";
import { ImagePlus, LoaderCircle, Pencil, Plus, RefreshCw, Search, Tags, Trash2, Utensils, X } from "lucide-react";
import { GlassCard } from "@/components/common/glass-card";
import { SectionHeading } from "@/components/common/section-heading";
import { CheckboxInput, NumberInput, SearchInput, SelectInput, TextArea, TextInput } from "@/components/form";
import { deleteApi, getApi, postApi, putApi } from "@/services/api";
import { useToast } from "@/providers/toast-provider";
import { useAuthStore } from "@/stores/auth-store";

type Category = { id: number; name: string; description?: string; displayOrder: number; active: boolean };
type FoodItem = {
  id: number; name: string; description?: string; categoryId: number; categoryName: string;
  price: number; imageUrl?: string; vegetarian: boolean; preparationTimeMinutes?: number;
  displayOrder: number; available: boolean; active: boolean;
};
type CategoryPayload = { name: string; description: string; displayOrder: number; active: boolean };
type FoodPayload = {
  name: string; description: string; categoryId: number; price: number; imageUrl: string;
  vegetarian: boolean; preparationTimeMinutes: number | null; displayOrder: number;
  available: boolean; active: boolean;
};

function apiError(error: unknown) {
  if (axios.isAxiosError(error)) {
    const body = error.response?.data as { message?: string; detail?: string; error?: string } | undefined;
    return body?.message || body?.detail || body?.error || error.message || "Please try again.";
  }
  return error instanceof Error ? error.message : "Something went wrong.";
}
function currency(value: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(Number(value) || 0);
}

export function KitchenMenu({ initialTab = "items" }: { initialTab?: "items" | "categories" }) {
  const { toast } = useToast();
  const user = useAuthStore((state) => state.user);
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<FoodItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [activeTab, setActiveTab] = useState<"items" | "categories">(initialTab);
  const [editingItem, setEditingItem] = useState<FoodItem | null>(null);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [itemDialog, setItemDialog] = useState(false);
  const [categoryDialog, setCategoryDialog] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      // Load categories and items independently. A failed item request must not
      // leave the category selector empty when categories were loaded correctly.
      const [categoryResult, itemResult] = await Promise.allSettled([
        getApi<Category[]>("/menu/categories"),
        getApi<FoodItem[]>("/menu/items"),
      ]);

      if (categoryResult.status === "fulfilled") {
        setCategories(Array.isArray(categoryResult.value) ? categoryResult.value : []);
      } else {
        toast("error", "Could not load categories", apiError(categoryResult.reason));
      }

      if (itemResult.status === "fulfilled") {
        setItems(Array.isArray(itemResult.value) ? itemResult.value : []);
      } else {
        toast("error", "Could not load food items", apiError(itemResult.reason));
      }
    } finally { setLoading(false); }
  }, [toast]);

  useEffect(() => { void load(); }, [load]);

  const filteredItems = useMemo(() => items.filter((item) => {
    const term = search.trim().toLowerCase();
    return (!term || item.name.toLowerCase().includes(term) || item.description?.toLowerCase().includes(term))
      && (categoryFilter === "ALL" || String(item.categoryId) === categoryFilter);
  }), [items, search, categoryFilter]);

  async function saveCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload: CategoryPayload = {
      name: String(form.get("name") || "").trim(),
      description: String(form.get("description") || "").trim(),
      displayOrder: Number(form.get("displayOrder") || 0),
      active: form.get("active") === "on",
    };
    setSaving(true);
    try {
      if (editingCategory) await putApi<Category>(`/menu/categories/${editingCategory.id}`, payload);
      else await postApi<Category>("/menu/categories", payload);
      toast("success", editingCategory ? "Category updated" : "Category created");
      setCategoryDialog(false); setEditingCategory(null); await load();
    } catch (error) { toast("error", "Could not save category", apiError(error)); }
    finally { setSaving(false); }
  }

  async function saveItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload: FoodPayload = {
      name: String(form.get("name") || "").trim(),
      description: String(form.get("description") || "").trim(),
      categoryId: Number(form.get("categoryId")),
      price: Number(form.get("price")),
      imageUrl: String(form.get("imageUrl") || "").trim(),
      vegetarian: form.get("vegetarian") === "on",
      preparationTimeMinutes: form.get("preparationTimeMinutes") ? Number(form.get("preparationTimeMinutes")) : null,
      displayOrder: Number(form.get("displayOrder") || 0),
      available: form.get("available") === "on",
      active: form.get("active") === "on",
    };
    setSaving(true);
    try {
      if (editingItem) await putApi<FoodItem>(`/menu/items/${editingItem.id}`, payload);
      else await postApi<FoodItem>("/menu/items", payload);
      toast("success", editingItem ? "Food item updated" : "Food item created");
      setItemDialog(false); setEditingItem(null); await load();
    } catch (error) { toast("error", "Could not save food item", apiError(error)); }
    finally { setSaving(false); }
  }

  async function deactivateItem(item: FoodItem) {
    if (!window.confirm(`Deactivate "${item.name}"?`)) return;
    try {
      await deleteApi<void>(`/menu/items/${item.id}`);
      toast("success", "Food item deactivated");
      await load();
    } catch (error) { toast("error", "Could not deactivate item", apiError(error)); }
  }
  async function deactivateCategory(category: Category) {
    if (!window.confirm(`Deactivate category "${category.name}"?`)) return;
    try {
      await deleteApi<void>(`/menu/categories/${category.id}`);
      toast("success", "Category deactivated");
      await load();
    } catch (error) { toast("error", "Could not deactivate category", apiError(error)); }
  }

  return (
    <div className="space-y-6">
      <SectionHeading eyebrow="Kitchen management" title="Menu management" description="Maintain the dishes, categories, prices and availability shown to customers."
        action={<button type="button" onClick={() => { if (activeTab === "items") { setEditingItem(null); setItemDialog(true); } else { setEditingCategory(null); setCategoryDialog(true); } }} disabled={loading} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-xs font-extrabold text-primary-foreground sm:w-auto"><Plus size={15}/>{activeTab === "items" ? "Add food item" : "Add category"}</button>} />
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setActiveTab("items")} className={`rounded-xl px-4 py-2.5 text-xs font-bold ${activeTab === "items" ? "bg-primary text-primary-foreground" : "border border-border bg-card/70 text-foreground"}`}><Utensils size={14} className="mr-2 inline"/>Food items ({items.length})</button>
        <button type="button" onClick={() => setActiveTab("categories")} className={`rounded-xl px-4 py-2.5 text-xs font-bold ${activeTab === "categories" ? "bg-primary text-primary-foreground" : "border border-border bg-card/70 text-foreground"}`}><Tags size={14} className="mr-2 inline"/>Categories ({categories.length})</button>
        <button type="button" onClick={() => void load()} disabled={loading} className="ml-auto inline-flex items-center gap-2 rounded-xl border border-border px-3 py-2 text-xs font-bold text-foreground"><RefreshCw size={13} className={loading ? "animate-spin" : ""}/>Refresh</button>
      </div>
      {loading ? <GlassCard className="flex items-center justify-center gap-2 py-14 text-xs text-muted-foreground"><LoaderCircle size={18} className="animate-spin"/>Loading menu records...</GlassCard> : activeTab === "items" ? (
        <GlassCard padding="md">
          <div className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_220px]">
            <SearchInput aria-label="Search food items" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search food items..."/>
            <SelectInput aria-label="Filter category" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} options={[{value:"ALL",label:"All categories"}, ...categories.map((category) => ({value:String(category.id),label:category.name}))]}/>
          </div>
          {filteredItems.length === 0 ? <div className="py-12 text-center"><Search size={22} className="mx-auto text-muted-foreground"/><p className="mt-3 text-sm font-bold text-foreground">No food items found</p><p className="mt-1 text-xs text-muted-foreground">Add your first dish or change the filters.</p></div> : <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {filteredItems.map((item) => <article key={item.id} className="overflow-hidden rounded-2xl border border-border bg-background/55">
              {item.imageUrl ? <img src={item.imageUrl} alt={item.name} className="h-40 w-full object-cover" /> : <div className="flex h-32 items-center justify-center bg-muted/50"><ImagePlus size={28} className="text-muted-foreground"/></div>}
              <div className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2"><div className="min-w-0"><h3 className="truncate text-sm font-extrabold text-foreground">{item.name}</h3><p className="mt-1 text-[11px] text-muted-foreground">{item.categoryName}</p></div><span className={item.vegetarian ? "rounded-md bg-emerald-500/10 px-2 py-1 text-[9px] font-bold text-emerald-700 dark:text-emerald-300" : "rounded-md bg-red-500/10 px-2 py-1 text-[9px] font-bold text-red-700 dark:text-red-300"}>{item.vegetarian ? "VEG" : "NON-VEG"}</span></div>
                <p className="line-clamp-2 min-h-8 text-[11px] text-muted-foreground">{item.description || "No description added."}</p>
                <div className="flex items-center justify-between"><p className="text-base font-extrabold text-foreground">{currency(item.price)}</p><span className={item.active && item.available ? "text-[10px] font-bold text-emerald-600" : "text-[10px] font-bold text-muted-foreground"}>{item.active ? item.available ? "Available" : "Out of stock" : "Inactive"}</span></div>
                <div className="flex gap-2 border-t border-border pt-3"><button type="button" onClick={() => {setEditingItem(item);setItemDialog(true);}} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-border py-2 text-xs font-bold text-foreground hover:bg-muted"><Pencil size={13}/>Edit</button><button type="button" onClick={() => void deactivateItem(item)} disabled={!item.active} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-500/20 px-3 py-2 text-xs font-bold text-red-600 disabled:opacity-40"><Trash2 size={13}/>Deactivate</button></div>
              </div>
            </article>)}
          </div>}
        </GlassCard>
      ) : (
        <GlassCard padding="md">
          {categories.length === 0 ? <div className="py-12 text-center"><Tags size={22} className="mx-auto text-muted-foreground"/><p className="mt-3 text-sm font-bold text-foreground">No categories yet</p><p className="mt-1 text-xs text-muted-foreground">Create categories such as Main Course, Snacks or Beverages.</p></div> : <div className="space-y-2">
            {categories.map((category) => <div key={category.id} className="flex flex-col gap-3 rounded-xl border border-border bg-background/55 p-4 sm:flex-row sm:items-center sm:justify-between"><div className="min-w-0"><div className="flex items-center gap-2"><h3 className="text-sm font-bold text-foreground">{category.name}</h3><span className={category.active ? "rounded-full bg-emerald-500/10 px-2 py-1 text-[9px] font-bold text-emerald-700" : "rounded-full bg-muted px-2 py-1 text-[9px] font-bold text-muted-foreground"}>{category.active ? "Active" : "Inactive"}</span></div><p className="mt-1 text-xs text-muted-foreground">{category.description || "No description"} · Display order {category.displayOrder}</p></div><div className="flex gap-2"><button type="button" onClick={() => {setEditingCategory(category);setCategoryDialog(true);}} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-bold"><Pencil size={13}/>Edit</button><button type="button" onClick={() => void deactivateCategory(category)} disabled={!category.active} className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/20 px-3 py-2 text-xs font-bold text-red-600 disabled:opacity-40"><Trash2 size={13}/>Deactivate</button></div></div>)}
          </div>}
        </GlassCard>
      )}
      {categoryDialog && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-3 backdrop-blur-sm" onMouseDown={(event) => {if(event.target===event.currentTarget&&!saving){setCategoryDialog(false);setEditingCategory(null);}}}>
        <div role="dialog" aria-modal="true" className="glass-overlay w-full max-w-lg rounded-2xl p-5 text-foreground shadow-2xl sm:p-6">
          <div className="mb-5 flex items-center justify-between"><div><h2 className="text-lg font-extrabold">{editingCategory ? "Edit category" : "Create category"}</h2><p className="mt-1 text-xs text-muted-foreground">Organise your customer-facing menu.</p></div><button type="button" onClick={() => {setCategoryDialog(false);setEditingCategory(null);}} aria-label="Close"><X size={18}/></button></div>
          <form onSubmit={saveCategory} className="space-y-4"><TextInput name="name" label="Category name" defaultValue={editingCategory?.name || ""} required maxLength={100}/><TextArea name="description" label="Description" defaultValue={editingCategory?.description || ""} rows={3} maxLength={500}/><NumberInput name="displayOrder" label="Display order" defaultValue={editingCategory?.displayOrder ?? 0} min={0} step={1}/><CheckboxInput name="active" label="Category active" defaultChecked={editingCategory?.active ?? true}/><div className="flex justify-end gap-2 border-t border-border pt-4"><button type="button" onClick={() => {setCategoryDialog(false);setEditingCategory(null);}} className="rounded-xl border border-border px-4 py-2.5 text-xs font-bold">Cancel</button><button disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground">{saving&&<LoaderCircle size={14} className="animate-spin"/>}Save category</button></div></form>
        </div>
      </div>}
      {itemDialog && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-3 backdrop-blur-sm" onMouseDown={(event) => {if(event.target===event.currentTarget&&!saving){setItemDialog(false);setEditingItem(null);}}}>
        <div role="dialog" aria-modal="true" className="glass-overlay max-h-[94dvh] w-full max-w-2xl overflow-y-auto rounded-2xl p-5 text-foreground shadow-2xl sm:p-6">
          <div className="mb-5 flex items-center justify-between"><div><h2 className="text-lg font-extrabold">{editingItem ? "Edit food item" : "Add food item"}</h2><p className="mt-1 text-xs text-muted-foreground">Enter the dish details customers will see.</p></div><button type="button" onClick={() => {setItemDialog(false);setEditingItem(null);}} aria-label="Close"><X size={18}/></button></div>
          <form onSubmit={saveItem} className="grid gap-4 sm:grid-cols-2"><TextInput name="name" label="Food name" defaultValue={editingItem?.name || ""} required maxLength={150}/><SelectInput name="categoryId" label="Category" defaultValue={String(editingItem?.categoryId || "")} placeholder="Select category" options={categories.filter((category)=>category.active).map((category)=>({value:String(category.id),label:category.name}))} required/><NumberInput name="price" label="Price (₹)" defaultValue={editingItem?.price ?? ""} min={0.01} step="0.01" required/><NumberInput name="preparationTimeMinutes" label="Preparation time (minutes)" defaultValue={editingItem?.preparationTimeMinutes ?? ""} min={1} step={1}/><div className="sm:col-span-2"><TextArea name="description" label="Description" defaultValue={editingItem?.description || ""} rows={3} maxLength={1000}/></div><div className="sm:col-span-2"><TextInput name="imageUrl" label="Image URL" type="url" defaultValue={editingItem?.imageUrl || ""} placeholder="https://..."/></div><NumberInput name="displayOrder" label="Display order" defaultValue={editingItem?.displayOrder ?? 0} min={0} step={1}/><div className="flex flex-wrap gap-4 pt-6"><CheckboxInput name="vegetarian" label="Vegetarian" defaultChecked={editingItem?.vegetarian ?? false}/><CheckboxInput name="available" label="Available" defaultChecked={editingItem?.available ?? true}/><CheckboxInput name="active" label="Active" defaultChecked={editingItem?.active ?? true}/></div><div className="sm:col-span-2 flex justify-end gap-2 border-t border-border pt-4"><button type="button" onClick={() => {setItemDialog(false);setEditingItem(null);}} className="rounded-xl border border-border px-4 py-2.5 text-xs font-bold">Cancel</button><button disabled={saving||categories.filter((c)=>c.active).length===0} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground">{saving&&<LoaderCircle size={14} className="animate-spin"/>}Save food item</button></div></form>
        </div>
      </div>}
    </div>
  );
}
