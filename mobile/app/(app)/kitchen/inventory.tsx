import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getApi, getApiErrorMessage, postApi, putApi } from "@/services/api";

interface Kitchen { id: number; }
interface InventoryItem { id: number; name: string; unit: string; currentStock: number; lowStockThreshold: number; lowStock: boolean; notes?: string; }
interface Payload { name: string; unit: string; currentStock: number; lowStockThreshold: number; notes: string; }

export default function KitchenInventoryScreen() {
  const client = useQueryClient();
  const [name, setName] = useState("");
  const [unit, setUnit] = useState("kg");
  const [stock, setStock] = useState("0");
  const [threshold, setThreshold] = useState("1");
  const [notes, setNotes] = useState("");
  const [message, setMessage] = useState("");
  const kitchens = useQuery({ queryKey: ["mobile", "accessible-kitchens"], queryFn: () => getApi<Kitchen[]>("/kitchen/accessible") });
  const kitchenId = kitchens.data?.[0]?.id;
  const items = useQuery({ queryKey: ["mobile", "inventory", kitchenId], queryFn: () => getApi<InventoryItem[]>(`/kitchen/${kitchenId}/inventory`), enabled: Boolean(kitchenId) });
  const create = useMutation({
    mutationFn: (payload: Payload) => postApi<InventoryItem, Payload>(`/kitchen/${kitchenId}/inventory`, payload),
    onSuccess: async () => { setName(""); setMessage("Inventory item added."); await client.invalidateQueries({ queryKey: ["mobile", "inventory", kitchenId] }); },
    onError: (error) => setMessage(getApiErrorMessage(error)),
  });
  const adjust = useMutation({
    mutationFn: ({ item, delta }: { item: InventoryItem; delta: number }) => putApi<InventoryItem, Payload>(`/kitchen/${kitchenId}/inventory/${item.id}`, {
      name: item.name, unit: item.unit, currentStock: Math.max(0, Number(item.currentStock) + delta),
      lowStockThreshold: item.lowStockThreshold, notes: item.notes || "",
    }),
    onSuccess: async () => client.invalidateQueries({ queryKey: ["mobile", "inventory", kitchenId] }),
    onError: (error) => setMessage(getApiErrorMessage(error)),
  });
  const remove = useMutation({
    mutationFn: (id: number) => import("@/services/api").then(({ deleteApi }) => deleteApi<void>(`/kitchen/${kitchenId}/inventory/${id}`)),
    onSuccess: async () => client.invalidateQueries({ queryKey: ["mobile", "inventory", kitchenId] }),
    onError: (error) => setMessage(getApiErrorMessage(error)),
  });
  function submit() {
    if (!name.trim() || !unit.trim() || Number(stock) < 0 || Number(threshold) < 0) { setMessage("Enter valid inventory details."); return; }
    create.mutate({ name: name.trim(), unit: unit.trim(), currentStock: Number(stock), lowStockThreshold: Number(threshold), notes: notes.trim() });
  }
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.title}>Inventory</Text></View>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.form}>
          <Text style={styles.section}>Add stock item</Text>
          <Field label="Item name" value={name} onChangeText={setName} />
          <Field label="Unit (kg, litre, pcs)" value={unit} onChangeText={setUnit} />
          <Field label="Current stock" value={stock} onChangeText={setStock} keyboardType="decimal-pad" />
          <Field label="Low stock threshold" value={threshold} onChangeText={setThreshold} keyboardType="decimal-pad" />
          <Field label="Notes (optional)" value={notes} onChangeText={setNotes} />
          <Pressable disabled={create.isPending || !kitchenId} onPress={submit} style={styles.primary}>{create.isPending ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryText}>Add inventory item</Text>}</Pressable>
          {!!message && <Text style={styles.message}>{message}</Text>}
        </View>
        <Text style={styles.section}>Stock register</Text>
        {items.isLoading ? <ActivityIndicator color="#EA580C" /> : null}
        {(items.error || kitchens.error) ? <Text style={styles.error}>{getApiErrorMessage(items.error || kitchens.error)}</Text> : null}
        {items.data?.map((item) => <View key={item.id} style={styles.item}><View style={{ flex: 1 }}><Text style={styles.itemName}>{item.name}</Text><Text style={styles.muted}>{item.currentStock} {item.unit} · Alert at {item.lowStockThreshold} {item.unit}</Text>{item.notes ? <Text style={styles.muted}>{item.notes}</Text> : null}</View><View style={{ alignItems: "flex-end" }}><Text style={[styles.stock, item.lowStock && styles.low]}>{item.lowStock ? "LOW STOCK" : "IN STOCK"}</Text><View style={styles.stockActions}><Pressable onPress={() => adjust.mutate({ item, delta: -1 })} style={styles.stockButton}><Text style={styles.stockButtonText}>−1</Text></Pressable><Pressable onPress={() => adjust.mutate({ item, delta: 1 })} style={styles.stockButton}><Text style={styles.stockButtonText}>+1</Text></Pressable></View><Pressable onPress={() => remove.mutate(item.id)}><Text style={styles.delete}>Deactivate</Text></Pressable></View></View>)}
      </ScrollView>
    </SafeAreaView>
  );
}
function Field({ label, value, onChangeText, keyboardType }: { label: string; value: string; onChangeText: (value: string) => void; keyboardType?: "default" | "decimal-pad" }) {
  return <View style={{ marginTop: 8 }}><Text style={styles.label}>{label}</Text><TextInput value={value} onChangeText={onChangeText} keyboardType={keyboardType || "default"} placeholder={label} placeholderTextColor="#94A3B8" style={styles.input} /></View>;
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F8FAFC" },
  header: { flexDirection: "row", alignItems: "center", gap: 12, padding: 18, backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderColor: "#E2E8F0" },
  back: { width: 38, height: 38, borderRadius: 12, backgroundColor: "#FFF7ED", alignItems: "center", justifyContent: "center" },
  backText: { color: "#C2410C", fontSize: 30, lineHeight: 33 },
  title: { color: "#0F172A", fontSize: 20, fontWeight: "900" },
  content: { padding: 18, paddingBottom: 42, gap: 14 },
  form: { backgroundColor: "#FFFFFF", borderRadius: 16, padding: 15, borderWidth: 1, borderColor: "#E2E8F0" },
  section: { color: "#0F172A", fontSize: 17, fontWeight: "900" },
  label: { color: "#334155", fontSize: 11, fontWeight: "800", marginBottom: 5 },
  input: { height: 43, borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 10, paddingHorizontal: 11, color: "#0F172A", backgroundColor: "#F8FAFC" },
  primary: { backgroundColor: "#EA580C", borderRadius: 11, height: 46, alignItems: "center", justifyContent: "center", marginTop: 14 },
  primaryText: { color: "#FFFFFF", fontWeight: "900", fontSize: 12 },
  message: { color: "#C2410C", fontSize: 11, marginTop: 9 },
  item: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#FFFFFF", padding: 14, borderRadius: 14, borderWidth: 1, borderColor: "#E2E8F0" },
  itemName: { color: "#0F172A", fontSize: 13, fontWeight: "900" },
  muted: { color: "#64748B", fontSize: 10, marginTop: 5 },
  stock: { color: "#15803D", fontSize: 9, fontWeight: "900" },
  low: { color: "#B91C1C" },
  stockActions: { flexDirection: "row", gap: 5, marginTop: 7 },
  stockButton: { backgroundColor: "#FFF7ED", borderRadius: 7, paddingHorizontal: 8, paddingVertical: 5 },
  stockButtonText: { color: "#C2410C", fontSize: 10, fontWeight: "900" },
  delete: { color: "#B91C1C", fontSize: 10, fontWeight: "800", marginTop: 8 },
  error: { color: "#B91C1C", fontSize: 12 },
});