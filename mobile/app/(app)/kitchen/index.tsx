import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getApi, getApiErrorMessage } from "@/services/api";
import { useAuthStore } from "@/stores/auth-store";

interface Kitchen { id: number; kitchenName: string; isOpen?: boolean; adminEnabled?: boolean; }
const sections = [
  ["Orders", "/kitchen/orders", ["KITCHEN_OWNER", "KITCHEN_MANAGER", "KITCHEN_STAFF"]],
  ["Kitchen profile & delivery settings", "/kitchen/profile", ["KITCHEN_OWNER"]],
  ["Menu & food items", "/kitchen/menu", ["KITCHEN_OWNER"]],
  ["Coupons & offers", "/kitchen/coupons", ["KITCHEN_OWNER"]],
  ["Inventory", "/kitchen/inventory", ["KITCHEN_OWNER", "KITCHEN_MANAGER", "KITCHEN_STAFF"]],
  ["Staff members", "/kitchen/members", ["KITCHEN_OWNER"]],
  ["Delivery management", "/kitchen/deliveries", ["KITCHEN_OWNER", "KITCHEN_MANAGER"]],
  ["Reports", "/kitchen/reports", ["KITCHEN_OWNER", "KITCHEN_MANAGER"]],
  ["Operating hours", "/kitchen/settings", ["KITCHEN_OWNER"]],
] as const;

export default function KitchenWorkspaceScreen() {
  const user = useAuthStore((state) => state.user);
  const query = useQuery({ queryKey: ["mobile", "accessible-kitchens"], queryFn: () => getApi<Kitchen[]>("/kitchen/accessible") });
  const kitchen = query.data?.[0];
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.title}>Kitchen workspace</Text></View>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}><Text style={styles.eyebrow}>TS KITCHEN</Text><Text style={styles.heroTitle}>{kitchen?.kitchenName || "Your kitchen"}</Text><Text style={styles.heroSub}>{kitchen ? `Kitchen #${kitchen.id} · ${kitchen.isOpen ? "Open" : "Closed"}` : "Manage daily kitchen operations from your phone."}</Text></View>
        {query.isLoading ? <ActivityIndicator color="#EA580C" /> : null}
        {query.error ? <Text style={styles.error}>{getApiErrorMessage(query.error)}</Text> : null}
        {!query.isLoading && !kitchen ? <View style={styles.card}><Text style={styles.cardTitle}>No accessible kitchen</Text><Text style={styles.muted}>This account has not been assigned to a kitchen yet.</Text></View> : null}
        <Text style={styles.section}>Manage your kitchen</Text>
        {sections.filter((section) => (section[2] as readonly string[]).includes(user?.role || "")).map(([label, href]) => <Pressable key={href} onPress={() => router.push(href as never)} style={styles.linkCard}><Text style={styles.linkTitle}>{label}</Text><Text style={styles.arrow}>›</Text></Pressable>)}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F8FAFC" },
  header: { flexDirection: "row", alignItems: "center", gap: 12, padding: 18, backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderColor: "#E2E8F0" },
  back: { width: 38, height: 38, borderRadius: 12, backgroundColor: "#FFF7ED", alignItems: "center", justifyContent: "center" },
  backText: { color: "#C2410C", fontSize: 30, lineHeight: 33 },
  title: { color: "#0F172A", fontSize: 19, fontWeight: "900" },
  content: { padding: 18, paddingBottom: 40 },
  hero: { backgroundColor: "#111827", borderRadius: 19, padding: 20, marginBottom: 22 },
  eyebrow: { color: "#FDBA74", fontSize: 10, fontWeight: "900", letterSpacing: 1.6 },
  heroTitle: { color: "#FFFFFF", fontSize: 23, fontWeight: "900", marginTop: 9 },
  heroSub: { color: "#CBD5E1", fontSize: 12, marginTop: 7 },
  section: { color: "#0F172A", fontSize: 17, fontWeight: "900", marginBottom: 12 },
  linkCard: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 17, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 14, marginBottom: 10 },
  linkTitle: { color: "#0F172A", fontWeight: "800", fontSize: 14 },
  arrow: { color: "#EA580C", fontSize: 24, fontWeight: "700" },
  card: { backgroundColor: "#FFFFFF", padding: 17, borderRadius: 15, marginBottom: 15 },
  cardTitle: { color: "#0F172A", fontWeight: "900" },
  muted: { color: "#64748B", fontSize: 12, marginTop: 6 },
  error: { color: "#B91C1C", fontSize: 12, marginBottom: 12 },
});