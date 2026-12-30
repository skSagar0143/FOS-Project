import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getApi, getApiErrorMessage } from "@/services/api";
interface Category { id: number; name: string; }
interface FoodItem { id: number; name: string; description?: string; categoryId: number; categoryName?: string; price: number; imageUrl?: string; vegetarian: boolean; preparationTimeMinutes?: number; available: boolean; }
export default function BrowseScreen() {
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const categories = useQuery({ queryKey: ["public", "categories"], queryFn: () => getApi<Category[]>("/menu/categories/active") });
  const items = useQuery({ queryKey: ["public", "food-items"], queryFn: () => getApi<FoodItem[]>("/menu/items/available") });
  const filtered = useMemo(() => (items.data || []).filter((item) =>
    (!categoryId || item.categoryId === categoryId) &&
    (!search.trim() || item.name.toLowerCase().includes(search.toLowerCase()) || item.description?.toLowerCase().includes(search.toLowerCase()))
  ), [items.data, categoryId, search]);
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <View><Text style={styles.brand}>TS KITCHEN</Text><Text style={styles.tagline}>Freshly prepared, delivered to you</Text></View>
        <Pressable onPress={() => router.push("/login")} style={styles.login}><Text style={styles.loginText}>Sign in</Text></Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Discover the menu</Text>
        <Text style={styles.subtitle}>Browse food and prices without signing in. Sign in when you're ready to order.</Text>
        <TextInput value={search} onChangeText={setSearch} placeholder="Search dishes…" placeholderTextColor="#94A3B8" style={styles.search} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <Pressable onPress={() => setCategoryId(null)} style={[styles.chip, categoryId === null && styles.chipActive]}><Text style={[styles.chipText, categoryId === null && styles.chipTextActive]}>All items</Text></Pressable>
          {categories.data?.map((category) => <Pressable key={category.id} onPress={() => setCategoryId(category.id)} style={[styles.chip, categoryId === category.id && styles.chipActive]}><Text style={[styles.chipText, categoryId === category.id && styles.chipTextActive]}>{category.name}</Text></Pressable>)}
        </ScrollView>
        {items.isLoading || categories.isLoading ? <ActivityIndicator color="#EA580C" size="large" /> : null}
        {(items.error || categories.error) ? <Text style={styles.error}>{getApiErrorMessage(items.error || categories.error)}</Text> : null}
        <Text style={styles.count}>{filtered.length} dishes</Text>
        {filtered.map((item) => <View key={item.id} style={styles.card}>
          {item.imageUrl ? <Image source={{ uri: item.imageUrl }} style={styles.foodImage} /> : <View style={styles.imageFallback}><Text style={styles.fallbackText}>TS</Text></View>}
          <View style={styles.details}>
            <View style={styles.row}><Text style={styles.name}>{item.name}</Text><View style={[styles.veg, !item.vegetarian && styles.nonVeg]}><View style={[styles.vegDot, !item.vegetarian && styles.nonVegDot]} /></View></View>
            <Text style={styles.meta}>{item.categoryName || "TS Kitchen"} · {item.preparationTimeMinutes || 25} min</Text>
            {item.description ? <Text style={styles.description}>{item.description}</Text> : null}
            <View style={styles.row}><Text style={styles.price}>₹{Number(item.price).toFixed(2)}</Text><Pressable onPress={() => router.push("/login")} style={styles.order}><Text style={styles.orderText}>Sign in to order</Text></Pressable></View>
          </View>
        </View>)}
        {!items.isLoading && filtered.length === 0 ? <Text style={styles.empty}>No dishes match your search.</Text> : null}
      </ScrollView>
      <View style={styles.footer}><Text style={styles.footerText}>Already have an account?</Text><Pressable onPress={() => router.push("/login")}><Text style={styles.footerLink}> Sign in to continue →</Text></Pressable></View>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F8FAFC" },
  header: { backgroundColor: "#111827", paddingHorizontal: 18, paddingVertical: 16, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  brand: { color: "#FDBA74", fontSize: 13, fontWeight: "900", letterSpacing: 1.8 },
  tagline: { color: "#CBD5E1", fontSize: 9, marginTop: 4 },
  login: { backgroundColor: "#EA580C", borderRadius: 10, paddingHorizontal: 14, paddingVertical: 9 },
  loginText: { color: "#FFFFFF", fontSize: 11, fontWeight: "900" },
  content: { padding: 16, paddingBottom: 28 },
  title: { color: "#0F172A", fontSize: 23, fontWeight: "900", marginTop: 7 },
  subtitle: { color: "#64748B", fontSize: 11, lineHeight: 17, marginTop: 5, marginBottom: 14 },
  search: { height: 46, borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 12, paddingHorizontal: 13, color: "#0F172A", backgroundColor: "#FFFFFF" },
  chips: { flexDirection: "row", gap: 7, paddingVertical: 13 },
  chip: { backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E2E8F0", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  chipActive: { backgroundColor: "#EA580C", borderColor: "#EA580C" },
  chipText: { color: "#475569", fontSize: 10, fontWeight: "800" },
  chipTextActive: { color: "#FFFFFF" },
  count: { color: "#64748B", fontSize: 10, fontWeight: "800", marginBottom: 8 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 15, borderWidth: 1, borderColor: "#E2E8F0", overflow: "hidden", marginBottom: 11 },
  foodImage: { width: "100%", height: 155, backgroundColor: "#F1F5F9" },
  imageFallback: { height: 90, backgroundColor: "#FFF7ED", alignItems: "center", justifyContent: "center" },
  fallbackText: { color: "#C2410C", fontSize: 25, fontWeight: "900" },
  details: { padding: 13 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  name: { color: "#0F172A", fontSize: 14, fontWeight: "900", flex: 1 },
  veg: { width: 14, height: 14, borderWidth: 1.5, borderColor: "#15803D", alignItems: "center", justifyContent: "center" },
  vegDot: { width: 6, height: 6, borderRadius: 4, backgroundColor: "#15803D" },
  nonVeg: { borderColor: "#B91C1C" },
  nonVegDot: { backgroundColor: "#B91C1C" },
  meta: { color: "#64748B", fontSize: 10, marginTop: 5 },
  description: { color: "#475569", fontSize: 11, lineHeight: 16, marginTop: 6 },
  price: { color: "#0F172A", fontSize: 15, fontWeight: "900", marginTop: 9 },
  order: { backgroundColor: "#FFF7ED", paddingHorizontal: 10, paddingVertical: 8, borderRadius: 9, marginTop: 8 },
  orderText: { color: "#C2410C", fontSize: 9, fontWeight: "900" },
  empty: { color: "#64748B", fontSize: 12, textAlign: "center", paddingVertical: 25 },
  footer: { backgroundColor: "#FFFFFF", borderTopWidth: 1, borderColor: "#E2E8F0", padding: 13, flexDirection: "row", justifyContent: "center" },
  footerText: { color: "#64748B", fontSize: 10 },
  footerLink: { color: "#C2410C", fontSize: 10, fontWeight: "900" },
  error: { color: "#B91C1C", fontSize: 12 },
});