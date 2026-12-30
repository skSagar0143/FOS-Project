import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { SafeAreaView } from "react-native-safe-area-context";
import { apiClient, deleteApi, getApi, getApiErrorMessage, postApi, putApi } from "@/services/api";

interface Category { id: number; name: string; }
interface FoodItem { id: number; name: string; description?: string; categoryId: number; categoryName?: string; price: number; imageUrl?: string; vegetarian: boolean; preparationTimeMinutes?: number; displayOrder: number; available: boolean; active: boolean; }
interface FoodPayload { name: string; description: string; categoryId: number; price: number; imageUrl: string; vegetarian: boolean; preparationTimeMinutes: number; displayOrder: number; available: boolean; active: boolean; }
interface Kitchen { id: number; }
interface FileUploadResponse { fileName: string; fileUrl: string; message: string; }

export default function KitchenMenuScreen() {
  const client = useQueryClient();
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [vegetarian, setVegetarian] = useState(false);
  const [prep, setPrep] = useState("25");
  const [message, setMessage] = useState("");
  const [editingItemId, setEditingItemId] = useState<number | null>(null);
  const [imageUrl, setImageUrl] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [categoryName, setCategoryName] = useState("");
  const kitchens = useQuery({ queryKey: ["mobile", "accessible-kitchens"], queryFn: () => getApi<Kitchen[]>("/kitchen/accessible") });
  const kitchenId = kitchens.data?.[0]?.id;
  const categories = useQuery({ queryKey: ["mobile", "kitchen-categories"], queryFn: () => getApi<Category[]>("/menu/categories") });
  const items = useQuery({ queryKey: ["mobile", "kitchen-menu-items"], queryFn: () => getApi<FoodItem[]>("/menu/items") });
  const createCategory = useMutation({
    mutationFn: () => postApi<Category, { name: string; description: string; displayOrder: number; active: boolean }>("/menu/categories", { name: categoryName.trim(), description: "", displayOrder: 0, active: true }),
    onSuccess: async () => { setCategoryName(""); setMessage("Category created."); await client.invalidateQueries({ queryKey: ["mobile", "kitchen-categories"] }); },
    onError: (error) => setMessage(getApiErrorMessage(error)),
  });
  const create = useMutation({
    mutationFn: (payload: FoodPayload) => postApi<FoodItem, FoodPayload>("/menu/items", payload),
    onSuccess: async () => { setName(""); setPrice(""); setDescription(""); setImageUrl(""); setEditingItemId(null); setMessage("Food item created."); await client.invalidateQueries({ queryKey: ["mobile", "kitchen-menu-items"] }); },
    onError: (error) => setMessage(getApiErrorMessage(error)),
  });
  const updateItem = useMutation({
    mutationFn: (payload: FoodPayload) => putApi<FoodItem, FoodPayload>(`/menu/items/${editingItemId}`, payload),
    onSuccess: async () => { setName(""); setPrice(""); setDescription(""); setImageUrl(""); setEditingItemId(null); setMessage("Food item updated."); await client.invalidateQueries({ queryKey: ["mobile", "kitchen-menu-items"] }); },
    onError: (error) => setMessage(getApiErrorMessage(error)),
  });
  const update = useMutation({
    mutationFn: (item: FoodItem) => putApi<FoodItem, FoodPayload>(`/menu/items/${item.id}`, {
      name: item.name, description: item.description || "", categoryId: item.categoryId, price: item.price,
      imageUrl: item.imageUrl || "", vegetarian: item.vegetarian, preparationTimeMinutes: item.preparationTimeMinutes || 25,
      displayOrder: item.displayOrder || 0, available: !item.available, active: item.active,
    }),
    onSuccess: async () => { await client.invalidateQueries({ queryKey: ["mobile", "kitchen-menu-items"] }); },
    onError: (error) => setMessage(getApiErrorMessage(error)),
  });
  const remove = useMutation({
    mutationFn: (id: number) => deleteApi<void>(`/menu/items/${id}`),
    onSuccess: async () => { await client.invalidateQueries({ queryKey: ["mobile", "kitchen-menu-items"] }); },
    onError: (error) => setMessage(getApiErrorMessage(error)),
  });

  async function chooseImage() {
    if (!kitchenId) { setMessage("Kitchen could not be loaded."); return; }
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) { setMessage("Allow photo library access to upload a food image."); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [4, 3], quality: 0.82 });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    const form = new FormData();
    form.append("file", {
      uri: asset.uri,
      name: asset.fileName || `food-item-${Date.now()}.jpg`,
      type: asset.mimeType || "image/jpeg",
    } as unknown as Blob);
    setUploadingImage(true);
    try {
      const response = await apiClient.post<FileUploadResponse>(`/files/food-image?kitchenId=${kitchenId}`, form, { headers: { "Content-Type": "multipart/form-data" } });
      setImageUrl(response.data.fileUrl);
      setMessage("Food image uploaded.");
    } catch (error) {
      setMessage(getApiErrorMessage(error, "Image upload failed."));
    } finally {
      setUploadingImage(false);
    }
  }

  function submit() {
    const selected = categoryId ?? categories.data?.[0]?.id;
    if (!name.trim() || !selected || !Number(price) || Number(price) <= 0) {
      setMessage("Enter item name, valid price and select a category.");
      return;
    }
    const payload: FoodPayload = { name: name.trim(), description: description.trim(), categoryId: selected, price: Number(price), imageUrl, vegetarian, preparationTimeMinutes: Number(prep) || 25, displayOrder: 0, available: true, active: true };
    if (editingItemId) updateItem.mutate(payload);
    else create.mutate(payload);
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.title}>Menu management</Text></View>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.form}>
          <Text style={styles.section}>{editingItemId ? "Edit food item" : "Add food item"}</Text>
          <Text style={styles.label}>Food categories</Text>
          <View style={styles.categoryCreate}><TextInput value={categoryName} onChangeText={setCategoryName} placeholder="New category name" placeholderTextColor="#94A3B8" style={[styles.input, { flex: 1 }]} /><Pressable disabled={!categoryName.trim() || createCategory.isPending} onPress={() => createCategory.mutate()} style={styles.categoryButton}><Text style={styles.categoryButtonText}>Add</Text></Pressable></View>
          <Field label="Food name" value={name} onChangeText={setName} />
          <Field label="Price (₹)" value={price} onChangeText={setPrice} keyboardType="decimal-pad" />
          <Field label="Description" value={description} onChangeText={setDescription} />
          <Field label="Preparation time (minutes)" value={prep} onChangeText={setPrep} keyboardType="number-pad" />
          <Text style={styles.label}>Category</Text>
          <View style={styles.chips}>{categories.data?.map((category) => <Pressable key={category.id} onPress={() => setCategoryId(category.id)} style={[styles.chip, (categoryId ?? categories.data?.[0]?.id) === category.id && styles.chipActive]}><Text style={[styles.chipText, (categoryId ?? categories.data?.[0]?.id) === category.id && styles.chipTextActive]}>{category.name}</Text></Pressable>)}</View>
          <View style={styles.switchRow}><Text style={styles.label}>Vegetarian item</Text><Switch value={vegetarian} onValueChange={setVegetarian} trackColor={{ true: "#16A34A" }} /></View>
          <Text style={styles.label}>Food image</Text>
          <View style={styles.imageRow}>{imageUrl ? <Image source={{ uri: imageUrl }} style={styles.preview} /> : <View style={styles.previewFallback}><Text style={styles.itemMeta}>No image selected</Text></View>}<Pressable disabled={uploadingImage || !kitchenId} onPress={chooseImage} style={styles.categoryButton}>{uploadingImage ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.categoryButtonText}>Choose image</Text>}</Pressable></View>
          <Pressable disabled={create.isPending || updateItem.isPending} onPress={submit} style={styles.primary}>{create.isPending || updateItem.isPending ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryText}>{editingItemId ? "Save food item" : "Create food item"}</Text>}</Pressable>
          {editingItemId ? <Pressable onPress={() => { setEditingItemId(null); setName(""); setPrice(""); setDescription(""); setImageUrl(""); }} style={styles.cancel}><Text style={styles.cancelText}>Cancel editing</Text></Pressable> : null}
          {!!message && <Text style={styles.message}>{message}</Text>}
        </View>
        <Text style={styles.section}>Existing food items ({items.data?.length || 0})</Text>
        {items.isLoading || categories.isLoading ? <ActivityIndicator color="#EA580C" /> : null}
        {(items.error || categories.error) ? <Text style={styles.error}>{getApiErrorMessage(items.error || categories.error)}</Text> : null}
        {items.data?.map((item) => (
          <View key={item.id} style={styles.item}>
            <View style={{ flex: 1 }}><Text style={styles.itemName}>{item.name}</Text><Text style={styles.itemMeta}>₹{Number(item.price).toFixed(2)} · {item.categoryName || "Uncategorised"} · {item.vegetarian ? "Veg" : "Non-veg"}</Text></View>
            <View style={styles.switchCol}><Text style={styles.itemMeta}>{item.available ? "Available" : "Unavailable"}</Text><Switch value={item.available} onValueChange={() => update.mutate(item)} trackColor={{ true: "#16A34A" }} /></View>
            <View style={styles.itemActions}><Pressable onPress={() => { setEditingItemId(item.id); setName(item.name); setPrice(String(item.price)); setDescription(item.description || ""); setCategoryId(item.categoryId); setVegetarian(item.vegetarian); setPrep(String(item.preparationTimeMinutes || 25)); setImageUrl(item.imageUrl || ""); }}><Text style={styles.edit}>Edit</Text></Pressable><Pressable onPress={() => remove.mutate(item.id)}><Text style={styles.delete}>Delete</Text></Pressable></View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
function Field({ label, value, onChangeText, keyboardType }: { label: string; value: string; onChangeText: (value: string) => void; keyboardType?: "default" | "decimal-pad" | "number-pad" }) {
  return <View style={styles.field}><Text style={styles.label}>{label}</Text><TextInput value={value} onChangeText={onChangeText} keyboardType={keyboardType || "default"} placeholder={label} placeholderTextColor="#94A3B8" style={styles.input} /></View>;
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F8FAFC" },
  header: { flexDirection: "row", alignItems: "center", gap: 12, padding: 18, backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderColor: "#E2E8F0" },
  back: { width: 38, height: 38, borderRadius: 12, backgroundColor: "#FFF7ED", alignItems: "center", justifyContent: "center" },
  backText: { color: "#C2410C", fontSize: 30, lineHeight: 33 },
  title: { color: "#0F172A", fontSize: 19, fontWeight: "900" },
  content: { padding: 18, paddingBottom: 42, gap: 13 },
  form: { backgroundColor: "#FFFFFF", borderRadius: 16, borderWidth: 1, borderColor: "#E2E8F0", padding: 15 },
  section: { color: "#0F172A", fontSize: 17, fontWeight: "900", marginBottom: 10 },
  field: { marginTop: 8 },
  label: { color: "#334155", fontSize: 11, fontWeight: "800", marginBottom: 6 },
  input: { height: 43, borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 10, paddingHorizontal: 11, color: "#0F172A", backgroundColor: "#F8FAFC", fontSize: 13 },
  categoryCreate: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 },
  categoryButton: { backgroundColor: "#EA580C", paddingHorizontal: 13, height: 42, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  categoryButtonText: { color: "#FFFFFF", fontWeight: "900", fontSize: 11 },
  imageRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  preview: { width: 74, height: 60, borderRadius: 10 },
  previewFallback: { width: 74, height: 60, borderRadius: 10, backgroundColor: "#F1F5F9", alignItems: "center", justifyContent: "center" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  chip: { paddingHorizontal: 11, paddingVertical: 8, borderRadius: 10, backgroundColor: "#F1F5F9" },
  chipActive: { backgroundColor: "#EA580C" },
  chipText: { color: "#475569", fontWeight: "700", fontSize: 10 },
  chipTextActive: { color: "#FFFFFF" },
  switchRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 10 },
  primary: { backgroundColor: "#EA580C", borderRadius: 11, height: 46, alignItems: "center", justifyContent: "center", marginTop: 13 },
  primaryText: { color: "#FFFFFF", fontWeight: "900", fontSize: 12 },
  message: { color: "#C2410C", fontSize: 11, marginTop: 10 },
  item: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#FFFFFF", borderRadius: 14, padding: 13, borderWidth: 1, borderColor: "#E2E8F0" },
  itemName: { color: "#0F172A", fontWeight: "900", fontSize: 13 },
  itemMeta: { color: "#64748B", fontSize: 10, marginTop: 4 },
  switchCol: { alignItems: "center" },
  itemActions: { flexDirection: "row", gap: 8, marginTop: 8 },
  edit: { color: "#C2410C", fontSize: 10, fontWeight: "900" },
  cancel: { alignItems: "center", padding: 9, marginTop: 3 },
  cancelText: { color: "#64748B", fontSize: 10, fontWeight: "800" },
  delete: { color: "#B91C1C", fontSize: 10, fontWeight: "900" },
  error: { color: "#B91C1C", fontSize: 12 },
});